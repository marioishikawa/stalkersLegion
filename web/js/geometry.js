/**
 * CPU-side mesh assembly. Everything visible in the game - terrain, fish, kelp,
 * scrap, the knife - is built by appending primitives into one of these and
 * handing the result to Three.js as a BufferGeometry with vertex colours.
 *
 * Port of FSLMeshData / SLProcMesh from the Unreal build.
 */
(function (SL) {
  'use strict';

  const _v = new THREE.Vector3();
  const _n = new THREE.Vector3();
  const _furSide = new THREE.Vector3(), _furA = new THREE.Vector3(), _furB = new THREE.Vector3();
  const _furC = new THREE.Vector3(), _furD = new THREE.Vector3(), _furE = new THREE.Vector3();
  const _furU = new THREE.Vector3(), _furWhite = new THREE.Color(1, 1, 1), _furN = new THREE.Vector3(), _furCol = new THREE.Color();

  class MeshData {
    constructor() {
      this.pos = [];
      this.norm = [];
      this.col = [];
      this.idx = [];
      /** Scale-pattern cell size, in metres, per vertex: 0 for no scales. */
      this.sc = [];
      /** The cell size new vertices are given (set it around a body loft). */
      this.scale = 0;
    }

    get count() { return this.pos.length / 3; }
    get isEmpty() { return this.idx.length === 0; }

    vertex(x, y, z, nx, ny, nz, color) {
      this.pos.push(x, y, z);
      this.norm.push(nx, ny, nz);
      this.col.push(color.r, color.g, color.b);
      this.sc.push(this.scale);
      return this.count - 1;
    }

    tri(a, b, c) { this.idx.push(a, b, c); }

    quad(a, b, c, d) { this.idx.push(a, b, c, a, c, d); }

    /** Appends another mesh transformed by a Matrix4. */
    append(other, matrix) {
      const base = this.count;
      const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrix);

      for (let i = 0; i < other.count; i++) {
        _v.set(other.pos[i * 3], other.pos[i * 3 + 1], other.pos[i * 3 + 2]).applyMatrix4(matrix);
        _n.set(other.norm[i * 3], other.norm[i * 3 + 1], other.norm[i * 3 + 2])
          .applyMatrix3(normalMatrix).normalize();

        this.pos.push(_v.x, _v.y, _v.z);
        this.norm.push(_n.x, _n.y, _n.z);
        this.col.push(other.col[i * 3], other.col[i * 3 + 1], other.col[i * 3 + 2]);
        this.sc.push((other.sc && other.sc[i]) || 0);
      }

      for (let i = 0; i < other.idx.length; i++) this.idx.push(base + other.idx[i]);
    }

    /** Area-weighted smooth normals. Call once the mesh is complete. */
    computeNormals() {
      const n = new Float32Array(this.pos.length);
      const ax = new THREE.Vector3(), bx = new THREE.Vector3(), cx = new THREE.Vector3();
      const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), face = new THREE.Vector3();

      for (let i = 0; i < this.idx.length; i += 3) {
        const i0 = this.idx[i] * 3, i1 = this.idx[i + 1] * 3, i2 = this.idx[i + 2] * 3;
        ax.set(this.pos[i0], this.pos[i0 + 1], this.pos[i0 + 2]);
        bx.set(this.pos[i1], this.pos[i1 + 1], this.pos[i1 + 2]);
        cx.set(this.pos[i2], this.pos[i2 + 1], this.pos[i2 + 2]);

        // Unnormalised cross product weights each face by its area.
        face.copy(e1.subVectors(bx, ax)).cross(e2.subVectors(cx, ax));

        n[i0] += face.x; n[i0 + 1] += face.y; n[i0 + 2] += face.z;
        n[i1] += face.x; n[i1 + 1] += face.y; n[i1 + 2] += face.z;
        n[i2] += face.x; n[i2 + 1] += face.y; n[i2 + 2] += face.z;
      }

      for (let i = 0; i < n.length; i += 3) {
        const len = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
        this.norm[i] = n[i] / len;
        this.norm[i + 1] = n[i + 1] / len;
        this.norm[i + 2] = n[i + 2] / len;
      }
    }

    /**
     * toGeometry for scenery, in two thirds of the memory: directions and
     * colours in small whole numbers. There are over a million plant leaves in
     * a sea, and the difference is hundreds of megabytes.
     */
    toSmallGeometry() {
      const g = this.toGeometry();
      const pack = (name, Type, top) => {
        const from = g.attributes[name].array, to = new Type(from.length);
        for (let i = 0; i < from.length; i++) {
          if (from[i] > 1.001 || from[i] < -1.001) return;       // brighter than white: leave it be
          to[i] = Math.round(from[i] * top);
        }
        g.setAttribute(name, new THREE.BufferAttribute(to, 3, true));
      };
      pack('normal', Int8Array, 127);
      if (!this.col.some((v) => v < 0)) pack('color', Uint16Array, 65535);
      return g;
    }

    toGeometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.norm, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
      // Only bodies that asked for scales carry the attribute; the shader reads
      // a missing one as 0, which is no scales.
      if (this.sc.some((v) => v > 0)) g.setAttribute('aScale', new THREE.Float32BufferAttribute(this.sc, 1));
      g.setIndex(this.idx);
      g.computeBoundingSphere();
      return g;
    }
  }

  // --- Primitives -------------------------------------------------------------

  const Geo = {
    /** Axis-aligned box. */
    box(mesh, cx, cy, cz, ex, ey, ez, color) {
      const faces = [
        [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]
      ];

      for (const [nx, ny, nz] of faces) {
        // Build an orthonormal basis for the face and emit one quad.
        const ref = Math.abs(ny) > 0.9 ? [1, 0, 0] : [0, 1, 0];
        const ux = ny * ref[2] - nz * ref[1];
        const uy = nz * ref[0] - nx * ref[2];
        const uz = nx * ref[1] - ny * ref[0];
        const vx = ny * uz - nz * uy;
        const vy = nz * ux - nx * uz;
        const vz = nx * uy - ny * ux;

        const fx = cx + nx * ex, fy = cy + ny * ey, fz = cz + nz * ez;
        const sux = ux * ex, suy = uy * ey, suz = uz * ez;
        const svx = vx * ex, svy = vy * ey, svz = vz * ez;

        const a = mesh.vertex(fx - sux - svx, fy - suy - svy, fz - suz - svz, nx, ny, nz, color);
        const b = mesh.vertex(fx + sux - svx, fy + suy - svy, fz + suz - svz, nx, ny, nz, color);
        const c = mesh.vertex(fx + sux + svx, fy + suy + svy, fz + suz + svz, nx, ny, nz, color);
        const d = mesh.vertex(fx - sux + svx, fy - suy + svy, fz - suz + svz, nx, ny, nz, color);
        mesh.quad(a, b, c, d);
      }
    },

    /** UV sphere. */
    sphere(mesh, cx, cy, cz, radius, segments, color) {
      const rings = Math.max(3, segments >> 1);
      const base = mesh.count;

      for (let ring = 0; ring <= rings; ring++) {
        const phi = Math.PI * ring / rings;
        const sp = Math.sin(phi), cp = Math.cos(phi);
        for (let seg = 0; seg <= segments; seg++) {
          const theta = 2 * Math.PI * seg / segments;
          const nx = sp * Math.cos(theta), ny = cp, nz = sp * Math.sin(theta);
          mesh.vertex(cx + nx * radius, cy + ny * radius, cz + nz * radius, nx, ny, nz, color);
        }
      }

      const stride = segments + 1;
      for (let ring = 0; ring < rings; ring++) {
        for (let seg = 0; seg < segments; seg++) {
          const a = base + ring * stride + seg;
          mesh.quad(a, a + 1, a + stride + 1, a + stride);
        }
      }
    },

    /** Cone pointing up +Y, base at (cx,cy,cz). */
    cone(mesh, cx, cy, cz, radius, height, sides, baseColor, tipColor) {
      for (let i = 0; i < sides; i++) {
        const t0 = 2 * Math.PI * i / sides, t1 = 2 * Math.PI * (i + 1) / sides;
        const x0 = cx + Math.cos(t0) * radius, z0 = cz + Math.sin(t0) * radius;
        const x1 = cx + Math.cos(t1) * radius, z1 = cz + Math.sin(t1) * radius;

        const a = mesh.vertex(x0, cy, z0, Math.cos(t0), 0.35, Math.sin(t0), baseColor);
        const b = mesh.vertex(x1, cy, z1, Math.cos(t1), 0.35, Math.sin(t1), baseColor);
        const c = mesh.vertex(cx, cy + height, cz, 0, 1, 0, tipColor);
        mesh.tri(a, b, c);
      }
    },

    /**
     * A tuft of fur: a few soft strands from one root, each bending over as
     * it grows so it lies back along the body instead of standing out like a
     * quill. Dark at the root and light at the tip, the way a coat shades
     * when the undercoat is in its own shadow. Every vertex takes the skin's
     * outward normal, so the coat is lit as one surface rather than glittering
     * strand by strand.
     *
     * out  - unit vector straight out of the skin at the root
     * back - unit vector the fur lies along (towards the tail)
     */
    furTuft(mesh, root, out, back, len, thick, rootColor, tipColor, seed, strands) {
      const n = strands || 3;
      const side = _furSide.crossVectors(out, back);
      if (side.lengthSq() < 1e-8) side.set(1, 0, 0);
      side.normalize();
      const shade = rootColor.clone().multiplyScalar(0.84);
      const mid = rootColor.clone().lerp(tipColor, 0.55);
      const tip = tipColor.clone().lerp(_furWhite, 0.3);
      for (let k = 0; k < n; k++) {
        const h = Math.sin((seed + 1) * 12.9898 + k * 78.233) * 43758.5453;
        const r1 = h - Math.floor(h), r2 = (h * 7.13) - Math.floor(h * 7.13);
        const fan = (k - (n - 1) / 2) * 0.8 + (r1 - 0.5) * 0.5;
        const l = len * (0.75 + r2 * 0.5);
        // Root, a little apart from its neighbours.
        _furA.copy(root).addScaledVector(side, fan * thick * 1.6).addScaledVector(out, -thick);
        // First half: well up and out of the skin, so the coat stands full.
        _furD.copy(out).multiplyScalar(1.0).addScaledVector(back, 0.45).addScaledVector(side, fan * 0.4).normalize();
        _furB.copy(_furA).addScaledVector(_furD, l * 0.55);
        // Second half: curling over towards the tail, still off the body.
        _furD.copy(out).multiplyScalar(0.5).addScaledVector(back, 1).addScaledVector(side, fan * 0.6).normalize();
        _furC.copy(_furB).addScaledVector(_furD, l * 0.5);
        // Fat, soft strands with round tips: a tuft, not a needle.
        this._strand(mesh, _furA, _furB, _furC, thick * 1.9, out, shade, mid, tip);
      }
    },

    /** One three-sided strand, root to bend to tip, tapering to a point. */
    _strand(mesh, a, b, c, thick, normal, ca, cb, cc) {
      _furD.subVectors(b, a).normalize();
      _furU.set(0, 1, 0);
      if (Math.abs(_furD.y) > 0.9) _furU.set(1, 0, 0);
      _furE.crossVectors(_furD, _furU).normalize();
      _furU.crossVectors(_furE, _furD).normalize();
      const base = mesh.count;
      // Three rings, the last near the tip and still wide, so the end is round
      // and soft rather than a needle point.
      const near = _furN.copy(b).lerp(c, 0.7);
      const tipMix = _furCol.copy(cb).lerp(cc, 0.6);
      for (let ring = 0; ring < 3; ring++) {
        const p = ring === 0 ? a : ring === 1 ? b : near;
        const r = ring === 0 ? thick : ring === 1 ? thick * 0.85 : thick * 0.55;
        const col = ring === 0 ? ca : ring === 1 ? cb : tipMix;
        for (let i = 0; i < 3; i++) {
          const t = (i / 3) * Math.PI * 2;
          const cx = Math.cos(t) * r, cy = Math.sin(t) * r;
          mesh.vertex(p.x + _furE.x * cx + _furU.x * cy, p.y + _furE.y * cx + _furU.y * cy,
            p.z + _furE.z * cx + _furU.z * cy, normal.x, normal.y, normal.z, col);
        }
      }
      const apex = mesh.vertex(c.x, c.y, c.z, normal.x, normal.y, normal.z, cc);
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        mesh.quad(base + i, base + 3 + i, base + 3 + j, base + j);
        mesh.quad(base + 3 + i, base + 6 + i, base + 6 + j, base + 3 + j);
        mesh.tri(base + 6 + j, base + 6 + i, apex);
      }
    },

    /** Paper-thin triangle, wound both ways so it is visible from either side. */
    fin(mesh, a, b, c, color) {
      const e1 = new THREE.Vector3().subVectors(b, a);
      const e2 = new THREE.Vector3().subVectors(c, a);
      const n = new THREE.Vector3().crossVectors(e1, e2).normalize();

      const i0 = mesh.vertex(a.x, a.y, a.z, n.x, n.y, n.z, color);
      const i1 = mesh.vertex(b.x, b.y, b.z, n.x, n.y, n.z, color);
      const i2 = mesh.vertex(c.x, c.y, c.z, n.x, n.y, n.z, color);
      mesh.tri(i0, i1, i2);

      const j0 = mesh.vertex(a.x, a.y, a.z, -n.x, -n.y, -n.z, color);
      const j1 = mesh.vertex(c.x, c.y, c.z, -n.x, -n.y, -n.z, color);
      const j2 = mesh.vertex(b.x, b.y, b.z, -n.x, -n.y, -n.z, color);
      mesh.tri(j0, j1, j2);
    },

    /**
     * A fin with a little body to it: thin at the rim and swelling gently in
     * the middle on both sides, like a real fin over its rays, instead of a
     * sheet of paper. Animals only: it is nine times the triangles of fin(),
     * which the thousands of plants use. From far off it reads the same; up close it has depth.
     */
    thickFin(mesh, a, b, c, color) {
      const e1 = new THREE.Vector3().subVectors(b, a);
      const e2 = new THREE.Vector3().subVectors(c, a);
      const n = new THREE.Vector3().crossVectors(e1, e2);
      if (n.lengthSq() < 1e-16) return;
      n.normalize();
      const edge = Math.max(e1.length(), e2.length(), b.distanceTo(c));
      const mid = new THREE.Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3);
      const belly = edge * 0.045, rim = belly * 0.18;
      const dark = color.clone ? color.clone().multiplyScalar(0.86) : color;
      const P = [a, b, c];
      const face = (p, q, r) => new THREE.Vector3().crossVectors(new THREE.Vector3().subVectors(q, p), new THREE.Vector3().subVectors(r, p)).normalize();
      for (const s of [1, -1]) {
        const top = mid.clone().addScaledVector(n, s * belly);
        const ring = P.map((p) => p.clone().addScaledVector(n, s * rim));
        for (let i = 0; i < 3; i++) {
          const p = ring[i], q = ring[(i + 1) % 3];
          const f = s > 0 ? face(p, q, top) : face(q, p, top);
          const i0 = mesh.vertex(p.x, p.y, p.z, f.x, f.y, f.z, dark);
          const i1 = mesh.vertex(q.x, q.y, q.z, f.x, f.y, f.z, dark);
          const i2 = mesh.vertex(top.x, top.y, top.z, f.x, f.y, f.z, color);
          if (s > 0) mesh.tri(i0, i1, i2); else mesh.tri(i1, i0, i2);
        }
      }
      // The rim between the two sides.
      for (let i = 0; i < 3; i++) {
        const p = P[i], q = P[(i + 1) % 3];
        const out = new THREE.Vector3().subVectors(q, p).cross(n).normalize();
        if (out.dot(new THREE.Vector3().subVectors(p, mid)) < 0) out.negate();
        const v = [p.clone().addScaledVector(n, rim), q.clone().addScaledVector(n, rim), q.clone().addScaledVector(n, -rim), p.clone().addScaledVector(n, -rim)]
          .map((w) => mesh.vertex(w.x, w.y, w.z, out.x, out.y, out.z, dark));
        mesh.tri(v[0], v[1], v[2]); mesh.tri(v[0], v[2], v[3]);
        mesh.tri(v[0], v[2], v[1]); mesh.tri(v[0], v[3], v[2]);
      }
    },

    /** Flat quad, optionally two-sided. */
    quadPoly(mesh, a, b, c, d, color, twoSided) {
      const n = new THREE.Vector3().crossVectors(
        new THREE.Vector3().subVectors(b, a),
        new THREE.Vector3().subVectors(c, a)).normalize();

      const i0 = mesh.vertex(a.x, a.y, a.z, n.x, n.y, n.z, color);
      const i1 = mesh.vertex(b.x, b.y, b.z, n.x, n.y, n.z, color);
      const i2 = mesh.vertex(c.x, c.y, c.z, n.x, n.y, n.z, color);
      const i3 = mesh.vertex(d.x, d.y, d.z, n.x, n.y, n.z, color);
      mesh.quad(i0, i1, i2, i3);

      if (twoSided) {
        const j0 = mesh.vertex(a.x, a.y, a.z, -n.x, -n.y, -n.z, color);
        const j1 = mesh.vertex(d.x, d.y, d.z, -n.x, -n.y, -n.z, color);
        const j2 = mesh.vertex(c.x, c.y, c.z, -n.x, -n.y, -n.z, color);
        const j3 = mesh.vertex(b.x, b.y, b.z, -n.x, -n.y, -n.z, color);
        mesh.quad(j0, j1, j2, j3);
      }
    },

    /**
     * Lofts a closed tube along a spine. Each ring gets its own frame built from
     * the local spine tangent, so this works whether the spine runs along a fish
     * (+Z) or up a kelp stalk (+Y).
     *
     * `power` controls the cross-section: 2 is an ellipse, 4+ squares it off,
     * which is what makes a boxfish boxy.
     */
    loft(mesh, spine, halfWidths, halfHeights, ringColors, radialSegments, power, bellyColor, bellyBlend) {
      const ringCount = spine.length;
      if (ringCount < 2) return;

      const base = mesh.count;
      const invPower = 2 / Math.max(0.5, power);
      const tangent = new THREE.Vector3();
      const right = new THREE.Vector3();
      const up = new THREE.Vector3();
      const ref = new THREE.Vector3();
      const offset = new THREE.Vector3();
      const tmp = new THREE.Color();

      const tangentAt = (ring) => {
        const prev = spine[Math.max(0, ring - 1)];
        const next = spine[Math.min(ringCount - 1, ring + 1)];
        return tangent.subVectors(next, prev).normalize();
      };

      for (let ring = 0; ring < ringCount; ring++) {
        const color = ringColors[ring];
        tangentAt(ring);

        // A reference axis that is never parallel to the tangent.
        ref.set(0, 1, 0);
        if (Math.abs(tangent.y) > 0.95) ref.set(0, 0, 1);
        right.crossVectors(ref, tangent).normalize();
        up.crossVectors(tangent, right).normalize();

        for (let seg = 0; seg <= radialSegments; seg++) {
          const theta = 2 * Math.PI * seg / radialSegments;
          const ct = Math.cos(theta), st = Math.sin(theta);
          const sx = Math.sign(ct) * Math.pow(Math.abs(ct), invPower);
          const sy = Math.sign(st) * Math.pow(Math.abs(st), invPower);

          offset.copy(right).multiplyScalar(sx * halfWidths[ring])
            .addScaledVector(up, sy * halfHeights[ring]);

          // Countershading: a light belly fading up into the darker back.
          const bellyMask = Math.max(0, -sy) * bellyBlend;
          tmp.copy(color).lerp(bellyColor, bellyMask);

          const len = offset.length() || 1;
          mesh.vertex(
            spine[ring].x + offset.x, spine[ring].y + offset.y, spine[ring].z + offset.z,
            offset.x / len, offset.y / len, offset.z / len, tmp);
        }
      }

      const stride = radialSegments + 1;
      for (let ring = 0; ring + 1 < ringCount; ring++) {
        for (let seg = 0; seg < radialSegments; seg++) {
          const a = base + ring * stride + seg;
          mesh.quad(a, a + 1, a + stride + 1, a + stride);
        }
      }

      // Caps.
      const startT = tangentAt(0).clone();
      const nose = mesh.vertex(spine[0].x, spine[0].y, spine[0].z, -startT.x, -startT.y, -startT.z, ringColors[0]);
      for (let seg = 0; seg < radialSegments; seg++) mesh.tri(nose, base + seg + 1, base + seg);

      const lastBase = base + (ringCount - 1) * stride;
      const endT = tangentAt(ringCount - 1).clone();
      const last = spine[ringCount - 1];
      const tail = mesh.vertex(last.x, last.y, last.z, endT.x, endT.y, endT.z, ringColors[ringCount - 1]);
      for (let seg = 0; seg < radialSegments; seg++) mesh.tri(tail, lastBase + seg, lastBase + seg + 1);
    }
  };

  SL.MeshData = MeshData;
  SL.Geo = Geo;
})(window.SL);
