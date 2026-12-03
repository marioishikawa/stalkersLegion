/**
 * The Octopus Coral.
 *
 * A coral that is mostly arms: a knobbly stony base on the reef with eight
 * long tentacles standing up out of it, swaying in the current. Plankton drifts
 * past all day - tiny pale motes in the water round it - and the tentacles are
 * sticky. Whatever touches one stays on it, and the arm curls down and puts it
 * in the mouth in the middle, and straightens up again for the next.
 *
 * It cannot be scanned. Point the scanner at it and the scanner gives up: the
 * arms never hold still and the sticky film on them throws the reading off.
 *
 * Lives on the coral seamounts of Staqrust, and on Vireth's Magma Reef in
 * reds and golds. Purely scenery as far as anything
 * else is concerned: nothing eats it, it hurts nobody, and the stony base is
 * as solid as any rock.
 */
(function (SL) {
  'use strict';

  const ARMS = 8;
  const LINKS = 6;
  const LINK = 0.34;
  const MOTES = 36;
  const CLOUD = 4.2;
  const SHOW = 70;
  const STICK = 0.38;

  const _p = new THREE.Vector3();
  const _q = new THREE.Vector3();
  const _forward = new THREE.Vector3();

  let shared = null;

  /** A soft round speck, so close up the plankton is a glow and not a square. */
  function softDot() {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.6)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  }
  function parts() {
    if (shared) return shared;
    const links = [];
    for (let i = 0; i < LINKS; i++) {
      const r0 = SL.lerp(0.09, 0.035, i / LINKS), r1 = SL.lerp(0.09, 0.035, (i + 1) / LINKS);
      const g = new THREE.CylinderGeometry(r1, r0, LINK, 7, 1);
      g.translate(0, LINK / 2, 0);
      links.push(g);
    }
    shared = {
      links,
      tip: new THREE.SphereGeometry(0.07, 8, 6),
      arm: new THREE.MeshLambertMaterial({ color: 0xc8607a }),
      armOrange: new THREE.MeshLambertMaterial({ color: 0xe08a4a }),
      sticky: new THREE.MeshBasicMaterial({ color: 0xffe7a8 }),
      base: new THREE.MeshLambertMaterial({ color: 0x8a5a66 }),
      // Vireth's: the same animal in the colours of a hotter sea.
      hotArm: new THREE.MeshLambertMaterial({ color: 0xe0482a }),
      hotArmGold: new THREE.MeshLambertMaterial({ color: 0xf0b030 }),
      hotSticky: new THREE.MeshBasicMaterial({ color: 0xfff27a }),
      hotBase: new THREE.MeshLambertMaterial({ color: 0x5a2a1e }),
      mouth: new THREE.MeshBasicMaterial({ color: 0x40121c }),
      mote: new THREE.PointsMaterial({ color: 0xdfffe0, size: 0.07, transparent: true, opacity: 0.9,
        depthWrite: false, blending: THREE.AdditiveBlending, map: softDot() })
    };
    // Shared between worlds: not disposed when the ocean is torn down.
    for (const g of links) g.userData.shared = true;
    shared.tip.userData.shared = true;
    return shared;
  }

  class Colony {
    constructor(game, x, z, seed) {
      const P = parts();
      this.game = game;
      const y = SL.Terrain ? SL.Terrain.surfaceAt(x, z) : SL.Biomes.floorHeightAt(x, z);
      this.at = new THREE.Vector3(x, y, z);
      this.group = new THREE.Group();
      this.group.position.copy(this.at);
      this.group.rotation.y = seed * 6.28;
      this.scale = 0.85 + (seed * 7.3 % 1) * 0.5;
      this.group.scale.setScalar(this.scale);

      // The stony base: a squat dome with a dark mouth in the top of it.
      const hot = !!(SL.Planet && SL.Planet.onVireth);
      const armA = hot ? P.hotArm : P.arm, armB = hot ? P.hotArmGold : P.armOrange;
      const base = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hot ? P.hotBase : P.base);
      base.scale.set(1, 0.55, 1);
      this.group.add(base);
      const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.17, 10), P.mouth);
      mouth.rotation.x = -Math.PI / 2;
      mouth.position.y = 0.335;
      this.group.add(mouth);
      this.mouth = new THREE.Vector3(0, 0.36, 0);

      // The arms: chains of links, each hung from the one below.
      this.arms = [];
      for (let a = 0; a < ARMS; a++) {
        const root = new THREE.Group();
        const ang = (a / ARMS) * Math.PI * 2;
        root.position.set(Math.cos(ang) * 0.36, 0.22, Math.sin(ang) * 0.36);
        root.rotation.order = 'YXZ';
        root.rotation.y = -ang + Math.PI / 2;
        root.rotation.x = 0.3;
        this.group.add(root);
        const links = [];
        let parent = root;
        for (let i = 0; i < LINKS; i++) {
          const m = new THREE.Mesh(P.links[i], a % 2 ? armB : armA);
          if (i > 0) m.position.y = LINK;
          parent.add(m);
          links.push(m);
          parent = m;
        }
        const tip = new THREE.Mesh(P.tip, hot ? P.hotSticky : P.sticky);
        tip.position.y = LINK;
        parent.add(tip);
        this.arms.push({ links, tip, phase: a * 1.7 + seed * 9, curl: 0, want: 0, mote: -1 });
      }

      // The plankton round it.
      this.motes = [];
      const positions = new Float32Array(MOTES * 3);
      for (let i = 0; i < MOTES; i++) {
        const m = { p: new THREE.Vector3(), v: new THREE.Vector3(), arm: -1 };
        this.respawn(m, true);
        this.motes.push(m);
      }
      this.cloud = new THREE.BufferGeometry();
      this.cloud.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      this.points = new THREE.Points(this.cloud, P.mote);
      this.points.frustumCulled = false;
      // In world space, so it is not turned or scaled with the coral.
      this.cloudGroup = new THREE.Group();
      this.cloudGroup.add(this.points);
      this.eaten = 0;
    }

    /** A mote drifting in from somewhere round the edge of the cloud. */
    respawn(m, anywhere) {
      const a = Math.random() * Math.PI * 2;
      const r = anywhere ? Math.random() * CLOUD : CLOUD * (0.8 + Math.random() * 0.2);
      m.p.set(this.at.x + Math.cos(a) * r, this.at.y + 0.5 + Math.random() * 2.6, this.at.z + Math.sin(a) * r);
      m.v.set((Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.2);
      m.arm = -1;
    }

    update(dt, t) {
      const g = this.group;
      g.updateMatrixWorld(true);

      // The arms sway, each a beat behind the next, and curl when fed.
      for (let a = 0; a < this.arms.length; a++) {
        const arm = this.arms[a];
        arm.curl = SL.damp(arm.curl, arm.want, arm.want > arm.curl ? 1.6 : 0.9, dt);
        for (let i = 0; i < LINKS; i++) {
          const sway = Math.sin(t * 0.9 + arm.phase - i * 0.55) * (0.08 + i * 0.03);
          arm.links[i].rotation.x = sway - arm.curl * 0.5;
          arm.links[i].rotation.z = Math.sin(t * 0.6 + arm.phase * 1.3 - i * 0.4) * 0.06;
        }
      }
      g.updateMatrixWorld(true);

      // The plankton: drifting, gently drawn in towards the coral by the
      // current it makes, stuck fast to any arm it touches.
      const mouth = g.localToWorld(_q.copy(this.mouth));
      const pos = this.cloud.attributes.position.array;
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        if (m.arm >= 0) {
          const arm = this.arms[m.arm];
          arm.tip.getWorldPosition(m.p);
          // Brought all the way down: into the mouth with it.
          if (arm.curl > 0.9 || m.p.distanceTo(mouth) < 0.25) {
            arm.want = 0;
            arm.mote = -1;
            this.eaten++;
            this.respawn(m, false);
          }
        } else {
          _p.subVectors(this.at, m.p).setY(0);
          const d = _p.length();
          if (d > 0.01) m.v.addScaledVector(_p, (0.06 / d) * dt);
          m.v.x += (Math.random() - 0.5) * 0.12 * dt;
          m.v.y += (Math.random() - 0.5) * 0.08 * dt + (this.at.y + 1.6 - m.p.y) * 0.02 * dt;
          m.v.z += (Math.random() - 0.5) * 0.12 * dt;
          m.v.multiplyScalar(Math.max(0, 1 - 0.4 * dt));
          m.p.addScaledVector(m.v, dt);
          if (d > CLOUD * 1.4 || m.p.y < this.at.y + 0.1) this.respawn(m, false);
          // Touching a free arm's tip, or anywhere along it: it sticks.
          for (let a = 0; a < this.arms.length; a++) {
            const arm = this.arms[a];
            if (arm.mote >= 0 || arm.curl > 0.2) continue;
            arm.tip.getWorldPosition(_forward);
            const reach = STICK * this.scale;
            if (_forward.distanceToSquared(m.p) < reach * reach) {
              m.arm = a;
              arm.mote = i;
              arm.want = 1;
              break;
            }
            arm.links[3].getWorldPosition(_forward);
            if (_forward.distanceToSquared(m.p) < reach * reach * 0.6) {
              m.arm = a;
              arm.mote = i;
              arm.want = 1;
              break;
            }
          }
        }
        pos[i * 3] = m.p.x; pos[i * 3 + 1] = m.p.y; pos[i * 3 + 2] = m.p.z;
      }
      this.cloud.attributes.position.needsUpdate = true;
    }
  }

  const OctoCoral = {
    colonies: [],
    lastNotice: -99,

    /** Plants the colonies, after the rest of the ocean is in place. */
    place(game) {
      this.game = game;
      this.colonies = [];
      // Staqrust's coral seamounts, and Vireth's Magma Reef.
      if (!SL.Planet || (SL.Planet.current !== 1 && SL.Planet.current !== 2)) return;
      const coral = SL.Biomes.byId.coral;
      if (!coral) return;
      const spots = [];
      for (let tries = 0; tries < 400 && spots.length < 26; tries++) {
        const c = SL.Biomes.randomPointIn(coral);
        if (!c) break;
        const y = SL.Biomes.floorHeightAt(c.x, c.z);
        if (y > SL.WATER_LEVEL - 4) continue;
        if (SL.Wreck && SL.Wreck.covers && SL.Wreck.covers(c.x, c.z, 4)) continue;
        if (SL.Hollows && SL.Hollows.covers(c.x, c.z, 4)) continue;
        if (SL.LobsterCave && SL.LobsterCave.covers(c.x, c.z, 4)) continue;
        if (spots.some((s) => Math.hypot(s.x - c.x, s.z - c.z) < 14)) continue;
        // Not on top of a boulder.
        if (SL.Solids && SL.Solids.correction(_p.set(c.x, y + 0.3, c.z), 0.7, _q)) continue;
        spots.push(c);
      }
      spots.forEach((s, i) => {
        const col = new Colony(game, s.x, s.z, SL.hash(i, 31, 7));
        game.addToWorld(col.group);
        game.addToWorld(col.cloudGroup);
        if (SL.Solids) SL.Solids.add(s.x, col.at.y + 0.05, s.z, 0.55 * col.scale);
        this.colonies.push(col);
      });
    },

    update(dt) {
      const game = this.game;
      if (!game || !this.colonies.length) return;
      const eye = game.player.position;
      const t = game.time;
      for (const c of this.colonies) {
        const near = c.at.distanceToSquared(eye) < SHOW * SHOW;
        c.group.visible = near;
        c.cloudGroup.visible = near;
        if (near) c.update(dt, t);
      }
    },

    /** The colony the diver is pointing the scanner at, if any. */
    aimedAt(origin, forward, minDot) {
      let best = null, bestDot = minDot;
      for (const c of this.colonies) {
        _p.copy(c.at); _p.y += 0.8;
        _p.sub(origin);
        if (_p.length() > 16) continue;
        const dot = _p.normalize().dot(forward);
        if (dot > bestDot) { bestDot = dot; best = c; }
      }
      return best ? { colony: best, dot: bestDot } : null;
    },

    /** Called by the scanner: it will not take a reading of this one. */
    refuseScan() {
      const game = this.game;
      if (game.time - this.lastNotice < 3) return;
      this.lastNotice = game.time;
      game.hud.toast('Octopus Coral — can\'t be scanned: its sticky arms never hold still');
    }
  };

  SL.OctoCoral = OctoCoral;
})(window.SL);
