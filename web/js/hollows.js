/**
 * The Hollows: the rustjaws' caves, which you can swim into.
 *
 * A network of chambers under mounds of sand in the kelp, joined by tunnels,
 * with one way in: a tunnel mouth tucked between rocks, easy to swim past.
 * Inside, in the dark: rustjaws, their scrap stock, Spiderfish waiting on the
 * cave floors - and the Elite Rustjaw, who looks after the rest. Wound one of
 * them and the others call it; it comes for whoever did it, and it does not
 * stop until they are out of the caves.
 *
 * The walls are solid both ways, the same as the wreck's: which side you are
 * on is where you were a moment ago, and the tunnel mouth is the one gap.
 */
(function (SL) {
  'use strict';

  const WALL = 0.4;
  const TUBE_R = 2.8;
  const TUBE_Y = 1.6;
  const _p = new THREE.Vector3();
  const _q = new THREE.Vector3();
  const _r = new THREE.Vector3();

  const N = { placed: false, y0: 0, chambers: [], tubes: [], mouth: null, cx: 0, cz: 0, reach: 0 };

  function hash(i, k) { return SL.hash(i, k, N.seed || 1); }

  function angleGap(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return Math.abs(d);
  }

  /** How far along the last tube asked about a point was, unclamped. */
  let rawS = 0;

  /** Closest point on a tube's axis to p, and the distance to it. */
  function tubeClosest(t, p, out) {
    const ax = t.b.x - t.a.x, az = t.b.z - t.a.z;
    const len2 = ax * ax + az * az;
    let s = len2 > 0 ? ((p.x - t.a.x) * ax + (p.z - t.a.z) * az) / len2 : 0;
    rawS = s;
    s = SL.clamp(s, 0, 1);
    out.set(t.a.x + ax * s, N.y0 + TUBE_Y, t.a.z + az * s);
    return s;
  }

  /** How far inside a chamber a point is: below 1 is inside (its own squashed measure). */
  function chamberQ(c, p) {
    const dx = p.x - c.x, dz = p.z - c.z, dy = Math.max(p.y - N.y0, 0);
    return Math.hypot(dx, dy * (c.R / c.H), dz);
  }

  const Hollows = {
    layout: N,
    alarm: false,
    dwellers: [],

    get placed() { return N.placed; },

    /** Finds a home for the caves in the kelp, before the terrain is built. */
    place(seed) {
      N.placed = false;
      N.chambers = [];
      N.tubes = [];
      N.seed = (seed >>> 0) || 1;
      this.alarm = false;
      // Wherever the stalkers live - Staqrust, Vireth and Frostmere - they have their caves.
      if (!SL.Planet || !SL.Species.byId.stalker || SL.Planet.absent(SL.Species.byId.stalker)) return false;
      const B = SL.Biomes;
      let found = null;
      for (let r = 160; r <= 520 && !found; r += 20) {
        const steps = Math.round(r / 8);
        for (let i = 0; i < steps; i++) {
          const a = (i / steps) * Math.PI * 2 + r * 0.021;
          const x = Math.cos(a) * r, z = Math.sin(a) * r;
          if (B.biomeAt(x, z).id !== 'kelp') continue;
          const y = B.floorHeightAt(x, z);
          if (-y < 12 || -y > 28) continue;
          if (SL.LobsterCave && SL.LobsterCave.placed
            && Math.hypot(x - SL.LobsterCave.layout.x, z - SL.LobsterCave.layout.z) < 90) continue;
          let ok = true;
          for (let k = 0; k < 8 && ok; k++) {
            const sx = x + Math.cos(k * 0.785) * 34, sz = z + Math.sin(k * 0.785) * 34;
            if (B.floorHeightAt(sx, sz) > SL.WATER_LEVEL - 9) ok = false;
          }
          if (ok) { found = { x, z, y }; break; }
        }
      }
      if (!found) return false;

      N.cx = found.x; N.cz = found.z;
      let sum = 0;
      for (let k = 0; k < 12; k++) sum += B.floorHeightAt(found.x + Math.cos(k * 0.52) * 14, found.z + Math.sin(k * 0.52) * 14);
      N.y0 = sum / 12;

      // The great chamber in the middle, four smaller ones round it.
      N.chambers.push({ x: found.x, z: found.z, R: 10, H: 7.2, main: true });
      const turn = hash(1, 3) * Math.PI * 2;
      for (let i = 0; i < 4; i++) {
        const a = turn + i * Math.PI / 2 + (hash(i, 7) - 0.5) * 0.6;
        const d = 26 + hash(i, 9) * 6;
        N.chambers.push({ x: found.x + Math.cos(a) * d, z: found.z + Math.sin(a) * d,
          R: 6 + hash(i, 11) * 1.6, H: 6.2 + hash(i, 13) * 0.8 });
        N.tubes.push({ a: N.chambers[0], b: N.chambers[i + 1] });
      }
      // The way in: a tunnel out of one of the small chambers, angled away,
      // its mouth half hidden between rocks.
      const side = N.chambers[1];
      const out = Math.atan2(side.z - found.z, side.x - found.x) + 0.7;
      const length = side.R + 12;
      N.mouth = { x: side.x + Math.cos(out) * length, z: side.z + Math.sin(out) * length, angle: out };
      N.tubes.push({ a: side, b: { x: N.mouth.x, z: N.mouth.z }, entrance: true });

      N.reach = 0;
      for (const c of N.chambers) N.reach = Math.max(N.reach, Math.hypot(c.x - N.cx, c.z - N.cz) + c.R);
      N.reach = Math.max(N.reach, Math.hypot(N.mouth.x - N.cx, N.mouth.z - N.cz) + TUBE_R) + 12;
      N.placed = true;
      return true;
    },

    /** The sea floor, levelled under and round every chamber and tunnel. */
    floor(x, z, y) {
      if (!N.placed) return y;
      if (Math.abs(x - N.cx) > N.reach || Math.abs(z - N.cz) > N.reach) return y;
      let m = Infinity;
      for (const c of N.chambers) m = Math.min(m, Math.hypot(x - c.x, z - c.z) - c.R);
      _p.set(x, 0, z);
      for (const t of N.tubes) { tubeClosest(t, _p, _q); m = Math.min(m, Math.hypot(x - _q.x, z - _q.z) - TUBE_R); }
      if (m <= 0) return N.y0;
      return SL.lerp(N.y0, y, SL.smoothstep(m / 9));
    },

    /** Whether a spot on the floor is under the mounds (or within `margin` of them). */
    covers(x, z, margin) {
      if (!N.placed) return false;
      const m = margin || 0;
      for (const c of N.chambers) if (Math.hypot(x - c.x, z - c.z) < c.R + m) return true;
      _p.set(x, 0, z);
      for (const t of N.tubes) { tubeClosest(t, _p, _q); if (Math.hypot(x - _q.x, z - _q.z) < TUBE_R + m) return true; }
      return false;
    },

    /** Whether a point is in the caves' open water (shrunk by `shrink`). */
    inside(p, shrink) {
      if (!N.placed) return false;
      if (Math.abs(p.x - N.cx) > N.reach || Math.abs(p.z - N.cz) > N.reach) return false;
      const s = shrink || 0;
      for (const c of N.chambers) if (p.y > N.y0 - 2 && chamberQ(c, p) < c.R - WALL - s) return true;
      for (const t of N.tubes) {
        tubeClosest(t, p, _q);
        // Past the open end of the way in is out in the sea, not in a tunnel.
        if (t.entrance && rawS > 1) continue;
        if (p.distanceTo(_q) < TUBE_R - WALL - s) return true;
      }
      return false;
    },

    /** Whether a point is in the rock of a wall (for the scanner's line of sight). */
    inWall(p) {
      if (!N.placed) return false;
      if (Math.abs(p.x - N.cx) > N.reach || Math.abs(p.z - N.cz) > N.reach) return false;
      if (this.inside(p, 0)) return false;
      for (const c of N.chambers) {
        const q = chamberQ(c, p);
        if (p.y > N.y0 - 1 && q > c.R - WALL - 0.1 && q < c.R + WALL + 0.1) return true;
      }
      for (const t of N.tubes) {
        tubeClosest(t, p, _q);
        if (t.entrance && rawS > 1) continue;
        const d = p.distanceTo(_q);
        if (d > TUBE_R - WALL - 0.1 && d < TUBE_R + WALL + 0.1) return true;
      }
      return false;
    },

    /** Inside the outer half of the entrance tunnel: the way in or out. */
    atMouth(p) {
      const t = N.tubes[N.tubes.length - 1];
      tubeClosest(t, p, _q);
      const len = Math.hypot(t.b.x - t.a.x, t.b.z - t.a.z);
      if (rawS < 0.55 || rawS > 1 + 3 / len) return false;
      // Measured from the line of the tunnel, carried on out past its end, so
      // the hole is the hole from in front of it as well as inside it.
      const ax = t.b.x - t.a.x, az = t.b.z - t.a.z;
      const lx = t.a.x + ax * rawS, lz = t.a.z + az * rawS;
      return Math.hypot(p.x - lx, p.y - (N.y0 + TUBE_Y), p.z - lz) < TUBE_R - WALL * 0.5;
    },

    /** The nearest point inside the caves, `shrink` clear of the walls. */
    pullIn(p, shrink, out) {
      let best = null, bestD = Infinity;
      for (const c of N.chambers) {
        const dx = p.x - c.x, dz = p.z - c.z, dy = Math.max(p.y - N.y0, 0);
        const q = Math.hypot(dx, dy * (c.R / c.H), dz);
        const room = c.R - WALL - shrink;
        const k = q > room ? room / q : 1;
        _r.set(c.x + dx * k, N.y0 + dy * k + Math.min(0, p.y - N.y0), c.z + dz * k);
        const d = _r.distanceToSquared(p);
        if (d < bestD) { bestD = d; best = (best || new THREE.Vector3()).copy(_r); }
      }
      for (const t of N.tubes) {
        tubeClosest(t, p, _q);
        _r.subVectors(p, _q);
        const d0 = _r.length();
        const room = TUBE_R - WALL - shrink;
        if (d0 > room) _r.multiplyScalar(room / d0);
        _r.add(_q);
        const d = _r.distanceToSquared(p);
        if (d < bestD) { bestD = d; best = (best || new THREE.Vector3()).copy(_r); }
      }
      if (!best) return null;
      return out.subVectors(best, p);
    },

    /** Pushed out of whatever wall it has got into, from the outside. */
    pushOut(p, margin, out, open) {
      out.set(0, 0, 0);
      let hit = false;
      for (const c of N.chambers) {
        const dx = p.x - c.x, dz = p.z - c.z, dy = Math.max(p.y - N.y0, 0);
        const q = Math.hypot(dx, dy * (c.R / c.H), dz);
        const clear = c.R + WALL + margin;
        if (q < clear && p.y > N.y0 - 2) {
          const k = clear / Math.max(q, 1e-3);
          out.x += dx * k - dx; out.z += dz * k - dz;
          if (p.y > N.y0) out.y += dy * k - dy;
          hit = true;
        }
      }
      for (const t of N.tubes) {
        tubeClosest(t, p, _q);
        // The way in has no end cap: it is a hole, for whoever can use it.
        if (open && t.entrance && rawS > 0.97) continue;
        _r.subVectors(p, _q);
        const d = _r.length();
        const clear = TUBE_R + WALL + margin;
        if (d < clear) {
          if (d < 1e-3) _r.set(0, 1, 0); else _r.divideScalar(d);
          out.addScaledVector(_r, clear - d);
          hit = true;
        }
      }
      return hit ? out : null;
    },

    /** For the diver, and anything that walks: walls both ways, the mouth the only gap. */
    collide(position, previous, radius, out) {
      if (!N.placed) return null;
      if (Math.abs(position.x - N.cx) > N.reach || Math.abs(position.z - N.cz) > N.reach) return null;
      if (this.inside(previous, 0)) {
        if (this.inside(position, radius)) return null;
        if (this.atMouth(position)) return null;           // on the way out
        return this.pullIn(position, radius, out);
      }
      if (this.atMouth(position)) return null;             // on the way in
      return this.pushOut(position, radius, out, true);
    },

    /** For the things that live in the caves: never out. */
    keepIn(position, margin, out) {
      if (!N.placed || this.inside(position, margin)) return null;
      return this.pullIn(position, margin, out);
    },

    /** For everything that swims outside: the whole mound is solid. */
    keepOut(position, margin, out) {
      if (!N.placed) return null;
      if (Math.abs(position.x - N.cx) > N.reach || Math.abs(position.z - N.cz) > N.reach) return null;
      return this.pushOut(position, margin, out);
    },

    /** A spot on the floor of a chamber. */
    spot(chamber, out) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * (chamber.R - 2.5);
      return out.set(chamber.x + Math.cos(a) * r, N.y0, chamber.z + Math.sin(a) * r);
    },

    /** Somewhere in the caves to swim to. */
    roamPoint(out) {
      const c = N.chambers[Math.floor(Math.random() * N.chambers.length)];
      this.spot(c, out);
      out.y = N.y0 + 1 + Math.random() * (c.H * 0.5);
      return out;
    },

    // --- Building it ------------------------------------------------------------

    build(game) {
      this.dwellers = [];
      this.elite = null;
      if (!N.placed) return;
      const mesh = new SL.MeshData();
      const sand = new THREE.Color(0.58, 0.50, 0.36), dark = new THREE.Color(0.36, 0.30, 0.22);
      const pale = new THREE.Color(0.72, 0.64, 0.48);
      const tint = (n) => sand.clone().lerp(n > 0 ? pale : dark, Math.min(1, Math.abs(n) * 1.6));

      // Chambers: domes, with gaps where tunnels meet them.
      for (const c of N.chambers) {
        const around = 40, rings = 12;
        const gaps = N.tubes.filter((t) => t.a === c || t.b === c).map((t) => {
          const o = t.a === c ? t.b : t.a;
          return Math.atan2(o.z - c.z, o.x - c.x);
        });
        const base = mesh.count;
        for (let i = 0; i <= rings + 1; i++) {
          const th = Math.min(i / rings, 1) * Math.PI / 2;
          for (let k = 0; k <= around; k++) {
            const ph = (k / around) * Math.PI * 2;
            const n = SL.fbm(c.x * 0.1 + Math.cos(ph) * 2, c.z * 0.1 + Math.sin(ph) * 2 + th, 3, 1, 2, 0.5, 917);
            const r = (c.R + n * 0.6) * Math.sin(th);
            const y = i > rings ? -1.4 : c.H * Math.cos(th) + n * 0.3;
            mesh.vertex(c.x - N.cx + Math.cos(ph) * r, y, c.z - N.cz + Math.sin(ph) * r, 0, 1, 0, tint(n));
          }
        }
        for (let i = 0; i <= rings; i++) {
          const th = Math.min((i + 0.5) / rings, 1) * Math.PI / 2;
          const y = c.H * Math.cos(th);
          const hr = Math.max(0.5, c.R * Math.sin(th));
          for (let k = 0; k < around; k++) {
            const ph = ((k + 0.5) / around) * Math.PI * 2;
            // Only where a tunnel's bore actually passes through the wall.
            if (gaps.some((g) => {
              const off = angleGap(g, ph);
              return off < Math.PI / 2 && Math.hypot(hr * Math.sin(off), y - TUBE_Y) < TUBE_R - 0.1;
            })) continue;
            const p = base + i * (around + 1) + k, q = p + around + 1;
            mesh.quad(p, p + 1, q + 1, q);
          }
        }
      }

      // Tunnels: tubes from wall to wall, and out to the mouth.
      for (const t of N.tubes) {
        const ax = t.b.x - t.a.x, az = t.b.z - t.a.z;
        const len = Math.hypot(ax, az);
        const dx = ax / len, dz = az / len;
        // Each tunnel starts where its roof meets the dome, so there is no
        // slit of open water above the mouth.
        const top = TUBE_Y + TUBE_R + 0.3;
        const start = (c) => c.R ? Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(top, c.H) / c.H, 2))) * c.R - 0.3 : 0;
        const inA = start(t.a), inB = start(t.b);
        const s0 = inA, s1 = len - inB;
        const steps = Math.max(2, Math.round((s1 - s0) / 1.5));
        const radial = 16;
        const base = mesh.count;
        for (let i = 0; i <= steps; i++) {
          const s = s0 + (s1 - s0) * (i / steps);
          const cx = t.a.x + dx * s - N.cx, cz = t.a.z + dz * s - N.cz;
          for (let k = 0; k <= radial; k++) {
            const a = (k / radial) * Math.PI * 2;
            const n = SL.fbm(cx * 0.3 + Math.cos(a), cz * 0.3 + Math.sin(a), 2, 1, 2, 0.5, 433);
            const r = TUBE_R + n * 0.35;
            // Round the tunnel's axis: sideways (perpendicular in x-z) and up.
            const ox = -dz * Math.cos(a) * r, oz = dx * Math.cos(a) * r, oy = Math.sin(a) * r;
            mesh.vertex(cx + ox, TUBE_Y + oy, cz + oz, 0, 1, 0, tint(n));
          }
        }
        for (let i = 0; i < steps; i++) {
          for (let k = 0; k < radial; k++) {
            const p = base + i * (radial + 1) + k, q = p + radial + 1;
            mesh.quad(p, q, q + 1, p + 1);
          }
        }
      }

      // Rocks either side of the mouth: what hides it.
      const rock = new THREE.Color(0.30, 0.30, 0.28);
      const m = N.mouth;
      for (const side of [-1, 1]) {
        const px = m.x - N.cx - Math.sin(m.angle) * side * (TUBE_R + 2.1);
        const pz = m.z - N.cz + Math.cos(m.angle) * side * (TUBE_R + 2.1);
        SL.Geo.sphere(mesh, px, 1.2, pz, 1.9, 9, rock);
        SL.Geo.sphere(mesh, px + Math.cos(m.angle) * 1.5, 3.2, pz + Math.sin(m.angle) * 1.5, 1.3, 8, rock);
      }
      SL.Geo.sphere(mesh, m.x - N.cx - Math.cos(m.angle) * 1.0, TUBE_Y + TUBE_R + 1.2, m.z - N.cz - Math.sin(m.angle) * 1.0, 1.8, 9, rock);

      // The scrap stock, heaped in the great chamber.
      const metal = [new THREE.Color(0.42, 0.29, 0.20), new THREE.Color(0.30, 0.31, 0.31), new THREE.Color(0.54, 0.35, 0.16)];
      for (let i = 0; i < 26; i++) {
        const piece = new SL.MeshData();
        SL.Geo.box(piece, 0, 0, 0, 0.5 + (i % 3) * 0.2, 0.07, 0.35 + (i % 2) * 0.2, metal[i % 3]);
        const a = i * 2.39, r = 0.4 + (i % 6) * 0.35;
        piece.computeNormals();
        mesh.append(piece, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((i % 3 - 1) * 0.4, a, (i % 2 - 0.5) * 0.5))
          .setPosition(Math.cos(a) * r + 3, 0.1 + Math.floor(i / 6) * 0.16, Math.sin(a) * r));
      }

      mesh.computeNormals();
      const group = new THREE.Group();
      const outside = mesh.toGeometry();
      group.add(new THREE.Mesh(outside, game.materials.surface));
      // And the same walls seen from inside: the faces turned round and the
      // normals with them, so the caves are lit and solid from in there too.
      const inside = outside.clone();
      const idx = inside.index.array;
      for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
      const nrm = inside.attributes.normal.array;
      for (let i = 0; i < nrm.length; i++) nrm[i] = -nrm[i];
      group.add(new THREE.Mesh(inside, game.materials.surface));
      // A dim glow in the great chamber, from nothing in particular.
      const glow = new THREE.PointLight(0xffc890, 0.5, 18, 1.6);
      glow.position.set(0, 3, 0);
      group.add(glow);
      group.position.set(N.cx, N.y0, N.cz);
      game.addToWorld(group);

      // The way up: a hole in the floor of one of the side chambers, into the
      // tunnels that come out at the holes in the sand.
      const c = N.chambers[3];
      const away = Math.atan2(c.z - N.cz, c.x - N.cx);
      N.upHole = { x: c.x + Math.cos(away) * c.R * 0.45, z: c.z + Math.sin(away) * c.R * 0.45 };
      const up = new THREE.Group();
      const pit = new THREE.Mesh(new THREE.CircleGeometry(1.3, 18), new THREE.MeshBasicMaterial({ color: 0x050505 }));
      pit.rotation.x = -Math.PI / 2;
      pit.position.y = 0.07;
      up.add(pit);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.3, 6, 18), new THREE.MeshLambertMaterial({ color: 0x8c7a58 }));
      lip.rotation.x = -Math.PI / 2;
      lip.position.y = 0.1;
      up.add(lip);
      up.position.set(N.upHole.x, N.y0, N.upHole.z);
      game.addToWorld(up);
    },

    /**
     * The holes are a way in and out. Swim down into any hole in the sand -
     * the stalkers' own, or one the Wormstalker dug - and the tunnel under it
     * brings you out in their caves. The hole in the cave floor takes you up
     * again, out of the nearest hole to the caves.
     */
    holePassage(p) {
      if (this.game.time < (this.passageWait || 0)) return;
      const game = this.game, me = p.position;
      if (this.inside(me, -1) && N.upHole) {
        if (Math.hypot(me.x - N.upHole.x, me.z - N.upHole.z) < 1.3 && me.y < N.y0 + 1.3) {
          let best = null, bd = Infinity;
          for (const h of (SL.Burrows ? SL.Burrows.holes : [])) {
            const d = Math.hypot(h.x - N.cx, h.z - N.cz);
            if (d < bd) { bd = d; best = h; }
          }
          if (!best) return;
          this.travel(p, best.x, best.y + 2.4, best.z, 'Up through the tunnels, and out of a hole in the sand');
        }
        return;
      }
      if (!SL.Burrows) return;
      for (const h of SL.Burrows.holes) {
        const r = h.dug ? 2.0 : 1.3;
        if (Math.abs(me.x - h.x) > r || Math.abs(me.z - h.z) > r) continue;
        if (Math.hypot(me.x - h.x, me.z - h.z) < r && me.y < h.y + 1.3) {
          const c = N.chambers[3];
          const tx = SL.lerp(N.upHole.x, c.x, 0.5), tz = SL.lerp(N.upHole.z, c.z, 0.5);
          this.travel(p, tx, N.y0 + 2, tz, 'Down the hole, through the tunnels - into the stalkers\' caves');
          return;
        }
      }
    },

    /** Through the tunnels: a moment of dark, and out the other end. */
    travel(p, x, y, z, note) {
      const game = this.game;
      p.position.set(x, y, z);
      p.velocity.set(0, 0, 0);
      this.passageWait = game.time + 2.5;
      game.hud.toast(note);
      const fade = document.getElementById('tunnelFade') || (() => {
        const el = document.createElement('div');
        el.id = 'tunnelFade';
        el.style.cssText = 'position:fixed;inset:0;background:#000;pointer-events:none;opacity:0;transition:opacity .6s;z-index:40';
        document.body.appendChild(el);
        return el;
      })();
      fade.style.transition = 'none';
      fade.style.opacity = '1';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        fade.style.transition = 'opacity .9s';
        fade.style.opacity = '0';
      }));
    },

    /** The rocks by the mouth are solid; added once the rock grid is reset. */
    addSolids() {
      if (!N.placed || !SL.Solids) return;
      const m = N.mouth;
      for (const side of [-1, 1]) {
        SL.Solids.add(m.x - Math.sin(m.angle) * side * (TUBE_R + 2.1), N.y0 + 1.2,
          m.z + Math.cos(m.angle) * side * (TUBE_R + 2.1), 1.7);
      }
    },

    /** Who lives here: rustjaws, the Elite, and Spiderfish on the floors. */
    populate(game) {
      if (!N.placed) return;
      const S = SL.Species.byId;
      const add = (species, chamber) => {
        const at = this.spot(chamber, new THREE.Vector3());
        const s = new SL.Stalker(game, species, at.x, N.y0 + 2, at.z);
        s.territory.set(N.cx, N.y0 + 2, N.cz);
        s.caveDweller = true;
        s.newPatrolTarget = function () { Hollows.roamPoint(this.patrolTarget); };
        s.newPatrolTarget();
        game.stalkers.push(s);
        this.dwellers.push(s);
        return s;
      };
      for (let i = 0; i < 6; i++) add(S.stalker, N.chambers[1 + (i % 4)]);
      if (S.eliterustjaw) {
        this.elite = add(S.eliterustjaw, N.chambers[0]);
        this.elite.elite = true;
      }
      // Their nests: the reason rustjaws never die out, however many are killed.
      this.nests = [];
      if (SL.StalkerNest && S.stalker && !(SL.Planet && SL.Planet.absent(S.stalker))) {
        game.stalkerTarget = game.stalkers.filter((st) => st.species === S.stalker).length;
        for (const i of [0, 1, 2]) {
          const c = N.chambers[i];
          if (!c) continue;
          const at = this.spot(c, new THREE.Vector3());
          const nest = new SL.StalkerNest(game, S.stalker, at.x, N.y0, at.z, c);
          game.nests.push(nest);
          this.nests.push(nest);
        }
      }
      if (S.spiderfish && SL.SpiderFish) {
        for (let i = 0; i < 7; i++) {
          const c = N.chambers[i % N.chambers.length];
          const at = this.spot(c, new THREE.Vector3());
          const f = new SL.SpiderFish(game, S.spiderfish, at.x, at.z, c);
          game.crabers.push(f);
        }
      }
    },

    /** One of the cave's rustjaws was hurt by the diver: the others call the Elite. */
    wounded(stalker, source) {
      const game = this.game;
      if (!this.elite || this.elite.dead || !game || source !== game.player) return;
      const near = stalker.caveDweller || stalker.position.distanceTo(_p.set(N.cx, N.y0, N.cz)) < N.reach + 30;
      if (!near) return;
      if (!this.alarm) game.hud.toast('The stalkers are calling their Elite!');
      this.alarm = true;
    },

    update(dt) {
      const game = this.game;
      if (!game || !N.placed) return;
      const p = game.player;
      if (!p.dead && !(SL.Mech && SL.Mech.piloting)) this.holePassage(p);
      const inCaves = !p.dead && this.inside(p.position, -1);
      if (inCaves && !this.wasIn) game.hud.toast('You are in the stalkers\' hollows');
      this.wasIn = inCaves;
      const e = this.elite;
      if (!e || e.dead) return;
      if (this.alarm) {
        if (inCaves) {
          e.provoke(p);
          e.aggro = Math.max(e.aggro, 6);
        } else {
          // Out of the caves: it lets you go.
          this.alarm = false;
          e.aggro = 0;
          e.threat = null;
          e.enterState('patrol');
          game.hud.toast('The Elite Stalker stops at the mouth of the caves');
        }
      }
    }
  };

  SL.Hollows = Hollows;

  // ---------------------------------------------------------------------------
  // Rustjaw nests
  // ---------------------------------------------------------------------------

  /**
   * A heap of scrap with a clutch of rusty eggs in it, on a cave floor.
   *
   * It is what keeps the rustjaws from ever dying out. While there are plenty
   * of them it sits quiet; the fewer are left, the faster it hatches, and a
   * new one goes back out to the kelp to make up the numbers.
   *
   * It is built out of the same scrap they chew, and it is very hard to break:
   * a lot of knife work, it slowly mends itself, and every blow wakes the
   * cave - the rustjaws nearby come for you and the Elite is called.
   */
  const NEST_HEALTH = 700;      // about 25 knife strikes, if nothing stops you
  const NEST_MEND = 4;          // health back per second, once left alone
  const NEST_FAST = 18;         // seconds between hatchings, nearly none left
  const NEST_SLOW = 150;        // seconds, merely thinned out
  const NEST_HEALTHY = 0.9;

  class StalkerNest {
    constructor(game, species, x, y, z, chamber) {
      this.game = game;
      this.species = species;
      this.stalkerNest = true;
      this.chamber = chamber;
      this.dead = false;
      this.health = NEST_HEALTH;
      this.maxHealth = NEST_HEALTH;
      this.hitAt = -99;
      this.hatchTimer = SL.randRange(15, 60);
      this.eggsLeft = 99;

      this.object = new THREE.Group();
      this.object.position.set(x, y, z);
      this.object.rotation.y = Math.random() * Math.PI * 2;

      const mesh = new SL.MeshData();
      const rust = [new THREE.Color(0.42, 0.26, 0.15), new THREE.Color(0.50, 0.33, 0.19),
        new THREE.Color(0.30, 0.30, 0.30), new THREE.Color(0.56, 0.34, 0.14)];
      const R = 1.9;
      // A ring of scrap plates, stood on edge and leaning in.
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        const piece = new SL.MeshData();
        SL.Geo.box(piece, 0, 0, 0, 0.75 + (i % 3) * 0.2, 0.6 + (i % 4) * 0.14, 0.08, rust[i % 4]);
        const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.35 - (i % 3) * 0.1, -a + Math.PI / 2, (i % 2 - 0.5) * 0.3))
          .setPosition(Math.cos(a) * R, 0.3, Math.sin(a) * R);
        mesh.append(piece, m);
      }
      // A floor of flattened scrap.
      for (let i = 0; i < 14; i++) {
        const piece = new SL.MeshData();
        SL.Geo.box(piece, 0, 0, 0, 0.6 + (i % 3) * 0.2, 0.05, 0.4 + (i % 2) * 0.2, rust[(i + 1) % 4]);
        const a = i * 2.39, r = (i % 5) * 0.32;
        const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, a, (i % 2 - 0.5) * 0.2))
          .setPosition(Math.cos(a) * r, 0.04, Math.sin(a) * r);
        mesh.append(piece, m);
      }
      // The clutch: big leathery eggs in the stalker's own colours.
      const shell = species.backColor.clone().lerp(species.bellyColor, 0.4);
      const spot = species.finColor.clone().multiplyScalar(0.7);
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + 0.3, r = i === 0 ? 0 : 0.75;
        SL.Geo.sphere(mesh, Math.cos(a) * r, 0.38, Math.sin(a) * r, 0.34, 8, i % 3 ? shell : spot);
      }
      mesh.computeNormals();
      this.mesh = new THREE.Mesh(mesh.toGeometry(), game.materials.surface);
      this.object.add(this.mesh);
      game.addToWorld(this.object);
    }

    get position() { return this.object.position; }

    get count() {
      let n = 0;
      for (const s of this.game.stalkers) if (!s.dead && s.species === this.species) n++;
      return n;
    }

    /** Knifed. It takes a great deal of it, and the cave answers. */
    bite(damage) {
      if (this.dead) return false;
      const game = this.game;
      this.health -= damage || 28;
      this.hitAt = game.time;
      game.audio.metalBite(game.distanceToPlayer(this.position));

      // Every rustjaw nearby turns on whoever is at its eggs, and the Elite is called.
      for (const s of game.stalkers) {
        if (s.dead || s.underground) continue;
        if (s.position.distanceToSquared(this.position) < 50 * 50 && typeof s.provoke === 'function') s.provoke(game.player);
      }
      if (SL.Hollows.elite && !SL.Hollows.elite.dead) {
        if (!SL.Hollows.alarm) game.hud.toast('The stalkers are calling their Elite!');
        SL.Hollows.alarm = true;
      }

      if (this.health <= 0) {
        this.dead = true;
        if (this.object.parent) this.object.parent.remove(this.object);
        const i = game.nests.indexOf(this);
        if (i >= 0) game.nests.splice(i, 1);
        SL.Pickup.burst(game, 'titanium', this.position, 4);
        game.hud.toast('You broke a ' + this.species.name + ' nest');
        return true;
      }
      if (game.time - (this.toldAt || -99) > 4) {
        this.toldAt = game.time;
        game.hud.toast('The nest is packed with scrap - it will take a lot of cutting');
      }
      this.mesh.scale.setScalar(0.85 + 0.15 * (this.health / this.maxHealth));
      return false;
    }

    /** A young rustjaw, out of the eggs. Into the cave if it is short, out to the kelp if not. */
    hatch() {
      const game = this.game, S = this.species, p = this.position;
      const H = SL.Hollows;
      const caveShort = H.dwellers.filter((d) => !d.dead && d.species === S).length < 6;
      let s;
      if (caveShort) {
        s = new SL.Stalker(game, S, p.x, p.y + 2, p.z);
        s.territory.set(N.cx, N.y0 + 2, N.cz);
        s.caveDweller = true;
        s.newPatrolTarget = function () { Hollows.roamPoint(this.patrolTarget); };
        s.newPatrolTarget();
        H.dwellers.push(s);
      } else {
        // Out through the mouth, and off to make a home in the kelp.
        const m = N.mouth;
        const out = 9;
        const x = m.x + Math.cos(m.angle) * out, z = m.z + Math.sin(m.angle) * out;
        const y = Math.min(SL.Biomes.floorHeightAt(x, z) + 4, SL.WATER_LEVEL - 2);
        s = new SL.Stalker(game, S, x, y, z);
        const home = SL.Biomes.byId[S.biome] && SL.Biomes.randomPointIn(SL.Biomes.byId[S.biome]);
        if (home) s.territory.set(home.x, SL.Biomes.floorHeightAt(home.x, home.z) + 5, home.z);
        else s.territory.set(x, y, z);
        if (SL.Burrows) {
          const w = SL.Burrows.warrenFor(game, s.territory);
          if (w) { s.burrow = w; s.outFor = SL.randRange(60, 120); }
        }
      }
      game.stalkers.push(s);
      if (game.distanceToPlayer(p) < 30) game.hud.toast('A ' + S.name + ' hatches from the nest');
      return s;
    }

    update(dt) {
      if (this.dead) return;
      const game = this.game;
      // Left alone, the scrap gets packed back in.
      if (this.health < this.maxHealth && game.time - this.hitAt > 8) {
        this.health = Math.min(this.maxHealth, this.health + NEST_MEND * dt);
        this.mesh.scale.setScalar(0.85 + 0.15 * (this.health / this.maxHealth));
      }

      this.hatchTimer -= dt;
      if (this.hatchTimer > 0) return;
      const target = Math.max(game.stalkerTarget || 0, 8);
      const share = this.count / target;
      if (share >= NEST_HEALTHY) { this.hatchTimer = 25; return; }
      // The scarcer they are, the sooner the next one; with three nests in
      // the caves, a sea hunted bare fills back up in a few minutes.
      this.hatchTimer = SL.lerp(NEST_FAST, NEST_SLOW, SL.clamp(share / NEST_HEALTHY, 0, 1));
      this.hatch();
    }
  }

  SL.StalkerNest = StalkerNest;

  // ---------------------------------------------------------------------------
  // The Spiderfish
  // ---------------------------------------------------------------------------

  /**
   * A fish on eight long legs that lives on the cave floors. It stays put most
   * of the time - it is just there - and turns to face you; come close and it
   * scuttles at you and bites, five at a time.
   */
  class SpiderFish extends SL.Creature {
    constructor(game, species, x, z, chamber) {
      super(game, species, x, N.y0 + 0.5, z);
      this.chamber = chamber;
      this.heading = Math.random() * Math.PI * 2;
      this.biteCooldown = 0;
      this.scuttle = 0;
      this.target = new THREE.Vector3(x, N.y0, z);
      this.wait = Math.random() * 6;
    }

    get stateLabel() { return this.near ? 'coming for you' : 'waiting'; }
    get legHeight() { return this.bodyLength * (this.species.shape.legStance || 0.3); }
    provoke() {}

    onDeath(killer) {
      if (killer === this.game.player) SL.Pickup.burst(this.game, 'quartz', this.position, 1);
    }

    update(dt) {
      if (this.dead) {
        this.deathTimer += dt;
        this.object.rotation.z += dt * 1.4;
        if (this.deathTimer > 12) this.destroy();
        return;
      }
      this.biteCooldown = Math.max(0, this.biteCooldown - dt);
      const p = this.position;
      const player = this.game.player;
      const d = player.dead ? Infinity : player.position.distanceTo(p);
      this.near = d < 7 && Hollows.inside(player.position, -1);
      let speed = 0;
      if (this.near) {
        this.target.set(player.position.x, N.y0, player.position.z);
        speed = this.species.sprintSpeed;
        if (d < this.bodyLength * 0.6 + 1.4 && this.biteCooldown <= 0) {
          this.biteCooldown = 1.5;
          this.jawOpen = 1;
          player.hurt(this.species.biteDamage, this);
        }
      } else {
        this.wait -= dt;
        if (this.wait <= 0) { Hollows.spot(this.chamber, this.target); this.wait = 4 + Math.random() * 8; }
        speed = p.distanceTo(_q.set(this.target.x, p.y, this.target.z)) > 0.6 ? this.species.cruiseSpeed : 0;
      }
      if (speed > 0) {
        _r.set(this.target.x - p.x, 0, this.target.z - p.z);
        const l = _r.length();
        if (l > 0.05) {
          _r.multiplyScalar(Math.min(l, speed * dt) / l);
          p.add(_r);
          this.heading = SL.dampAngle(this.heading, Math.atan2(_r.x, _r.z), 6, dt);
        }
        this.scuttle += dt * (6 + speed * 4);
      }
      // Kept in the caves and on the floor.
      const fix = Hollows.keepIn(p, 0.6, _q);
      if (fix) { p.x += fix.x; p.z += fix.z; }
      p.y = N.y0 + this.legHeight + Math.sin(this.scuttle) * 0.03;
      this.object.rotation.set(0, this.heading, 0);
      this.jawOpen = SL.damp(this.jawOpen, this.near ? 0.5 : 0.1, 4, dt);
    }
  }

  SL.SpiderFish = SpiderFish;
})(window.SL);
