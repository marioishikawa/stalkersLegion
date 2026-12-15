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

  const MAMMAL_LABELS = { rest: 'lying on the snow', walk: 'waddling about', swim: 'swimming', float: 'floating on its back', home: 'heading for the beach' };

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
    }

    /**
     * A penguin: built here rather than by the body builder, because it is the
     * one animal that stands up on land and lies flat in the water. Upright
     * round a pivot at its middle, so the same body tips forward to swim.
     */
    buildPenguin() {
      const S = this.species, H = S.shape.length;
      for (const m of [this.bodyMesh, this.tailMesh, this.jawMesh]) if (m) m.visible = false;
      const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
      const back = mat(S.backColor), white = mat(S.bellyColor), orange = mat(S.beakColor || 0xf09020);
      const black = new THREE.MeshBasicMaterial({ color: 0x0a0a0c });
      const pivot = new THREE.Group();
      pivot.position.y = 0;
      const inner = new THREE.Group();
      inner.position.y = -H * 0.45;            // feet at the bottom of the pivot's reach
      pivot.add(inner);
      const body = new THREE.Mesh(new THREE.SphereGeometry(H * 0.24, 16, 12), back);
      body.scale.set(1, 1.55, 0.95);
      body.position.y = H * 0.4;
      inner.add(body);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(H * 0.21, 16, 12), white);
      belly.scale.set(0.95, 1.5, 0.75);
      belly.position.set(0, H * 0.38, H * 0.07);
      inner.add(belly);
      const head = new THREE.Mesh(new THREE.SphereGeometry(H * 0.15, 14, 10), back);
      head.position.set(0, H * 0.8, H * 0.02);
      inner.add(head);
      const face = new THREE.Mesh(new THREE.SphereGeometry(H * 0.11, 12, 8), white);
      face.scale.set(1, 0.9, 0.6);
      face.position.set(0, H * 0.77, H * 0.1);
      if (S.whiteFace) inner.add(face);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(H * 0.04, H * 0.14, 8), orange);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, H * 0.78, H * 0.19);
      inner.add(beak);
      for (const side of [1, -1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(H * 0.022, 8, 6), black);
        eye.position.set(side * H * 0.075, H * 0.84, H * 0.11);
        inner.add(eye);
        // The crest: yellow plumes over the eyes, on the ones that have them.
        if (S.crestColor) {
          const crest = new THREE.Mesh(new THREE.ConeGeometry(H * 0.025, H * 0.2, 5), mat(S.crestColor));
          crest.position.set(side * H * 0.1, H * 0.88, H * 0.02);
          crest.rotation.set(-1.1, 0, side * 0.5);
          inner.add(crest);
        }
        const foot = new THREE.Mesh(new THREE.BoxGeometry(H * 0.09, H * 0.025, H * 0.13), orange);
        foot.position.set(side * H * 0.08, H * 0.012, H * 0.05);
        inner.add(foot);
        const wing = new THREE.Group();
        wing.position.set(side * H * 0.22, H * 0.58, 0);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(H * 0.04, H * 0.38, H * 0.12), back);
        blade.position.y = -H * 0.18;
        wing.add(blade);
        wing.userData.side = side;
        inner.add(wing);
        (this.wings = this.wings || []).push(wing);
      }
      const tail = new THREE.Mesh(new THREE.ConeGeometry(H * 0.06, H * 0.12, 6), back);
      tail.position.set(0, H * 0.08, -H * 0.2);
      tail.rotation.x = -2.2;
      inner.add(tail);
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
      if (speed > 0.05) this.heading = SL.dampAngle(this.heading, Math.atan2(step.x, step.z), 5, dt);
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
      this.object.rotation.set(0, 0, 0);
      this.object.rotateY(this.heading);
      this.object.rotateX(-pitch);
      this.object.rotateZ(this.roll + (this.mode === 'land' ? Math.sin(this.stride) * 0.08 * Math.min(1, speed) : 0));
      if (this.mode === 'land' && speed > 0.05) this.object.position.y += Math.abs(Math.sin(this.stride * 2)) * 0.04 * this.bodyLength;
      if (this.tailMesh) this.tailMesh.rotation.y = Math.sin(this.stride * (this.mode === 'swim' ? 1.6 : 1)) * (speed > 0.05 ? 0.35 : 0.06);
      if (this.penguin) {
        // Standing on land, flat out and flying with its wings in the water.
        this.tip = SL.damp(this.tip, this.mode === 'swim' ? 1 : 0, 4, dt);
        this.penguinPivot.rotation.x = this.tip * Math.PI / 2;
        const flap = this.mode === 'swim' ? Math.sin(this.stride * 2.4) * 0.9 : (speed > 0.05 ? 0.35 + Math.sin(this.stride * 2) * 0.2 : 0.15);
        for (const w of this.wings) w.rotation.z = w.userData.side * flap;
        // A waddle: a bigger rock side to side than any other animal here.
        if (this.mode === 'land' && speed > 0.05) this.object.rotateZ(Math.sin(this.stride) * 0.18);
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
        const spot = swim ? SL.Frost.waterSpot(this.position, this.site) : SL.Frost.beachSpot(this.position, this.site);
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
      if (this.state === 'walk') this.enterState(this.otter && SL.random() < 0.5 ? 'float' : 'swim');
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

    spawnMammal(game, species) {
      const site = species.penguin ? this.penguinSite : this.site;
      if (!site) return null;
      const spot = site.beach.length ? site.beach[Math.floor(SL.random() * site.beach.length)] : null;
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
      if (this.penguinSite && B.bluepenguin) {
        for (let i = 0; i < 14; i++) this.spawnMammal(game, B.bluepenguin);
        for (let i = 0; i < 10; i++) this.spawnMammal(game, B.blackpenguin);
        this.want.bluepenguin = 14;
        this.want.blackpenguin = 10;
      }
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
        if (have < this.want[id]) this.spawnMammal(game, SL.Species.byId[id]);
      }
    }
  };

  SL.Frost = Frost;
  SL.Orca = Orca;
  SL.IsleMammal = IsleMammal;
})(window.SL);
