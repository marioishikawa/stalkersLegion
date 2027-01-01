/**
 * Holiday hats.
 *
 * On a holiday every animal in the sea wears a hat for it, picked from the
 * real date on the player's computer:
 *
 *   New Year     30 Dec - 2 Jan   a striped party cone with a firework bursting off the top
 *   Valentine's  12 - 15 Feb      a heart on a spring
 *   St Patrick's 14 - 18 Mar      a leprechaun's green top hat with a gold buckle
 *   Easter       Easter Sunday, two days either side: bunny ears
 *   Halloween    24 Oct - 1 Nov   a pumpkin
 *   Christmas    18 - 27 Dec      a Santa hat
 *
 * `?hat=santa` (or newyear, valentine, leprechaun, bunny, pumpkin, none) in the
 * address forces one, for trying them out of season.
 *
 * Each hat is built once, about one unit tall with its brim at y = 0 facing
 * +z, and shared; a creature scales it to the height of its own head.
 */
(function (SL) {
  'use strict';

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const C = (r, g, b) => new THREE.Color(r, g, b);

  function easterSunday(year) {
    // Anonymous Gregorian algorithm.
    const a = year % 19, b = Math.floor(year / 100), c = year % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(year, month, day);
  }

  const EVENTS = {
    newyear: 'New Year',
    valentine: "Valentine's Day",
    leprechaun: "St Patrick's Day",
    bunny: 'Easter',
    pumpkin: 'Halloween',
    santa: 'Christmas'
  };

  function eventFor(date) {
    const m = date.getMonth() + 1, d = date.getDate();
    if ((m === 12 && d >= 30) || (m === 1 && d <= 2)) return 'newyear';
    if (m === 12 && d >= 18 && d <= 27) return 'santa';
    if (m === 2 && d >= 12 && d <= 15) return 'valentine';
    if (m === 3 && d >= 14 && d <= 18) return 'leprechaun';
    if ((m === 10 && d >= 24) || (m === 11 && d === 1)) return 'pumpkin';
    const easter = easterSunday(date.getFullYear());
    const days = Math.round((new Date(date.getFullYear(), m - 1, d) - easter) / 86400000);
    if (Math.abs(days) <= 2) return 'bunny';
    return null;
  }

  let forced;
  try {
    const q = new URLSearchParams(location.search).get('hat');
    if (q) forced = q === 'none' ? null : q;
  } catch (e) { /* no address to read */ }

  /**
   * A solid of revolution round the y axis. `profile` is [radius, y] from the
   * bottom up; `color(lon, ring)` colours each quad; `bump(angle)` scales the
   * radius round the ring (the ribs of a pumpkin).
   */
  function lathe(mesh, profile, segs, color, bump) {
    const base = mesh.count;
    for (let r = 0; r < profile.length; r++) {
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const k = bump ? bump(a) : 1;
        const rad = profile[r][0] * k;
        const x = Math.sin(a) * rad, z = Math.cos(a) * rad;
        mesh.vertex(x, profile[r][1], z, Math.sin(a), 0, Math.cos(a), color(s, r));
      }
    }
    const row = segs + 1;
    for (let r = 0; r < profile.length - 1; r++) {
      for (let s = 0; s < segs; s++) {
        const i0 = base + r * row + s, i1 = i0 + 1, i2 = i0 + row + 1, i3 = i0 + row;
        mesh.quad(i0, i3, i2, i1);
      }
    }
  }

  const MeshData = () => new SL.MeshData();

  function buildSanta() {
    const mesh = MeshData();
    const red = C(0.82, 0.06, 0.08), white = C(0.97, 0.97, 0.97);
    // Fur brim.
    lathe(mesh, [[0.5, -0.04], [0.56, 0.02], [0.56, 0.12], [0.5, 0.18], [0.44, 0.12], [0.44, 0.02], [0.5, -0.04]], 14, () => white);
    // The floppy red cone, curling over to one side.
    const spine = [], hw = [], hh = [], cols = [];
    const N = 10;
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const bend = u * u;
      spine.push(V(0, 0.1 + Math.sin(u * 1.9) * 0.7, -bend * 0.55));
      const r = 0.46 * (1 - u) + 0.04;
      hw.push(r); hh.push(r);
      cols.push(red);
    }
    SL.Geo.loft(mesh, spine, hw, hh, cols, 12, 2, red, 0);
    const tip = spine[N - 1];
    SL.Geo.sphere(mesh, tip.x, tip.y - 0.03, tip.z - 0.06, 0.13, 8, white);
    return { hat: mesh };
  }

  function buildLeprechaun() {
    const mesh = MeshData();
    const green = C(0.06, 0.48, 0.16), dark = C(0.04, 0.04, 0.04), gold = C(1.0, 0.80, 0.16);
    lathe(mesh, [[0, 0], [0.78, 0], [0.8, 0.05], [0.42, 0.06]], 16, () => green);
    lathe(mesh, [[0.42, 0.05], [0.43, 0.24], [0.44, 0.25], [0.5, 0.92], [0.5, 0.94], [0, 0.95]], 16,
      (s, r) => (r < 2 ? dark : green));
    // Buckle on the band, at the front.
    SL.Geo.box(mesh, 0, 0.145, 0.445, 0.11, 0.085, 0.02, gold);
    SL.Geo.box(mesh, 0, 0.145, 0.455, 0.06, 0.045, 0.02, dark);
    // A shamrock tucked in the band at the side.
    const leaf = C(0.2, 0.7, 0.2);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.09 + 0.5;
      SL.Geo.sphere(mesh, 0.47, 0.3 + Math.sin(a) * 0.07, Math.cos(a) * 0.07, 0.06, 6, leaf);
    }
    return { hat: mesh };
  }

  function buildPumpkin() {
    const mesh = MeshData();
    const orange = C(1.0, 0.45, 0.04), deep = C(0.78, 0.28, 0.02), stem = C(0.26, 0.40, 0.10);
    const prof = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, a = -Math.PI / 2 + t * Math.PI;
      prof.push([Math.max(0.001, Math.cos(a) * 0.55), 0.3 + Math.sin(a) * 0.32]);
    }
    lathe(mesh, prof, 24, (s) => (s % 3 === 0 ? deep : orange), (a) => 1 - 0.08 * Math.pow(Math.abs(Math.cos(a * 4)), 0.5));
    SL.Geo.cone(mesh, 0, 0.58, 0, 0.07, 0.24, 6, stem, stem);
    // A jack-o'-lantern face on the front, in near black.
    const face = C(0.12, 0.05, 0.0);
    SL.Geo.fin(mesh, V(-0.24, 0.42, 0.5), V(-0.1, 0.42, 0.53), V(-0.17, 0.52, 0.51), face);
    SL.Geo.fin(mesh, V(0.1, 0.42, 0.53), V(0.24, 0.42, 0.5), V(0.17, 0.52, 0.51), face);
    SL.Geo.quadPoly(mesh, V(-0.26, 0.24, 0.5), V(0.26, 0.24, 0.5), V(0.18, 0.14, 0.52), V(-0.18, 0.14, 0.52), face);
    return { hat: mesh };
  }

  function buildParty() {
    const mesh = MeshData();
    const stripes = [C(0.5, 0.16, 0.86), C(1.0, 0.82, 0.12), C(0.1, 0.7, 0.95)];
    const prof = [];
    for (let i = 0; i <= 8; i++) prof.push([0.42 * (1 - i / 8) + 0.001, (i / 8) * 1.05]);
    lathe(mesh, prof, 16, (s, r) => stripes[Math.floor((s + r * 1.5) / 2.5) % 3]);
    // The firework: sparks shooting out from the tip, drawn unlit so they glow.
    const sparks = MeshData();
    const cols = [C(1, 0.3, 0.2), C(1, 0.9, 0.3), C(0.4, 1, 0.5), C(0.4, 0.7, 1), C(1, 0.4, 1)];
    const top = V(0, 1.05, 0);
    let n = 0;
    for (let i = 0; i < 14; i++) {
      const phi = Math.acos(1 - 1.6 * ((i + 0.5) / 14));
      const th = i * 2.39996;
      const dir = V(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th));
      const len = 0.28 + (i % 3) * 0.08;
      const end = top.clone().addScaledVector(dir, len);
      const side = V(-dir.z, 0, dir.x).normalize().multiplyScalar(0.03);
      if (side.lengthSq() < 1e-6) side.set(0.03, 0, 0);
      const col = cols[n++ % cols.length];
      SL.Geo.fin(sparks, top.clone().add(side), top.clone().sub(side), end, col);
      SL.Geo.fin(sparks, top.clone().sub(side), top.clone().add(side), end, col);
      SL.Geo.sphere(sparks, end.x, end.y, end.z, 0.045, 4, col);
    }
    return { hat: mesh, glow: sparks };
  }

  function buildHeart() {
    const mesh = MeshData();
    const band = C(0.95, 0.4, 0.6);
    const glow = MeshData();
    const red = C(1.0, 0.1, 0.25);
    lathe(mesh, [[0.3, 0], [0.32, 0.04], [0.3, 0.08], [0.28, 0.04], [0.3, 0]], 12, () => band);
    for (const sx of [-1, 1]) {
      // A spring on a stalk, topped with a heart.
      SL.Geo.cone(mesh, sx * 0.18, 0.02, 0, 0.025, 0.6, 5, band, band);
      const hx = sx * 0.22, hy = 0.72;
      SL.Geo.sphere(glow, hx - 0.07, hy, 0, 0.1, 8, red);
      SL.Geo.sphere(glow, hx + 0.07, hy, 0, 0.1, 8, red);
      SL.Geo.cone(glow, hx, hy - 0.02, 0, 0.16, -0.22, 8, red, red);
    }
    return { hat: mesh, glow };
  }

  function buildBunny() {
    const mesh = MeshData();
    const white = C(0.96, 0.96, 0.98), pink = C(1.0, 0.7, 0.8);
    lathe(mesh, [[0.36, 0], [0.38, 0.04], [0.36, 0.08], [0.34, 0.04], [0.36, 0]], 12, () => white);
    for (const sx of [-1, 1]) {
      const ear = MeshData();
      const prof = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        prof.push([Math.max(0.001, Math.sin(t * Math.PI) * 0.14), t * 0.85]);
      }
      // Pink on the outward face, which is the side you see a fish from.
      lathe(ear, prof, 12, (s) => ((sx > 0 ? s >= 1 && s <= 5 : s >= 7 && s <= 11) ? pink : white));
      const m = new THREE.Matrix4().makeRotationZ(-sx * 0.25)
        .premultiply(new THREE.Matrix4().makeTranslation(sx * 0.2, 0.02, 0));
      const flat = new THREE.Matrix4().makeScale(0.5, 1, 1);
      mesh.append(ear, m.multiply(flat));
    }
    return { hat: mesh };
  }

  const BUILDERS = {
    newyear: buildParty, santa: buildSanta, leprechaun: buildLeprechaun,
    pumpkin: buildPumpkin, valentine: buildHeart, bunny: buildBunny
  };
  const built = {};
  let glowMat = null;

  function parts(id) {
    if (!built[id]) {
      const b = BUILDERS[id]();
      b.hat.computeNormals();
      const out = { hat: b.hat.toGeometry(), glow: b.glow ? b.glow.toGeometry() : null };
      out.hat.userData.shared = true;
      if (out.glow) out.glow.userData.shared = true;
      built[id] = out;
    }
    return built[id];
  }

  /** Where a species' hat sits on the front link of its body, and how big it is. */
  function spotFor(creature) {
    const key = '_hatSpot';
    const species = creature.species;
    if (species[key] !== undefined && !species.variant) return species[key];
    const g = creature.bodyMesh && creature.bodyMesh.geometry;
    const pos = g && g.attributes && g.attributes.position;
    if (!pos || pos.count < 8) return (species[key] = null);
    let minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i);
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    const L = maxZ - minZ;
    if (!(L > 0)) return (species[key] = null);
    const zc = maxZ - 0.2 * L, band = 0.07 * L;
    let top = -Infinity, bottom = Infinity, halfWidth = 0;
    for (let i = 0; i < pos.count; i++) {
      if (Math.abs(pos.getZ(i) - zc) > band) continue;
      const y = pos.getY(i);
      if (y > top) top = y;
      if (y < bottom) bottom = y;
      halfWidth = Math.max(halfWidth, Math.abs(pos.getX(i)));
    }
    if (!isFinite(top)) return (species[key] = null);
    const head = Math.max(top - bottom, halfWidth * 2);
    return (species[key] = { y: top - head * 0.06, z: zc, size: SL.clamp(Math.min(head * 0.62, (creature.bodyLength || L) * 0.42), 0.04, 5) });
  }

  SL.Hats = {
    events: EVENTS,
    eventFor,
    /** The hat everyone wears today, or null. */
    today() {
      if (forced !== undefined) return BUILDERS[forced] ? forced : null;
      const c = this.choice();
      if (c === 'none') return null;
      if (BUILDERS[c]) return c;
      return eventFor(new Date());
    },

    /** The player's pick from the pause menu: 'auto' (holidays), a hat, or 'none'. */
    choice() {
      try { return localStorage.getItem('rustjaw.hat') || 'auto'; } catch (e) { return 'auto'; }
    },
    choiceName() {
      const c = this.choice();
      const names = { auto: 'Holidays', none: 'Off', newyear: 'Party', santa: 'Santa', valentine: 'Hearts',
        leprechaun: 'Leprechaun', bunny: 'Bunny ears', pumpkin: 'Pumpkin' };
      return names[c] || 'Holidays';
    },
    nextChoice() {
      const order = ['auto', 'newyear', 'santa', 'valentine', 'leprechaun', 'bunny', 'pumpkin', 'none'];
      const next = order[(order.indexOf(this.choice()) + 1) % order.length];
      try { localStorage.setItem('rustjaw.hat', next); } catch (e) { /* not remembered */ }
    },

    /** Takes every hat off and puts today's on again, after the choice changes. */
    redress(game) {
      for (const c of Array.from(this.worn)) {
        if (c.hatMesh && c.hatMesh.parent) c.hatMesh.parent.remove(c.hatMesh);
        c.hatMesh = null;
        this.worn.delete(c);
        // Far-off fish are parked out of the scene, not gone: they get one too.
        if (!c.dead) this.dress(c, game);
      }
    },
    worn: new Set(),

    /** Puts today's hat on a creature, if there is a holiday on. */
    dress(creature, game) {
      // Remembered even bare, so a hat can be put on later from the menu.
      this.worn.add(creature);
      const id = this.today();
      if (!id || !creature.bodyMesh || creature.species.noHat) return;
      const spot = spotFor(creature);
      if (!spot) return;
      const p = parts(id);
      const group = new THREE.Group();
      const hat = new THREE.Mesh(p.hat, game.materials.surface);
      group.add(hat);
      if (p.glow) {
        if (!glowMat) {
          // The sparks twinkle: every hat in the sea at once, one material.
          glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true });
        }
        const glow = new THREE.Mesh(p.glow, glowMat);
        glow.onBeforeRender = () => {
          const t = performance.now() * 0.001;
          const k = 0.75 + 0.45 * Math.abs(Math.sin(t * 3.1));
          glowMat.color.setRGB(k, k, k);
        };
        group.add(glow);
      }
      group.position.set(0, spot.y, spot.z);
      group.rotation.x = -0.28;
      group.scale.setScalar(spot.size);
      creature.bodyMesh.add(group);
      creature.hatMesh = group;
      this.count = (this.count || 0) + 1;
    }
  };
})(window.SL);
