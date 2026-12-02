/**
 * Burrows: the rustjaws' tunnels under the sand, and the Wormstalker that
 * digs its own.
 *
 * Rustjaws live underground now. Each warren is a cluster of holes in the
 * sand joined by tunnels, with a scrap stock piled beside its main hole. A
 * rustjaw spends most of its time down there; it comes out of one hole or
 * another mostly to fetch scrap, which it carries back down and adds to the
 * stock, and only now and then to hunt. The tunnels themselves are not
 * somewhere you can swim - you see the holes, the stock, and what comes out.
 *
 * The Wormstalker is a leviathan that lives in the same network and makes it
 * bigger: a long segmented rustjaw that dives into the sand and comes up
 * somewhere else, through a hole that was not there before.
 */
(function (SL) {
  'use strict';

  const _v = new THREE.Vector3();
  const _w = new THREE.Vector3();

  /** Holes per warren, and how far they spread from its middle. */
  const HOLES = 4;
  const SPREAD = 16;
  /** Underground, things are kept well below the floor and out of sight. */
  const BURY = 60;

  function ground(x, z) {
    return SL.Terrain ? SL.Terrain.surfaceAt(x, z) : SL.Biomes.floorHeightAt(x, z);
  }

  function clearSpot(x, z) {
    if (SL.Wreck && (SL.Wreck.inCrater(x, z) || SL.Wreck.covers(x, z, 4))) return false;
    if (SL.LobsterCave && SL.LobsterCave.covers(x, z, 4)) return false;
    if (SL.Hollows && SL.Hollows.covers(x, z, 6)) return false;
    return ground(x, z) < SL.WATER_LEVEL - 4;
  }

  const Burrows = {
    warrens: [],
    holes: [],

    reset() {
      this.warrens = [];
      this.holes = [];
      this.group = null;
    },

    /** A hole in the sand: a dark mouth and a ring of spoil round it. */
    makeHole(game, x, z, dug) {
      const y = ground(x, z);
      const g = new THREE.Group();
      const mouth = new THREE.Mesh(new THREE.CircleGeometry(dug ? 2.2 : 1.4, 18),
        new THREE.MeshBasicMaterial({ color: 0x050505 }));
      mouth.rotation.x = -Math.PI / 2;
      mouth.position.y = 0.06;
      g.add(mouth);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(dug ? 2.4 : 1.6, dug ? 0.55 : 0.35, 6, 18),
        game.materials.surface);
      rim.geometry.setAttribute('color', new THREE.BufferAttribute(
        new Float32Array(rim.geometry.attributes.position.count * 3).map((_, i) => [0.62, 0.52, 0.36][i % 3]), 3));
      rim.rotation.x = -Math.PI / 2;
      rim.position.y = 0.1;
      g.add(rim);
      g.position.set(x, y, z);
      game.addToWorld(g);
      const hole = { x, y, z, dug: !!dug, mesh: g };
      this.holes.push(hole);
      return hole;
    },

    /**
     * A warren where a rustjaw lives: holes round its home, and the scrap
     * stock beside the first of them.
     */
    warrenFor(game, at) {
      this.game = game;
      for (const w of this.warrens) {
        if (Math.hypot(w.x - at.x, w.z - at.z) < 160) return w;
      }
      if (!clearSpot(at.x, at.z)) return null;
      const w = { x: at.x, z: at.z, holes: [], stock: 0, pile: null };
      for (let i = 0; i < HOLES * 3 && w.holes.length < HOLES; i++) {
        const a = Math.random() * Math.PI * 2, r = i === 0 ? 0 : 6 + Math.random() * SPREAD;
        const x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r;
        if (!clearSpot(x, z)) continue;
        if (w.holes.some((h) => Math.hypot(h.x - x, h.z - z) < 5)) continue;
        w.holes.push(this.makeHole(game, x, z, false));
      }
      if (!w.holes.length) return null;
      // The scrap stock: a heap by the main hole, growing as they fill it.
      const main = w.holes[0];
      w.pile = new THREE.Group();
      w.pile.position.set(main.x + 3, main.y, main.z + 1);
      game.addToWorld(w.pile);
      w.stock = 4 + Math.floor(Math.random() * 5);
      this.drawPile(w);
      this.warrens.push(w);
      return w;
    },

    /** The heap, as one mesh: a plate for every piece in the stock, up to a point. */
    drawPile(w) {
      const n = Math.min(w.stock, 18);
      if (w.drawn === n) return;
      w.drawn = n;
      const mesh = new SL.MeshData();
      const colours = [new THREE.Color(0.42, 0.29, 0.20), new THREE.Color(0.48, 0.35, 0.23),
        new THREE.Color(0.30, 0.31, 0.31), new THREE.Color(0.54, 0.35, 0.16)];
      for (let i = 0; i < n; i++) {
        const piece = new SL.MeshData();
        SL.Geo.box(piece, 0, 0, 0, 0.45 + (i % 3) * 0.15, 0.06, 0.3 + (i % 2) * 0.15, colours[i % 4]);
        const a = i * 2.39, r = 0.3 + (i % 5) * 0.25;
        const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((i % 3 - 1) * 0.3, a, (i % 2 - 0.5) * 0.4))
          .setPosition(Math.cos(a) * r, 0.08 + Math.floor(i / 5) * 0.14, Math.sin(a) * r);
        mesh.append(piece, m);
      }
      mesh.computeNormals();
      if (w.pileMesh) { w.pile.remove(w.pileMesh); w.pileMesh.geometry.dispose(); }
      w.pileMesh = new THREE.Mesh(mesh.toGeometry(), this.game ? this.game.materials.surface : undefined);
      w.pile.add(w.pileMesh);
    },

    /** Somebody brought one home. */
    stockUp(w) {
      w.stock++;
      this.drawPile(w);
    },

    /** Every rustjaw gets a warren, and most of them start at home. */
    settle(game) {
      for (const s of game.stalkers) {
        const w = this.warrenFor(game, s.territory);
        if (!w) continue;
        s.burrow = w;
        if (Math.random() < 0.7) s.goUnder(Math.random() * 60);
        else s.outFor = SL.randRange(30, 70);
      }
    },

    nearestHole(at, warren) {
      let best = null, bd = Infinity;
      for (const h of (warren ? warren.holes : this.holes)) {
        const d = (h.x - at.x) * (h.x - at.x) + (h.z - at.z) * (h.z - at.z);
        if (d < bd) { bd = d; best = h; }
      }
      return best;
    },

    BURY
  };

  SL.Burrows = Burrows;

  // ---------------------------------------------------------------------------
  // The Wormstalker
  // ---------------------------------------------------------------------------

  const LABELS = {
    buried: 'under the sand',
    rising: 'coming up',
    roam: 'nosing about',
    hunt: 'coming for you',
    diving: 'going under'
  };

  /**
   * A twenty-four metre rustjaw built like a worm. Its body is a chain, and
   * every link follows exactly where the head has been - so it bends round
   * corners, and goes down into a hole the way the head went, a piece at a
   * time. It cannot swim through rock or wreck; it goes under them, through
   * the sand, and comes up the other side.
   */
  class Wormstalker extends SL.Creature {
    constructor(game, species, x, z) {
      const y = ground(x, z) - BURY;
      super(game, species, x, y, z);
      this.home = new THREE.Vector3(x, 0, z);
      this.range = 220;
      this.state = 'buried';
      this.stateTimer = 0;
      this.buriedFor = SL.randRange(5, 20);
      this.heading = Math.random() * Math.PI * 2;
      this.pitch = 0;
      this.speed = 0;
      this.target = new THREE.Vector3();
      this.hole = null;
      this.biteCooldown = 0;
      // The path the head has taken, newest first: points spaced along it.
      this.trail = [];
      this.trailStep = this.bodyLength / Math.max(1, this.segmentMeshes.length) / 2;
      this.object.visible = false;
      this.underground = true;
    }

    get stateLabel() { return LABELS[this.state] || ''; }
    get hunting() { return !this.dead && this.state === 'hunt'; }

    enterState(state) {
      this.state = state;
      this.stateTimer = 0;
    }

    /** Where to come up next: an old hole, or a new one of its own digging. */
    pickHole() {
      const holes = SL.Burrows.holes.filter((h) => Math.hypot(h.x - this.home.x, h.z - this.home.z) < this.range);
      const p = this.game.player.position;
      // It is drawn to wherever the diver is, if the diver is in its ground.
      const near = Math.hypot(p.x - this.home.x, p.z - this.home.z) < this.range;
      if (holes.length && Math.random() < 0.6) {
        holes.sort((a, b) => (near ? Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z) : Math.random() - 0.5));
        return holes[Math.floor(Math.random() * Math.min(3, holes.length))];
      }
      // Dig a new one.
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2, r = Math.random() * this.range * 0.8;
        const cx = near && i < 6 ? p.x : this.home.x, cz = near && i < 6 ? p.z : this.home.z;
        const x = cx + Math.cos(a) * (near && i < 6 ? 20 + Math.random() * 25 : r);
        const z = cz + Math.sin(a) * (near && i < 6 ? 20 + Math.random() * 25 : r);
        if (clearSpot(x, z)) {
          const hole = SL.Burrows.makeHole(this.game, x, z, true);
          if (this.game.player.position.distanceTo(_w.set(hole.x, hole.y, hole.z)) < 70) this.game.hud.toast('The sand heaves - something is digging up from below');
          return hole;
        }
      }
      return holes[0] || null;
    }

    pickRoam() {
      const a = Math.random() * Math.PI * 2, r = 10 + Math.random() * 40;
      const from = this.hole || this.position;
      const x = from.x + Math.cos(a) * r, z = from.z + Math.sin(a) * r;
      this.target.set(x, Math.min(ground(x, z) + SL.randRange(3, 9), SL.WATER_LEVEL - 4), z);
    }

    provoke(threat) { if (!this.dead && !this.underground) this.enterState('hunt'); }
    onHurt() { if (!this.underground && this.state !== 'diving') this.enterState('hunt'); }

    onDeath() {
      SL.Pickup.burst(this.game, 'tooth', this.position, 12);
      SL.Pickup.burst(this.game, 'titanium', this.position, 10);
      SL.Pickup.burst(this.game, 'gold', this.position, 4);
      this.game.hud.toast('The Wormstalker goes limp, half out of the sand');
      this.object.visible = true;
      this.underground = false;
    }

    /** Steering, and the head's own position; the body follows the trail. */
    update(dt) {
      if (this.dead) {
        this.deathTimer += dt;
        if (this.deathTimer > 30) this.destroy();
        return;
      }
      this.stateTimer += dt;
      this.biteCooldown = Math.max(0, this.biteCooldown - dt);
      const S = this.species;
      const p = this.position;
      const player = this.game.player;

      if (this.state === 'buried') {
        this.underground = true;
        this.object.visible = false;
        if (this.stateTimer > this.buriedFor) {
          this.hole = this.pickHole();
          if (!this.hole) { this.stateTimer = 0; return; }
          // Up from under the hole, nose first.
          p.set(this.hole.x, this.hole.y - this.bodyLength * 0.6, this.hole.z);
          this.trail = [];
          this.heading = Math.random() * Math.PI * 2;
          this.pitch = Math.PI / 2 - 0.1;
          this.underground = false;
          this.object.visible = true;
          this.enterState('rising');
          if (this.game.player.position.distanceTo(_w.set(this.hole.x, this.hole.y, this.hole.z)) < 80) this.game.hud.toast('The Wormstalker is coming out of the sand');
        }
        return;
      }

      let want = null, speed = S.cruiseSpeed;
      if (this.state === 'rising') {
        // Straight up out of the hole until its head is well clear.
        want = _v.set(0, 1, 0);
        speed = 4;
        if (p.y > this.hole.y + 6) { this.pickRoam(); this.enterState('roam'); this.outFor = SL.randRange(30, 60); }
      } else if (this.state === 'diving') {
        // Into the hole, head first, and on down until the tail is in too.
        if (p.y > this.hole.y + 1) {
          want = _w.set(this.hole.x, this.hole.y - 2, this.hole.z).sub(p).normalize();
          speed = 5;
        } else {
          want = _v.set(0, -1, 0);
          speed = 5;
          if (p.y < this.hole.y - this.bodyLength * 1.05) {
            p.y = this.hole.y - BURY;
            this.buriedFor = SL.randRange(15, 40);
            this.enterState('buried');
            return;
          }
        }
      } else {
        const distance = player.dead ? Infinity : player.position.distanceTo(p);
        const inRange = Math.hypot(player.position.x - this.home.x, player.position.z - this.home.z) < this.range * 1.3;
        const hidden = SL.Wreck && SL.Wreck.isInside(player.position);
        if (this.state === 'roam' && distance < S.senseRadius && inRange && !hidden && player.position.y < SL.WATER_LEVEL - 1) {
          this.enterState('hunt');
          this.game.hud.toast('The Wormstalker has your scent');
        }
        if (this.state === 'hunt') {
          speed = S.sprintSpeed;
          want = _w.subVectors(player.position, p).normalize();
          if (distance < this.bodyLength * 0.08 + 2.2 && this.biteCooldown <= 0) {
            this.biteCooldown = S.biteInterval;
            this.jawOpen = 1;
            this.game.audio.bite(0);
            player.hurt(S.biteDamage, this);
          }
          if (distance > S.senseRadius * 1.8 || !inRange || hidden || this.stateTimer > 25) {
            this.hole = SL.Burrows.nearestHole(p) || this.pickHole();
            this.enterState('diving');
          }
        } else {
          // Roaming, a while, then back under.
          this.outFor -= dt;
          if (p.distanceTo(this.target) < 4 || this.stateTimer > 15) { this.pickRoam(); this.stateTimer = 0; }
          want = _w.subVectors(this.target, p).normalize();
          if (this.outFor <= 0) {
            this.hole = Math.random() < 0.5 ? SL.Burrows.nearestHole(p) : this.pickHole();
            if (this.hole) this.enterState('diving');
          }
        }
        // Above ground it is solid like anything else: no swimming through
        // rock, coral or the wreck - and never down into the sand except by
        // a hole.
        const floor = ground(p.x, p.z) + 1.5;
        if (p.y < floor + 1) want.y = Math.max(want.y, 0.6);
      }

      // Turn towards where it wants to go - a worm turns, it does not snap.
      const wantHeading = Math.atan2(want.x, want.z);
      const wantPitch = Math.asin(SL.clamp(want.y, -1, 1));
      const turn = this.state === 'hunt' ? 1.6 : 1.1;
      this.heading = SL.dampAngle(this.heading, wantHeading, turn, dt);
      this.pitch = SL.damp(this.pitch, wantPitch, this.state === 'rising' || this.state === 'diving' ? 4 : turn, dt);
      this.speed = SL.damp(this.speed, speed, 2, dt);
      const cp = Math.cos(this.pitch);
      _v.set(Math.sin(this.heading) * cp, Math.sin(this.pitch), Math.cos(this.heading) * cp);
      p.addScaledVector(_v, this.speed * dt);

      if (this.state !== 'rising' && this.state !== 'diving') {
        if (SL.Solids && SL.Solids.count) {
          const fix = SL.Solids.correction(p, 1.4, _w);
          if (fix) p.add(fix);
        }
        if (SL.Wreck) {
          const fix = SL.Wreck.keepOut(p, 3, _w);
          if (fix) p.add(fix);
        }
        if (p.y > SL.WATER_LEVEL - 2) p.y = SL.WATER_LEVEL - 2;
      }

      this.layBody();
      this.jawOpen = SL.damp(this.jawOpen, this.state === 'hunt' ? 0.6 : 0.15, 3, dt);
    }

    /**
     * The chain, laid along the trail. The head points the way it is going;
     * each link after it points from where it is to where the link ahead of
     * it is - which is what makes the whole body follow the head's path.
     */
    layBody() {
      const p = this.position;
      const last = this.trail[0];
      if (!last || last.distanceTo(p) >= this.trailStep) {
        this.trail.unshift(p.clone());
        const keep = this.segmentMeshes.length * 2 + 4;
        if (this.trail.length > keep) this.trail.length = keep;
      }
      // The head.
      this.object.rotation.set(0, 0, 0);
      this.object.rotation.order = 'YXZ';
      this.object.rotation.y = this.heading;
      this.object.rotation.x = -this.pitch;

      // Each link, relative to the one ahead of it.
      let prevYaw = this.heading, prevPitch = this.pitch;
      const segs = this.segmentMeshes;
      for (let i = 1; i < segs.length; i++) {
        const a = this.trail[Math.min(this.trail.length - 1, (i - 1) * 2)];
        const b = this.trail[Math.min(this.trail.length - 1, i * 2)];
        if (!a || !b || a === b) { segs[i].rotation.set(0, 0, 0); continue; }
        _v.subVectors(a, b);
        if (_v.lengthSq() < 1e-6) { segs[i].rotation.set(0, 0, 0); continue; }
        _v.normalize();
        const yaw = Math.atan2(_v.x, _v.z);
        const pitch = Math.asin(SL.clamp(_v.y, -1, 1));
        let dy = yaw - prevYaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        segs[i].rotation.order = 'YXZ';
        segs[i].rotation.set(-(pitch - prevPitch), SL.clamp(dy, -0.9, 0.9), 0);
        prevYaw = yaw; prevPitch = pitch;
      }
    }
  }

  SL.Wormstalker = Wormstalker;
})(window.SL);
