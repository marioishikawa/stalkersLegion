/**
 * Kelp, grass, coral, boulders and glow pods.
 *
 * A kelp forest needs hundreds of plants, and hundreds of objects would be
 * hundreds of draw calls. Instead the world builder groups nearby plants into a
 * patch and bakes them all into a single geometry - one lit, one emissive for
 * the glow pods.
 */
(function (SL) {
  'use strict';

  const { MeshData, Geo } = SL;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hash = SL.hash;

  /**
   * A soft blade: a strip from root to tip, wide in the middle, curving as it
   * goes, with a paler rib down the middle and a little ruffle to the edges.
   * `dir` is the way it grows, `side` the way its width lies, `bend` the
   * vector it curls towards along its length. Single-sided: the plant
   * material draws both faces.
   */
  function blade(mesh, root, dir, side, bend, len, width, colRoot, colTip, ruffle, segs) {
    const n = segs || 6;
    const rib = colRoot.clone().lerp(colTip, 0.5).multiplyScalar(1.18);
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const c = root.clone().addScaledVector(dir, len * u).addScaledVector(bend, len * u * u);
      const w = width * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.95)) * (1 - 0.15 * u);
      const wave = Math.sin(u * 9 + len) * ruffle * w;
      const col = colRoot.clone().lerp(colTip, u);
      const l = mesh.vertex(c.x - side.x * w, c.y - side.y * w + wave, c.z - side.z * w, 0, 1, 0, col);
      const m = mesh.vertex(c.x, c.y, c.z, 0, 1, 0, rib.clone().lerp(col, 0.4 + 0.6 * u));
      const r = mesh.vertex(c.x + side.x * w, c.y + side.y * w - wave, c.z + side.z * w, 0, 1, 0, col);
      if (prev) { mesh.quad(prev[0], prev[1], m, l); mesh.quad(prev[1], prev[2], r, m); }
      prev = [l, m, r];
    }
  }

  /** A tall kelp stalk with a lazy curve and leaves running up it. */
  function kelp(mesh, seed, scale) {
    const height = SL.lerp(4.2, 9.8, hash(seed, 1, 3)) * scale;
    const radius = SL.lerp(0.05, 0.09, hash(seed, 2, 3)) * scale;
    const rings = 16;

    // The stalk leans and twists so no two plants match.
    const leanAngle = hash(seed, 3, 3) * Math.PI * 2;
    const leanAmount = SL.lerp(0.3, 1.4, hash(seed, 4, 3));
    const twist = SL.lerp(0.6, 2.2, hash(seed, 5, 3));

    const spine = [], widths = [], heights = [], colors = [];
    const base = new THREE.Color(0.10, 0.26, 0.10);
    const tip = new THREE.Color(0.55, 0.62, 0.18);

    for (let i = 0; i < rings; i++) {
      const t = i / (rings - 1);
      // Sway baked into the geometry, growing toward the tip.
      const sway = Math.sin(t * Math.PI * twist) * leanAmount * t;
      spine.push(V(Math.cos(leanAngle) * sway, t * height, Math.sin(leanAngle) * sway));
      const r = radius * SL.lerp(1, 0.35, t);
      widths.push(r); heights.push(r);
      colors.push(base.clone().lerp(tip, t));
    }

    Geo.loft(mesh, spine, widths, heights, colors, 7, 2, base, 0);

    // Leaves: long ruffled blades off alternating sides of the stalk, each on
    // a little gas bulb that holds it up, drooping and curling as they go.
    const leaves = 5 + Math.floor(hash(seed, 6, 3) * 5);
    const bulb = new THREE.Color(0.52, 0.50, 0.16);
    for (let i = 0; i < leaves; i++) {
      const t = SL.lerp(0.25, 0.97, i / Math.max(1, leaves - 1));
      const root = spine[SL.clamp(Math.round(t * (rings - 1)), 0, rings - 1)];
      const angle = leanAngle + i * 2.4;
      const dir = V(Math.cos(angle), 0.35, Math.sin(angle)).normalize();
      const len = SL.lerp(0.6, 1.5, hash(seed, 20 + i, 3)) * scale * 1.25;
      const colRoot = new THREE.Color(0.14, 0.32, 0.10).lerp(new THREE.Color(0.30, 0.44, 0.12), t);
      const colTip = new THREE.Color(0.40, 0.56, 0.16).lerp(new THREE.Color(0.66, 0.68, 0.22), t);
      const side = V(0, 1, 0).cross(dir).normalize();
      // Turned a little about its own length, so the blades are not all flat on.
      side.applyAxisAngle(dir, (hash(seed, 40 + i, 3) - 0.5) * 1.4);
      const pod = root.clone().addScaledVector(dir, 0.05 * scale);
      if (i % 2 === 0) Geo.sphere(mesh, pod.x, pod.y, pod.z, 0.055 * scale, 3, bulb);
      blade(mesh, pod, dir, side, V(0, -0.45, 0), len, 0.16 * scale * SL.lerp(0.8, 1.2, hash(seed, 60 + i, 3)),
        colRoot, colTip, 0.35, 4);
    }
  }

  /** A tuft of thin blades. */
  function seagrass(mesh, seed, scale) {
    const blades = 6 + Math.floor(hash(seed, 1, 7) * 8);
    for (let i = 0; i < blades; i++) {
      const angle = hash(seed, i * 2, 7) * Math.PI * 2;
      const dist = hash(seed, i * 2 + 1, 7) * 0.4 * scale;
      const root = V(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);

      const h = SL.lerp(0.7, 1.9, hash(seed, i + 40, 7)) * scale;
      const w = SL.lerp(0.04, 0.09, hash(seed, i + 80, 7)) * scale;
      const lean = hash(seed, i + 120, 7) * Math.PI * 2;
      const tip = root.clone().add(V(Math.cos(lean) * h * 0.35, h, Math.sin(lean) * h * 0.35));

      const color = new THREE.Color(0.18, 0.40, 0.16).lerp(new THREE.Color(0.48, 0.62, 0.22), hash(seed, i, 11));
      // Up, and bending over as it rises.
      const up = tip.clone().sub(root);
      const lean2 = V(up.x, 0, up.z);
      const dir = V(0, 1, 0);
      const side = V(Math.cos(lean + 1.57), 0, Math.sin(lean + 1.57));
      blade(mesh, root, dir, side, lean2.multiplyScalar(1 / Math.max(h, 0.01)), h, w,
        color.clone().multiplyScalar(0.6), color.clone().lerp(new THREE.Color(0.7, 0.75, 0.35), 0.3), 0.1, 2);
    }
  }

  /** A flat, ribbed coral fan. */
  function coralFan(mesh, seed, scale) {
    const radius = SL.lerp(0.35, 0.85, hash(seed, 1, 13)) * scale;
    const ribs = 7;
    const spread = SL.lerp(1.6, 2.6, hash(seed, 2, 13));
    const facing = hash(seed, 3, 13) * Math.PI * 2;
    const inner = new THREE.Color(0.55, 0.10, 0.12);
    const outer = new THREE.Color(0.95, 0.35, 0.28);

    // A lacy fan: a curved sheet on a short stem, veined with darker
    // branches that fork out from the stem, its edge wavy and paler.
    const cols = ribs * 2, rows = 5;
    const vein = inner.clone().multiplyScalar(0.55);
    const grid = [];
    for (let r = 0; r <= rows; r++) {
      const ru = r / rows;
      const row = [];
      for (let c = 0; c <= cols; c++) {
        const cu = c / cols;
        // Standing up in one flat plane across `facing`, fanning out from the
        // stem like an open hand, the edges curling a little forward.
        const th = (cu - 0.5) * spread * 0.75;
        const rad = radius * SL.lerp(0.05, 1, ru) * (1 + 0.06 * Math.sin(cu * 23 + seed) * ru);
        const curl = Math.pow(Math.abs(cu - 0.5) * 2, 2) * radius * 0.22 * ru;
        const sx = -Math.sin(facing), sz = Math.cos(facing);
        const x = sx * Math.sin(th) * rad + Math.cos(facing) * curl;
        const z = sz * Math.sin(th) * rad + Math.sin(facing) * curl;
        const y = radius * 0.2 + Math.cos(th) * rad;
        const veined = c % 2 === 0 || (r % 2 === 0 && ru > 0.3);
        const col = inner.clone().lerp(outer, ru * 0.9 + 0.1 * hash(seed, r * 31 + c, 13));
        row.push(mesh.vertex(x, y, z, 0, 1, 0, veined ? col.clone().lerp(vein, 0.45 * (1 - ru * 0.5)) : col));
      }
      grid.push(row);
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) mesh.quad(grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]);
    }
    Geo.cone(mesh, 0, 0, 0, radius * 0.07, radius * 0.25, 5, vein, inner);
  }

  /** A cluster of coral tubes of uneven height. */
  function coralTube(mesh, seed, scale) {
    const tubes = 3 + Math.floor(hash(seed, 1, 17) * 4);
    for (let i = 0; i < tubes; i++) {
      const angle = hash(seed, i, 17) * Math.PI * 2;
      const dist = hash(seed, i + 10, 17) * 0.6 * scale;
      const bx = Math.cos(angle) * dist, bz = Math.sin(angle) * dist;

      const height = SL.lerp(0.8, 2.6, hash(seed, i + 20, 17)) * scale;
      const radius = SL.lerp(0.14, 0.30, hash(seed, i + 30, 17)) * scale;
      const color = new THREE.Color(0.85, 0.25, 0.30).lerp(new THREE.Color(0.95, 0.55, 0.20), hash(seed, i + 40, 17));

      const spine = [], widths = [], heights = [], colors = [];
      const rings = 7;
      const sway = (hash(seed, i + 50, 17) - 0.5) * 0.25 * height;
      for (let r = 0; r < rings; r++) {
        const t = r / (rings - 1);
        spine.push(V(bx + sway * t * t, t * height, bz + sway * 0.6 * t * t));
        const taper = radius * SL.lerp(1, 0.72, t) * (1 + 0.06 * Math.sin(t * 11 + i));
        widths.push(taper); heights.push(taper);
        colors.push(color.clone().multiplyScalar(SL.lerp(0.7, 1.12, t)));
      }
      // The open mouth at the top: a flared lip, then the dark inside going down.
      const top = spine[rings - 1];
      spine.push(top.clone().add(V(0, radius * 0.12, 0)));
      widths.push(radius * 0.92); heights.push(radius * 0.92);
      colors.push(color.clone().lerp(new THREE.Color(1, 0.9, 0.8), 0.35));
      spine.push(top.clone().add(V(0, radius * 0.02, 0)));
      widths.push(radius * 0.55); heights.push(radius * 0.55);
      colors.push(color.clone().multiplyScalar(0.3));
      spine.push(top.clone().add(V(0, -radius * 0.6, 0)));
      widths.push(radius * 0.4); heights.push(radius * 0.4);
      colors.push(color.clone().multiplyScalar(0.12));
      Geo.loft(mesh, spine, widths, heights, colors, 9, 2, color, 0);

      // Little pale polyps dotted up the outside.
      const polyp = color.clone().lerp(new THREE.Color(1, 0.95, 0.85), 0.55);
      for (let k = 0; k < 5; k++) {
        const t = 0.2 + 0.7 * hash(seed, i * 7 + k, 41);
        const a = hash(seed, i * 7 + k, 43) * Math.PI * 2;
        const rr = radius * SL.lerp(1, 0.72, t);
        const c = spine[Math.round(t * (rings - 1))];
        Geo.sphere(mesh, c.x + Math.cos(a) * rr, c.y, c.z + Math.sin(a) * rr, radius * 0.13, 3, polyp);
      }
    }
  }

  /**
   * The solid part of a coral, as upright columns in the plant's own space.
   *
   * Read off the same hashes the builders above use, for the same reason as
   * `boulderRadius`: a coral the diver bumps into must be the coral they can
   * see. A tube cluster is one column per tube. A fan is a curled sheet on
   * one side of its foot, so it is one column standing where the sheet is.
   */
  SL.coralColumns = (type, seed, scale) => {
    const columns = [];
    if (type === 'coralTube') {
      const tubes = 3 + Math.floor(hash(seed, 1, 17) * 4);
      for (let i = 0; i < tubes; i++) {
        const angle = hash(seed, i, 17) * Math.PI * 2;
        const dist = hash(seed, i + 10, 17) * 0.6 * scale;
        columns.push({
          x: Math.cos(angle) * dist,
          z: Math.sin(angle) * dist,
          r: SL.lerp(0.14, 0.30, hash(seed, i + 30, 17)) * scale,
          h: SL.lerp(0.8, 2.6, hash(seed, i + 20, 17)) * scale
        });
      }
    } else if (type === 'coralFan') {
      const radius = SL.lerp(0.35, 0.85, hash(seed, 1, 13)) * scale;
      const facing = hash(seed, 3, 13) * Math.PI * 2;
      columns.push({
        x: Math.cos(facing) * radius * 0.55,
        z: Math.sin(facing) * radius * 0.55,
        r: radius * 0.5,
        h: radius * 1.1
      });
    }
    return columns;
  };

  /** A lumpy rock: a sphere with its vertices pushed around by noise. */
  /**
   * How big a boulder a seed and a scale will grow.
   *
   * Exported because the world builder records every rock it plants so that
   * fish can be kept out of them, and a rock the collision grid thinks is a
   * different size from the one you can see is worse than no collision at all.
   */
  SL.boulderRadius = (seed, scale) => SL.lerp(0.9, 3.2, hash(seed, 1, 19)) * scale;

  function boulder(mesh, seed, scale) {
    const radius = SL.boulderRadius(seed, scale);
    const rock = new MeshData();
    Geo.sphere(rock, 0, 0, 0, radius, 10, new THREE.Color(0.30, 0.30, 0.32));

    for (let i = 0; i < rock.count; i++) {
      const x = rock.pos[i * 3], y = rock.pos[i * 3 + 1], z = rock.pos[i * 3 + 2];
      const offset = seed % 97;
      const noise = SL.fbm(x + offset, z - offset, 3, 1.2, 2.1, 0.5, seed);
      const s = 1 + noise * 0.28;
      rock.pos[i * 3] = x * s;
      rock.pos[i * 3 + 1] = Math.max(y * s, -radius * 0.25); // flatten the buried underside
      rock.pos[i * 3 + 2] = z * s;

      const shade = 0.8 + noise * 0.35;
      rock.col[i * 3] = 0.30 * shade;
      rock.col[i * 3 + 1] = 0.30 * shade;
      rock.col[i * 3 + 2] = 0.33 * shade;
    }

    rock.computeNormals();
    mesh.append(rock, new THREE.Matrix4().makeTranslation(0, radius * 0.35, 0));
  }

  /** A glowing pod on a thin stalk. The pod goes in the emissive mesh. */
  function glowPod(mesh, glowMesh, seed, scale) {
    const height = SL.lerp(0.9, 2.6, hash(seed, 1, 23)) * scale;
    const podRadius = SL.lerp(0.22, 0.46, hash(seed, 2, 23)) * scale;

    Geo.cone(mesh, 0, 0, 0, 0.09 * scale, height, 6,
      new THREE.Color(0.10, 0.14, 0.12), new THREE.Color(0.16, 0.24, 0.20));

    const podColor = new THREE.Color(0.20, 0.95, 0.85).lerp(new THREE.Color(0.55, 0.75, 1.0), hash(seed, 3, 23));
    Geo.sphere(glowMesh, 0, height, 0, podRadius, 9, podColor);
  }

  /** A low cluster of pink crystal shards. Decoration; the cuttable ones are
   *  Crystal entities placed separately by the world builder. */
  function crystal(mesh, glowMesh, seed, scale) {
    const shards = 3 + Math.floor(hash(seed, 1, 29) * 4);
    for (let i = 0; i < shards; i++) {
      const angle = hash(seed, i, 29) * Math.PI * 2;
      const dist = hash(seed, i + 5, 29) * 0.6 * scale;
      const height = SL.lerp(0.4, 1.6, hash(seed, i + 10, 29)) * scale;
      const radius = SL.lerp(0.07, 0.20, hash(seed, i + 15, 29)) * scale;

      const base = new THREE.Color(0.55, 0.14, 0.38);
      const tip = new THREE.Color(1.0, 0.60, 0.85).lerp(new THREE.Color(0.80, 0.66, 1.0), hash(seed, i + 20, 29));

      const shard = new MeshData();
      Geo.cone(shard, 0, 0, 0, radius, height, 6, base, tip);
      const lean = (hash(seed, i + 25, 29) - 0.5) * 0.8;
      glowMesh.append(shard, new THREE.Matrix4().compose(
        V(Math.cos(angle) * dist, 0, Math.sin(angle) * dist),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, angle, lean * 0.5)),
        V(1, 1, 1)));
    }
  }

  /** A brain coral: a low round dome covered in winding grooves. */
  function brainCoral(mesh, seed, scale) {
    const radius = SL.lerp(0.35, 0.8, hash(seed, 1, 47)) * scale;
    const hue = hash(seed, 2, 47);
    const ridge = new THREE.Color(0.86, 0.66, 0.40).lerp(new THREE.Color(0.55, 0.78, 0.46), hue > 0.6 ? 1 : 0)
      .lerp(new THREE.Color(0.92, 0.50, 0.56), hue < 0.25 ? 1 : 0);
    const groove = ridge.clone().multiplyScalar(0.45);
    const dome = new MeshData();
    Geo.sphere(dome, 0, 0, 0, radius, 22, ridge);
    const off = seed % 53;
    for (let i = 0; i < dome.count; i++) {
      const x = dome.pos[i * 3], y = dome.pos[i * 3 + 1], z = dome.pos[i * 3 + 2];
      // Winding valleys: the zero lines of a warped wave pattern.
      const nx = x / radius, ny = y / radius, nz = z / radius;
      const w = Math.sin(nx * 8 + SL.fbm(nx * 2 + off, nz * 2, 2, 1, 2, 0.5, seed) * 4)
        * Math.sin(nz * 8 + ny * 5);
      const g = Math.pow(1 - Math.abs(w), 4);
      const s = 1 - g * 0.07;
      dome.pos[i * 3] = x * s;
      dome.pos[i * 3 + 1] = Math.max(y * s * 0.62, -radius * 0.1);
      dome.pos[i * 3 + 2] = z * s;
      const c = ridge.clone().lerp(groove, g);
      dome.col[i * 3] = c.r; dome.col[i * 3 + 1] = c.g; dome.col[i * 3 + 2] = c.b;
    }
    dome.computeNormals();
    mesh.append(dome, new THREE.Matrix4().makeTranslation(0, radius * 0.08, 0));
  }

  /** Staghorn coral: a low thicket of forking branches with pale tips. */
  function staghorn(mesh, seed, scale) {
    const base = new THREE.Color(0.62, 0.42, 0.66).lerp(new THREE.Color(0.80, 0.56, 0.30), hash(seed, 1, 53));
    const tip = base.clone().lerp(new THREE.Color(1, 0.95, 0.85), 0.6);
    const stems = 4 + Math.floor(hash(seed, 2, 53) * 4);
    const branch = (from, dir, len, rad, depth, k) => {
      const to = from.clone().addScaledVector(dir, len);
      // A round-ended tube, not a spike: staghorn is blunt.
      const c0 = base.clone().lerp(tip, 0.25 * (2 - depth)), c1 = depth === 0 ? tip : c0.clone().lerp(tip, 0.25);
      Geo.loft(mesh, [from, from.clone().lerp(to, 0.5), to], [rad, rad * 0.88, rad * 0.78], [rad, rad * 0.88, rad * 0.78],
        [c0, c0.clone().lerp(c1, 0.5), c1], 5, 2, c0, 0);
      if (depth === 0) { Geo.sphere(mesh, to.x, to.y, to.z, rad * 0.8, 5, tip); return; }
      for (let j = 0; j < 2; j++) {
        const a = hash(seed, k * 7 + j, 59) * Math.PI * 2;
        const nd = dir.clone().add(V(Math.cos(a) * 0.6, 0.15, Math.sin(a) * 0.6)).normalize();
        branch(to.clone().addScaledVector(dir, -len * 0.08), nd, len * 0.75, rad * 0.72, depth - 1, k * 3 + j + 1);
      }
    };
    for (let i = 0; i < stems; i++) {
      const a = hash(seed, i + 10, 53) * Math.PI * 2;
      const d = hash(seed, i + 20, 53) * 0.35 * scale;
      const dir = V(Math.cos(a) * 0.45, 1, Math.sin(a) * 0.45).normalize();
      branch(V(Math.cos(a) * d, 0, Math.sin(a) * d), dir, 0.3 * scale, 0.065 * scale, 2, i + 1);
    }
  }

  /** A solid of revolution round +Y from [radius, y] pairs, bottom up. */
  function lathe(mesh, profile, segs, color, bump) {
    const base = mesh.count;
    for (let r = 0; r < profile.length; r++) {
      for (let k = 0; k <= segs; k++) {
        const a = (k / segs) * Math.PI * 2;
        const rad = profile[r][0] * (bump ? bump(a, r) : 1);
        mesh.vertex(Math.sin(a) * rad, profile[r][1], Math.cos(a) * rad, Math.sin(a), 0, Math.cos(a), color(k, r));
      }
    }
    const row = segs + 1;
    for (let r = 0; r < profile.length - 1; r++) {
      for (let k = 0; k < segs; k++) {
        const i0 = base + r * row + k;
        mesh.quad(i0, i0 + row, i0 + row + 1, i0 + 1);
      }
    }
  }

  /** Table coral: flat round plates stacked on a short trunk, like a tiered cake left out in the sea. */
  function tableCoral(mesh, seed, scale) {
    const col = new THREE.Color(0.72, 0.58, 0.40).lerp(new THREE.Color(0.46, 0.66, 0.62), hash(seed, 1, 61))
      .lerp(new THREE.Color(0.80, 0.52, 0.62), hash(seed, 2, 61) > 0.7 ? 0.8 : 0);
    const rim = col.clone().lerp(new THREE.Color(1, 0.96, 0.86), 0.5);
    const trunk = col.clone().multiplyScalar(0.6);
    const tiers = 1 + Math.floor(hash(seed, 3, 61) * 3);
    Geo.cone(mesh, 0, 0, 0, 0.16 * scale, 0.5 * scale, 7, trunk, col);
    for (let t = 0; t < tiers; t++) {
      const y = (0.42 + t * 0.3) * scale;
      const r = SL.lerp(0.6, 1.3, hash(seed, t + 4, 61)) * scale * (1 - t * 0.28);
      const ox = (hash(seed, t + 8, 61) - 0.5) * 0.3 * scale, oz = (hash(seed, t + 12, 61) - 0.5) * 0.3 * scale;
      const plate = new MeshData();
      // A shallow upturned plate with a wavy, paler lip.
      lathe(plate, [[0.001, 0], [r * 0.35, 0.02 * scale], [r * 0.8, 0.05 * scale], [r, 0.1 * scale], [r * 0.96, 0.13 * scale],
        [r * 0.75, 0.08 * scale], [r * 0.3, 0.06 * scale], [0.001, 0.05 * scale]], 12,
        (k, ring) => (ring >= 3 && ring <= 4 ? rim : col),
        (a, ring) => (ring >= 2 && ring <= 5 ? 1 + 0.08 * Math.sin(a * 7 + seed) : 1));
      mesh.append(plate, new THREE.Matrix4().makeTranslation(ox, y, oz));
      if (t > 0) Geo.cone(mesh, ox, y - 0.3 * scale, oz, 0.08 * scale, 0.32 * scale, 5, trunk, col);
    }
  }

  /** A sea anemone: a soft squat column crowned with a ring of waving tentacles. */
  function anemone(mesh, seed, scale) {
    const palettes = [
      [new THREE.Color(0.70, 0.20, 0.34), new THREE.Color(1.0, 0.60, 0.80)],
      [new THREE.Color(0.24, 0.50, 0.30), new THREE.Color(0.70, 1.0, 0.60)],
      [new THREE.Color(0.86, 0.50, 0.16), new THREE.Color(1.0, 0.90, 0.60)],
      [new THREE.Color(0.40, 0.26, 0.66), new THREE.Color(0.90, 0.60, 1.0)]
    ];
    const [body, tip] = palettes[Math.floor(hash(seed, 1, 67) * palettes.length)];
    const r = SL.lerp(0.18, 0.34, hash(seed, 2, 67)) * scale;
    const h = r * 1.1;
    lathe(mesh, [[r * 0.9, 0], [r * 1.05, h * 0.3], [r * 0.85, h * 0.8], [r * 1.05, h], [r * 0.5, h * 1.02], [0.001, h * 0.96]], 12,
      (k, ring) => (ring >= 4 ? body.clone().multiplyScalar(0.55) : body));
    const n = 10 + Math.floor(hash(seed, 3, 67) * 6);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash(seed, i, 71) * 0.3;
      const inner = i % 2 ? 0.55 : 0.9;
      const bx = Math.sin(a) * r * inner, bz = Math.cos(a) * r * inner;
      const len = r * SL.lerp(1.0, 1.9, hash(seed, i + 40, 71));
      const out = V(Math.sin(a) * 0.9, 1, Math.cos(a) * 0.9).normalize();
      const p0 = V(bx, h, bz), p1 = p0.clone().addScaledVector(out, len * 0.5), p2 = p0.clone().addScaledVector(out, len).add(V(0, -len * 0.25, 0));
      const w = r * 0.07;
      Geo.loft(mesh, [p0, p1, p2], [w, w * 0.8, w * 0.3], [w, w * 0.8, w * 0.3], [body, body.clone().lerp(tip, 0.6), tip], 3, 2, body, 0);
    }
  }

  /** A barrel sponge: a tall ribbed vase, open at the top. */
  function barrelSponge(mesh, seed, scale) {
    const col = new THREE.Color(0.70, 0.36, 0.20).lerp(new THREE.Color(0.55, 0.30, 0.45), hash(seed, 1, 73));
    const inside = col.clone().multiplyScalar(0.35);
    const h = SL.lerp(0.8, 1.6, hash(seed, 2, 73)) * scale;
    const r = SL.lerp(0.35, 0.6, hash(seed, 3, 73)) * scale;
    const prof = [[r * 0.5, 0], [r * 0.85, h * 0.25], [r, h * 0.6], [r * 1.02, h * 0.95], [r * 1.0, h], [r * 0.82, h * 0.98], [r * 0.78, h * 0.3]];
    lathe(mesh, prof, 14, (k, ring) => (ring >= 5 ? inside : k % 2 ? col : col.clone().multiplyScalar(0.8)),
      (a, ring) => (ring <= 4 ? 1 + 0.07 * Math.abs(Math.sin(a * 5)) : 1));
  }

  /** Sea whips: a bunch of thin, tall, bendy rods, red or yellow. */
  function seaWhip(mesh, seed, scale) {
    const col = hash(seed, 1, 79) > 0.5 ? new THREE.Color(0.86, 0.18, 0.14) : new THREE.Color(0.96, 0.74, 0.16);
    const tip = col.clone().lerp(new THREE.Color(1, 1, 0.9), 0.4);
    const n = 4 + Math.floor(hash(seed, 2, 79) * 5);
    for (let i = 0; i < n; i++) {
      const a = hash(seed, i, 83) * Math.PI * 2;
      const lean = V(Math.cos(a), 0, Math.sin(a));
      const len = SL.lerp(1.2, 2.4, hash(seed, i + 20, 83)) * scale;
      const bow = (hash(seed, i + 40, 83) - 0.3) * 0.5;
      const spine = [], rads = [], cols = [];
      for (let k = 0; k <= 5; k++) {
        const u = k / 5;
        spine.push(V(lean.x * (u * 0.15 + bow * u * u) * len, u * len, lean.z * (u * 0.15 + bow * u * u) * len));
        rads.push(0.03 * scale * (1 - u * 0.7));
        cols.push(col.clone().lerp(tip, u));
      }
      Geo.loft(mesh, spine, rads, rads, cols, 4, 2, col, 0);
    }
  }

  /** A giant clam: two wavy shells gaping open, with a bright blue-green lip between. */
  function giantClam(mesh, seed, scale) {
    const shell = new THREE.Color(0.98, 0.95, 0.86);
    const mantle = new THREE.Color(0.10, 0.55, 0.80).lerp(new THREE.Color(0.20, 0.80, 0.50), hash(seed, 1, 89));
    const L = SL.lerp(0.5, 0.9, hash(seed, 2, 89)) * scale, W = L * 0.55, H = L * 0.45;
    for (const side of [-1, 1]) {
      const half = new MeshData();
      // One half-shell: a half-ellipsoid with fluted ridges, lying on its side.
      for (let i = 0; i <= 8; i++) {
        for (let j = 0; j <= 12; j++) {
          const u = (i / 8) * Math.PI, v = (j / 12) * Math.PI * 0.5;
          const flute = 1 + 0.12 * Math.abs(Math.sin(u * 5));
          const x = Math.cos(u) * L * 0.5 * flute * Math.cos(v);
          const y = Math.sin(u) * H * flute * Math.cos(v);
          const z = side * W * 0.5 * Math.sin(v) * flute;
          const c = j > 10 ? mantle : shell.clone().multiplyScalar(0.8 + 0.2 * Math.abs(Math.sin(u * 5)));
          half.vertex(x, y, z, 0, 1, 0, c);
        }
      }
      for (let i = 0; i < 8; i++) for (let j = 0; j < 12; j++) {
        const a = half.count - 117 + i * 13 + j;
        half.quad(a, a + 1, a + 14, a + 13);
      }
      mesh.append(half, new THREE.Matrix4().makeRotationX(side * 0.38));
    }
    // The mantle showing in the gap.
    const lip = new MeshData();
    lathe(lip, [[L * 0.44, 0], [L * 0.47, H * 0.4], [L * 0.44, H * 0.8], [L * 0.2, H * 0.95], [0.001, H * 0.9]], 16, (k) => (k % 4 < 2 ? mantle : mantle.clone().lerp(new THREE.Color(0.9, 1, 0.7), 0.35)),
      (a) => 1 + 0.08 * Math.sin(a * 9));
    mesh.append(lip, new THREE.Matrix4().makeScale(1, 1, 0.5));
  }

  /** A rock pillar: a leaning stack of rough stones, taller than a diver. */
  SL.pillarSize = (seed, scale) => ({ r: SL.lerp(0.8, 1.4, hash(seed, 1, 97)) * scale, h: SL.lerp(3, 7, hash(seed, 2, 97)) * scale });
  function rockPillar(mesh, seed, scale) {
    const { r, h } = SL.pillarSize(seed, scale);
    const stones = 4 + Math.floor(hash(seed, 3, 97) * 3);
    let y = 0;
    for (let i = 0; i < stones; i++) {
      const k = 1 - i / stones * 0.45;
      const sr = r * k * SL.lerp(0.85, 1.15, hash(seed, i + 10, 97));
      const sh = h / stones * 1.25;
      const rock = new MeshData();
      Geo.sphere(rock, 0, 0, 0, 1, 7, new THREE.Color(0.32, 0.31, 0.30));
      const off = (seed + i * 31) % 89;
      for (let v = 0; v < rock.count; v++) {
        const x = rock.pos[v * 3], yy = rock.pos[v * 3 + 1], z = rock.pos[v * 3 + 2];
        const n = SL.fbm(x * 1.6 + off, z * 1.6 - off + yy, 2, 1, 2, 0.5, seed + i);
        const s = 1 + n * 0.3;
        rock.pos[v * 3] = x * s * sr; rock.pos[v * 3 + 1] = yy * s * sh * 0.55; rock.pos[v * 3 + 2] = z * s * sr;
        const shade = 0.75 + n * 0.4 + (i % 2) * 0.08;
        rock.col[v * 3] = 0.78 * shade; rock.col[v * 3 + 1] = 0.68 * shade; rock.col[v * 3 + 2] = 0.55 * shade;
      }
      const sway = (hash(seed, i + 20, 97) - 0.5) * r * 0.25;
      mesh.append(rock, new THREE.Matrix4().makeTranslation(sway, y + sh * 0.4, sway * 0.5));
      y += sh * 0.78;
    }
    // A little growth on top: a tuft of anemone or weed.
    if (hash(seed, 7, 97) > 0.4) anemoneOn(mesh, seed, scale, y + h * 0.02);
  }
  function anemoneOn(mesh, seed, scale, y) {
    const a = new MeshData();
    anemone(a, seed + 7, scale * 1.2);
    mesh.append(a, new THREE.Matrix4().makeTranslation(0, y, 0));
  }

  /** A rock arch: a rough stone bridge you can swim under. */
  SL.archSize = (seed, scale) => ({ span: SL.lerp(4, 7, hash(seed, 1, 101)) * scale, r: SL.lerp(0.7, 1.1, hash(seed, 2, 101)) * scale });
  function rockArch(mesh, seed, scale) {
    const { span, r } = SL.archSize(seed, scale);
    const spine = [], rads = [], cols = [];
    const N = 14;
    const grey = new THREE.Color(0.74, 0.65, 0.54);
    for (let i = 0; i <= N; i++) {
      const t = i / N, a = t * Math.PI;
      spine.push(V(-Math.cos(a) * span * 0.5, Math.sin(a) * span * 0.62 - r * 0.6, 0));
      const thick = r * (1.3 - Math.sin(a) * 0.45);
      rads.push(thick);
      cols.push(grey.clone().multiplyScalar(0.85 + hash(seed, i, 103) * 0.3));
    }
    const arch = new MeshData();
    Geo.loft(arch, spine, rads, rads.map((x) => x * 0.8), cols, 8, 2.4, grey, 0);
    const off = seed % 71;
    for (let v = 0; v < arch.count; v++) {
      const x = arch.pos[v * 3], y = arch.pos[v * 3 + 1], z = arch.pos[v * 3 + 2];
      const n = SL.fbm(x * 0.7 + off, y * 0.7 + z, 2, 1, 2, 0.5, seed);
      arch.pos[v * 3] = x + n * r * 0.35; arch.pos[v * 3 + 1] = y + n * r * 0.2; arch.pos[v * 3 + 2] = z * (1 + n * 0.3);
    }
    mesh.append(arch, new THREE.Matrix4());
    // Weed hanging off the top.
    const weed = new THREE.Color(0.22, 0.40, 0.18);
    for (let i = 0; i < 6; i++) {
      const x = (hash(seed, i + 30, 103) - 0.5) * span * 0.5;
      const top = Math.sin(Math.acos(SL.clamp(-x / (span * 0.5), -1, 1))) * span * 0.62 - r * 0.6;
      blade(mesh, V(x, top - r * 0.6, (hash(seed, i + 40, 103) - 0.5) * r), V(0, -1, 0), V(1, 0, 0), V(0, 0, 0.3),
        SL.lerp(0.6, 1.4, hash(seed, i + 50, 103)) * scale, 0.12 * scale, weed, weed.clone().multiplyScalar(1.4), 0.05, 3);
    }
  }

  /** Shells and pebbles scattered on the sand: small, cheap, and everywhere. */
  function pebbles(mesh, seed, scale) {
    const n = 5 + Math.floor(hash(seed, 1, 107) * 6);
    for (let i = 0; i < n; i++) {
      const a = hash(seed, i, 109) * Math.PI * 2, d = Math.sqrt(hash(seed, i + 20, 109)) * 1.2 * scale;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const kind = hash(seed, i + 40, 109);
      if (kind < 0.5) {
        const g = 0.6 + hash(seed, i + 60, 109) * 0.35;
        const p = new MeshData();
        Geo.sphere(p, 0, 0, 0, 1, 5, new THREE.Color(g, g * 0.96, g * 0.9));
        const sz = SL.lerp(0.05, 0.14, hash(seed, i + 80, 109)) * scale;
        mesh.append(p, new THREE.Matrix4().makeScale(sz * 1.3, sz * 0.6, sz).setPosition(x, sz * 0.3, z));
      } else if (kind < 0.8) {
        // A scallop: a ribbed fan lying flat.
        const c = new THREE.Color(0.96, 0.70, 0.56).lerp(new THREE.Color(0.98, 0.92, 0.84), hash(seed, i + 70, 109));
        const sz = SL.lerp(0.07, 0.13, hash(seed, i + 90, 109)) * scale;
        const rot = hash(seed, i + 95, 109) * Math.PI * 2;
        for (let k = 0; k < 7; k++) {
          const a0 = rot + (k / 7 - 0.5) * 2.2, a1 = rot + ((k + 1) / 7 - 0.5) * 2.2;
          Geo.fin(mesh, V(x, 0.02, z), V(x + Math.cos(a0) * sz, 0.03 + (k % 2) * 0.01, z + Math.sin(a0) * sz),
            V(x + Math.cos(a1) * sz, 0.03 + ((k + 1) % 2) * 0.01, z + Math.sin(a1) * sz), k % 2 ? c : c.clone().multiplyScalar(0.85));
        }
      } else {
        // A spiral snail shell.
        const c = new THREE.Color(0.70, 0.50, 0.34);
        const sz = SL.lerp(0.06, 0.12, hash(seed, i + 85, 109)) * scale;
        Geo.cone(mesh, x, 0, z, sz * 0.6, sz * 1.6, 6, c, c.clone().lerp(new THREE.Color(1, 0.95, 0.85), 0.6));
      }
    }
  }

  /** Giant tube worms: white tubes with bright red feathery plumes, in clumps by the vents. */
  function tubeWorms(mesh, seed, scale) {
    const white = new THREE.Color(0.86, 0.84, 0.78), red = new THREE.Color(0.90, 0.10, 0.12);
    const n = 4 + Math.floor(hash(seed, 1, 113) * 5);
    for (let i = 0; i < n; i++) {
      const a = hash(seed, i, 113) * Math.PI * 2, d = hash(seed, i + 20, 113) * 0.45 * scale;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const h = SL.lerp(0.6, 1.8, hash(seed, i + 40, 113)) * scale;
      const lean = (hash(seed, i + 60, 113) - 0.5) * 0.3;
      const top = V(x + lean * h, h, z + lean * h * 0.5);
      Geo.loft(mesh, [V(x, 0, z), V(x + lean * h * 0.4, h * 0.5, z + lean * h * 0.2), top],
        [0.05 * scale, 0.045 * scale, 0.05 * scale], [0.05 * scale, 0.045 * scale, 0.05 * scale], [white, white, white], 6, 2, white, 0);
      // The plume: a ring of short red feathers.
      for (let k = 0; k < 5; k++) {
        const b = (k / 5) * Math.PI * 2;
        const tip = top.clone().add(V(Math.cos(b) * 0.12 * scale, 0.14 * scale, Math.sin(b) * 0.12 * scale));
        Geo.fin(mesh, top.clone().add(V(Math.cos(b + 0.4) * 0.03 * scale, 0, Math.sin(b + 0.4) * 0.03 * scale)),
          top.clone().add(V(Math.cos(b - 0.4) * 0.03 * scale, 0, Math.sin(b - 0.4) * 0.03 * scale)), tip, red);
        Geo.fin(mesh, top.clone().add(V(Math.cos(b - 0.4) * 0.03 * scale, 0, Math.sin(b - 0.4) * 0.03 * scale)),
          top.clone().add(V(Math.cos(b + 0.4) * 0.03 * scale, 0, Math.sin(b + 0.4) * 0.03 * scale)), tip, red);
      }
    }
  }

  /** Sea urchins: black spiny balls, a few together on a rock or the sand. */
  function urchins(mesh, seed, scale) {
    const purple = hash(seed, 1, 127) > 0.6;
    const body = purple ? new THREE.Color(0.30, 0.10, 0.36) : new THREE.Color(0.06, 0.05, 0.08);
    const spine = purple ? new THREE.Color(0.60, 0.30, 0.70) : new THREE.Color(0.14, 0.12, 0.18);
    const n = 2 + Math.floor(hash(seed, 2, 127) * 4);
    for (let i = 0; i < n; i++) {
      const a = hash(seed, i, 131) * Math.PI * 2, d = hash(seed, i + 10, 131) * 0.6 * scale;
      const r = SL.lerp(0.08, 0.16, hash(seed, i + 20, 131)) * scale;
      const c = V(Math.cos(a) * d, r * 0.7, Math.sin(a) * d);
      Geo.sphere(mesh, c.x, c.y, c.z, r, 6, body);
      for (let k = 0; k < 14; k++) {
        const phi = Math.acos(1 - 1.7 * ((k + 0.5) / 14)), th = k * 2.39996;
        const dir = V(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th));
        const side = V(-dir.z, 0, dir.x).normalize().multiplyScalar(r * 0.08);
        if (side.lengthSq() < 1e-8) side.set(r * 0.08, 0, 0);
        const base = c.clone().addScaledVector(dir, r * 0.9);
        const tip = c.clone().addScaledVector(dir, r * 2.6);
        Geo.fin(mesh, base.clone().add(side), base.clone().sub(side), tip, spine);
        Geo.fin(mesh, base.clone().sub(side), base.clone().add(side), tip, spine);
      }
    }
  }

  /** An old ship's anchor, rusted and half sunk in the sand, grown over with weed. */
  function anchor(mesh, seed, scale) {
    const rust = new THREE.Color(0.40, 0.22, 0.12), dark = new THREE.Color(0.22, 0.14, 0.10);
    const s = SL.lerp(0.9, 1.5, hash(seed, 1, 137)) * scale;
    const tilt = (hash(seed, 2, 137) - 0.5) * 0.9;
    const a = new MeshData();
    // Shank, stock, ring, and two curved arms with flukes.
    Geo.loft(a, [V(0, 0, 0), V(0, 1.1 * s, 0), V(0, 2.2 * s, 0)], [0.07 * s, 0.065 * s, 0.06 * s], [0.07 * s, 0.065 * s, 0.06 * s],
      [rust, rust, rust], 6, 2, rust, 0);
    Geo.loft(a, [V(-0.7 * s, 2.0 * s, 0), V(0, 2.0 * s, 0), V(0.7 * s, 2.0 * s, 0)], [0.05 * s, 0.06 * s, 0.05 * s],
      [0.05 * s, 0.06 * s, 0.05 * s], [dark, dark, dark], 6, 2, dark, 0);
    const ring = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI * 2; ring.push(V(0, 2.42 * s + Math.cos(t) * 0.18 * s, Math.sin(t) * 0.18 * s)); }
    Geo.loft(a, ring, ring.map(() => 0.03 * s), ring.map(() => 0.03 * s), ring.map(() => dark), 5, 2, dark, 0);
    for (const side of [-1, 1]) {
      const arm = [];
      for (let i = 0; i <= 6; i++) { const t = i / 6 * Math.PI * 0.55; arm.push(V(side * Math.sin(t) * 0.8 * s, (1 - Math.cos(t)) * 0.8 * s, 0)); }
      Geo.loft(a, arm, arm.map(() => 0.06 * s), arm.map(() => 0.06 * s), arm.map(() => rust), 6, 2, rust, 0);
      const e = arm[arm.length - 1];
      Geo.fin(a, e.clone().add(V(0, -0.05 * s, 0.14 * s)), e.clone().add(V(0, -0.05 * s, -0.14 * s)), e.clone().add(V(side * 0.22 * s, 0.35 * s, 0)), dark);
      Geo.fin(a, e.clone().add(V(0, -0.05 * s, -0.14 * s)), e.clone().add(V(0, -0.05 * s, 0.14 * s)), e.clone().add(V(side * 0.22 * s, 0.35 * s, 0)), dark);
    }
    // Lying over, one arm buried.
    mesh.append(a, new THREE.Matrix4().makeRotationZ(1.25 + tilt).setPosition(0, 0.15 * s, 0));
    const weed = new THREE.Color(0.24, 0.42, 0.18);
    for (let i = 0; i < 3; i++) {
      blade(mesh, V((i - 1) * 0.5 * s, 0.1, 0.05), V(0.1, 1, 0).normalize(), V(1, 0, 0), V(0.3, 0, 0.2),
        SL.lerp(0.5, 1.0, hash(seed, i + 5, 137)) * s, 0.1 * s, weed, weed.clone().multiplyScalar(1.4), 0.05, 3);
    }
  }

  const BUILDERS = { kelp, seagrass, coralFan, coralTube, boulder, glowPod, brainCoral, staghorn,
    tableCoral, anemone, barrelSponge, seaWhip, giantClam, rockPillar, rockArch, pebbles, tubeWorms, urchins, anchor };

  /**
   * Bakes a list of {type, x, y, z, yaw, scale, seed} into one Object3D.
   * Positions are patch-local.
   */
  SL.buildFloraPatch = function (instances, materials) {
    const opaque = new MeshData();
    const emissive = new MeshData();
    const matrix = new THREE.Matrix4();
    const quat = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);

    for (const it of instances) {
      const local = new MeshData();
      const localGlow = new MeshData();

      if (it.type === 'glowPod') glowPod(local, localGlow, it.seed, it.scale);
      else if (it.type === 'crystal') crystal(local, localGlow, it.seed, it.scale);
      else BUILDERS[it.type](local, it.seed, it.scale);

      quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), it.yaw);
      matrix.compose(new THREE.Vector3(it.x, it.y, it.z), quat, one);

      opaque.append(local, matrix);
      if (!localGlow.isEmpty) emissive.append(localGlow, matrix);
    }

    const group = new THREE.Group();
    if (!opaque.isEmpty) {
      opaque.computeNormals();
      group.add(new THREE.Mesh(opaque.toSmallGeometry(), materials.surface));
    }
    if (!emissive.isEmpty) {
      emissive.computeNormals();
      group.add(new THREE.Mesh(emissive.toSmallGeometry(), materials.glow));
    }
    return group;
  };
})(window.SL);
