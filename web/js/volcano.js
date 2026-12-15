/**
 * Fire Mountain: Vireth's volcano, dressed.
 *
 * The cone itself is part of the sea floor (see biomes.js). This adds what
 * makes it a volcano: a pool of glowing lava in the crater that pulses as it
 * churns, streams of lava running down the slopes into the sea, an orange
 * light that colours everything near it, and smoke rising out of the top.
 */
(function (SL) {
  'use strict';

  const SMOKE = 14;

  const Volcano = {
    group: null,

    build(game) {
      this.game = game;
      this.group = null;
      const v = SL.Biomes.volcano;
      if (!v) return;
      const B = SL.Biomes;
      const g = new THREE.Group();

      // The lava, unlit so it glows, in a material all its own so it can pulse.
      this.lava = new THREE.MeshBasicMaterial({ color: 0xff5a12, side: THREE.DoubleSide });
      this.crust = new THREE.MeshBasicMaterial({ color: 0xffb030, side: THREE.DoubleSide, transparent: true, opacity: 0.7 });

      // The pool, filling the bottom of the crater.
      const floor = B.floorHeightAt(v.x, v.z);
      this.poolY = floor + 2.2;
      const pool = new THREE.Mesh(new THREE.CircleGeometry(v.craterRadius * 0.9, 28), this.lava);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(v.x, this.poolY, v.z);
      g.add(pool);
      const skin = new THREE.Mesh(new THREE.CircleGeometry(v.craterRadius * 0.55, 20), this.crust);
      skin.rotation.x = -Math.PI / 2;
      skin.position.set(v.x, this.poolY + 0.05, v.z);
      g.add(skin);
      this.skin = skin;

      // Streams down the slopes: ribbons laid on the ground from the rim down
      // into the water, each wandering a little as it goes.
      for (let s = 0; s < 5; s++) {
        const a0 = s * 1.31 + SL.hash(s, 41, 7) * 0.6;
        const pts = [];
        for (let r = v.craterRadius * 0.9; r < v.coneRadius * 1.35; r += 2.5) {
          const a = a0 + Math.sin(r * 0.08 + s) * 0.12;
          const x = v.x + Math.cos(a) * r, z = v.z + Math.sin(a) * r;
          const y = B.floorHeightAt(x, z);
          pts.push(new THREE.Vector3(x, y + 0.18, z));
          if (y < SL.WATER_LEVEL - 1) break;
        }
        if (pts.length < 2) continue;
        const pos = [];
        for (let i = 0; i < pts.length - 1; i++) {
          const p = pts[i], q = pts[i + 1];
          const dir = new THREE.Vector3().subVectors(q, p).setY(0).normalize();
          const side = new THREE.Vector3(-dir.z, 0, dir.x);
          const w0 = SL.lerp(1.6, 0.6, i / pts.length), w1 = SL.lerp(1.6, 0.6, (i + 1) / pts.length);
          const a = p.clone().addScaledVector(side, w0), b = p.clone().addScaledVector(side, -w0);
          const c = q.clone().addScaledVector(side, -w1), d = q.clone().addScaledVector(side, w1);
          pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.add(new THREE.Mesh(geo, this.lava));
      }

      // Light from the crater, warm on the rock all round it.
      this.light = new THREE.PointLight(0xff6a20, 1.6, 90, 1.4);
      this.light.position.set(v.x, this.poolY + 6, v.z);
      g.add(this.light);

      // Smoke, rising out of the top and fading as it climbs.
      if (!SL._softGlow) {
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.45)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
        SL._softGlow = new THREE.CanvasTexture(c);
      }
      this.smoke = [];
      for (let i = 0; i < SMOKE; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: SL._softGlow, color: 0x3a3430,
          transparent: true, opacity: 0, depthWrite: false, fog: false }));
        g.add(sp);
        this.smoke.push({ sp, t: i / SMOKE, drift: SL.hash(i, 51, 3) * Math.PI * 2 });
      }

      g.userData.volcano = true;
      game.addToWorld(g);
      this.group = g;
      this.v = v;
    },

    update(dt) {
      if (!this.group) return;
      const t = this.game.time;
      // The lava breathes: brighter and dimmer, never still.
      const pulse = 0.5 + 0.3 * Math.sin(t * 1.7) + 0.2 * Math.sin(t * 4.3 + 1);
      this.lava.color.setRGB(1, 0.28 + pulse * 0.18, 0.04 + pulse * 0.04);
      this.crust.opacity = 0.45 + pulse * 0.35;
      this.skin.rotation.z += dt * 0.05;
      this.light.intensity = 1.2 + pulse * 0.8;
      const v = this.v;
      for (const s of this.smoke) {
        s.t = (s.t + dt * 0.04) % 1;
        const h = s.t * 60;
        s.sp.position.set(v.x + Math.cos(s.drift + s.t * 2) * s.t * 14, this.poolY + 4 + h, v.z + Math.sin(s.drift + s.t * 2) * s.t * 14);
        s.sp.scale.setScalar(8 + s.t * 34);
        s.sp.material.opacity = Math.sin(s.t * Math.PI) * 0.45;
      }
    }
  };

  SL.Volcano = Volcano;
})(window.SL);
