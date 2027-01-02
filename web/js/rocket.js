/**
 * The rocket home.
 *
 * Finishing a world - every species catalogued, every leviathan dead - opens
 * the last job: the launch pad on the crater sand beside the wreck. Bring it
 * eighty titanium, twenty quartz, five simyphit and five gold and it spends
 * five minutes putting a rocket together, rising up off the pad as it goes.
 * Climb aboard and it takes you up out of the sea and home.
 *
 * Going home does not end the world. You can come back down and keep diving,
 * and the rocket is waiting on the pad if you want to leave again.
 */
(function (SL) {
  'use strict';

  const LEGION_COST = { titanium: 80, quartz: 20, simyphit: 5, gold: 5 };
  /** Vireth's rocket is built from Vireth: heavier on the green stone it is rich in. */
  const VIRETH_COST = { titanium: 70, quartz: 15, simyphit: 12, gold: 6 };
  const costOf = () => (SL.Planet && SL.Planet.onVireth ? VIRETH_COST : LEGION_COST);
  const BUILD_TIME = 300;
  const HEIGHT = 14;
  /** How long the flight lasts before the ending screen. */
  const FLIGHT = 8;

  function costLine() {
    const COST = costOf();
    return Object.keys(COST).map((k) => COST[k] + ' ' + k).join(' · ');
  }

  function clock(seconds) {
    const s = Math.ceil(seconds);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  const Rocket = {
    /** 'none' (not paid for), 'building', 'built', or 'flying'. */
    state: 'none',
    remaining: 0,
    flightTime: 0,
    wentHome: false,

    setup(game) {
      this.game = game;
      this.state = 'none';
      this.remaining = 0;
      this.flightTime = 0;
      this.wentHome = false;
      this.seated = null;
      this.passenger = null;
      this.cabin = null;
      this.stairs = null;
      if (!SL.Wreck || SL.Wreck.absent) { this.group = null; this.pad = null; this.console = null; this.at = null; return; }
      this.pad = SL.Wreck.rocketPoint();
      this.buildPad(game);
      this.buildRocket(game);
      this.show();
    },

    buildPad(game) {
      const g = new THREE.Group();
      const concrete = new THREE.MeshLambertMaterial({ color: 0x5c6266 });
      const yellow = new THREE.MeshLambertMaterial({ color: 0xc9a227 });
      const steel = new THREE.MeshLambertMaterial({ color: 0x3a4246 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.0, 0.4, 28), concrete);
      base.position.y = 0.1;
      g.add(base);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.1, 6, 36), yellow);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.32;
      g.add(ring);
      // The gantry: a tower beside the rocket with a few cross-braces.
      for (const [x, z] of [[4.2, -0.5], [4.2, 0.5], [5.2, -0.5], [5.2, 0.5]]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, HEIGHT + 1, 0.18), steel);
        leg.position.set(x, (HEIGHT + 1) / 2, z);
        g.add(leg);
      }
      for (let y = 2; y < HEIGHT; y += 3) {
        const brace = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 1.2), steel);
        brace.position.set(4.7, y, 0);
        g.add(brace);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.3), yellow);
        arm.position.set(3.0, y + 0.4, 0);
        g.add(arm);
      }
      this.lampMat = new THREE.MeshBasicMaterial({ color: 0xf04030 });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), this.lampMat);
      lamp.position.set(4.7, HEIGHT + 1.2, 0);
      g.add(lamp);
      g.position.copy(this.pad);
      game.addToWorld(g);
      this.padGroup = g;
    },

    buildRocket(game) {
      if (SL.Planet && SL.Planet.onVireth) { this.buildLance(game); return; }
      const white = new THREE.MeshLambertMaterial({ color: 0xe8ebe6 });
      const red = new THREE.MeshLambertMaterial({ color: 0xc23a2a });
      const dark = new THREE.MeshLambertMaterial({ color: 0x2c3236 });
      const glass = new THREE.MeshBasicMaterial({ color: 0x9fe8ff });
      const g = new THREE.Group();
      this.fitCabin(g, { mat: white, hatchMat: red, rBottom: 1.2, rTop: 1.1, height: HEIGHT - 3.5, baseY: 0.5,
        doorY: 4, seats: 1, seatColor: 0xc23a2a });
      const nose = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3, 20), red);
      nose.position.y = HEIGHT - 3 + 1.5;
      g.add(nose);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.5, 20), red);
      band.position.y = 3;
      g.add(band);
      const window_ = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), glass);
      window_.position.set(0, HEIGHT - 4.5, 1.05);
      g.add(window_);
      for (let i = 0; i < 4; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 1.4), red);
        const a = (i / 4) * Math.PI * 2;
        fin.position.set(Math.cos(a) * 1.4, 1.4, Math.sin(a) * 1.4);
        fin.rotation.y = -a;
        g.add(fin);
      }
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.95, 0.9, 14), dark);
      bell.position.y = 0.2;
      g.add(bell);
      // The flame, only lit on the way up.
      this.flame = new THREE.Mesh(new THREE.ConeGeometry(0.85, 4, 14), new THREE.MeshBasicMaterial({
        color: 0xffa040, transparent: true, opacity: 0.85, depthWrite: false }));
      this.flame.rotation.x = Math.PI;
      this.flame.position.y = -2;
      this.flame.visible = false;
      g.add(this.flame);
      g.position.copy(this.pad);
      game.addToWorld(g);
      this.group = g;
    },

    /**
     * Vireth's rocket, the Ember Lance: black and gold, needle-nosed, with
     * two boosters strapped to its sides and a ring that glows round its
     * waist - built for the long way home.
     */
    buildLance(game) {
      const black = new THREE.MeshLambertMaterial({ color: 0x1c1a1a });
      const gold = new THREE.MeshLambertMaterial({ color: 0xd8a830 });
      const ember = new THREE.MeshBasicMaterial({ color: 0xff7a20 });
      const glass = new THREE.MeshBasicMaterial({ color: 0xffe08a });
      const g = new THREE.Group();
      // Two seats: the fisherman, if he came, flies home beside you.
      this.fitCabin(g, { mat: black, hatchMat: gold, rBottom: 1.25, rTop: 0.95, height: HEIGHT - 3, baseY: 0.5,
        doorY: 3.4, seats: 2, seatColor: 0xd8a830 });
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.95, 4, 24), gold);
      nose.position.y = HEIGHT - 2.5 + 2;
      g.add(nose);
      for (const y of [2.2, 6.5]) {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(1.2 - y * 0.02, 1.2 - y * 0.02, 0.35, 24), gold);
        band.position.y = y;
        g.add(band);
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.12, 8, 32), ember);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 9;
      g.add(ring);
      for (let i = 0; i < 3; i++) {
        const w = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), glass);
        const a = i * 0.5 - 0.5;
        w.position.set(Math.sin(a) * 1.0, HEIGHT - 4.2, Math.cos(a) * 1.0);
        g.add(w);
      }
      for (const side of [1, -1]) {
        const booster = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 7, 14), black);
        booster.position.set(side * 1.75, 3.9, 0);
        g.add(booster);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.4, 14), gold);
        cap.position.set(side * 1.75, 8.1, 0);
        g.add(cap);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 1.3), gold);
        fin.position.set(side * 2.3, 1.2, 0);
        g.add(fin);
      }
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 0.9, 14), black);
      bell.position.y = 0.2;
      g.add(bell);
      this.flame = new THREE.Mesh(new THREE.ConeGeometry(1.4, 6, 14), new THREE.MeshBasicMaterial({
        color: 0xff9030, transparent: true, opacity: 0.9, depthWrite: false }));
      this.flame.rotation.x = Math.PI;
      this.flame.position.y = -3;
      this.flame.visible = false;
      g.add(this.flame);
      g.position.copy(this.pad);
      game.addToWorld(g);
      this.group = g;
    },

    /** The rocket as far along as it is: absent, growing, or whole. */
    show() {
      if (!this.group) return;
      const built = this.state === 'built' || this.state === 'flying';
      const progress = this.state === 'building' ? 1 - this.remaining / BUILD_TIME : built ? 1 : 0;
      this.group.visible = progress > 0;
      if (this.stairs) this.stairs.group.visible = built;
      this.group.scale.set(1, Math.max(0.02, progress), 1);
      this.lampMat.color.setHex(built ? 0x40e070 : this.state === 'building' ? 0xf0b030 : 0xf04030);
    },

    /** The hull with its door, the cabin and seats, and the stairs up to it on the pad. */
    fitCabin(g, o) {
      this.cabin = SL.Cabin.build(o);
      g.add(this.cabin.group);
      if (this.stairs && this.stairs.group.parent) this.stairs.group.parent.remove(this.stairs.group);
      this.stairs = SL.Cabin.stairs({ rDoor: this.cabin.rDoor, doorY: o.doorY, baseY: 0.3 });
      if (this.padGroup) this.padGroup.add(this.stairs.group);
    },

    /** The door's step, outside the hatch, in the world. */
    doorPoint() {
      return this.cabin.doorOut.clone().add(this.pad);
    },

    nearDoorWide(p) {
      if (!this.pad || !this.cabin) return false;
      return p.position.distanceTo(this.doorPoint()) < 6;
    },

    nearDoor(p) {
      if (!this.pad || !this.cabin) return false;
      return p.position.distanceTo(this.doorPoint().add(_up)) < 2.6;
    },

    // --- Saving ---------------------------------------------------------------------

    capture() {
      if (this.state === 'none' && !this.wentHome) return null;
      return { state: this.state === 'flying' ? 'built' : this.state, remaining: this.remaining, wentHome: this.wentHome };
    },

    restore(data) {
      if (!data) return;
      this.state = data.state || 'none';
      this.remaining = data.remaining || 0;
      this.wentHome = !!data.wentHome;
      this.show();
    },

    // --- The diver -------------------------------------------------------------------

    near(p) {
      if (!this.pad) return false;
      const dx = p.position.x - this.pad.x, dz = p.position.z - this.pad.z;
      return dx * dx + dz * dz < 6.5 * 6.5 && p.position.y < this.pad.y + HEIGHT + 2;
    },

    prompt(p) {
      if (this.seated) return 'In the seat · lift-off in ' + Math.ceil(this.seated.t) + ' · E to get up';
      if (p.dead || !(this.near(p) || (this.state === 'built' && this.nearDoor(p)))) return null;
      if (this.state === 'building') return 'Rocket pad · building the rocket · ' + clock(this.remaining) + ' to go';
      if (this.state === 'built') {
        if (!this.canLaunch()) return 'Rocket ready · finish every objective to launch it · ' + SL.Quest.summary();
        if (!this.nearDoor(p)) return 'Rocket ready · go up the stairs to the door';
        return SL.Planet && SL.Planet.onVireth ? '[E] sit down in the Ember Lance and fly back to Earth'
          : '[E] sit down in the rocket and go home';
      }
      const what = SL.Planet && SL.Planet.onVireth ? 'the Ember Lance' : 'the rocket';
      return '[E] build ' + what + ' · ' + costLine() + ' · takes 5 minutes';
    },

    /**
     * Anyone can build the rocket at any time; launching it needs every
     * objective done - except in creative, where it goes whenever you like.
     */
    canLaunch() {
      return !!(SL.Quest.finished || (this.game && this.game.mode === 'creative'));
    },

    /** E. Returns true if it used the key. */
    interact(p) {
      if (this.seated) { this.standUp(p); return true; }
      if (!this.game || p.dead || this.state === 'flying') return false;
      if (!this.near(p) && !(this.state === 'built' && this.nearDoor(p))) return false;
      const hud = this.game.hud;
      if (this.state === 'building') { hud.toast('The rocket will be ready in ' + clock(this.remaining)); return true; }
      if (this.state === 'built') {
        if (!this.canLaunch()) {
          hud.toast('The rocket is built, but it cannot launch until every objective is done — ' + SL.Quest.summary());
          return true;
        }
        if (!this.nearDoor(p)) { hud.toast('Go up the stairs to the rocket\'s door'); return true; }
        this.sit(p);
        return true;
      }
      const inv = SL.Crafting.inventory;
      const COST = costOf();
      const short = Object.keys(COST).filter((k) => (inv[k] || 0) < COST[k]);
      if (short.length) {
        hud.toast('The rocket needs ' + costLine() + ' — short of ' + short.join(', '));
        return true;
      }
      for (const k of Object.keys(COST)) inv[k] -= COST[k];
      this.state = 'building';
      this.remaining = BUILD_TIME;
      this.game.audio.craft();
      hud.toast('The rocket is being built — five minutes');
      if (hud.refreshFabricator) hud.refreshFabricator();
      this.show();
      this.game.saveWorld();
      return true;
    },

    // --- The rustjaw at the surface ------------------------------------------------

    /** A rustjaw clamps onto the rocket: PRESS W, three real seconds. */
    startAmbush() {
      const game = this.game;
      const s = SL.Species.stalker;
      const built = SL.buildBody(s);
      const body = new THREE.Group();
      const whole = SL.assembleBody(built, game.materials.surface);
      body.add(whole.root);
      const tail = new THREE.Mesh(built.tail, game.materials.surface);
      tail.position.copy(built.tailPivot);
      whole.tailParent.add(tail);
      if (built.jaw) {
        const jaw = new THREE.Mesh(built.jaw, game.materials.surface);
        jaw.position.copy(built.jawPivot);
        jaw.rotation.x = 0.7;                       // wide open, on the hull
        whole.jawParent.add(jaw);
      }
      body.scale.setScalar(2.6);
      // Biting the side of the rocket, low down, tail hanging away.
      const g = this.group.position;
      // Half out of the water, jaws on the hull, where you can see it.
      body.position.set(g.x + 1.6, SL.WATER_LEVEL + 0.4, g.z + 1.6);
      body.lookAt(g.x, SL.WATER_LEVEL + 1.6, g.z);
      game.addToWorld(body);

      const el = document.createElement('div');
      el.className = 'qte';
      el.innerHTML = '<div class="qte__word">PRESS <b>W</b></div><div class="qte__bar"><i></i></div>'
        + '<div class="qte__note">A stalker has the rocket!</div>';
      el.addEventListener('pointerdown', () => this.shakeOff());
      document.body.appendChild(el);

      this.onKey = (e) => { if (e.code === 'KeyW' || e.code === 'ArrowUp') this.shakeOff(); };
      window.addEventListener('keydown', this.onKey, true);
      this.ambush = { start: performance.now(), body, el, shaken: false, fall: 0 };
      game.audio.bite(0);
    },

    shakeOff() {
      const a = this.ambush;
      if (!a || a.shaken || a.failed) return;
      a.shaken = true;
      this.game.hud.toast('You shook it off!');
      this.endPrompt();
    },

    endPrompt() {
      const a = this.ambush;
      if (a.el && a.el.parentNode) a.el.parentNode.removeChild(a.el);
      if (this.onKey) window.removeEventListener('keydown', this.onKey, true);
      this.onKey = null;
    },

    updateAmbush(dt) {
      const a = this.ambush;
      const game = this.game;
      const left = 1 - (performance.now() - a.start) / 3000;
      // The rocket shudders; the rustjaw hangs on.
      this.group.rotation.z = Math.sin(game.time * 40) * 0.03;
      if (!a.shaken && !a.failed) {
        const bar = a.el.querySelector('.qte__bar i');
        if (bar) bar.style.transform = 'scaleX(' + Math.max(0, left).toFixed(3) + ')';
        if (left <= 0) {
          a.failed = true;
          this.endPrompt();
          this.dragDown();
        }
        return;
      }
      if (a.shaken) {
        // It drops away into the water, and the climb carries on.
        a.fall += dt;
        a.body.position.y -= dt * (4 + a.fall * 10);
        a.body.rotation.z += dt * 3;
        if (a.fall > 1.4) {
          if (a.body.parent) a.body.parent.remove(a.body);
          this.group.rotation.z = 0;
          this.ambush = null;
          this.ambushDone = true;
        }
      }
    },

    /** Too slow: it drags the rocket off course, and down on another world. */
    dragDown() {
      const game = this.game;
      const a = this.ambush;
      if (a.body.parent) a.body.parent.remove(a.body);
      this.group.rotation.z = 0;
      this.ambush = null;
      this.ambushDone = true;
      this.state = 'built';
      this.flame.visible = false;
      this.group.position.copy(this.pad);
      // The crash, told the way the NAZA one is - then you climb out on Vireth.
      game.setPaused(true);
      game.completionOpen = true;
      document.getElementById('pauseScreen').classList.remove('is-visible');
      document.getElementById('nasaTitle').innerHTML = 'Off <em>course</em>';
      document.getElementById('nasaText').textContent = 'The stalker would not let go. It dragged the rocket '
        + 'round as it cleared the water, the engine screamed, and by the time it fell away you were pointed '
        + 'at the wrong part of the sky. There is no going home now: the rocket comes down hard on a hot, '
        + 'red ocean world - Vireth.';
      document.getElementById('nasaButton').textContent = 'Climb out';
      game.nasaStep = 1;
      document.getElementById('nasaScreen').classList.add('is-visible');
      game.updateCursor();
    },

    /** Into the seat. The door shuts, and a short countdown - E gets you out again. */
    sit(p) {
      if (SL.Mech && SL.Mech.piloting) SL.Mech.exit(p);
      this.seated = { t: 5, shown: 6 };
      p.velocity.set(0, 0, 0);
      // Looking out of the door.
      p.yaw = Math.atan2(-this.cabin.out.x, -this.cabin.out.z);
      p.pitch = -0.05;
      const hud = this.game.hud;
      // The fisherman, if he came, takes the other seat.
      const P = SL.People;
      if (this.cabin.seatSpots.length > 1 && P && P.joined && P.buddy) {
        this.passenger = SL.Cabin.seated(true);
        if (this.passenger) {
          SL.Cabin.sit(this.cabin, this.passenger, 1);
          if (P.buddy.mesh) P.buddy.mesh.visible = false;
          hud.toast('You sit down. The fisherman climbs in and takes the other seat');
        }
      } else hud.toast('You sit down and strap in');
      this.game.audio.craft();
    },

    standUp(p) {
      this.seated = null;
      if (this.passenger) {
        if (this.passenger.parent) this.passenger.parent.remove(this.passenger);
        this.passenger = null;
        if (SL.People && SL.People.buddy && SL.People.buddy.mesh) SL.People.buddy.mesh.visible = true;
      }
      const d = this.doorPoint();
      p.position.set(d.x, d.y + 1.2, d.z);
      p.velocity.set(0, 0, 0);
      this.game.hud.toast('You get up out of the seat');
    },

    launch(p) {
      if (SL.Mech && SL.Mech.piloting) SL.Mech.exit(p);
      this.state = 'flying';
      this.flightTime = 0;
      this.ambushDone = false;
      this.flame.visible = true;
      this.game.hud.toast('Lift-off');
      this.game.audio.blow(0);
    },

    /** While flying, the diver rides in the nose, looking out. Called from the diver's update. */
    carry(p) {
      p.velocity.set(0, 0, 0);
      if (this.seated) {
        const eye = this.cabin.seatEyes[0];
        p.position.set(this.group.position.x + eye.x, this.group.position.y + eye.y, this.group.position.z + eye.z);
        return;
      }
      p.position.set(this.group.position.x + 7, this.group.position.y + HEIGHT * 0.6, this.group.position.z + 7);
      // Looking at the rocket as it climbs.
      const dx = this.group.position.x - p.position.x, dz = this.group.position.z - p.position.z;
      p.yaw = Math.atan2(-dx, -dz);
      p.pitch = 0.15;
    },

    get flying() { return this.state === 'flying'; },
    /** Sitting in it, or flying in it: either way the diver is not steering. */
    get holding() { return this.state === 'flying' || !!this.seated; },

    update(dt) {
      const game = this.game;
      if (!game || !this.group) return;

      // The hatch opens for whoever comes up the stairs, and shuts behind them.
      if (this.cabin) {
        const want = this.state === 'built' && (!this.seated || this.seated.t > 1.2) && this.nearDoorWide(game.player) ? 1 : 0;
        const o = this.cabin.openness + Math.sign(want - this.cabin.openness) * Math.min(Math.abs(want - this.cabin.openness), dt * 1.5);
        if (o !== this.cabin.openness) this.cabin.open(o);
      }

      if (this.seated) {
        const s = this.seated;
        s.t -= dt;
        const n = Math.ceil(s.t);
        if (n < s.shown && n <= 3 && n > 0) game.hud.toast(String(n));
        s.shown = n;
        if (s.t <= 0) {
          this.seated = null;
          this.launch(game.player);
        }
        return;
      }

      if (this.state === 'building') {
        const before = this.remaining;
        this.remaining = Math.max(0, this.remaining - dt);
        for (const mark of [240, 180, 120, 60]) {
          if (before > mark && this.remaining <= mark) game.hud.toast('Rocket ' + clock(this.remaining) + ' from ready');
        }
        if (this.remaining <= 0) {
          this.state = 'built';
          game.audio.craft();
          game.hud.toast('The rocket is ready — climb aboard at the pad to go home');
          game.saveWorld();
        }
        this.show();
      }

      if (this.state === 'flying') {
        // Leaving Staqrust, a rustjaw goes for the rocket just as it breaks
        // the surface. Everything waits on the diver for three seconds.
        if (this.ambush) { this.updateAmbush(dt); return; }
        if (!this.ambushDone && SL.Planet && SL.Planet.current === 1
          && this.group.position.y + HEIGHT * 0.4 > SL.WATER_LEVEL - 2) {
          this.startAmbush();
          return;
        }
        this.flightTime += dt;
        const t = this.flightTime;
        // Slow off the pad, then faster and faster.
        this.group.position.y = this.pad.y + 1.5 * t * t;
        this.flame.scale.set(1, 1 + Math.sin(game.time * 30) * 0.15, 1);
        if (SL.Bubbles && this.group.position.y < SL.WATER_LEVEL) {
          SL.Bubbles.puff(game, this.group.position, 3, 1.2, 0.2);
        }
        if (t > FLIGHT) this.arrive();
      }
    },

    /** Home. */
    arrive() {
      const game = this.game;
      if (this.passenger) {
        if (this.passenger.parent) this.passenger.parent.remove(this.passenger);
        this.passenger = null;
        if (SL.People && SL.People.buddy && SL.People.buddy.mesh) SL.People.buddy.mesh.visible = true;
      }
      this.state = 'built';
      this.wentHome = true;
      this.flame.visible = false;
      this.group.position.copy(this.pad);
      this.show();
      if (game.world) game.world.wentHome = true;
      // Back in the wreck, for if they come back down.
      const p = game.player;
      if (SL.Wreck) {
        const spawn = SL.Wreck.spawnPoint();
        p.position.copy(spawn.position);
        p.yaw = spawn.yaw;
      }
      p.velocity.set(0, 0, 0);
      game.saveWorld();
      // From Vireth, the Ember Lance takes you straight back to Earth, with
      // everything you found for NAZA.
      if (SL.Planet && SL.Planet.onVireth) { game.returnFromVireth(); return; }
      game.showHome();
    }
  };

  const _up = new THREE.Vector3(0, 1.2, 0);
  SL.Rocket = Rocket;
})(window.SL);
