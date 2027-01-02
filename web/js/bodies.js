/**
 * Grows a creature body from a species definition.
 *
 * Bodies are built nose-forward along +Z (so Object3D.lookAt points them where
 * they swim) and split into pieces so they can animate without a skeleton: a
 * body, a tail that wags around its pivot, and - for predators - a hinged
 * lower jaw. A serpentine species splits its body further still, into a chain
 * of linked segments a wave can travel down.
 */
(function (SL) {
  'use strict';

  const { MeshData, Geo } = SL;
  const _furOut = new THREE.Vector3(), _furBack = new THREE.Vector3();

  /** Smooth bump peaking at `peak`, falling to zero at both ends. */
  function bump(t, peak, sharpness) {
    const span = t < peak ? Math.max(peak, 1e-4) : Math.max(1 - peak, 1e-4);
    const d = SL.clamp(Math.abs(t - peak) / span, 0, 1);
    return Math.pow(1 - d, sharpness);
  }

  /**
   * The silhouette function: how wide and tall the body is at position t along
   * the spine (0 = nose, 1 = tail root). This is what separates an eel from a
   * boxfish before a single colour is applied.
   */
  function profileAt(profile, t, bellyPosition) {
    t = SL.clamp(t, 0, 1);
    // Hand-built animals still get a databank silhouette from their nearest fish.
    if (profile === 'porpoise' || profile === 'shark' || profile === 'rustjaw') profile = 'torpedo';
    else if (profile === 'turtle' || profile === 'ray') profile = 'disc';
    const peak = SL.clamp(bellyPosition, 0.05, 0.95);
    let w, h;

    switch (profile) {
      case 'torpedo':
        // A real fish's spindle: a rounded head swelling to the deepest point,
        // then a long smooth taper down to a narrow tail stem.
        if (t < peak) {
          const u = t / peak;
          w = Math.pow(Math.sin(Math.PI * 0.5 * u), 0.7);
          h = Math.pow(Math.sin(Math.PI * 0.5 * u), 0.62);
        } else {
          const u = (t - peak) / (1 - peak);
          w = 0.14 + 0.86 * Math.pow(Math.cos(Math.PI * 0.5 * u), 1.25);
          h = 0.16 + 0.84 * Math.pow(Math.cos(Math.PI * 0.5 * u), 1.15);
        }
        break;

      case 'disc':
        // Tall coin. Height stays near maximum across most of the body.
        w = bump(t, peak, 0.9);
        h = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.45);
        break;

      case 'ribbon':
        // Long flat band that barely narrows until the very tail.
        w = bump(t, 0.3, 1.2) * 0.8 + 0.2 * (1 - t);
        h = SL.clamp(1 - Math.pow(t, 3), 0.15, 1) * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(t * 3, 1)));
        break;

      case 'boxy':
        // Blunt brick: near-constant section, abrupt taper at the tail root.
        w = t < 0.7 ? Math.sin(Math.PI * Math.min(t / 0.7, 1) * 0.5 + 0.35) : SL.lerp(0.93, 0.12, (t - 0.7) / 0.3);
        h = w * 1.05;
        break;

      case 'eel':
        // Near-cylindrical over the full length with a rounded snout.
        w = Math.sin(Math.PI * Math.min(t * 4, 1) * 0.5) * SL.lerp(1, 0.25, Math.pow(t, 2.2));
        h = w * 1.15;
        break;

      case 'diamond':
        // Angular: straight ramp up to sharp shoulders, straight ramp down.
        w = t < peak ? t / peak : 1 - (t - peak) / (1 - peak);
        h = Math.pow(Math.max(w, 0), 0.7);
        w = Math.pow(Math.max(w, 0), 0.9);
        break;

      case 'arrow':
        // Needle nose flaring hard into broad shoulders, then a slow taper.
        w = t <= peak ? Math.pow(t / peak, 1.8) : Math.pow(1 - (t - peak) / (1 - peak), 0.55);
        h = w * 0.95;
        break;

      case 'triangle':
        // A triangle seen side on: a sharp point at the nose, straight edges
        // opening out to the full height at the back, then a quick step down
        // to the tail. Flat, like a blade on its edge.
        h = t <= peak ? t / peak : SL.lerp(1, 0.18, (t - peak) / (1 - peak));
        w = t <= peak ? 0.3 + 0.7 * (t / peak) : SL.lerp(1, 0.25, (t - peak) / (1 - peak));
        break;

      case 'shrimp':
        // A crustacean: heavy head and thorax, a narrowing abdomen, then a
        // slight flare where the tail fan attaches.
        if (t < 0.45) {
          w = 0.35 + 0.65 * Math.sin(Math.PI * 0.5 * (t / 0.45));
        } else if (t < 0.85) {
          w = SL.lerp(1, 0.42, (t - 0.45) / 0.4);
        } else {
          w = SL.lerp(0.42, 0.6, (t - 0.85) / 0.15);
        }
        h = w * 1.25;
        break;

      case 'bulb':
      default:
        // Fat round head with a thin whip of a tail.
        w = t < peak ? Math.sin(Math.PI * 0.5 * t / peak) : Math.pow(1 - (t - peak) / (1 - peak), 1.6);
        h = w;
        break;
    }

    return { w: SL.clamp(w, 0.02, 1), h: SL.clamp(h, 0.02, 1) };
  }

  /**
   * A starfish, which shares nothing with a fish but the colours.
   *
   * Built lying flat, centred on its middle with its underside at y = 0, so it
   * can be set straight down on the sand: five tapering arms lofted out from
   * the centre with their tips curled up a little, a low dome where they meet,
   * and a row of pale bumps down the top of each arm. One rigid piece, no tail
   * and no jaw - it has neither.
   */
  function buildStar(species) {
    const S = species.shape;
    const length = Math.max(0.05, S.length);
    const reach = length * 0.5;
    const thick = length * S.height;
    const arms = Math.max(3, Math.round(S.arms || 5));
    const body = new MeshData();
    const rings = SL.clamp(S.spineSegments || 7, 4, 16);

    for (let a = 0; a < arms; a++) {
      const angle = (a / arms) * Math.PI * 2;
      const dx = Math.sin(angle), dz = Math.cos(angle);

      const spine = [], widths = [], heights = [], colours = [];
      for (let r = 0; r < rings; r++) {
        const t = r / (rings - 1);
        const half = thick * SL.lerp(1, 0.35, t);
        // Tips lift off the sand, the way a living one's do.
        spine.push(new THREE.Vector3(dx * t * reach, half + Math.pow(t, 3) * thick * 1.4, dz * t * reach));
        widths.push(reach * S.armWidth * SL.lerp(1, 0.2, Math.pow(t, 0.85)));
        heights.push(half);
        colours.push(species.backColor.clone().lerp(species.bellyColor, t * 0.25));
      }
      Geo.loft(body, spine, widths, heights, colours, S.radialSegments || 8, 2.4,
        species.bellyColor, 0.9);

      // The bumps down the back of the arm.
      for (let k = 1; k <= 3; k++) {
        const t = k / 4.2;
        const half = thick * SL.lerp(1, 0.35, t);
        Geo.sphere(body, dx * t * reach, half * 1.9 + Math.pow(t, 3) * thick * 1.4, dz * t * reach,
          reach * 0.04 * (1.25 - t), 6, species.finColor);
      }
    }

    // A low dome over the middle, where the arms meet.
    const dome = new MeshData();
    Geo.sphere(dome, 0, 0, 0, reach * S.discRadius, 10, species.backColor);
    body.append(dome, new THREE.Matrix4().makeTranslation(0, thick, 0)
      .multiply(new THREE.Matrix4().makeScale(1, (thick * 1.1) / (reach * S.discRadius), 1)));
    Geo.sphere(body, 0, thick * 2.05, 0, reach * 0.05, 6, species.finColor);

    body.computeNormals();
    const geometry = body.toGeometry();
    return {
      body: geometry,
      segments: [{ geometry, span: 0 }],
      rootOffset: new THREE.Vector3(0, 0, 0),
      tailSegment: 0,
      jawSegment: 0,
      tail: new MeshData().toGeometry(),
      jaw: null,
      tailPivot: new THREE.Vector3(),
      jawPivot: null,
      length,
      radius: reach
    };
  }

  /**
   * The shape of a seahorse, in fractions of its height, centred on its middle.
   *
   * Shared by the body builder and the databank card, so the animal and its
   * picture are the same animal. y is up and z is forward - the way the snout
   * points. The torso is a stack of rings with a side-to-side half-width `w`
   * and a front-to-back half-depth `d` (seahorses are flat-sided and deep);
   * the tail is a curl of round beads; the head sits on top with the snout
   * running forward off it.
   */
  SL.seahorseLayout = function (S) {
    const belly = S.belly || 1;
    return {
      torso: [
        { y: 0.36, z: -0.05, w: 0.045, d: 0.055 },
        { y: 0.25, z: -0.02, w: 0.068, d: 0.092 },
        { y: 0.10, z: 0.04, w: 0.074 * Math.sqrt(belly), d: 0.105 * belly },
        { y: -0.02, z: 0.02, w: 0.056, d: 0.076 },
        { y: -0.12, z: -0.03, w: 0.040, d: 0.050 }
      ],
      tail: [
        { y: -0.12, z: -0.03, r: 0.040 },
        { y: -0.22, z: -0.07, r: 0.033 },
        { y: -0.31, z: -0.08, r: 0.027 },
        { y: -0.38, z: -0.05, r: 0.021 },
        { y: -0.42, z: 0.00, r: 0.016 },
        { y: -0.42, z: 0.05, r: 0.012 },
        { y: -0.38, z: 0.08, r: 0.009 },
        { y: -0.34, z: 0.065, r: 0.006 },
        { y: -0.33, z: 0.035, r: 0.004 }
      ],
      head: { y: 0.40, z: 0.0, r: 0.075 },
      snoutFrom: { y: 0.385, z: 0.05 },
      snoutTip: { y: 0.37, z: 0.05 + (S.snout || 0.12) },
      // A tube, but a stout one: thin, it reads as a stick held in the mouth.
      snoutRadius: 0.032,
      // The fin on its back, between the belly and the base of the tail.
      fin: { top: 0.12, bottom: -0.05, z: -0.06, reach: 0.075 }
    };
  };

  /**
   * A seahorse: upright, built head-up with the snout pointing forward.
   *
   * Nothing about it lofts like a fish. The torso is one loft down a nearly
   * vertical spine; the tail is a chain of overlapping beads, because a loft
   * round a curl that tight twists itself inside out - and because a
   * seahorse's tail is a chain of bony rings anyway. The fin on its back is
   * the "tail" as far as the animation is concerned: it is the part that
   * flutters, and fluttering it is how a seahorse swims.
   */
  function buildSeahorse(species) {
    const S = species.shape;
    const H = Math.max(0.05, S.length);
    const L = SL.seahorseLayout(S);
    const body = new MeshData();
    const fin = new MeshData();
    const V = (y, z, x) => new THREE.Vector3((x || 0) * H, y * H, z * H);
    const back = species.backColor;
    const pale = species.bellyColor;
    const band = back.clone().multiplyScalar(0.72);

    // --- Torso, with the darker rings real ones have ---------------------------
    const spine = [], widths = [], depths = [], colours = [];
    const steps = 4;
    for (let i = 0; i < L.torso.length - 1; i++) {
      const a = L.torso[i], b = L.torso[i + 1];
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        spine.push(V(SL.lerp(a.y, b.y, t), SL.lerp(a.z, b.z, t)));
        widths.push(SL.lerp(a.w, b.w, t) * H);
        depths.push(SL.lerp(a.d, b.d, t) * H);
        colours.push((spine.length % 3 === 0) ? band : back);
      }
    }
    const last = L.torso[L.torso.length - 1];
    spine.push(V(last.y, last.z)); widths.push(last.w * H); depths.push(last.d * H); colours.push(back);
    Geo.loft(body, spine, widths, depths, colours, S.radialSegments || 10, 2.2, pale, 0.6);

    // --- Tail: beads round the curl -------------------------------------------
    for (let i = 0; i < L.tail.length - 1; i++) {
      const a = L.tail[i], b = L.tail[i + 1];
      const beads = 3;
      for (let k = 0; k < beads; k++) {
        const t = k / beads;
        const r = SL.lerp(a.r, b.r, t);
        Geo.sphere(body, 0, SL.lerp(a.y, b.y, t) * H, SL.lerp(a.z, b.z, t) * H,
          r * H * 1.15, 8, (i + k) % 2 ? back : band);
      }
    }

    // --- Head, snout, crown and eyes ------------------------------------------
    const head = new MeshData();
    Geo.sphere(head, 0, 0, 0, L.head.r * H, 12, back);
    body.append(head, new THREE.Matrix4().makeTranslation(0, L.head.y * H, L.head.z * H)
      .multiply(new THREE.Matrix4().makeScale(0.75, 0.9, 1.15)));

    const sr = L.snoutRadius * H;
    Geo.loft(body,
      [V(L.snoutFrom.y, L.snoutFrom.z), V((L.snoutFrom.y + L.snoutTip.y) / 2, (L.snoutFrom.z + L.snoutTip.z) / 2),
        V(L.snoutTip.y, L.snoutTip.z)],
      [sr * 0.9, sr * 0.6, sr * 0.75], [sr, sr * 0.65, sr * 0.8],
      [back, back, band], 8, 2, pale, 0.4);

    // The coronet: a little crown of points on top of the head.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      Geo.cone(body, Math.cos(a) * 0.02 * H, (L.head.y + 0.055) * H, (L.head.z - 0.01 + Math.sin(a) * 0.02) * H,
        0.012 * H, 0.05 * H, 5, back, pale);
    }

    const eyeR = (S.eyeSize || 0.028) * H;
    for (const side of [1, -1]) {
      const ex = side * L.head.r * 0.72 * H;
      const ey = (L.head.y + 0.01) * H;
      const ez = (L.head.z + 0.03) * H;
      Geo.sphere(body, ex, ey, ez, eyeR * 1.35, 8, pale);
      Geo.sphere(body, ex + side * eyeR * 0.5, ey, ez, eyeR, 8, species.eyeColor);
    }

    // Small fins behind the head, one each side.
    for (const side of [1, -1]) {
      const root = V(0.31, -0.02, side * 0.05);
      Geo.thickFin(body, root, V(0.27, -0.03, side * 0.05),
        V(0.30, -0.08, side * 0.11), species.finColor);
    }

    // Pale spots, for the species that have them, and knobs for the knobbly.
    const seeded = (i, k) => SL.hash(i, k, species.id.length * 977 + 13);
    for (let i = 0; i < (S.spots || 0); i++) {
      const ring = L.torso[1 + Math.floor(seeded(i, 1) * 3)];
      const angle = seeded(i, 2) * Math.PI * 2;
      Geo.sphere(body, Math.cos(angle) * ring.w * 0.95 * H, (ring.y + (seeded(i, 3) - 0.5) * 0.1) * H,
        (ring.z + Math.sin(angle) * ring.d * 0.95) * H, 0.011 * H, 6, pale);
    }
    for (let i = 0; i < (S.knobs || 0); i++) {
      const ring = L.torso[Math.floor(seeded(i, 4) * L.torso.length)];
      const angle = seeded(i, 5) * Math.PI * 2;
      Geo.sphere(body, Math.cos(angle) * ring.w * H, ring.y * H,
        (ring.z + Math.sin(angle) * ring.d) * H, 0.022 * H, 6, species.finColor);
    }

    // --- The fin on its back, built round its own pivot -----------------------
    const f = L.fin;
    const finMid = (f.top + f.bottom) / 2;
    const backAt = (y) => {
      // Where the back of the torso is at this height.
      for (let i = 0; i < L.torso.length - 1; i++) {
        const a = L.torso[i], b = L.torso[i + 1];
        if (y <= a.y && y >= b.y) {
          const t = (a.y - y) / (a.y - b.y);
          return SL.lerp(a.z - a.d, b.z - b.d, t);
        }
      }
      return f.z;
    };
    const pivot = V(finMid, backAt(finMid));
    const rootTop = V(f.top, backAt(f.top) + 0.01).sub(pivot);
    const rootBottom = V(f.bottom, backAt(f.bottom) + 0.01).sub(pivot);
    Geo.quadPoly(fin, rootTop, rootBottom,
      rootBottom.clone().add(V(-0.01, -f.reach)), rootTop.clone().add(V(0.01, -f.reach * 0.8)),
      species.finColor, true);

    body.computeNormals();
    fin.computeNormals();
    const geometry = body.toGeometry();

    return {
      body: geometry,
      segments: [{ geometry, span: 0 }],
      rootOffset: new THREE.Vector3(0, 0, 0),
      tailSegment: 0,
      jawSegment: 0,
      tail: fin.toGeometry(),
      jaw: null,
      tailPivot: pivot,
      jawPivot: null,
      length: H,
      radius: H * 0.12
    };
  }

  /**
   * The shape of a jellyfish, in metres, centred on its middle.
   *
   * Shared by the body builder, the creature (which stings from these
   * numbers) and the databank card. The bell sits on top and the tentacles
   * hang below it; the whole animal is centred on its own middle, so the
   * capsule the knife and the diver use covers bell and tentacles both.
   */
  SL.jellyLayout = function (S) {
    const bell = S.bell || 0.22;
    const bellHeight = bell * (S.bellHeight || 0.8);
    const tentacleLength = S.tentacleLength || bell * 2;
    const length = bellHeight + tentacleLength;
    const top = length / 2;
    return { bell, bellHeight, tentacleLength, length, top, rim: top - bellHeight, bottom: -length / 2 };
  };

  /**
   * A jellyfish: a bell, tentacles round its rim, and frilled arms under it.
   *
   * The bell is lathed - a profile spun round the vertical - into a dome with
   * a curled-under rim, and it is the body, which pulses. The tentacles and
   * arms are the "tail" as far as the animation is concerned: one mesh hung
   * from the middle of the rim that sways behind the bell. A rainbow species
   * gets its colours from hue round the bell and down it instead of one coat.
   */
  function buildJelly(species) {
    const S = species.shape;
    const J = SL.jellyLayout(S);
    const body = new MeshData();
    const tail = new MeshData();
    const segments = 18;
    const hue = (u, v) => new THREE.Color().setHSL((u + v * 0.35) % 1, 0.85, 0.62);

    // --- The bell -------------------------------------------------------------
    // (radius, height) up the profile from the rim to the crown, as fractions.
    const profile = [
      [0.86, -0.08], [0.98, 0.04], [1.0, 0.22], [0.94, 0.46],
      [0.80, 0.68], [0.58, 0.86], [0.30, 0.97], [0.0, 1.0]
    ];
    const base = body.count;
    for (let r = 0; r < profile.length; r++) {
      const [pr, py] = profile[r];
      for (let k = 0; k <= segments; k++) {
        const a = (k / segments) * Math.PI * 2;
        const colour = species.rainbow
          ? hue(k / segments, r / profile.length)
          : species.backColor.clone().lerp(species.bellyColor, 1 - r / (profile.length - 1));
        body.vertex(Math.cos(a) * pr * J.bell, J.rim + py * J.bellHeight, Math.sin(a) * pr * J.bell,
          0, 1, 0, colour);
      }
    }
    for (let r = 0; r < profile.length - 1; r++) {
      for (let k = 0; k < segments; k++) {
        const a = base + r * (segments + 1) + k;
        const b = a + segments + 1;
        body.quad(a, b, b + 1, a + 1);
      }
    }

    // Inside the bell, the four pale rings a moon jelly is known by.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      Geo.sphere(body, Math.cos(a) * J.bell * 0.3, J.rim + J.bellHeight * 0.45, Math.sin(a) * J.bell * 0.3,
        J.bell * 0.13, 6, species.finColor);
    }

    // --- Tentacles and arms, round their own pivot under the bell -------------
    const pivotY = J.rim;
    const count = S.tentacles || 12;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const rootR = J.bell * 0.92;
      const spine = [], widths = [], colours = [];
      // Enough rings that a long tentacle curls rather than kinks.
      const rings = SL.clamp(Math.round(J.tentacleLength / J.bell * 2.5), 6, 22);
      for (let k = 0; k < rings; k++) {
        const t = k / (rings - 1);
        // A slow curl, so they hang like something in water, not like string.
        const sway = Math.sin(t * Math.PI * 1.5 + i) * J.bell * 0.12 * t;
        const r = rootR * SL.lerp(1, 0.75, t);
        spine.push(new THREE.Vector3(Math.cos(a) * r + Math.cos(a + 1.6) * sway,
          -t * J.tentacleLength, Math.sin(a) * r + Math.sin(a + 1.6) * sway));
        widths.push(J.bell * 0.022 * SL.lerp(1, 0.35, t));
        colours.push(species.rainbow ? hue(i / count, t) : species.finColor);
      }
      Geo.loft(tail, spine, widths, widths, colours, 4, 2, colours[0], 0);
    }

    // Four frilled arms from the middle, shorter and broader than the tentacles.
    const arms = S.oralArms === undefined ? 4 : S.oralArms;
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * Math.PI * 2 + 0.4;
      const spine = [], w = [], h = [], colours = [];
      const rings = 6;
      for (let k = 0; k < rings; k++) {
        const t = k / (rings - 1);
        const frill = Math.sin(t * Math.PI * 3 + i) * J.bell * 0.06;
        spine.push(new THREE.Vector3(Math.cos(a) * (J.bell * 0.12 + frill), -t * J.tentacleLength * 0.55,
          Math.sin(a) * (J.bell * 0.12 + frill)));
        w.push(J.bell * 0.09 * SL.lerp(1, 0.4, t));
        h.push(J.bell * 0.025);
        colours.push(species.rainbow ? hue(i / arms + 0.5, t) : species.bellyColor);
      }
      Geo.loft(tail, spine, w, h, colours, 6, 2, colours[0], 0);
    }

    body.computeNormals();
    tail.computeNormals();
    const geometry = body.toGeometry();
    return {
      body: geometry,
      segments: [{ geometry, span: 0 }],
      rootOffset: new THREE.Vector3(0, 0, 0),
      tailSegment: 0,
      jawSegment: 0,
      tail: tail.toGeometry(),
      jaw: null,
      tailPivot: new THREE.Vector3(0, pivotY, 0),
      jawPivot: null,
      length: J.length,
      radius: J.bell
    };
  }

  /**
   * The shape of a squid or an octopus, in metres along its length.
   *
   * Both swim mantle first, so the mantle is the "nose" at +Z and the arms
   * trail behind as the tail. `mantle` is the share of the length that is
   * mantle; the rest, behind a short head, is arms.
   */
  SL.cephLayout = function (S) {
    const L = S.length;
    const top = L / 2;
    const mantle = L * (S.mantle || 0.45);
    const head = top - mantle;
    const radius = L * (S.width || 0.08);
    return { length: L, top, head, radius, armLength: head + L / 2, bottom: -L / 2 };
  };

  /**
   * A squid (profile 'squid') or an octopus (profile 'octopus').
   *
   * The mantle is lofted along the spine - a long cone with two fins at its
   * tip for a squid, a soft round bag for an octopus - then a head with an
   * eye either side. The arms hang from the head as one mesh, and that is the
   * tail as far as the animation goes: it sways behind as the animal swims.
   */
  function buildCephalopod(species) {
    const S = species.shape;
    const C = SL.cephLayout(S);
    const octo = species.profile === 'octopus';
    const body = new MeshData();
    const tail = new MeshData();

    // --- The mantle, tip to head ------------------------------------------------
    const spine = [], w = [], h = [], colours = [];
    const rings = 16;
    for (let i = 0; i <= rings; i++) {
      const t = i / rings;                       // 0 at the tip, 1 at the head
      const z = SL.lerp(C.top, C.head - C.radius * 0.6, t);
      let r;
      if (octo) {
        r = Math.pow(Math.sin(Math.PI * SL.lerp(0.04, 0.82, t)), 0.6);
      } else {
        r = t < 0.75 ? SL.lerp(0.12, 1, Math.pow(t / 0.75, 0.7)) : SL.lerp(1, 0.78, (t - 0.75) / 0.25);
      }
      spine.push(new THREE.Vector3(0, octo ? Math.sin(t * Math.PI) * C.radius * 0.35 : 0, z));
      w.push(C.radius * Math.max(r, 0.08));
      h.push(C.radius * Math.max(r, 0.08) * (octo ? 1.08 : 1));
      colours.push(species.backColor.clone().lerp(species.bellyColor, t * 0.5));
    }
    Geo.loft(body, spine, w, h, colours, S.radialSegments || 12, 2, species.bellyColor, 0.45);

    // Spots, for the ones that have them: rings on an octopus, dots on a squid.
    const spots = S.spots || 0;
    for (let i = 0; i < spots; i++) {
      const t = 0.15 + ((i * 0.618) % 1) * 0.7;
      const a = i * 2.399;
      const z = SL.lerp(C.top, C.head, t);
      const r = C.radius * (octo ? Math.pow(Math.sin(Math.PI * SL.lerp(0.04, 0.82, t)), 0.6) : SL.lerp(0.3, 1, t)) * 1.0;
      Geo.sphere(body, Math.cos(a) * r, Math.sin(a) * r * (Math.sin(a) > -0.2 ? 1 : 0.6), z,
        C.radius * (S.spotSize || 0.12), 6, species.finColor);
    }

    // Fins at the tip of a squid's mantle: a diamond either side.
    if (!octo && S.fins !== 0) {
      const finLen = C.length * (S.fins || 0.14);
      const finW = C.radius * 1.6 * (S.finWidth || 1);
      for (const side of [1, -1]) {
        Geo.thickFin(body, new THREE.Vector3(side * C.radius * 0.15, 0, C.top - finLen * 0.05),
          new THREE.Vector3(side * finW, 0, C.top - finLen * 0.55),
          new THREE.Vector3(side * C.radius * 0.4, 0, C.top - finLen), species.finColor);
      }
    }

    // The head, and its eyes.
    const headR = C.radius * (octo ? 0.62 : 0.72);
    Geo.sphere(body, 0, 0, C.head - C.radius * 0.3, headR, 10, species.backColor.clone().lerp(species.bellyColor, 0.4));
    const eye = C.radius * (S.eyeSize || 0.32);
    for (const side of [1, -1]) {
      Geo.sphere(body, side * headR * 0.85, headR * 0.25, C.head - C.radius * 0.3, eye, 8, new THREE.Color(0.92, 0.88, 0.70));
      Geo.sphere(body, side * (headR * 0.85 + eye * 0.55), headR * 0.25, C.head - C.radius * 0.3, eye * 0.6, 6, species.eyeColor);
    }

    // --- The arms, from their own pivot under the head ----------------------------
    const pivotZ = C.head - C.radius * 0.7;
    const arms = S.arms || 8;
    const reach = C.armLength - C.radius * 0.7;
    const armW = C.radius * (octo ? 0.26 : 0.16);
    const lay = (count, length, width, root, curl, club, colour) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + 0.2;
        const pts = [], ws = [], cs = [];
        const n = SL.clamp(Math.round(length / width * 0.8), 8, 22);
        for (let k = 0; k < n; k++) {
          const t = k / (n - 1);
          // Splayed out a little from the head, then trailing, with a curl at the end.
          const spread = root * (1 + Math.sin(t * Math.PI) * (octo ? 0.9 : 0.35));
          const swirl = Math.sin(t * Math.PI * 1.4 + i * 1.3) * curl * t;
          pts.push(new THREE.Vector3(Math.cos(a) * spread + Math.cos(a + 1.6) * swirl,
            Math.sin(a) * spread + Math.sin(a + 1.6) * swirl, -t * length));
          let ww = width * SL.lerp(1, 0.18, Math.pow(t, 0.8));
          if (club && t > 0.82) ww = width * 0.7;
          ws.push(ww);
          cs.push(colour.clone().lerp(species.bellyColor, t * 0.4));
        }
        Geo.loft(tail, pts, ws, ws, cs, 5, 2, species.bellyColor, octo ? 0.5 : 0.2);
      }
    };
    lay(arms, reach * (octo ? 1 : 0.6), armW, C.radius * 0.35, C.radius * (octo ? 0.8 : 0.3), false, species.finColor);
    // A squid's two feeding tentacles: longer, thinner, with clubs on the end.
    if (!octo) lay(2, reach, armW * 0.6, C.radius * 0.15, C.radius * 0.2, true, species.finColor);

    body.computeNormals();
    tail.computeNormals();
    const geometry = body.toGeometry();
    return {
      body: geometry,
      segments: [{ geometry, span: 0 }],
      rootOffset: new THREE.Vector3(0, 0, 0),
      tailSegment: 0,
      jawSegment: 0,
      tail: tail.toGeometry(),
      jaw: null,
      tailPivot: new THREE.Vector3(0, 0, pivotZ),
      jawPivot: null,
      length: C.length,
      radius: C.radius
    };
  }

  /** Builds the three geometries and the pivots that animate them. */
  /**
   * A lizard: a real one, not a fish with legs. A head with a snout and a jaw,
   * a neck, a rounded body, a long tail that tapers to a point, and four legs
   * that sprawl out to the side, bend at the elbow and knee, and end in little
   * hands and feet with toes spread on the ground. Built facing +z, centred
   * on its middle, standing with its feet on y = -0.1 of its length - which
   * is where the walking code puts the ground for a lizard.
   */
  function buildLizard(species) {
    const S = species.shape;
    const L = Math.max(0.2, S.length);
    const body = new MeshData();
    const tailMesh = new MeshData();
    const jawMesh = new MeshData();
    const V = (x, y, z) => new THREE.Vector3(x * L, y * L, z * L);
    const back = species.backColor, belly = species.bellyColor;
    const dark = back.clone().multiplyScalar(0.7);
    const radial = 12;

    // --- Head, neck and body: one smooth loft, snout to hips ------------------
    // [z, half width, half height, centre height]
    const trunk = [
      [0.50, 0.010, 0.008, 0.010], [0.48, 0.030, 0.022, 0.012], [0.45, 0.045, 0.034, 0.016],
      [0.41, 0.054, 0.040, 0.020], [0.37, 0.048, 0.036, 0.018], [0.33, 0.044, 0.034, 0.012],
      [0.28, 0.070, 0.050, 0.008], [0.20, 0.096, 0.064, 0.006], [0.12, 0.104, 0.068, 0.004],
      [0.04, 0.092, 0.060, 0.002], [-0.02, 0.070, 0.050, 0.000]
    ];
    // A crocodile's head instead: a long flat snout, the skull rising behind
    // it to the bumps the eyes sit in, and the whole animal lower and flatter.
    const croc = !!S.croc;
    if (croc) {
      trunk.splice(0, 6,
        [0.53, 0.014, 0.010, 0.002], [0.515, 0.026, 0.014, 0.004], [0.48, 0.026, 0.015, 0.005],
        [0.44, 0.030, 0.018, 0.007], [0.40, 0.040, 0.026, 0.012], [0.36, 0.054, 0.036, 0.016],
        [0.32, 0.058, 0.040, 0.012]);
    }
    const flat = croc ? 0.78 : 1;
    const spine = [], ws = [], hs = [], cs = [];
    // Chunkier than a salamander: a lizard is heavy through the middle.
    for (const [z, w, h, y] of trunk) {
      const mid = z < 0.3 ? 1.22 : 1.08;
      spine.push(V(0, y, z)); ws.push(w * L * mid); hs.push(h * L * mid * 0.95 * (z < 0.33 ? flat : 1)); cs.push(back);
    }
    Geo.loft(body, spine, ws, hs, cs, radial, 2.1, belly, 0.55);

    // --- The tail, its own piece so it can swing -----------------------------
    const tailPivot = V(0, 0, -0.02);
    const tSpine = [], tw = [], th = [], tc = [];
    const tailSteps = 12;
    for (let i = 0; i <= tailSteps; i++) {
      const t = i / tailSteps;
      tSpine.push(V(0, -0.004 * t - 0.03 * t * t, -t * 0.48));
      const r = SL.lerp(0.07, 0.006, Math.pow(t, 0.8));
      // A crocodile's tail is flattened side to side, a paddle, and banded.
      tw.push(r * L * (croc ? 0.7 : 1)); th.push(r * (croc ? 1.15 : 0.8) * L);
      tc.push(croc ? (i % 2 === 1 ? dark.clone().multiplyScalar(0.7) : back) : (i % 3 === 0 ? dark : back));
    }
    Geo.loft(tailMesh, tSpine, tw, th, tc, 10, 2.1, belly, 0.5);

    // --- Legs: shoulder, elbow, wrist - then a hand with four toes ------------
    const limb = (root, elbow, foot, thick, mesh) => {
      Geo.loft(mesh, [root, elbow], [thick, thick * 0.8], [thick, thick * 0.8], [back, back], 8, 2, belly, 0.3);
      Geo.loft(mesh, [elbow, foot], [thick * 0.8, thick * 0.5], [thick * 0.8, thick * 0.5], [back, dark], 8, 2, belly, 0.3);
      // The hand, flat on the ground, and its toes spread out ahead and to the side.
      Geo.sphere(mesh, foot.x, foot.y, foot.z, thick * 0.75, 7, dark);
      const out = Math.sign(foot.x);
      for (let k = 0; k < 4; k++) {
        const spread = (k - 1.5) * 0.42 + out * 0.35;
        const dir = new THREE.Vector3(Math.sin(spread) * out * 0.6 + out * 0.2, 0, Math.cos(spread)).normalize();
        const toe = new MeshData();
        Geo.cone(toe, 0, 0, 0, thick * 0.22, thick * 1.6, 5, dark, back);
        const m = new THREE.Matrix4().makeRotationFromQuaternion(
          new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir))
          .setPosition(foot.x, foot.y - thick * 0.2, foot.z);
        mesh.append(toe, m);
      }
    };
    const legT = L * 0.026;
    // Sprawled the way a lizard stands: the upper leg out sideways from the
    // body, bent at the elbow, and the lower leg down to a hand set wide - so
    // it stands low, belly near the ground, not up on stilts.
    const foot = -0.098;
    for (const side of [1, -1]) {
      limb(V(side * 0.08, -0.02, 0.25), V(side * 0.17, -0.005, 0.27), V(side * 0.22, foot, 0.32), legT * 1.15, body);
      limb(V(side * 0.09, -0.02, 0.03), V(side * 0.19, 0.0, 0.04), V(side * 0.25, foot, -0.03), legT * 1.4, body);
    }

    // --- Eyes, high on the head, with a glint -------------------------------
    const eyeR = L * 0.013 * (S.lizardEye || 1);
    for (const side of [1, -1]) {
      const ex = side * (croc ? 0.03 : 0.042) * L, ey = (croc ? 0.04 : 0.036) * L, ez = (croc ? 0.365 : 0.43) * L;
      // On a crocodile the eye sits up in a raised bony socket.
      if (croc) Geo.sphere(body, ex, ey - eyeR * 0.6, ez, eyeR * 1.8, 8, back);
      Geo.sphere(body, ex, ey, ez, eyeR * 1.35, 8, belly.clone().lerp(new THREE.Color(1, 1, 1), 0.3));
      Geo.sphere(body, ex + side * eyeR * 0.4, ey, ez + eyeR * 0.2, eyeR, 8, species.eyeColor);
      Geo.sphere(body, ex + side * eyeR * 0.9, ey + eyeR * 0.45, ez + eyeR * 0.5, eyeR * 0.3, 5, new THREE.Color(1, 1, 1));
    }
    // Nostrils.
    if (croc) {
      // A raised knob at the snout's tip carries the nostrils.
      Geo.sphere(body, 0, 0.014 * L, 0.515 * L, L * 0.012, 7, back);
      for (const side of [1, -1]) Geo.sphere(body, side * 0.006 * L, 0.024 * L, 0.52 * L, L * 0.0035, 5, dark.clone().multiplyScalar(0.4));
      // Interlocking teeth showing all along the closed mouth.
      const ivory = new THREE.Color(0.94, 0.90, 0.76);
      for (const side of [1, -1]) {
        for (let i = 0; i < 11; i++) {
          const z = SL.lerp(0.51, 0.35, i / 10);
          const w = z > 0.44 ? 0.027 : SL.lerp(0.03, 0.052, (0.44 - z) / 0.09);
          const t = new MeshData();
          Geo.cone(t, 0, 0, 0, L * 0.0035, L * (i % 3 === 0 ? 0.016 : 0.01), 4, ivory, ivory);
          // Upper teeth point down, every other one a lower tooth pointing up.
          const up = i % 2 === 1;
          const m = new THREE.Matrix4().makeRotationX(up ? 0 : Math.PI)
            .setPosition(side * w * L, (up ? -0.014 : -0.002) * L, z * L);
          body.append(t, m);
        }
      }
    } else {
      for (const side of [1, -1]) Geo.sphere(body, side * 0.012 * L, 0.02 * L, 0.494 * L, L * 0.004, 5, dark.clone().multiplyScalar(0.5));
    }

    // --- Armour: rows of bony scutes, for the crocodile ------------------------
    if (croc) {
      const scute = back.clone().multiplyScalar(0.8);
      for (let i = 0; i < 16; i++) {
        const z = SL.lerp(0.30, -0.01, i / 15);
        for (const x of [-0.034, -0.012, 0.012, 0.034]) {
          const ridge = Math.abs(x) > 0.02 ? 1.4 : 1;
          Geo.cone(body, x * L * (z < 0.25 ? 1.3 : 1), 0.058 * L * (z < 0.25 ? 1 : 0.9) * flat + 0.008 * L, z * L,
            L * 0.008, L * 0.012 * ridge, 4, scute, back);
        }
      }
      // A double crest of scutes down the tail, merging to one.
      for (let i = 0; i < 14; i++) {
        const t = i / 13, tz = -t * 0.48;
        const r = SL.lerp(0.07, 0.006, Math.pow(t, 0.8)) * 1.15;
        const y = -0.004 * t - 0.03 * t * t + r;
        for (const x of t < 0.55 ? [-0.012, 0.012] : [0]) {
          Geo.cone(tailMesh, x * L, y * L, tz * L, L * 0.008, L * 0.022 * (1 - t * 0.5), 4, scute, back);
        }
      }
    }

    // --- Spines down the back, and markings ---------------------------------
    const spikes = croc ? 0 : (S.backSpikes || 0);
    for (let i = 0; i < spikes; i++) {
      const z = SL.lerp(0.33, -0.3, i / Math.max(1, spikes - 1));
      const onTail = z < -0.02;
      const tz = z + 0.02;
      const h = onTail ? 0.068 * (1 + tz / 0.5) : 0.064;
      const y = onTail ? -0.004 * (-tz / 0.48) : 0.06;
      Geo.cone(onTail ? tailMesh : body, 0, (onTail ? y + h * 0.45 : y) * L, z * L,
        L * 0.012, L * 0.03, 5, back, species.finColor);
    }
    const spots = S.spots || 0;
    const spotColor = species.spotColor || dark;
    for (let i = 0; i < spots; i++) {
      const a = i * 2.39996;
      const z = SL.lerp(0.3, -0.01, (i + 0.5) / spots);
      const x = Math.sin(a) * 0.07, y = 0.05 + Math.cos(a) * 0.012;
      Geo.sphere(body, x * L, y * L, z * L, L * (S.spotSize || 0.02) * 0.5, 5, spotColor);
    }

    // --- The lower jaw, hinged under the eyes --------------------------------
    const jawPivot = V(0, -0.006, croc ? 0.33 : 0.37);
    if (croc) {
      Geo.loft(jawMesh, [V(0, -0.010, 0.0), V(0, -0.012, 0.09), V(0, -0.010, 0.17), V(0, -0.008, 0.195)],
        [0.05 * L, 0.03 * L, 0.024 * L, 0.012 * L], [0.012 * L, 0.009 * L, 0.008 * L, 0.006 * L],
        [belly, belly, belly, belly], 8, 2, belly, 0);
    } else {
      Geo.loft(jawMesh, [V(0, -0.012, 0.0), V(0, -0.016, 0.07), V(0, -0.01, 0.125)],
        [0.04 * L, 0.034 * L, 0.012 * L], [0.014 * L, 0.012 * L, 0.006 * L], [belly, belly, belly], 8, 2, belly, 0);
    }

    body.computeNormals();
    tailMesh.computeNormals();
    jawMesh.computeNormals();
    const geometry = body.toGeometry();
    // The tail mesh was built where it sits; the creature hangs it on its pivot.
    const tailCentred = new MeshData();
    tailCentred.append(tailMesh, new THREE.Matrix4().makeTranslation(-tailPivot.x, -tailPivot.y, -tailPivot.z));
    return {
      body: geometry,
      segments: [{ geometry, span: 0 }],
      rootOffset: new THREE.Vector3(0, 0, 0),
      tailSegment: 0,
      jawSegment: 0,
      tail: tailCentred.toGeometry(),
      jaw: jawMesh.toGeometry(),
      teeth: null,
      tailPivot,
      jawPivot,
      length: L,
      radius: L * 0.09
    };
  }

  /**
   * A whale: a real one, not a fish with a big head. A long smooth body with a
   * rounded head, a pale grooved throat, a lower jaw that drops open, long
   * flippers, a small hooked fin far down the back, and a narrow tail stock
   * ending in flat flukes that beat up and down, not side to side. Built
   * facing +z, centred on its middle.
   */
  function buildWhale(species) {
    const S = species.shape;
    const L = Math.max(1, S.length);
    const body = new MeshData();
    const tailMesh = new MeshData();
    const jawMesh = new MeshData();
    const V = (x, y, z) => new THREE.Vector3(x * L, y * L, z * L);
    const back = species.backColor, belly = species.bellyColor, fin = species.finColor;
    const dark = back.clone().multiplyScalar(0.45);

    // --- Head and body: [z, half width, half height, centre height] ----------
    const trunk = [
      [0.500, 0.020, 0.016, 0.004], [0.485, 0.052, 0.040, 0.008], [0.455, 0.076, 0.062, 0.012],
      [0.410, 0.094, 0.080, 0.014], [0.340, 0.110, 0.098, 0.012], [0.250, 0.120, 0.108, 0.010],
      [0.140, 0.118, 0.106, 0.008], [0.030, 0.104, 0.094, 0.008], [-0.070, 0.084, 0.078, 0.010],
      [-0.150, 0.062, 0.062, 0.012], [-0.200, 0.050, 0.054, 0.012]
    ];
    const spine = [], ws = [], hs = [], cs = [];
    for (const [z, w, h, y] of trunk) {
      spine.push(V(0, y, z)); ws.push(w * L); hs.push(h * L);
      cs.push(back.clone().lerp(dark, SL.clamp((0.3 - z) * 0.4, 0, 0.25)));
    }
    Geo.loft(body, spine, ws, hs, cs, 18, 2.2, belly, 0.8);

    /** A point on the skin at height-angle a (0 = straight down) at z. */
    const at = (z, a, lift) => {
      let i = 0;
      while (i < trunk.length - 2 && trunk[i + 1][0] > z) i++;
      const k = SL.clamp((trunk[i][0] - z) / (trunk[i][0] - trunk[i + 1][0]), 0, 1);
      const w = SL.lerp(trunk[i][1], trunk[i + 1][1], k), h = SL.lerp(trunk[i][2], trunk[i + 1][2], k);
      const y = SL.lerp(trunk[i][3], trunk[i + 1][3], k);
      const m = 1 + (lift || 0.012);
      return V(Math.sin(a) * w * m, y - Math.cos(a) * h * m, z);
    };

    // --- Throat grooves: dark pleats down the pale throat --------------------
    const groove = belly.clone().multiplyScalar(0.62);
    for (let g = -5; g <= 5; g++) {
      const a = g * 0.17, d = 0.018;
      const zs = [0.46, 0.40, 0.33, 0.26, 0.19, 0.12, 0.06];
      for (let i = 0; i < zs.length - 1; i++) {
        Geo.quadPoly(body, at(zs[i], a - d), at(zs[i + 1], a - d), at(zs[i + 1], a + d), at(zs[i], a + d), groove, true);
      }
    }

    // --- The mouth: a long seam curving back under the eye -------------------
    for (const side of [1, -1]) {
      const zs = [0.49, 0.45, 0.40, 0.34, 0.29];
      const as = [0.5, 0.95, 1.12, 1.2, 1.25];
      for (let i = 0; i < zs.length - 1; i++) {
        Geo.quadPoly(body, at(zs[i], side * as[i]), at(zs[i + 1], side * as[i + 1]),
          at(zs[i + 1], side * (as[i + 1] - 0.05)), at(zs[i], side * (as[i] - 0.05)), dark, true);
      }
    }

    // --- Eyes, small and low, just behind the corner of the mouth ------------
    const eyeR = L * (S.whaleEye || 0.009);
    const eyes = [];
    for (const side of [1, -1]) {
      const e = at(0.275, side * 1.42, 0);
      eyes.push(e.clone().add(V(side * (S.whaleEye || 0.009) * 0.5, 0, 0)));
      Geo.sphere(body, e.x * 0.99, e.y, e.z, eyeR * 1.6, 8, belly.clone().lerp(new THREE.Color(1, 1, 1), 0.3));
      Geo.sphere(body, e.x + side * eyeR * 0.5, e.y, e.z + eyeR * 0.2, eyeR, 8, species.eyeColor);
      Geo.sphere(body, e.x + side * eyeR * 1.1, e.y + eyeR * 0.45, e.z + eyeR * 0.6, eyeR * 0.3, 5, new THREE.Color(1, 1, 1));
    }

    // --- Blowholes on top of the head -----------------------------------------
    for (const side of [1, -1]) {
      const b = at(0.36, Math.PI - side * 0.07, 0);
      Geo.sphere(body, b.x, b.y, b.z, L * 0.008, 6, dark.clone().multiplyScalar(0.4));
    }

    // --- Fur, for a whale of the cold: thousands of short shaggy tufts --------
    // Lying back along the body the way wet fur does, in a few shades of
    // white and pale grey so it reads as a coat rather than a smooth skin.
    // A white animal keeps a white coat: only the faintest shading in it.
    const white = back.r + back.g + back.b > 2.5;
    const shades = white
      ? [back, back.clone().multiplyScalar(0.95), belly, back.clone().lerp(new THREE.Color(1, 1, 1), 0.5)]
      : [back, back.clone().multiplyScalar(0.86), belly, back.clone().lerp(new THREE.Color(0.66, 0.70, 0.74), 0.35)];
    const furTuft = (mesh, root, outX, outY, len, i) => {
      _furOut.set(outX, outY, 0).normalize();
      Geo.furTuft(mesh, root, _furOut, _furBack.set(0, 0, -1), len, L * 0.0028,
        shades[i % shades.length], shades[(i + 2) % shades.length], i, 2);
    };
    if (S.fur) {
      for (let i = 0; i < S.fur; i++) {
        const z = SL.lerp(0.47, -0.2, (i * 0.618034) % 1);
        const a = ((i * 0.7548777) % 1) * Math.PI * 2;
        const root = at(z, a, -0.03);
        furTuft(body, root, Math.sin(a), -Math.cos(a), L * (0.016 + ((i * 0.37) % 1) * 0.014), i);
      }
    }

    // --- Glassy knobs on the head and back: what gives it its name ------------
    // (A Tempiathan has its own: glowing lava on the Lavaback, ice on the Frostback.)
    const glassC = S.knobColor ? new THREE.Color().fromArray(S.knobColor) : new THREE.Color(0.70, 0.92, 1.0);
    const knobSize = S.knobSize || 1;
    for (let i = 0; i < (S.fur ? 0 : (S.knobs || 26)); i++) {
      const z = SL.lerp(0.44, -0.12, ((i * 0.618034) % 1));
      const a = Math.PI + ((i * 0.7548777 + 0.2) % 1 - 0.5) * 2.6;
      const q = at(z, a, -0.01);
      Geo.sphere(body, q.x, q.y, q.z, L * (0.006 + (i % 3) * 0.002) * knobSize, 6, glassC);
    }

    // --- Flippers: long and narrow, swept back and down ----------------------
    for (const side of [1, -1]) {
      const rf = at(0.24, side * 1.0, -0.05), rb = at(0.15, side * 1.0, -0.05);
      const mid = V(side * 0.24, -0.075, 0.17), tip = V(side * 0.36, -0.12, 0.06);
      const midB = V(side * 0.22, -0.08, 0.11);
      Geo.thickFin(body, rf, mid, rb, fin); Geo.thickFin(body, mid, midB, rb, fin);
      Geo.thickFin(body, mid, tip, midB, fin);
      // A pale leading edge, as a humpback's has.
      Geo.thickFin(body, rf, mid.clone().add(V(0, 0.006, 0.008)), mid, belly);
    }

    // --- A small hooked fin, far down the back --------------------------------
    {
      const f = at(-0.03, Math.PI, -0.05), b = at(-0.12, Math.PI, -0.05);
      Geo.thickFin(body, f, b, V(0, b.y / L + 0.045, -0.125), fin);
    }

    // --- The tail stock and flukes, one piece that beats up and down ----------
    const tailPivot = V(0, 0.012, -0.18);
    {
      const ts = [], tw = [], th = [], tc = [];
      const steps = 8;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        ts.push(V(0, 0.012 - 0.008 * t, SL.lerp(-0.18, -0.43, t)));
        // Flattened side to side towards the end, the way a real tail stock is.
        tw.push(SL.lerp(0.056, 0.012, Math.pow(t, 0.8)) * L);
        th.push(SL.lerp(0.058, 0.026, t) * L);
        tc.push(back.clone().lerp(dark, 0.3));
      }
      Geo.loft(tailMesh, ts, tw, th, tc, 12, 2.1, belly, 0.6);
      if (S.fur) {
        // The tail stock is furred too, thinning out towards the flukes.
        const n = Math.round(S.fur * 0.22);
        for (let i = 0; i < n; i++) {
          const t = Math.pow((i * 0.618034) % 1, 1.3) * 0.9;
          const a = ((i * 0.7548777) % 1) * Math.PI * 2;
          const w = SL.lerp(0.056, 0.012, Math.pow(t, 0.8)) * 0.97, h = SL.lerp(0.058, 0.026, t) * 0.97;
          const root = V(Math.sin(a) * w, 0.012 - 0.008 * t - Math.cos(a) * h, SL.lerp(-0.18, -0.43, t));
          furTuft(tailMesh, root, Math.sin(a), -Math.cos(a), L * (0.012 + ((i * 0.37) % 1) * 0.01) * (1 - t * 0.6), i);
        }
      }
      const y = 0.004;
      const rust = new THREE.Color(0.62, 0.30, 0.12);
      if (S.rustTail) {
        // A rustjaw's tail, whale-sized: a tall forked fin edged in rust, and
        // rusty spines along the top of the stock.
        const r = V(0, y, -0.41), notch = V(0, y, -0.46);
        const upT = V(0, y + 0.16, -0.56), loT = V(0, y - 0.13, -0.55);
        Geo.thickFin(tailMesh, V(0, y + 0.03, -0.38), upT, notch, fin);
        Geo.thickFin(tailMesh, V(0, y - 0.02, -0.38), loT, notch, fin);
        Geo.thickFin(tailMesh, r, upT, upT.clone().add(V(0, 0.012, 0.03)), rust);
        Geo.thickFin(tailMesh, r, loT, loT.clone().add(V(0, -0.012, 0.03)), rust);
        for (const z of [-0.22, -0.27, -0.32, -0.37]) {
          const t = V(0, 0.012 - 0.008 * ((-0.18 - z) / 0.25) + SL.lerp(0.058, 0.026, (-0.18 - z) / 0.25), z);
          Geo.thickFin(tailMesh, t.clone().add(V(0, -0.006, 0.014)), t.clone().add(V(0, -0.006, -0.014)), t.clone().add(V(0, 0.035, -0.022)), rust);
        }
      }
      for (const side of (S.rustTail ? [] : [1, -1])) {
        const root = V(0, y, -0.41), notch = V(0, y, -0.455);
        const tip = V(side * 0.2, y + 0.012, -0.53);
        const lead = V(side * 0.1, y + 0.004, -0.44);
        const trail = V(side * 0.09, y, -0.5);
        Geo.thickFin(tailMesh, root, lead, tip, fin);
        Geo.thickFin(tailMesh, root, tip, trail, fin);
        Geo.thickFin(tailMesh, root, trail, notch, fin);
      }
    }

    // --- The lower jaw: drops open to take a stalker --------------------------
    const jawPivot = V(0, -0.03, 0.29);
    {
      const js = [], jw = [], jh = [], jc = [];
      const rows = [[0.0, 0.098, 0.05, -0.035], [0.06, 0.092, 0.046, -0.04], [0.12, 0.078, 0.04, -0.038],
        [0.17, 0.056, 0.03, -0.03], [0.2, 0.024, 0.016, -0.022]];
      for (const [z, w, h, y] of rows) { js.push(V(0, y, z)); jw.push(w * L); jh.push(h * L); jc.push(belly); }
      if (S.rustJaw) {
        // A rustjaw's mouth, whale-sized: a heavy jaw that juts out past the
        // snout and rusts towards the chin, full of rusty fangs.
        const rust = new THREE.Color(0.62, 0.30, 0.12);
        const big = [[-0.02, 0.104, 0.058, -0.035], [0.07, 0.1, 0.056, -0.044], [0.15, 0.084, 0.048, -0.042],
          [0.22, 0.06, 0.038, -0.032], [0.26, 0.032, 0.024, -0.02], [0.275, 0.01, 0.012, -0.012]];
        js.length = jw.length = jh.length = jc.length = 0;
        big.forEach(([z, w, h, y], i) => { js.push(V(0, y, z)); jw.push(w * L); jh.push(h * L); jc.push(belly.clone().lerp(rust, i / (big.length - 1))); });
      }
      Geo.loft(jawMesh, js, jw, jh, jc, 12, 2.2, belly, 0.9);
      if (S.rustJaw) {
        Geo.quadPoly(jawMesh, V(-0.08, 0.006, 0.0), V(0.08, 0.006, 0.0), V(0.03, 0.002, 0.24), V(-0.03, 0.002, 0.24),
          new THREE.Color(0.22, 0.05, 0.04), true);
        const tooth = new THREE.Color(0.86, 0.62, 0.34), fang = new THREE.Color(0.70, 0.36, 0.14);
        for (let i = 0; i < 12; i++) {
          const z = SL.lerp(0.02, 0.24, i / 11), w = SL.lerp(0.088, 0.03, i / 11), hgt = i > 9 ? 0.07 : 0.04;
          for (const side of [1, -1]) {
            Geo.thickFin(jawMesh, V(side * w, 0.006, z - 0.008), V(side * w, 0.006, z + 0.008), V(side * w * 0.92, hgt, z), i > 9 ? fang : tooth);
          }
        }
        // And a top row in the head, hanging down to meet them.
        for (let i = 0; i < 10; i++) {
          const z = SL.lerp(0.3, 0.46, i / 9), w = SL.lerp(0.09, 0.03, i / 9);
          for (const side of [1, -1]) {
            Geo.thickFin(body, V(side * w, -0.035, z - 0.008), V(side * w, -0.035, z + 0.008), V(side * w * 0.92, -0.07, z), tooth);
          }
        }
      } else {
      // Dark inside, with a fringe of baleen along each side.
      Geo.quadPoly(jawMesh, V(-0.07, 0.006, 0.02), V(0.07, 0.006, 0.02), V(0.03, 0.002, 0.18), V(-0.03, 0.002, 0.18),
        new THREE.Color(0.18, 0.05, 0.06), true);
      const plate = new THREE.Color(0.16, 0.14, 0.12);
      for (let i = 0; i < 10; i++) {
        const z = SL.lerp(0.03, 0.17, i / 9), w = SL.lerp(0.075, 0.035, i / 9);
        for (const side of [1, -1]) {
          Geo.thickFin(jawMesh, V(side * w, 0.006, z - 0.006), V(side * w, 0.006, z + 0.006), V(side * w * 0.95, 0.04, z), plate);
        }
      }
      }
    }

    body.computeNormals();
    tailMesh.computeNormals();
    jawMesh.computeNormals();
    const geometry = body.toGeometry();
    const tailCentred = new MeshData();
    tailCentred.append(tailMesh, new THREE.Matrix4().makeTranslation(-tailPivot.x, -tailPivot.y, -tailPivot.z));
    return {
      body: geometry,
      segments: [{ geometry, span: 0 }],
      rootOffset: new THREE.Vector3(0, 0, 0),
      tailSegment: 0,
      jawSegment: 0,
      tail: tailCentred.toGeometry(),
      jaw: jawMesh.toGeometry(),
      teeth: null,
      tailPivot,
      jawPivot,
      length: L,
      radius: L * 0.12,
      eyes
    };
  }

  /** A squashed sphere: a patch of colour lying on the skin. */
  function patch(mesh, at, rx, ry, rz, colour) {
    const m = new MeshData();
    Geo.sphere(m, 0, 0, 0, 1, 10, colour);
    mesh.append(m, new THREE.Matrix4().makeScale(rx, ry, rz).setPosition(at.x, at.y, at.z));
  }

  /** The pieces every hand-built animal hands back. */
  function finish(body, tailMesh, tailPivot, jawMesh, jawPivot, L, radius, teethMesh, wings) {
    body.computeNormals();
    tailMesh.computeNormals();
    const geometry = body.toGeometry();
    const tailCentred = new MeshData();
    tailCentred.append(tailMesh, new THREE.Matrix4().makeTranslation(-tailPivot.x, -tailPivot.y, -tailPivot.z));
    let jaw = null;
    if (jawMesh && !jawMesh.isEmpty) { jawMesh.computeNormals(); jaw = jawMesh.toGeometry(); }
    return {
      body: geometry,
      segments: [{ geometry, span: 0 }],
      rootOffset: new THREE.Vector3(0, 0, 0),
      tailSegment: 0,
      jawSegment: 0,
      tail: tailCentred.toGeometry(),
      jaw,
      teeth: jaw && teethMesh && !teethMesh.isEmpty ? (teethMesh.computeNormals(), teethMesh.toGeometry()) : null,
      wings: wings || null,
      tailPivot,
      jawPivot: jaw ? jawPivot : null,
      length: L,
      radius
    };
  }

  /**
   * An orca: black on top, white underneath, with the white patch behind the
   * eye, a tall fin standing up off its back, round paddle flippers, a jaw
   * full of teeth and flat flukes. Built facing +z, centred on its middle.
   */
  function buildOrca(species) {
    const L = Math.max(1, species.shape.length);
    const body = new MeshData(), tailMesh = new MeshData(), jawMesh = new MeshData();
    const V = (x, y, z) => new THREE.Vector3(x * L, y * L, z * L);
    const black = species.backColor, white = species.bellyColor, blue = species.finColor;
    const grey = new THREE.Color(0.62, 0.66, 0.70);

    const trunk = [
      [0.500, 0.016, 0.014, -0.010], [0.480, 0.046, 0.040, -0.004], [0.440, 0.074, 0.068, 0.002],
      [0.380, 0.098, 0.094, 0.006], [0.300, 0.118, 0.114, 0.008], [0.200, 0.128, 0.124, 0.010],
      [0.090, 0.124, 0.122, 0.010], [-0.020, 0.108, 0.108, 0.010], [-0.120, 0.082, 0.088, 0.010],
      [-0.200, 0.056, 0.066, 0.010]
    ];
    const sp = [], ws = [], hs = [], cs = [];
    for (const [z, w, h, y] of trunk) { sp.push(V(0, y, z)); ws.push(w * L); hs.push(h * L); cs.push(black); }
    Geo.loft(body, sp, ws, hs, cs, 18, 2.1, white, 0.95);

    const at = (z, a, lift) => {
      let i = 0;
      while (i < trunk.length - 2 && trunk[i + 1][0] > z) i++;
      const k = SL.clamp((trunk[i][0] - z) / (trunk[i][0] - trunk[i + 1][0]), 0, 1);
      const w = SL.lerp(trunk[i][1], trunk[i + 1][1], k), h = SL.lerp(trunk[i][2], trunk[i + 1][2], k);
      const y = SL.lerp(trunk[i][3], trunk[i + 1][3], k);
      const m = 1 + (lift === undefined ? 0 : lift);
      return V(Math.sin(a) * w * m, y - Math.cos(a) * h * m, z);
    };

    // The white patch behind each eye, the eye in front of it, and the pale
    // grey saddle behind the fin.
    for (const side of [1, -1]) {
      patch(body, at(0.33, side * 1.9, -0.02), L * 0.012, L * 0.026, L * 0.06, white);
      const e = at(0.40, side * 1.62, 0);
      Geo.sphere(body, e.x, e.y, e.z, L * 0.008, 8, species.eyeColor);
      Geo.sphere(body, e.x + side * L * 0.004, e.y + L * 0.003, e.z + L * 0.004, L * 0.0025, 5, new THREE.Color(1, 1, 1));
      // White flank flash, sweeping up behind the belly.
      patch(body, at(-0.09, side * 1.2, -0.03), L * 0.02, L * 0.035, L * 0.07, white);
      patch(body, at(-0.04, side * 2.6, -0.03), L * 0.022, L * 0.02, L * 0.06, grey);
    }

    // The tall fin on its back, in that bright blue.
    {
      const f = at(0.06, Math.PI, -0.06), b = at(-0.06, Math.PI, -0.06);
      const tip = V(0, f.y / L + 0.2, -0.04);
      Geo.thickFin(body, f, b, tip, blue);
      Geo.thickFin(body, f, tip, V(0, f.y / L + 0.1, 0.0), blue);
    }

    // Round paddle flippers, low on the chest.
    for (const side of [1, -1]) {
      const rf = at(0.28, side * 0.8, -0.05), rb = at(0.20, side * 0.8, -0.05);
      const a = V(side * 0.2, -0.13, 0.26), b = V(side * 0.25, -0.17, 0.19), c = V(side * 0.2, -0.16, 0.14);
      Geo.thickFin(body, rf, a, rb, blue); Geo.thickFin(body, a, b, rb, blue); Geo.thickFin(body, b, c, rb, blue);
    }

    // Tail stock and flukes.
    const tailPivot = V(0, 0.01, -0.18);
    {
      const ts = [], tw = [], th = [], tc = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        ts.push(V(0, 0.01 - 0.006 * t, SL.lerp(-0.18, -0.42, t)));
        tw.push(SL.lerp(0.062, 0.016, Math.pow(t, 0.8)) * L);
        th.push(SL.lerp(0.072, 0.028, t) * L);
        tc.push(black);
      }
      Geo.loft(tailMesh, ts, tw, th, tc, 12, 2.1, white, 0.4);
      const y = 0.004;
      for (const side of [1, -1]) {
        const root = V(0, y, -0.40), notch = V(0, y, -0.45);
        const tip = V(side * 0.17, y + 0.01, -0.52), lead = V(side * 0.08, y, -0.42), trail = V(side * 0.08, y, -0.49);
        Geo.thickFin(tailMesh, root, lead, tip, blue);
        Geo.thickFin(tailMesh, root, tip, trail, blue);
        Geo.thickFin(tailMesh, root, trail, notch, blue);
      }
    }

    // A white lower jaw with a row of teeth along it.
    const jawPivot = V(0, -0.03, 0.36);
    {
      const rows = [[0.0, 0.07, 0.03, -0.02], [0.07, 0.058, 0.026, -0.022], [0.12, 0.036, 0.018, -0.02], [0.145, 0.012, 0.008, -0.016]];
      const js = [], jw = [], jh = [], jc = [];
      for (const [z, w, h, y] of rows) { js.push(V(0, y, z)); jw.push(w * L); jh.push(h * L); jc.push(white); }
      Geo.loft(jawMesh, js, jw, jh, jc, 10, 2.1, white, 0.9);
      const tooth = new THREE.Color(0.96, 0.95, 0.9);
      for (let i = 0; i < 7; i++) {
        const z = SL.lerp(0.02, 0.13, i / 6), w = SL.lerp(0.062, 0.022, i / 6);
        for (const side of [1, -1]) {
          Geo.cone(jawMesh, side * w * L, 0.005 * L, z * L, L * 0.005, L * 0.016, 4, tooth, tooth);
        }
      }
    }
    return finish(body, tailMesh, tailPivot, jawMesh, jawPivot, L, L * 0.13);
  }

  /**
   * A porpoise: a smooth spindle of a body, a rounded head with no beak to
   * speak of, a small triangular fin in the middle of its back, two little
   * paddle flippers, and flat flukes that beat up and down. Dark on top and
   * pale underneath, with the line between them running soft along the flank.
   */
  function buildPorpoise(species) {
    const L = Math.max(0.5, species.shape.length);
    const body = new MeshData(), tailMesh = new MeshData(), jawMesh = new MeshData();
    const V = (x, y, z) => new THREE.Vector3(x * L, y * L, z * L);
    const back = species.backColor, belly = species.bellyColor, fin = species.finColor;
    const flank = back.clone().lerp(belly, 0.45);

    // z, half width, half height, centre y - nose first.
    const trunk = [
      [0.500, 0.012, 0.012, -0.012], [0.488, 0.040, 0.038, -0.008], [0.462, 0.064, 0.062, -0.002],
      [0.420, 0.084, 0.084, 0.004], [0.360, 0.100, 0.102, 0.008], [0.280, 0.112, 0.116, 0.010],
      [0.180, 0.116, 0.122, 0.010], [0.070, 0.110, 0.118, 0.010], [-0.040, 0.092, 0.104, 0.010],
      [-0.140, 0.066, 0.082, 0.010], [-0.210, 0.044, 0.060, 0.010]
    ];
    const sp = [], ws = [], hs = [], cs = [];
    for (const [z, w, h, y] of trunk) { sp.push(V(0, y, z)); ws.push(w * L); hs.push(h * L); cs.push(back); }
    Geo.loft(body, sp, ws, hs, cs, 18, 2.0, belly, 0.85);

    const at = (z, a, lift) => {
      let i = 0;
      while (i < trunk.length - 2 && trunk[i + 1][0] > z) i++;
      const k = SL.clamp((trunk[i][0] - z) / (trunk[i][0] - trunk[i + 1][0]), 0, 1);
      const w = SL.lerp(trunk[i][1], trunk[i + 1][1], k), h = SL.lerp(trunk[i][2], trunk[i + 1][2], k);
      const y = SL.lerp(trunk[i][3], trunk[i + 1][3], k);
      const m = 1 + (lift || 0);
      return V(Math.sin(a) * w * m, y - Math.cos(a) * h * m, z);
    };

    // A soft grey band along each flank, eyes, a smiling mouth line and a blowhole.
    for (const side of [1, -1]) {
      patch(body, at(0.12, side * 1.75, -0.03), L * 0.014, L * 0.04, L * 0.2, flank);
      const e = at(0.43, side * 1.5, 0);
      Geo.sphere(body, e.x, e.y, e.z, L * 0.011, 8, species.eyeColor || new THREE.Color(0.05, 0.05, 0.06));
      Geo.sphere(body, e.x + side * L * 0.005, e.y + L * 0.004, e.z + L * 0.004, L * 0.003, 5, new THREE.Color(1, 1, 1));
      for (let i = 0; i < 4; i++) {
        const m = at(0.495 - i * 0.017, side * (1.25 + i * 0.05), 0.01);
        Geo.sphere(body, m.x, m.y, m.z, L * 0.0045, 5, back.clone().multiplyScalar(0.55));
      }
    }
    { const b = at(0.36, Math.PI, 0); Geo.sphere(body, b.x, b.y, b.z, L * 0.011, 6, back.clone().multiplyScalar(0.4)); }

    // The small triangular fin on its back, leaning a little back.
    {
      const f = at(0.10, Math.PI, -0.05), b = at(-0.04, Math.PI, -0.05);
      const tip = V(0, f.y / L + 0.095, -0.03);
      Geo.thickFin(body, f, b, tip, fin);
      Geo.thickFin(body, f, tip, b, fin);
    }

    // Two small paddle flippers, low on the chest, swept back.
    for (const side of [1, -1]) {
      const rf = at(0.31, side * 0.85, -0.05), rb = at(0.24, side * 0.85, -0.05);
      const a = V(side * 0.16, -0.10, 0.24), b = V(side * 0.19, -0.12, 0.17), c = V(side * 0.14, -0.10, 0.15);
      Geo.thickFin(body, rf, a, rb, fin); Geo.thickFin(body, a, b, rb, fin); Geo.thickFin(body, b, c, rb, fin);
      Geo.thickFin(body, rf, rb, a, fin); Geo.thickFin(body, a, rb, b, fin);
    }

    // Tail stock, flattened side to side, and the flukes across the end of it.
    const tailPivot = V(0, 0.01, -0.20);
    {
      const ts = [], tw = [], th = [], tc = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        ts.push(V(0, 0.01 - 0.004 * t, SL.lerp(-0.20, -0.44, t)));
        tw.push(SL.lerp(0.044, 0.012, Math.pow(t, 0.8)) * L);
        th.push(SL.lerp(0.060, 0.022, t) * L);
        tc.push(back);
      }
      Geo.loft(tailMesh, ts, tw, th, tc, 12, 2.0, belly, 0.3);
      const y = 0.006;
      for (const side of [1, -1]) {
        const root = V(0, y, -0.42), notch = V(0, y, -0.465);
        const tip = V(side * 0.15, y, -0.53), lead = V(side * 0.07, y, -0.43), trail = V(side * 0.07, y, -0.50);
        for (const [a, b, c] of [[root, lead, tip], [root, tip, trail], [root, trail, notch]]) {
          Geo.thickFin(tailMesh, a, b, c, fin);
          Geo.thickFin(tailMesh, a, c, b, fin);
        }
      }
    }

    // A short lower jaw, so the mouth can open on a fish.
    const jawPivot = V(0, -0.025, 0.42);
    {
      const rows = [[0.0, 0.05, 0.022, -0.012], [0.05, 0.034, 0.016, -0.014], [0.08, 0.012, 0.007, -0.012]];
      const js = [], jw = [], jh = [], jc = [];
      for (const [z, w, h, y] of rows) { js.push(V(0, y, z)); jw.push(w * L); jh.push(h * L); jc.push(belly); }
      Geo.loft(jawMesh, js, jw, jh, jc, 10, 2.0, belly, 0.9);
    }
    return finish(body, tailMesh, tailPivot, jawMesh, jawPivot, L, L * 0.12);
  }

  /** A fin both ways round, so it shows from either side. */
  /**
   * A fin as a strip of quads from a row of base points out to a row of tip
   * points, coloured per vertex: the base takes one colour and the edge
   * another, and every other ray is a shade darker, so a fin reads as webbing
   * stretched over rays instead of a flat paper triangle. Two-sided.
   */
  const _fa = new THREE.Vector3(), _fb = new THREE.Vector3(), _fn = new THREE.Vector3();
  function finStrip(mesh, bases, tips, baseCol, tipCol, rays, flutter) {
    const n = Math.min(bases.length, tips.length);
    if (n < 2) return;
    // The skin shader ripples a fin by the (negative) amount its vertices
    // carry in the scale channel: none at the root, the most at the edge.
    const keep = mesh.scale;
    const tipFlutter = flutter ? -flutter : 0;
    const shade = (c, i) => (rays && i % 2 ? c.clone().multiplyScalar(0.8) : c);
    // A normal for each ray, shared by the quads either side, so the fin is
    // one smooth sheet.
    const norms = [];
    for (let i = 0; i < n; i++) {
      const acc = new THREE.Vector3();
      for (const j of [i - 1, i]) {
        if (j < 0 || j >= n - 1) continue;
        const a = bases[j], b = bases[j + 1], c = tips[j + 1], d = tips[j];
        _fn.crossVectors(_fa.subVectors(b, a), _fb.subVectors(d, a));
        if (_fn.lengthSq() < 1e-14) _fn.crossVectors(_fa.subVectors(c, a), _fb.subVectors(d, b));
        if (_fn.lengthSq() > 1e-14) acc.add(_fn.normalize());
      }
      if (acc.lengthSq() < 1e-10) acc.set(1, 0, 0);
      norms.push(acc.normalize());
    }
    // Real fins have body: thick at the root and along each ray, thin at the
    // edge. Half thickness, from how far the fin reaches.
    let reach = 0;
    for (let i = 0; i < n; i++) reach = Math.max(reach, bases[i].distanceTo(tips[i]));
    const root = reach * 0.045;
    const P = (p, nn, t, s) => new THREE.Vector3(p.x + nn.x * t * s, p.y + nn.y * t * s, p.z + nn.z * t * s);
    const thickAt = (i, tip) => (tip ? root * 0.15 : root) * (rays && i % 2 === 0 ? 1.35 : 1);
    for (const s of [1, -1]) {
      for (let i = 0; i < n - 1; i++) {
        const j = i + 1;
        const a = P(bases[i], norms[i], thickAt(i, false), s), b = P(bases[j], norms[j], thickAt(j, false), s);
        const c = P(tips[j], norms[j], thickAt(j, true), s), d = P(tips[i], norms[i], thickAt(i, true), s);
        // Lean the normals out a touch at the rays, so light rolls over them.
        const na = norms[i].clone().multiplyScalar(s), nb = norms[j].clone().multiplyScalar(s);
        const ca = shade(baseCol, i), cb = shade(baseCol, j), cc = shade(tipCol, j), cd = shade(tipCol, i);
        mesh.scale = 0;
        const v0 = mesh.vertex(a.x, a.y, a.z, na.x, na.y, na.z, ca);
        const v1 = mesh.vertex(b.x, b.y, b.z, nb.x, nb.y, nb.z, cb);
        mesh.scale = tipFlutter;
        const v2 = mesh.vertex(c.x, c.y, c.z, nb.x, nb.y, nb.z, cc);
        const v3 = mesh.vertex(d.x, d.y, d.z, na.x, na.y, na.z, cd);
        if (s > 0) { mesh.tri(v0, v1, v2); mesh.tri(v0, v2, v3); } else { mesh.tri(v0, v2, v1); mesh.tri(v0, v3, v2); }
      }
    }
    // The outer edge and the two ends, closing the sheet.
    const wall = (p, q, np, nq, tp, tq, fp, fq, col) => {
      const w = [P(p, np, tp, 1), P(q, nq, tq, 1), P(q, nq, tq, -1), P(p, np, tp, -1)];
      const out = new THREE.Vector3().subVectors(q, p).cross(np).normalize();
      const ids = w.map((x, k) => { mesh.scale = (k === 0 || k === 3) ? fp : fq; return mesh.vertex(x.x, x.y, x.z, out.x, out.y, out.z, col); });
      mesh.tri(ids[0], ids[1], ids[2]); mesh.tri(ids[0], ids[2], ids[3]);
      mesh.tri(ids[0], ids[2], ids[1]); mesh.tri(ids[0], ids[3], ids[2]);
    };
    for (let i = 0; i < n - 1; i++) wall(tips[i], tips[i + 1], norms[i], norms[i + 1], thickAt(i, true), thickAt(i + 1, true), tipFlutter, tipFlutter, shade(tipCol, i));
    wall(bases[0], tips[0], norms[0], norms[0], thickAt(0, false), thickAt(0, true), 0, tipFlutter, shade(baseCol, 0));
    wall(bases[n - 1], tips[n - 1], norms[n - 1], norms[n - 1], thickAt(n - 1, false), thickAt(n - 1, true), 0, tipFlutter, shade(baseCol, n - 1));
    mesh.scale = keep;
  }

  function fin2(mesh, a, b, c, colour) {
    Geo.thickFin(mesh, a, b, c, colour);   // Geo.fin is already two-sided
  }

  /**
   * A shark: a long spindle with a pointed snout overhanging the mouth, five
   * gill slits a side, a tall swept-back first dorsal and a little second one,
   * broad chest fins held out and down, and the tail that says shark - the top
   * lobe long, the bottom short. The whale shark is the same animal with a
   * broad flat head, its mouth right across the front, and white spots.
   */
  function buildShark(species) {
    const S = species.shape;
    const L = Math.max(0.5, S.length);
    const body = new MeshData(), tailMesh = new MeshData(), jawMesh = new MeshData(), teethMesh = new MeshData();
    const V = (x, y, z) => new THREE.Vector3(x * L, y * L, z * L);
    const back = species.backColor, belly = species.bellyColor, finC = species.finColor;
    const broad = !!S.broadHead;
    const dark = back.clone().multiplyScalar(0.4);

    // z, half width, half height, centre y - nose first.
    const trunk = broad ? [
      [0.500, 0.050, 0.018, 0.000], [0.490, 0.090, 0.040, 0.004], [0.460, 0.108, 0.060, 0.008],
      [0.400, 0.112, 0.080, 0.012], [0.320, 0.112, 0.098, 0.016], [0.220, 0.108, 0.108, 0.018],
      [0.100, 0.098, 0.108, 0.018], [-0.020, 0.082, 0.096, 0.016], [-0.120, 0.060, 0.074, 0.014],
      [-0.200, 0.036, 0.048, 0.012]
    ] : [
      [0.500, 0.006, 0.006, 0.006], [0.480, 0.026, 0.024, 0.004], [0.450, 0.044, 0.042, 0.002],
      [0.400, 0.062, 0.064, 0.002], [0.330, 0.076, 0.084, 0.004], [0.240, 0.084, 0.098, 0.006],
      [0.130, 0.084, 0.102, 0.008], [0.020, 0.074, 0.094, 0.008], [-0.090, 0.056, 0.074, 0.008],
      [-0.200, 0.034, 0.046, 0.008]
    ];
    // A carpet shark is the same animal pressed flat: half as deep, half as
    // wide again, lying on the sand.
    if (S.carpet) for (const row of trunk) { row[1] *= 1.6; row[2] *= 0.48; row[3] *= 0.4; }
    const sp = [], ws = [], hs = [], cs = [];
    for (const [z, w, h, y] of trunk) { sp.push(V(0, y, z)); ws.push(w * L); hs.push(h * L); cs.push(back); }
    Geo.loft(body, sp, ws, hs, cs, 18, 2.2, belly, 0.9);

    const at = (z, a, lift) => {
      let i = 0;
      while (i < trunk.length - 2 && trunk[i + 1][0] > z) i++;
      const k = SL.clamp((trunk[i][0] - z) / (trunk[i][0] - trunk[i + 1][0]), 0, 1);
      const w = SL.lerp(trunk[i][1], trunk[i + 1][1], k), h = SL.lerp(trunk[i][2], trunk[i + 1][2], k);
      const y = SL.lerp(trunk[i][3], trunk[i + 1][3], k);
      const m = 1 + (lift || 0);
      return V(Math.sin(a) * w * m, y - Math.cos(a) * h * m, z);
    };

    for (const side of [1, -1]) {
      // A small dark eye, set forward and high - on top, on a carpet shark.
      const e = at(broad ? 0.455 : 0.41, side * (broad ? 1.55 : S.carpet ? 2.3 : 1.85), 0);
      Geo.sphere(body, e.x, e.y, e.z, L * (broad ? 0.007 : 0.009), 8, species.eyeColor || dark);
      // Five gill slits, raked back.
      for (let i = 0; i < 5; i++) {
        const g = at(0.335 - i * 0.022, side * 1.62, 0.015);
        patch(body, g, L * 0.004, L * (broad ? 0.04 : S.carpet ? 0.012 : 0.032) * (1 - i * 0.06), L * 0.004, dark);
      }
    }

    // White spots in rows, and pale ridges down the back, for the whale shark.
    if (species.spotColor && broad) {
      let n = 0;
      for (let row = 0; row < 7; row++) {
        for (let i = 0; i < 14; i++) {
          const z = SL.lerp(0.42, -0.18, i / 13) + (row % 2) * 0.02;
          const a = SL.lerp(1.15, Math.PI, row / 6) * ((n++ % 2) ? 1 : -1);
          const q = at(z, a, 0.02);
          Geo.sphere(body, q.x, q.y, q.z, L * 0.0075, 5, species.spotColor);
        }
      }
      for (const a of [Math.PI, Math.PI - 0.6, Math.PI + 0.6]) {
        for (let i = 0; i < 12; i++) {
          const q = at(SL.lerp(0.36, -0.16, i / 11), a, 0.01);
          patch(body, q, L * 0.006, L * 0.006, L * 0.03, back.clone().lerp(belly, 0.35));
        }
      }
    }

    // The carpet: blotched like the floor it lies on, pale rings scattered
    // over the dark saddles, and a beard of weedy tassels round the mouth.
    if (S.carpet) {
      const darkB = back.clone().multiplyScalar(0.55), paleB = back.clone().lerp(belly, 0.7);
      for (let i = 0; i < 9; i++) {
        const z = SL.lerp(0.40, -0.17, i / 8);
        patch(body, at(z, Math.PI, 0.01), L * 0.075 * (1 - i * 0.06), L * 0.008, L * 0.026, darkB);
      }
      for (let i = 0; i < 26; i++) {
        const h = Math.sin(i * 12.9898) * 43758.5453, r = h - Math.floor(h);
        const z = SL.lerp(0.42, -0.16, (i * 0.618034) % 1);
        const q = at(z, Math.PI + (r - 0.5) * 2.4, 0.03);
        patch(body, q, L * 0.011, L * 0.004, L * 0.011, paleB);
      }
      const weed = finC.clone().lerp(belly, 0.25);
      const down = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < 14; i++) {
        const t = i / 13;
        const a = (t < 0.5 ? 1 : -1) * SL.lerp(0.5, 1.7, Math.abs(t - 0.5) * 2);
        const z = SL.lerp(0.48, 0.40, Math.abs(t - 0.5) * 2);
        const root = at(z, a, -0.05);
        down.set(Math.sin(a) * 0.6, -0.8, 0.35).normalize();
        q.setFromUnitVectors(up, down);
        const tassel = new MeshData();
        Geo.cone(tassel, 0, 0, 0, L * 0.005, L * (0.03 + (i % 3) * 0.01), 4, weed, belly);
        // Branched: a short side frond off each one.
        Geo.cone(tassel, 0, L * 0.015, 0, L * 0.003, L * 0.016, 4, weed, belly);
        body.append(tassel, new THREE.Matrix4().makeRotationFromQuaternion(q).setPosition(root.x, root.y, root.z));
      }
    }

    // Slag armour, for the Scorchmaw: black plates over the back and flanks,
    // and the orange glow of the hot body showing in the seams between them.
    if (S.slagPlates) {
      // Colours may be given: the Icefang wears the same armour in ice.
      const seam = S.seamColor ? new THREE.Color().fromArray(S.seamColor)
        : finC.clone().lerp(new THREE.Color(1, 0.85, 0.3), 0.25);
      const slag = S.plateColor ? new THREE.Color().fromArray(S.plateColor)
        : back.clone().lerp(new THREE.Color(0.02, 0.02, 0.02), 0.4);
      for (let row = -2; row <= 2; row++) {
        const a = Math.PI + row * 0.55;
        for (let i = 0; i < 7; i++) {
          const z = SL.lerp(0.38, -0.14, (i + (row & 1) * 0.5) / 7);
          const h = Math.sin((row + 5) * 12.9898 + i * 78.233) * 43758.5453;
          const r = h - Math.floor(h);
          const sx = L * (0.032 + r * 0.012), sz = L * (0.036 + r * 0.014);
          // The glowing seam sits under the plate and shows round its edge.
          patch(body, at(z, a, 0.0), sx * 1.1, L * 0.008, sz * 1.1, seam);
          patch(body, at(z, a + (r - 0.5) * 0.08, 0.04), sx, L * 0.012, sz, slag);
        }
      }
      // A row of jagged slag spikes down the spine.
      for (let i = 0; i < (S.backSpikes || 0); i++) {
        const q = at(SL.lerp(0.30, -0.15, i / Math.max(1, S.backSpikes - 1)), Math.PI, -0.02);
        Geo.cone(body, q.x, q.y, q.z, L * 0.010, L * (0.022 + (i % 3) * 0.006), 5, slag, seam);
      }
    }

    // The first dorsal: tall, triangular, its trailing edge curved back.
    {
      const f = at(0.15, Math.PI, -0.08), b = at(0.02, Math.PI, -0.08);
      const h = (S.dorsalFin || 0.15) * 0.95;
      const tip = V(0, f.y / L + h, 0.0), mid = V(0, f.y / L + h * 0.45, 0.025);
      fin2(body, f, b, mid, finC); fin2(body, f, mid, tip, finC); fin2(body, mid, b, tip, finC);
    }
    // Chest fins, broad, out and down; pelvic fins small, further back.
    for (const side of [1, -1]) {
      const rf = at(0.30, side * 1.0, -0.06), rb = at(0.22, side * 1.0, -0.06);
      const sz = (S.sideFin || 0.17) / 0.17;
      const tip = V(side * 0.19 * sz, rf.y / L - 0.09 * sz, 0.17), back2 = V(side * 0.10 * sz, rf.y / L - 0.05 * sz, 0.17);
      fin2(body, rf, tip, rb, finC); fin2(body, tip, back2, rb, finC);
      const pf = at(-0.08, side * 0.75, -0.05), pb = at(-0.13, side * 0.75, -0.05);
      fin2(body, pf, V(side * 0.06, pf.y / L - 0.04, -0.14), pb, finC);
    }

    // A slit of a mouth under the snout, or straight across the front.
    for (const side of [1, -1]) {
      const m0 = broad ? at(0.495, side * 1.4, 0) : at(0.40, side * 0.5, 0);
      const m1 = broad ? at(0.49, side * 0.9, 0.01) : at(0.37, side * 0.95, 0);
      patch(body, m0.clone().lerp(m1, 0.5), L * 0.02, L * 0.004, L * (broad ? 0.008 : 0.016), dark);
    }

    // Tail stock, then the tail itself: long top lobe, short bottom one, a
    // small second dorsal and an anal fin riding the stock.
    const tailPivot = V(0, 0.008, -0.19);
    {
      const ts = [], tw = [], th = [], tc = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        ts.push(V(0, 0.008 + 0.012 * t, SL.lerp(-0.19, -0.40, t)));
        tw.push(SL.lerp(0.036, 0.010, Math.pow(t, 0.8)) * L);
        th.push(SL.lerp(0.048, 0.014, t) * L);
        tc.push(back);
      }
      Geo.loft(tailMesh, ts, tw, th, tc, 12, 2.2, belly, 0.6);
      const r = V(0, 0.02, -0.39), rb = V(0, 0.015, -0.41);
      const hi = (S.tailHeight || 0.22);
      const top = V(0, 0.02 + hi * 0.85, -0.53), topBack = V(0, 0.02 + hi * 0.55, -0.535);
      const low = V(0, 0.02 - hi * 0.5, -0.47);
      fin2(tailMesh, V(0, 0.03, -0.35), top, r, finC);
      fin2(tailMesh, r, top, topBack, finC);
      fin2(tailMesh, r, topBack, rb, finC);
      fin2(tailMesh, V(0, 0.0, -0.36), r, low, finC);
      fin2(tailMesh, r, rb, low, finC);
      // Second dorsal and anal fin.
      const d0 = V(0, 0.024 + 0.04, -0.22), d1 = V(0, 0.022 + 0.034, -0.26);
      fin2(tailMesh, d0, d1, V(0, 0.11, -0.265), finC);
      const a0 = V(0, -0.03, -0.23), a1 = V(0, -0.024, -0.27);
      fin2(tailMesh, a0, V(0, -0.075, -0.27), a1, finC);
    }

    // A lower jaw under the snout, opening down. Teeth along it - kept apart
    // and shown only with the mouth open, for the ones that hide them.
    const jawPivot = broad ? V(0, -0.012, 0.47) : V(0, -0.045, 0.34);
    {
      const rows = broad
        ? [[0.0, 0.10, 0.02, -0.01], [0.025, 0.09, 0.016, -0.012], [0.035, 0.05, 0.008, -0.01]]
        : [[0.0, 0.062, 0.022, -0.01], [0.05, 0.05, 0.018, -0.012], [0.09, 0.028, 0.012, -0.01], [0.105, 0.008, 0.005, -0.008]];
      const js = [], jw = [], jh = [], jc = [];
      for (const [z, w, h, y] of rows) { js.push(V(0, y, z)); jw.push(w * L); jh.push(h * L); jc.push(belly); }
      Geo.loft(jawMesh, js, jw, jh, jc, 10, 2.2, belly, 0.9);
      if (!broad) {
        const toothC = S.toothColors ? new THREE.Color(...S.toothColors[0]) : new THREE.Color(0.96, 0.95, 0.9);
        const into = S.hiddenTeeth ? teethMesh : jawMesh;
        for (let i = 0; i < 8; i++) {
          const z = SL.lerp(0.012, 0.095, i / 7), w = SL.lerp(0.054, 0.012, i / 7);
          for (const side of [1, -1]) Geo.cone(into, side * w * L, 0.004 * L, z * L, L * 0.0055, L * 0.02, 4, toothC, toothC);
        }
      }
    }
    return finish(body, tailMesh, tailPivot, jawMesh, jawPivot, L, L * (broad ? 0.11 : 0.09), teethMesh);
  }

  /**
   * A ray or a skate: a flat body with a raised middle, eyes on top and the
   * breathing holes behind them, pale underneath, and two wings that are
   * pieces of their own so they can flap. A stingray trails a long whip with
   * a barb at its root; a skate a short thick tail with two little fins on it.
   */
  function buildRay(species) {
    const S = species.shape;
    const L = Math.max(0.2, S.length);
    const body = new MeshData(), tailMesh = new MeshData();
    const V = (x, y, z) => new THREE.Vector3(x * L, y * L, z * L);
    const top = species.backColor, under = species.bellyColor;
    const edge = species.glow > 0 || species.translucent ? species.finColor : top.clone().multiplyScalar(0.85);
    const skate = !!S.skateTail;
    const span = SL.clamp(S.width || 0.6, 0.35, 1.4) * 0.9;   // half span, in lengths

    // The middle: a long low dome from the snout to the root of the tail.
    const core = [[0.46, 0.01, 0.008], [0.40, 0.08, 0.03], [0.30, 0.13, 0.05], [0.15, 0.15, 0.06],
      [0.0, 0.15, 0.06], [-0.15, 0.13, 0.05], [-0.28, 0.09, 0.035], [-0.36, 0.04, 0.02]];
    const sp = [], ws = [], hs = [], cs = [];
    for (const [z, w, h] of core) { sp.push(V(0, 0, z)); ws.push(w * L); hs.push(h * L); cs.push(top); }
    Geo.loft(body, sp, ws, hs, cs, 16, 2.4, under, 1.0);

    // Eyes on top, raised, with the spiracles just behind them.
    for (const side of [1, -1]) {
      const e = V(side * 0.06, 0.045, 0.24);
      Geo.sphere(body, e.x, e.y, e.z, L * 0.018, 8, top.clone().multiplyScalar(0.9));
      Geo.sphere(body, e.x, e.y + L * 0.01, e.z + L * 0.004, L * 0.011, 7, species.eyeColor || new THREE.Color(0.06, 0.05, 0.04));
      patch(body, V(side * 0.06, 0.05, 0.19), L * 0.012, L * 0.005, L * 0.018, top.clone().multiplyScalar(0.35));
    }

    // The wings: lofted out sideways from the body's edge. Leading edge runs
    // from the snout out to the tip; trailing edge from the tail root back
    // out to it. Built from the pivot outward, +x, and mirrored for the left.
    const rootX = 0.10;
    // Edges of the wing, from root (t = 0) to tip (t = 1). A ray is a
    // diamond: straight edges meeting in a point. A skate bows them out, so
    // its disc is rounder and the tip comes further back.
    const tipZ = S.roundWings ? -0.04 : 0.03;
    const wingFront = (t) => S.roundWings ? SL.lerp(0.40, tipZ + 0.03, Math.pow(t, 1.8)) : SL.lerp(0.40, tipZ + 0.02, t);
    const wingBack = (t) => S.roundWings ? SL.lerp(-0.30, tipZ - 0.03, Math.pow(t, 1.8)) : SL.lerp(-0.30, tipZ - 0.02, t);
    const wingGeo = (side) => {
      const w = new MeshData();
      const rings = 12, ws2 = [], hs2 = [], cs2 = [], sp2 = [];
      for (let i = 0; i <= rings; i++) {
        const t = i / rings;
        const front = wingFront(t), backE = wingBack(t);
        const half = Math.max(0.006, (front - backE) / 2 * (i === rings ? 0.25 : 1));
        sp2.push(new THREE.Vector3(side * t * (span - rootX) * L, -0.004 * L * t, (front + backE) / 2 * L));
        ws2.push(half * L);
        hs2.push(SL.lerp(0.035, 0.004, t) * L);
        cs2.push(top.clone().lerp(edge, SL.smoothstep((t - 0.65) / 0.35)));
      }
      Geo.loft(w, sp2, ws2, hs2, cs2, 12, 2.6, under, 1.0);
      // Speckles on top, for the ones with spots.
      if (species.spotColor) {
        for (let i = 0; i < 26; i++) {
          const t = ((i * 0.618) % 1) * 0.85 + 0.05;
          const front = wingFront(t), backE = wingBack(t);
          const z = SL.lerp(backE, front, ((i * 0.7548 + 0.31) % 1) * 0.7 + 0.15);
          patch(w, new THREE.Vector3(side * t * (span - rootX) * L, SL.lerp(0.03, 0.004, t) * L, z * L),
            L * 0.012, L * 0.003, L * 0.012, species.spotColor);
        }
      }
      w.computeNormals();
      return w.toGeometry();
    };
    const wings = [1, -1].map((side) => ({ geometry: wingGeo(side), pivot: V(side * rootX, 0, 0), side }));

    // The tail, from the back of the body.
    const tailPivot = V(0, 0, -0.34);
    {
      const len = skate ? 0.5 : 1.05;
      const ts = [], tw = [], th = [], tc = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        ts.push(V(0, 0.004 * t, -0.34 - len * t));
        const r = skate ? SL.lerp(0.04, 0.012, t) : SL.lerp(0.03, 0.003, Math.pow(t, 0.6));
        tw.push(r * L); th.push(r * 0.8 * L); tc.push(top);
      }
      Geo.loft(tailMesh, ts, tw, th, tc, 8, 2.0, under, 0.6);
      if (skate) {
        for (const z of [-0.66, -0.74]) fin2(tailMesh, V(0, 0.02, z + 0.03), V(0, 0.02, z - 0.03), V(0, 0.07, z - 0.04), edge);
      } else {
        // The barb.
        Geo.cone(tailMesh, 0, 0.03 * L, -0.48 * L, L * 0.008, L * 0.05, 4, new THREE.Color(0.85, 0.82, 0.74), new THREE.Color(0.85, 0.82, 0.74));
      }
    }
    return finish(body, tailMesh, tailPivot, null, null, L, L * span * 0.8, null, wings);
  }

  /**
   * A rustjaw: the scrap-eater. A long muscular body behind a big armoured
   * head; heavy brows over eyes that glow; a long rust-coloured lower jaw
   * that juts out past the snout with fangs standing up from its tip and a
   * mouthful more that only show when it opens; rusted plates down the back
   * with a spike out of each; spined chest fins and a forked tail.
   */
  function buildRustjaw(species) {
    const S = species.shape;
    const L = Math.max(0.5, S.length);
    const body = new MeshData(), tailMesh = new MeshData(), jawMesh = new MeshData(), teethMesh = new MeshData();
    const V = (x, y, z) => new THREE.Vector3(x * L, y * L, z * L);
    const back = species.backColor, belly = species.bellyColor, fin = species.finColor;
    const rust = species.whiteCoat ? fin.clone().lerp(new THREE.Color(0.86, 0.88, 0.9), 0.4)
      : fin.clone().lerp(new THREE.Color(0.58, 0.30, 0.12), 0.55);
    const dark = back.clone().multiplyScalar(0.35);
    const stripes = S.stripes || 0;

    // z, half width, half height, centre y - nose first.
    const trunk = [
      [0.500, 0.014, 0.012, 0.026], [0.480, 0.040, 0.032, 0.028], [0.440, 0.064, 0.054, 0.030],
      [0.390, 0.080, 0.070, 0.030], [0.330, 0.084, 0.082, 0.026], [0.270, 0.076, 0.084, 0.022],
      [0.190, 0.072, 0.088, 0.018], [0.090, 0.070, 0.086, 0.014], [-0.010, 0.062, 0.076, 0.010],
      [-0.100, 0.050, 0.062, 0.008], [-0.180, 0.036, 0.046, 0.006], [-0.230, 0.026, 0.034, 0.006]
    ];
    const sp = [], ws = [], hs = [], cs = [];
    for (const [z, w, h, y] of trunk) {
      sp.push(V(0, y, z)); ws.push(w * L); hs.push(h * L);
      // Dark bands across the back, for the ones that have them.
      const band = stripes ? Math.pow(Math.abs(Math.sin((0.5 - z) * Math.PI * stripes * 1.3)), 8) : 0;
      cs.push(back.clone().lerp(dark, band * 0.8));
    }
    Geo.loft(body, sp, ws, hs, cs, 16, 2.3, belly, 0.8);

    const at = (z, a, lift) => {
      let i = 0;
      while (i < trunk.length - 2 && trunk[i + 1][0] > z) i++;
      const k = SL.clamp((trunk[i][0] - z) / (trunk[i][0] - trunk[i + 1][0]), 0, 1);
      const w = SL.lerp(trunk[i][1], trunk[i + 1][1], k), h = SL.lerp(trunk[i][2], trunk[i + 1][2], k);
      const y = SL.lerp(trunk[i][3], trunk[i + 1][3], k);
      const m = 1 + (lift || 0);
      return V(Math.sin(a) * w * m, y - Math.cos(a) * h * m, z);
    };

    // The face: glowing eyes under a heavy brow, nostrils, gill slits.
    const eyeC = species.eyeColor || new THREE.Color(0.95, 0.85, 0.15);
    for (const side of [1, -1]) {
      const e = at(0.40, side * 2.2, -0.02);
      Geo.sphere(body, e.x, e.y, e.z, L * 0.016, 8, dark);
      Geo.sphere(body, e.x + side * L * 0.004, e.y, e.z + L * 0.003, L * 0.012, 8, eyeC);
      Geo.sphere(body, e.x + side * L * 0.009, e.y, e.z + L * 0.006, L * 0.005, 6, dark);
      patch(body, at(0.405, side * 2.55, 0.02), L * 0.016, L * 0.008, L * 0.03, rust);
      const n = at(0.48, side * 2.4, 0.0);
      Geo.sphere(body, n.x, n.y, n.z, L * 0.004, 5, dark);
      for (let i = 0; i < 4; i++) {
        const g = at(0.31 - i * 0.02, side * 1.6, 0.01);
        patch(body, g, L * 0.003, L * 0.03 * (1 - i * 0.08), L * 0.004, dark);
      }
      // A row of rust spots down the flank, where the scrap has stained it.
      for (let i = 0; i < 7; i++) {
        const q = at(0.22 - i * 0.055, side * (1.55 + (i % 2) * 0.12), 0.0);
        patch(body, q, L * 0.006, L * 0.008, L * 0.012, rust);
      }
    }

    // Armour down the back: overlapping rusted plates, a spike from each.
    const plates = Math.max(5, S.backSpikes || 7);
    for (let i = 0; i < plates; i++) {
      const z = SL.lerp(0.34, -0.17, i / (plates - 1));
      const top = at(z, Math.PI, -0.04);
      const size = SL.lerp(1.0, 0.55, i / (plates - 1));
      patch(body, top, L * 0.03 * size, L * 0.012 * size, L * 0.032 * size, rust);
      const tip = top.clone().add(V(0, 0.05 * size, -0.03 * size));
      Geo.thickFin(body, top.clone().add(V(0, 0, 0.022 * size)), top.clone().add(V(0, 0, -0.018 * size)), tip, rust.clone().multiplyScalar(0.85));
      Geo.thickFin(body, top.clone().add(V(0.008, 0, 0)), top.clone().add(V(-0.008, 0, 0)), tip, rust.clone().multiplyScalar(0.7));
    }

    // Spined chest fins, held out and back; a small pair underneath.
    for (const side of [1, -1]) {
      const rf = at(0.27, side * 1.2, -0.08), rb = at(0.20, side * 1.2, -0.08);
      const sz = (S.sideFin || 0.1) / 0.1;
      const t1 = V(side * 0.14 * sz, rf.y / L - 0.06 * sz, 0.17), t2 = V(side * 0.12 * sz, rf.y / L - 0.075 * sz, 0.12);
      Geo.thickFin(body, rf, t1, rb, fin); Geo.thickFin(body, t1, t2, rb, fin);
      for (const t of [t1, t2]) Geo.thickFin(body, rf.clone().lerp(rb, 0.5), t, t.clone().add(V(0, 0.004, 0.01)), rust);
      const pf = at(-0.05, side * 0.6, -0.05), pb = at(-0.10, side * 0.6, -0.05);
      Geo.thickFin(body, pf, V(side * 0.04, pf.y / L - 0.05, -0.11), pb, fin);
    }

    // Fur, for the rustjaw that lives in the cold: tufts all over, swept back.
    if (S.fur > 0) {
      const furCols = [back, belly, back.clone().lerp(belly, 0.5)];
      for (let i = 0; i < S.fur; i++) {
        const z = SL.lerp(0.42, -0.22, (i * 0.6180339887) % 1);
        const a = ((i * 0.7548776662) % 1) * Math.PI * 2;
        const root = at(z, a, -0.05);
        _furOut.set(Math.sin(a), -Math.cos(a), 0);
        Geo.furTuft(body, root, _furOut, _furBack.set(0, 0, -1),
          L * (S.furLength || 0.028) * (0.7 + ((i * 0.37) % 1) * 0.6), L * (S.furThick || 0.006) * 0.4,
          furCols[i % 3], furCols[(i + 1) % 3], i, 2);
      }
    }

    // The tail: a long stock and a forked, spined fin.
    const tailPivot = V(0, 0.006, -0.22);
    {
      const ts = [], tw = [], th = [], tc = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        ts.push(V(0, 0.006, SL.lerp(-0.22, -0.42, t)));
        tw.push(SL.lerp(0.028, 0.008, t) * L); th.push(SL.lerp(0.036, 0.012, t) * L); tc.push(back);
      }
      Geo.loft(tailMesh, ts, tw, th, tc, 10, 2.3, belly, 0.6);
      const hi = S.tailHeight || 0.2;
      const r = V(0, 0.006, -0.405), notch = V(0, 0.006, -0.45);
      const upT = V(0, 0.006 + hi * 0.6, -0.53), loT = V(0, 0.006 - hi * 0.5, -0.52);
      Geo.thickFin(tailMesh, V(0, 0.02, -0.38), upT, notch, fin);
      Geo.thickFin(tailMesh, V(0, -0.01, -0.38), loT, notch, fin);
      Geo.thickFin(tailMesh, r, upT, upT.clone().add(V(0, 0.01, 0.02)), rust);
      Geo.thickFin(tailMesh, r, loT, loT.clone().add(V(0, -0.01, 0.02)), rust);
      for (const z of [-0.26, -0.32]) {
        const t = V(0, 0.04, z);
        Geo.thickFin(tailMesh, t.clone().add(V(0, -0.01, 0.015)), t.clone().add(V(0, -0.01, -0.015)), t.clone().add(V(0, 0.03, -0.02)), rust);
      }
    }

    // The jaw that gives it its name: long, rusted, jutting out past the
    // snout, with two fangs up from the tip and the rest of the teeth hidden
    // until it opens.
    const jawPivot = V(0, -0.025, 0.30);
    {
      // Deep at the hinge, under the head, narrowing to a heavy chin that
      // sticks out a little past the snout. Body-coloured where it meets the
      // head, rusting towards the tip.
      const rows = [[-0.02, 0.07, 0.04, -0.012], [0.05, 0.068, 0.042, -0.018], [0.12, 0.058, 0.036, -0.018],
        [0.18, 0.042, 0.03, -0.012], [0.215, 0.026, 0.022, -0.004], [0.228, 0.008, 0.01, 0.002]];
      const js = [], jw = [], jh = [], jc = [];
      rows.forEach(([z, w, h, y], i) => { js.push(V(0, y, z)); jw.push(w * L); jh.push(h * L); jc.push(back.clone().lerp(rust, i / (rows.length - 1))); });
      Geo.loft(jawMesh, js, jw, jh, jc, 12, 2.2, belly.clone().lerp(rust, 0.4), 0.7);
      const tc = (S.toothColors || [[0.9, 0.88, 0.8]]).map((c) => new THREE.Color(c[0], c[1], c[2]));
      for (const side of [1, -1]) {
        Geo.cone(jawMesh, side * 0.02 * L, 0.01 * L, 0.2 * L, L * 0.009, L * 0.055, 5, tc[0], tc[0]);
      }
      const into = S.hiddenTeeth ? teethMesh : jawMesh;
      for (let i = 0; i < 9; i++) {
        const z = SL.lerp(0.03, 0.19, i / 8), w = SL.lerp(0.058, 0.026, i / 8);
        for (const side of [1, -1]) {
          Geo.cone(into, side * w * L, 0.008 * L, z * L, L * 0.006, L * (0.022 + (i % 2) * 0.01), 4,
            tc[(i + (side > 0 ? 0 : 1)) % tc.length], tc[i % tc.length]);
        }
      }
    }
    return finish(body, tailMesh, tailPivot, jawMesh, jawPivot, L, L * 0.085, teethMesh);
  }

  /**
   * A sea turtle's shell: a high domed carapace laid with plates - a row down
   * the spine, a row either side, and small ones round the rim - over a flat
   * pale underside, with a stub of a tail. The head and the four flippers are
   * not here: the creature adds them as parts of their own, so they can paddle
   * and, for the turtle that hides, be pulled in.
   */
  function buildTurtle(species) {
    const L = Math.max(0.3, species.shape.length);
    const body = new MeshData(), tailMesh = new MeshData();
    const V = (x, y, z) => new THREE.Vector3(x * L, y * L, z * L);
    const shell = species.backColor, under = species.bellyColor;
    const seam = shell.clone().multiplyScalar(0.55);
    const plate = (i) => shell.clone().lerp(new THREE.Color(1, 1, 1), 0.06 + (i % 3) * 0.05);
    const A = 0.34, B = 0.15, C = 0.44, CY = 0.0;
    const domeY = (x, z) => CY + B * Math.sqrt(Math.max(0, 1 - (x * x) / (A * A) - (z * z) / (C * C)));

    patch(body, V(0, CY, 0), A * L, B * L, C * L, shell);                 // carapace
    patch(body, V(0, -0.015, 0), A * 0.93 * L, 0.055 * L, C * 0.93 * L, under);  // plastron
    // The rim: a ring of small marginal plates.
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const x = Math.cos(a) * A * 0.98, z = Math.sin(a) * C * 0.98;
      patch(body, V(x, 0.0, z), L * 0.055, L * 0.014, L * 0.065, i % 2 ? seam : plate(i));
    }
    // The big plates on top: five down the middle, four either side. Each is
    // a dark seam with a lighter plate set just above it, so they read as tiles.
    const plates = [];
    for (let i = 0; i < 5; i++) plates.push([0, SL.lerp(0.30, -0.30, i / 4), 0.095]);
    for (const side of [1, -1]) for (let i = 0; i < 4; i++) plates.push([side * 0.18, SL.lerp(0.24, -0.24, i / 3), 0.09]);
    plates.forEach(([x, z, r], i) => {
      const y = domeY(x, z);
      // Sunk into the dome so only a thin skin of each shows: tiles, not studs.
      patch(body, V(x, y - 0.012, z), r * 1.06 * L, 0.016 * L, r * 1.06 * L, seam);
      patch(body, V(x, y - 0.009, z), r * 0.92 * L, 0.016 * L, r * 0.92 * L, plate(i));
    });

    const tailPivot = V(0, -0.01, -0.42);
    patch(tailMesh, V(0, -0.012, -0.47), L * 0.03, L * 0.022, L * 0.07, species.finColor);
    return finish(body, tailMesh, tailPivot, null, null, L, L * 0.4);
  }

  /**
   * A sea lion: a long smooth body, chest held up off the ground on two big
   * front flippers, a neck, a small head with a pointed snout, little ears and
   * whiskers, and the back flippers trailing behind. Built facing +z, centred,
   * with its belly resting on y = -0.07 of its length.
   */
  function buildSeal(species) {
    const L = Math.max(0.3, species.shape.length);
    const body = new MeshData(), tailMesh = new MeshData();
    const V = (x, y, z) => new THREE.Vector3(x * L, y * L, z * L);
    const fur = species.backColor, pale = species.bellyColor, flip = species.finColor;
    const dark = new THREE.Color(0.08, 0.08, 0.09);
    // [z, half width, half height, centre height]
    const trunk = [
      [0.50, 0.012, 0.012, 0.150], [0.48, 0.030, 0.028, 0.150], [0.44, 0.048, 0.046, 0.150],
      [0.40, 0.052, 0.050, 0.140], [0.34, 0.050, 0.050, 0.110], [0.27, 0.070, 0.066, 0.070],
      [0.18, 0.100, 0.082, 0.030], [0.06, 0.116, 0.080, 0.008], [-0.08, 0.110, 0.070, -0.002],
      [-0.20, 0.084, 0.056, -0.012], [-0.30, 0.054, 0.040, -0.020], [-0.36, 0.034, 0.028, -0.024]
    ];
    const sp = [], ws = [], hs = [], cs = [];
    for (const [z, w, h, y] of trunk) { sp.push(V(0, y, z)); ws.push(w * L); hs.push(h * L); cs.push(fur); }
    Geo.loft(body, sp, ws, hs, cs, 14, 2.1, pale, 0.6);

    // Face: dark eyes, a nose, little ears, whiskers.
    for (const side of [1, -1]) {
      Geo.sphere(body, side * 0.034 * L, 0.168 * L, 0.452 * L, L * 0.012, 8, species.eyeColor);
      Geo.sphere(body, side * 0.04 * L, 0.172 * L, 0.458 * L, L * 0.004, 5, new THREE.Color(1, 1, 1));
      Geo.cone(body, side * 0.04 * L, 0.18 * L, 0.405 * L, L * 0.006, L * 0.016, 5, fur, flip);
      for (let k = 0; k < 3; k++) {
        const root = V(side * 0.018, 0.142 - k * 0.006, 0.49);
        Geo.thickFin(body, root, root.clone().add(V(0, 0.002, 0)), V(side * 0.09, 0.15 - k * 0.018, 0.47), pale);
      }
    }
    Geo.sphere(body, 0, 0.156 * L, 0.502 * L, L * 0.009, 6, dark);

    // Front flippers: long, broad paddles, each its own piece hinged at the
    // shoulder. A sea lion swims with these - it flies through the water on
    // them - and props itself up on them on land, so they have to move.
    // Built from the shoulder outward along +x, level; the animal turns them.
    const flipperGeo = (side) => {
      const m = new MeshData();
      const spine = [], w = [], h = [], c = [];
      const steps = 7;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        // Out, curving a little back towards the tip.
        spine.push(V(side * t * 0.19, -0.006 * t, -0.03 * t * t));
        // Chord (along z): broad in the middle, rounded at the tip.
        w.push(Math.max(0.004, 0.036 * Math.sin(Math.PI * SL.lerp(0.25, 1, t)) + 0.012 * (1 - t)) * L);
        h.push(SL.lerp(0.014, 0.004, t) * L);
        c.push(fur.clone().lerp(flip, SL.smoothstep(t / 0.4)));
      }
      Geo.loft(m, spine, w, h, c, 8, 2.4, flip, 0.3);
      m.computeNormals();
      return m.toGeometry();
    };
    const flippers = [1, -1].map((side) => ({ geometry: flipperGeo(side), pivot: V(side * 0.085, -0.01, 0.17), side }));

    // Back flippers, trailing behind as a pair: the piece that swings.
    const tailPivot = V(0, -0.02, -0.34);
    for (const side of [1, -1]) {
      const r = V(side * 0.02, -0.022, -0.34);
      Geo.thickFin(tailMesh, r, V(side * 0.1, -0.068, -0.52), V(side * 0.03, -0.06, -0.5), flip);
      Geo.thickFin(tailMesh, r, V(side * 0.07, -0.068, -0.55), V(side * 0.1, -0.068, -0.52), flip);
    }
    return finish(body, tailMesh, tailPivot, null, null, L, L * 0.1, null, flippers);
  }

  /**
   * An otter: a long slim body on short legs with little paws, a round head
   * with small ears, a dark nose and whiskers, and a thick tail that tapers to
   * a point. Built facing +z, centred, standing with its paws on y = -0.09 of
   * its length.
   */
  function buildOtter(species) {
    const L = Math.max(0.2, species.shape.length);
    const body = new MeshData(), tailMesh = new MeshData();
    const V = (x, y, z) => new THREE.Vector3(x * L, y * L, z * L);
    const fur = species.backColor, pale = species.bellyColor, dark = species.finColor;
    const black = new THREE.Color(0.03, 0.03, 0.04);
    // A long supple body: a broad flat head with a blunt muzzle, a thick neck
    // that barely narrows, a long back that arches a little, and wide hips.
    // [z, half width, half height, centre y]
    const trunk = [
      [0.50, 0.018, 0.016, 0.034], [0.485, 0.040, 0.032, 0.040], [0.455, 0.060, 0.046, 0.046],
      [0.415, 0.068, 0.052, 0.048], [0.37, 0.062, 0.050, 0.044], [0.32, 0.064, 0.056, 0.036],
      [0.24, 0.074, 0.066, 0.030], [0.13, 0.080, 0.072, 0.032], [0.02, 0.082, 0.074, 0.034],
      [-0.07, 0.078, 0.068, 0.028], [-0.13, 0.060, 0.054, 0.020], [-0.16, 0.040, 0.036, 0.014]
    ];
    const sp = [], ws = [], hs = [], cs = [];
    for (const [z, w, h, y] of trunk) { sp.push(V(0, y, z)); ws.push(w * L); hs.push(h * L); cs.push(fur); }
    Geo.loft(body, sp, ws, hs, cs, 16, 2.1, pale, 0.55);

    // The face: a pale muzzle, a big dark nose, eyes set high, small round
    // ears low on the sides of the head, and whiskers.
    patch(body, V(0, 0.03, 0.47), L * 0.04, L * 0.026, L * 0.03, pale);
    patch(body, V(0, 0.048, 0.503), L * 0.016, L * 0.011, L * 0.009, black);
    for (const side of [1, -1]) {
      Geo.sphere(body, side * 0.036 * L, 0.07 * L, 0.455 * L, L * 0.011, 8, black);
      Geo.sphere(body, side * 0.039 * L, 0.074 * L, 0.463 * L, L * 0.0035, 5, new THREE.Color(1, 1, 1));
      patch(body, V(side * 0.058, 0.074, 0.405), L * 0.008, L * 0.014, L * 0.012, fur);
      patch(body, V(side * 0.061, 0.074, 0.405), L * 0.004, L * 0.009, L * 0.007, dark);
      for (let k = 0; k < 3; k++) {
        const root = V(side * 0.03, 0.032 - k * 0.005, 0.485);
        Geo.thickFin(body, root, root.clone().add(V(0, 0.002, -0.004)), V(side * 0.11, 0.046 - k * 0.018, 0.455), pale);
      }

      // Legs: short and bent - shoulder down to an elbow, then forward to a
      // broad webbed paw flat on the ground. The back feet are bigger.
      for (const [z, out, big] of [[0.27, 0.062, 1], [-0.06, 0.066, 1.45]]) {
        const top = V(side * out, 0.0, z), knee = V(side * (out + 0.012), -0.05, z - 0.03),
          ankle = V(side * (out + 0.016), -0.082, z + 0.005);
        Geo.loft(body, [top, knee, ankle], [L * 0.036, L * 0.028, L * 0.022], [L * 0.04, L * 0.028, L * 0.02],
          [fur, fur, fur], 8, 2, pale, 0);
        const heel = V(side * (out + 0.016), -0.086, z);
        const toes = [-1, -0.33, 0.33, 1].map((k) => V(side * (out + 0.016 + k * 0.02 * big), -0.088, z + 0.045 * big));
        for (let k = 0; k < 3; k++) Geo.thickFin(body, heel, toes[k], toes[k + 1], dark);
        for (const toe of toes) Geo.sphere(body, toe.x, toe.y + 0.002 * L, toe.z, L * 0.006, 5, dark);
      }
    }

    // The tail: thick at the root and tapering all the way, a little flat -
    // the rudder it steers with in the water.
    const tailPivot = V(0, 0.014, -0.15);
    {
      const ts = [], tw = [], th = [], tc = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        ts.push(V(0, 0.014 - 0.03 * t + 0.012 * t * t, SL.lerp(-0.15, -0.48, t)));
        tw.push(SL.lerp(0.056, 0.012, Math.pow(t, 0.9)) * L);
        th.push(SL.lerp(0.044, 0.01, Math.pow(t, 0.9)) * L);
        tc.push(fur);
      }
      Geo.loft(tailMesh, ts, tw, th, tc, 10, 2.2, pale, 0.3);
    }
    return finish(body, tailMesh, tailPivot, null, null, L, L * 0.08);
  }

  function build(species) {
    if (species.profile === 'lizard') return buildLizard(species);
    if (species.profile === 'whale') return buildWhale(species);
    if (species.profile === 'orca') return buildOrca(species);
    if (species.profile === 'porpoise') return buildPorpoise(species);
    if (species.profile === 'turtle') return buildTurtle(species);
    if (species.profile === 'shark') return buildShark(species);
    if (species.profile === 'ray') return buildRay(species);
    if (species.profile === 'rustjaw') return buildRustjaw(species);
    if (species.profile === 'seal') return buildSeal(species);
    if (species.profile === 'otter') return buildOtter(species);
    if (species.profile === 'jelly') return buildJelly(species);
    if (species.profile === 'squid' || species.profile === 'octopus') return buildCephalopod(species);
    if (species.profile === 'star') return buildStar(species);
    if (species.profile === 'seahorse') return buildSeahorse(species);
    const S = species.shape;
    const body = new MeshData();
    const tailMesh = new MeshData();
    const jawMesh = new MeshData();
    // Teeth that only show when the mouth opens, for the species that want it.
    const teethMesh = new MeshData();

    // Smoother than they were: four in ten more rings along the body, and the
    // same again round it, so curves read as curves rather than as facets.
    const rings = SL.clamp(Math.round((S.spineSegments || 16) * 1.4), 24, 48);
    const length = Math.max(0.04, S.length);
    const maxHalfHeight = length * Math.max(0.01, S.height);
    const maxHalfWidth = length * Math.max(0.01, S.width);

    const spine = [];
    const halfWidths = [];
    const halfHeights = [];
    const ringColors = [];
    const dark = species.stripeColor || species.backColor.clone().multiplyScalar(0.25);

    for (let ring = 0; ring < rings; ring++) {
      const t = ring / (rings - 1);
      const { w, h } = profileAt(species.profile, t, S.bellyPosition);

      // Sharpen the snout by pulling in the first fifth of the body.
      const noseT = Math.min(t / 0.2, 1);
      const nose = Math.pow(noseT, 0.35 + S.noseSharpness * 0.9);

      spine.push(new THREE.Vector3(0, 0, t * length));
      halfWidths.push(maxHalfWidth * w * nose);
      halfHeights.push(maxHalfHeight * h * nose);

      // Stripes darken bands of rings.
      // Bold stripes are half and half, with crisp edges, like a zebra's.
      const band = Math.abs(Math.sin(t * Math.PI * S.stripes));
      // stripeCut narrows bold bands: the higher it is, the thinner each one.
      const cut = S.stripeCut || 0.62, soft = S.stripeCut ? 0.05 : 0.12;
      const stripe = S.stripes > 0 ? (S.boldStripes ? SL.smoothstep((band - cut) / soft) : Math.pow(band, 6)) : 0;
      const ringColor = species.backColor.clone().lerp(dark, stripe);
      // A thin black edge round each band, the way a clownfish's are outlined.
      if (species.stripeEdge && S.stripes > 0) {
        const edge = SL.clamp(1 - Math.abs(band - (cut - 0.04)) / 0.05, 0, 1) * (1 - stripe);
        ringColor.lerp(new THREE.Color(0.03, 0.03, 0.03), edge);
      }
      ringColors.push(ringColor);
    }

    // --- Pieces ---------------------------------------------------------------
    //
    // Almost everything is one rigid loft: a fish is stiff enough that yawing
    // the whole body and wagging the tail reads as swimming. A snake is not.
    // A serpentine body is cut into a chain of pieces, each with its own
    // object, so a wave can travel down the spine instead of the animal
    // swinging about as a plank. Neighbouring pieces share their boundary ring
    // and the loft caps both ends of each, so the joints stay closed however
    // far they bend.
    // Long swimmers (rustjaws, sharks, whales, seals, lizards...) bend too: a
    // few joints with a small swing each, so they swim in a gentle S instead
    // of as a stiff plank. Their looks do not change at all.
    const FLEX = { rustjaw: [4, 0.13], shark: [4, 0.12], whale: [4, 0.09], orca: [4, 0.1], porpoise: [3, 0.12],
      seal: [3, 0.16], otter: [3, 0.18], lizard: [4, 0.16], torpedo: [3, 0.1] };
    const flex = FLEX[species.profile];
    let wantPieces = S.bodySegments || 1;
    if (wantPieces <= 1 && flex && !S.rigid && (species.profile !== 'torpedo' || length >= 1.2)) {
      wantPieces = flex[0];
      if (!S.bodySwing || S.bodySwing === 0.24) S.bodySwing = flex[1];
    }
    const pieceCount = SL.clamp(Math.round(wantPieces), 1, 16);
    const radial = SL.clamp(Math.round((S.radialSegments || 10) * 1.4), 16, 24);
    const pieces = [];

    // Scales, on the body only (the skin shader draws them, on High): about
    // twenty-five along any fish, whatever its size.
    const scaleCell = S.noScales || species.profile === 'shrimp' ? 0 : length * 0.04;
    if (pieceCount === 1) {
      body.scale = scaleCell;
      Geo.loft(body, spine, halfWidths, halfHeights, ringColors,
        radial, S.crossSection, species.bellyColor, 0.85);
      body.scale = 0;
      // A body in one piece pivots about its middle, the way it always has.
      pieces.push({ mesh: body, frontZ: 0, originZ: length * 0.5 });
    } else {
      for (let i = 0; i < pieceCount; i++) {
        const from = Math.round(i * (rings - 1) / pieceCount);
        const to = Math.round((i + 1) * (rings - 1) / pieceCount);
        const mesh = i === 0 ? body : new MeshData();
        mesh.scale = scaleCell;
        Geo.loft(mesh, spine.slice(from, to + 1), halfWidths.slice(from, to + 1),
          halfHeights.slice(from, to + 1), ringColors.slice(from, to + 1),
          radial, S.crossSection, species.bellyColor, 0.85);
        mesh.scale = 0;
        // Each piece hangs off the joint at its own nose end.
        pieces.push({ mesh, frontZ: spine[from].z, originZ: spine[from].z });
      }
    }

    /** The piece a feature at this point along the spine belongs to. */
    const pieceFor = (z) => {
      for (let i = pieces.length - 1; i > 0; i--) if (z >= pieces[i].frontZ) return pieces[i];
      return pieces[0];
    };

    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const ringAt = (t) => SL.clamp(Math.round(t * (rings - 1)), 0, rings - 1);

    // Everything hung on the body goes onto whichever piece carries that part
    // of the spine, so it bends with the flesh underneath it. With one piece
    // these are exactly the calls they replaced.
    // Glass fins are built apart from the body, so they can be drawn see-through.
    const glass = species.glassFins ? new MeshData() : null;
    const addFin = (a, b, c, colour) => Geo.thickFin(glass || pieceFor((a.z + b.z + c.z) / 3).mesh, a, b, c, colour);
    const addSphere = (x, y, z, r, seg, colour) => Geo.sphere(pieceFor(z).mesh, x, y, z, r, seg, colour);
    const addQuad = (a, b, c, d, colour, flat) =>
      Geo.quadPoly(pieceFor((a.z + b.z + c.z + d.z) / 4).mesh, a, b, c, d, colour, flat);
    // Fins: the body's colour where they grow out of it, the fin colour,
    // lighter, out at the edge.
    const finBase = species.finColor.clone().lerp(species.backColor, 0.45);
    const finTip = species.finColor.clone().multiplyScalar(1.18).lerp(new THREE.Color(1, 1, 1), 0.06);
    const addStrip = (bases, tips, baseCol, tipCol) => {
      const z = (bases[0].z + bases[bases.length - 1].z) * 0.5;
      finStrip(glass || pieceFor(z).mesh, bases, tips, baseCol || finBase, tipCol || finTip, true,
        S.stiffFins ? 0 : length * 0.03);
    };
    const FINS = 8;

    /**
     * A fin running the length of a segmented body.
     *
     * One triangle pinned at two rings is fine on something rigid, but on a
     * chain it would span several pieces and tear itself apart as they bend.
     * This lays the fin down one ring-span at a time instead, so every span
     * rides the piece it grows out of.
     */
    const ribbon = (from, to, sign) => {
      const a = ringAt(from), b = ringAt(to);
      const crestAt = (ring) => {
        const t = (ring - a) / Math.max(1, b - a);
        return length * S.dorsalFin * Math.pow(Math.sin(Math.PI * SL.clamp(t, 0, 1)), 0.6);
      };
      for (let ring = a; ring < b; ring++) {
        const y0 = sign * halfHeights[ring] * 0.9;
        const y1 = sign * halfHeights[ring + 1] * 0.9;
        addQuad(
          V(0, y0, spine[ring].z),
          V(0, y1, spine[ring + 1].z),
          V(0, y1 + sign * crestAt(ring + 1), spine[ring + 1].z),
          V(0, y0 + sign * crestAt(ring), spine[ring].z),
          species.finColor, true);
      }
    };

    // --- Dorsal fin: a swept triangle riding the back -------------------------
    if (S.dorsalFin > 0.001) {
      if (pieceCount > 1) {
        ribbon(0.14, 0.97, 1);
      } else {
        // Swept back: tallest a third of the way along, falling away behind,
        // its edge raked towards the tail the way a real dorsal is.
        const H = length * S.dorsalFin, bases = [], tips = [];
        for (let i = 0; i <= FINS; i++) {
          const u = i / FINS;
          const r = ringAt(SL.lerp(0.32, 0.74, u));
          const y = halfHeights[r] * 0.88;
          const lift = H * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.35 + 0.02)), 0.75) * (1 - 0.35 * u);
          bases.push(V(0, y, spine[r].z));
          tips.push(V(0, y + Math.max(lift, length * 0.004), spine[r].z + H * 0.5 * Math.sin(Math.PI * u * 0.9)));
        }
        addStrip(bases, tips);
      }
    }

    // --- Ventral fin -----------------------------------------------------------
    if (S.ventralFin > 0.001) {
      if (pieceCount > 1) {
        ribbon(0.3, 0.97, -1);
      } else {
        const H = length * S.ventralFin, bases = [], tips = [];
        for (let i = 0; i <= FINS; i++) {
          const u = i / FINS;
          const r = ringAt(SL.lerp(0.5, 0.78, u));
          const y = -halfHeights[r] * 0.88;
          const drop = H * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.25 + 0.02)), 0.8);
          bases.push(V(0, y, spine[r].z));
          tips.push(V(0, y - Math.max(drop, length * 0.004), spine[r].z + H * 0.45 * Math.sin(Math.PI * u * 0.9)));
        }
        addStrip(bases, tips);
      }
    }

    // --- Pectoral fins: one per side, angled back -------------------------------
    if (S.sideFin > 0.001) {
      // A rounded fan behind the gill, lying back along the flank.
      const r = ringAt(0.3);
      const finLen = length * S.sideFin;
      for (const side of [1, -1]) {
        const bases = [], tips = [];
        for (let i = 0; i <= 6; i++) {
          const u = i / 6;
          const root = V(side * halfWidths[r] * 0.9, -halfHeights[r] * (0.05 + 0.2 * u), spine[r].z + finLen * 0.22 * u);
          const reach = finLen * (0.75 + 0.3 * Math.sin(Math.PI * u));
          const a = SL.lerp(0.25, 1.15, u);
          bases.push(root);
          if (species.glider) {
            // Wings: spread flat out to the side and swept back, a little
            // raised at the tips, the way a flying fish holds them to glide.
            tips.push(V(root.x + side * reach * (0.95 - 0.35 * u), root.y + reach * 0.06 * (1 - u),
              root.z + reach * (0.15 + 0.55 * u)));
          } else {
            tips.push(V(root.x + side * reach * 0.42 * Math.cos(a * 0.6), root.y - reach * Math.sin(a) * 0.45,
              root.z + reach * Math.cos(a * 0.55)));
          }
        }
        addStrip(bases, tips);
      }
      // A small pair of pelvic fins under the belly, for the fish-shaped ones.
      if (!S.noPelvic && species.profile !== 'shrimp' && !(S.legPairs > 0)) {
        const rp = ringAt(0.46), pl = Math.min(finLen * 0.6, length * 0.1);
        for (const side of [1, -1]) {
          const bases = [], tips = [];
          for (let i = 0; i <= 4; i++) {
            const u = i / 4;
            const root = V(side * halfWidths[rp] * 0.35, -halfHeights[rp] * 0.92, spine[rp].z + pl * 0.3 * u);
            bases.push(root);
            tips.push(V(root.x + side * pl * 0.25, root.y - pl * (0.55 + 0.25 * Math.sin(Math.PI * u)), root.z + pl * (0.45 + 0.35 * u)));
          }
          addStrip(bases, tips);
        }
      }
    }

    // --- Antennae: long, thin, swept forward from the head --------------------
    if (S.antennae > 0.001) {
      const r = ringAt(0.1);
      const reach = length * S.antennae;
      for (const side of [1, -1]) {
        const root = V(side * halfWidths[r] * 0.6, halfHeights[r] * 0.5, spine[r].z);
        addFin(
          root,
          root.clone().add(V(side * 0.02 * length, 0.02 * length, 0)),
          root.clone().add(V(side * reach * 0.35, reach * 0.28, reach)),
          species.finColor);
      }
    }

    // --- Long jointed legs, for the things that stand on stilts --------------
    //
    // A paddle is a triangle, and a triangle a metre long is a sail. A leg that
    // long has to be a leg: a thin tube out and up to a knee above the shell,
    // then a longer one down to a foot planted on the sea floor. `legStance`
    // is how high the body is carried, in body lengths, and the feet are put
    // exactly that far below it - the creature carries itself at the same
    // height, so they meet the sand.
    const jointed = S.legStyle === 'jointed';
    if (jointed) {
      const legLength = length * (S.legScale || 1);
      const stance = length * (S.legStance || 0.4);
      const thick = length * 0.045;
      const pairs = S.legPairs || 0;
      for (let i = 0; i < pairs; i++) {
        const t = SL.lerp(0.25, 0.7, pairs > 1 ? i / (pairs - 1) : 0.5);
        const r = ringAt(t);
        // Fanned out round the shell like the spokes of a wheel - the front
        // pairs reach well forward, the back ones well back - so eight legs
        // read as eight legs from any side rather than two bundles of stilts.
        const lean = pairs > 1 ? SL.lerp(1, -1, i / (pairs - 1)) : 0;
        for (const side of [1, -1]) {
          const root = V(side * halfWidths[r] * 0.85, 0, spine[r].z);
          const knee = V(side * (halfWidths[r] + legLength * 0.42), halfHeights[r] + legLength * 0.22,
            spine[r].z + lean * legLength * 0.3);
          const foot = V(side * (halfWidths[r] + legLength * (0.85 - Math.abs(lean) * 0.3)), -stance,
            spine[r].z + lean * legLength * 0.62);
          const mesh = pieceFor(spine[r].z).mesh;
          const colour = species.finColor;
          Geo.loft(mesh, [root, knee], [thick, thick * 0.8], [thick, thick * 0.8],
            [colour, colour], 6, 2, colour, 0);
          Geo.loft(mesh, [knee, foot], [thick * 0.8, thick * 0.3], [thick * 0.8, thick * 0.3],
            [colour, colour.clone().multiplyScalar(0.75)], 6, 2, colour, 0);
          Geo.sphere(mesh, knee.x, knee.y, knee.z, thick * 1.1, 6, colour);
          // A harmless thorn on every knee.
          Geo.cone(mesh, knee.x, knee.y + thick * 0.6, knee.z, thick * 0.55, thick * 3.2, 5,
            colour, species.bellyColor);
        }
      }
    }

    // --- Claws: two big pincers out in front -----------------------------------
    //
    // An arm from just behind the head, out and forward to a fat pincer with
    // a finger along its inside edge. Built before the body is recentred, when
    // the nose is at z = 0 and forward is toward -z.
    if (S.claws > 0) {
      const r = SL.clamp(ringAt(0.14), 1, rings - 1);
      const reach = length * S.claws;
      const thick = length * 0.03;
      const shell = species.backColor;
      const pale = species.bellyColor;
      // A pair, as a lobster has - or one, straight out under the chin, for
      // a fish that holds a single claw out in front of it.
      const single = S.clawCount === 1;
      for (const side of single ? [0] : [1, -1]) {
        const w = single ? 0 : halfWidths[r];
        const root = V(side * w * 0.8, -halfHeights[r] * 0.3, spine[r].z);
        const elbow = V(side * (w + reach * 0.35), -halfHeights[r] * 0.25, spine[r].z - reach * 0.25);
        const wrist = V(side * (w + reach * 0.32), -halfHeights[r] * 0.15, spine[r].z - reach * 0.55);
        const mid = V(side * (w + reach * 0.26), -halfHeights[r] * 0.12, spine[r].z - reach * 0.8);
        const tip = V(side * (w + reach * 0.18), -halfHeights[r] * 0.1, spine[r].z - reach * 1.02);
        const m = pieceFor(spine[r].z).mesh;
        Geo.loft(m, [root, elbow, wrist], [thick, thick * 0.9, thick * 1.1], [thick, thick * 0.9, thick * 1.1],
          [shell, shell, shell], 6, 2, shell, 0);
        // The pincer: broad and flat, tapering to its point.
        Geo.loft(m, [wrist, mid, tip], [thick * 2.6, thick * 2.3, thick * 0.6], [thick * 1.5, thick * 1.4, thick * 0.5],
          [shell, shell, shell], 8, 2.2, pale, 0.4);
        // The moving finger, along the inside of it - or, on a single claw,
        // along the top of it.
        if (single) {
          Geo.thickFin(m, V(0, mid.y + thick * 1.6, mid.z), V(0, mid.y + thick * 1.2, mid.z + thick * 2),
            V(0, tip.y + thick * 2.2, tip.z + thick * 0.5), shell.clone().multiplyScalar(0.8));
        } else {
          Geo.thickFin(m, V(mid.x - side * thick * 1.6, mid.y, mid.z), V(mid.x - side * thick * 1.2, mid.y, mid.z + thick * 2),
            V(tip.x - side * thick * 2.2, tip.y, tip.z + thick * 0.5), shell.clone().multiplyScalar(0.8));
        }
      }
    }

    // --- Spikes on the shell ---------------------------------------------------
    //
    // Upright thorns scattered over the top of the carapace. All show: the
    // animal that carries them has nothing to bite with.
    for (let i = 0; i < (S.shellSpikes || 0); i++) {
      // Golden-angle placement, so they spread evenly without a random draw.
      const a = i * 2.39996;
      const spread = Math.sqrt((i + 0.5) / S.shellSpikes);
      const t = SL.clamp(0.5 + Math.cos(a) * spread * 0.3, 0.15, 0.85);
      const r = ringAt(t);
      const x = Math.sin(a) * spread * halfWidths[r] * 0.75;
      const y = halfHeights[r] * Math.sqrt(Math.max(0, 1 - Math.pow(x / Math.max(halfWidths[r], 1e-4), 2))) * 0.92;
      Geo.cone(pieceFor(spine[r].z).mesh, x, y, spine[r].z, length * 0.022, length * 0.1, 5,
        species.finColor, species.bellyColor);
    }

    // --- Legs: small paired paddles under the thorax ---------------------------
    for (let i = 0; i < (jointed ? 0 : (S.legPairs || 0)); i++) {
      const t = SL.lerp(0.28, 0.62, S.legPairs > 1 ? i / (S.legPairs - 1) : 0.5);
      const r = ringAt(t);
      const legLength = length * (S.legScale || 0.11);

      // How far a limb hangs rather than reaches. One is a crab's leg, straight
      // down under the body; a quarter is a turtle's back flipper, held almost
      // flat out to the side. Defaulting to one leaves every legged animal
      // already in the game exactly as it was.
      const drop = S.legDrop !== undefined ? S.legDrop : 1;
      const reach = 0.7 + (1 - drop) * 1.1;

      for (const side of [1, -1]) {
        const root = V(side * halfWidths[r] * 0.8, -halfHeights[r] * 0.6, spine[r].z);
        addFin(
          root,
          root.clone().add(V(0, 0, legLength * (0.3 + (1 - drop) * 0.5))),
          root.clone().add(V(side * legLength * reach, -legLength * drop, -legLength * 0.2)),
          species.finColor);
      }
    }

    // --- Edges: a ring of sharp stone ridges round the middle ----------------
    //
    // Flat blades standing straight out from the body all the way round its
    // widest part, like the jagged rim of a broken stone.
    for (let i = 0; i < (S.edges || 0); i++) {
      const a = (i / S.edges) * Math.PI * 2;
      const r = ringAt(0.5);
      const ox = Math.cos(a), oy = Math.sin(a);
      const x = ox * halfWidths[r] * 0.92, y = oy * halfHeights[r] * 0.92;
      const len = length * (S.edgeSize || 0.14) * (i % 2 ? 0.75 : 1);
      addFin(
        V(x, y, spine[r].z - len * 0.45),
        V(x, y, spine[r].z + len * 0.45),
        V(x + ox * len, y + oy * len, spine[r].z),
        species.finColor);
    }

    // --- Back spikes -----------------------------------------------------------
    for (let i = 0; i < S.backSpikes; i++) {
      const t = SL.lerp(0.25, 0.8, S.backSpikes > 1 ? i / (S.backSpikes - 1) : 0.5);
      const r = ringAt(t);
      const len = length * 0.09;
      const y = halfHeights[r] * 0.95;
      addFin(
        V(0, y, spine[r].z - len * 0.4),
        V(0, y, spine[r].z + len * 0.4),
        V(0, y + len, spine[r].z - len * 0.3),
        species.finColor.clone().multiplyScalar(0.7));
    }

    // --- Eyes -------------------------------------------------------------------
    if (S.eyeSize > 0.001) {
      const r = SL.clamp(ringAt(S.eyePosition || 0.14), 1, rings - 1);
      const eyeRadius = length * S.eyeSize;
      for (const side of [1, -1]) {
        const ex = side * halfWidths[r] * 0.75;
        const ey = halfHeights[r] * (S.eyeHeight !== undefined ? S.eyeHeight : 0.45);

        // A pale ring behind the pupil, so an eye reads at a distance instead
        // of vanishing into a dark body.
        if (S.eyeRing) {
          addSphere(ex * 0.97, ey, spine[r].z, eyeRadius * 1.45, 7,
            new THREE.Color(0.92, 0.90, 0.84));
        }
        // A coloured iris round the pupil: gold, silver or the fish's own.
        const iris = species.irisColor || species.bellyColor.clone().lerp(new THREE.Color(0.96, 0.78, 0.32), 0.5);
        addSphere(ex, ey, spine[r].z, eyeRadius * 1.08, 10, iris);
        addSphere(ex + side * eyeRadius * 0.42, ey, spine[r].z, eyeRadius * 0.72, 9, species.eyeColor);
        // A glint: a speck of reflected light up and forward in each eye,
        // which is most of what makes an animal look alive rather than made.
        addSphere(ex + side * eyeRadius * 0.78, ey + eyeRadius * 0.3, spine[r].z + eyeRadius * 0.3,
          eyeRadius * 0.22, 5, new THREE.Color(1, 1, 1));
      }
    }

    // --- A little glass bell on the head (the Chimejaw) -------------------------
    if (S.bell) {
      const r = SL.clamp(ringAt(0.3), 1, rings - 1);
      const top = halfHeights[r] * 0.9, z = spine[r].z;
      const br = length * S.bell;
      const glass = new THREE.Color(0.78, 0.94, 1.0), rim = new THREE.Color(1.0, 1.0, 1.0);
      // A thin glass stalk curving up from the head...
      addSphere(0, top + br * 0.35, z, br * 0.22, 5, glass);
      addSphere(0, top + br * 0.75, z - br * 0.1, br * 0.2, 5, glass);
      addSphere(0, top + br * 1.15, z - br * 0.15, br * 0.22, 5, glass);
      // ...and the bell hanging from it, mouth down: a narrow crown that
      // widens to a flared, bright rim.
      const bz = z + br * 0.6, by = top + br * 1.35;
      addSphere(0, by + br * 0.55, bz, br * 0.35, 7, glass);
      addSphere(0, by + br * 0.25, bz, br * 0.55, 8, glass);
      addSphere(0, by - br * 0.1, bz, br * 0.72, 9, glass);
      addSphere(0, by - br * 0.42, bz, br * 0.86, 9, rim);
      // The clapper, hanging out under the rim.
      addSphere(0, by - br * 0.95, bz, br * 0.22, 6, new THREE.Color(0.70, 0.74, 0.80));
    }

    // --- Gill cover and lateral line -------------------------------------------
    //
    // A dark curved seam behind the head where the gill cover lies over the
    // gills, and a faint line along each flank: two small things that make a
    // fish read as a fish rather than as a smooth toy.
    const FISHY = ['torpedo', 'disc', 'arrow', 'triangle', 'boxy', 'ribbon', 'diamond', 'bulb'];
    if (FISHY.indexOf(species.profile) >= 0 && pieceCount === 1 && !S.noGill && !(S.legPairs > 0)) {
      const gr = SL.clamp(ringAt(0.24), 1, rings - 1);
      const seam = species.backColor.clone().lerp(species.bellyColor, 0.3).multiplyScalar(0.5);
      const w = length * 0.006;
      for (const side of [1, -1]) {
        const pts = [];
        for (let i = 0; i <= 8; i++) {
          const a = SL.lerp(-1.05, 1.05, i / 8);
          const bulge = Math.cos(a) * length * 0.025;
          const z = spine[gr].z - bulge;
          const rr = SL.clamp(ringAt(z / length), 1, rings - 1);
          pts.push([Math.cos(a), Math.sin(a) * 0.82, z, rr]);
        }
        for (let i = 0; i < pts.length - 1; i++) {
          const [c0, s0, z0, r0] = pts[i], [c1, s1, z1, r1] = pts[i + 1];
          const x0 = side * halfWidths[r0] * c0 * 1.015, y0 = halfHeights[r0] * s0;
          const x1 = side * halfWidths[r1] * c1 * 1.015, y1 = halfHeights[r1] * s1;
          addQuad(V(x0, y0, z0), V(x1, y1, z1), V(x1, y1, z1 + w), V(x0, y0, z0 + w), seam, true);
        }
        // The lateral line, from behind the gill to the tail.
        const line = species.bellyColor.clone().lerp(species.backColor, 0.55).multiplyScalar(1.08);
        for (let r = gr + 1; r < rings - 2; r++) {
          const y = halfHeights[r] * 0.12, y1 = halfHeights[r + 1] * 0.12;
          addQuad(V(side * halfWidths[r] * 1.008, y, spine[r].z), V(side * halfWidths[r + 1] * 1.008, y1, spine[r + 1].z),
            V(side * halfWidths[r + 1] * 1.008, y1 + w * 0.8, spine[r + 1].z), V(side * halfWidths[r] * 1.008, y + w * 0.8, spine[r].z),
            line, true);
        }
      }
    }

    // --- A mouth -------------------------------------------------------------------
    //
    // A short dark slit back from the tip of the snout, on every ordinary fish
    // that has not been given a jaw or a mouth line of its own.
    const noseRing = ringAt(0), forward = Math.sign(spine[noseRing].z - spine[ringAt(1)].z) || 1;
    if (FISHY.indexOf(species.profile) >= 0 && !(S.mouthLine > 0.001) && !(S.jawLength > 0.001) && !S.noMouth) {
      const front = SL.clamp(ringAt(0.015), 0, rings - 1), back = SL.clamp(ringAt(0.085), 1, rings - 1);
      const lip = species.backColor.clone().lerp(species.bellyColor, 0.5).multiplyScalar(0.28);
      const drop = length * 0.007;
      for (const side of [1, -1]) {
        addQuad(
          V(side * halfWidths[back] * 1.01, -halfHeights[back] * 0.12, spine[back].z),
          V(side * halfWidths[front] * 1.05, -halfHeights[front] * 0.05, spine[front].z),
          V(side * halfWidths[front] * 1.05, -halfHeights[front] * 0.05 - drop, spine[front].z),
          V(side * halfWidths[back] * 1.01, -halfHeights[back] * 0.12 - drop, spine[back].z),
          lip, true);
      }
    }

    // --- Barbels: whiskers hanging from the chin, catfish-style ------------------
    if (S.barbels > 0.001) {
      const r = SL.clamp(ringAt(0.06), 0, rings - 1);
      const reach = length * S.barbels;
      const whisker = species.finColor.clone().lerp(species.bellyColor, 0.3);
      const pairs = S.barbelPairs || 2;
      for (let k = 0; k < pairs; k++) {
        for (const side of [1, -1]) {
          const root = V(side * halfWidths[r] * (0.5 + 0.3 * k), -halfHeights[r] * (0.3 + 0.25 * k), spine[r].z);
          const bases = [], tips = [];
          const w = length * 0.006;
          for (let i = 0; i <= 5; i++) {
            const u = i / 5;
            // Out to the side, drooping, and trailing back as they go.
            const p = V(root.x + side * reach * 0.55 * u, root.y - reach * 0.35 * u * u - reach * 0.1 * k * u,
              root.z - forward * reach * 0.55 * u * u);
            bases.push(p.clone().add(V(0, w * (1 - u), 0)));
            tips.push(p.clone().add(V(0, -w * (1 - u), 0)));
          }
          finStrip(pieceFor(spine[r].z).mesh, bases, tips, whisker, whisker, false, 0);
        }
      }
    }

    // --- A banner: one ray of the back fin drawn out into a long streamer -------
    if (S.banner > 0.001) {
      const r = ringAt(0.34);
      const reach = length * S.banner;
      const bases = [], tips = [];
      const top = halfHeights[r] * 0.88 + length * (S.dorsalFin || 0.1) * 0.9;
      for (let i = 0; i <= 8; i++) {
        const u = i / 8;
        // Up off the top of the fin, then curving back over the tail.
        const p = V(0, top + reach * 0.45 * Math.sin(u * Math.PI * 0.55),
          spine[r].z - forward * reach * (u * u * 0.95));
        const w = length * 0.03 * (1 - u * 0.8);
        bases.push(p.clone().add(V(0, w, 0)));
        tips.push(p.clone().add(V(0, -w, 0)));
      }
      addStrip(bases, tips, finTip, species.bannerColor || finTip);
    }

    // --- A crest: a fin the whole length of the back, like an oarfish's ---------
    if (S.crest > 0.001) {
      const H = length * S.crest, bases = [], tips = [];
      const N = 24;
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const rr = ringAt(SL.lerp(0.04, 0.95, u));
        const y = halfHeights[rr] * 0.9;
        // Tallest at the head, a little ripple along it.
        const lift = H * (u < 0.08 ? 1.8 : 1) * (0.75 + 0.25 * Math.sin(u * Math.PI * 9));
        bases.push(V(0, y, spine[rr].z));
        tips.push(V(0, y + lift, spine[rr].z - forward * H * 0.2));
      }
      // In short lengths, so each goes with its own piece of a bending body.
      for (let i = 0; i < N; i += 2) {
        addStrip(bases.slice(i, i + 3), tips.slice(i, i + 3), species.crestColor || finBase, species.crestColor || finTip);
      }
    }

    // --- Spots ------------------------------------------------------------------
    //
    // The stripe term bands a whole ring at a time, which is the wrong shape
    // for a spotted animal entirely. These are small spheres set into the
    // flanks - the same trick the eyes use - laid out by golden-ratio steps
    // rather than randomly, so a species keeps the same markings every time
    // its body is built.
    if (S.spots > 0) {
      const spotColor = species.spotColor
        || species.backColor.clone().multiplyScalar(0.4);
      const spotRadius = length * (S.spotSize || 0.028);

      for (let i = 0; i < S.spots; i++) {
        const along = SL.lerp(0.16, 0.88, (i * 0.6180339887) % 1);
        const r = SL.clamp(ringAt(along), 1, rings - 1);
        // Spread up and down the flank as well as along it. On a sequence
        // of its own: 0.382 is one minus the 0.618 used along the body, which
        // tied the two together and laid every spot on one diagonal line.
        const lift = ((i * 0.7548776662 + 0.31) % 1) * 1.5 - 0.55;

        for (const side of [1, -1]) {
          addSphere(side * halfWidths[r] * 0.9, halfHeights[r] * lift, spine[r].z,
            spotRadius, 6, spotColor);
        }
      }
    }

    // --- Fur: a coat of short tufts, for fish that adapted to the cold -------
    //
    // Small cones set into the skin all over the body, swept back towards the
    // tail the way fur lies in moving water, in the body's own colours.
    if (S.fur > 0) {
      const furCols = [species.backColor, species.bellyColor, species.backColor.clone().lerp(species.bellyColor, 0.5)];
      const dir = new THREE.Vector3();
      // A thin coat looks bald and tight: every furry fish gets a full one.
      // Fish that swim in big schools get fewer, fatter tufts, to stay quick to draw.
      const big = (species.schoolSize || 1) >= 6;
      const nFur = Math.max(S.fur, big ? 520 : 900);
      for (let i = 0; i < nFur; i++) {
        // Scattered a little, so the tufts don't line up in rows.
        const h1 = Math.sin(i * 91.7) * 43758.5453, h2 = Math.sin(i * 17.3 + 4.1) * 24634.6345;
        const along = SL.lerp(0.1, 0.94, ((i * 0.6180339887) + (h1 - Math.floor(h1) - 0.5) * 0.02 + 1) % 1);
        // Between two rings, not snapped to one, or the fur grows in rows.
        const rf = SL.clamp(along * (rings - 1), 1, rings - 1.001), r = Math.floor(rf), u = rf - r;
        const a = ((i * 0.7548776662) % 1) * Math.PI * 2 + (h2 - Math.floor(h2) - 0.5) * 0.5;
        const ox = Math.sin(a), oy = Math.cos(a);
        const hw = SL.lerp(halfWidths[r], halfWidths[r + 1], u), hh = SL.lerp(halfHeights[r], halfHeights[r + 1], u);
        const root = V(ox * hw * 0.99, oy * hh * 0.99, SL.lerp(spine[r].z, spine[r + 1].z, u));
        // Out from the skin and back along the body (+z is towards the tail here).
        dir.set(ox, oy, 0).normalize();
        const len = length * Math.max(S.furLength || 0.06, 0.06) * (0.7 + ((i * 0.37) % 1) * 0.6);
        Geo.furTuft(pieceFor(root.z).mesh, root, dir, _furBack.set(0, 0, 1), len, length * Math.max(S.furThick || 0.012, 0.012) * (big ? 0.55 : 0.45),
          furCols[i % 3], furCols[(i + 1) % 3], i, 3);
      }
    }

    // --- A lure: a rod off the forehead with a light on the end -------------
    //
    // Its own mesh, drawn unlit, so the bulb reads as a light in the dark and
    // the rod as a dark line holding it - and hung from its root so it can
    // bob. Built in the creature's own frame, the one the body is recentred
    // into below, where the nose points down +Z.
    const lureMesh = new MeshData();
    let lurePivot = null;
    if (S.lure) {
      const r = SL.clamp(ringAt(0.12), 1, rings - 1);
      lurePivot = new THREE.Vector3(0, halfHeights[r] * 0.92, length * 0.5 - spine[r].z);
      const rod = [V(0, 0, 0), V(0, length * 0.12, length * 0.06), V(0, length * 0.17, length * 0.17),
        V(0, length * 0.13, length * 0.27)];
      const thin = length * 0.008;
      const dark = species.finColor.clone().multiplyScalar(0.8);
      Geo.loft(lureMesh, rod, [thin, thin, thin * 0.8, thin * 0.6], [thin, thin, thin * 0.8, thin * 0.6],
        [dark, dark, dark, dark], 5, 2, dark, 0);
      const glow = species.lureColor || new THREE.Color(0.45, 1.0, 0.85);
      Geo.sphere(lureMesh, 0, length * 0.115, length * 0.29, length * 0.035, 10, glow);
      lureMesh.computeNormals();
    }

    // --- A tusk straight out of the nose, like a narwhal's --------------------
    if (S.tusk) {
      const k = new MeshData();
      const ivory = new THREE.Color(0.94, 0.92, 0.84), tipC = new THREE.Color(0.99, 0.98, 0.94);
      Geo.cone(k, 0, 0, 0, length * 0.016, length * S.tusk, 6, ivory, tipC);
      pieceFor(0).mesh.append(k, new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, 0, length * 0.02));
    }

    // --- Eye-spot: a false eye by the tail, ringed in colour -----------------
    //
    // Real fish do this - the Oscar most famously - so that whatever goes for
    // the eye goes for the wrong end. A bright ring with a black middle, on
    // both flanks, just ahead of the tail.
    if (S.eyespot) {
      const r = SL.clamp(ringAt(0.86), 1, rings - 1);
      const ringColour = species.eyespotColor || new THREE.Color(1.0, 0.48, 0.10);
      const size = length * 0.05;
      for (const side of [1, -1]) {
        addSphere(side * halfWidths[r] * 0.92, halfHeights[r] * 0.15, spine[r].z, size, 9, ringColour);
        addSphere(side * (halfWidths[r] * 0.92 + size * 0.45), halfHeights[r] * 0.15, spine[r].z,
          size * 0.6, 8, new THREE.Color(0.03, 0.03, 0.03));
      }
    }

    // --- Mouth line: a dark seam along the jawline of a closed mouth ----------
    if (S.mouthLine > 0.001) {
      const mouthColor = species.backColor.clone().multiplyScalar(0.35);
      const back = SL.clamp(ringAt(0.30), 1, rings - 1);
      const front = SL.clamp(ringAt(0.04), 0, rings - 1);
      for (const side of [1, -1]) {
        addQuad(
          V(side * halfWidths[back] * 0.92, -halfHeights[back] * 0.1, spine[back].z),
          V(side * halfWidths[front] * 0.92, -halfHeights[front] * 0.1, spine[front].z),
          V(side * halfWidths[front] * 0.90, -halfHeights[front] * 0.1 - length * S.mouthLine, spine[front].z),
          V(side * halfWidths[back] * 0.90, -halfHeights[back] * 0.1 - length * S.mouthLine, spine[back].z),
          mouthColor, true);
      }
    }

    // --- Tail fin: its own mesh so it can wag -----------------------------------
    const tailSpan = length * Math.max(0.02, S.tailSweep);
    const tailHalf = length * Math.max(0.02, S.tailHeight);
    const tailPivot = new THREE.Vector3(0, 0, length * 0.97);
    {
      // Built around its own origin; the Object3D sits at tailPivot.
      // A real tail: a narrow root fanning out to a curved edge - deeply
      // forked, notched, or round, by tailFork - with rays, and the colour
      // fading from the body's at the root to the fin's at the edge.
      const fork = SL.clamp(S.tailFork, 0, 0.95);
      const n = 12, bases = [], tips = [];
      const rootH = Math.min(tailHalf * 0.32, length * 0.05);
      for (let i = 0; i <= n; i++) {
        const v = 1 - 2 * i / n, av = Math.abs(v);
        bases.push(V(0, rootH * v, 0));
        // Forked: the middle pulled in towards the root. Round: the middle
        // pushed out a little past the corners.
        // A big round tail is a veil: fuller, with a soft scalloped edge
        // and a little sag, as if it were trailing in the water.
        const veil = fork <= 0.08 && S.tailHeight >= 0.6;
        let reach = fork > 0.08
          ? SL.lerp(1 - fork, 1, Math.pow(av, 1.2))
          : 1 - (veil ? 0.32 * Math.pow(av, 3) : 0.18 * av * av);
        if (veil) reach *= 1 + 0.05 * Math.sin(v * Math.PI * 5.5);
        let y = tailHalf * Math.sin(v * Math.PI * 0.5) * (fork > 0.08 ? 1 : 0.92);
        if (veil) y = tailHalf * (Math.sin(v * Math.PI * 0.42) / Math.sin(Math.PI * 0.42)) - tailHalf * 0.16 * reach;
        tips.push(V(0, y, -tailSpan * reach));
      }
      finStrip(tailMesh, bases, tips, finBase, finTip, true, S.stiffFins ? 0 : length * 0.02);
    }

    // --- Hinged lower jaw for predators ------------------------------------------
    let jawPivot = null;
    if (S.jawLength > 0.001) {
      const jawLen = length * S.jawLength;
      const r = SL.clamp(ringAt(0.2), 1, rings - 1);
      jawPivot = new THREE.Vector3(0, -halfHeights[r] * 0.35, spine[r].z);

      const halfW = halfWidths[r] * 0.85;
      const jawColor = species.backColor.clone().multiplyScalar(0.6);

      if (S.jawTeeth === false) {
        // A filter feeder's jaw is a solid, rounded scoop rather than a thin
        // toothed wedge - built as its own little loft so it has volume and
        // reads as part of the animal instead of a plank hung off it.
        const jawSpine = [];
        const jawWidths = [];
        const jawHeights = [];
        const jawColors = [];
        const jawRings = 6;

        for (let i = 0; i < jawRings; i++) {
          const t = i / (jawRings - 1);
          jawSpine.push(V(0, 0, t * jawLen));
          jawWidths.push(halfW * SL.lerp(1, 0.45, t * t));
          jawHeights.push(jawLen * SL.lerp(0.16, 0.07, t));
          jawColors.push(jawColor.clone().multiplyScalar(SL.lerp(1, 0.85, t)));
        }

        Geo.loft(jawMesh, jawSpine, jawWidths, jawHeights, jawColors, 8, 2.2,
          species.bellyColor, 0.5);

        // Baleen: short plates hanging inside the mouth, not off its edges.
        const plates = 11;
        const plateColor = new THREE.Color(0.14, 0.13, 0.12);
        for (let i = 0; i < plates; i++) {
          const t = i / (plates - 1);
          const z = SL.lerp(jawLen * 0.85, jawLen * 0.15, t);
          const w = halfW * SL.lerp(0.42, 0.88, t) * 0.82;
          const drop = jawLen * 0.075;
          const thickness = jawLen * 0.012;

          for (const side of [1, -1]) {
            Geo.quadPoly(jawMesh,
              V(side * w, jawLen * 0.05, z - thickness),
              V(side * w, jawLen * 0.05, z + thickness),
              V(side * w * 0.9, jawLen * 0.05 + drop, z + thickness),
              V(side * w * 0.9, jawLen * 0.05 + drop, z - thickness),
              plateColor, true);
          }
        }
      } else {
        // A predator's jaw: a thin wedge running forward, lined with teeth.
        Geo.quadPoly(jawMesh,
          V(-halfW, 0, 0), V(halfW, 0, 0),
          V(halfW * 0.35, -jawLen * 0.12, jawLen), V(-halfW * 0.35, -jawLen * 0.12, jawLen),
          jawColor, true);

        // Ivory by default. A species can give its own palette, one colour
        // per tooth in turn - a rustjaw's are stained grey and brown from the
        // metal it chews, and no two quite the same.
        const ivory = new THREE.Color(0.92, 0.90, 0.82);
        const palette = (S.toothColors || []).map((c) => new THREE.Color(c[0], c[1], c[2]));
        // And they can be kept in their own mesh, shown only while the mouth
        // is open: a lower jaw's teeth point up, and at the front of a head
        // that narrows to a snout they poke out through the face when it is
        // shut, which reads as something stuck in its mouth.
        const into = S.hiddenTeeth ? teethMesh : jawMesh;
        const teeth = 6;
        for (let i = 0; i < teeth; i++) {
          const t = i / (teeth - 1);
          const z = SL.lerp(jawLen * 0.9, jawLen * 0.1, t);
          const w = SL.lerp(halfW * 0.4, halfW * 0.9, t);
          let k = 0;
          for (const side of [1, -1]) {
            const colour = palette.length ? palette[(i * 2 + k) % palette.length] : ivory;
            // A little uneven, too, when they are not ivory.
            const len = jawLen * 0.22 * SL.lerp(1, 0.6, t) * (palette.length ? 0.8 + ((i * 7 + k * 3) % 5) * 0.09 : 1);
            Geo.thickFin(into,
              V(side * w, 0, z - len * 0.3),
              V(side * w, 0, z + len * 0.3),
              V(side * w * 0.9, len, z),
              colour);
            k++;
          }
        }
      }
    }

    tailMesh.computeNormals();
    if (!jawMesh.isEmpty) jawMesh.computeNormals();
    if (!teethMesh.isEmpty) teethMesh.computeNormals();

    // The loft grows nose-at-origin toward +Z, but Object3D.lookAt() points an
    // object's +Z at its target - so a body used as built swims tail-first.
    // Turning each piece end for end puts the nose at +Z (forward) and the
    // tail root at -Z, and drops its origin on the joint it hangs from: the
    // middle of a body in one piece, the front of a link in a chain.
    //
    // The tail and jaw are separate objects positioned at the pivots below, and
    // both are authored along this corrected axis already: the tail fin sweeps
    // back toward -Z and the jaw runs forward toward +Z.
    const recentreAt = (originZ) => new THREE.Matrix4()
      .makeRotationY(Math.PI)
      .premultiply(new THREE.Matrix4().makeTranslation(0, 0, originZ));

    const jawPiece = jawPivot ? pieces.indexOf(pieceFor(jawPivot.z)) : 0;
    const segments = pieces.map((piece, i) => {
      piece.mesh.computeNormals();
      const centred = new MeshData();
      centred.append(piece.mesh, recentreAt(piece.originZ));
      const next = pieces[i + 1];
      return {
        geometry: centred.toGeometry(),
        // How far back the next joint sits, which is where the next link hangs.
        span: next ? next.originZ - piece.originZ : 0
      };
    });

    // The tail always belongs to the hindmost piece; the jaw to whichever piece
    // carries the head.
    tailPivot.applyMatrix4(recentreAt(pieces[pieces.length - 1].originZ));
    if (jawPivot) jawPivot.applyMatrix4(recentreAt(pieces[jawPiece].originZ));

    let glassGeometry = null;
    if (glass && glass.count) {
      glass.computeNormals();
      const centred = new MeshData();
      centred.append(glass, recentreAt(pieces[0].originZ));
      glassGeometry = centred.toGeometry();
    }

    return {
      glass: glassGeometry,
      body: segments[0].geometry,
      // One entry for a rigid animal, several for a serpentine one. Each is
      // parented to the one in front of it, so bending a joint carries
      // everything behind it around with it.
      segments,
      // Where the head of the chain sits in the creature's own frame: a body in
      // one piece is already centred, a chain hangs back from its nose.
      rootOffset: new THREE.Vector3(0, 0, pieces.length > 1 ? length * 0.5 : 0),
      tailSegment: segments.length - 1,
      jawSegment: jawPiece,
      tail: tailMesh.toGeometry(),
      jaw: jawMesh.isEmpty ? null : jawMesh.toGeometry(),
      teeth: teethMesh.isEmpty ? null : teethMesh.toGeometry(),
      lure: lureMesh.isEmpty ? null : lureMesh.toGeometry(),
      lurePivot,
      // Where the light on the end sits, from the lure's root, for its glow.
      lureBulb: lurePivot ? { y: length * 0.115, z: length * 0.29, r: length * 0.035 } : null,
      tailPivot,
      jawPivot,
      length,
      radius: Math.max(maxHalfWidth, maxHalfHeight)
    };
  }

  // A school of ten shares one shape, so build each species once.
  const cache = {};
  /**
   * Hand-built long swimmers (rustjaws, orcas, sharks...) come out in one
   * stiff piece. Cut the back half into a few links, so a gentle wave can run
   * down it: the head stays steady, the rear bends. The looks do not change.
   */
  const SPLIT = { rustjaw: 4, shark: 4, orca: 4, whale: 4, porpoise: 3, seal: 3, otter: 3, lizard: 4 };
  function splitStiff(built, species) {
    const n = SPLIT[species.profile];
    if (!n || built.segments.length !== 1 || species.shape.rigid || !built.tail) return built;
    let g = built.segments[0].geometry;
    if (g.index) g = g.toNonIndexed();
    const pos = g.attributes.position;
    if (!pos || pos.count < 30) return built;
    g.computeBoundingBox();
    const zMax = g.boundingBox.max.z, zMin = g.boundingBox.min.z, len = zMax - zMin;
    // Joints from just behind the middle back toward the tail.
    const joints = [];
    for (let k = 1; k < n; k++) joints.push(zMax - len * (0.5 + 0.36 * k / n));
    const origin = [0].concat(joints);
    const names = Object.keys(g.attributes);
    const out = origin.map(() => { const o = {}; for (const nm of names) o[nm] = []; return o; });
    const tri = pos.count / 3;
    for (let t = 0; t < tri; t++) {
      const cz = (pos.getZ(t * 3) + pos.getZ(t * 3 + 1) + pos.getZ(t * 3 + 2)) / 3;
      let piece = 0;
      while (piece < joints.length && cz < joints[piece]) piece++;
      for (const nm of names) {
        const at = g.attributes[nm], size = at.itemSize;
        for (let v = 0; v < 3; v++) for (let c = 0; c < size; c++) {
          let val = at.array[(t * 3 + v) * size + c];
          if (nm === 'position' && c === 2) val -= origin[piece];
          out[piece][nm].push(val);
        }
      }
    }
    if (out.some((o) => !o.position.length)) return built;
    const segments = out.map((o, i) => {
      const geo = new THREE.BufferGeometry();
      for (const nm of names) geo.setAttribute(nm, new THREE.BufferAttribute(new Float32Array(o[nm]), g.attributes[nm].itemSize));
      return { geometry: geo, span: i < origin.length - 1 ? origin[i] - origin[i + 1] : 0 };
    });
    const last = origin[origin.length - 1];
    return Object.assign({}, built, {
      segments,
      body: segments[0].geometry,
      tailSegment: segments.length - 1,
      jawSegment: 0,
      tailPivot: built.tailPivot.clone().sub(new THREE.Vector3(0, 0, last))
    });
  }

  SL.buildBody = function (species) {
    // A species that changes coat from planet to planet is built once per coat.
    const key = species.id + (species.variant ? '|' + species.variant : '');
    if (!cache[key]) {
      let built = build(species);
      built = splitStiff(built, species);
      if (built.segments.length > 1 && SPLIT[species.profile] && !species.shape._flexSwing) {
        species.shape._flexSwing = true;
        if (!species.shape.bodySwing || species.shape.bodySwing === 0.24) species.shape.bodySwing = 0.12;
      }
      // Shared across every individual of the species and across worlds, so
      // world teardown must not dispose these.
      for (const geometry of [built.tail, built.jaw, built.teeth, built.lure, built.glass].concat(built.segments.map((s) => s.geometry), (built.wings || []).map((w) => w.geometry))) {
        if (geometry) geometry.userData.shared = true;
      }
      cache[key] = built;
    }
    return cache[key];
  };
  SL.profileAt = profileAt;

  /**
   * The whole body as one group, every link in its place: for places that just
   * show an animal (the base tank, the rocket) rather than animate each joint.
   * Returns the group and where the tail and jaw should hang.
   */
  SL.assembleBody = function (built, material) {
    const root = new THREE.Group();
    let parent = root;
    const segs = [];
    built.segments.forEach((seg, i) => {
      const m = new THREE.Mesh(seg.geometry, material);
      if (i === 0) m.position.copy(built.rootOffset || new THREE.Vector3());
      else m.position.set(0, 0, -built.segments[i - 1].span);
      parent.add(m);
      parent = m;
      segs.push(m);
    });
    const many = segs.length > 1;
    return { root, segs, tailParent: many ? segs[built.tailSegment] : root, jawParent: many ? segs[built.jawSegment] : root };
  };
})(window.SL);
