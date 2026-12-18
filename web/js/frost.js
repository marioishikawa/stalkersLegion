/**
 * Frostmere's island: Frost Isle, and the animals that live on and around it.
 *
 * The White Sea Lions and White Otters live on the island itself - lying on
 * the snow, waddling about, sliding into the water to swim and play, and
 * hurrying back out when something big comes by. The thing that comes by is
 * the Blue Fin Orca: it patrols in a wide ring round the island, hunts the
 * ones that swim too far out, and charges a diver who comes too close to its
 * island.
 */
(function (SL) {
  'use strict';

  const _tmp = new THREE.Vector3();
  const _look = new THREE.Vector3();
  const _mouth = new THREE.Vector3();
  const _rock = new THREE.Vector3();

  /** How far from the island's middle the orca thinks of as its own. */
  const ORCA_WATERS = 230;

  const floorAt = (x, z) => SL.Biomes.floorHeightAt(x, z);
  const inWater = (p) => p.y < SL.WATER_LEVEL - 0.4;

  // ---------------------------------------------------------------------------
  // The Blue Fin Orca
  // ---------------------------------------------------------------------------

  const ORCA_LABELS = { patrol: 'circling the island', hunt: 'hunting', angry: 'coming for you', leave: 'swimming off' };

  class Orca extends SL.Creature {
    constructor(game, species, isle) {
      const angle = SL.random() * Math.PI * 2;
      const ring = SL.randRange(95, 135);
      const x = isle.x + Math.cos(angle) * ring, z = isle.z + Math.sin(angle) * ring;
      super(game, species, x, SL.WATER_LEVEL - 6, z);
      this.isle = isle;
      this.angle = angle;
      this.ring = ring;
      this.direction = SL.random() < 0.5 ? 1 : -1;
      this.state = 'patrol';
      this.stateTimer = 0;
      this.senseTimer = 0;
      this.biteCooldown = 0;
      this.fullFor = 30;
      this.prey = null;
      this.territory.set(isle.x, SL.WATER_LEVEL - 6, isle.z);
      this.territoryRadius = ORCA_WATERS;
    }

    get stateLabel() { return ORCA_LABELS[this.state] || ''; }
    get hunting() { return !this.dead && this.state === 'angry'; }
    get biteReach() { return this.bodyLength * 0.25 + 1.6; }

    enterState(state) {
      if (this.state === state) return;
      this.state = state;
      this.stateTimer = 0;
    }

    onHurt(damage, source) {
      if (source === this.game.player) this.enterState('angry');
    }

    onDeath() {
      if (SL.Pickup) SL.Pickup.burst(this.game, 'titanium', this.position, 8);
    }

    mouth() {
      return _mouth.copy(this.velocity).setY(0).normalize()
        .multiplyScalar(this.bodyLength * 0.45).add(this.position);
    }

    fromIsle(p) { return Math.hypot(p.x - this.isle.x, p.z - this.isle.z); }

    sense() {
      const player = this.game.player;
      // A diver in the water near its island, close to it: it charges.
      if (this.state !== 'angry' && this.state !== 'leave' && !player.dead && inWater(player.position)
        && player.position.distanceTo(this.position) < 30 && this.fromIsle(player.position) < ORCA_WATERS) {
        this.enterState('angry');
        if (this.game.time - (this.warned || -99) > 20) {
          this.warned = this.game.time;
          this.game.hud.toast('The Blue Fin Orca turns towards you');
        }
        return;
      }
      // Something from the island swimming out where it can catch it.
      if (this.state === 'patrol' && this.fullFor <= 0) {
        let best = null, bestD = this.species.senseRadius;
        for (const m of SL.Frost.mammals) {
          if (m.dead || m.mode !== 'swim') continue;
          const d = m.position.distanceTo(this.position);
          if (d < bestD) { bestD = d; best = m; }
        }
        if (best) { this.prey = best; this.enterState('hunt'); }
      }
    }

    desiredVelocity(dt) {
      const S = this.species;
      this.stateTimer += dt;
      this.biteCooldown = Math.max(0, this.biteCooldown - dt);
      this.fullFor -= dt;
      this.senseTimer -= dt;
      if (this.senseTimer <= 0) { this.senseTimer = 0.4; this.sense(); }

      switch (this.state) {
        case 'angry': {
          const player = this.game.player;
          const gone = player.dead || !inWater(player.position)
            || player.position.distanceTo(this.position) > 70 || this.fromIsle(player.position) > ORCA_WATERS + 40;
          if (gone || this.stateTimer > 16) { this.enterState('leave'); return _tmp.set(0, 0, 0); }
          this.jawOpen = SL.damp(this.jawOpen, 0.7, 4, dt);
          if (this.biteCooldown <= 0 && this.mouth().distanceTo(player.position) < this.biteReach) {
            this.biteCooldown = S.biteInterval;
            this.game.audio.bite(0);
            player.hurt(S.biteDamage, this);
            // It bites and swings off, then comes round again.
            this.enterState('leave');
            this.stateTimer = 12;
          }
          return _tmp.subVectors(player.position, this.position).normalize().multiplyScalar(S.sprintSpeed);
        }

        case 'leave': {
          this.jawOpen = SL.damp(this.jawOpen, 0.05, 2, dt);
          if (this.stateTimer > 20) this.enterState('patrol');
          return this.patrolStep(dt, 1.4);
        }

        case 'hunt': {
          const prey = this.prey;
          if (!prey || prey.dead || prey.mode !== 'swim' || this.stateTimer > 25) {
            this.prey = null;
            this.fullFor = 15;
            this.enterState('patrol');
            return _tmp.set(0, 0, 0);
          }
          const d = prey.position.distanceTo(this.position);
          this.jawOpen = SL.damp(this.jawOpen, d < 10 ? 0.9 : 0.2, 4, dt);
          if (this.mouth().distanceTo(prey.position) < this.biteReach + 0.6) {
            prey.hurt(9999, this);
            this.prey = null;
            this.fullFor = SL.randRange(90, 160);
            this.game.audio.bite(this.game.distanceToPlayer(this.position));
            if (this.game.distanceToPlayer(this.position) < 60) {
              this.game.hud.toast('The Blue Fin Orca catches a ' + prey.species.name);
            }
            this.enterState('patrol');
            return _tmp.set(0, 0, 0);
          }
          return _tmp.subVectors(prey.position, this.position).normalize().multiplyScalar(S.sprintSpeed);
        }

        case 'patrol':
        default:
          this.jawOpen = SL.damp(this.jawOpen, 0.05, 2, dt);
          return this.patrolStep(dt, 1);
      }
    }

    /** Round and round the island, rising and falling as it goes. */
    patrolStep(dt, speed) {
      const S = this.species;
      this.angle += this.direction * dt * (S.cruiseSpeed * speed) / this.ring;
      if (SL.random() < dt / 90) this.ring = SL.randRange(90, 140);
      const x = this.isle.x + Math.cos(this.angle + this.direction * 0.25) * this.ring;
      const z = this.isle.z + Math.sin(this.angle + this.direction * 0.25) * this.ring;
      const floor = floorAt(x, z);
      const wave = Math.sin(this.game.time * 0.25 + this.ring) * 2.5;
      const y = Math.min(SL.WATER_LEVEL - 2.5, Math.max(floor + 3.5, SL.WATER_LEVEL - 6 + wave));
      return _tmp.set(x, y, z).sub(this.position).normalize().multiplyScalar(S.cruiseSpeed * speed);
    }
  }

  // ---------------------------------------------------------------------------
  // White Sea Lions and White Otters
  // ---------------------------------------------------------------------------

  const MAMMAL_LABELS = { rest: 'lying on the snow', walk: 'waddling about', swim: 'swimming', float: 'floating on its back', home: 'heading for the beach', fish: 'out fishing' };

  class IsleMammal extends SL.Creature {
    constructor(game, species, spot, isle) {
      super(game, species, spot.x, floorAt(spot.x, spot.z), spot.z);
      this.isle = isle;
      this.otter = species.profile === 'otter';
      this.mode = 'land';
      this.state = 'rest';
      this.stateTimer = 0;
      this.restFor = SL.randRange(4, 30);
      this.heading = SL.random() * Math.PI * 2;
      this.target = new THREE.Vector3(spot.x, 0, spot.z);
      this.stride = SL.random() * 6;
      this.roll = 0;
      this.penguin = !!species.penguin;
      if (this.penguin) this.buildPenguin();
      // Penguins carry their own wings; the body builder's flippers are the sea lion's.
      if (this.penguin) for (const w of this.wingMeshes || []) w.visible = false;
      /** A sea lion swims its own way: see sealSwim(). */
      this.sealion = !this.penguin && !this.otter && !!(this.wingMeshes && this.wingMeshes.length);
      this.stroke = SL.random();
      this.leapT = -1;
      this.leapTimer = SL.randRange(4, 10);
      this.spin = 0;
      this.spinT = -1;
      this.spinTimer = SL.randRange(8, 18);
      this.turnRate = 0;
    }

    /**
     * A penguin: built here rather than by the body builder, because it is the
     * one animal that stands up on land and lies flat in the water. Upright
     * round a pivot at its middle, so the same body tips forward to swim.
     */
    buildPenguin() {
      const S = this.species, H = S.shape.length;
      for (const m of [this.bodyMesh, this.tailMesh, this.jawMesh]) if (m) m.visible = false;
      const backC = S.backColor.clone(), whiteC = S.bellyColor.clone();
      const beakC = new THREE.Color(S.beakColor !== undefined ? S.beakColor : 0xf09020);
      const footC = S.beakColor === 0x2a2a2e ? new THREE.Color(0x3a3a40) : new THREE.Color(0xf08a18);
      // Vertex-coloured and lit a little from within, so the white front stays
      // white in the dim polar water instead of going grey.
      const skin = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x16191c });
      const pivot = new THREE.Group();
      const inner = new THREE.Group();
      inner.position.y = -H * 0.45;            // feet at the bottom of the pivot's reach
      pivot.add(inner);

      // One smooth body from feet to crown: a pear, with a neck pinched in
      // under a round head that sits a little forward.
      // [height, half width, half depth, forward offset]
      const rings = [
        [0.05, 0.08, 0.07, 0.00], [0.10, 0.15, 0.13, 0.00], [0.20, 0.205, 0.175, 0.01], [0.32, 0.225, 0.19, 0.015],
        [0.44, 0.22, 0.185, 0.02], [0.55, 0.19, 0.165, 0.02], [0.64, 0.15, 0.135, 0.025], [0.70, 0.125, 0.12, 0.03],
        [0.76, 0.128, 0.125, 0.04], [0.83, 0.13, 0.125, 0.045], [0.90, 0.11, 0.105, 0.04], [0.95, 0.07, 0.07, 0.035],
        [0.985, 0.02, 0.02, 0.03]
      ];
      const md = new SL.MeshData();
      const sp = [], ws = [], ds = [], cs = [];
      for (const [y, w, d, z] of rings) { sp.push(new THREE.Vector3(0, y * H, z * H)); ws.push(w * H); ds.push(d * H); cs.push(backC); }
      SL.Geo.loft(md, sp, ws, ds, cs, 20, 2.1, backC, 0);
      md.computeNormals();
      const geo = md.toGeometry();
      // Paint the front white: a clean oval from the feet up over the chest,
      // and, on the ones with a white face, up round the cheeks too.
      const pos = geo.attributes.position, col = geo.attributes.color;
      const ringAt = (y) => {
        const t = y / H;
        let i = 0;
        while (i < rings.length - 2 && rings[i + 1][0] < t) i++;
        const k = SL.clamp((t - rings[i][0]) / (rings[i + 1][0] - rings[i][0]), 0, 1);
        return [SL.lerp(rings[i][2], rings[i + 1][2], k) * H, SL.lerp(rings[i][3], rings[i + 1][3], k) * H];
      };
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const [d, zc] = ringAt(y);
        const front = (z - zc) / Math.max(1e-4, d);           // -1 back .. 1 front
        const t = y / H;
        const across = Math.abs(x) / (H * 0.22);
        let white = t < 0.66 && front > 0.05 + across * 0.35;
        if (S.whiteFace && t > 0.7 && t < 0.86 && front > 0.25) white = true;
        const c = white ? whiteC : backC;
        col.setXYZ(i, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
      inner.add(new THREE.Mesh(geo, skin));

      const part = (build) => { const m = new SL.MeshData(); build(m); m.computeNormals(); return new THREE.Mesh(m.toGeometry(), skin); };
      const V = (x, y, z) => new THREE.Vector3(x * H, y * H, z * H);

      // A long pointed beak, a little hooked, and the eyes either side of it.
      inner.add(part((m) => {
        SL.Geo.loft(m, [V(0, 0.80, 0.13), V(0, 0.795, 0.19), V(0, 0.785, 0.24), V(0, 0.775, 0.27)],
          [H * 0.035, H * 0.026, H * 0.014, H * 0.003], [H * 0.028, H * 0.02, H * 0.011, H * 0.003],
          [beakC, beakC, beakC, beakC], 8, 2, beakC, 0);
        for (const side of [1, -1]) {
          // A pale ring round each eye, so a dark eye still shows on a dark head.
          SL.Geo.sphere(m, side * 0.066 * H, 0.835 * H, 0.118 * H, H * 0.032, 10, new THREE.Color(0.96, 0.97, 0.98));
          SL.Geo.sphere(m, side * 0.074 * H, 0.836 * H, 0.13 * H, H * 0.024, 9, new THREE.Color(0.03, 0.03, 0.04));
          SL.Geo.sphere(m, side * 0.08 * H, 0.845 * H, 0.146 * H, H * 0.008, 5, new THREE.Color(1, 1, 1));
          // The crest: a spray of yellow plumes swept back over each eye.
          if (S.crestColor) {
            const cc = new THREE.Color(S.crestColor);
            for (let k = 0; k < 3; k++) {
              const root = V(side * 0.08, 0.86 + k * 0.012, 0.11 - k * 0.02);
              const tipP = V(side * (0.15 + k * 0.012), 0.9 + k * 0.025, -0.05 - k * 0.03);
              SL.Geo.loft(m, [root, root.clone().lerp(tipP, 0.5).add(V(0, 0.015, 0)), tipP],
                [H * 0.014, H * 0.01, H * 0.002], [H * 0.01, H * 0.008, H * 0.002], [cc, cc, cc], 6, 2, cc, 0);
            }
          }
        }
      }));

      // Webbed feet: three toes fanned forward, on a stub of a leg.
      for (const side of [1, -1]) {
        inner.add(part((m) => {
          const heel = V(side * 0.08, 0.012, 0.0);
          SL.Geo.loft(m, [V(side * 0.08, 0.08, 0.0), heel], [H * 0.035, H * 0.03], [H * 0.035, H * 0.03], [footC, footC], 7, 2, footC, 0);
          const toes = [V(side * 0.02, 0.006, 0.14), V(side * 0.085, 0.006, 0.16), V(side * 0.15, 0.006, 0.13)];
          for (let k = 0; k < 2; k++) SL.Geo.fin(m, heel, toes[k], toes[k + 1], footC);
          for (const toe of toes) SL.Geo.loft(m, [heel, toe], [H * 0.012, H * 0.006], [H * 0.008, H * 0.005], [footC, footC], 5, 2, footC, 0);
        }));
      }

      // Flippers: flat, stiff, tapering paddles hinged at the shoulder.
      for (const side of [1, -1]) {
        const wing = new THREE.Group();
        wing.position.set(side * H * 0.2, H * 0.6, 0);
        wing.add(part((m) => {
          const pts = [], w = [], h = [], c = [];
          for (let i = 0; i <= 6; i++) {
            const t = i / 6;
            pts.push(V(side * 0.03 * t, -0.4 * t, -0.03 * t));
            w.push(H * 0.012); h.push(H * SL.lerp(0.06, 0.014, Math.pow(t, 1.3)));
            c.push(backC);
          }
          // Lofted down the arm, so its width is front-to-back and it is thin side to side.
          SL.Geo.loft(m, pts, w, h, c, 8, 2.4, backC, 0);
        }));
        wing.userData.side = side;
        inner.add(wing);
        (this.wings = this.wings || []).push(wing);
      }

      // A short stiff tail.
      inner.add(part((m) => {
        SL.Geo.loft(m, [V(0, 0.12, -0.15), V(0, 0.05, -0.24)], [H * 0.05, H * 0.01], [H * 0.02, H * 0.006], [backC, backC], 8, 2, backC, 0);
      }));

      this.object.add(pivot);
      this.penguinPivot = pivot;
      this.tip = 0;
    }

    get stateLabel() { return MAMMAL_LABELS[this.state] || ''; }
    get hunting() { return false; }
    /** How high its middle sits above the ground it is lying or standing on. */
    get rideHeight() {
      if (this.penguin) return this.species.shape.length * 0.45 * (1 - this.tip * 0.75);
      return this.bodyLength * (this.otter ? 0.09 : 0.07);
    }

    enterState(state) { this.state = state; this.stateTimer = 0; }

    onHurt(damage, source) {
      // Hurt on land, it hurries off; hurt in the water, it makes for the beach.
      this.fleeFrom = source && (source.position || source);
      this.fleeFor = 5;
      if (this.mode === 'swim') this.enterState('home');
    }

    update(dt) {
      if (this.dead) {
        this.deathTimer += dt;
        this.object.rotation.z = SL.damp(this.object.rotation.z, Math.PI / 2, 2, dt);
        if (this.deathTimer > 8) this.destroy();
        return;
      }
      this.stateTimer += dt;
      this.fleeFor = Math.max(0, (this.fleeFor || 0) - dt);
      const step = this.mode === 'land' ? this.landStep(dt) : this.waterStep(dt);
      // A sea lion's stroke: a surge on every beat of its front flippers,
      // then a glide - not the steady push of a fish's tail.
      if (this.sealion && this.mode !== 'land' && this.state !== 'float') {
        const surge = this.sealSurge(dt);
        step.x *= surge; step.z *= surge;
      }
      const p = this.position;
      p.x += step.x * dt;
      p.z += step.z * dt;
      if (SL.Solids && SL.Solids.count) {
        const push = SL.Solids.correction(p, Math.max(0.2, this.bodyLength * 0.3), _rock);
        if (push) { p.x += push.x; p.z += push.z; }
      }
      const ground = floorAt(p.x, p.z);

      if (this.mode === 'land') {
        p.y = SL.damp(p.y, ground + this.rideHeight, 9, dt);
        // Into the water once the ground under it goes under.
        if (ground < SL.WATER_LEVEL - this.bodyLength * 0.4) this.mode = 'swim';
      } else {
        p.y += step.y * dt;
        p.y = Math.max(p.y, ground + this.rideHeight);
        p.y = Math.min(p.y, SL.WATER_LEVEL - 0.12);
        if (ground > SL.WATER_LEVEL - 0.1) { this.mode = 'land'; this.enterState('rest'); this.restFor = SL.randRange(15, 50); }
      }

      const speed = Math.hypot(step.x, step.z);
      const oldHeading = this.heading;
      if (speed > 0.05) this.heading = SL.dampAngle(this.heading, Math.atan2(step.x, step.z), this.sealion ? 3.2 : 5, dt);
      let dh = this.heading - oldHeading;
      while (dh > Math.PI) dh -= Math.PI * 2;
      while (dh < -Math.PI) dh += Math.PI * 2;
      this.turnRate = SL.damp(this.turnRate, dt > 0 ? dh / dt : 0, 4, dt);
      // Out of the water and back in, in an arc, when it is going fast near the top.
      const leaping = this.sealion && this.mode === 'swim' && this.sealLeap(dt, speed);
      this.stride += dt * (2 + speed * 4);
      // Floating otters lie on their backs; everything else is the right way up.
      this.roll = SL.damp(this.roll, this.state === 'float' ? Math.PI : 0, 3, dt);
      let pitch = 0;
      if (this.mode === 'land') {
        const a = this.bodyLength * 0.5;
        const f = floorAt(p.x + Math.sin(this.heading) * a, p.z + Math.cos(this.heading) * a);
        const b = floorAt(p.x - Math.sin(this.heading) * a, p.z - Math.cos(this.heading) * a);
        pitch = Math.atan2(f - b, a * 2);
      } else if (step.y) {
        pitch = SL.clamp(Math.atan2(step.y, Math.max(0.2, speed)), -0.6, 0.6);
      }
      let bank = 0;
      if (this.sealion && this.mode === 'swim') {
        if (leaping) pitch = this.leapPitch;
        // It banks into its turns like something flying, and the body flexes
        // a little with each stroke.
        bank = SL.clamp(-this.turnRate * 0.35, -0.9, 0.9) + this.sealSpin(dt);
        pitch += Math.sin(this.stroke * Math.PI * 2) * 0.05;
      }
      this.object.rotation.set(0, 0, 0);
      this.object.rotateY(this.heading);
      this.object.rotateX(-pitch);
      this.object.rotateZ(this.roll + bank + (this.mode === 'land' ? Math.sin(this.stride) * 0.08 * Math.min(1, speed) : 0));
      if (this.mode === 'land' && speed > 0.05) this.object.position.y += Math.abs(Math.sin(this.stride * 2)) * 0.04 * this.bodyLength;
      if (this.sealion) this.sealFlippers(dt, speed);
      else if (this.tailMesh) this.tailMesh.rotation.y = Math.sin(this.stride * (this.mode === 'swim' ? 1.6 : 1)) * (speed > 0.05 ? 0.35 : 0.06);
      if (this.penguin) {
        // Standing on land, flat out and flying with its wings in the water.
        this.tip = SL.damp(this.tip, this.mode === 'swim' ? 1 : 0, 4, dt);
        this.penguinPivot.rotation.x = this.tip * Math.PI / 2;
        const flap = this.mode === 'swim' ? Math.sin(this.stride * 2.4 * (SL.FIN_SPEED || 1)) * 0.9 : (speed > 0.05 ? 0.35 + Math.sin(this.stride * 2) * 0.2 : 0.15);
        for (const w of this.wings) w.rotation.z = w.userData.side * flap;
        // A waddle: a bigger rock side to side than any other animal here.
        if (this.mode === 'land' && speed > 0.05) this.object.rotateZ(Math.sin(this.stride) * 0.18);
      }
    }

    // --- The sea lion's swimming -----------------------------------------------
    //
    // Sea lions fly underwater: the front flippers do all the work, sweeping
    // down and back in a hard stroke, then folding back along the body for a
    // glide. The back flippers are held together behind and only steer. They
    // bank into their turns, roll over for the fun of it, and when going fast
    // near the top they leap clean out and dive back in.

    /** Where in its stroke it is, and how much faster than its average that makes it. */
    sealSurge(dt) {
      // A stroke a second or so; quicker when it is in a hurry.
      const hurry = this.state === 'fish' || this.state === 'home' || this.fleeFor > 0 ? 1.5 : 1;
      this.stroke = (this.stroke + dt * 0.85 * (SL.FIN_SPEED || 1) * hurry) % 1;
      const t = this.stroke;
      // The power stroke takes the first third; the rest is a coasting glide.
      return t < 0.33 ? 1 + 0.75 * Math.sin(Math.PI * t / 0.33) : 1.05 - 0.45 * ((t - 0.33) / 0.67);
    }

    /** A porpoising leap: true while it is in the air (or arcing through the top of the water). */
    sealLeap(dt, speed) {
      const p = this.position;
      if (this.leapT < 0) {
        this.leapTimer -= dt;
        const fast = speed > this.species.cruiseSpeed * 1.2;
        if (this.leapTimer <= 0 && fast && p.y > SL.WATER_LEVEL - 2.2) {
          this.leapT = 0;
          this.leapFrom = p.y;
          this.leapTimer = SL.randRange(5, 14);
          if (this.game.distanceToPlayer(p) < 40 && this.game.audio.splash) this.game.audio.splash();
        }
        return false;
      }
      const T = 1.15;
      this.leapT += dt;
      const u = Math.min(1, this.leapT / T);
      const high = 0.45 + this.bodyLength * 0.35;
      // Up from where it was, over the top, and back down under the surface.
      const base = SL.lerp(this.leapFrom, SL.WATER_LEVEL - 1.4, u);
      p.y = base + Math.sin(Math.PI * u) * (SL.WATER_LEVEL + high - SL.lerp(this.leapFrom, SL.WATER_LEVEL - 1.4, 0.5));
      // Nose up going out, nose down coming in.
      this.leapPitch = Math.cos(Math.PI * u) * 0.8;
      if (u >= 1) this.leapT = -1;
      return true;
    }

    /** Now and then, a full barrel roll mid-swim. Returns the extra roll angle. */
    sealSpin(dt) {
      if (this.spinT < 0) {
        this.spinTimer -= dt;
        if (this.spinTimer <= 0 && this.leapT < 0 && this.position.y < SL.WATER_LEVEL - 1) {
          this.spinT = 0;
          this.spinDir = SL.random() < 0.5 ? 1 : -1;
          this.spinTimer = SL.randRange(10, 24);
        }
        return 0;
      }
      this.spinT += dt;
      const u = Math.min(1, this.spinT / 1.3);
      if (u >= 1) this.spinT = -1;
      return this.spinDir * Math.PI * 2 * SL.smoothstep(u);
    }

    /** The flippers: strokes and glides in the water, propped and walking on land. */
    sealFlippers(dt, speed) {
      const fl = this.wingMeshes;
      let down, sweep;
      if (this.mode === 'land') {
        // Propped on them, splayed out and down to the ground; stepping
        // forward one after the other when it shuffles along.
        const walk = speed > 0.05 ? Math.sin(this.stride * 2) : 0;
        for (const f of fl) {
          const s = f.userData.side;
          down = 0.38;
          sweep = -0.25 + walk * 0.35 * s;
          f.rotation.set(0, s * sweep, -s * down);
        }
      } else {
        const t = this.stroke;
        if (t < 0.33) {
          // The power stroke: from raised and forward, down and back hard.
          const u = SL.smoothstep(t / 0.33);
          down = SL.lerp(-0.55, 0.85, u);
          sweep = SL.lerp(-0.35, 0.85, u);
        } else {
          // The recovery: folded back flat along the flanks for the glide,
          // then brought forward again ready for the next.
          const u = (t - 0.33) / 0.67;
          const fold = u < 0.7 ? 1 : 1 - SL.smoothstep((u - 0.7) / 0.3);
          down = SL.lerp(-0.55, 0.3, fold);
          sweep = SL.lerp(-0.35, 1.25, fold);
        }
        if (this.leapT >= 0) { down = 0.25; sweep = 1.3; }       // tucked in, in the air
        for (const f of fl) {
          const s = f.userData.side;
          f.rotation.set(0, s * sweep, -s * down);
        }
      }
      // The back flippers: together behind it as a rudder, turned into the
      // turn, with a little lift on each stroke. Not wagged like a tail.
      if (this.tailMesh) {
        if (this.mode === 'land') {
          this.tailMesh.rotation.set(0, Math.sin(this.stride) * (speed > 0.05 ? 0.2 : 0.03), 0);
        } else {
          this.tailMesh.rotation.y = SL.damp(this.tailMesh.rotation.y, SL.clamp(this.turnRate * 0.4, -0.5, 0.5), 6, dt);
          this.tailMesh.rotation.x = Math.sin(this.stroke * Math.PI * 2 + 1) * 0.18;
        }
      }
    }

    /** Away from a diver who walks right up to it. */
    flee(speed) {
      const player = this.game.player;
      const from = this.fleeFor > 0 && this.fleeFrom ? this.fleeFrom : player.position;
      _look.subVectors(this.position, from).setY(0);
      const d = _look.length();
      if ((this.fleeFor > 0 || d < (this.otter || this.penguin ? 4 : 3)) && d > 1e-3 && !player.dead) {
        return _tmp.copy(_look).divideScalar(d).multiplyScalar(speed);
      }
      return null;
    }

    landStep(dt) {
      const S = this.species;
      const run = this.flee(S.sprintSpeed * 0.5);
      if (run) { this.enterState('walk'); return run; }
      if (this.state === 'rest') {
        if (this.stateTimer < this.restFor) return _tmp.set(0, 0, 0);
        // Time to move: a swim (more often for an otter), or somewhere else on the beach.
        const swim = SL.random() < (this.otter || this.penguin ? 0.6 : 0.4) && !SL.Frost.orcaNear(this.position, 60);
        const nests = this.penguin && SL.Frost.penguinNests;
        const spot = swim ? SL.Frost.waterSpot(this.position, this.site)
          : (nests && nests.length && SL.random() < 0.5 ? SL.Frost.nearestOf(nests, this.position, 40)
            : SL.Frost.beachSpot(this.position, this.site));
        // Now and then an otter or a sea lion goes further: right out past
        // the island's own water, to catch a fish, and back.
        this.fishingTrip = swim && !this.penguin && SL.random() < 0.35;
        if (spot) { this.target.set(spot.x, 0, spot.z); this.goingSwimming = swim; this.enterState('walk'); }
        else this.restFor += 10;
        return _tmp.set(0, 0, 0);
      }
      _look.set(this.target.x - this.position.x, 0, this.target.z - this.position.z);
      const d = _look.length();
      if (d < 1 || this.stateTimer > 40) {
        this.enterState('rest');
        this.restFor = SL.randRange(10, 45);
        return _tmp.set(0, 0, 0);
      }
      return _tmp.copy(_look).divideScalar(d).multiplyScalar(S.cruiseSpeed);
    }

    /** Off the island's water and out into the open sea, looking for a fish. */
    startFishing() {
      const isle = this.isle;
      const p = this.position;
      // Straight out from the island, the way it is already facing the sea.
      const a = isle ? Math.atan2(p.z - isle.z, p.x - isle.x) + SL.randRange(-0.5, 0.5) : SL.random() * Math.PI * 2;
      const from = isle ? Math.hypot(p.x - isle.x, p.z - isle.z) : 0;
      const out = from + SL.randRange(45, 90);
      this.fishTarget = new THREE.Vector3((isle ? isle.x : p.x) + Math.cos(a) * out, 0, (isle ? isle.z : p.z) + Math.sin(a) * out);
      this.prey = null;
      this.fishCaught = false;
      this.fishFrom = p.clone();
      this.enterState('fish');
      if (this.game.distanceToPlayer(p) < 40 && this.game.time - (SL.Frost.fishNote || -99) > 20) {
        SL.Frost.fishNote = this.game.time;
        this.game.hud.toast('A ' + this.species.name + ' swims out to sea to fish');
      }
    }

    /** Swim out, find something small, chase it down, eat it, go home. */
    fishStep(dt) {
      const S = this.species, p = this.position;
      if (this.stateTimer > 110) { this.enterState('home'); return _tmp.set(0, 0, 0); }

      // Look for a fish small enough to take.
      // Not until it is properly out to sea: the island's own shallows are
      // not where it came to fish.
      const outAtSea = this.stateTimer > 30 || Math.hypot(p.x - this.fishFrom.x, p.z - this.fishFrom.z) > 25;
      if (!this.prey || this.prey.dead) {
        this.prey = null;
        if (outAtSea && (this.lookTimer = (this.lookTimer || 0) - dt) <= 0) {
          this.lookTimer = 0.6;
          // It looks down as well as around: most fish are well below it.
          let best = null, bestD = 32 * 32;
          for (const f of this.game.fish) {
            if (f.dead || f === this || f instanceof IsleMammal || f.species.leviathan || f.species.grounded) continue;
            if (f.bodyLength > this.bodyLength * 0.55) continue;
            const dy = p.y - f.position.y;
            if (dy > 30 || dy < -4) continue;
            const d = (f.position.x - p.x) ** 2 + (f.position.z - p.z) ** 2;
            if (d < bestD) { bestD = d; best = f; }
          }
          this.prey = best;
        }
      }

      const prey = this.prey;
      if (prey) {
        _look.subVectors(prey.position, p);
        const d = _look.length();
        if (d < this.bodyLength * 0.5 + 0.6) {
          prey.hurt(99999, this);
          this.prey = null;
          this.fishCaught = true;
          if (this.game.distanceToPlayer(p) < 35) this.game.hud.toast('A ' + S.name + ' caught a ' + prey.species.name);
          this.enterState('home');
          return _tmp.set(0, 0, 0);
        }
        _look.divideScalar(Math.max(d, 1e-3)).multiplyScalar(S.sprintSpeed * 1.2);
        _look.y = SL.clamp(_look.y * 1.5, -3, 3);
        return _tmp.copy(_look);
      }

      // Nothing yet: keep heading out, porpoising up and down as it goes.
      _look.set(this.fishTarget.x - p.x, 0, this.fishTarget.z - p.z);
      if (_look.length() < 6) {
        // Here and nothing to eat: cast about a little further on.
        const a = SL.random() * Math.PI * 2;
        this.fishTarget.set(p.x + Math.cos(a) * 25, 0, p.z + Math.sin(a) * 25);
      }
      _look.normalize().multiplyScalar(S.cruiseSpeed * 1.8);
      const want = SL.WATER_LEVEL - 3 + Math.sin(this.game.time * 0.8 + this.stride) * 2;
      _look.y = SL.clamp((want - p.y) * 1.5, -1.5, 1.5);
      return _tmp.copy(_look);
    }

    waterStep(dt) {
      const S = this.species;
      // Back to the beach the moment the orca comes near.
      if (this.state !== 'home' && SL.Frost.orcaNear(this.position, 40)) {
        this.enterState('home');
        if (this.game.distanceToPlayer(this.position) < 30 && this.game.time - (SL.Frost.fledNote || -99) > 15) {
          SL.Frost.fledNote = this.game.time;
          this.game.hud.toast('The ' + S.name + 's rush for the beach - the orca is coming');
        }
      }
      if (this.state === 'home') {
        const spot = this.homeSpot || (this.homeSpot = SL.Frost.beachSpot(this.position, this.site));
        if (!spot) return _tmp.set(0, 0, 0);
        _tmp.set(spot.x - this.position.x, SL.WATER_LEVEL - 0.3 - this.position.y, spot.z - this.position.z);
        return _tmp.normalize().multiplyScalar(S.sprintSpeed);
      }
      this.homeSpot = null;
      if (this.state === 'walk') {
        if (this.fishingTrip) { this.fishingTrip = false; this.startFishing(); }
        else this.enterState(this.otter && SL.random() < 0.5 ? 'float' : 'swim');
      }
      if (this.state === 'fish') return this.fishStep(dt);
      if (this.stateTimer > SL.randRange(25, 70)) { this.enterState('home'); return _tmp.set(0, 0, 0); }

      if (this.state === 'float') {
        // An otter lying on its back at the surface, drifting.
        const drift = Math.sin(this.game.time * 0.3 + this.stride) * 0.15;
        return _tmp.set(drift, (SL.WATER_LEVEL - 0.15 - this.position.y) * 2, drift * 0.6);
      }
      const run = this.flee(S.sprintSpeed * 0.7);
      if (run) return run.setY(-0.5);
      _look.set(this.target.x - this.position.x, 0, this.target.z - this.position.z);
      if (_look.length() < 2) {
        const spot = SL.Frost.waterSpot(this.position, this.site);
        if (spot) this.target.set(spot.x, 0, spot.z);
      }
      _look.normalize().multiplyScalar(S.cruiseSpeed * 1.6);
      // Diving and coming up again as it swims.
      const want = SL.WATER_LEVEL - 1.2 + Math.sin(this.game.time * 0.7 + this.stride) * 1.0;
      _look.y = SL.clamp((want - this.position.y) * 1.5, -1.5, 1.5);
      return _tmp.copy(_look);
    }
  }

  // ---------------------------------------------------------------------------
  // Placing them, and keeping the beach from emptying
  // ---------------------------------------------------------------------------

  const Frost = {
    mammals: [],
    orca: null,
    isle: null,
    beach: [],
    water: [],
    timer: 0,

    /** Every point round an island that is a beach (just above the water) or shallow water. */
    survey(isle) {
      const site = { isle, beach: [], water: [] };
      this.beach = site.beach;
      this.water = site.water;
      const reach = isle.peakRadius * 2.4;
      for (let r = 6; r < reach; r += 3) {
        const n = Math.max(12, Math.round(r * 0.6));
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + r;
          const x = isle.x + Math.cos(a) * r, z = isle.z + Math.sin(a) * r;
          const h = floorAt(x, z) - SL.WATER_LEVEL;
          if (h > 0.3 && h < 4) site.beach.push({ x, z });
          else if (h < -2 && h > -9 && r < reach) site.water.push({ x, z });
        }
      }
      return site;
    },

    nearestOf(list, from, within) {
      let best = null, bestD = Infinity;
      for (let k = 0; k < 24 && list.length; k++) {
        const s = list[Math.floor(SL.random() * list.length)];
        const d = Math.hypot(s.x - from.x, s.z - from.z);
        if (d < within && d < bestD) { best = s; bestD = d; }
      }
      if (!best && list.length) {
        for (const s of list) {
          const d = Math.hypot(s.x - from.x, s.z - from.z);
          if (d < bestD) { best = s; bestD = d; }
        }
      }
      return best;
    },
    beachSpot(from, site) { return this.nearestOf((site || this.site).beach, from, 25); },
    waterSpot(from, site) { return this.nearestOf((site || this.site).water, from, 30); },

    orcaNear(p, within) {
      const o = this.orca;
      return !!(o && !o.dead && o.position.distanceTo(p) < within);
    },

    /**
     * Penguin nests: a ring of grey pebbles heaped on the beach with a pair
     * of eggs in the middle. The penguins come back to sit by them, and new
     * penguins come out of them when the colony needs topping up.
     */
    buildPenguinNests(game) {
      this.penguinNests = [];
      const site = this.penguinSite;
      if (!site || !site.beach.length) return;
      const mesh = new SL.MeshData();
      const greys = [0.32, 0.4, 0.48, 0.56, 0.36].map((v) => new THREE.Color(v, v * 1.01, v * 1.04));
      const egg = new THREE.Color(0.92, 0.94, 0.90), eggShade = new THREE.Color(0.80, 0.86, 0.84);
      for (let tries = 0; tries < 200 && this.penguinNests.length < 12; tries++) {
        const spot = site.beach[Math.floor(SL.random() * site.beach.length)];
        if (this.penguinNests.some((n) => Math.hypot(n.x - spot.x, n.z - spot.z) < 4.5)) continue;
        const y = floorAt(spot.x, spot.z);
        if (y < SL.WATER_LEVEL + 0.3) continue;
        this.penguinNests.push({ x: spot.x, z: spot.z, y });
        // Two rings of pebbles, the outer one bigger, piled a little.
        for (const [count, r, size, lift] of [[16, 0.62, 0.11, 0.05], [11, 0.42, 0.08, 0.1]]) {
          for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2 + SL.random() * 0.3;
            const rr = r * SL.randRange(0.9, 1.1);
            SL.Geo.sphere(mesh, spot.x + Math.cos(a) * rr, y + lift, spot.z + Math.sin(a) * rr,
              size * SL.randRange(0.75, 1.25), 6, greys[(i + count) % greys.length]);
          }
        }
        // The eggs, lying in the hollow.
        for (let k = 0; k < 2; k++) {
          const e = new SL.MeshData();
          SL.Geo.sphere(e, 0, 0, 0, 1, 10, k ? eggShade : egg);
          const a = SL.random() * Math.PI;
          mesh.append(e, new THREE.Matrix4().makeRotationY(a).scale(new THREE.Vector3(0.09, 0.08, 0.12))
            .setPosition(spot.x + (k ? 0.1 : -0.1), y + 0.1, spot.z + (k ? 0.05 : -0.05)));
        }
      }
      mesh.computeNormals();
      const obj = new THREE.Mesh(mesh.toGeometry(), game.materials.surface);
      game.addToWorld(obj);
    },

    spawnMammal(game, species) {
      const site = species.penguin ? this.penguinSite : this.site;
      if (!site) return null;
      // A new penguin comes out of a nest; anything else turns up on the beach.
      const nests = species.penguin && this.penguinNests && this.penguinNests.length && this.populated ? this.penguinNests : null;
      const spot = nests ? nests[Math.floor(SL.random() * nests.length)]
        : site.beach.length ? site.beach[Math.floor(SL.random() * site.beach.length)] : null;
      if (!spot) return null;
      const m = new IsleMammal(game, species, { x: spot.x + SL.randRange(-1, 1), z: spot.z + SL.randRange(-1, 1) }, site.isle);
      m.site = site;
      this.mammals.push(m);
      game.carniLevs.push(m);
      return m;
    },

    populate(game, keep) {
      this.mammals = [];
      this.orca = null;
      const isle = SL.Biomes.islet;
      const B = SL.Species.byId;
      if (!isle || !B.bluefinorca) return;
      this.isle = isle;
      this.site = this.survey(isle);
      // Penguin Isle, far out, and its penguins.
      const pi = SL.Biomes.penguinIsle;
      this.penguinSite = pi ? this.survey(pi) : null;
      this.site = this.site;
      this.orca = keep(game, game.carniLevs, new Orca(game, B.bluefinorca, isle));
      for (let i = 0; i < 9; i++) this.spawnMammal(game, B.whitesealion);
      for (let i = 0; i < 7; i++) this.spawnMammal(game, B.whiteotter);
      this.want = { whitesealion: 9, whiteotter: 7 };
      this.populated = false;
      if (this.penguinSite && B.bluepenguin) {
        this.buildPenguinNests(game);
        for (let i = 0; i < 14; i++) this.spawnMammal(game, B.bluepenguin);
        for (let i = 0; i < 10; i++) this.spawnMammal(game, B.blackpenguin);
        this.want.bluepenguin = 14;
        this.want.blackpenguin = 10;
      }
      this.populated = true;
    },

    /** Now and then, a new one turns up on the beach to replace one the orca took. */
    tick(game, dt) {
      if (!this.isle || !SL.Planet || !SL.Planet.onFrost) return;
      this.timer -= dt;
      if (this.timer > 0) return;
      this.timer = 75;
      this.mammals = this.mammals.filter((m) => !m.dead && game.carniLevs.indexOf(m) >= 0);
      for (const id of Object.keys(this.want || {})) {
        const have = this.mammals.filter((m) => m.species.id === id).length;
        if (have < this.want[id]) {
          const m = this.spawnMammal(game, SL.Species.byId[id]);
          if (m && m.penguin && game.distanceToPlayer(m.position) < 30) game.hud.toast('A ' + m.species.name + ' chick hatches from its nest');
        }
      }
    }
  };

  SL.Frost = Frost;
  SL.Orca = Orca;
  SL.IsleMammal = IsleMammal;
})(window.SL);
