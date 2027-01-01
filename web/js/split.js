/**
 * Split screen: a second diver on the same computer.
 *
 * Switched on from the pause menu. The screen splits down the middle: player
 * one on the left with the mouse and WASD as always, player two on the right
 * with the arrow keys (or a gamepad). Both divers are in the same sea at the
 * same time; each sees the other as a diver in a suit, and anything that
 * hunts goes for whichever of them is closer.
 *
 * Player two keys:  arrows swim and turn · Right Shift rise · Right Ctrl sink
 *                   Enter knife · Page Up / Page Down look up and down
 *                   Backspace sprint.
 * Gamepad (player two): left stick swim · right stick look · A rise · B sink
 *                   RT or X knife · LB sprint.
 */
(function (SL) {
  'use strict';

  const P2KEYS = {
    ArrowUp: 'forward', ArrowDown: 'back', ShiftRight: 'up', ControlRight: 'down', Backspace: 'sprint',
    ArrowLeft: 'turnLeft', ArrowRight: 'turnRight', PageUp: 'lookUp', PageDown: 'lookDown', Enter: 'swing'
  };

  /** A simple diver in a suit, so each player can see where the other is. */
  function diverMesh(suit) {
    const g = new THREE.Group();
    const mat = (c, e) => new THREE.MeshLambertMaterial({ color: c, emissive: e || 0x000000 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.9, 12), mat(suit, 0x101010));
    body.rotation.x = Math.PI / 2;
    body.position.z = 0.2;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), mat(0x222a30));
    head.position.z = -0.32;
    g.add(head);
    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), mat(0xffd23a, 0x553300));
    visor.position.set(0, 0.02, -0.45);
    visor.scale.z = 0.5;
    g.add(visor);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.6, 10), mat(0xc8ccd0));
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 0.24, 0.15);
    g.add(tank);
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.7, 8), mat(suit));
      leg.rotation.x = Math.PI / 2;
      leg.position.set(s * 0.1, -0.02, 0.95);
      g.add(leg);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.35), mat(0x111111));
      fin.position.set(s * 0.1, -0.02, 1.4);
      g.add(fin);
      g.userData['leg' + s] = leg;
    }
    // A light on the helmet, so a buddy in the dark is easy to find.
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffcc }));
    lamp.position.set(0, 0.2, -0.42);
    g.add(lamp);
    return g;
  }

  const Split = {
    on: false,
    p2: null,
    keys: {},

    toggle(game) {
      if (this.on) this.disable(game); else this.enable(game);
      return this.on;
    },

    enable(game) {
      if (!game.player || !game.scene) return;
      this.game = game;
      this.p1 = game.player;
      this.p1Camera = game.camera;
      if (!this.cam2) {
        this.cam2 = new THREE.PerspectiveCamera(game.camera.fov, 1, game.camera.near, game.camera.far);
      }
      if (!this.cam2.parent) game.scene.add(this.cam2);
      // A second diver, built around the second camera.
      if (!this.p2 || this.p2.game !== game) {
        const saved = game.camera;
        game.camera = this.cam2;
        try { this.p2 = new SL.Player(game); } finally { game.camera = saved; }
      }
      this.p2.dead = false;
      this.p2.health = this.p2.maxHealth;
      this.p2.oxygen = this.p2.maxOxygen;
      this.p2.position.copy(this.p1.position).add(new THREE.Vector3(1.6, 0, 0));
      this.p2.yaw = this.p1.yaw;
      this.p2.pitch = this.p1.pitch;
      this.copyUpgrades();
      this.input = { forward: false, back: false, left: false, right: false, up: false, down: false, sprint: false, scan: false, fire: false, refill: false };

      // Each sees the other's diver, never their own.
      this.body1 = this.body1 || diverMesh(0x1f6fd0);
      this.body2 = this.body2 || diverMesh(0xe0542a);
      for (const b of [this.body1, this.body2]) { if (!b.parent) game.scene.add(b); b.traverse((o) => o.layers.set(0)); }
      this.body1.traverse((o) => o.layers.set(2));     // player one's diver: seen by camera two
      this.body2.traverse((o) => o.layers.set(1));     // player two's diver: seen by camera one
      this.p1Camera.layers.enable(1);
      this.cam2.layers.enable(2);
      this.p1Camera.layers.disable(2);
      this.cam2.layers.disable(1);

      this.wrapCreatures();
      this.on = true;
      this.deadTimer = 0;
      document.body.classList.add('is-split');
      this.buildHud();
      if (game.hud) game.hud.toast('Split screen on: player two uses the arrow keys, Right Shift / Right Ctrl, Enter - or a gamepad');
    },

    disable(game) {
      this.on = false;
      const btn = document.getElementById('splitButton');
      if (btn) btn.textContent = 'Split screen: Off';
      document.body.classList.remove('is-split');
      if (this.body1 && this.body1.parent) this.body1.parent.remove(this.body1);
      if (this.body2 && this.body2.parent) this.body2.parent.remove(this.body2);
      if (this.hud) { this.hud.remove(); this.hud = null; }
      const g = game || this.game;
      if (g && g.renderer) {
        g.renderer.setScissorTest(false);
        const c = g.renderer.domElement;
        g.renderer.setViewport(0, 0, c.clientWidth, c.clientHeight);
        g.camera.aspect = c.clientWidth / c.clientHeight;
        g.camera.updateProjectionMatrix();
      }
    },

    /** A new world throws away the old sea, and the second diver with it. */
    reset(game) {
      if (this.on) this.disable(game);
      this.p2 = null;
    },

    /** The fabricator upgrades the team: player two gets what player one has. */
    copyUpgrades() {
      const a = this.p1, b = this.p2;
      for (const k of ['swimSpeed', 'walkSpeed', 'maxOxygen', 'maxHealth', 'knifeDamage', 'knifeReach', 'damageResist', 'visionBonus', 'stingGuard', 'sprintMultiplier']) {
        if (a[k] !== undefined) b[k] = a[k];
      }
    },

    /**
     * Whatever hunts picks the nearer diver. Every creature reads `game.player`
     * as its target, so for the length of its own update that is pointed at
     * whichever diver is closer to it.
     */
    wrapCreatures() {
      const game = this.game;
      const wrap = (proto) => {
        while (proto && proto !== Object.prototype) {
          if (Object.prototype.hasOwnProperty.call(proto, 'update') && !proto.update._split) {
            const orig = proto.update;
            const wrapped = function (dt) {
              const S = SL.Split;
              const g = this.game;
              if (!S.on || !S.p2 || !g || g.player !== S.p1 || !this.object) return orig.apply(this, arguments);
              const at = this.object.position;
              const use2 = !S.p2.dead && (S.p1.dead || S.p2.position.distanceToSquared(at) < S.p1.position.distanceToSquared(at));
              if (!use2) return orig.apply(this, arguments);
              g.player = S.p2;
              try { return orig.apply(this, arguments); } finally { g.player = S.p1; }
            };
            wrapped._split = true;
            proto.update = wrapped;
          }
          proto = Object.getPrototypeOf(proto);
        }
      };
      const seen = new Set();
      for (const key of Object.keys(game)) {
        const v = game[key];
        if (!Array.isArray(v) || !v.length) continue;
        for (const c of v) {
          if (c && c instanceof SL.Creature) {
            const p = Object.getPrototypeOf(c);
            if (!seen.has(p)) { seen.add(p); wrap(p); }
          }
        }
      }
      if (SL.Creature) wrap(SL.Creature.prototype);
    },

    /** Player two's keys; returns true when the key was theirs. */
    key(e, down) {
      if (!this.on) return false;
      const act = P2KEYS[e.code];
      if (!act) return false;
      this.keys[act] = down;
      if (act === 'swing' && down && this.p2 && !this.p2.dead && !this.game.paused) this.asP2(() => this.p2.swing());
      e.preventDefault();
      return true;
    },

    /** Runs fn with the game's idea of "the diver" pointed at player two. */
    asP2(fn) {
      const g = this.game;
      const sp = g.player, sc = g.camera;
      g.player = this.p2; g.camera = this.cam2;
      try { return fn(); } finally { g.player = sp; g.camera = sc; }
    },

    readPad(dt) {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      let pad = null;
      for (const p of pads) if (p && p.connected) { pad = p; break; }
      if (!pad) return null;
      const dz = (v) => (Math.abs(v) < 0.18 ? 0 : v);
      const btn = (i) => !!(pad.buttons[i] && pad.buttons[i].pressed);
      const swing = btn(7) || btn(2);
      if (swing && !this._padSwing && !this.p2.dead) this.asP2(() => this.p2.swing());
      this._padSwing = swing;
      return { lx: dz(pad.axes[0] || 0), ly: dz(pad.axes[1] || 0), rx: dz(pad.axes[2] || 0), ry: dz(pad.axes[3] || 0),
        up: btn(0), down: btn(1), sprint: btn(4) };
    },

    update(dt) {
      if (!this.on || !this.p2) return;
      const k = this.keys, p2 = this.p2, inp = this.input;
      const pad = this.readPad(dt);
      if (k.turnLeft) p2.yaw += dt * 2.2;
      if (k.turnRight) p2.yaw -= dt * 2.2;
      if (k.lookUp) p2.pitch = Math.min(1.4, p2.pitch + dt * 1.5);
      if (k.lookDown) p2.pitch = Math.max(-1.4, p2.pitch - dt * 1.5);
      inp.forward = !!k.forward || (pad && pad.ly < -0.3);
      inp.back = !!k.back || (pad && pad.ly > 0.3);
      inp.left = !!(pad && pad.lx < -0.3);
      inp.right = !!(pad && pad.lx > 0.3);
      inp.up = !!k.up || (pad && pad.up);
      inp.down = !!k.down || (pad && pad.down);
      inp.sprint = !!k.sprint || (pad && pad.sprint);
      if (pad) { p2.yaw -= pad.rx * dt * 2.6; p2.pitch = SL.clamp(p2.pitch - pad.ry * dt * 2, -1.4, 1.4); }

      this._sync = (this._sync || 0) - dt;
      if (this._sync <= 0) { this._sync = 2; this.copyUpgrades(); }

      this.asP2(() => p2.update(dt, inp));

      // Down, then back up beside your buddy after a few seconds.
      if (p2.dead) {
        this.deadTimer += dt;
        if (this.deadTimer > 5) {
          this.deadTimer = 0;
          this.asP2(() => p2.respawn());
          p2.position.copy(this.p1.position).add(new THREE.Vector3(1.5, 0.5, 0));
        }
      } else this.deadTimer = 0;

      // The two divers' bodies follow their cameras.
      this.place(this.body1, this.p1);
      this.place(this.body2, p2);
      this.updateHud();
    },

    place(body, p) {
      body.position.copy(p.position);
      body.position.y -= 0.35;
      body.rotation.set(0, p.yaw, 0);
      body.visible = true;
      const t = (this.game.time || 0) * 6;
      if (body.userData['leg-1']) {
        body.userData['leg-1'].rotation.y = Math.sin(t) * 0.2;
        body.userData.leg1.rotation.y = -Math.sin(t) * 0.2;
      }
      if (p.dead) body.rotation.z = 1.4;
    },

    render() {
      const g = this.game;
      const r = g.renderer;
      const c = r.domElement;
      const w = c.clientWidth, h = c.clientHeight;
      const half = Math.floor(w / 2);
      r.setScissorTest(true);
      const views = [[this.p1Camera, 0], [this.cam2, half]];
      for (const [cam, x] of views) {
        if (cam.aspect !== (w - half) / h) { cam.aspect = (w - half) / h; cam.updateProjectionMatrix(); }
        r.setViewport(x, 0, w - half, h);
        r.setScissor(x, 0, w - half, h);
        r.render(g.scene, cam);
      }
      r.setScissorTest(false);
      r.setViewport(0, 0, w, h);
    },

    buildHud() {
      if (this.hud) this.hud.remove();
      const el = document.createElement('div');
      el.className = 'split-hud';
      el.innerHTML = '<div class="split-hud__line"></div>'
        + '<div class="split-hud__p2"><b>PLAYER 2</b>'
        + '<div class="split-hud__row"><span>Health</span><div class="split-hud__bar is-health"><i></i></div><em class="h"></em></div>'
        + '<div class="split-hud__row"><span>Air</span><div class="split-hud__bar is-air"><i></i></div><em class="a"></em></div>'
        + '<div class="split-hud__depth"></div></div>'
        + '<div class="split-hud__dead">PLAYER 2 IS DOWN<br><small>back next to player 1 in a moment</small></div>'
        + '<div class="split-hud__label split-hud__label--1">PLAYER 1</div>'
        + '<div class="split-hud__cross"></div>'
        + '<div class="split-hud__keys">P2: ←↑→↓ swim · R-Shift up · R-Ctrl down · Enter knife · PgUp/PgDn look · or a gamepad</div>';
      document.body.appendChild(el);
      this.hud = el;
    },

    updateHud() {
      if (!this.hud) return;
      const p2 = this.p2;
      const hb = this.hud.querySelector('.is-health i'), ab = this.hud.querySelector('.is-air i');
      hb.style.width = Math.max(0, p2.health / p2.maxHealth * 100) + '%';
      ab.style.width = Math.max(0, p2.oxygen / p2.maxOxygen * 100) + '%';
      this.hud.querySelector('.h').textContent = Math.max(0, Math.round(p2.health));
      this.hud.querySelector('.a').textContent = Math.max(0, Math.round(p2.oxygen)) + 's';
      const depth = Math.max(0, SL.WATER_LEVEL - p2.position.y);
      this.hud.querySelector('.split-hud__depth').textContent = depth.toFixed(1) + ' m down · ' + Math.round(p2.position.distanceTo(this.p1.position)) + ' m from player 1';
      this.hud.classList.toggle('is-dead', !!p2.dead);
    }
  };

  SL.Split = Split;
})(window.SL);
