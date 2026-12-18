/**
 * Earth: a small city you walk round after the rocket brings you home.
 *
 * It is a little island town on the sea - one street, a few buildings, some
 * trees and parked cars - with NAZA at the far end of the street and a launch
 * pad behind it. Walk to NAZA's door and hand over what you brought back;
 * they build you a new ship on the pad, you climb aboard, and it takes off for
 * a quick test hop. What could go wrong?
 *
 * The town only exists while you are there: it is built when you come home
 * and taken down when you leave, so the ocean you dive in never has a city
 * standing in it. But it is a place: quit while you are in it and you come
 * back to it, where you were standing, with NAZA as far along as it was.
 */
(function (SL) {
  'use strict';

  /** Where the town stands, and how big it is. */
  const AT = { x: 0, z: -150 };
  const HALF_X = 46, HALF_Z = 22;
  const GROUND = SL.WATER_LEVEL + 2;
  const SHIP_HEIGHT = 18;
  const BUILD_TIME = 20;
  /** Grass round the town, then a beach running down under the water. */
  const GRASS = 8, BEACH = 30, SEA_BED = -6;
  /** The fishing pier, running out from the south side of the island into deep water. */
  const PIER = { x: -20, z0: HALF_Z + 2, z1: HALF_Z + GRASS + BEACH + 14, half: 1.6, y: GROUND + 0.35 };
  const FLIGHT = 6;

  const Earth = {
    active: false,
    /** 'arrived', 'building', 'ready' or 'flying'. */
    stage: 'arrived',
    timer: 0,
    boxes: [],

    /**
     * The island: level under the town and its grass, then a beach sloping
     * gently down into the sea, so you can walk off it into the water and
     * walk - or swim - back up it again.
     */
    groundAt(x, z) {
      if (!this.active) return -Infinity;
      const h = this.shape(x, z);
      if (this.stairs && this.stairs.group.visible && this.ship) {
        const s = this.ship.position;
        const up = this.stairs.heightAt(x - AT.x - s.x, z - AT.z - s.z);
        if (up > -Infinity) return Math.max(h, GROUND + 0.4 + up);
      }
      return h;
    },

    shape(x, z) {
      // The pier's deck, on its posts.
      const lx = x - AT.x, lz = z - AT.z;
      if (Math.abs(lx - PIER.x) < PIER.half && lz > PIER.z0 && lz < PIER.z1) return PIER.y;
      const dx = Math.max(0, Math.abs(x - AT.x) - HALF_X);
      const dz = Math.max(0, Math.abs(z - AT.z) - HALF_Z);
      const d = Math.hypot(dx, dz);
      if (d <= GRASS) return GROUND;
      if (d >= GRASS + BEACH) return -Infinity;
      return SL.lerp(GROUND, SEA_BED, SL.smoothstep((d - GRASS) / BEACH));
    },

    /** Keeps the diver out of the buildings. */
    collide(p, radius) {
      if (!this.active) return;
      if (this.ship && this.ship.visible && this.stage !== 'flying' && this.stage !== 'done' && p.y < GROUND + SHIP_HEIGHT) {
        const cx = AT.x + this.ship.position.x, cz = AT.z + this.ship.position.z;
        const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz), min = 1.6 + radius;
        if (d < min && d > 1e-4) { p.x = cx + dx / d * min; p.z = cz + dz / d * min; }
      }
      for (const b of this.boxes) {
        if (p.y > b.top + 0.5) continue;
        const dx = p.x - b.x, dz = p.z - b.z;
        const ox = b.hx + radius - Math.abs(dx), oz = b.hz + radius - Math.abs(dz);
        if (ox <= 0 || oz <= 0) continue;
        if (ox < oz) p.x += Math.sign(dx || 1) * ox;
        else p.z += Math.sign(dz || 1) * oz;
      }
    },

    /** Where you stand on arriving: the west end of the street, facing NAZA. */
    startPoint() {
      return { position: new THREE.Vector3(AT.x - HALF_X + 4, GROUND + 1.7, AT.z), yaw: -Math.PI / 2 };
    },

    /** The far end of the pier, in the world. */
    pierEnd() {
      return new THREE.Vector3(AT.x + PIER.x, PIER.y, AT.z + PIER.z1 - 1.5);
    },

    enter(game, quiet) {
      if (this.active) this.leave();
      this.game = game;
      this.active = true;
      this.stage = 'arrived';
      this.timer = 0;
      this.mission = 'vireth';
      this.seated = null;
      this.passenger = null;
      this.build(game);
      const p = game.player;
      if (SL.Mech && SL.Mech.piloting) SL.Mech.exit(p);
      p.position.set(AT.x - HALF_X + 4, GROUND + 1.7, AT.z);
      p.velocity.set(0, 0, 0);
      p.yaw = -Math.PI / 2;               // looking down the street, towards NAZA
      p.pitch = 0;
      p.health = p.maxHealth;
      p.oxygen = p.maxOxygen;
      if (!quiet) game.hud.toast('Home. NAZA is at the end of the street');
    },

    /** Where you are in the town and how far NAZA has got, for the save. */
    capture() {
      if (!this.active || !this.game) return null;
      const p = this.game.player.position;
      return { stage: this.stage === 'flying' || this.stage === 'done' ? 'ready' : this.stage,
        mission: this.mission, timer: this.timer, x: p.x, y: p.y, z: p.z, yaw: this.game.player.yaw };
    },

    /** Back into the town as it was left. */
    restore(data, game) {
      if (!data) return;
      this.enter(game, true);
      this.stage = data.stage || 'arrived';
      this.mission = data.mission || 'vireth';
      this.timer = data.timer || 0;
      if (this.stage === 'building' || this.stage === 'ready') {
        this.ship.visible = true;
        this.stairs.group.visible = this.stage === 'ready';
        this.ship.scale.set(1, this.stage === 'ready' ? 1 : Math.max(0.02, 1 - this.timer / BUILD_TIME), 1);
      }
      const p = game.player;
      if (typeof data.x === 'number' && this.groundAt(data.x, data.z) > -Infinity) {
        p.position.set(data.x, Math.max(data.y, GROUND + 1.7), data.z);
        p.yaw = data.yaw || 0;
      }
      p.velocity.set(0, 0, 0);
      game.hud.toast(this.stage === 'ready' ? 'Back on Earth. Your new ship is on the pad behind NAZA'
        : this.stage === 'building' ? 'Back on Earth. NAZA is still building your ship' : 'Back on Earth');
    },

    leave() {
      if (!this.active) return;
      this.active = false;
      if (this.group && this.group.parent) this.group.parent.remove(this.group);
      this.group = null;
      this.boxes = [];
    },

    // --- The town ----------------------------------------------------------------

    build(game) {
      const g = new THREE.Group();
      const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
      const box = (w, h, d, c, x, y, z, solid) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
        m.position.set(x, y, z);
        g.add(m);
        if (solid) this.boxes.push({ x: AT.x + x, z: AT.z + z, hx: w / 2, hz: d / 2, top: GROUND + h });
        return m;
      };
      this.boxes = [];

      // The ground: the island under it, pavement, and the road down the middle.
      g.add(this.buildIsland(game));
      g.add(this.buildCoast());

      // The pier: planks on posts, out to where the water is deep.
      const pierLen = PIER.z1 - PIER.z0;
      box(PIER.half * 2, 0.25, pierLen, 0x8a6a44, PIER.x, PIER.y - 0.12, PIER.z0 + pierLen / 2);
      for (let z = PIER.z0 + 2; z < PIER.z1; z += 4) {
        for (const side of [1, -1]) box(0.3, 8, 0.3, 0x5a4530, PIER.x + side * (PIER.half - 0.2), PIER.y - 4.2, z);
      }
      if (SL.People) SL.People.buildEarth(game, g, AT);
      box(HALF_X * 2, 0.1, HALF_Z * 2, 0x9a978c, 0, GROUND + 0.05, 0);
      box(HALF_X * 2, 0.12, 8, 0x3a3c3e, 0, GROUND + 0.08, 0);
      for (let x = -HALF_X + 4; x < HALF_X - 14; x += 6) box(2.4, 0.13, 0.25, 0xe8e0c0, x, GROUND + 0.1, 0);

      // Buildings either side of the street.
      const colours = [0xb8a48a, 0x8f9ea8, 0xc9b9a0, 0x7f8c7a, 0xa88f86, 0x9aa3b5];
      let k = 0;
      for (const side of [1, -1]) {
        for (let x = -HALF_X + 6; x < HALF_X - 22; x += 11) {
          const h = 6 + ((k * 37) % 13);
          const w = 8, d = 8;
          const z = side * (HALF_Z - 6);
          box(w, h, d, colours[k % colours.length], x, GROUND + h / 2, z, true);
          // Rows of lit windows on the side facing the street.
          for (let y = 2; y < h - 1; y += 2.6) {
            box(w - 1.6, 1.0, 0.1, 0xffe9a8, x, GROUND + y, z - side * (d / 2 + 0.05));
          }
          box(1.6, 2.4, 0.1, 0x4a3a2a, x, GROUND + 1.2, z - side * (d / 2 + 0.06));
          k++;
        }
      }

      // Trees along the pavement, and a few parked cars.
      for (let x = -HALF_X + 9; x < HALF_X - 20; x += 11) {
        for (const side of [1, -1]) {
          const z = side * 5.6;
          box(0.35, 2.4, 0.35, 0x5a4030, x, GROUND + 1.2, z, true);
          const crown = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), mat(0x3f7a3a));
          crown.position.set(x, GROUND + 3.4, z);
          g.add(crown);
        }
      }
      const cars = [0xc23a2a, 0x2a5ac2, 0xe0c040, 0xf0f0f0];
      [[-30, 2.3], [-8, -2.3], [6, 2.3], [-20, -2.3]].forEach(([x, z], i) => {
        box(4, 1.2, 1.9, cars[i % cars.length], x, GROUND + 0.75, z, true);
        box(2.2, 0.8, 1.7, 0x2a3036, x - 0.2, GROUND + 1.6, z);
      });

      // NAZA: a big white building at the end of the street, with its name on it.
      const nx = HALF_X - 14;
      box(12, 10, 16, 0xeef0f2, nx, GROUND + 5, -HALF_Z + 9, true);
      box(12, 10, 0.1, 0xeef0f2, nx, GROUND + 5, -HALF_Z + 1);
      this.door = new THREE.Vector3(AT.x + nx, GROUND, AT.z - HALF_Z + 9 + 8.2);
      box(3, 3.2, 0.12, 0x1d3f8a, nx, GROUND + 1.6, -HALF_Z + 17.1);
      g.add(this.sign(nx, GROUND + 8, -HALF_Z + 17.12));

      // The launch pad behind it, and the new ship, which only appears once
      // it is being built.
      const px = HALF_X - 6, pz = HALF_Z - 9;
      box(9, 0.4, 9, 0x5c6266, px, GROUND + 0.2, pz);
      this.padAt = new THREE.Vector3(AT.x + px, GROUND, AT.z + pz);
      this.ship = this.buildShip(mat);
      this.ship.position.set(px, GROUND + 0.4, pz);
      this.ship.visible = false;
      g.add(this.ship);
      this.stairs = SL.Cabin.stairs({ rDoor: this.cabin.rDoor, doorY: 4, baseY: 0 });
      this.stairs.group.position.copy(this.ship.position);
      this.stairs.group.visible = false;
      g.add(this.stairs.group);

      g.position.set(AT.x, 0, AT.z);
      game.addToWorld(g);
      this.group = g;
    },

    /** The ground of the island, grass to sand to wet sand, as one mesh. */
    buildIsland(game) {
      const mesh = new SL.MeshData();
      const step = 2;
      const ex = HALF_X + GRASS + BEACH + 2, ez = HALF_Z + GRASS + BEACH + 2;
      const nx = Math.ceil(ex * 2 / step), nz = Math.ceil(ez * 2 / step);
      const grass = new THREE.Color(0.30, 0.52, 0.24), sand = new THREE.Color(0.86, 0.78, 0.56);
      const wet = new THREE.Color(0.52, 0.46, 0.34);
      for (let j = 0; j <= nz; j++) {
        for (let i = 0; i <= nx; i++) {
          const x = -ex + i * step, z = -ez + j * step;
          let y = this.shape(AT.x + x, AT.z + z);
          if (y === -Infinity) y = SEA_BED - 1;
          const c = y >= GROUND - 0.01 ? grass : y > SL.WATER_LEVEL + 0.2 ? sand : wet;
          mesh.vertex(x, y, z, 0, 1, 0, c);
        }
      }
      for (let j = 0; j < nz; j++) {
        for (let i = 0; i < nx; i++) {
          const a = j * (nx + 1) + i, b = a + nx + 1;
          mesh.quad(a, b, b + 1, a + 1);
        }
      }
      mesh.computeNormals();
      return new THREE.Mesh(mesh.toGeometry(), game.materials.surface);
    },

    /**
     * Across the bay: the mainland. Green hills, and a city skyline along the
     * shore, too far to swim to - it is there so the island is somewhere.
     */
    buildCoast() {
      const g = new THREE.Group();
      const hill = new THREE.MeshLambertMaterial({ color: 0x5f7f52 });
      const rock = new THREE.MeshLambertMaterial({ color: 0x7c7a70 });
      const tower = [0x8e9aa8, 0xa8b0b8, 0x7a8696, 0xb8b2a6];
      // The land they stand on: a long low shore across the bay, so the city
      // and the hills are on a coast and not standing in the sea.
      const shore = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 12), new THREE.MeshLambertMaterial({ color: 0x7d8a5a }));
      shore.scale.set(340, 5, 130);
      shore.position.set(0, -1.5, 335);
      g.add(shore);
      const sand = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 12), new THREE.MeshLambertMaterial({ color: 0xcdbb88 }));
      sand.scale.set(350, 3, 140);
      sand.position.set(0, -1.6, 330);
      g.add(sand);
      for (let i = 0; i < 9; i++) {
        const a = -0.9 + i * 0.22;
        const r = 300 + (i % 3) * 25;
        const h = new THREE.Mesh(new THREE.ConeGeometry(70 + (i % 4) * 15, 30 + (i * 7) % 35, 9),
          i % 3 === 2 ? rock : hill);
        h.position.set(Math.sin(a) * r, 5, Math.cos(a) * r + 40);
        g.add(h);
      }
      for (let i = 0; i < 16; i++) {
        const a = -0.35 + i * 0.045;
        const r = 250;
        const height = 18 + ((i * 53) % 45);
        const b = new THREE.Mesh(new THREE.BoxGeometry(9, height, 9),
          new THREE.MeshLambertMaterial({ color: tower[i % tower.length] }));
        b.position.set(Math.sin(a) * r, height / 2, Math.cos(a) * r);
        g.add(b);
      }
      return g;
    },

    /** The word NAZA, painted on a board. */
    sign(x, y, z) {
      const canvas = document.createElement('canvas');
      canvas.width = 256; canvas.height = 96;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#1d3f8a';
      ctx.fillRect(0, 0, 256, 96);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 64px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NAZA', 128, 52);
      const tex = new THREE.CanvasTexture(canvas);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.25), new THREE.MeshBasicMaterial({ map: tex }));
      m.position.set(x, y, z);
      return m;
    },

    buildShip(mat) {
      const g = new THREE.Group();
      const white = mat(0xf2f4f6), blue = mat(0x1d3f8a), dark = mat(0x2c3236);
      // Two seats: one for you, one for the fisherman if he comes along.
      this.cabin = SL.Cabin.build({ mat: white, hatchMat: blue, rBottom: 1.7, rTop: 1.5, height: SHIP_HEIGHT - 4,
        baseY: 0.6, doorY: 4, seats: 2, seatColor: 0x1d3f8a });
      g.add(this.cabin.group);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4, 22), blue);
      nose.position.y = SHIP_HEIGHT - 4 + 0.6 + 2;
      g.add(nose);
      for (const y of [3, 9]) {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.62, 0.6, 22), blue);
        band.position.y = y;
        g.add(band);
      }
      for (let i = 0; i < 4; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.15, 3, 2), blue);
        const a = (i / 4) * Math.PI * 2;
        fin.position.set(Math.cos(a) * 1.9, 1.6, Math.sin(a) * 1.9);
        fin.rotation.y = -a;
        g.add(fin);
      }
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 1, 14), dark);
      bell.position.y = 0.2;
      g.add(bell);
      this.flame = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5, 14), new THREE.MeshBasicMaterial({
        color: 0xffa040, transparent: true, opacity: 0.85, depthWrite: false }));
      this.flame.rotation.x = Math.PI;
      this.flame.position.y = -2.5;
      this.flame.visible = false;
      g.add(this.flame);
      return g;
    },

    // --- Walking about --------------------------------------------------------------

    nearDoor(p) { return this.door && p.position.distanceTo(_v.set(this.door.x, p.position.y, this.door.z)) < 4; },
    /** The step outside the hatch, in the world. */
    shipDoor() {
      const s = this.ship.position, d = this.cabin.doorOut;
      return _w.set(AT.x + s.x + d.x, s.y + d.y, AT.z + s.z + d.z);
    },
    nearShipDoor(p) {
      return !!(this.ship && this.ship.visible && this.stage === 'ready'
        && p.position.distanceTo(this.shipDoor()) < 2.9 && p.position.y > this.shipDoor().y);
    },
    nearPad(p) { return this.padAt && Math.hypot(p.position.x - this.padAt.x, p.position.z - this.padAt.z) < 6; },

    prompt(p) {
      if (!this.active || p.dead) return null;
      if (this.researchWaiting()) {
        return this.nearDoor(p) ? '[E] hand NAZA your research from Vireth' : 'Take your research to NAZA, at the end of the street' + this.fisherLine();
      }
      if (this.frostOffered() || this.lastOffered()) {
        return this.nearDoor(p) ? '[E] ask NAZA about the next mission' : 'NAZA wants to see you again - walk down the street to NAZA' + this.fisherLine();
      }
      if (this.stage === 'arrived') {
        return this.nearDoor(p) ? '[E] give NAZA your materials to build a new ship' : 'Walk down the street to NAZA' + this.fisherLine();
      }
      if (this.seated) return 'In the seat · lift-off in ' + Math.ceil(this.seated.t) + ' · E to get up';
      const where = this.mission === 'frost' ? ' for Frostmere' : this.mission === 'last' ? ' for The Last World' : '';
      if (this.stage === 'building') return 'NAZA is building your new ship' + where + ' · ' + Math.ceil(this.timer) + 's';
      if (this.stage === 'ready') {
        if (this.nearShipDoor(p)) return '[E] sit down in the ship' + where;
        return this.nearPad(p) ? 'Go up the stairs to the ship\'s door' : 'Your new ship' + where + ' is on the pad behind NAZA';
      }
      return null;
    },

    interact(p) {
      if (!this.active) return false;
      const hud = this.game.hud;
      if (this.researchWaiting() && this.nearDoor(p)) {
        if (SL.Ending) SL.Ending.showResearch(this.game);
        return true;
      }
      if (this.frostOffered() && this.nearDoor(p)) {
        if (SL.Ending) SL.Ending.showFrostMission(this.game);
        return true;
      }
      if (this.lastOffered() && this.nearDoor(p)) {
        if (SL.Ending) SL.Ending.showLastMission(this.game);
        return true;
      }
      if (this.stage === 'arrived' && this.nearDoor(p)) {
        const inv = SL.Crafting.inventory;
        const total = Object.keys(inv).reduce((n, k) => n + (inv[k] || 0), 0);
        for (const k of Object.keys(inv)) inv[k] = 0;
        hud.toast('NAZA takes everything you brought back' + (total ? ' — ' + total + ' materials' : ''));
        if (hud.refreshFabricator) hud.refreshFabricator();
        this.stage = 'building';
        this.timer = BUILD_TIME;
        this.ship.visible = true;
        this.ship.scale.set(1, 0.02, 1);
        this.game.audio.craft();
        return true;
      }
      if (this.seated) { this.standUp(p); return true; }
      if (this.stage === 'ready' && this.nearShipDoor(p)) { this.sit(p); return true; }
      if (this.stage === 'ready' && this.nearPad(p)) { hud.toast('Go up the stairs to the ship\'s door'); return true; }
      return false;
    },

    /**
     * Into the seat. The fisherman takes the other one if he is coming -
     * but not to Frostmere: he does not like the cold.
     */
    sit(p) {
      const hud = this.game.hud;
      this.seated = { t: 5, shown: 6 };
      p.velocity.set(0, 0, 0);
      p.yaw = Math.atan2(-this.cabin.out.x, -this.cabin.out.z);
      p.pitch = -0.05;
      const P = SL.People;
      if (P && P.joined && this.mission !== 'frost' && this.mission !== 'last') {
        this.passenger = SL.Cabin.seated(false);
        if (this.passenger) {
          SL.Cabin.sit(this.cabin, this.passenger, 1);
          if (P.fisherFigure) P.fisherFigure.visible = false;
        }
        hud.toast('You sit down. The fisherman takes the seat next to you');
      } else if (P && P.joined && this.mission === 'frost') {
        hud.toast('The fisherman stays on the pier - "Frostmere? Too cold for me. Bring me back a fish"');
      } else if (P && P.joined && this.mission === 'last') {
        hud.toast('The fisherman waves from the pier - "Half of it is on fire? You go. Bring me back a fish"');
      } else {
        hud.toast('You sit down and strap in');
      }
      this.game.audio.craft();
    },

    standUp(p) {
      this.seated = null;
      this.dropPassenger();
      const d = this.shipDoor();
      p.position.set(d.x, d.y + 1.7, d.z);
      p.velocity.set(0, 0, 0);
      this.game.hud.toast('You get up out of the seat');
    },

    dropPassenger() {
      if (this.passenger && this.passenger.parent) this.passenger.parent.remove(this.passenger);
      this.passenger = null;
      if (SL.People && SL.People.fisherFigure) SL.People.fisherFigure.visible = true;
    },

    /** After the game: NAZA builds a ship for the cold, on the same pad. */
    orderFrostShip() {
      this.mission = 'frost';
      this.stage = 'building';
      this.timer = BUILD_TIME;
      this.ship.visible = true;
      this.ship.position.y = GROUND + 0.4;
      this.ship.scale.set(1, 0.02, 1);
      this.stairs.group.visible = false;
      this.game.audio.craft();
      this.game.hud.toast('NAZA is building a ship for the cold on the pad behind the building');
    },

    /** The fisherman's job, as a second line under the main goal - if it is still open. */
    fisherLine() {
      const P = SL.People;
      if (!P) return '';
      if (P.stage === 'new') return '\nTalk to the fisherman at the end of the pier [optional]';
      if (P.stage === 'asked') {
        return SL.Index.scanned.whaleshark ? '\nGo back to the fisherman to be paid [optional]'
          : '\nFind and scan a whale shark for the fisherman [optional]';
      }
      return '';
    },

    /** After the game: NAZA builds a ship for The Last World, on the same pad. */
    orderLastShip() {
      this.orderFrostShip();
      this.mission = 'last';
      this.game.hud.toast('NAZA is building a ship for The Last World on the pad behind the building');
    },

    /** The game is finished, and NAZA has a new mission: the cold planet. */
    frostOffered() {
      const w = this.game && this.game.world;
      return !!(w && w.gameFinished && w.researchDone && !w.frostDone && this.mission !== 'frost'
        && this.stage !== 'building' && this.stage !== 'flying');
    },

    /** Back from Frostmere: NAZA's last mission, the planet that is three in one. */
    lastOffered() {
      const w = this.game && this.game.world;
      return !!(w && w.frostDone && this.mission !== 'last'
        && this.stage !== 'building' && this.stage !== 'flying' && this.stage !== 'ready');
    },

    /** Back from Vireth, with research NAZA has not had yet. */
    researchWaiting() {
      const w = this.game && this.game.world;
      return !!(w && w.research && !w.researchDone);
    },

    get flying() { return this.active && this.stage === 'flying'; },
    get holding() { return this.active && (this.stage === 'flying' || !!this.seated); },

    /** While the new ship flies, you watch it go. */
    carry(p) {
      p.velocity.set(0, 0, 0);
      const s = this.ship;
      if (this.seated) {
        const e = this.cabin.seatEyes[0];
        p.position.set(AT.x + s.position.x + e.x, s.position.y + e.y, AT.z + s.position.z + e.z);
        return;
      }
      const wx = AT.x + s.position.x, wz = AT.z + s.position.z;
      p.position.set(wx - 14, GROUND + 6, wz - 10);
      p.yaw = Math.atan2(-(wx - p.position.x), -(wz - p.position.z));
      p.pitch = SL.clamp(Math.atan2(s.position.y - 4, 18) * 0.8, 0, 1.1);
    },

    update(dt) {
      if (!this.active) return;
      // The hatch opens for whoever comes up the stairs.
      if (this.cabin && this.ship.visible) {
        const p = this.game.player.position;
        const want = this.stage === 'ready' && (!this.seated || this.seated.t > 1.2) && p.distanceTo(this.shipDoor()) < 6 ? 1 : 0;
        const c = this.cabin.openness;
        const o = c + Math.sign(want - c) * Math.min(Math.abs(want - c), dt * 1.5);
        if (o !== c) this.cabin.open(o);
      }
      if (this.seated) {
        const s = this.seated;
        s.t -= dt;
        const n = Math.ceil(s.t);
        if (n < s.shown && n <= 3 && n > 0) this.game.hud.toast(String(n));
        s.shown = n;
        if (s.t <= 0) {
          this.seated = null;
          this.stage = 'flying';
          this.timer = 0;
          this.flame.visible = true;
          this.game.hud.toast(this.mission === 'frost' ? 'Lift-off - next stop, Frostmere'
            : this.mission === 'last' ? 'Lift-off - next stop, The Last World' : 'Test flight — lift-off');
          this.game.audio.blow(0);
        }
        return;
      }
      if (this.stage === 'building') {
        this.timer = Math.max(0, this.timer - dt);
        this.ship.scale.set(1, Math.max(0.02, 1 - this.timer / BUILD_TIME), 1);
        if (this.timer <= 0) {
          this.stage = 'ready';
          this.stairs.group.visible = true;
          this.game.audio.craft();
          this.game.hud.toast('The new ship is ready on the pad behind NAZA - go up the stairs and take a seat');
        }
      } else if (this.stage === 'flying') {
        this.timer += dt;
        this.ship.position.y = GROUND + 0.4 + 2 * this.timer * this.timer;
        this.flame.scale.set(1, 1 + Math.sin(this.game.time * 30) * 0.15, 1);
        if (this.timer > FLIGHT) {
          this.stage = 'done';
          this.flame.visible = false;
          this.dropPassenger();
          if (this.mission === 'frost' && SL.Ending) SL.Ending.showFrostMission(this.game, 1);
          else if (this.mission === 'last' && SL.Ending) SL.Ending.showLastMission(this.game, 1);
          else this.game.crashScreen();
        }
      }
    }
  };

  const _v = new THREE.Vector3();
  const _w = new THREE.Vector3();
  SL.Earth = Earth;
})(window.SL);
