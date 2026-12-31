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

  const BUILDERS = { kelp, seagrass, coralFan, coralTube, boulder, glowPod, brainCoral, staghorn };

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
      group.add(new THREE.Mesh(opaque.toGeometry(), materials.surface));
    }
    if (!emissive.isEmpty) {
      emissive.computeNormals();
      group.add(new THREE.Mesh(emissive.toGeometry(), materials.glow));
    }
    return group;
  };
})(window.SL);
