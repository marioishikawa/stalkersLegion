/**
 * A controller for the aquarium. It gives its player a pointer of their own, so
 * they can press any button, pick tanks and build, with no second mouse.
 *
 * Left stick pointer (push it against the edge to move the view) · right stick
 * turn the view · D-pad move the view · triggers zoom · A press · B close ·
 * X turn the tank you are placing · Start pause.
 *
 * In split screen it is player two. Alone, it works next to the mouse.
 */
(function (SL) {
  'use strict';
  const T = SL.Tycoon;
  if (!T) return;

  /** The first connected controller, or null (also when the browser won't say). */
  SL.readPad = function () {
    try {
      for (const p of navigator.getGamepads ? navigator.getGamepads() : []) if (p && p.connected) return p;
    } catch (e) { /* not allowed here */ }
    return null;
  };

  const base = { updateCamera: T.updateCamera, stop: T.stop, toggleSplit: T.toggleSplit };
  const dz = (v) => (Math.abs(v || 0) < 0.18 ? 0 : v);

  Object.assign(T, {
    updateCamera(dt) {
      this.stepPad(dt);
      return base.updateCamera.call(this, dt);
    },

    stop() {
      if (this._padEl) this._padEl.remove();
      this._padEl = null; this._pad = null;
      return base.stop.apply(this, arguments);
    },

    toggleSplit() {
      const r = base.toggleSplit.apply(this, arguments);
      if (this._pad) this._pad.x = undefined;            // start in the middle of your own half
      return r;
    },

    stepPad(dt) {
      const pad = SL.readPad();
      if (!pad) { if (this._padEl) this._padEl.style.display = 'none'; this._padOn = false; return; }
      if (!this._padOn) { this._padOn = true; this.toast('🎮 Controller ready · A press · B close'); }
      dt = Math.min(dt, 0.1);
      const st = this._pad || (this._pad = { was: {} });
      const r = this.game.canvas.getBoundingClientRect();
      const left = this.split ? r.left + r.width / 2 : r.left;
      if (st.x === undefined) { st.x = left + (r.left + r.width - left) / 2; st.y = r.top + r.height / 2; }
      const ax = pad.axes, btn = (i) => { const b = pad.buttons[i]; return b ? (b.value || (b.pressed ? 1 : 0)) : 0; };
      const hit = (i) => { const on = btn(i) > 0.5, was = st.was[i]; st.was[i] = on; return on && !was; };

      // The pointer: gentle near the middle of the stick, quick at the end.
      const lx = dz(ax[0]), ly = dz(ax[1]), speed = r.width * 0.55 * dt;
      const wantX = st.x + lx * Math.abs(lx) * speed, wantY = st.y + ly * Math.abs(ly) * speed;
      st.x = SL.clamp(wantX, r.left + 2, r.left + r.width - 3);
      st.y = SL.clamp(wantY, r.top + 2, r.top + r.height - 3);
      if (!this._padEl) {
        this._padEl = document.createElement('div');
        this._padEl.className = 'ty-pointer';
        document.body.appendChild(this._padEl);
      }
      this._padEl.style.display = 'block';
      this._padEl.style.transform = 'translate(' + st.x + 'px,' + st.y + 'px)';

      const at = document.elementFromPoint(st.x, st.y);
      const onSea = at === this.game.canvas;
      const c = this.split ? this.cam2 : this.cam, cam = this.split ? this.camera2 : this.camera;

      // Right stick: turn the view, or scroll the list under the pointer.
      const rx = dz(ax[2]), ry = dz(ax[3]);
      let list = onSea ? null : at;
      while (list && list !== document.body && !(list.scrollHeight > list.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(list).overflowY))) list = list.parentElement;
      if (list === document.body) list = null;
      if (list) list.scrollTop += ry * 900 * dt;
      else if (this.ghostOn && !this.split) {
        this.ghostView.yaw -= rx * dt * 2.2;
        this.ghostView.pitch = SL.clamp(this.ghostView.pitch - ry * dt * 1.8, -1.5, 1.5);
      } else if (rx || ry) { c.yaw -= rx * dt * 2.2; c.pitch += ry * dt * 1.4; c.goal = null; }

      // D-pad, or the pointer pushed against the edge, moves the view.
      const edge = (v, lo, hi) => (v < lo ? -1 : v > hi ? 1 : 0);
      const ex = edge(wantX, r.left + 2, r.left + r.width - 3), ey = edge(wantY, r.top + 2, r.top + r.height - 3);
      const keys = { f: btn(12) || ey < 0, b: btn(13) || ey > 0, l: btn(14) || ex < 0, r: btn(15) || ex > 0, zi: btn(7) > 0.2, zo: btn(6) > 0.2 };
      if (!(this.ghostOn && !this.split) && (keys.f || keys.b || keys.l || keys.r || keys.zi || keys.zo)) this.moveCam(dt, c, cam, keys);

      if ((lx || ly || rx || ry) && onSea && (this.mode === 'build' || this.mode === 'move')) this.hover({ clientX: st.x, clientY: st.y });
      if (hit(0)) this.padPress(at, st);
      if (hit(1)) {
        if (this.el.modal && this.el.modal.classList.contains('is-visible')) this.closeModal();
        else if (this.mode === 'build' || this.mode === 'move') this.stopPlacing();
        else { this.mode = null; this.selected = null; this.refreshTools(); this.refreshPanel(); }
      }
      if (hit(2) && (this.mode === 'build' || this.mode === 'move')) this.turnGhost();
      if (hit(9)) { this.speed = this.speed ? 0 : 1; this.refreshTop(); }
    },

    /** A on the controller: what a mouse click would do there. */
    padPress(at, st) {
      if (!at) return;
      if (at === this.game.canvas) { this.click({ clientX: st.x, clientY: st.y }); return; }
      const fire = (el, types) => { for (const t of types) el.dispatchEvent(new Event(t, { bubbles: true })); };
      if (at.tagName === 'SELECT') {
        // A list can't be opened from a controller: each press takes the next one.
        if (!at.options.length) return;
        let i = at.selectedIndex;
        do i = (i + 1) % at.options.length; while (at.options[i].disabled && i !== at.selectedIndex);
        at.selectedIndex = i;
        fire(at, ['input', 'change']);
        return;
      }
      if (at.tagName === 'INPUT' && at.type === 'range') {
        const b = at.getBoundingClientRect(), lo = +(at.min || 0), hi = +(at.max || 100);
        at.value = lo + (hi - lo) * SL.clamp((st.x - b.left) / b.width, 0, 1);
        fire(at, ['input', 'change']);
        return;
      }
      at.click();
    }
  });
})(window.SL);
