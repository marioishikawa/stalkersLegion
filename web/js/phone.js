/*
 * Phone mode.
 *
 * The game works out for itself that it is on a phone (or a tablet) and, if it
 * is, plays by a different set of rules: its own buttons, its own layout, a
 * lighter sea. A computer never sees any of it, and a phone never sees the
 * keyboard hints, the crowded top bar or the mouse.
 *
 *  - In the sea: a stick appears wherever your left thumb lands, the right
 *    thumb looks, and the buttons sit round it.
 *  - In the aquarium: one finger slides the hall, two zoom and turn it, a tap
 *    looks in a tank. Everything else is on a bar at the bottom.
 *
 * Nothing here knows how to swim or build. It presses the same keys the
 * keyboard does, so whatever the game learns to do, the phone can too.
 */
(function (SL) {
  'use strict';

  const KEY = 'rustjaw.phone';
  const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };

  function isPhone() {
    const n = window.navigator, ua = n.userAgent || '';
    if (n.userAgentData && n.userAgentData.mobile) return true;
    if (/iPhone|iPod|iPad|Android|Mobile|Silk|Opera Mini/i.test(ua)) return true;
    // An iPad says it is a Mac. No Mac has a touch screen.
    return /Macintosh/.test(ua) && n.maxTouchPoints > 1;
  }

  const asked = /[?&]phone=([01])/.exec(window.location.search);
  const found = asked ? asked[1] === '1' : isPhone();
  const Phone = SL.Phone = {
    found,
    on: found && read() !== 'off',
    /** How much of the sea a phone carries: less to hold in memory, less to draw. */
    // Behind the menu, or under an aquarium, hardly any: nobody is swimming in it.
    get quiet() { const w = SL.game && SL.game.world; return !w || w.mode === 'aquarium'; },
    get plants() { return this.quiet ? 0.04 : 0.35; },
    get fish() { return this.quiet ? 0.05 : 0.35; }
  };
  if (Phone.on) document.documentElement.classList.add('is-phone');

  const el = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const key = (type, code, target) => (target || window).dispatchEvent(new KeyboardEvent(type, { code, key: code === 'Enter' ? 'Enter' : 'Unidentified', bubbles: true, cancelable: true }));
  const tapKey = (code) => { key('keydown', code); key('keyup', code); };

  /** The way back, for anyone it guesses wrong about. */
  function switcher() {
    if (!found) return;
    const b = el('button', 'screen__cta screen__cta--quiet ph-switch', Phone.on ? 'Use computer mode' : 'Use phone mode');
    b.type = 'button';
    b.addEventListener('click', () => {
      try { localStorage.setItem(KEY, Phone.on ? 'off' : 'on'); } catch (e) { /* not remembered */ }
      window.location.reload();
    });
    const menu = document.querySelector('#menuScreen .menu');
    if (menu) menu.appendChild(b);
  }

  // ---------------------------------------------------------------- sticks

  /** Pressing a button: held for as long as the finger is on it. */
  function button(parent, cls, html, press, release) {
    const b = el('button', 'ph-btn ' + cls, html);
    b.type = 'button';
    let held = null;
    const up = (e) => { if (held === null || (e && e.pointerId !== held)) return; held = null; b.classList.remove('is-down'); if (release) release(); };
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (held !== null) return;
      held = e.pointerId;
      try { b.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ }
      b.classList.add('is-down');
      press();
    });
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.letGo = () => up();
    Phone.buttons.push(b);
    parent.appendChild(b);
    return b;
  }

  const holdKey = (parent, cls, html, code) => button(parent, cls, html, () => key('keydown', code), () => key('keyup', code));

  Object.assign(Phone, {
    buttons: [],
    where: '',
    stick: { id: null, x: 0, y: 0, dx: 0, dy: 0 },
    eye: { id: null, x: 0, y: 0 },

    /** The stick under the left thumb and the look pad under the right. */
    buildPad() {
      const root = this.root = el('div', 'ph');
      const pad = this.pad = el('div', 'ph-pad');
      this.knob = el('div', 'ph-stick', '<i></i>');
      root.appendChild(pad);
      root.appendChild(this.knob);
      const S = this.stick, E = this.eye;
      pad.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try { pad.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ }
        if (e.clientX < window.innerWidth * 0.45 && S.id === null) {
          S.id = e.pointerId; S.x = e.clientX; S.y = e.clientY; S.dx = S.dy = 0;
          this.drawStick();
        } else if (E.id === null) { E.id = e.pointerId; E.x = e.clientX; E.y = e.clientY; }
      });
      pad.addEventListener('pointermove', (e) => {
        if (e.pointerId === S.id) {
          S.dx = (e.clientX - S.x) / 52; S.dy = (e.clientY - S.y) / 52;
          this.drawStick();
          this.steer();
        } else if (e.pointerId === E.id) {
          const dx = e.clientX - E.x, dy = e.clientY - E.y;
          E.x = e.clientX; E.y = e.clientY;
          this.look(dx, dy);
        }
      });
      const up = (e) => {
        if (e.pointerId === S.id) { S.id = null; S.dx = S.dy = 0; this.drawStick(); this.steer(); }
        if (e.pointerId === E.id) E.id = null;
      };
      pad.addEventListener('pointerup', up);
      pad.addEventListener('pointercancel', up);
      root.addEventListener('contextmenu', (e) => e.preventDefault());
      document.body.appendChild(root);
    },

    drawStick() {
      const S = this.stick, k = this.knob;
      k.classList.toggle('is-on', S.id !== null);
      if (S.id === null) return;
      const len = Math.hypot(S.dx, S.dy), f = len > 1 ? 1 / len : 1;
      k.style.transform = 'translate(' + S.x + 'px,' + S.y + 'px)';
      k.firstChild.style.transform = 'translate(' + S.dx * f * 46 + 'px,' + S.dy * f * 46 + 'px)';
      k.classList.toggle('is-fast', len > 1.35);
    },

    /** The stick as the four keys, and the fast key when pushed right out. */
    steer() {
      const S = this.stick, far = Math.hypot(S.dx, S.dy);
      const a = far > 0.25, c = far * 0.38;
      const to = { f: a && -S.dy > c, b: a && S.dy > c, l: a && -S.dx > c, r: a && S.dx > c, run: far > 1.35 };
      const T = SL.Tycoon;
      if (T && T.active) {
        const k = T.keys;
        if (!k) return;
        k.KeyW = to.f; k.KeyS = to.b; k.KeyA = to.l; k.KeyD = to.r; k.ShiftLeft = to.run;
      } else {
        const i = SL.game.input;
        i.forward = to.f; i.back = to.b; i.left = to.l; i.right = to.r; i.sprint = to.run;
      }
    },

    look(dx, dy) {
      const T = SL.Tycoon;
      if (T && T.active) {
        if (T.ghostOn) {
          T.ghostView.yaw -= dx * 0.006;
          T.ghostView.pitch = SL.clamp(T.ghostView.pitch - dy * 0.006, -1.5, 1.5);
        } else { T.cam.yaw -= dx * 0.008; T.cam.pitch += dy * 0.006; T.cam.goal = null; }
      } else if (!SL.game.paused) SL.game.player.look(dx * 2.4, dy * 2.4);
    },

    /** Lets go of everything: a screen opened, or the phone rang. */
    letGo() {
      for (const b of this.buttons) b.letGo();
      if (this.stick.id !== null) { this.stick.id = null; this.stick.dx = this.stick.dy = 0; this.drawStick(); this.steer(); }
      this.eye.id = null;
    },

    // -------------------------------------------------------------- the sea

    buildSea() {
      const sea = this.sea = el('div', 'ph-sea');
      const game = SL.game;
      const top = el('div', 'ph-top');
      button(top, 'ph-btn--small', '❚❚', () => {}, () => game.togglePause(true));
      button(top, 'ph-btn--small', '📖', () => {}, () => game.toggleIndex());
      button(top, 'ph-btn--small', '🔧', () => {}, () => game.toggleFabricator());
      button(top, 'ph-btn--small', '🎒', () => {}, () => this.sea.classList.toggle('is-bag'));
      sea.appendChild(top);

      const bag = el('div', 'ph-bag');
      const item = (html, code) => button(bag, 'ph-btn--item', html, () => {}, () => { tapKey(code); sea.classList.remove('is-bag'); });
      item('💊<small>Medkit</small>', 'KeyH');
      item('🔦<small>Light</small>', 'KeyF');
      item('📍<small>Beacon</small>', 'KeyG');
      item('🍖<small>Bait</small>', 'KeyB');
      item('💢<small>Repel</small>', 'KeyV');
      item('✨<small>Lure</small>', 'KeyL');
      item('🪢<small>Rope</small>', 'KeyT');
      item('🎵<small>Whistle</small>', 'KeyZ');
      item('🔋<small>Refill</small>', 'KeyR');
      item('🔊<small>Sound</small>', 'KeyM');
      sea.appendChild(bag);

      const acts = el('div', 'ph-acts');
      let again = null;
      button(acts, 'ph-btn--hit', '🔪', () => {
        const hit = () => {
          if (SL.Mech && SL.Mech.piloting) game.input.fire = true;
          else if (!game.paused) game.player.swing();
        };
        hit();
        again = setInterval(hit, 200);
      }, () => { clearInterval(again); game.input.fire = false; });
      this.use = button(acts, 'ph-btn--use', 'USE', () => tapKey('KeyE'));
      holdKey(acts, 'ph-btn--scan', '🔍<small>hold</small>', 'KeyX');
      holdKey(acts, 'ph-btn--up', '▲', 'Space');
      holdKey(acts, 'ph-btn--down', '▼', 'KeyC');
      sea.appendChild(acts);
      this.root.appendChild(sea);

      // Keyboard words, in phone words.
      const say = (node) => {
        if (node.nodeType === 3) {
          if (/\[[ET]\]/.test(node.data)) node.data = node.data.replace(/\[E\]/g, '‹USE›').replace(/\[T\]/g, '‹ROPE›');
        } else for (const c of node.childNodes) say(c);
      };
      new MutationObserver((list) => {
        for (const m of list) { if (m.type === 'characterData') say(m.target); else for (const n of m.addedNodes) say(n); }
      }).observe(document.querySelector('.hud'), { childList: true, characterData: true, subtree: true });
    },

    /** Screens that say "press Tab to close" get a button that closes them. */
    fixScreens() {
      const game = SL.game;
      const foot = (sel, text, fn) => {
        const at = document.querySelector(sel);
        if (!at) return;
        at.innerHTML = '';
        const b = el('button', 'screen__cta ph-close', text);
        b.type = 'button';
        b.addEventListener('click', fn);
        at.appendChild(b);
      };
      foot('#indexScreen .fabricator__foot', 'Close', () => { if (game.indexOpen) game.toggleIndex(); });
      foot('#fabricator .fabricator__foot', 'Close', () => { if (game.fabricatorOpen) game.toggleFabricator(); });
      foot('#travelScreen .fabricator__foot', 'Stay here', () => SL.Travel.close(game));
      foot('#deathScreen .screen__meta', 'Wake up', () => { if (game.player.dead) game.player.respawn(); });
      const go = el('button', 'screen__cta ph-close', 'Go');
      go.type = 'button';
      const input = document.getElementById('travelInput');
      go.addEventListener('click', () => key('keydown', 'Enter', input));
      input.parentNode.insertBefore(go, input.nextSibling);
      const say = (sel, text) => { const at = document.querySelector(sel); if (at) at.textContent = text; };
      say('#indexScreen .fabricator__hint', 'Hold 🔍 on a creature to catalogue it. Tap a card you have not scanned to see where it lives.');
      if (this.canTurn()) {
        const b = el('button', 'screen__cta screen__cta--quiet', 'Turn screen');
        b.type = 'button';
        b.addEventListener('click', () => this.turnScreen());
        document.querySelector('#pauseScreen .menu__actions').appendChild(b);
      }
      say('#pauseScreen .screen__sub', 'Your world saves itself as you play.');
    },

    // --------------------------------------------------------- the aquarium

    /** One finger slides, two fingers zoom, turn and tilt, a tap looks in. */
    bindHall() {
      const canvas = SL.game.canvas, T = SL.Tycoon;
      const toast = T.toast;
      T.toast = function (text, ...rest) {
        if (typeof text === 'string') {
          text = /Walk mode/.test(text) ? '🚶 Left thumb walks, right thumb looks' : /Ghost camera:/.test(text) ? '👻 Left thumb flies, right thumb looks'
            : text.replace(/ · T turn/, '').replace(/\bClick\b/g, 'Tap').replace(/\bclick\b/g, 'tap').replace(/Right-tap/gi, 'Tap');
        }
        return toast.call(this, text, ...rest);
      };
      let g = null;
      const busy = () => T.mode === 'build' || T.mode === 'move';
      const two = (t) => ({
        x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2,
        d: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY),
        a: Math.atan2(t[1].clientY - t[0].clientY, t[1].clientX - t[0].clientX)
      });
      canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (!T.active) return;
        this.sheet(false);
        const t = e.targetTouches;
        if (t.length === 1) g = { x: t[0].clientX, y: t[0].clientY, x0: t[0].clientX, y0: t[0].clientY, tap: true };
        else if (t.length === 2) g = { two: two(t), tap: false };
      }, { passive: false });
      canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
        if (!T.active || !g) return;
        const t = e.targetTouches, c = T.cam;
        if (t.length >= 2) {
          const n = two(t), o = g.two || n;
          c.dist *= o.d / Math.max(20, n.d);
          let turn = n.a - o.a;
          if (turn > Math.PI) turn -= Math.PI * 2; else if (turn < -Math.PI) turn += Math.PI * 2;
          c.yaw += turn;
          c.pitch += (n.y - o.y) * 0.005;
          c.goal = null;
          g = { two: n, tap: false };
          return;
        }
        if (g.two) { g = { x: t[0].clientX, y: t[0].clientY, tap: false }; return; }
        const x = t[0].clientX, y = t[0].clientY;
        if (g.tap && Math.hypot(x - g.x0, y - g.y0) < 9) return;
        g.tap = false;
        const dx = x - g.x, dy = y - g.y;
        g.x = x; g.y = y;
        if (busy()) { this.aim(x, y - 50); return; }
        const per = 2 * c.dist * Math.tan(T.camera.fov * Math.PI / 360) / canvas.clientHeight;
        const s = Math.sin(c.yaw), k = Math.cos(c.yaw), up = dy * per / Math.max(0.4, Math.sin(c.pitch));
        c.target.x += -k * dx * per - s * up;
        c.target.z += s * dx * per - k * up;
        c.goal = null;
      }, { passive: false });
      const end = (e) => {
        e.preventDefault();
        if (!T.active || !g) return;
        if (e.type === 'touchend' && g.tap && !e.targetTouches.length) {
          if (busy()) this.aim(g.x0, g.y0);
          else T.click({ clientX: g.x0, clientY: g.y0, target: canvas });
        }
        if (!e.targetTouches.length) g = null;
      };
      canvas.addEventListener('touchend', end, { passive: false });
      canvas.addEventListener('touchcancel', end, { passive: false });
    },

    aim(x, y) {
      const T = SL.Tycoon;
      T._lastMouse = { clientX: x, clientY: y };
      T.hover(T._lastMouse);
    },

    /** The hall's own bars, built afresh each time an aquarium opens. */
    buildHall(T) {
      this.ui = T.ui;
      const game = SL.game;
      const top = el('div', 'ph-strip');
      top.innerHTML = '<b data-s="money"></b><span data-s="stars"></span><span data-s="day"></span><span data-s="food"></span><i></i>';
      const say = this.say = {};
      for (const n of top.querySelectorAll('[data-s]')) say[n.dataset.s] = n;
      const btn = (parent, cls, html, fn) => {
        const b = el('button', cls, html);
        b.type = 'button';
        b.addEventListener('click', () => { game.audio.click(); fn(); });
        parent.appendChild(b);
        return b;
      };
      this.speedBtn = btn(top, 'ty-btn', '1x', () => {
        const order = [1, 2, 4, 8, 0];
        T.speed = order[(order.indexOf(T.speed) + 1) % order.length];
        T.refreshTop();
      });
      const nav = el('div', 'ph-nav');
      const tab = (icon, name, fn) => btn(nav, 'ph-tab', '<span>' + icon + '</span>' + name, () => { this.sheet(false); fn(); });
      tab('🏗️', 'Build', () => T.openBuild());
      tab('🚀', 'Fish', () => T.openShop());
      tab('🍤', 'Food', () => T.openFood());
      tab('🚶', 'Walk', () => T.toggleWalk());
      btn(nav, 'ph-tab', '<span>☰</span>More', () => this.sheet(!this.more.classList.contains('is-open')));
      this.more = el('div', 'ph-more');

      const place = el('div', 'ph-place');
      btn(place, 'ty-btn', '✕ Cancel', () => T.stopPlacing());
      btn(place, 'ty-btn', '⟳ Turn', () => T.turnGhost());
      btn(place, 'ty-btn ty-btn--buy', '✓ Place here', () => T.place());

      const walk = el('div', 'ph-walk');
      const w = (cls, html, code) => button(walk, cls, html, () => tapKey(code));
      this.near = [
        w('ph-btn--item', '🍤<small>Feed</small>', 'KeyE'),
        w('ph-btn--item', '🧽<small>Clean</small>', 'KeyC'),
        w('ph-btn--item', '🎤<small>Show</small>', 'KeyF'),
        w('ph-btn--item', '👀<small>Look</small>', 'KeyR')
      ];
      this.jump = w('ph-btn--jump', '⤒', 'Space');
      this.rise = holdKey(walk, 'ph-btn--rise', '▲', 'KeyE');
      this.sink = holdKey(walk, 'ph-btn--sink', '▼', 'KeyQ');
      const leave = el('button', 'ty-btn ph-leave', '✕ Stop');
      leave.type = 'button';
      leave.addEventListener('click', () => { this.letGo(); if (T.walk) T.toggleWalk(); else if (T.ghostOn) T.toggleGhost(); });
      walk.appendChild(leave);
      for (const n of [top, nav, this.more, place]) T.ui.insertBefore(n, T.el.modal);
      this.walkPad = walk;
      const old = this.root.querySelector('.ph-walk');
      if (old) old.remove();
      this.root.appendChild(walk);
    },

    /** Everything that does not earn a place on the bar. */
    sheet(open) {
      const T = SL.Tycoon;
      if (!this.more) return;
      this.more.classList.toggle('is-open', open);
      if (!open) return;
      this.more.innerHTML = '';
      const skip = /Build tank|Order from NASA|Order food|Turn it|Walk|Split/;
      if (this.canTurn()) {
        const b = el('button', 'ph-tile', '<span>🔄</span>Turn screen');
        b.type = 'button';
        b.addEventListener('click', () => { this.sheet(false); this.turnScreen(); });
        this.more.appendChild(b);
      }
      const all = Array.from(T.el.tools.querySelectorAll('button')).concat(
        Array.from(T.ui.querySelectorAll('.ty-top > button')).filter((b) => b.style.display !== 'none'));
      for (const from of all) {
        if (skip.test(SL.Lang.english(from))) continue;
        const b = el('button', 'ph-tile' + (from.classList.contains('is-on') ? ' is-on' : ''), from.innerHTML);
        b.type = 'button';
        b.addEventListener('click', () => { this.sheet(false); from.click(); });
        this.more.appendChild(b);
      }
    },

    // -------------------------------------------------------- turning the phone

    /**
     * Android can be asked to turn the picture even with auto-rotate off, as
     * long as the game is full screen. An iPhone cannot.
     */
    canTurn() {
      return !!(document.fullscreenEnabled && window.screen.orientation && window.screen.orientation.lock);
    },

    async turnScreen() {
      const to = window.innerWidth > window.innerHeight ? 'portrait' : 'landscape';
      try {
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
        await window.screen.orientation.lock(to);
      } catch (e) {
        const T = SL.Tycoon, say = 'Turn on Auto-rotate on your phone, then turn it';
        if (T && T.active) T.toast(say); else SL.game.hud.toast(say);
      }
    },

    /**
     * Notices the phone has been turned by looking, not by being told: some
     * Androids (Motorola among them) send the news before the new size is
     * ready, and the picture stays stretched.
     */
    watchSize(game) {
      const k = window.innerWidth + 'x' + window.innerHeight;
      if (k === this._size) return;
      const was = this._size && this._size.split('x').map(Number);
      this._size = k;
      game.resize();
      // Only a turn lifts the thumbs; an address bar sliding away does not.
      if (was && (was[0] > was[1]) !== (window.innerWidth > window.innerHeight)) this.letGo();
    },

    // ------------------------------------------------------------ each frame

    /** A tall, thin screen sees as far to the sides as a wide one, within reason. */
    lens(cam, base) {
      const a = window.innerWidth / window.innerHeight;
      const want = a >= 1 ? base : Math.min(92, 2 * Math.atan(Math.tan(base * 0.36 * Math.PI / 180) / a) * 180 / Math.PI);
      const fov = Math.max(base, want);
      if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    },

    /** What is being looked at sits in the part of the screen no panel covers. */
    shift(T, open) {
      const w = window.innerWidth, h = window.innerHeight, tall = h > w;
      const x = open && !tall ? w * 0.22 : 0, y = open && tall ? h * 0.24 : 0;
      const k = [w, h, x, y].join();
      if (k === this._shift && T.camera === this._shiftCam) return;
      this._shift = k; this._shiftCam = T.camera;
      if (x || y) T.camera.setViewOffset(w, h, x, y, w, h); else T.camera.clearViewOffset();
    },

    tick() {
      const game = SL.game, T = SL.Tycoon;
      if (!game || !game.player) return;
      if (!this.root) { this.buildPad(); this.buildSea(); this.fixScreens(); this.bindHall(); }
      this.watchSize(game);
      // No cursor to catch: looking is always the right thumb.
      if (game.lookMode !== 'drag') { game.lookMode = 'drag'; game.retryMouseLook = () => {}; }

      let where = '';
      if (T && T.active && T.ui) {
        if (T.ui !== this.ui) this.buildHall(T);
        const modal = T.el.modal.classList.contains('is-visible');
        where = modal ? 'hall' : T.walk && !T.selected ? 'walk' : T.ghostOn ? 'ghost' : 'hall';
        const busy = T.mode === 'build' || T.mode === 'move';
        if (busy && !this._busy) this.aim(window.innerWidth / 2, window.innerHeight * 0.45);
        this._busy = busy;
        const c = T.ui.classList;
        c.toggle('is-placing', busy);
        c.toggle('is-roaming', !!(T.walk || T.ghostOn));
        c.toggle('is-looking', !!T.selected);
        this.lens(T.camera, this._hallFov || (this._hallFov = T.camera.fov));
        this.shift(T, !!T.selected);
        const s = this.say, put = (n, t) => { if (n.textContent !== t) n.textContent = t; };
        put(s.money, T.el.money.textContent);
        put(s.stars, '⭐ ' + (Math.round(((T.rating && T.rating.rating) || 0) * 2) / 2));
        put(s.day, T.el.day.textContent);
        put(s.food, '🍤 ' + T.el.food.textContent);
        put(this.speedBtn, T.speed ? T.speed + 'x' : '❚❚');
        if (where === 'walk') {
          const at = T.walk.near, bag = T.walk.bag;
          this.near.forEach((b, i) => { b.hidden = !(i ? at && !bag : at || bag); });
          put(this.near[0].lastChild, bag ? 'Put in' : 'Feed');
        }
        if (this.walkPad) this.walkPad.dataset.as = where;
      } else if (game.started && !game.paused && !game.player.dead && !game.travelOpen
        && !document.querySelector('.screen.is-visible, .fabricator.is-visible')) {
        where = 'sea';
        const lit = Array.from(document.querySelectorAll('#hatchNote.is-visible, #carryNote.is-visible, #focus')).some((n) => n.textContent.indexOf('‹USE›') >= 0);
        this.use.classList.toggle('is-lit', lit);
      }
      if (!(T && T.active)) this.lens(game.camera, this._seaFov || (this._seaFov = game.camera.fov));
      const q = document.querySelector('.qte__word');
      if (q && !q.dataset.ph) { q.dataset.ph = '1'; q.textContent = 'TAP HERE!'; }

      if (where !== this.where) {
        this.letGo();
        this.where = where;
        this.root.dataset.at = where;
        this.sea.classList.remove('is-bag');
      }
    }
  });

  window.addEventListener('load', () => {
    switcher();
    if (!Phone.on) return;
    for (const g of ['gesturestart', 'gesturechange']) document.addEventListener(g, (e) => e.preventDefault(), { passive: false });
    window.addEventListener('blur', () => { if (Phone.root) Phone.letGo(); });
    const loop = () => { requestAnimationFrame(loop); Phone.tick(); };
    loop();
  });
})(window.SL);
