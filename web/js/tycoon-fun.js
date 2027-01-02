/**
 * Aquarium Simulator, the fun layer:
 *  - Walk mode: be a person in your own aquarium. W A S D walk, Shift run,
 *    Space jump, up and down the stairs. Walk up to a tank: E feed, C clean,
 *    F feeding show, R look inside. Fish swim over to the glass to see you.
 *  - Cheer: "+$12" pops over visitors, coin sounds, sparkles when fish and
 *    tanks arrive, XP and levels with a LEVEL UP banner, confetti and a prize.
 */
(function (SL) {
  'use strict';

  const T = SL.Tycoon;
  if (!T) return;
  const L = T._lib;
  const V3 = () => new THREE.Vector3();

  const xpFor = (lv) => 60 + lv * 45;

  const base = {
    start: T.start, stop: T.stop, frame: T.frame, updateCamera: T.updateCamera,
    spawnVisitor: T.spawnVisitor, buildUI: T.buildUI, refreshTop: T.refreshTop, bindInput: T.bindInput, unbindInput: T.unbindInput,
    toggleGhost: T.toggleGhost, updateVisitors: T.updateVisitors
  };

  Object.assign(T, {
    start(game, world) {
      this.walk = null;
      this.pops = [];
      this.sparks = [];
      this._seen = null;
      base.start.call(this, game, world);
      const st = this.state;
      st.xp = st.xp || 0;
      st.level = st.level || 1;
      this.refreshLevel();
    },

    stop() {
      this.walk = null;
      base.stop.call(this);
    },

    // ---------- sounds ----------
    coin(big) {
      const a = this.game.audio;
      if (!a || !a.tone) return;
      const now = performance.now();
      if (!big && now - (this._coinT || 0) < 90) return;
      this._coinT = now;
      a.tone(big ? 1320 : 1568, 'square', big ? 0.05 : 0.025, 0.002, 0.07);
      setTimeout(() => a.tone(big ? 1760 : 2093, 'square', big ? 0.05 : 0.025, 0.002, 0.12), 70);
      if (big) setTimeout(() => a.tone(2637, 'triangle', 0.05, 0.002, 0.25), 150);
    },

    fanfare() {
      const a = this.game.audio;
      if (!a || !a.tone) return;
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => setTimeout(() => a.tone(f, 'triangle', 0.08, 0.005, i === 5 ? 0.6 : 0.18), i * 110));
    },

    // ---------- pop-up numbers ----------
    pop(pos, text, cls) {
      if (!this.el || !this.el.pops) return;
      const el = document.createElement('div');
      el.className = 'ty-pop ' + (cls || '');
      el.textContent = text;
      this.el.pops.appendChild(el);
      this.pops.push({ el, pos: pos ? pos.clone() : null, t: 0 });
      if (this.pops.length > 40) { const o = this.pops.shift(); o.el.remove(); }
    },

    updatePops(dt) {
      const cv = this.game.canvas.getBoundingClientRect();
      const w = this.split ? cv.width / 2 : cv.width;
      const p = V3();
      for (const o of this.pops.slice()) {
        o.t += dt;
        if (o.t > 1.4) { o.el.remove(); this.pops.splice(this.pops.indexOf(o), 1); continue; }
        if (!o.pos) continue;
        p.copy(o.pos).project(this.camera);
        if (p.z > 1 || Math.abs(p.x) > 1.2 || Math.abs(p.y) > 1.2) { o.el.style.display = 'none'; continue; }
        o.el.style.display = '';
        o.el.style.left = (cv.left + (p.x + 1) / 2 * w) + 'px';
        o.el.style.top = (cv.top + (1 - p.y) / 2 * cv.height) + 'px';
      }
    },

    // ---------- sparkles ----------
    sparkle(pos, color, n) {
      n = n || 40;
      const geo = new THREE.BufferGeometry();
      const arr = new Float32Array(n * 3);
      const vel = [];
      for (let i = 0; i < n; i++) {
        arr[i * 3] = pos.x; arr[i * 3 + 1] = pos.y; arr[i * 3 + 2] = pos.z;
        const a = Math.random() * Math.PI * 2, u = Math.random();
        vel.push(new THREE.Vector3(Math.cos(a) * (1 + u * 3), 2 + Math.random() * 5, Math.sin(a) * (1 + u * 3)));
      }
      geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const mat = new THREE.PointsMaterial({ color: color || 0xffe066, size: 0.28, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const pts = new THREE.Points(geo, mat);
      this.scene.add(pts);
      this.sparks.push({ pts, vel, t: 0 });
    },

    updateSparks(dt) {
      for (const s of this.sparks.slice()) {
        s.t += dt;
        const a = s.pts.geometry.attributes.position;
        for (let i = 0; i < s.vel.length; i++) {
          s.vel[i].y -= 9 * dt;
          a.array[i * 3] += s.vel[i].x * dt;
          a.array[i * 3 + 1] += s.vel[i].y * dt;
          a.array[i * 3 + 2] += s.vel[i].z * dt;
        }
        a.needsUpdate = true;
        s.pts.material.opacity = Math.max(0, 1 - s.t / 1.2);
        if (s.t > 1.2) { this.scene.remove(s.pts); s.pts.geometry.dispose(); this.sparks.splice(this.sparks.indexOf(s), 1); }
      }
    },

    confetti() {
      const box = this.el && this.el.pops;
      if (!box) return;
      const cols = ['#ff5a5a', '#ffd23a', '#5dd37a', '#3cb4d8', '#b45ad8', '#ff8ad8'];
      for (let i = 0; i < 80; i++) {
        const c = document.createElement('i');
        c.className = 'ty-confetti';
        c.style.left = Math.random() * 100 + 'vw';
        c.style.background = cols[i % cols.length];
        c.style.animationDelay = Math.random() * 0.6 + 's';
        c.style.animationDuration = 1.8 + Math.random() * 1.4 + 's';
        c.style.setProperty('--spin', (Math.random() * 1440 - 720) + 'deg');
        c.style.setProperty('--drift', (Math.random() * 30 - 15) + 'vw');
        box.appendChild(c);
        setTimeout(() => c.remove(), 3800);
      }
    },

    // ---------- XP and levels ----------
    addXP(n, pos) {
      const st = this.state;
      st.xp += n;
      if (pos && n >= 5) this.pop(pos.clone().add(new THREE.Vector3(0, 0.6, 0)), '+' + n + ' XP', 'is-xp');
      while (st.xp >= xpFor(st.level)) {
        st.xp -= xpFor(st.level);
        st.level++;
        this.levelUp();
      }
      this.refreshLevel();
    },

    levelUp() {
      const st = this.state;
      const prize = st.level * 400;
      if (!st.infinite) st.money += prize;
      this._lastMoney = st.money;
      const b = document.createElement('div');
      b.className = 'ty-levelup';
      b.innerHTML = '<b>LEVEL UP!</b><span>Level ' + st.level + '</span><em>+' + L.money(prize) + '</em>';
      this.el.pops.appendChild(b);
      setTimeout(() => b.remove(), 2800);
      this.confetti();
      this.fanfare();
      const at = this.walk ? this.walk.pos.clone().add(new THREE.Vector3(0, 1.5, 0)) : this.cam.target.clone();
      this.sparkle(at, 0xffd23a, 90);
      this.sparkle(at, 0x5dd3ff, 60);
    },

    refreshLevel() {
      if (!this.el || !this.el.level) return;
      const st = this.state;
      this.el.level.querySelector('b').textContent = 'Lv ' + st.level;
      this.el.level.querySelector('u').style.width = Math.round(100 * st.xp / xpFor(st.level)) + '%';
      this.el.level.title = st.xp + ' / ' + xpFor(st.level) + ' XP to level ' + (st.level + 1);
    },

    /** Notice good things as they happen and cheer for them. */
    watchForCheer() {
      const st = this.state;
      const now = { visitors: st.stats.visitors, shows: st.stats.shows || 0, goals: (st.goals || []).length, fish: {} };
      for (const t of st.tanks) now.fish[t.id] = t.fish.length;
      const was = this._seen;
      this._seen = now;
      if (!was) return;
      if (now.visitors > was.visitors) this.addXP(now.visitors - was.visitors);
      if (now.shows > was.shows) this.addXP(30 * (now.shows - was.shows), this.cam.target);
      if (now.goals > was.goals) this.addXP(40 * (now.goals - was.goals));
      for (const t of st.tanks) {
        const p = this.tankPos(t).add(new THREE.Vector3(0, L.PLINTH + L.SIZES[t.size].h + 0.5, 0));
        if (!(t.id in was.fish)) {
          this.sparkle(p, 0x9fe8ff, 70);
          this.addXP(25, p);
          this.coin(true);
        } else if (now.fish[t.id] > was.fish[t.id]) {
          this.sparkle(p, 0xffe066, 50);
          this.addXP(8 * (now.fish[t.id] - was.fish[t.id]), p);
        }
      }
      // All money in or out is added up and shown at most every 0.7 s (see flushPays),
      // however fast the game runs. A big amount at once (a prize, tips) gets the big pop-up.
      if (!st.infinite) {
        const d = st.money - (this._lastMoney === undefined ? st.money : this._lastMoney);
        const paying = now.visitors - was.visitors;
        if (d > 0 && (paying > 0 || d < 150)) { this._popSum = (this._popSum || 0) + d; this._popN = (this._popN || 0) + paying; }
        else if (d >= 150) this._bigSum = (this._bigSum || 0) + d;
        else if (d < 0) this._spendSum = (this._spendSum || 0) - d;
      }
      this._lastMoney = st.money;
    },

    bump() {
      const m = this.el && this.el.money;
      if (!m) return;
      m.classList.remove('is-bump');
      void m.offsetWidth;
      m.classList.add('is-bump');
    },

    spawnVisitor(kid) {
      const n = this.visitors.length;
      base.spawnVisitor.call(this, kid);
      if (this.visitors.length <= n) return;
      const v = this.visitors[this.visitors.length - 1];
      // The money pop-up shows over the last visitor who walked in.
      this._popAt = v.mesh.position.clone().add(new THREE.Vector3(0, 2.2, 0));
    },

    // ---------- people keep their space ----------
    updateVisitors(dt) {
      base.updateVisitors.call(this, dt);
      this.walkRound(dt);
      this.keepApart(dt);
      this.unstick(dt);
    },

    /**
     * Someone who has been walking for a while without getting anywhere (going
     * back and forth between a tank, a wall and the crowd) gives up on that spot
     * and goes to look at something else; if they were leaving, they find
     * another way out.
     */
    unstick(dt) {
      for (const v of this.visitors) {
        const p = v.mesh.position;
        if (v.wait > 0 || (p.y > 0.3 && p.y < L.ROOF_H - 0.3)) { v._chk = null; continue; }
        if (!v._chk) { v._chk = { x: p.x, z: p.z, t: 0, d: Math.hypot(v.goal.x - p.x, v.goal.z - p.z) }; continue; }
        const c = v._chk;
        c.t += dt;
        if (c.t < 2.5) continue;
        const moved = Math.hypot(p.x - c.x, p.z - c.z);
        const d = Math.hypot(v.goal.x - p.x, v.goal.z - p.z);
        const stuck = moved < 0.8 || d > c.d - 0.3 && moved < 2;
        v._chk = { x: p.x, z: p.z, t: 0, d };
        if (!stuck) { v._stuck = 0; continue; }
        v._stuck = (v._stuck || 0) + 1;
        v.path = [];
        v._detour = null;
        v.nextUpper = undefined;
        if (v.leaving) {
          if (v._stuck >= 3) {
            // Hemmed in for good: slip out of the crowd and go home.
            this.people.remove(v.mesh);
            this.visitors = this.visitors.filter((x) => x !== v);
            return;
          }
          this.routeTo(v, this.door, 0);
        } else {
          // Stand here and look at the nearest tank, then pick somewhere new.
          v.goal.set(p.x, v.goal.y, p.z);
          if (v._stuck >= 3) { v.stops = 0; }
        }
      }
    },

    /**
     * Move someone out of the way, but never push a walker backwards: that is what
     * made people moonwalk. A walker only slips sideways, and one held up close to
     * where they were going just stops there.
     */
    shove(o, x, z) {
      if (o.me) return;
      const v = o.v;
      if (v && !o.still && v.goal) {
        const gx = v.goal.x - o.p.x, gz = v.goal.z - o.p.z;
        const gl = Math.hypot(gx, gz);
        if (gl > 1e-4) {
          const along = (x * gx + z * gz) / gl;
          if (along < 0) {
            x -= along * gx / gl; z -= along * gz / gl;
            if (gl < 1.6 && !(v.path && v.path.length) && !v.leaving) v.goal.set(o.p.x, v.goal.y, o.p.z);
          }
        }
      }
      o.p.x += x; o.p.z += z;
    },

    /** Does the straight line from a to b cross this box (x0..x1, z0..z1)? */
    crosses(a, b, x0, x1, z0, z1) {
      let t0 = 0, t1 = 1;
      const dx = b.x - a.x, dz = b.z - a.z;
      for (const [p, d, lo, hi] of [[a.x, dx, x0, x1], [a.z, dz, z0, z1]]) {
        if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) return false; continue; }
        let u = (lo - p) / d, v = (hi - p) / d;
        if (u > v) [u, v] = [v, u];
        t0 = Math.max(t0, u); t1 = Math.min(t1, v);
        if (t0 >= t1) return false;
      }
      return true;
    },

    /** Visitors and staff plan a way round any tank between them and where they are going. */
    walkRound(dt) {
      const half = this.halfSize();
      for (const v of this.visitors) {
        if (v.wait > 0) continue;
        v._route = (v._route || 0) - dt;
        if (v._route > 0) continue;
        v._route = 0.4 + Math.random() * 0.2;
        const p = v.mesh.position;
        if (p.y > 0.3 && p.y < L.ROOF_H - 0.3) continue;          // on the stairs
        const floor = p.y > L.ROOF_H * 0.6 ? 1 : 0;
        const r = (v.mesh.userData.kid ? 0.26 : 0.34) + 0.35;
        let block = null, bestT = Infinity;
        for (const t of this.state.tanks) {
          if (!this.onFloor(t, floor)) continue;
          const f = this.footprint(t.size, t.rot);
          const x0 = t.pos[0] - f.w / 2 - r + 0.2, x1 = t.pos[0] + f.w / 2 + r - 0.2;
          const z0 = t.pos[1] - f.d / 2 - r + 0.2, z1 = t.pos[1] + f.d / 2 + r - 0.2;
          if (!this.crosses(p, v.goal, x0, x1, z0, z1)) continue;
          const d = Math.hypot(t.pos[0] - p.x, t.pos[1] - p.z);
          if (d < bestT) { bestT = d; block = { t, f }; }
        }
        if (!block) continue;
        const { t, f } = block;
        // Already on the way round this tank: keep to that corner rather than
        // changing your mind every step, which had people pacing back and forth.
        if (v._detour && v._detour.t === t && v.goal === v._detour.p) continue;
        // Go to the corner of the tank that makes the shortest way round.
        const m = r + 0.35;
        const xs = [t.pos[0] - f.w / 2 - m, t.pos[0] + f.w / 2 + m], zs = [t.pos[1] - f.d / 2 - m, t.pos[1] + f.d / 2 + m];
        const bx0 = t.pos[0] - f.w / 2 - r + 0.25, bx1 = t.pos[0] + f.w / 2 + r - 0.25;
        const bz0 = t.pos[1] - f.d / 2 - r + 0.25, bz1 = t.pos[1] + f.d / 2 + r - 0.25;
        let best = null, bs = Infinity;
        for (const x of xs) for (const z of zs) {
          const c = new THREE.Vector3(SL.clamp(x, -half.x + 0.5, half.x - 0.5), 0, SL.clamp(z, -half.z + 0.5, half.z - 0.5));
          if (this.crosses(p, c, bx0, bx1, bz0, bz1)) continue;
          const sc = Math.hypot(c.x - p.x, c.z - p.z) + Math.hypot(v.goal.x - c.x, v.goal.z - c.z);
          if (sc < bs) { bs = sc; best = c; }
        }
        if (!best) {
          // Both near corners are behind the tank from here: step out to the nearest side first.
          const sx = Math.abs(p.x - xs[0]) < Math.abs(p.x - xs[1]) ? xs[0] : xs[1];
          best = new THREE.Vector3(SL.clamp(sx, -half.x + 0.5, half.x - 0.5), 0, p.z);
        }
        v.path = v.path || [];
        v.path.unshift({ p: v.goal.clone(), upper: v.nextUpper !== undefined ? v.nextUpper : !!v.upper });
        v.goal = best;
        v._detour = { t, p: best };
        v.nextUpper = !!v.upper;
      }
    },

    /** Nobody walks into anybody: visitors, staff and you push gently apart, and walk round tanks. */
    keepApart(dt) {
      const list = this.visitors.map((v) => ({ p: v.mesh.position, r: v.mesh.userData.kid ? 0.26 : 0.34, still: v.wait > 0, v }));
      if (this.walk) list.push({ p: this.walk.pos.clone().setY(this.walk.y), r: 0.34, me: true });
      const n = list.length;
      for (let i = 0; i < n; i++) {
        const a = list[i];
        for (let j = i + 1; j < n; j++) {
          const b = list[j];
          const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z;
          const min = a.r + b.r;
          if (Math.abs(dx) > min || Math.abs(dz) > min || Math.abs(b.p.y - a.p.y) > 1) continue;
          const d = Math.hypot(dx, dz);
          if (d >= min) continue;
          const nx = d > 1e-4 ? dx / d : Math.cos(i * 2.4 + j), nz = d > 1e-4 ? dz / d : Math.sin(i * 2.4 + j);
          const push = min - d;
          // You push visitors out of the way; someone standing still is shoved less than someone walking.
          let wa = a.me ? 0 : b.me ? 1 : a.still && !b.still ? 0.25 : !a.still && b.still ? 0.75 : 0.5;
          const wb = 1 - wa;
          this.shove(a, -nx * push * wa, -nz * push * wa);
          this.shove(b, nx * push * wb, nz * push * wb);
          // Walkers step sideways round someone in their way instead of pushing straight through.
          for (const [o, s] of [[a, -1], [b, 1]]) {
            if (o.me || o.still || !o.v) continue;
            o.p.x += -nz * s * push * 0.3; o.p.z += nx * s * push * 0.3;
          }
        }
      }
      // And nobody walks through a tank.
      for (const o of list) {
        if (o.me) continue;
        const floor = o.p.y > L.ROOF_H * 0.6 ? 1 : 0;
        for (const t of this.state.tanks) {
          if (!this.onFloor(t, floor)) continue;
          const f = this.footprint(t.size, t.rot);
          const hx = f.w / 2 + o.r, hz = f.d / 2 + o.r;
          const dx = o.p.x - t.pos[0], dz = o.p.z - t.pos[1];
          if (Math.abs(dx) >= hx || Math.abs(dz) >= hz) continue;
          if (hx - Math.abs(dx) < hz - Math.abs(dz)) o.p.x = t.pos[0] + Math.sign(dx || 1) * hx;
          else o.p.z = t.pos[1] + Math.sign(dz || 1) * hz;
        }
        this.keepInside(o.p, o.r);
      }
    },

    /** Nobody ends up inside a wall: stay in the hall, or go through the door. */
    keepInside(p, r) {
      const half = this.halfSize();
      const inX = half.x - 0.15 - r, back = -half.z + 0.15 + r, front = half.z;
      const doorX = 3 - r - 0.1;
      if (p.z < front - 0.15 - r) {
        // Inside the hall.
        p.x = SL.clamp(p.x, -inX, inX);
        if (p.z < back) p.z = back;
      } else if (p.z < front + 0.15 + r) {
        // In the front wall: only the doorway is open.
        if (Math.abs(p.x) > doorX) {
          if (Math.abs(p.x) < half.x + 0.3) {
            // Step back out of the wall on whichever side is nearer.
            p.z = p.z < front ? front - 0.15 - r : front + 0.15 + r;
          }
        }
      }
      // Outside, along the side and back walls.
      if (p.z < front + 0.15 + r && Math.abs(p.x) > half.x - 0.15 - r && Math.abs(p.x) < half.x + 0.15 + r && p.z > -half.z - 0.15 - r) {
        p.x = Math.sign(p.x) * (p.z < front - 0.15 - r ? inX : half.x + 0.15 + r);
      }
    },

    // ---------- walk mode ----------
    toggleWalk() {
      if (this.ghostOn) base.toggleGhost.call(this);
      if (this.walk) {
        this.scene.remove(this.walk.mesh);
        this.walk = null;
        if (this.el.prompt) this.el.prompt.style.display = 'none';
        this.cam.dist = 30;
        this.cam.pitch = 0.8;
        this.toast('Back to managing from above.');
        this.refresh();
        return;
      }
      const mesh = L.personMesh(424242);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), L.materials().plain(0xff3b3b));
      cap.position.y = 0.02;
      if (mesh.userData.head) mesh.userData.head.add(cap);
      // A little arrow over your head so you can always find yourself.
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 4), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
      arrow.rotation.x = Math.PI;
      arrow.position.y = (mesh.userData.kid ? 1.4 : 2.1);
      mesh.add(arrow);
      const pos = this.door.clone().add(new THREE.Vector3(0, 0, -3));
      mesh.position.copy(pos);
      this.scene.add(mesh);
      this.walk = { mesh, arrow, pos, vy: 0, y: 0, upper: false, onStairs: false, near: null, fishT: 0 };
      this.cam.goal = null;
      this.cam.dist = 7;
      this.cam.pitch = 0.32;
      this.cam.yaw = 0;
      this.selected = null;
      this.toast('🚶 Walk mode · WASD · Space jump · V exit');
      this.refresh();
    },

    toggleGhost() {
      if (this.walk) this.toggleWalk();
      base.toggleGhost.call(this);
    },

    updateCamera(dt) {
      if (!this.walk) return base.updateCamera.call(this, dt);
      this.stepWalk(dt);
      const c = this.cam;
      c.goal = null;
      c.target.copy(this.walk.pos).setY(this.walk.y + 1.4);
      c.dist = SL.clamp(c.dist, 3, 16);
      this.moveCam(dt, c, this.camera, {});
      if (this.split) {
        const k = this.keys || {};
        this.moveCam(dt, this.cam2, this.camera2, { f: k.ArrowUp, b: k.ArrowDown, l: k.ArrowLeft, r: k.ArrowRight, tl: k.Comma, tr: k.Period });
      }
    },

    stepWalk(dt) {
      const w = this.walk, k = this.keys || {};
      const c = this.cam;
      const fwd = new THREE.Vector3(-Math.sin(c.yaw), 0, -Math.cos(c.yaw));
      const right = new THREE.Vector3(Math.cos(c.yaw), 0, -Math.sin(c.yaw));
      const two = !this.split;
      const move = new THREE.Vector3();
      if (k.KeyW || (two && k.ArrowUp)) move.add(fwd);
      if (k.KeyS || (two && k.ArrowDown)) move.sub(fwd);
      if (k.KeyA || (two && k.ArrowLeft)) move.sub(right);
      if (k.KeyD || (two && k.ArrowRight)) move.add(right);
      const moving = move.lengthSq() > 0;
      const run = k.ShiftLeft || k.ShiftRight;
      if (moving) move.normalize().multiplyScalar((run ? 7.5 : 4) * dt);
      const half = this.halfSize();
      const next = w.pos.clone().add(move);
      next.x = SL.clamp(next.x, -half.x + 0.6, half.x - 0.6);
      next.z = SL.clamp(next.z, -half.z + 0.6, half.z - 0.6);
      const floor = w.upper ? 1 : 0;
      // Tanks are solid.
      for (const t of this.state.tanks) {
        if (!this.onFloor(t, floor) || w.onStairs) continue;
        const f = this.footprint(t.size, t.rot);
        const hx = f.w / 2 + 0.3, hz = f.d / 2 + 0.3;
        const dx = next.x - t.pos[0], dz = next.z - t.pos[1];
        if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
          if (hx - Math.abs(dx) < hz - Math.abs(dz)) next.x = t.pos[0] + Math.sign(dx || 1) * hx;
          else next.z = t.pos[1] + Math.sign(dz || 1) * hz;
        }
      }
      // The stairs: on from the bottom downstairs, or from the top upstairs.
      const s = this.stairs;
      let ground = w.upper ? L.ROOF_H : 0;
      if (s) {
        const inX = (p) => p.x > s.x0 - 0.2 && p.x < s.x1 + 0.2;
        const inside = (p) => inX(p) && p.z > s.zTop && p.z < s.zBot;
        if (!w.onStairs && inside(next)) {
          if ((!w.upper && w.pos.z >= s.zBot - 0.05 && inX(w.pos)) || (w.upper && w.pos.z <= s.zTop + 0.05 && inX(w.pos))) w.onStairs = true;
          else { next.x = w.pos.x; next.z = w.pos.z; }
        }
        if (w.onStairs) {
          if (next.z <= s.zTop) { w.onStairs = false; w.upper = true; }
          else if (next.z >= s.zBot) { w.onStairs = false; w.upper = false; }
          else if (!inX(next)) next.x = w.pos.x;
          if (w.onStairs) ground = L.ROOF_H * SL.clamp((s.zBot - next.z) / (s.zBot - s.zTop), 0, 1);
          else ground = w.upper ? L.ROOF_H : 0;
        }
      }
      w.pos.copy(next);
      // Jumping and falling.
      w.vy -= 20 * dt;
      w.y += w.vy * dt;
      if (w.y <= ground || (w.onStairs && w.vy <= 0 && w.y < ground + 0.3)) { w.y = ground; w.vy = 0; w.grounded = true; }
      else w.grounded = false;
      w.mesh.position.set(w.pos.x, w.y, w.pos.z);
      if (moving) {
        const want = Math.atan2(move.x, move.z);
        let d = want - w.mesh.rotation.y;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        w.mesh.rotation.y += d * Math.min(1, dt * 12);
      }
      L.animatePerson(w.mesh, moving && w.grounded, this.clock * (run ? 1.6 : 1), false);
      w.arrow.position.y = (w.mesh.userData.kid ? 1.4 : 2.1) + Math.sin(this.clock * 3) * 0.08;
      w.arrow.rotation.y += dt * 2;
      if ((this.state.floors || 1) > 1) {
        const vf = w.upper || (w.onStairs && w.y > L.ROOF_H * 0.5) ? 1 : 0;
        if (vf !== this.viewFloor) { this.viewFloor = vf; this.refreshTop(); }
      }
      this.findNear();
    },

    /** The tank or bag next to you, and what you can do with it. */
    findNear() {
      const w = this.walk;
      const floor = w.upper ? 1 : 0;
      let best = null, bd = 2.4;
      for (const t of this.state.tanks) {
        if (!this.onFloor(t, floor)) continue;
        const f = this.footprint(t.size, t.rot);
        const dx = Math.max(0, Math.abs(w.pos.x - t.pos[0]) - f.w / 2);
        const dz = Math.max(0, Math.abs(w.pos.z - t.pos[1]) - f.d / 2);
        const d = Math.hypot(dx, dz);
        if (d < bd) { bd = d; best = t; }
      }
      let bag = null, bb = 1.4;
      if (this.bagViews) for (const [b, v] of this.bagViews) {
        const d = v.g.position.distanceTo(new THREE.Vector3(w.pos.x, v.g.position.y, w.pos.z));
        if (d < bb && Math.abs(v.g.position.y - w.y) < 2) { bb = d; bag = b; }
      }
      w.near = best;
      w.bag = bag;
      const el = this.el.prompt;
      if (!el) return;
      if (bag) {
        const s = SL.Species.list.find((x) => x.id === bag.s);
        el.innerHTML = '<b>🛍️ ' + (s ? s.name : 'Fish') + '</b> in a bag · <kbd>E</kbd> put it in its tank';
        el.style.display = '';
      } else if (best) {
        const st = this.state;
        const done = best.showDay === st.day;
        el.innerHTML = '<b>' + best.name + '</b> · ' + best.fish.length + ' fish · clean ' + Math.round(best.clean * 100) + '%<br>'
          + '<kbd>E</kbd> feed · <kbd>C</kbd> clean ($25) · <kbd>F</kbd> ' + (done ? '<s>show</s>' : 'feeding show') + ' · <kbd>R</kbd> look inside';
        el.style.display = '';
        // The fish come over to the glass to look at you.
        w.fishT -= 1 / 60;
        const view = this.tankViews.get(best);
        if (view && w.fishT <= 0 && !view.show) {
          w.fishT = 1.2;
          const local = view.root.worldToLocal(new THREE.Vector3(w.pos.x, w.y + 1.4, w.pos.z));
          for (const [, fv] of view.fish) {
            if (Math.random() < 0.55) {
              fv.goal.set(SL.clamp(local.x + (Math.random() - 0.5) * 1.5, -fv.bounds.x, fv.bounds.x),
                SL.clamp(local.y + (Math.random() - 0.5) * 0.8, fv.bounds.y0, fv.bounds.y1),
                SL.clamp(local.z, -fv.bounds.z, fv.bounds.z) * 0.92);
              fv.wait = 0;
              fv.goT = 0;
            }
          }
        }
      } else el.style.display = 'none';
    },

    walkAction(code) {
      const w = this.walk, t = w.near;
      const here = w.pos.clone().setY(w.y + 2);
      if (code === 'KeyE' && w.bag) {
        const tank = this.state.tanks.find((x) => x.id === w.bag.tank);
        if (tank) this.release(w.bag, tank);
        return;
      }
      if (!t) return;
      if (code === 'KeyE') {
        const before = this.state.food;
        this.feed(t);
        if (this.state.infinite || this.state.food < before) {
          this.sparkle(this.tankPos(t).add(new THREE.Vector3(0, L.PLINTH + L.SIZES[t.size].h, 0)), 0xc0702a, 30);
          this.pop(here, '🍤 Fed!', 'is-xp');
          this.addXP(3);
        }
      }
      if (code === 'KeyC') {
        if (t.clean > 0.97) { this.pop(here, 'Already sparkling!', 'is-xp'); return; }
        const m = this.state.money;
        this.clean(t);
        if (this.state.money < m || this.state.infinite) {
          this.sparkle(this.tankPos(t).add(new THREE.Vector3(0, L.PLINTH + L.SIZES[t.size].h * 0.6, 0)), 0xffffff, 60);
          this.pop(here, '✨ Clean!', 'is-xp');
          this.addXP(3);
        }
      }
      if (code === 'KeyF') this.startShow(t);
      if (code === 'KeyR') {
        this.selected = t;
        this.refresh();
      }
    },

    // ---------- UI ----------
    buildUI() {
      base.buildUI.call(this);
      const ui = this.ui;
      const name = ui.querySelector('#tyName');
      const lv = document.createElement('div');
      lv.className = 'ty-level';
      lv.innerHTML = '<b>Lv 1</b><i><u></u></i>';
      name.parentNode.insertBefore(lv, name.nextSibling);
      this.el.level = lv;
      const pops = document.createElement('div');
      pops.className = 'ty-pops';
      ui.appendChild(pops);
      this.el.pops = pops;
      const prompt = document.createElement('div');
      prompt.className = 'ty-walkprompt';
      prompt.style.display = 'none';
      ui.appendChild(prompt);
      this.el.prompt = prompt;
      const ghost = ui.querySelector('#tyGhost');
      if (ghost) {
        const b = document.createElement('button');
        b.className = 'ty-btn ty-btn--walk';
        b.id = 'tyWalk';
        b.textContent = '🚶 Walk';
        b.addEventListener('click', (e) => { this.game.audio.click(); e.currentTarget.blur(); this.toggleWalk(); });
        ghost.parentNode.insertBefore(b, ghost);
        this._walkBtn = b;
      }
    },

    refreshTop() {
      base.refreshTop.call(this);
      if (this._walkBtn) {
        this._walkBtn.classList.toggle('is-on', !!this.walk);
        this._walkBtn.textContent = this.walk ? '🚶 Walking (V)' : '🚶 Walk';
      }
      if (this.el && this.el.help && this.walk && this.mode !== 'build' && this.mode !== 'move') {
        this.el.help.textContent = '🚶 W A S D walk · Shift run · Space jump · Drag to look · Wheel zoom · E C F R at a tank · V stop';
      }
    },

    bindInput() {
      base.bindInput.call(this);
      // Runs before the normal keys, so Space jumps instead of pausing while you walk.
      this._funKey = (e) => {
        if (!this.active) return;
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
        if (e.code === 'KeyV' && !e.repeat) { this.toggleWalk(); e.stopImmediatePropagation(); return; }
        if (!this.walk) return;
        if (e.code === 'Escape' && !this.el.modal.classList.contains('is-visible') && !this.selected) { this.toggleWalk(); e.stopImmediatePropagation(); return; }
        if (e.code === 'Space') {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (this.walk.grounded) { this.walk.vy = 7.5; this.walk.grounded = false; }
          return;
        }
        if (['KeyE', 'KeyC', 'KeyF', 'KeyR'].indexOf(e.code) >= 0 && !e.repeat) {
          e.stopImmediatePropagation();
          this.walkAction(e.code);
        }
      };
      window.addEventListener('keydown', this._funKey, true);
    },

    unbindInput() {
      if (this._funKey) window.removeEventListener('keydown', this._funKey, true);
      this._funKey = null;
      base.unbindInput.call(this);
    },

    /** One money pop-up at a time: the visitors who paid since the last one, added up. */
    flushPays(dt) {
      this._popT = (this._popT || 0) - dt;
      if (this._popT > 0) return;
      if (!this._popSum && !this._bigSum && !this._spendSum) return;
      this._popT = 0.7;
      if (this._bigSum) { this.pop(null, '+' + L.money(this._bigSum), 'is-big'); this.coin(true); }
      else if (this._popSum >= 1) {
        const n = this._popN;
        const at = this._popAt || this.entrance.clone().add(new THREE.Vector3(0, 2.5, 0));
        this.pop(at, '+' + L.money(this._popSum) + (n > 1 ? ' · ' + n + ' visitors' : ''), 'is-money');
        this.coin(n > 4);
      }
      if (this._spendSum >= 20) this.pop(null, '-' + L.money(this._spendSum), 'is-spend');
      if (this._bigSum || this._popSum >= 1) this.bump();
      this._popSum = 0; this._popN = 0; this._bigSum = 0; this._spendSum = 0;
    },

    frame(dt) {
      base.frame.call(this, dt);
      if (!this.active) return;
      this.flushPays(dt);
      this.watchForCheer();
      this.updatePops(dt);
      this.updateSparks(dt);
    }
  });
})(window.SL);
