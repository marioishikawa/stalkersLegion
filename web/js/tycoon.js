/**
 * Aquarium Simulator: a world mode of its own.
 *
 * No diver and no sea. You run a public aquarium: build glass tanks in the
 * hall, order fish from every planet through NASA's deep space delivery (a
 * rocket really lands on the pad outside with each order), decorate the
 * tanks, keep them fed and clean, and set the ticket price. Visitors walk in,
 * pay, and wander from tank to tank; the better the show, the more come. Buy
 * more land to grow the hall. Nearly everything can be changed: the name, the
 * colours of the walls, floor and lamps, every tank's water, sand and light,
 * the names of the fish.
 *
 * It runs in its own scene on the game's renderer, with its own controls and
 * its own panels, and it saves into the world record as `world.tycoon`.
 */
(function (SL) {
  'use strict';

  const SIZES = new Proxy({
    small: { name: 'Nano Tank', w: 3, h: 1.8, d: 1.6, cap: 8, cost: 300, maxLen: 0.6 },
    medium: { name: 'Reef Tank', w: 5, h: 2.4, d: 2.6, cap: 20, cost: 1200, maxLen: 1.6 },
    large: { name: 'Big Tank', w: 8, h: 3.4, d: 4, cap: 45, cost: 4000, maxLen: 5 },
    giant: { name: 'Mega Tank', w: 13, h: 5, d: 7, cap: 120, cost: 15000, maxLen: Infinity },
    titan: { name: 'Titan Tank', w: 22, h: 6, d: 11, cap: 260, cost: 60000, maxLen: Infinity },
    // Goes up through both floors: needs the second floor, and stands on the ground floor.
    tower: { name: 'Tower Tank', w: 16, h: 13.4, d: 10, cap: 360, cost: 140000, maxLen: Infinity, floors: 2 }
  }, {
    // No Limits tanks grow to any size: 'x30x12x24' is 30 wide, 12 high, 24 deep.
    get(all, key) {
      if (key in all || typeof key !== 'string') return all[key];
      const m = /^x(\d+)x(\d+)x(\d+)$/.exec(key);
      if (!m) return undefined;
      const w = +m[1], h = +m[2], d = +m[3];
      all[key] = { name: 'Ocean Tank', w, h, d, cap: Math.round(w * d), cost: 0, maxLen: Infinity, grown: true };
      // Too tall for one storey: it goes up through the floor above.
      if (h + 0.9 > 7.5 - 0.6) all[key].floors = 2;
      return all[key];
    }
  });
  const SIZE_ORDER = ['small', 'medium', 'large', 'giant', 'titan', 'tower'];
  const CELL_W = 17, CELL_D = 12, PLINTH = 0.9;
  const ROOF_H = 7.5;        // the walls: tall enough for a Mega Tank on its stand
  const DAY = 150;           // real seconds in a day at 1x
  const MAX_COLS = 10, MAX_ROWS = 8, BIG_COLS = 18, BIG_ROWS = 14;

  /** Buildings for the grounds, each bought once, each with a use. */
  const EXTRAS = [
    { id: 'giftshop', name: 'Gift Shop', cost: 3000, color: 0xf27ea9, blurb: 'Every visitor spends $3 on plush fish and snow globes.' },
    { id: 'cafe', name: 'Seaside Café', cost: 5000, color: 0xf0c03a, blurb: 'Every visitor spends $4 on lunch.' },
    { id: 'parking', name: 'Car Park', cost: 4000, color: 0x55585c, blurb: '30% more visitors can get here.' },
    { id: 'billboard', name: 'Billboard', cost: 2500, color: 0x3f8fe0, blurb: 'Advertising: 15% more visitors.' },
    { id: 'playground', name: 'Playground', cost: 3500, color: 0x55b867, blurb: 'Families love it: 10% more visitors, and the aquarium is more fun.' },
    { id: 'touchpool', name: 'Touch Pool', cost: 6000, color: 0x2fb5b0, blurb: 'Kids can touch starfish and crabs. A big boost to how good the aquarium is.' },
    { id: 'vet', name: 'Fish Vet', cost: 7000, color: 0xeeeeee, blurb: 'Sick fish get better twice as fast, and get sick half as fast.' },
    { id: 'staff', name: 'Staff Room', cost: 8000, color: 0xb45ad8, blurb: 'Cleaners: every tank slowly cleans itself.' },
    { id: 'lab', name: 'Research Lab', cost: 9000, color: 0xdfe8ee, blurb: 'Babies are born much more often.' },
    { id: 'pad2', name: 'Second NASA Pad', cost: 12000, color: 0xffd23a, blurb: 'NASA deliveries arrive twice as fast.' }
  ];

  const DECOR = [
    { type: 'kelp', name: 'Kelp', cost: 30, scale: 0.35 },
    { type: 'seagrass', name: 'Sea grass', cost: 15, scale: 0.6 },
    { type: 'coralFan', name: 'Fan coral', cost: 60, scale: 0.5 },
    { type: 'brainCoral', name: 'Brain coral', cost: 70, scale: 0.5 },
    { type: 'staghorn', name: 'Staghorn coral', cost: 70, scale: 0.5 },
    { type: 'tableCoral', name: 'Table coral', cost: 80, scale: 0.5 },
    { type: 'anemone', name: 'Anemone', cost: 50, scale: 0.6 },
    { type: 'barrelSponge', name: 'Barrel sponge', cost: 55, scale: 0.45 },
    { type: 'seaWhip', name: 'Sea whip', cost: 40, scale: 0.4 },
    { type: 'tubeWorms', name: 'Tube worms', cost: 45, scale: 0.45 },
    { type: 'giantClam', name: 'Giant clam', cost: 120, scale: 0.6 },
    { type: 'urchins', name: 'Urchins', cost: 25, scale: 0.6 },
    { type: 'boulder', name: 'Rock', cost: 20, scale: 0.3 },
    { type: 'pebbles', name: 'Pebbles', cost: 10, scale: 0.6 },
    { type: 'rockArch', name: 'Rock arch', cost: 150, scale: 0.2 },
    { type: 'anchor', name: 'Old anchor', cost: 90, scale: 0.45 },
    { type: 'glowPod', name: 'Glow pods', cost: 100, scale: 0.5 }
  ];

  const PLANETS = [
    { n: 3, name: 'Earth', trip: 8, mark: 1.0 },
    { n: 1, name: 'Staqrust', trip: 14, mark: 1.2 },
    { n: 2, name: 'Vireth', trip: 18, mark: 1.3 },
    { n: 4, name: 'Frostmere', trip: 22, mark: 1.4 },
    { n: 5, name: 'The Last World', trip: 30, mark: 1.8 }
  ];

  /** Goals: each pays a bonus once, the first time it is reached. */
  const GOALS = [
    { id: 'tank1', name: 'Build your first tank', reward: 200, test: (T) => T.state.tanks.length >= 1 },
    { id: 'fish1', name: 'Get your first fish from NASA', reward: 150, test: (T, a) => a.fish >= 1 },
    { id: 'sp5', name: 'Show 5 different species', reward: 600, test: (T, a) => a.species >= 5 },
    { id: 'sp10', name: 'Show 10 different species', reward: 1500, test: (T, a) => a.species >= 10 },
    { id: 'sp25', name: 'Show 25 different species', reward: 5000, test: (T, a) => a.species >= 25 },
    { id: 'sp50', name: 'Show 50 different species', reward: 15000, test: (T, a) => a.species >= 50 },
    { id: 'planets', name: 'Animals from all five planets', reward: 6000, test: (T) => T.planetsShown() >= 5 },
    { id: 'lev', name: 'A leviathan in your aquarium', reward: 12000, test: (T) => T.hasLeviathan() },
    { id: 'v100', name: '100 visitors', reward: 800, test: (T) => T.state.stats.visitors >= 100 },
    { id: 'v1000', name: '1,000 visitors', reward: 5000, test: (T) => T.state.stats.visitors >= 1000 },
    { id: 'v10000', name: '10,000 visitors', reward: 25000, test: (T) => T.state.stats.visitors >= 10000 },
    { id: 'star3', name: 'Reach a 3 star rating', reward: 2500, test: (T, a) => a.rating >= 3 },
    { id: 'star5', name: 'Reach a 5 star rating', reward: 20000, test: (T, a) => a.rating >= 4.95 },
    { id: 'baby', name: 'A baby is born', reward: 700, test: (T) => (T.state.stats.babies || 0) >= 1 },
    { id: 'decor20', name: 'Place 20 decorations', reward: 1200, test: (T) => T.state.tanks.reduce((n, t) => n + t.decor.length, 0) >= 20 },
    { id: 'full', name: 'Have 12 tanks', reward: 8000, test: (T) => T.state.tanks.length >= 12 },
    { id: 'floor2', name: 'Build a second floor', reward: 5000, test: (T) => (T.state.floors || 1) > 1 },
    { id: 'mega', name: 'Build a Mega Tank', reward: 3000, test: (T) => T.state.tanks.some((t) => t.size === 'giant') },
    { id: 'show5', name: 'Put on 5 feeding shows', reward: 2500, test: (T) => (T.state.stats.shows || 0) >= 5 },
    { id: 'team', name: 'Hire all four kinds of staff', reward: 3000, test: (T) => STAFF.every((j) => T.hired(j.id)) },
    { id: 'rich', name: 'Have $100,000 in the bank', reward: 10000, test: (T) => !T.state.infinite && T.state.money >= 100000 }
  ];

  /** Staff you can hire: each is paid once a month (every MONTH days) and can be let go any time. */
  const MONTH = 10;
  const STAFF = [
    { id: 'keeper', name: 'Fish Keeper', pay: 1200, vest: 0x3cb4d8, blurb: 'Feeds every fish. Orders food when low.' },
    { id: 'cleaner', name: 'Tank Cleaner', pay: 1000, vest: 0x5dd37a, blurb: 'Keeps every tank clean.' },
    { id: 'doctor', name: 'Fish Doctor', pay: 1500, vest: 0xf4f4f4, blurb: 'Sick fish get better fast.' },
    { id: 'handler', name: 'Delivery Handler', pay: 800, vest: 0xffa030, blurb: 'Puts bagged fish in their tanks.' },
    { id: 'guide', name: 'Tour Guide', pay: 1400, vest: 0xe0508f, blurb: 'Tickets +30%. Crowds tip.' }
  ];

  const $ = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = (v) => '$' + Math.floor(v).toLocaleString('en-US');

  // --- Species facts -------------------------------------------------------

  const info = {};
  function facts(s) {
    if (info[s.id]) return info[s.id];
    const L = (s.shape && s.shape.length) || s.length || 0.5;
    let home = PLANETS[0];
    if (SL.Planet) {
      for (const p of PLANETS) if (SL.Planet.livesOn(s, p.n)) { home = p; break; }
    }
    const harm = SL.harmOf ? SL.harmOf(s) : { amount: 1 };
    const fierce = s.diet === 'carnivore' || s.diet === 'ambusher' || s.biteDamage || s.swallowsWhole;
    let price = 15 + L * 35 + L * L * 30;
    if (fierce) price *= 1.6;
    if (s.glow > 0.35) price *= 1.3;
    if (s.leviathan) price = Math.max(price * 3, 25000);
    price = Math.round(price * home.mark / 5) * 5;
    const size = SIZE_ORDER.find((k) => L <= SIZES[k].maxLen) || 'giant';
    const units = Math.max(1, Math.min(80, Math.ceil(L * 3)));
    info[s.id] = { L, home, price, size, units, fierce: !!fierce, harm: typeof harm.amount === 'number' ? harm.amount : 100 };
    return info[s.id];
  }

  /**
   * Animals that may not share a tank. Returns why, or null.
   * `names` is the species ids already in the tank, with the newcomer added.
   */
  const isShark = (id) => id === 'shark' || /shark/i.test(id) || /Shark/.test((SL.Species.list.find((x) => x.id === id) || {}).name || '');
  function forbidden(ids) {
    const count = (id) => ids.filter((x) => x === id).length;
    if (count('whiteeyelev') && count('eliteblackeye') >= 2) {
      return 'The White Eye Leviathan and two Elite Black Eyes would go to war - they can never share a tank.';
    }
    if (count('glimmerfin') && ids.some(isShark)) {
      return 'A Glimmerfin can never live with a shark.';
    }
    return null;
  }

  function catalogue() {
    return SL.Species.list.filter((s) => !s.uncatalogued && s.profile && !s.noTank);
  }

  // --- Meshes --------------------------------------------------------------

  let MAT = null;
  function materials() {
    if (MAT) return MAT;
    MAT = {
      surface: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.0, side: THREE.DoubleSide }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      jelly: new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }),
      glass: new THREE.MeshStandardMaterial({ color: 0xcfefff, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.1, depthWrite: false }),
      frame: new THREE.MeshStandardMaterial({ color: 0x2b3238, roughness: 0.4, metalness: 0.6 }),
      plain: (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })
    };
    return MAT;
  }

  const bodies = {};
  /** How far each kind of body bends from nose to tail while swimming, in radians. */
  const BEND = { turtle: 0.04, boxy: 0.12, disc: 0.2, bulb: 0.15, jelly: 0, star: 0, octopus: 0.1, squid: 0.12,
    seahorse: 0.08, triangle: 0.15, diamond: 0.15, ray: 0.15, crab: 0, shrimp: 0.25, seal: 0.35, otter: 0.4,
    whale: 0.3, orca: 0.3, porpoise: 0.3, lizard: 0.4, eel: 1.1, ribbon: 1.0, torpedo: 0.5, arrow: 0.45, shark: 0.5, rustjaw: 0.5 };
  BEND.lizard = 0.3;

  function fishMesh(s) {
    const m = materials();
    const built = bodies[s.id] || (bodies[s.id] = SL.buildBody(s));
    const mat = s.glow > 0.35 ? m.glow : (s.translucent ? m.jelly : m.surface);
    const root = new THREE.Group();
    const segs = [];
    let parent = root;
    built.segments.forEach((seg, i) => {
      const mesh = new THREE.Mesh(seg.geometry, mat);
      if (i === 0) mesh.position.copy(built.rootOffset);
      else mesh.position.set(0, 0, -built.segments[i - 1].span);
      parent.add(mesh);
      parent = mesh;
      segs.push(mesh);
    });
    let tail = null;
    if (built.tail) {
      tail = new THREE.Mesh(built.tail, mat);
      tail.position.copy(built.tailPivot);
      (segs.length > 1 ? segs[built.tailSegment] : root).add(tail);
    }
    if (built.glass) segs[0].add(new THREE.Mesh(built.glass, m.jelly));
    if (built.jaw) {
      const jaw = new THREE.Mesh(built.jaw, mat);
      jaw.position.copy(built.jawPivot);
      (segs.length > 1 ? segs[built.jawSegment] : root).add(jaw);
    }
    const wings = (built.wings || []).map((w) => {
      const mesh = new THREE.Mesh(w.geometry, mat);
      mesh.position.copy(w.pivot);
      mesh.userData.side = w.side;
      root.add(mesh);
      return mesh;
    });
    if (built.lure) {
      const lure = new THREE.Mesh(built.lure, m.glow);
      lure.position.copy(built.lurePivot);
      root.add(lure);
    }
    return { root, segs, tail, wings, length: built.length, radius: built.radius };
  }

  function rocketMesh() {
    const g = new THREE.Group();
    const white = materials().plain(0xeef2f5), dark = materials().plain(0x1d2a3a), red = materials().plain(0xd8342c);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 9, 20), white);
    body.position.y = 5.5; g.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.2, 20), white);
    nose.position.y = 11.6; g.add(nose);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.6, 20), dark);
    band.position.y = 8.2; g.add(band);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.55, 0.5, 20), red);
    stripe.position.y = 3.2; g.add(stripe);
    const win = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), new THREE.MeshStandardMaterial({ color: 0x5ad0ff, emissive: 0x1a6a90 }));
    win.position.set(0, 7, 1.35); g.add(win);
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.6, 1.8), red);
      const a = i * Math.PI / 2;
      fin.position.set(Math.sin(a) * 1.7, 1.6, Math.cos(a) * 1.7);
      fin.rotation.y = a;
      g.add(fin);
    }
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, 1.0, 16), dark);
    bell.position.y = 0.6; g.add(bell);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4, 14), new THREE.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: 0.85 }));
    flame.rotation.x = Math.PI; flame.position.y = -1.9; g.add(flame);
    g.userData.flame = flame;
    // A crate hangs off its side until it lands.
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.2), materials().plain(0x3b82c4));
    crate.position.set(2.4, 0.6, 0);
    g.add(crate);
    g.userData.crate = crate;
    return g;
  }

  // --- Visitors ----------------------------------------------------------------

  const PGEO = {};
  function pgeo() {
    if (PGEO.ready) return PGEO;
    PGEO.limb = new THREE.CylinderGeometry(1, 0.85, 1, 10);
    PGEO.limb.translate(0, -0.5, 0);          // hangs down from its joint
    PGEO.ball = new THREE.SphereGeometry(1, 14, 10);
    PGEO.ballLo = new THREE.SphereGeometry(1, 8, 6);
    PGEO.cyl = new THREE.CylinderGeometry(1, 1, 1, 14);
    PGEO.torso = new THREE.CylinderGeometry(0.19, 0.15, 0.55, 14);
    PGEO.skirt = new THREE.CylinderGeometry(0.15, 0.3, 0.5, 16, 1, true);
    PGEO.cap = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
    PGEO.shoe = new THREE.BoxGeometry(0.11, 0.07, 0.22);
    PGEO.box = new THREE.BoxGeometry(1, 1, 1);
    PGEO.smile = new THREE.TorusGeometry(0.035, 0.008, 6, 12, Math.PI);
    PGEO.ready = true;
    return PGEO;
  }
  const PMAT = {};
  function pmat(c) {
    const k = typeof c === 'number' ? c : String(c);
    return PMAT[k] || (PMAT[k] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
  }

  /**
   * A visitor: legs and arms on joints so they walk, a face, hair or a hat,
   * and clothes picked from the seed. Some are kids, and some kids have a
   * balloon.
   */
  function personMesh(seed) {
    const G = pgeo();
    const h = (k) => SL.hash(seed, k, 5);
    const pick = (list, k) => list[Math.floor(h(k) * list.length) % list.length];
    const skins = [0xf6d2b5, 0xeec19c, 0xd9a47a, 0xb97f55, 0x8d5a3a, 0x5e3a24];
    const hairs = [0x1b1410, 0x3b2516, 0x6a4224, 0xb07a3c, 0xe2c27a, 0x9a9a9a, 0xb8402a, 0x222222];
    const shirts = [0xe0523f, 0x3f8fe0, 0xf0c03a, 0x55b867, 0xb45ad8, 0xf08a3a, 0xf4f4f4, 0x2e3a4a, 0xf27ea9, 0x2fb5b0];
    const pants = [0x2f3550, 0x3b5a8a, 0x222222, 0x6b5a45, 0x8a8f96, 0x4a3b5a];
    const skin = pmat(pick(skins, 1)), hair = pmat(pick(hairs, 2)), shirt = pmat(pick(shirts, 3)), pant = pmat(pick(pants, 4));
    const kid = h(5) < 0.25;
    const dress = h(6) < 0.3;
    const style = Math.floor(h(7) * 6);        // 0 short, 1 long, 2 bun, 3 cap, 4 bald, 5 ponytail
    const mesh = (geo, mat, x, y, z, sx, sy, sz) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
      return m;
    };

    const g = new THREE.Group();
    const body = new THREE.Group();
    g.add(body);

    // Legs, hinged at the hip.
    const legs = [];
    for (const side of [-1, 1]) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.09, 0.86, 0);
      hip.add(mesh(G.limb, dress ? skin : pant, 0, 0, 0, 0.075, 0.44, 0.075));
      const knee = new THREE.Group();
      knee.position.y = -0.43;
      knee.add(mesh(G.limb, dress ? skin : pant, 0, 0, 0, 0.065, 0.4, 0.065));
      knee.add(mesh(G.shoe, pmat(h(8) < 0.5 ? 0x1a1a1a : 0xeeeeee), 0, -0.4, 0.04, 1));
      hip.add(knee);
      body.add(hip);
      legs.push({ hip, knee });
    }
    // Hips and torso.
    body.add(mesh(G.ball, dress ? shirt : pant, 0, 0.88, 0, 0.17, 0.1, 0.12));
    const torso = mesh(G.torso, shirt, 0, 1.15, 0, 1);
    torso.scale.z = 0.7;
    body.add(torso);
    if (dress) {
      const sk = mesh(G.skirt, shirt, 0, 0.75, 0, 1, 1, 0.75);
      sk.material = pmat(pick(shirts, 3));
      body.add(sk);
    }
    body.add(mesh(G.ball, shirt, 0, 1.42, 0, 0.2, 0.07, 0.12));     // shoulders
    // Arms, hinged at the shoulder.
    const arms = [];
    for (const side of [-1, 1]) {
      const sh = new THREE.Group();
      sh.position.set(side * 0.21, 1.41, 0);
      sh.rotation.z = side * 0.08;
      sh.add(mesh(G.limb, shirt, 0, 0, 0, 0.055, 0.3, 0.055));
      const elbow = new THREE.Group();
      elbow.position.y = -0.29;
      elbow.add(mesh(G.limb, skin, 0, 0, 0, 0.045, 0.26, 0.045));
      elbow.add(mesh(G.ballLo, skin, 0, -0.28, 0, 0.05));
      sh.add(elbow);
      body.add(sh);
      arms.push({ sh, elbow });
    }
    // Neck and head.
    body.add(mesh(G.cyl, skin, 0, 1.5, 0, 0.055, 0.08, 0.055));
    const head = new THREE.Group();
    head.position.y = 1.64;
    body.add(head);
    head.add(mesh(G.ball, skin, 0, 0, 0, 0.115, 0.135, 0.12));
    const dark = pmat(0x1a1410);
    for (const side of [-1, 1]) {
      head.add(mesh(G.ballLo, pmat(0xffffff), side * 0.042, 0.02, 0.1, 0.022));
      head.add(mesh(G.ballLo, dark, side * 0.042, 0.02, 0.118, 0.012));
      const brow = mesh(G.box, hair, side * 0.043, 0.058, 0.108, 0.04, 0.01, 0.01);
      brow.rotation.z = -side * 0.12;
      head.add(brow);
      head.add(mesh(G.ballLo, skin, side * 0.118, 0, 0, 0.022, 0.035, 0.02));     // ears
    }
    head.add(mesh(G.ballLo, skin, 0, -0.01, 0.125, 0.018, 0.024, 0.02));         // nose
    const smile = mesh(G.smile, pmat(0x8a3a30), 0, -0.05, 0.108, 1);
    smile.rotation.z = Math.PI;
    head.add(smile);
    // Hair.
    // Tilted back, so the front sits above the eyebrows and the back comes down behind.
    const hairCap = (y, ry, tilt) => { const c = mesh(G.cap, hair, 0, y, -0.012, 0.126, ry, 0.131); c.rotation.x = tilt; head.add(c); };
    if (style !== 4 && style !== 3) hairCap(0.03, 0.15, -0.5);
    if (style === 1) head.add(mesh(G.box, hair, 0, -0.1, -0.06, 0.24, 0.26, 0.08));
    if (style === 2) head.add(mesh(G.ball, hair, 0, 0.1, -0.09, 0.06));
    if (style === 5) { const p = mesh(G.limb, hair, 0, 0.03, -0.13, 0.035, 0.2, 0.035); p.rotation.x = -0.5; head.add(p); }
    if (style === 3) {
      const capMat = pmat(pick(shirts, 9));
      const hat = mesh(G.cap, capMat, 0, 0.035, -0.005, 0.128, 0.14, 0.134); hat.rotation.x = -0.35; head.add(hat);
      head.add(mesh(G.cyl, capMat, 0, 0.055, 0.12, 0.08, 0.012, 0.07));
    }
    if (style === 4) hairCap(0.0, 0.1, -0.9);  // short hair, mostly round the back
    // Extras: a backpack, a camera, glasses.
    if (!kid && h(10) < 0.25) body.add(mesh(G.box, pmat(pick(shirts, 11)), 0, 1.15, -0.16, 0.26, 0.32, 0.12));
    if (!kid && h(12) < 0.2) body.add(mesh(G.box, pmat(0x222222), 0.05, 1.22, 0.15, 0.1, 0.07, 0.05));
    if (h(13) < 0.2) {
      for (const side of [-1, 1]) {
        const lens = mesh(G.smile, dark, side * 0.042, 0.02, 0.122, 0.75);
        lens.geometry = new THREE.TorusGeometry(0.03, 0.006, 6, 14);
        head.add(lens);
      }
    }
    // A kid, now and then with a balloon on a string.
    let balloon = null;
    if (kid) {
      g.scale.setScalar(0.62);
      head.scale.setScalar(1.25);
      if (h(14) < 0.55) {
        balloon = new THREE.Group();
        const bColor = pick([0xff3a3a, 0x3aa0ff, 0xffd23a, 0x5dd37a, 0xd85aff], 15);
        balloon.add(mesh(G.ball, new THREE.MeshStandardMaterial({ color: bColor, roughness: 0.25, metalness: 0.1 }), 0, 1.1, 0, 0.22, 0.27, 0.22));
        balloon.add(mesh(G.cyl, pmat(0xdddddd), 0, 0.42, 0, 0.004, 0.84, 0.004));
        balloon.position.y = -0.56;
        arms[1].elbow.add(balloon);
        arms[1].sh.rotation.x = -0.9;
      }
    } else {
      g.scale.setScalar(0.92 + h(16) * 0.16);
    }
    g.userData = { legs, arms, head, kid, balloon, phase: h(17) * 6 };
    return g;
  }

  /** Walking, standing and pointing. */
  /** Turn someone to face a point, staying upright (only ever turning round, never tipping over). */
  function faceTo(m, p) {
    m.rotation.set(0, Math.atan2(p.x - m.position.x, p.z - m.position.z), 0);
  }

  function animatePerson(m, walking, t, pointing) {
    const u = m.userData;
    const ph = t * 7 + u.phase;
    const swing = walking ? Math.sin(ph) * 0.55 : 0;
    u.legs[0].hip.rotation.x = swing;
    u.legs[1].hip.rotation.x = -swing;
    u.legs[0].knee.rotation.x = walking ? Math.max(0, -Math.sin(ph)) * 0.7 : 0;
    u.legs[1].knee.rotation.x = walking ? Math.max(0, Math.sin(ph)) * 0.7 : 0;
    u.arms[0].sh.rotation.x = -swing * 0.8;
    u.arms[0].elbow.rotation.x = -0.25;
    if (!u.balloon) {
      u.arms[1].sh.rotation.x = pointing ? -1.5 : swing * 0.8;
      u.arms[1].elbow.rotation.x = pointing ? 0 : -0.25;
    } else {
      u.balloon.rotation.x = 0.9 + Math.sin(t * 1.3 + u.phase) * 0.08;
      u.balloon.rotation.z = Math.sin(t * 1.7 + u.phase) * 0.1;
    }
    m.children[0].position.y = walking ? Math.abs(Math.cos(ph)) * 0.035 : 0;
    u.head.rotation.y = walking ? 0 : Math.sin(t * 0.6 + u.phase) * 0.35;
  }

  // --- The simulator -------------------------------------------------------

  const Tycoon = {
    active: false,

    fresh(world) {
      const start = { easy: 20000, medium: 6000, hard: 2500 }[world.difficulty || 'medium'] || 6000;
      return {
        name: (world.name || SL.tr('My Aquarium')),
        money: start,
        food: 40,
        time: 0.3 * DAY,
        day: 1,
        cols: world.noLimit ? 4 : 2, rows: world.noLimit ? 3 : 2,
        ticket: 12,
        colors: { wall: '#e9e2d4', floor: '#8a9aa6', lamp: '#fff2cc', sky: '#9fd4f0', roof: '#2f6f8f' },
        roof: 'auto',
        tanks: [],
        orders: [],
        stats: { visitors: 0, today: 0, earned: 0, bestRating: 0 },
        infinite: !!world.noLimit,
        noLimit: !!world.noLimit,
        goals: [],
        staff: {},
        bags: [],
        extras: [],
        nextId: 1
      };
    },

    start(game, world) {
      this.game = game;
      this.world = world;
      // A fresh copy: saved data can come back frozen, and the game edits it in place.
      this.state = Object.assign(this.fresh(world), JSON.parse(JSON.stringify(world.tycoon || {})));
      const st = this.state;
      st.colors = Object.assign(this.fresh(world).colors, st.colors || {});
      st.stats = Object.assign(this.fresh(world).stats, st.stats || {});
      st.floors = st.floors || 1;
      // Older aquariums kept tanks in fixed spaces: give each its spot on the floor.
      for (const t of st.tanks) {
        if (!t.pos) { const p = this.slotPos(t.slot[0], t.slot[1]); t.pos = [p.x, p.z]; }
        t.rot = t.rot || 0;
        t.floor = t.floor || 0;
      }
      this.viewFloor = 0;
      this.active = true;
      this.speed = 1;
      this.selected = null;
      this.mode = null;            // 'build' | 'decor'
      this.buildSize = 'small';
      this.decorType = 'coralFan';
      this.visitors = [];
      this.rockets = [];
      // Nothing from the last aquarium you played carries over into this one.
      this.holding = [];
      this.ghostOn = false;
      this.ghost = null;
      this.moving = null;
      this.celebrity = 0;
      this.eventAt = null;
      this.rating = null;
      this._seen = null;
      this._lastMoney = undefined;
      this.saveTimer = 20;
      this.spawnAcc = 0;

      game.started = false;
      game.paused = true;
      document.body.classList.add('is-cursor-free', 'is-tycoon');
      for (const id of ['hud', 'pauseScreen']) {
        const el = document.getElementById(id);
        if (el) el.classList.remove('is-visible');
      }

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
      this.cam = { target: new THREE.Vector3(0, 1, 0), yaw: 0.6, pitch: 0.75, dist: 48, goal: null };
      // Player two's view, for split screen.
      this.camera2 = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
      this.cam2 = { target: new THREE.Vector3(0, 1, 0), yaw: -0.6, pitch: 0.75, dist: 48, goal: null };
      this.split = false;
      this.buildScene();
      this.buildUI();
      this.bindInput();
      for (const id of Object.keys(st.staff || {})) this.spawnStaff(id);
      if (this.clearStairs()) this.rebuildTanks();
      this.refresh();
      this.toast('Welcome to ' + st.name + '! Build a tank, then order fish from NASA.');
    },

    stop() {
      this.save();
      this.active = false;
      document.body.classList.remove('is-tycoon');
      if (this.ui) this.ui.remove();
      this.ui = null;
      this.unbindInput();
      this.scene = null;
    },

    save() {
      if (!this.world) return Promise.resolve(false);
      const copy = JSON.parse(JSON.stringify(this.state));
      // Fish still on a rocket (landing, or waiting in orbit for a pad) are saved as orders
      // about to land, so nothing you paid for is lost when you quit.
      const flying = (this.holding || []).concat(...this.rockets.filter((r) => !r.delivered).map((r) => r.orders));
      for (const o of JSON.parse(JSON.stringify(flying))) { o.eta = 2; copy.orders.push(o); }
      this.world.tycoon = copy;
      this.world.updatedAt = Date.now();
      this.world.biome = 'Aquarium';
      return SL.Saves.put(this.world);
    },

    spend(v) {
      if (this.state.infinite) return true;
      if (this.state.money < v) { this.toast('Not enough money - you need ' + money(v) + '.'); this.game.audio.click(); return false; }
      this.state.money -= v;
      return true;
    },

    // --- Scene -------------------------------------------------------------

    buildScene() {
      const sc = this.scene;
      const st = this.state;
      sc.background = new THREE.Color(st.colors.sky);
      sc.fog = new THREE.Fog(st.colors.sky, 160, 600);
      sc.add(new THREE.HemisphereLight(0xffffff, 0x5a6a50, 0.75));
      const sun = new THREE.DirectionalLight(0xffffff, 0.8);
      sun.position.set(40, 80, 30);
      sc.add(sun);

      const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), materials().plain(0x4a7a3c));
      ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05;
      sc.add(ground);

      // The road up to the door.
      const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 400), materials().plain(0x55585c));
      road.rotation.x = -Math.PI / 2; road.position.set(0, -0.02, 200);
      sc.add(road);

      this.hall = new THREE.Group();
      sc.add(this.hall);
      this.tankGroup = new THREE.Group();
      sc.add(this.tankGroup);
      this.ghosts = new THREE.Group();
      sc.add(this.ghosts);
      this.people = new THREE.Group();
      sc.add(this.people);

      this.rebuildHall();
      this.rebuildTanks();
    },

    halfSize() {
      return { x: this.state.cols * CELL_W / 2 + 3, z: this.state.rows * CELL_D / 2 + 3 };
    },

    slotPos(c, r) {
      return new THREE.Vector3((c - (this.state.cols - 1) / 2) * CELL_W, 0, (r - (this.state.rows - 1) / 2) * CELL_D);
    },

    rebuildHall() {
      const g = this.hall;
      while (g.children.length) g.remove(g.children[0]);
      const st = this.state;
      const half = this.halfSize();
      const floor = new THREE.Mesh(new THREE.BoxGeometry(half.x * 2, 0.3, half.z * 2), materials().plain(st.colors.floor));
      floor.position.y = -0.15;
      g.add(floor);
      // Tiles: thin lines over the floor.
      const lineMat = materials().plain(new THREE.Color(st.colors.floor).multiplyScalar(0.8));
      for (let x = -half.x + 2; x < half.x; x += 2) {
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, half.z * 2), lineMat);
        l.position.set(x, 0.01, 0); g.add(l);
      }
      for (let z = -half.z + 2; z < half.z; z += 2) {
        const l = new THREE.Mesh(new THREE.BoxGeometry(half.x * 2, 0.02, 0.05), lineMat);
        l.position.set(0, 0.01, z); g.add(l);
      }
      const wallMat = materials().plain(st.colors.wall);
      const H = this.wallH(), T = 0.6, DOOR = 4.2;
      const wall = (x, z, w, d) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), wallMat);
        m.position.set(x, H / 2, z); g.add(m);
      };
      wall(0, -half.z, half.x * 2 + T, T);
      wall(-half.x, 0, T, half.z * 2);
      wall(half.x, 0, T, half.z * 2);
      // The front, with the doors in the middle.
      const side = half.x - 3;
      wall(-half.x + side / 2, half.z, side, T);
      wall(half.x - side / 2, half.z, side, T);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(6, H - DOOR, T), wallMat);
      lintel.position.set(0, (H + DOOR) / 2, half.z); g.add(lintel);

      // The sign over the door.
      const canvas = document.createElement('canvas');
      canvas.width = 512; canvas.height = 96;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#0b2a3c'; ctx.fillRect(0, 0, 512, 96);
      ctx.fillStyle = '#7fe3ff'; ctx.font = 'bold 48px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(st.name.slice(0, 22), 256, 50);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.25), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas) }));
      sign.position.set(0, DOOR + 1.5, half.z + T / 2 + 0.02);
      g.add(sign);

      // Lamps fixed to the back wall on brackets, a row on every floor.
      const lampMat = new THREE.MeshBasicMaterial({ color: st.colors.lamp });
      const bracketMat = materials().plain(0x3a4048);
      for (let fl = 0; fl < (st.floors || 1); fl++) {
        const y = fl * ROOF_H + ROOF_H - 2.2;
        for (let x = -half.x + 4; x < half.x - 1; x += 8) {
          const plate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.08), bracketMat);
          plate.position.set(x, y + 0.1, -half.z + 0.04);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.45), bracketMat);
          arm.position.set(x, y + 0.1, -half.z + 0.28);
          const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 0.3, 14, 1, true), bracketMat);
          shade.position.set(x, y + 0.05, -half.z + 0.55);
          const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), lampMat);
          lamp.position.set(x, y - 0.12, -half.z + 0.55);
          for (const m of [plate, arm, shade, lamp]) { m.userData.floor = fl; g.add(m); }
        }
      }
      this.buildUpper(half, wallMat);
      this.buildRoof(half, wallMat);
      this.pad2Pos = null;

      const pl = new THREE.PointLight(st.colors.lamp, 0.5, 120);
      pl.position.set(0, 14, 0); g.add(pl);

      // NASA's landing pad, out on the lawn.
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 0.3, 32), materials().plain(0x3c4248));
      this.padPos = new THREE.Vector3(half.x + 16, 0, half.z + 8);
      pad.position.copy(this.padPos).setY(0.15);
      g.add(pad);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(5, 0.18, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
      ring.rotation.x = -Math.PI / 2; ring.position.copy(this.padPos).setY(0.32);
      g.add(ring);
      const pc = document.createElement('canvas');
      pc.width = 256; pc.height = 256;
      const px = pc.getContext('2d');
      px.fillStyle = '#ffffff'; px.font = 'bold 150px sans-serif'; px.textAlign = 'center'; px.textBaseline = 'middle';
      px.fillText('H', 128, 136);
      const h = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pc), transparent: true }));
      h.rotation.x = -Math.PI / 2; h.position.copy(this.padPos).setY(0.33);
      g.add(h);

      this.buildExtras(half);
      this.entrance = new THREE.Vector3(0, 0, half.z + 14);
      this.door = new THREE.Vector3(0, 0, half.z - 1);
      this.refreshGhosts();
    },

    /**
     * A pitched roof with skylights, and a ceiling with hanging lamps seen
     * from inside. It fades away when you look down into the hall from above,
     * which is how the game is mostly played - see roofAlpha().
     */
    buildRoof(half, wallMat) {
      const st = this.state;
      const roof = new THREE.Group();
      this.roof = roof;
      this.roofMats = [];
      const fade = (m) => { m.transparent = true; this.roofMats.push(m); return m; };
      const tile = fade(new THREE.MeshStandardMaterial({ color: st.colors.roof, roughness: 0.7 }));
      const trim = fade(new THREE.MeshStandardMaterial({ color: new THREE.Color(st.colors.roof).multiplyScalar(0.6), roughness: 0.6 }));
      const gable = fade(wallMat.clone());
      const glass = fade(new THREE.MeshStandardMaterial({ color: 0x9fe0ff, emissive: 0x1a4a60, roughness: 0.1, metalness: 0.3 }));
      glass.userData.max = 0.75;
      const ceil = fade(new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.9, side: THREE.DoubleSide }));
      const H = this.wallH(), over = 0.9;
      const span = half.z + over, rise = Math.min(6, span * 0.45), len = half.x * 2 + over * 2;
      const slope = Math.atan2(rise, span), slab = Math.hypot(span, rise);
      for (const side of [-1, 1]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(len, 0.3, slab), tile);
        panel.position.set(0, H + rise / 2, side * span / 2);
        panel.rotation.x = side * slope;
        roof.add(panel);
        // Skylights along each slope.
        for (let x = -half.x + 5; x < half.x - 3; x += 8) {
          const sky = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, slab * 0.45), glass);
          sky.position.set(x, 0.2, 0);
          panel.add(sky);
        }
        // Gutters along the eaves.
        const gutter = new THREE.Mesh(new THREE.BoxGeometry(len, 0.25, 0.3), trim);
        gutter.position.set(0, H - 0.05, side * (span + 0.05));
        roof.add(gutter);
        // The gable wall: a triangle on each end.
        const tri = new THREE.Shape();
        tri.moveTo(-span, 0); tri.lineTo(span, 0); tri.lineTo(0, rise); tri.lineTo(-span, 0);
        const end = new THREE.Mesh(new THREE.ShapeGeometry(tri), gable);
        end.material.side = THREE.DoubleSide;
        end.position.set(side * (half.x + 0.3), H, 0);
        end.rotation.y = Math.PI / 2;
        roof.add(end);
        // A round window in each gable.
        const win = new THREE.Mesh(new THREE.CircleGeometry(Math.min(1.2, rise * 0.25), 20), glass);
        win.position.set(side * (half.x + 0.35), H + rise * 0.38, 0);
        win.rotation.y = side * Math.PI / 2;
        roof.add(win);
      }
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(len, 0.35, 0.5), trim);
      ridge.position.y = H + rise + 0.1;
      roof.add(ridge);
      // The ceiling, and lamps hanging from it on cords.
      this.roofLamps = [];
      const c = new THREE.Mesh(new THREE.PlaneGeometry(half.x * 2, half.z * 2), ceil);
      c.rotation.x = Math.PI / 2;
      c.position.y = H - 0.02;
      roof.add(c);
      const lampMat = fade(new THREE.MeshBasicMaterial({ color: st.colors.lamp }));
      const shadeMat = fade(new THREE.MeshStandardMaterial({ color: 0x2b3238, metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide }));
      const cordMat = fade(new THREE.MeshBasicMaterial({ color: 0x222222 }));
      // No lamp hangs down into a tall tank.
      const inTheWay = (x, z) => this.state.tanks.some((t) => {
        const S = SIZES[t.size], f = this.footprint(t.size, t.rot);
        return this.tankPos(t).y + PLINTH + S.h > H - 2.2 && Math.abs(x - t.pos[0]) < f.w / 2 + 0.7 && Math.abs(z - t.pos[1]) < f.d / 2 + 0.7;
      });
      for (let x = -half.x + CELL_W / 2; x < half.x; x += CELL_W / 2) {
        for (let z = -half.z + CELL_D / 2; z < half.z; z += CELL_D) {
          if (inTheWay(x, z)) continue;
          const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 4), cordMat);
          cord.position.set(x, H - 0.7, z); roof.add(cord);
          const shade = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.45, 16, 1, true), shadeMat);
          shade.position.set(x, H - 1.55, z); roof.add(shade);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lampMat);
          bulb.position.set(x, H - 1.75, z); roof.add(bulb);
          this.roofLamps.push(cord, shade, bulb);
        }
      }
      // A chimney-vent or two for the pumps.
      const vent = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2, 1.4), trim);
      vent.position.set(half.x * 0.55, H + rise * 0.55 + 0.6, span * 0.35);
      roof.add(vent);
      this.hall.add(roof);
      this.roofSize = { x: half.x, z: half.z, top: H + rise };
    },

    has(id) { return (this.state.extras || []).indexOf(id) >= 0; },

    hired(id) { return !!(this.state.staff && this.state.staff[id]); },

    hire(id) {
      const j = STAFF.find((x) => x.id === id);
      if (!j || this.hired(id) || !this.spend(j.pay)) return;
      this.state.staff = this.state.staff || {};
      this.state.staff[id] = { since: this.state.day };
      this.spawnStaff(id);
      this.game.audio.click();
      this.toast('👷 Hired a ' + j.name + ' for ' + money(j.pay) + ' a month. First month paid.');
      this.refresh();
    },

    fire(id) {
      const j = STAFF.find((x) => x.id === id);
      if (!this.hired(id)) return;
      delete this.state.staff[id];
      for (const v of this.visitors.filter((x) => x.staff === id)) { this.people.remove(v.mesh); }
      this.visitors = this.visitors.filter((x) => x.staff !== id);
      this.toast('The ' + (j ? j.name : 'worker') + ' has gone. No more wages for them.');
      this.refresh();
    },

    /** Payday: each worker is paid every MONTH days from the day they were hired. */
    payStaff() {
      const st = this.state;
      for (const j of STAFF) {
        const h = st.staff && st.staff[j.id];
        if (!h || (st.day - h.since) % MONTH !== 0) continue;
        if (st.infinite) continue;
        if (st.money < j.pay) { this.toast('💸 You could not pay the ' + j.name + ', so they quit.'); this.fire(j.id); continue; }
        st.money -= j.pay;
        this.toast('💵 Payday: ' + j.name + ' paid ' + money(j.pay) + '.');
      }
    },

    /** A worker, in a coloured vest and cap, walking from tank to tank. */
    spawnStaff(id) {
      const j = STAFF.find((x) => x.id === id);
      if (!j || this.visitors.some((v) => v.staff === id)) return;
      const mesh = personMesh(1000 + STAFF.indexOf(j) * 7);
      const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.5, 14), materials().plain(j.vest));
      vest.scale.z = 0.75; vest.position.y = 1.16;
      mesh.children[0].add(vest);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), materials().plain(j.vest));
      cap.position.y = 0.02;
      mesh.userData.head.add(cap);
      if (id === 'guide') {
        // A little flag on a stick, so the crowd can find the guide.
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 6), materials().plain(0x333333));
        pole.position.set(0.28, 1.75, 0); mesh.add(pole);
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22), new THREE.MeshBasicMaterial({ color: j.vest, side: THREE.DoubleSide }));
        flag.position.set(0.45, 2.18, 0); mesh.add(flag);
      }
      mesh.position.copy(this.door).add(new THREE.Vector3(0, 0, -2));
      this.people.add(mesh);
      this.visitors.push({ mesh, seed: 1000, stops: 1e9, wait: 0, goal: mesh.position.clone(), leaving: false, staff: id });
    },

    /** What the staff do, every tick. */
    staffWork(dt) {
      const st = this.state;
      if (!st.staff) return;
      for (const t of st.tanks) {
        if (this.hired('cleaner')) t.clean = Math.min(1, t.clean + dt * 0.02);
        for (const f of t.fish) {
          if (this.hired('keeper') && f.food < 0.5 && (st.infinite || st.food > 0)) { if (!st.infinite) st.food--; f.food = 1; }
          if (this.hired('doctor')) f.health = Math.min(1, Math.max(0.3, f.health + dt / 30));
        }
      }
      if (this.hired('keeper') && !st.infinite && st.food < 15 && !st.orders.some((o) => o.food) && st.money >= 80) {
        st.money -= 80;
        st.orders.push({ food: 60, eta: 6, from: 'Earth' });
        this.toast('🍤 The Fish Keeper ordered 60 portions of fish food ($80).');
      }
      if (this.hired('guide')) {
        // At a tank, the guide tells the crowd about the fish, and they tip.
        this._guide = (this._guide || 0) - dt;
        const g = this.visitors.find((v) => v.staff === 'guide');
        if (g && this._guide <= 0 && g.wait > 0 && g.atTank && g.atTank.fish.length) {
          this._guide = 7;
          const gp = g.mesh.position;
          const crowd = this.visitors.filter((v) => !v.staff && !v.leaving && v.mesh.position.distanceTo(gp) < 5 && Math.abs(v.mesh.position.y - gp.y) < 1);
          const f = g.atTank.fish[Math.floor(Math.random() * g.atTank.fish.length)];
          const sp = SL.Species.list.find((x) => x.id === f.s);
          if (sp) {
            const fa = facts(sp);
            const lines = ['This ' + sp.name + ' is from ' + fa.home.name + '!', sp.name + ': ' + (fa.L < 1 ? Math.round(fa.L * 100) + ' cm' : fa.L.toFixed(1) + ' m') + ' long!', fa.fierce ? 'Careful, a hunter!' : 'Say hi to ' + f.name + '!'];
            this.say(g, lines[Math.floor(Math.random() * lines.length)], 3.5);
          }
          if (crowd.length) {
            const tip = crowd.length * 4;
            st.money += tip;
            st.stats.earned += tip;
            for (const v of crowd.slice(0, 6)) { v.wait = Math.max(v.wait, 3); v.look = gp.clone(); }
          }
        }
      }
      if (this.hired('handler') && (st.bags || []).length) {
        this._handle = (this._handle || 0) - dt;
        if (this._handle <= 0) {
          this._handle = 2;
          for (const b of st.bags.slice()) {
            const t = st.tanks.find((x) => x.id === b.tank);
            if (t && !this.cannotAdd(t, b.s)) { this.release(b, t); break; }
          }
        }
      }
    },

    openStaff() {
      const st = this.state;
      const box = this.openModal('<h2>👷 Staff</h2><p class="ty-sub">Paid every ' + MONTH + ' days.</p><div class="ty-sizes">'
        + STAFF.map((j) => {
          const h = st.staff && st.staff[j.id];
          const next = h ? MONTH - ((st.day - h.since) % MONTH) : 0;
          return '<div class="ty-size"><b>' + j.name + '</b><span>' + j.blurb + '</span><em>' + money(j.pay) + ' / month</em>'
            + (h ? '<span>✅ Working here · next payday in ' + next + ' day' + (next === 1 ? '' : 's') + '</span><button class="ty-btn ty-btn--danger" data-fire="' + j.id + '">Let go</button>'
              : '<button class="ty-btn ty-btn--buy" data-hire="' + j.id + '">Hire</button>') + '</div>';
        }).join('') + '</div>');
      for (const b of box.querySelectorAll('[data-hire]')) b.onclick = () => { this.hire(b.dataset.hire); this.openStaff(); };
      for (const b of box.querySelectorAll('[data-fire]')) b.onclick = () => { this.fire(b.dataset.fire); this.openStaff(); };
    },

    buyExtra(id) {
      const x = EXTRAS.find((e) => e.id === id);
      if (!x || this.has(id) || !this.spend(x.cost)) return;
      this.state.extras = (this.state.extras || []).concat(id);
      this.rebuildHall();
      this.rebuildTanks();
      this.game.audio.click();
      this.toast('🏗️ Built the ' + x.name + '! ' + x.blurb);
      this.refresh();
    },

    /** The bought buildings, round the outside of the hall. */
    buildExtras(half) {
      const g = this.hall;
      const m = (c) => materials().plain(c);
      const label = (text, w, color) => {
        const cv = document.createElement('canvas');
        cv.width = 512; cv.height = 110;
        const x = cv.getContext('2d');
        x.fillStyle = color || '#10202b'; x.fillRect(0, 0, 512, 110);
        x.fillStyle = '#ffffff'; x.font = 'bold 60px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(text, 256, 58);
        return new THREE.Mesh(new THREE.PlaneGeometry(w, w * 110 / 512), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
      };
      const house = (x, z, w, d, h, color, name, rot) => {
        const b = new THREE.Group();
        b.position.set(x, 0, z);
        b.rotation.y = rot || 0;
        const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m(color));
        walls.position.y = h / 2; b.add(walls);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.05, h * 0.5, 4), m(new THREE.Color(color).multiplyScalar(0.55)));
        roof.position.y = h + h * 0.25; roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414);
        b.add(roof);
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.1, 0.1), m(0x5a3a22));
        door.position.set(0, 1.05, d / 2 + 0.03); b.add(door);
        for (const sx of [-1, 1]) {
          const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 0.08), new THREE.MeshStandardMaterial({ color: 0x9fe0ff, emissive: 0x1a3a50 }));
          win.position.set(sx * w * 0.3, h * 0.55, d / 2 + 0.03); b.add(win);
        }
        const sign = label(name, Math.min(w * 0.9, 6));
        sign.position.set(0, h - 0.5, d / 2 + 0.06); b.add(sign);
        g.add(b);
        return b;
      };
      const L = -half.x - 11, R = half.x + 11;
      for (const id of this.state.extras || []) {
        const x = EXTRAS.find((e) => e.id === id);
        if (!x) continue;
        if (id === 'giftshop') house(L, half.z - 4, 8, 6, 4, x.color, 'GIFT SHOP', Math.PI / 2);
        if (id === 'cafe') {
          house(L, half.z - 16, 8, 6, 4, x.color, 'CAFÉ', Math.PI / 2);
          for (let i = 0; i < 3; i++) {
            const t = new THREE.Group(); t.position.set(L + 6.5, 0, half.z - 20 + i * 4);
            const top = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 14), m(0xffffff)); top.position.y = 0.8; t.add(top);
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 6), m(0x333333)); leg.position.y = 0.4; t.add(leg);
            const um = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.6, 10), m(i % 2 ? 0xe0523f : 0xf4f4f4)); um.position.y = 2.4; t.add(um);
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 5), m(0x333333)); pole.position.y = 1.4; t.add(pole);
            g.add(t);
          }
        }
        if (id === 'parking') {
          const lot = new THREE.Mesh(new THREE.BoxGeometry(22, 0.06, 16), m(0x44474b));
          lot.position.set(-16, 0.03, half.z + 22); g.add(lot);
          for (let i = 0; i < 8; i++) {
            const line = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 4.5), m(0xffffff));
            line.position.set(-26 + i * 2.8, 0.07, half.z + 18); g.add(line);
            if (i < 7 && SL.hash(i, 3, 9) < 0.7) {
              const car = new THREE.Group(); car.position.set(-24.6 + i * 2.8, 0, half.z + 18);
              const cc = [0xd8342c, 0x3f8fe0, 0xeeeeee, 0x222222, 0xf0c03a, 0x55b867][i % 6];
              const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 3.8), m(cc)); body.position.y = 0.6; car.add(body);
              const cab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 2), new THREE.MeshStandardMaterial({ color: 0x9fd0e8, roughness: 0.1 })); cab.position.set(0, 1.2, -0.2); car.add(cab);
              for (const wx of [-0.85, 0.85]) for (const wz of [-1.2, 1.2]) {
                const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.25, 12), m(0x111111));
                wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.35, wz); car.add(wh);
              }
              g.add(car);
            }
          }
        }
        if (id === 'billboard') {
          const bb = new THREE.Group(); bb.position.set(14, 0, half.z + 34);
          for (const sx of [-3, 3]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 7, 8), m(0x555555)); p.position.set(sx, 3.5, 0); bb.add(p); }
          const face = label('VISIT ' + this.state.name.toUpperCase().slice(0, 14) + '!', 11, '#0b5a8a').material;
          const edge = m(0x20303a);
          const board = new THREE.Mesh(new THREE.BoxGeometry(11, 2.4, 0.2), [edge, edge, edge, edge, face, face]);
          board.position.y = 8; bb.add(board);
          g.add(bb);
        }
        if (id === 'playground') {
          const pg = new THREE.Group(); pg.position.set(L - 1, 0, half.z - 31);
          const sand = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 0.08, 24), m(0xe3d3a8)); sand.position.y = 0.04; pg.add(sand);
          const tower = new THREE.Mesh(new THREE.BoxGeometry(2, 2.5, 2), m(0xe0523f)); tower.position.set(-2, 1.25, 0); pg.add(tower);
          const slide = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 4), m(0xf0c03a)); slide.position.set(-2, 1.3, 2.9); slide.rotation.x = 0.55; pg.add(slide);
          const frame = new THREE.Mesh(new THREE.BoxGeometry(4, 0.15, 0.15), m(0x3f8fe0)); frame.position.set(2.5, 3, 0); pg.add(frame);
          for (const sx of [0.8, 4.2]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3, 6), m(0x3f8fe0)); l.position.set(sx, 1.5, 0); pg.add(l); }
          for (const sx of [1.8, 3.2]) {
            const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.3), m(0x222222)); seat.position.set(sx, 0.8, 0); pg.add(seat);
            for (const d of [-0.25, 0.25]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 2.2, 3), m(0x888888)); r.position.set(sx + d, 1.9, 0); pg.add(r); }
          }
          g.add(pg);
        }
        if (id === 'touchpool') {
          const tp = new THREE.Group(); tp.position.set(R, 0, half.z - 8);
          const rim = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.7, 0.9, 32), m(0xcfc6b5)); rim.position.y = 0.45; tp.add(rim);
          const water = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.1, 0.1, 32), new THREE.MeshStandardMaterial({ color: 0x2fb5d8, roughness: 0.1, transparent: true, opacity: 0.8 }));
          water.position.y = 0.85; tp.add(water);
          for (let i = 0; i < 7; i++) {
            const star = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.08, 5), m([0xff7a3a, 0xd8342c, 0xb45ad8][i % 3]));
            const a = i * 0.9; star.position.set(Math.cos(a) * 2.6 * SL.hash(i, 1, 4), 0.82, Math.sin(a) * 2.6); tp.add(star);
          }
          const sign = label('TOUCH POOL', 4); sign.position.set(0, 2, 4.8); tp.add(sign);
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2, 6), m(0x555555)); post.position.set(0, 1, 4.75); tp.add(post);
          g.add(tp);
        }
        if (id === 'vet') {
          const b = house(R, half.z - 22, 7, 6, 4, x.color, 'FISH VET', -Math.PI / 2);
          const cross = new THREE.Group();
          cross.add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.4, 0.1), m(0xd8342c)), new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.4, 0.1), m(0xd8342c)));
          cross.position.set(0, 4.6, 3.1); b.add(cross);
        }
        if (id === 'staff') house(L, half.z - 46, 7, 5, 3.5, x.color, 'STAFF', Math.PI / 2);
        if (id === 'lab') {
          const b = house(R, half.z - 36, 9, 7, 5, x.color, 'RESEARCH LAB', -Math.PI / 2);
          const dome = new THREE.Mesh(new THREE.SphereGeometry(2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9fe0ff, roughness: 0.1, metalness: 0.4 }));
          dome.position.set(0, 7.5, 0); b.add(dome);
        }
        if (id === 'pad2') {
          const at = this.padPos.clone().add(new THREE.Vector3(0, 0, 18));
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 0.3, 32), m(0x3c4248)); pad.position.copy(at).setY(0.15); g.add(pad);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(5, 0.18, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
          ring.rotation.x = -Math.PI / 2; ring.position.copy(at).setY(0.32); g.add(ring);
          this.pad2Pos = at;
        }
      }
    },

    /** The second floor: a floor slab, stairs up from the back corner, railings and windows. */
    buildUpper(half, wallMat) {
      this.upper = null;
      this.stairs = null;
      if ((this.state.floors || 1) < 2) return;
      const F = ROOF_H;
      const g = new THREE.Group();
      const floorMat = materials().plain(0xa8875f);      // a wooden floor upstairs
      const st = { x0: -half.x + 0.9, x1: -half.x + 4.4, zTop: -half.z + 3, zBot: -half.z + 15 };
      // The floor: one slab, with openings for the stairs and for every Tower Tank.
      const rect = (x0, x1, z0, z1) => { const p = new THREE.Path(); p.moveTo(x0, z0); p.lineTo(x0, z1); p.lineTo(x1, z1); p.lineTo(x1, z0); p.closePath(); return p; };
      const shape = new THREE.Shape();
      shape.moveTo(-half.x, -half.z); shape.lineTo(half.x, -half.z); shape.lineTo(half.x, half.z); shape.lineTo(-half.x, half.z); shape.closePath();
      shape.holes.push(rect(-half.x + 0.05, st.x1, st.zTop, st.zBot));
      const towers = this.state.tanks.filter((t) => SIZES[t.size].floors);
      const openings = towers.map((t) => { const f = this.footprint(t.size, t.rot); return { x0: t.pos[0] - f.w / 2 - 0.5, x1: t.pos[0] + f.w / 2 + 0.5, z0: t.pos[1] - f.d / 2 - 0.5, z1: t.pos[1] + f.d / 2 + 0.5 }; });
      for (const o of openings) shape.holes.push(rect(o.x0, o.x1, o.z0, o.z1));
      const slabGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.4, bevelEnabled: false });
      const slabMesh = new THREE.Mesh(slabGeo, floorMat);
      slabMesh.rotation.x = Math.PI / 2;
      slabMesh.position.y = F;
      g.add(slabMesh);
      // A railing round each opening, so nobody falls into a Tower Tank.
      const rMat = materials().plain(0x3a4048);
      for (const o of openings) {
        for (const [x, z, w, d] of [[(o.x0 + o.x1) / 2, o.z0, o.x1 - o.x0, 0.08], [(o.x0 + o.x1) / 2, o.z1, o.x1 - o.x0, 0.08], [o.x0, (o.z0 + o.z1) / 2, 0.08, o.z1 - o.z0], [o.x1, (o.z0 + o.z1) / 2, 0.08, o.z1 - o.z0]]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), rMat);
          bar.position.set(x, F + 1, z); g.add(bar);
          const glassRail = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, 0.03), 0.9, Math.max(d, 0.03)), new THREE.MeshStandardMaterial({ color: 0xcfefff, transparent: true, opacity: 0.25, roughness: 0.1 }));
          glassRail.position.set(x, F + 0.5, z); g.add(glassRail);
        }
      }
      this._openings = openings;
      // Stairs.
      const steps = 26, run = st.zBot - st.zTop;
      const stepMat = materials().plain(0xb9ada0);
      for (let i = 0; i < steps; i++) {
        const y = F * (i + 1) / steps;
        const m = new THREE.Mesh(new THREE.BoxGeometry(st.x1 - st.x0, F / steps, run / steps + 0.02), stepMat);
        m.position.set((st.x0 + st.x1) / 2, y - F / steps / 2, st.zBot - (i + 0.5) * run / steps);
        this.hall.add(m);          // the stairs show from both floors
      }
      const under = new THREE.Mesh(new THREE.BoxGeometry(0.2, F, run), materials().plain(0x8a7f74));
      under.position.set(st.x1 + 0.1, F / 2, (st.zTop + st.zBot) / 2);
      under.scale.y = 1;
      // A rail up the open side of the stairs, and round the stairwell upstairs.
      const railMat = materials().plain(0x3a4048);
      const rail = (x, y, z, w, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), railMat); m.position.set(x, y, z); g.add(m); };
      const slope = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, Math.hypot(run, F)), railMat);
      slope.position.set(st.x1, F / 2 + 1, (st.zTop + st.zBot) / 2);
      slope.rotation.x = Math.atan2(F, run);
      this.hall.add(slope);
      rail(st.x1 + 0.05, F + 1, (st.zTop + st.zBot) / 2, 0.08, run);
      rail((st.x0 + st.x1) / 2, F + 1, st.zBot, st.x1 - st.x0, 0.08);
      for (let z = st.zTop; z <= st.zBot; z += 2) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1, 0.06), railMat);
        post.position.set(st.x1 + 0.05, F + 0.5, z); g.add(post);
      }
      // Windows round the upper floor, outside.
      const glass = new THREE.MeshStandardMaterial({ color: 0x9fe0ff, emissive: 0x1a3a50, roughness: 0.1 });
      for (const side of [-1, 1]) {
        const w1 = new THREE.Mesh(new THREE.BoxGeometry(half.x * 2 - 4, 1.8, 0.1), glass);
        w1.position.set(0, F + 3.2, side * (half.z + 0.32)); g.add(w1);
        const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.8, half.z * 2 - 4), glass);
        w2.position.set(side * (half.x + 0.32), F + 3.2, 0); g.add(w2);
      }
      // A band between the floors, outside.
      const bandMat = materials().plain(new THREE.Color(this.state.colors.wall).multiplyScalar(0.8));
      for (const side of [-1, 1]) {
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(half.x * 2 + 1.2, 0.5, 0.2), bandMat);
        b1.position.set(0, F, side * (half.z + 0.35)); this.hall.add(b1);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, half.z * 2 + 1.2), bandMat);
        b2.position.set(side * (half.x + 0.35), F, 0); this.hall.add(b2);
      }
      // Ceiling lamps for the ground floor, under the slab.
      const lampMat = new THREE.MeshBasicMaterial({ color: this.state.colors.lamp });
      for (let x = -half.x + CELL_W / 2; x < half.x; x += CELL_W / 2) {
        for (let z = -half.z + CELL_D / 2; z < half.z; z += CELL_D) {
          if (x < st.x1 + 1 && z < st.zBot + 1) continue;
          if (openings.some((o) => x > o.x0 - 0.6 && x < o.x1 + 0.6 && z > o.z0 - 0.6 && z < o.z1 + 0.6)) continue;
          const l = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 14), lampMat);
          l.position.set(x, F - 0.44, z); g.add(l);          // held by the floor above, and hidden with it
        }
      }
      this.hall.add(g);
      this.upper = g;
      const mx = (st.x0 + st.x1) / 2;
      this.stairs = Object.assign(st, {
        bottom: new THREE.Vector3(mx, 0, st.zBot + 1),
        top: new THREE.Vector3(mx, 0, st.zTop - 1),
        off: new THREE.Vector3(st.x1 + 1.5, 0, st.zTop - 1)
      });
    },

    /** How solid the roof should be when seen from this camera. */
    roofAlpha(camera) {
      const mode = this.state.roof || 'auto';
      if (mode === 'on') return 1;
      if (mode === 'off') return 0;
      const p = camera.position, r = this.roofSize;
      if (!r) return 0;
      const inside = Math.abs(p.x) < r.x && Math.abs(p.z) < r.z;
      if (inside) return p.y < this.wallH() - 0.3 ? 1 : 0;        // a ceiling overhead, or looking straight down in
      // Outside: shown when you look at the building from the side or from far
      // off, faded when you look steeply down into it.
      const edge = Math.hypot(Math.max(0, Math.abs(p.x) - r.x), Math.max(0, Math.abs(p.z) - r.z));
      const steep = (p.y - r.top) / Math.max(1, edge);
      const far = Math.hypot(p.x, p.z) - Math.max(r.x, r.z);
      return Math.max(SL.clamp((1.1 - steep) / 0.5, 0, 1), SL.clamp((far - 70) / 30, 0, 1));
    },

    setRoofFor(camera, dt) {
      if (!this.roof) return;
      const want = this.roofAlpha(camera);
      const ud = camera.userData;
      ud.roofA = ud.roofA === undefined || dt === 0 ? want : ud.roofA + (want - ud.roofA) * Math.min(1, dt * 6);
      const a = ud.roofA;
      this.roof.visible = a > 0.02;
      // The hanging lamps go with the ceiling: never left floating when the roof fades away.
      const lampsOn = a > 0.9 || camera.position.y < this.wallH();
      for (const l of this.roofLamps || []) l.visible = lampsOn;
      for (const m of this.roofMats) {
        const max = m.userData.max || 1;
        m.opacity = a * max;
        m.transparent = a < 0.99 || max < 1;
        m.depthWrite = a > 0.99;
      }
    },

    rebuildTanks() {
      this.clearBagViews();
      const g = this.tankGroup;
      while (g.children.length) g.remove(g.children[0]);
      this.tankViews = new Map();
      for (const t of this.state.tanks) this.buildTank(t);
      for (const bag of this.state.bags || []) this.addBagView(bag);
      this.refreshGhosts();
    },

    buildTank(t) {
      const m = materials();
      const S = SIZES[t.size];
      const root = new THREE.Group();
      root.position.copy(this.tankPos(t));
      root.rotation.y = (t.rot || 0) * Math.PI / 2;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(S.w + 0.4, PLINTH, S.d + 0.4), m.frame);
      plinth.position.y = PLINTH / 2;
      root.add(plinth);
      const inner = new THREE.Group();
      inner.position.y = PLINTH;
      root.add(inner);

      const sand = new THREE.Mesh(new THREE.BoxGeometry(S.w, 0.25, S.d), m.plain(t.sand));
      sand.position.y = 0.125;
      sand.userData.tank = t;
      inner.add(sand);

      const water = new THREE.Mesh(new THREE.BoxGeometry(S.w - 0.04, S.h * 0.92 - 0.25, S.d - 0.04),
        new THREE.MeshStandardMaterial({ color: t.water, transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false }));
      water.position.y = 0.25 + (S.h * 0.92 - 0.25) / 2;
      water.renderOrder = 2;
      inner.add(water);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(S.w, S.h, S.d), m.glass);
      glass.position.y = S.h / 2;
      glass.renderOrder = 3;
      glass.userData.tank = t;
      inner.add(glass);
      // Frame edges.
      const e = 0.08;
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(e, S.h, e), m.frame);
        post.position.set(x * S.w / 2, S.h / 2, z * S.d / 2);
        inner.add(post);
      }
      for (const y of [0, S.h]) {
        for (const z of [-1, 1]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(S.w, e, e), m.frame);
          bar.position.set(0, y, z * S.d / 2); inner.add(bar);
        }
        for (const x of [-1, 1]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(e, e, S.d), m.frame);
          bar.position.set(x * S.w / 2, y, 0); inner.add(bar);
        }
      }
      // The lamp along the lid, and the light it throws into the water.
      const lid = new THREE.Mesh(new THREE.BoxGeometry(S.w * 0.9, 0.08, 0.3), new THREE.MeshBasicMaterial({ color: t.light }));
      lid.position.y = S.h + 0.06; inner.add(lid);
      const light = new THREE.PointLight(t.light, 0.9, Math.max(S.w, S.d) * 1.4);
      light.position.y = S.h * 0.85; inner.add(light);

      // A small plaque in front.
      const pc = document.createElement('canvas');
      pc.width = 256; pc.height = 64;
      const px = pc.getContext('2d');
      px.fillStyle = '#10202b'; px.fillRect(0, 0, 256, 64);
      px.fillStyle = '#e8f4f8'; px.font = 'bold 30px sans-serif'; px.textAlign = 'center'; px.textBaseline = 'middle';
      px.fillText((t.name || S.name).slice(0, 16), 128, 34);
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pc) }));
      plaque.position.set(0, PLINTH / 2, S.d / 2 + 0.21);
      root.add(plaque);

      // Decoration.
      const decor = new THREE.Group();
      inner.add(decor);
      if (t.decor.length) {
        const list = t.decor.map((d) => {
          const def = DECOR.find((x) => x.type === d.type) || DECOR[0];
          return { type: d.type, x: d.x * S.w / 2, y: 0.22, z: d.z * S.d / 2, yaw: d.yaw, seed: d.seed, scale: def.scale * Math.min(1.6, S.h / 2.4) };
        });
        decor.add(SL.buildFloraPatch(list, { surface: m.surface, glow: m.glow }));
      }

      // Bubbles from the back corner.
      const bubbles = [];
      const bubbleMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });
      for (let i = 0; i < 10; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.04 + Math.random() * 0.04, 6, 5), bubbleMat);
        b.position.set(-S.w / 2 + 0.3, Math.random() * S.h * 0.9, -S.d / 2 + 0.3);
        inner.add(b);
        bubbles.push(b);
      }

      const view = { root, inner, sand, glass, water, decor, bubbles, fish: new Map(), size: S };
      this.tankViews.set(t, view);
      this.tankGroup.add(root);
      for (const f of t.fish) this.addFishView(t, f);
    },

    addFishView(t, f) {
      const view = this.tankViews.get(t);
      const s = SL.Species.list.find((x) => x.id === f.s);
      if (!view || !s) return;
      if (this.state.noLimit) this._growDue = true;      // the tank may have to grow for it
      const S = view.size;
      const body = fishMesh(s);
      // Measure the real animal (tentacles and all) and let it fill most of the tank.
      const box = new THREE.Box3().setFromObject(body.root);
      const ext = box.getSize(new THREE.Vector3());
      const across = Math.max(ext.x, ext.z, body.length);
      const fitLen = Math.min(S.w * 0.8, S.d * 1.4) / Math.max(0.05, across);
      const fitH = S.h * 0.8 / Math.max(0.02, ext.y || body.radius * 2);
      // Little fish are shown bigger than life, so they can be seen across
      // the hall; big ones are shrunk to fit the glass.
      const show = Math.max(1, Math.min(S.w * 0.11, 1.2) / Math.max(0.05, body.length));
      const scale = Math.min(show, fitLen, fitH);
      body.root.scale.setScalar(scale);
      const margin = Math.min(S.w, S.d) * 0.25;
      const bx = S.w / 2 - Math.min(margin, body.length * scale * 0.5 + 0.15);
      const bz = S.d / 2 - Math.min(S.d * 0.35, body.length * scale * 0.3 + 0.15);
      const floorY = s.grounded ? 0.3 : 0.45;
      const bounds = { x: Math.max(0.1, bx), z: Math.max(0.1, bz), y0: floorY, y1: Math.max(floorY + 0.05, S.h * 0.85 - body.radius * scale) };
      if (!s.grounded) {
        // Long arms and tall fins stay off the sand and under the surface too.
        bounds.y0 = Math.max(bounds.y0, 0.3 - box.min.y * scale);
        bounds.y1 = Math.max(bounds.y0 + 0.02, Math.min(bounds.y1, S.h * 0.95 - box.max.y * scale));
      }
      f.shownAt = scale;
      const v = {
        mesh: body, s, bounds, scale,
        // Its solid shape, for bumping into others and the glass: a capsule
        // from nose to tail, as thick as the body.
        hl: Math.max(ext.z, body.length) * scale * 0.5, hr: Math.max(0.03, Math.min(ext.x, ext.y) * scale * 0.5),
        pos: new THREE.Vector3((Math.random() - 0.5) * bounds.x, SL.lerp(bounds.y0, bounds.y1, s.grounded ? 0 : Math.random()), (Math.random() - 0.5) * bounds.z),
        goal: new THREE.Vector3(), heading: Math.random() * Math.PI * 2, phase: Math.random() * 6,
        speed: Math.min(0.9, 0.25 + (s.cruiseSpeed || 1.5) * 0.15) * Math.max(0.5, S.w / 6), wait: 0
      };
      this.pickGoal(v);
      body.root.position.copy(v.pos);
      view.inner.add(body.root);
      view.fish.set(f, v);
    },

    pickGoal(v) {
      const b = v.bounds;
      v.goT = 0;
      // Somewhere worth swimming to: not right on top of where it already is, so it swims instead of spinning.
      const far = Math.min(1.5, Math.max(b.x, b.z));
      for (let i = 0; i < 8; i++) {
        v.goal.set((Math.random() * 2 - 1) * b.x, v.s.grounded ? b.y0 : SL.lerp(b.y0, b.y1, Math.random()), (Math.random() * 2 - 1) * b.z);
        if (Math.hypot(v.goal.x - v.pos.x, v.goal.z - v.pos.z) >= far) return;
      }
    },

    removeFishView(t, f) {
      const view = this.tankViews.get(t);
      if (!view) return;
      const v = view.fish.get(f);
      if (v) { view.inner.remove(v.mesh.root); view.fish.delete(f); }
    },

    refreshGhosts() {
      // The fixed spaces are gone: tanks go wherever you put them.
    },

    /** Is this tank on that floor? A Tower Tank stands on the ground floor and fills the floor above too. */
    onFloor(t, floor) { return (t.floor || 0) === floor || (floor === 1 && !!SIZES[t.size].floors); },

    tankPos(t) { return new THREE.Vector3(t.pos[0], (t.floor || 0) * ROOF_H, t.pos[1]); },

    wallH() {
      let h = ROOF_H * (this.state.floors || 1);
      // The roof goes up over a tank that outgrew the hall.
      for (const t of this.state.tanks) {
        const S = SIZES[t.size];
        if (S.grown) h = Math.max(h, (t.floor || 0) * ROOF_H + PLINTH + S.h + 1.5);
      }
      return h;
    },

    /** An animal's real size, measured once: length, height, and how thick it is. */
    realSize(s) {
      const all = this._real || (this._real = {});
      if (!all[s.id]) {
        const body = fishMesh(s);
        const e = new THREE.Box3().setFromObject(body.root).getSize(new THREE.Vector3());
        all[s.id] = { len: Math.max(e.x, e.z, body.length), h: e.y || body.radius * 2, thick: Math.min(e.x, e.y) };
      }
      return all[s.id];
    },

    /** The size a tank must be to show everything in it full size, or null if it is big enough. */
    sizeNeeded(t) {
      const S = SIZES[t.size];
      let w = S.w, h = S.h, d = S.d, area = 0;
      for (const f of t.fish) {
        const s = SL.Species.list.find((x) => x.id === f.s);
        if (!s) continue;
        const r = this.realSize(s);
        // Long enough to swim in, deep enough to turn round in.
        w = Math.max(w, r.len * 1.4);
        d = Math.max(d, r.len + r.thick + 0.3);
        h = Math.max(h, r.h / 0.8);
        if (r.len > 0.6) area += r.len * (r.thick + 0.3) * 3;
      }
      const k = Math.sqrt(Math.max(1, area / (w * d)));
      w *= k; d *= k;
      if (w <= S.w + 0.01 && d <= S.d + 0.01 && h <= S.h + 0.01) return null;
      return 'x' + Math.ceil(w - 0.01) + 'x' + Math.ceil(h - 0.01) + 'x' + Math.ceil(d - 0.01);
    },

    /**
     * No Limits: animals stay their real size and the tank grows around them,
     * moving over (and making the hall bigger) if there is no room where it is.
     */
    growTanks() {
      this._growDue = false;
      const st = this.state;
      if (!st.noLimit) return;
      let grew = null, reframe = false;
      for (const t of st.tanks) {
        const size = this.sizeNeeded(t);
        if (!size) continue;
        const floor = SIZES[size].floors ? 0 : t.floor || 0;
        const spot = this.roomFor(t, size, floor);
        if (!spot) continue;                  // no room even in the biggest hall: shown smaller
        t.size = size; t.pos = [spot.x, spot.z]; t.rot = spot.rot; t.floor = floor;
        grew = t;
        if (t === this.selected) reframe = true;
      }
      if (!grew) return;
      this.rebuildHall();
      this.rebuildTanks();
      const S = SIZES[grew.size];
      this.toast('📐 ' + grew.name + ' grew to ' + S.w + ' × ' + S.d + ' m');
      if (reframe) this.select(this.selected);
      this.refresh();
    },

    /** A tank standing where the stairs are is moved to the nearest free spot. */
    clearStairs() {
      let moved = null;
      for (const t of this.state.tanks) {
        if (this.whyNot(t.pos[0], t.pos[1], t.size, t.rot || 0, t, t.floor || 0) !== 'Keep the stairs clear') continue;
        const spot = this.roomFor(t, t.size, t.floor || 0);
        if (!spot) continue;
        t.pos = [spot.x, spot.z]; t.rot = spot.rot;
        moved = t;
      }
      if (moved) { this.rebuildHall(); this.toast(moved.name + ' moved for the stairs'); }
      return !!moved;
    },

    /** The nearest place a tank of this size can stand, widening the hall until there is one. */
    roomFor(t, size, floor) {
      const st = this.state;
      const cols = st.cols, rows = st.rows;
      const stairs = this.stairs && Object.assign({}, this.stairs);
      for (;;) {
        const half = this.halfSize();
        let best = null, bd = Infinity;
        for (const rot of [t.rot || 0, ((t.rot || 0) + 1) % 4]) {
          const look = (x, z) => {
            const dist = Math.hypot(x - t.pos[0], z - t.pos[1]);
            if (dist < bd && !this.whyNot(x, z, size, rot, t, floor)) { bd = dist; best = { x, z, rot }; }
          };
          look(t.pos[0], t.pos[1]);
          for (let x = -Math.floor(half.x); x <= half.x; x += 2) for (let z = -Math.floor(half.z); z <= half.z; z += 2) look(x, z);
          if (best) return best;
        }
        const wide = st.cols < (st.noLimit ? BIG_COLS : MAX_COLS), deep = st.rows < (st.noLimit ? BIG_ROWS : MAX_ROWS);
        if (!wide && !deep) break;
        if (deep && (!wide || half.z <= half.x)) { st.rows++; if (this.stairs) { this.stairs.zTop -= CELL_D / 2; this.stairs.zBot -= CELL_D / 2; } }
        else { st.cols++; if (this.stairs) { this.stairs.x0 -= CELL_W / 2; this.stairs.x1 -= CELL_W / 2; } }
      }
      st.cols = cols; st.rows = rows;
      if (stairs) Object.assign(this.stairs, stairs);
      return null;
    },

    footprint(size, rot) {
      const S = SIZES[size];
      return rot % 2 ? { w: S.d + 0.4, d: S.w + 0.4 } : { w: S.w + 0.4, d: S.d + 0.4 };
    },

    /** Why a tank cannot go here, or null if it can. */
    whyNot(x, z, size, rot, ignore, floor) {
      const f = this.footprint(size, rot);
      const half = this.halfSize();
      floor = floor || 0;
      const tall = !!SIZES[size].floors;
      if (tall && !SIZES[size].grown && (this.state.floors || 1) < 2) return 'A Tower Tank needs the second floor - build it in Expand';
      if (tall && floor !== 0) return 'A Tower Tank stands on the ground floor - switch to Floor 1';
      if (Math.abs(x) + f.w / 2 > half.x - 0.9 || Math.abs(z) + f.d / 2 > half.z - 0.9) return 'Too close to the wall';
      if (floor === 0 && Math.abs(x) - f.w / 2 < 3.5 && z + f.d / 2 > half.z - 5) return 'Keep the door clear';
      const st = this.stairs;
      if (st && x - f.w / 2 < st.x1 + 1.5 && z - f.d / 2 < st.zBot + 1.5) return 'Keep the stairs clear';
      for (const t of this.state.tanks) {
        if (t === ignore || !(this.onFloor(t, floor) || (tall && this.onFloor(t, 1)))) continue;
        const o = this.footprint(t.size, t.rot);
        if (Math.abs(x - t.pos[0]) < (f.w + o.w) / 2 + 1.4 && Math.abs(z - t.pos[1]) < (f.d + o.d) / 2 + 1.4) return 'Too close to another tank - leave room to walk';
      }
      return null;
    },

    /** The see-through tank that follows the mouse while you choose a spot. */
    showGhost(size, rot) {
      const S = SIZES[size];
      if (!this.ghost || this.ghost.userData.size !== size) {
        if (this.ghost) this.ghosts.remove(this.ghost);
        const g = new THREE.Group();
        const mat = new THREE.MeshBasicMaterial({ color: 0x5dff8a, transparent: true, opacity: 0.35, depthWrite: false });
        const box = new THREE.Mesh(new THREE.BoxGeometry(S.w + 0.4, S.h + PLINTH, S.d + 0.4), mat);
        box.position.y = (S.h + PLINTH) / 2;
        g.add(box);
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), new THREE.LineBasicMaterial({ color: 0xffffff }));
        edges.position.copy(box.position);
        g.add(edges);
        // An arrow on the floor at the front, where the name plate goes.
        const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.2, 3), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        arrow.rotation.x = Math.PI / 2;
        arrow.position.set(0, 0.1, S.d / 2 + 1.2);
        g.add(arrow);
        g.userData = { size, mat };
        this.ghost = g;
        this.ghosts.add(g);
      }
      this.ghost.rotation.y = rot * Math.PI / 2;
      this.ghost.visible = false;
    },

    hover(e) {
      if (!this.ghost) return;
      const view = this.viewAt(e.clientX);
      const r = view.rect;
      const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, view.camera);
      const fy = this.viewFloor * ROOF_H;
      const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -fy), new THREE.Vector3());
      if (!hit) { this.ghost.visible = false; return; }
      const x = Math.round(hit.x * 2) / 2, z = Math.round(hit.z * 2) / 2;
      const size = this.mode === 'move' ? this.moving.size : this.buildSize;
      const why = this.whyNot(x, z, size, this.placeRot, this.mode === 'move' ? this.moving : null, this.viewFloor);
      this.ghost.position.set(x, fy, z);
      this.ghost.visible = true;
      this.ghost.userData.mat.color.set(why ? 0xff5a4a : 0x5dff8a);
      this.placeAt = { x, z, why };
      if (this.el && this.el.help) this.el.help.textContent = why ? '✖ ' + why : 'Click to put it here · T or right-click turns it · Esc cancels';
    },

    turnGhost() {
      this.placeRot = (this.placeRot + 1) % 4;
      if (this.ghost) this.ghost.rotation.y = this.placeRot * Math.PI / 2;
      if (this._lastMouse) this.hover(this._lastMouse);
      this.game.audio.click();
    },

    /** Turn a built tank a quarter turn where it stands, if it still fits. */
    turnTank(t) {
      const rot = ((t.rot || 0) + 1) % 4;
      const why = this.whyNot(t.pos[0], t.pos[1], t.size, rot, t, t.floor || 0);
      if (why) { this.toast('No room to turn'); return; }
      t.rot = rot;
      this.rebuildTank(t);
      this.rebuildHall();
      if (this.placeBags) this.placeBags();
      this.game.audio.click();
      this.select(t);
      this.refresh();
    },

    startPlacing(mode, tank) {
      this.mode = mode;
      this.moving = tank || null;
      this.placeRot = tank ? tank.rot : 0;
      this.placeAt = null;
      if (tank) { const v = this.tankViews.get(tank); if (v) v.root.visible = false; }
      this.showGhost(tank ? tank.size : this.buildSize, this.placeRot);
      this.selected = null;
      this.refresh();
    },

    stopPlacing() {
      if (this.moving) { const v = this.tankViews.get(this.moving); if (v) v.root.visible = true; }
      this.moving = null;
      this.mode = null;
      if (this.ghost) this.ghost.visible = false;
      this.refresh();
    },

    place() {
      const at = this.placeAt;
      if (!at) return;
      if (at.why) { this.toast(at.why + '.'); return; }
      if (this.mode === 'move') {
        const t = this.moving;
        t.pos = [at.x, at.z];
        t.rot = this.placeRot;
        t.floor = this.viewFloor;
        this.moving = null;
        this.rebuildTank(t);
        this.rebuildHall();
        this.placeBags();
        this.mode = null;
        if (this.ghost) this.ghost.visible = false;
        this.toast(t.name + ' moved.');
        this.game.audio.click();
        this.select(t);
        this.refresh();
        return;
      }
      this.buildTankAt(at.x, at.z, this.placeRot);
    },

    setFloor(n) {
      this.viewFloor = (this.state.floors || 1) > 1 ? n : 0;
      const y = this.viewFloor * ROOF_H + 1;
      for (const c of [this.cam, this.cam2]) {
        c.goal = { target: new THREE.Vector3(c.target.x, y, c.target.z), dist: Math.max(20, c.dist), pitch: Math.max(0.6, c.pitch) };
      }
      this.selected = null;
      if (this.mode === 'build' || this.mode === 'move') this.ghost.visible = false;
      this.refresh();
    },

    /** Showing one floor: looking at the ground floor hides everything upstairs. */
    applyFloorView() {
      const two = (this.state.floors || 1) > 1;
      const hideUp = two && this.viewFloor === 0 && !this.ghostOn;
      if (this.upper) this.upper.visible = !hideUp;
      for (const [t, v] of this.tankViews) v.root.visible = !(hideUp && (t.floor || 0) === 1) && t !== this.moving;
      for (const v of this.visitors) v.mesh.visible = !(hideUp && (v.upper || v.mesh.position.y > ROOF_H * 0.6));
    },

    buyFloor() {
      if ((this.state.floors || 1) >= 2 || !this.spend(25000)) return;
      this.state.floors = 2;
      this.rebuildHall();
      this.clearStairs();
      this.rebuildTanks();
      for (const v of this.visitors) this.people.remove(v.mesh);
      this.visitors = [];
      for (const id of Object.keys(this.state.staff || {})) this.spawnStaff(id);
      this.game.audio.click();
      this.toast('🏢 Second floor built! Stairs go up from the back corner. Use the Floor button at the top to switch floors.');
      this.setFloor(1);
    },

    /** Walks a visitor to a point on a floor, by the stairs if it is the other floor. */
    routeTo(v, goal, floor) {
      v.path = [];
      const s = this.stairs;
      if (s && (v.upper ? 1 : 0) !== floor) {
        if (floor === 1) v.path.push({ p: s.bottom, upper: false }, { p: s.top, upper: true }, { p: s.off, upper: true });
        else v.path.push({ p: s.off, upper: true }, { p: s.top, upper: true }, { p: s.bottom, upper: false });
      }
      v.path.push({ p: goal, upper: floor === 1 });
      const n = v.path.shift();
      v.goal = n.p.clone();
      v.nextUpper = n.upper;
    },

    visitorY(v) {
      const s = this.stairs, p = v.mesh.position;
      if (s && p.x > s.x0 - 0.3 && p.x < s.x1 + 0.3 && p.z > s.zTop && p.z < s.zBot) {
        return ROOF_H * SL.clamp((s.zBot - p.z) / (s.zBot - s.zTop), 0, 1);
      }
      return v.upper ? ROOF_H : 0;
    },

    // --- Actions -------------------------------------------------------------

    buildTankAt(x, z, rot) {
      const S = SIZES[this.buildSize];
      rot = rot || 0;
      const floor = this.viewFloor || 0;
      const why = this.whyNot(x, z, this.buildSize, rot, null, floor);
      if (why) { this.toast(why + '.'); return; }
      if (!this.spend(S.cost)) return;
      const st = this.state;
      const t = {
        id: st.nextId++, pos: [x, z], rot, floor, size: this.buildSize, name: SL.tr(S.name) + ' ' + (st.tanks.length + 1),
        water: '#3fa8d8', sand: '#e3d3a8', light: '#eaf8ff', decor: [], fish: [], clean: 1, food: 1,
        feeder: false, filter: false
      };
      st.tanks.push(t);
      this.buildTank(t);
      this.refreshGhosts();
      this.game.audio.click();
      this.toast('Built a ' + S.name + ' for ' + money(S.cost) + '.');
      this.mode = null;
      if (this.ghost) this.ghost.visible = false;
      this.rebuildHall();        // openings in the floor above, and no lamps hanging into it
      this.select(t, this.split ? this._clickCam : null);      // only whoever built it looks at it
      this.refresh();
    },

    select(t, cam) {
      this.selected = t;
      if (t) {
        const S = SIZES[t.size];
        const p = this.tankPos(t);
        if ((t.floor || 0) !== this.viewFloor) { this.viewFloor = t.floor || 0; this.refreshTop(); }
        // Look at it from the front, where the name plate is.
        const yaw = (t.rot || 0) * Math.PI / 2;
        if (this.ghostOn && (!cam || cam === this.cam)) { this.refreshPanel(); return; }
        // Keep the camera inside the hall: try the front, then the back, then the sides,
        // and come in closer (or look down from higher) if a wall is in the way.
        const want = Math.max(7, S.w * 1.5);
        const half = this.halfSize();
        const room = (yw, pitch) => {
          const dx = Math.sin(yw) * Math.cos(pitch), dz = Math.cos(yw) * Math.cos(pitch);
          let d = want;
          if (dx > 1e-3) d = Math.min(d, (half.x - 0.8 - p.x) / dx);
          if (dx < -1e-3) d = Math.min(d, (-half.x + 0.8 - p.x) / dx);
          if (dz > 1e-3) d = Math.min(d, (half.z - 0.8 - p.z) / dz);
          if (dz < -1e-3) d = Math.min(d, (-half.z + 0.8 - p.z) / dz);
          return d;
        };
        let best = { yaw, dist: room(yaw, 0.18), pitch: 0.18 };
        for (const yw of [yaw, yaw + Math.PI, yaw + Math.PI / 2, yaw - Math.PI / 2]) {
          const d = room(yw, 0.18);
          if (d >= want - 0.01) { best = { yaw: yw, dist: want, pitch: 0.18 }; break; }
          if (d > best.dist) best = { yaw: yw, dist: d, pitch: 0.18 };
        }
        if (S.grown && best.dist < (Math.abs(Math.cos(best.yaw - (t.rot || 0) * Math.PI / 2)) > 0.7 ? S.d : S.w) / 2 + Math.max(4, S.h * 0.6)) {
          // A giant tank fills the hall: look in from above instead.
          best = { yaw, pitch: 0.95, dist: Math.max(want, (PLINTH + S.h) * 1.5) };
        } else if (best.dist < Math.min(want, 5)) {
          // Too tight everywhere: look down on it from above instead.
          const pitch = 1.0;
          best = { yaw: best.yaw, pitch, dist: Math.max(best.dist, room(best.yaw, pitch), 5) };
          const ceil = (this.state.floors || 1) > 1 && (t.floor || 0) === 0 && !SIZES[t.size].floors ? ROOF_H - 0.6 - (p.y + PLINTH + S.h * 0.5) : Infinity;
          best.dist = Math.min(best.dist, Math.max(3, ceil / Math.sin(pitch)));
        }
        (cam || this.cam).goal = { target: new THREE.Vector3(p.x, p.y + PLINTH + S.h * 0.5, p.z), dist: best.dist, pitch: best.pitch, yaw: best.yaw };
      }
      this.refreshPanel();
    },

    order(s, t) {
      const f = facts(s);
      if (!t) { this.toast('Pick a tank for it first.'); return; }
      const S = SIZES[t.size];
      if (f.L > this.maxLenOf(t)) { this.toast(s.name + ' is too big for a ' + S.name + ' - it needs a ' + SIZES[f.size].name + '.'); return; }
      const pending = this.state.orders.concat(this.holding || [], this.state.bags || []).filter((o) => o.tank === t.id);
      const used = this.used(t) + pending.reduce((a, o) => a + facts(SL.Species.list.find((x) => x.id === o.s)).units, 0);
      if (used + f.units > this.capOf(t)) { this.toast(t.name + ' is full'); return; }
      const no = this.state.noLimit ? null : forbidden(t.fish.map((x) => x.s).concat(pending.map((o) => o.s), [s.id]));
      if (no) { this.toast('NASA says no: ' + no); return; }
      if (!this.spend(f.price)) return;
      const trip = this.state.noLimit ? 1 : f.home.trip;
      this.state.orders.push({ s: s.id, tank: t.id, eta: trip, from: f.home.name });
      this.game.audio.click();
      this.toast('🚀 ' + s.name + ' ordered · ' + trip + ' s');
      this.refresh();
    },

    /** Space left in a tank, counting fish on their way and in bags. */
    spaceLeft(t) {
      const pending = this.state.orders.concat(this.holding || [], this.state.bags || []).filter((o) => o.tank === t.id);
      return this.capOf(t) - this.used(t) - pending.reduce((a, o) => { const sp = SL.Species.list.find((x) => x.id === o.s); return a + (sp ? facts(sp).units : 0); }, 0);
    },

    /** How much a tank holds and the longest animal it takes: no limit in No Limits. */
    capOf(t) { return this.state.noLimit ? Infinity : SIZES[t.size].cap; },
    maxLenOf(t) { return this.state.noLimit ? Infinity : SIZES[t.size].maxLen; },
    capText(t) { return this.state.noLimit ? '∞' : SIZES[t.size].cap; },

    used(t) {
      let u = 0;
      for (const f of t.fish) { const s = SL.Species.list.find((x) => x.id === f.s); if (s) u += facts(s).units; }
      return u;
    },

    deliver(o) {
      if (o.food) { this.state.food += o.food; this.toast('🍤 ' + o.food + ' portions of fish food delivered.'); return; }
      const t = this.state.tanks.find((x) => x.id === o.tank);
      const s = SL.Species.list.find((x) => x.id === o.s);
      if (!t || !s) { if (s) this.state.money += facts(s).price; return; }
      // It comes in a bag, set down in front of the tank it was ordered for.
      const bag = { id: this.state.nextId++, s: s.id, tank: t.id };
      this.state.bags = (this.state.bags || []).concat(bag);
      this.addBagView(bag);
      // Many at once get one message, not one each.
      const now = performance.now();
      if (this._bagMsgAt && now - this._bagMsgAt < 1500) { this._bagBurst = (this._bagBurst || 1) + 1; return; }
      this._bagMsgAt = now; this._bagBurst = 1;
      this.toast('🛍️ ' + s.name + ' is in a bag in front of ' + t.name + ' - click the bag to put it in.');
    },

    bagSpot(bag, i) {
      const t = this.state.tanks.find((x) => x.id === bag.tank);
      if (!t) return null;
      const S = SIZES[t.size];
      const local = new THREE.Vector3(-S.w / 2 + 0.6 + (i % 6) * 0.9, 0, S.d / 2 + 0.9 + Math.floor(i / 6) * 0.9);
      return local.applyAxisAngle(new THREE.Vector3(0, 1, 0), (t.rot || 0) * Math.PI / 2).add(this.tankPos(t));
    },

    addBagView(bag) {
      const s = SL.Species.list.find((x) => x.id === bag.s);
      const t = this.state.tanks.find((x) => x.id === bag.tank);
      if (!s || !t) return;
      this.bagViews = this.bagViews || new Map();
      const g = new THREE.Group();
      const water = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), new THREE.MeshStandardMaterial({
        color: 0xbfe8ff, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1, depthWrite: false }));
      water.scale.set(0.32, 0.38, 0.32);
      water.position.y = 0.4;
      water.renderOrder = 4;
      water.userData.bag = bag;
      g.add(water);
      const neck = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
      neck.position.y = 0.86; neck.rotation.x = Math.PI;
      g.add(neck);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.015, 6, 12), materials().plain(0xffd23a));
      tie.position.y = 0.76; tie.rotation.x = Math.PI / 2;
      g.add(tie);
      const body = fishMesh(s);
      const sc = Math.min(0.42 / Math.max(0.05, body.length), 0.4 / Math.max(0.02, body.radius * 2));
      body.root.scale.setScalar(sc);
      body.root.position.y = 0.38;
      g.add(body.root);
      // A tag: which tank it is going into.
      const cv = document.createElement('canvas');
      cv.width = 256; cv.height = 64;
      const x = cv.getContext('2d');
      x.fillStyle = '#0b2a3c'; x.fillRect(0, 0, 256, 64);
      x.fillStyle = '#ffd23a'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('→ ' + t.name.slice(0, 15), 128, 33);
      const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv) }));
      tag.scale.set(0.9, 0.23, 1);
      tag.position.y = 1.2;
      tag.renderOrder = 6;
      g.add(tag);
      this.scene.add(g);
      this.bagViews.set(bag, { g, water, tag, fish: body, phase: Math.random() * 6 });
      this.placeBags();
    },

    placeBags() {
      if (!this.bagViews) return;
      const count = {};
      for (const bag of this.state.bags || []) {
        const v = this.bagViews.get(bag);
        if (!v) continue;
        const i = count[bag.tank] = (count[bag.tank] || 0) + 1;
        const at = this.bagSpot(bag, i - 1);
        if (at) v.g.position.copy(at);
        // One tag for the row of bags in front of a tank.
        v.tag.visible = i === 1;
        const t = this.state.tanks.find((x) => x.id === bag.tank);
        v.floor = t ? t.floor || 0 : 0;
      }
    },

    clearBagViews() {
      if (!this.bagViews) return;
      for (const v of this.bagViews.values()) this.scene.remove(v.g);
      this.bagViews.clear();
    },

    updateBags(dt) {
      if (!this.bagViews) return;
      const t = this.clock || 0;
      const two = (this.state.floors || 1) > 1;
      for (const [bag, v] of this.bagViews) {
        const f = v.fish;
        f.root.rotation.y = Math.sin(t * 0.5 + v.phase) * 0.5;
        if (f.tail) f.tail.rotation.y = Math.sin(t * 8 + v.phase) * 0.4;
        v.water.scale.x = 0.32 + Math.sin(t * 2 + v.phase) * 0.008;
        v.g.visible = !two || this.ghostOn || (v.floor || 0) === this.viewFloor;
      }
    },

    /** Why this animal cannot go into this tank, or null. */
    cannotAdd(t, sid) {
      const s = SL.Species.list.find((x) => x.id === sid);
      if (!s || !t) return 'That tank is gone';
      const fa = facts(s), S = SIZES[t.size];
      if (fa.L > this.maxLenOf(t)) return 'Too big for a ' + S.name;
      if (this.used(t) + fa.units > this.capOf(t)) return 'Full';
      if (this.state.noLimit) return null;
      return forbidden(t.fish.map((x) => x.s).concat([sid]));
    },

    release(bag, t) {
      const why = this.cannotAdd(t, bag.s);
      if (why) { this.toast(why + '.'); return false; }
      const s = SL.Species.list.find((x) => x.id === bag.s);
      this.state.bags = this.state.bags.filter((b) => b !== bag);
      const v = this.bagViews && this.bagViews.get(bag);
      if (v) { this.scene.remove(v.g); this.bagViews.delete(bag); }
      const f = { id: this.state.nextId++, s: s.id, name: s.name, food: 1, health: 1 };
      t.fish.push(f);
      this.addFishView(t, f);
      this.placeBags();
      this.game.audio.click();
      this.toast('🐟 ' + s.name + ' swims out of its bag into ' + t.name + '!');
      this.refresh();
      return true;
    },

    /** Every bag at once: tick the ones you want, pick one tank, and put them all in. */
    openBags(pick) {
      const st = this.state;
      const bags = st.bags || [];
      if (!bags.length) { this.closeModal(); return; }
      const chosen = pick || new Set(bags);
      const tankId = this._bagTank && st.tanks.some((t) => t.id === this._bagTank) ? this._bagTank : (st.tanks[0] && st.tanks[0].id);
      const name = (b) => { const s = SL.Species.list.find((x) => x.id === b.s); return s ? s.name : 'Fish'; };
      const home = (b) => { const t = st.tanks.find((x) => x.id === b.tank); return t ? t.name : '?'; };
      const box = this.openModal('<h2>🛍️ Fish in bags (' + bags.length + ')</h2>'
        + '<div class="ty-buttons"><button class="ty-btn" data-sel="all">☑ Select all</button><button class="ty-btn" data-sel="none">☐ Select none</button>'
        + '<select class="ty-input" id="tyBagTank">' + st.tanks.map((t) => '<option value="' + t.id + '"' + (t.id === tankId ? ' selected' : '') + '>' + esc(t.name) + ' (' + this.used(t) + '/' + this.capText(t) + ')</option>').join('')
        + '<option value="own"' + (this._bagTank === 'own' ? ' selected' : '') + '>Each into the tank it was ordered for</option></select></div>'
        + '<div class="ty-baglist">' + bags.map((b, i) => '<label class="ty-bagrow"><input type="checkbox" data-bag="' + i + '"' + (chosen.has(b) ? ' checked' : '') + '> <b>' + esc(name(b)) + '</b> <span>for ' + esc(home(b)) + '</span></label>').join('') + '</div>'
        + '<div class="ty-buttons"><button class="ty-btn ty-btn--buy" data-put="1">🐟 Put the ticked fish in</button></div>');
      const sel = box.querySelector('#tyBagTank');
      sel.onchange = () => { this._bagTank = sel.value === 'own' ? 'own' : +sel.value; };
      const boxes = [...box.querySelectorAll('[data-bag]')];
      box.querySelector('[data-sel=all]').onclick = () => boxes.forEach((c) => { c.checked = true; });
      box.querySelector('[data-sel=none]').onclick = () => boxes.forEach((c) => { c.checked = false; });
      box.querySelector('[data-put]').onclick = () => {
        const want = boxes.filter((c) => c.checked).map((c) => bags[+c.dataset.bag]);
        if (!want.length) { this.toast('Tick some fish first.'); return; }
        const own = sel.value === 'own';
        const target = own ? null : st.tanks.find((t) => t.id === +sel.value);
        let put = 0;
        const why = {};
        const toast = this.toast;
        this.toast = () => {};          // one message at the end, not one per fish
        for (const b of want) {
          const t = own ? st.tanks.find((x) => x.id === b.tank) : target;
          const no = this.cannotAdd(t, b.s);
          if (no) { why[no] = (why[no] || 0) + 1; continue; }
          if (this.release(b, t)) put++;
        }
        this.toast = toast;
        const left = Object.keys(why).map((k) => why[k] + ' not put in: ' + k.toLowerCase()).join(', ');
        this.toast('🐟 ' + put + ' fish in' + (own ? '!' : ' ' + (target ? target.name : '') + '!') + (left ? ' ' + left : ''));
        if (put && this.sparkle && target) this.sparkle(this.tankPos(target).add(new THREE.Vector3(0, PLINTH + SIZES[target.size].h, 0)), 0xffe066, 80);
        if ((st.bags || []).length) this.openBags(new Set(want.filter((b) => st.bags.indexOf(b) >= 0)));
        else this.closeModal();
        this.refresh();
      };
    },

    openBag(bag) {
      const s = SL.Species.list.find((x) => x.id === bag.s);
      const box = this.openModal('<h2>🛍️ ' + esc(s ? s.name : 'Fish') + ' in a bag</h2><div class="ty-sizes">'
        + this.state.tanks.map((t) => {
          const why = this.cannotAdd(t, bag.s);
          return '<button class="ty-size" data-into="' + t.id + '"' + (why ? ' disabled' : '') + '><b>' + (t.id === bag.tank ? '★ ' : '') + esc(t.name) + '</b><span>' + SIZES[t.size].name
            + ((this.state.floors || 1) > 1 ? ' · floor ' + ((t.floor || 0) + 1) : '') + ' · ' + this.used(t) + '/' + this.capText(t) + ' space</span><em>' + (why ? '✖ ' + esc(why) : 'Put it in here') + '</em></button>';
        }).join('') + '</div><div class="ty-buttons"><button class="ty-btn ty-btn--danger" data-sellbag="1">Send it back to NASA (half price back)</button>'
          + ((this.state.bags || []).length > 1 ? '<button class="ty-btn" data-allbags="1">🛍️ All ' + this.state.bags.length + ' bags…</button>' : '') + '</div>');
      const all = box.querySelector('[data-allbags]');
      if (all) all.onclick = () => this.openBags();
      for (const b of box.querySelectorAll('[data-into]')) {
        b.onclick = () => { const t = this.state.tanks.find((x) => x.id === +b.dataset.into); if (this.release(bag, t)) this.closeModal(); };
      }
      box.querySelector('[data-sellbag]').onclick = () => {
        const back = s ? Math.round(facts(s).price * 0.5) : 0;
        this.state.money += back;
        this.state.bags = this.state.bags.filter((x) => x !== bag);
        const v = this.bagViews.get(bag);
        if (v) { this.scene.remove(v.g); this.bagViews.delete(bag); }
        this.placeBags();
        this.closeModal();
        this.toast('Sent back to NASA for ' + money(back) + '.');
        this.refresh();
      };
    },

    feed(t) {
      if (!t.fish.length) return;
      const need = t.fish.length;
      if (!this.state.infinite) {
        if (this.state.food < need) { this.toast('Not enough food (' + this.state.food + '/' + need + ')'); return; }
        this.state.food -= need;
      }
      t.food = 1;
      for (const f of t.fish) f.food = 1;
      this.game.audio.click();
      this.refreshPanel();
    },

    clean(t) {
      if (!this.spend(25)) return;
      t.clean = 1;
      this.game.audio.click();
      this.refreshPanel();
    },

    sellFish(t, f) {
      const s = SL.Species.list.find((x) => x.id === f.s);
      const back = s ? Math.round(facts(s).price * 0.5) : 0;
      t.fish = t.fish.filter((x) => x !== f);
      this.removeFishView(t, f);
      this.state.money += back;
      this.toast('Sold ' + f.name + ' back to NASA for ' + money(back) + '.');
      this.refreshPanel();
    },

    moveFish(t, f, to) {
      const s = SL.Species.list.find((x) => x.id === f.s);
      if (!s || !to || to === t) return;
      const fa = facts(s), S = SIZES[to.size];
      if (fa.L > this.maxLenOf(to)) { this.toast(f.name + ' will not fit in a ' + S.name + '.'); return; }
      if (this.used(to) + fa.units > this.capOf(to)) { this.toast(to.name + ' is full.'); return; }
      const no = this.state.noLimit ? null : forbidden(to.fish.map((x) => x.s).concat([f.s]));
      if (no) { this.toast(no); return; }
      t.fish = t.fish.filter((x) => x !== f);
      this.removeFishView(t, f);
      to.fish.push(f);
      this.addFishView(to, f);
      this.refreshPanel();
    },

    sellTank(t) {
      let back = Math.round(SIZES[t.size].cost * 0.5);
      for (const f of t.fish) { const s = SL.Species.list.find((x) => x.id === f.s); if (s) back += Math.round(facts(s).price * 0.5); }
      this.state.tanks = this.state.tanks.filter((x) => x !== t);
      this.state.orders = this.state.orders.filter((o) => o.tank !== t.id);
      for (const b of (this.state.bags || []).filter((x) => x.tank === t.id)) { const bs = SL.Species.list.find((x) => x.id === b.s); if (bs) back += facts(bs).price; }
      this.state.bags = (this.state.bags || []).filter((x) => x.tank !== t.id);
      this.state.money += back;
      this.selected = null;
      this.rebuildTanks();
      this.rebuildHall();
      this.toast('Tank sold for ' + money(back) + '.');
      this.refresh();
    },

    placeDecor(t, lx, lz) {
      const def = DECOR.find((d) => d.type === this.decorType);
      if (!def || !this.spend(def.cost)) return;
      const S = SIZES[t.size];
      t.decor.push({ type: def.type, x: SL.clamp(lx / (S.w / 2), -0.9, 0.9), z: SL.clamp(lz / (S.d / 2), -0.9, 0.9), yaw: Math.random() * 6.28, seed: Math.floor(Math.random() * 1e6) });
      this.rebuildTank(t);
      this.game.audio.click();
      this.refreshPanel();
    },

    rebuildTank(t) {
      const view = this.tankViews.get(t);
      if (view) this.tankGroup.remove(view.root);
      this.tankViews.delete(t);
      this.buildTank(t);
    },

    expand(axis) {
      const st = this.state;
      if (axis === 'col' && st.cols >= (st.noLimit ? BIG_COLS : MAX_COLS)) return;
      if (axis === 'row' && st.rows >= (st.noLimit ? BIG_ROWS : MAX_ROWS)) return;
      const cost = this.expandCost();
      if (!this.spend(cost)) return;
      if (axis === 'col') st.cols++; else st.rows++;
      // Slots are counted from the corner, so the hall grows around the tanks.
      this.rebuildHall();
      this.rebuildTanks();
      this.toast('The hall is bigger: ' + Math.round(this.halfSize().x * 2) + ' × ' + Math.round(this.halfSize().z * 2) + ' m.');
      this.refresh();
    },

    expandCost() { const n = this.state.cols * this.state.rows; return Math.round(1500 * Math.pow(n / 4, 1.5) / 50) * 50; },

    // --- Simulation -------------------------------------------------------

    appeal() {
      const seen = new Set();
      let a = 0, clean = 0, happy = 0, n = 0;
      for (const t of this.state.tanks) {
        a += 5 + t.decor.length * 3;
        clean += t.clean;
        for (const f of t.fish) {
          const s = SL.Species.list.find((x) => x.id === f.s);
          if (!s) continue;
          const fa = facts(s);
          const mood = Math.min(1, f.food * 1.5) * f.health;
          a += (4 + Math.sqrt(fa.price) * 0.7) * (0.4 + 0.6 * mood) * (0.5 + 0.5 * t.clean);
          happy += mood; n++;
          if (!seen.has(s.id)) { seen.add(s.id); a += 12 + (fa.home.n === 3 ? 0 : 8); }
        }
      }
      if (this.has('touchpool')) a += 60;
      if (this.has('playground')) a += 20;
      const tanks = this.state.tanks.length || 1;
      const rating = Math.max(0, Math.min(5, (Math.log10(1 + a) - 0.8) * 2.2 * (n ? 0.5 + 0.5 * happy / n : 0.5) * (0.6 + 0.4 * clean / tanks)));
      return { appeal: a, species: seen.size, fish: n, rating, happy: n ? happy / n : 0, clean: clean / tanks };
    },

    /** How well the fish are looked after, and how much of the ticket visitors pay for it (0.3 to 1). */
    care() {
      let n = 0, sum = 0, hungry = 0, dirty = 0;
      for (const t of this.state.tanks) {
        for (const f of t.fish) {
          const fed = SL.clamp(f.food / 0.3, 0, 1);
          const clean = SL.clamp(t.clean / 0.4, 0, 1);
          if (fed < 1) hungry++;
          if (clean < 1) dirty++;
          sum += fed * 0.5 + clean * 0.3 + f.health * 0.2;
          n++;
        }
      }
      const pay = n ? 0.3 + 0.7 * sum / n : 1;
      const why = hungry && dirty ? 'fish are hungry and tanks are dirty' : hungry ? hungry + ' fish are hungry' : dirty ? 'some tanks are dirty' : 'some fish are weak';
      return { pay, why };
    },

    simulate(dt) {
      const st = this.state;
      st.time += dt;
      if (st.time >= DAY) {
        st.time -= DAY;
        st.day++;
        // Upkeep: the lights, the pumps, the staff.
        let bill = 0;
        for (const t of st.tanks) bill += 10 + (t.filter ? 15 : 0) + (t.feeder ? 10 : 0);
        if (!st.infinite) st.money -= bill;
        this.toast('Day ' + st.day + '. Yesterday ' + st.stats.today + ' visitors came. Upkeep paid: ' + money(bill) + '.');
        st.stats.today = 0;
        this.breed();
        this.payStaff();
        this.eventAt = Math.random() < 0.7 ? DAY * (0.35 + Math.random() * 0.35) : null;
      }
      this.staffWork(dt);
      if (this.eventAt && st.time >= this.eventAt) { this.eventAt = null; this.startEvent(); }
      if (this.celebrity > 0) this.celebrity -= dt;
      // NASA orders in flight.
      const landing = [];
      const fast = this.has('pad2') ? 2 : 1;
      for (const o of st.orders) { o.eta -= dt * fast; if (o.eta <= 0) landing.push(o); }
      if (landing.length) {
        st.orders = st.orders.filter((o) => o.eta > 0);
        this.launchRocket(landing);
      }
      // The tanks: food, dirt, and the health that follows them.
      for (const t of st.tanks) {
        const S = SIZES[t.size];
        const load = st.noLimit ? Math.min(1, this.used(t) / S.cap) : this.used(t) / S.cap;
        t.clean = Math.max(0, t.clean - dt * (0.002 + load * 0.006) * (t.filter ? 0.25 : 1));
        if (t.filter && t.clean < 0.9) t.clean = Math.min(1, t.clean + dt * 0.002);
        if (this.has('staff')) t.clean = Math.min(1, t.clean + dt * 0.003);
        for (const f of t.fish.slice()) {
          f.food = Math.max(0, f.food - dt / 100);
          if (t.feeder && f.food < 0.4 && (st.infinite || st.food > 0)) {
            if (!st.infinite) st.food--;
            f.food = 1;
            if (st.food === 5) this.toast('Fish food is running low - only 5 left. Order more!');
          }
          const bad = f.food < 0.05 || t.clean < 0.12 || load > 1.001;
          const vet = this.has('vet') ? 2 : 1;
          // Fish never die of hunger or dirt: they get weak and sad, and visitors pay less to see them.
          f.health = SL.clamp(f.health + dt * (bad ? -1 / (70 * vet) : vet / 50), 0.15, 1);
        }
        // Hunters eat the little ones.
        t._hunt = (t._hunt || 0) + dt;
        if (t._hunt > 25) {
          t._hunt = 0;
          this.hunt(t);
        }
      }
      // Visitors.
      const ap = this.appeal();
      this.rating = ap;
      st.stats.bestRating = Math.max(st.stats.bestRating, ap.rating);
      this._goalT = (this._goalT || 0) - dt;
      if (this._goalT <= 0) { this._goalT = 1; this.checkGoals(ap); }
      const care = this.care();
      this._careWarn = (this._careWarn || 0) - dt;
      if (care.pay < 0.85 && this._careWarn <= 0 && st.tanks.length) {
        this._careWarn = 40;
        this.toast('😟 Visitors pay ' + Math.round(care.pay * 100) + '% · ' + care.why);
      }
      const fair = 4 + ap.appeal / 25;
      const open = st.time > DAY * 0.25 && st.time < DAY * 0.85 && st.tanks.length > 0;
      const boost = (this.celebrity > 0 ? 2 : 1) * (this.has('parking') ? 1.3 : 1) * (this.has('billboard') ? 1.15 : 1) * (this.has('playground') ? 1.1 : 1);
      const perSec = open ? boost * (ap.appeal / 160) * SL.clamp(Math.pow(fair / Math.max(1, st.ticket), 1.6), 0, 2.5) : 0;
      this.spawnAcc += perSec * dt;
      while (this.spawnAcc >= 1) {
        this.spawnAcc -= 1;
        const spend = Math.round(((this.has('giftshop') ? 3 : 0) + (this.has('cafe') ? 4 : 0)) * care.pay);
        const pay = Math.round(st.ticket * care.pay * (this.hired('guide') ? 1.3 : 1));
        st.money += pay + spend;
        st.stats.earned += spend;
        st.stats.visitors++;
        st.stats.today++;
        st.stats.earned += pay;
        this.spawnVisitor();
      }
    },

    planetsShown() {
      const seen = new Set();
      for (const t of this.state.tanks) for (const f of t.fish) {
        const s = SL.Species.list.find((x) => x.id === f.s);
        if (s && SL.Planet) for (const p of PLANETS) if (SL.Planet.livesOn(s, p.n)) seen.add(p.n);
      }
      return seen.size;
    },

    hasLeviathan() {
      return this.state.tanks.some((t) => t.fish.some((f) => { const s = SL.Species.list.find((x) => x.id === f.s); return s && s.leviathan; }));
    },

    checkGoals(ap) {
      const st = this.state;
      st.goals = st.goals || [];
      for (const g of GOALS) {
        if (st.goals.indexOf(g.id) >= 0 || !g.test(this, ap)) continue;
        st.goals.push(g.id);
        st.money += g.reward;
        this.toast('🏆 Goal complete: ' + g.name + '!  +' + money(g.reward));
        if (this.game.audio.pickUp) this.game.audio.pickUp();
      }
    },

    openGoals() {
      const done = this.state.goals || [];
      this.openModal('<h2>🏆 Goals</h2><p class="ty-sub">' + done.length + ' / ' + GOALS.length + '</p><table class="ty-table">'
        + GOALS.map((g) => '<tr class="' + (done.indexOf(g.id) >= 0 ? 'is-done' : '') + '"><td>' + (done.indexOf(g.id) >= 0 ? '✅ ' : '⬜ ') + g.name + '</td><td>' + money(g.reward) + '</td></tr>').join('')
        + '</table>');
    },

    /**
     * A hungry hunter may catch a small fish. Hunters get along with each other and
     * never eat another hunter; a well fed hunter leaves everyone alone; and plants,
     * rocks and caves give little fish places to hide.
     */
    hunt(t) {
      const hide = Math.min(0.75, t.decor.length * 0.08);
      for (const f of t.fish) {
        const s = SL.Species.list.find((x) => x.id === f.s);
        if (!s || !facts(s).fierce || f.food > 0.3) continue;
        const L = facts(s).L;
        const prey = t.fish.find((g) => {
          if (g === f || g.s === f.s) return false;
          const gs = SL.Species.list.find((x) => x.id === g.s);
          return gs && !facts(gs).fierce && facts(gs).L < L * 0.4;
        });
        if (prey && Math.random() < 0.5 && Math.random() > hide) {
          t.fish = t.fish.filter((x) => x !== prey);
          this.removeFishView(t, prey);
          f.food = 1;
          this.toast('😱 ' + f.name + ' ate ' + prey.name + '! Feed your hunters');
          this.refreshPanel();
          return;
        }
      }
    },

    breed() {
      for (const t of this.state.tanks) {
        const count = {};
        for (const f of t.fish) if (f.health > 0.8 && f.food > 0.3) count[f.s] = (count[f.s] || 0) + 1;
        for (const id of Object.keys(count)) {
          if (count[id] < 2) continue;
          const s = SL.Species.list.find((x) => x.id === id);
          if (!s || s.leviathan || facts(s).L > 2) continue;
          if (this.used(t) + facts(s).units > this.capOf(t) || Math.random() > (this.has('lab') ? 0.85 : 0.45)) continue;
          const f = { id: this.state.nextId++, s: id, name: 'Baby ' + s.name, food: 1, health: 1 };
          t.fish.push(f);
          this.addFishView(t, f);
          this.toast('🐣 A baby ' + s.name + ' was born in ' + t.name + '!');
          this.state.stats.babies = (this.state.stats.babies || 0) + 1;
        }
      }
    },

    /** A free pad, or null while every pad has a rocket on it or coming in. */
    freePad() {
      const pads = [this.padPos].concat(this.pad2Pos ? [this.pad2Pos] : []);
      return pads.find((p) => !this.rockets.some((r) => r.pad === p)) || null;
    },

    launchRocket(orders) {
      // One rocket to a pad: the next waits in orbit until a pad is clear.
      const pad = this.freePad();
      if (!pad) {
        this.holding = (this.holding || []).concat(orders);
        return;
      }
      const mesh = rocketMesh();
      mesh.position.copy(pad).setY(120);
      this.scene.add(mesh);
      this.rockets.push({ mesh, t: 0, orders, delivered: false, pad });
      this.toast('🚀 NASA rocket coming in to land with ' + orders.length + (orders.length === 1 ? ' fish' : ' fish') + '!');
    },

    updateRockets(dt) {
      for (const r of this.rockets.slice()) {
        r.t += dt;
        const m = r.mesh;
        const flame = m.userData.flame;
        if (r.t < 4) {
          const k = r.t / 4;
          m.position.y = 120 * Math.pow(1 - k, 2.2);
          flame.visible = true;
          flame.scale.y = 0.8 + Math.random() * 0.5;
        } else if (r.t < 7) {
          m.position.y = 0.3;
          flame.visible = false;
          if (!r.delivered) {
            r.delivered = true;
            m.userData.crate.visible = false;
            for (const o of r.orders) this.deliver(o);
            this.refresh();
          }
        } else {
          const k = (r.t - 7) / 4;
          m.position.y = 0.3 + 150 * k * k;
          flame.visible = true;
          flame.scale.y = 1 + Math.random() * 0.6;
          if (k >= 1) {
            this.scene.remove(m);
            this.rockets = this.rockets.filter((x) => x !== r);
            if (this.holding && this.holding.length) { const next = this.holding; this.holding = []; this.launchRocket(next); }
          }
        }
      }
    },

    spawnVisitor(kid) {
      if (this.visitors.filter((v) => !v.staff).length >= (kid ? 50 : 36) || !this.state.tanks.length) return;
      let seed = Math.floor(Math.random() * 1e6);
      let mesh = personMesh(seed);
      for (let k = 0; kid && !mesh.userData.kid && k < 40; k++) { seed = Math.floor(Math.random() * 1e6); mesh = personMesh(seed); }
      mesh.position.copy(this.entrance).add(new THREE.Vector3((Math.random() - 0.5) * 3, 0, 0));
      this.people.add(mesh);
      const v = { mesh, seed, stops: 2 + Math.floor(Math.random() * 4), wait: 0, goal: this.door.clone(), leaving: false };
      this.visitors.push(v);
    },

    /** What a visitor thinks of the tank in front of them, said in a bubble. */
    think(v, t) {
      const say = [];
      const kinds = t.fish.map((f) => SL.Species.list.find((x) => x.id === f.s)).filter(Boolean);
      if (!kinds.length) say.push('It\'s empty...', 'Where are the fish?');
      else {
        if (t.clean < 0.35) say.push('Eww, dirty water!', 'I can\'t see anything', 'Someone clean this!');
        if (t.fish.some((f) => f.food < 0.15)) say.push('The fish look hungry', 'Poor little fish...');
        const big = kinds.find((s) => facts(s).fierce);
        if (big) say.push('Whoa, a ' + big.name + '!', 'Look at those teeth!', 'Is the glass strong enough?');
        const alien = kinds.find((s) => facts(s).home.n !== 3);
        if (alien) say.push('A ' + alien.name + ' from ' + facts(alien).home.name + '!', 'That\'s from another planet?!');
        if (t.decor.length >= 6) say.push('So pretty!', 'I love the plants');
        if (new Set(kinds.map((s) => s.id)).size >= 4) say.push('So many kinds of fish!');
        if (t.clean > 0.6 && !t.fish.some((f) => f.food < 0.15)) {
          const k = kinds[Math.floor(Math.random() * kinds.length)];
          say.push('Cool ' + k.name + '!', 'I love the ' + k.name, 'Mom, look!', 'Best aquarium ever!');
        }
      }
      if (!say.length) return;
      this.say(v, say[Math.floor(Math.random() * say.length)]);
    },

    say(v, text, time) {
      const cv = document.createElement('canvas');
      cv.width = 512; cv.height = 112;
      const x = cv.getContext('2d');
      x.font = 'bold 34px sans-serif';
      const w = Math.min(500, x.measureText(text).width + 44);
      x.fillStyle = '#ffffff'; x.strokeStyle = '#223'; x.lineWidth = 4;
      const l = (512 - w) / 2;
      x.beginPath(); x.moveTo(l + 20, 6); x.arcTo(l + w - 2, 6, l + w - 2, 80, 20); x.arcTo(l + w - 2, 80, l, 80, 20);
      x.lineTo(270, 80); x.lineTo(256, 104); x.lineTo(242, 80);
      x.arcTo(l + 2, 80, l + 2, 6, 20); x.arcTo(l + 2, 6, l + w, 6, 20); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#123'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(text, 256, 44, 480);
      if (v.bubble) v.mesh.remove(v.bubble);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
      sp.scale.set(2.2, 0.48, 1);
      sp.position.y = v.mesh.userData.kid ? 1.7 : 2.3;
      sp.renderOrder = 8;
      v.mesh.add(sp);
      v.bubble = sp;
      v.bubbleT = time || 3.5;
    },

    /** A feeding show: the fish rush up for food, visitors crowd round and leave tips. Once a day per tank. */
    startShow(t) {
      const st = this.state;
      const view = this.tankViews.get(t);
      if (!view || !t.fish.length) { this.toast('Put some fish in first!'); return; }
      if (t.showDay === st.day) { this.toast(t.name + ' already had its show today. Come back tomorrow!'); return; }
      const need = t.fish.length;
      if (!st.infinite && st.food < need) { this.toast('A show needs ' + need + ' fish food. Order more!'); return; }
      if (!st.infinite) st.food -= need;
      t.showDay = st.day;
      for (const f of t.fish) f.food = 1;
      const S = SIZES[t.size];
      // Food pellets sprinkled on the water.
      const pellets = new THREE.Group();
      const pm = materials().plain(0xc0702a);
      for (let i = 0; i < 40; i++) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.03 + Math.random() * 0.03, 6, 4), pm);
        p.position.set((Math.random() - 0.5) * S.w * 0.6, PLINTH + S.h * (0.9 + Math.random() * 0.1), (Math.random() - 0.5) * S.d * 0.6);
        p.userData.v = 0.05 + Math.random() * 0.12;
        pellets.add(p);
      }
      view.root.add(pellets);
      view.show = { t: 24, pellets, crowd: [] };
      // Everyone nearby comes to watch.
      const p0 = this.tankPos(t).setY(0);
      const yaw = (t.rot || 0) * Math.PI / 2;
      for (const v of this.visitors) {
        if (v.staff || v.leaving || (v.upper ? 1 : 0) !== (t.floor || 0)) continue;
        if (v.mesh.position.distanceTo(p0) > 40) continue;
        const spot = new THREE.Vector3((Math.random() - 0.5) * S.w, 0, S.d / 2 + 1.2 + Math.random() * 2.5)
          .applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(p0);
        this.routeTo(v, spot, t.floor || 0);
        v.wait = 0;
        v.look = p0.clone();
        v.atTank = t;
        v.stops = Math.max(v.stops, 1);
        v.watching = t;
        view.show.crowd.push(v);
      }
      this.game.audio.click();
      this.toast('🎤 Feeding show at ' + t.name + '! ' + view.show.crowd.length + ' visitors are coming to watch.');
      this.refresh();
    },

    updateShows(dt) {
      for (const [t, view] of this.tankViews) {
        const sh = view.show;
        if (!sh) continue;
        sh.t -= dt;
        const S = view.size;
        for (const p of sh.pellets.children) {
          p.position.y = Math.max(PLINTH + 0.1, p.position.y - p.userData.v * dt);
          p.position.x += Math.sin(this.clock * 2 + p.id) * dt * 0.05;
        }
        // Cheers from the crowd.
        sh.cheer = (sh.cheer || 0) - dt;
        if (sh.cheer <= 0 && sh.crowd.length) {
          sh.cheer = 0.6 + Math.random() * 0.8;
          const v = sh.crowd[Math.floor(Math.random() * sh.crowd.length)];
          if (this.visitors.indexOf(v) >= 0 && !v.bubble) {
            const f = t.fish[Math.floor(Math.random() * t.fish.length)];
            const k = f && SL.Species.list.find((x) => x.id === f.s);
            const lines = ['Yay!', 'Wow!', 'Look at them eat!', 'Feeding time!', 'So fast!', '👏👏👏', k ? 'Go ' + k.name + '!' : 'Go fish!', 'Again, again!'];
            this.say(v, lines[Math.floor(Math.random() * lines.length)], 2.2);
            v.pointing = true;
          }
        }
        if (sh.t <= 0) {
          view.root.remove(sh.pellets);
          view.show = null;
          const here = sh.crowd.filter((v) => this.visitors.indexOf(v) >= 0).length;
          const kinds = new Set(t.fish.map((f) => f.s)).size;
          const tip = Math.round(here * (3 + kinds * 2) + t.fish.length * 5);
          this.state.money += tip;
          this.state.stats.earned += tip;
          this.state.stats.shows = (this.state.stats.shows || 0) + 1;
          this.toast('👏 The show at ' + t.name + ' is over: ' + here + ' visitors watched and left ' + money(tip) + ' in tips!');
          this.refresh();
        }
      }
    },

    /** Something happens today: a school trip, an inspector, a celebrity, a gift from NASA. */
    startEvent() {
      const st = this.state;
      if (!st.tanks.length) return;
      const ap = this.rating || this.appeal();
      const pick = ['school', 'inspector', 'celebrity', 'gift', 'school'][Math.floor(Math.random() * 5)];
      if (pick === 'school') {
        const n = 10 + Math.floor(Math.random() * 6);
        const each = Math.max(1, Math.round(st.ticket * 0.5));
        this.toast('🚌 A school trip! ' + n + ' kids are coming in - half price tickets (' + money(each) + ' each).');
        let i = 0;
        const iv = setInterval(() => {
          if (!this.active || i++ >= n) { clearInterval(iv); return; }
          this.spawnVisitor(true);
          st.money += each; st.stats.earned += each; st.stats.visitors++; st.stats.today++;
        }, 450);
      } else if (pick === 'inspector') {
        const r = ap.rating;
        if (r >= 3) {
          const prize = Math.round(r * 900);
          st.money += prize;
          this.toast('🕵️ The aquarium inspector came by and loved it (' + r.toFixed(1) + ' stars)! Award: ' + money(prize) + '.');
        } else {
          this.toast('🕵️ Inspector: ' + r.toFixed(1) + ' ★. Need 3 ★');
        }
      } else if (pick === 'celebrity') {
        this.celebrity = 40;
        this.toast('🌟 A famous diver is visiting! Twice as many visitors for a while.');
      } else {
        const L = SL.Species.list.filter((s) => facts(s).price <= 900);
        for (let k = 0; k < 30; k++) {
          const s = L[Math.floor(Math.random() * L.length)];
          const t = st.tanks.find((x) => !this.cannotAdd(x, s.id));
          if (s && t) {
            this.toast('🎁 NASA sent a free gift: a ' + s.name + '!');
            this.deliver({ s: s.id, tank: t.id });
            return;
          }
        }
      }
    },

    updateVisitors(dt) {
      for (const v of this.visitors.slice()) {
        const m = v.mesh;
        if (v.bubble) {
          v.bubbleT -= dt;
          v.bubble.material.opacity = SL.clamp(v.bubbleT / 0.5, 0, 1);
          if (v.bubbleT <= 0) { m.remove(v.bubble); v.bubble = null; }
        }
        const to = v.goal.clone().sub(m.position).setY(0);
        const d = to.length();
        if (v.wait > 0) {
          v.wait -= dt;
          m.position.y = this.visitorY(v);
          animatePerson(m, false, this.clock, v.pointing);
          continue;
        }
        if (d < 0.4) {
          if (v.nextUpper !== undefined) { v.upper = v.nextUpper; v.nextUpper = undefined; }
          if (v.path && v.path.length) { const n = v.path.shift(); v.goal = n.p.clone(); v.nextUpper = n.upper; continue; }
          if (v.watching) {
            // Stay and watch the feeding show until it ends.
            const sv = this.tankViews.get(v.watching);
            v.watching = null;
            if (sv && sv.show) { v.wait = sv.show.t + 1; faceTo(m, v.look); v.pointing = true; v.arrived = true; continue; }
          }
          if (v.leaving && v.goal.z > this.door.z + 5) { this.people.remove(m); this.visitors = this.visitors.filter((x) => x !== v); continue; }
          if (v.leaving && !v.upper && v.goal.distanceTo(this.door) < 0.5) { v.goal = this.entrance.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 0, 6)); continue; }
          if (v.leaving) { this.routeTo(v, this.door, 0); continue; }
          if (v.stops <= 0) { v.leaving = true; this.routeTo(v, this.door, 0); continue; }
          // Walk to the front of a tank and look in.
          const t = this.state.tanks[Math.floor(Math.random() * this.state.tanks.length)];
          if (!t) { v.leaving = true; this.routeTo(v, this.door, 0); continue; }
          const S = SIZES[t.size];
          const p = this.tankPos(t).setY(0);
          // A spot in front of the glass, on a side that is not against a wall.
          const hs = this.halfSize();
          const inHall = (q) => Math.abs(q.x) < hs.x - 0.6 && q.z > -hs.z + 0.6 && q.z < hs.z - 0.6;
          let spot = null;
          for (const side of Math.random() < 0.5 ? [1, -1] : [-1, 1]) {
            const q = new THREE.Vector3((Math.random() - 0.5) * S.w * 0.8, 0, side * (S.d / 2 + 1.2))
              .applyAxisAngle(new THREE.Vector3(0, 1, 0), (t.rot || 0) * Math.PI / 2).add(p);
            if (inHall(q)) { spot = q; break; }
          }
          if (!spot) { v.stops--; continue; }
          this.routeTo(v, spot, t.floor || 0);
          const prev = v.look;
          if (v.arrived && v.atTank && Math.random() < 0.45) this.think(v, v.atTank);
          v.atTank = t;
          v.look = p.clone();
          v.stops--;
          if (v.arrived) v.wait = 2 + Math.random() * 5;
          // Stand facing the tank they just walked up to.
          if (v.wait > 0 && prev) faceTo(m, prev);
          v.pointing = m.userData.kid ? Math.random() < 0.7 : Math.random() < 0.2;
          v.arrived = true;
          continue;
        }
        to.normalize();
        m.position.addScaledVector(to, Math.min(d, dt * (m.userData.kid ? 1.9 : 1.5) * (v.watching ? 2.2 : 1)));
        // Always face the way you walk (no moonwalking); turn smoothly, quick enough to never walk backwards.
        let dd = Math.atan2(to.x, to.z) - m.rotation.y;
        while (dd > Math.PI) dd -= Math.PI * 2;
        while (dd < -Math.PI) dd += Math.PI * 2;
        m.rotation.y += Math.abs(dd) > 1.6 ? dd : dd * Math.min(1, dt * 12);
        m.rotation.x = 0;
        m.rotation.z = 0;
        m.position.y = this.visitorY(v);
        animatePerson(m, true, this.clock, false);
      }
    },

    updateFish(dt) {
      if (this._growDue) this.growTanks();
      for (const [t, view] of this.tankViews) {
        const S = view.size;
        for (const b of view.bubbles) {
          b.position.y += dt * 0.8;
          if (b.position.y > S.h * 0.9) b.position.y = 0.3;
        }
        view.water.material.opacity = 0.22 + (1 - t.clean) * 0.5;
        view.water.material.color.set(t.water).lerp(new THREE.Color(0x5a6a2a), (1 - t.clean) * 0.7);
        for (const [f, v] of view.fish) {
          if (v.wait > 0) v.wait -= dt;
          const to = v.goal.clone().sub(v.pos);
          const d = to.length();
          const dh = Math.hypot(to.x, to.z);
          v.goT = (v.goT || 0) + dt;
          if (d < 0.15 || dh < 0.25 && Math.abs(to.y) < 0.3 || v.goT > 9 || (view.show && !v.showing)) {
            if (view.show) {
              // Feeding time: dart about just under the surface, then dive for the sinking food.
              v.showing = true;
              const high = Math.random() < 0.7;
              v.goal.set((Math.random() - 0.5) * v.bounds.x * 1.4, high ? v.bounds.y1 : v.bounds.y0 + (v.bounds.y1 - v.bounds.y0) * Math.random(), (Math.random() - 0.5) * v.bounds.z * 1.4);
              v.wait = 0;
              v.goT = 0;
            } else { v.showing = false; this.pickGoal(v); v.wait = Math.random() < 0.3 ? Math.random() * 2 : 0; }
            continue;
          }
          const want = Math.atan2(to.x, to.z);
          let diff = want - v.heading;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          // Slow down to turn, and near the goal, so it never circles round and round it.
          const turnSlow = SL.clamp(Math.cos(diff), 0.15, 1);
          const nearSlow = SL.clamp(dh / 1.2, 0.3, 1);
          // Turtles, rays and the big ones turn slowly and gracefully; small fish dart.
          const turnK = v.s.profile === 'turtle' ? 0.35 : (v.s.profile === 'ray' || v.s.profile === 'whale' || f.shownAt < 0.6 ? 0.5 : 1);
          if (dh > 0.2) v.heading += SL.clamp(diff, -dt * turnK * (2 + 3 * (1 - turnSlow * nearSlow)), dt * turnK * (2 + 3 * (1 - turnSlow * nearSlow)));
          const sp = v.wait > 0 ? 0 : v.speed * (view.show ? 2.2 : 1) * (f.health < 0.4 ? 0.4 : 1) * (dh > 0.2 ? turnSlow * nearSlow : 0.5);
          if (dh > 0.2) {
            v.pos.x += Math.sin(v.heading) * sp * dt;
            v.pos.z += Math.cos(v.heading) * sp * dt;
          }
          v.pos.y += SL.clamp(to.y, -1, 1) * Math.max(sp, v.speed * 0.4) * dt * 0.6;
          v.pos.x = SL.clamp(v.pos.x, -v.bounds.x, v.bounds.x);
          v.pos.z = SL.clamp(v.pos.z, -v.bounds.z, v.bounds.z);
          v.pos.y = SL.clamp(v.pos.y, v.bounds.y0, v.bounds.y1);
          const root = v.mesh.root;
          root.position.copy(v.pos);
          root.rotation.set(-SL.clamp(to.y / Math.max(0.3, d), -0.5, 0.5) * 0.6, v.heading, f.health < 0.2 ? 1.2 : 0);
          v.phase += dt * (3 + sp * 6);
          // Lizards sweep their tail slowly, like a crocodile; fish flick theirs.
          const liz = v.s.profile === 'lizard';
          const ph = liz ? v.phase * 0.35 : v.phase;
          const wag = liz ? Math.sin(ph - 1.2) * 0.2 : Math.sin(v.phase) * 0.35;
          if (v.mesh.tail) v.mesh.tail.rotation.y = wag;
          // The body bends a little, spread along its length (each piece bends on top of the one before,
          // so a small bend each adds up). Shells, bells and stiff bodies hardly bend at all.
          const segN = v.mesh.segs.length;
          if (segN > 1) {
            const flex = BEND[v.s.profile] !== undefined ? BEND[v.s.profile] : 0.5;
            const each = flex / (segN - 1);
            for (let i = 1; i < segN; i++) v.mesh.segs[i].rotation.y = Math.sin(ph - i * (liz ? 2.5 : 5) / segN) * each;
          }
          for (const w of v.mesh.wings) w.rotation.z = w.userData.side * Math.sin(v.phase * 0.5) * 0.4;
        }
        this.solidFish(view);
      }
    },

    /**
     * Fish are solid: they bump apart instead of swimming through each other,
     * and nose and tail stay inside the glass whichever way they face.
     */
    solidFish(view) {
      const S = view.size;
      const list = [];
      for (const [f, v] of view.fish) {
        const g = f.grow !== undefined ? f.grow : 1;
        list.push({ v, hl: (v.hl || 0.1) * g, r: (v.hr || 0.05) * g });
      }
      const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();
      const dir = (o, out) => out.set(Math.sin(o.v.heading), 0, Math.cos(o.v.heading));
      const seg = (o, a, b) => { dir(o, a); const k = o.hl * 0.75; b.copy(o.v.pos).addScaledVector(a, -k); a.multiplyScalar(k).add(o.v.pos); };
      const d1 = new THREE.Vector3(), d2 = new THREE.Vector3(), rr = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3();
      // Closest points between two segments.
      const closest = (a0, a1, b0, b1) => {
        d1.subVectors(a1, a0); d2.subVectors(b1, b0); rr.subVectors(a0, b0);
        const a = d1.dot(d1), e = d2.dot(d2), ff = d2.dot(rr);
        let sN = 0, tN = 0;
        if (a <= 1e-6 && e <= 1e-6) { p1.copy(a0); p2.copy(b0); return; }
        if (a <= 1e-6) { tN = SL.clamp(ff / e, 0, 1); }
        else {
          const c = d1.dot(rr);
          if (e <= 1e-6) { sN = SL.clamp(-c / a, 0, 1); }
          else {
            const bb = d1.dot(d2), den = a * e - bb * bb;
            sN = den > 1e-6 ? SL.clamp((bb * ff - c * e) / den, 0, 1) : 0;
            tN = (bb * sN + ff) / e;
            if (tN < 0) { tN = 0; sN = SL.clamp(-c / a, 0, 1); } else if (tN > 1) { tN = 1; sN = SL.clamp((bb - c) / a, 0, 1); }
          }
        }
        p1.copy(a0).addScaledVector(d1, sN); p2.copy(b0).addScaledVector(d2, tN);
      };
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j];
          const reach = a.hl + b.hl + a.r + b.r;
          if (Math.abs(a.v.pos.x - b.v.pos.x) > reach || Math.abs(a.v.pos.z - b.v.pos.z) > reach || Math.abs(a.v.pos.y - b.v.pos.y) > a.r + b.r + 0.05) continue;
          seg(a, A, B); seg(b, C, D);
          closest(A, B, C, D);
          const gap = p2.clone().sub(p1);
          const dist = gap.length(), min = a.r + b.r;
          if (dist >= min) continue;
          if (dist < 1e-4) gap.set(Math.cos(i + j * 1.7), 0.2, Math.sin(i + j * 1.7)); else gap.divideScalar(dist);
          // The smaller one gets out of the way of the bigger.
          const ma = a.hl * a.r + 1e-4, mb = b.hl * b.r + 1e-4, push = (min - dist);
          a.v.pos.addScaledVector(gap, -push * mb / (ma + mb));
          b.v.pos.addScaledVector(gap, push * ma / (ma + mb));
        }
      }
      // The glass.
      const limX = S.w / 2 - 0.08, limZ = S.d / 2 - 0.08;
      for (const o of list) {
        const v = o.v;
        // Too long to face the short way? Keep it turned along the long way.
        const cMax = (limZ - o.r) / Math.max(0.01, o.hl), sMax = (limX - o.r) / Math.max(0.01, o.hl);
        let sn = Math.sin(v.heading), cs = Math.cos(v.heading);
        if (cMax < 1 && Math.abs(cs) > cMax) { cs = Math.sign(cs) * Math.max(0, cMax); sn = Math.sign(sn || 1) * Math.sqrt(1 - cs * cs); v.heading = Math.atan2(sn, cs); }
        if (sMax < 1 && Math.abs(sn) > sMax) { sn = Math.sign(sn) * Math.max(0, sMax); cs = Math.sign(cs || 1) * Math.sqrt(1 - sn * sn); v.heading = Math.atan2(sn, cs); }
        const ex = Math.abs(sn) * o.hl + o.r, ez = Math.abs(cs) * o.hl + o.r;
        v.pos.x = SL.clamp(v.pos.x, -Math.max(0, limX - ex), Math.max(0, limX - ex));
        v.pos.z = SL.clamp(v.pos.z, -Math.max(0, limZ - ez), Math.max(0, limZ - ez));
        v.pos.y = SL.clamp(v.pos.y, v.bounds.y0, v.bounds.y1);
        v.mesh.root.position.copy(v.pos);
        v.mesh.root.rotation.y = v.heading;
      }
    },

    frame(dt) {
      if (!this.active) return;
      this.clock = (this.clock || 0) + dt;
      const sdt = dt * this.speed;
      if (this.speed > 0) this.simulate(sdt);
      this.updateRockets(dt);
      if (this.speed > 0) {
        // Fish swim at their own calm pace whatever the game speed: at 8x they used to whirl
        // round like spinning tops. (Hunger and the rest still run at game speed.)
        this.updateFish(Math.min(dt, 0.05) * Math.min(this.speed, 1.5));
        this.updateVisitors(sdt);
      }
      this.updateCamera(dt);
      this.applyFloorView();
      this.updateBags(dt);
      this.updateShows(dt);
      // Sky through the day.
      const k = this.state.time / DAY;
      const sun = Math.max(0, Math.sin(Math.PI * (k - 0.2) / 0.7));
      const sky = new THREE.Color(0x0d1830).lerp(new THREE.Color(this.state.colors.sky), Math.min(1, sun * 1.6));
      this.scene.background.copy(sky);
      this.scene.fog.color.copy(sky);

      this.saveTimer -= dt;
      if (this.saveTimer <= 0) { this.saveTimer = 30; this.save(); }
      this._hud = (this._hud || 0) - dt;
      if (this._hud <= 0) { this._hud = 0.25; this.refreshTop(); this.refreshPanelBars(); }

      const r = this.game.renderer;
      const canvas = r.domElement;
      const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
      if (!this.split) {
        if (this.camera.aspect !== w / h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
        this.setRoofFor(this.camera, dt);
        r.render(this.scene, this.camera);
        return;
      }
      const half = Math.floor(w / 2);
      r.setScissorTest(true);
      for (const [cam, x] of [[this.camera, 0], [this.camera2, half]]) {
        if (cam.aspect !== (w - half) / h) { cam.aspect = (w - half) / h; cam.updateProjectionMatrix(); }
        r.setViewport(x, 0, w - half, h);
        r.setScissor(x, 0, w - half, h);
        this.setRoofFor(cam, dt);
        r.render(this.scene, cam);
      }
      r.setScissorTest(false);
      r.setViewport(0, 0, w, h);
    },

    /**
     * The ghost camera: fly anywhere, through walls and glass, looking with
     * the mouse. W A S D fly, E up, Q down, Shift faster.
     */
    toggleGhost() {
      const cam = this.camera;
      this.ghostOn = !this.ghostOn;
      if (this.ghostOn) {
        const d = cam.getWorldDirection(new THREE.Vector3());
        this.ghostView = { pos: cam.position.clone(), yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(SL.clamp(d.y, -1, 1)) };
        this.toast('👻 Ghost camera: W A S D fly, E up, Q down, Shift faster, drag to look. G or Esc to go back.');
      } else {
        // Back to orbiting, round a point just ahead of where the ghost was looking.
        const gv = this.ghostView;
        const d = new THREE.Vector3(-Math.sin(gv.yaw) * Math.cos(gv.pitch), Math.sin(gv.pitch), -Math.cos(gv.yaw) * Math.cos(gv.pitch));
        const c = this.cam;
        c.dist = 12;
        c.target.copy(gv.pos).addScaledVector(d, c.dist);
        c.yaw = gv.yaw;
        c.pitch = SL.clamp(-gv.pitch, 0.05, 1.4);
        c.goal = null;
      }
      this.refresh();
    },

    flyGhost(dt) {
      const k = this.keys || {};
      const gv = this.ghostView;
      const fast = k.ShiftLeft || k.ShiftRight ? 3 : 1;
      const speed = 9 * fast * dt;
      const fwd = new THREE.Vector3(-Math.sin(gv.yaw) * Math.cos(gv.pitch), Math.sin(gv.pitch), -Math.cos(gv.yaw) * Math.cos(gv.pitch));
      const right = new THREE.Vector3(Math.cos(gv.yaw), 0, -Math.sin(gv.yaw));
      if (k.KeyW || (!this.split && k.ArrowUp)) gv.pos.addScaledVector(fwd, speed);
      if (k.KeyS || (!this.split && k.ArrowDown)) gv.pos.addScaledVector(fwd, -speed);
      if (k.KeyA || (!this.split && k.ArrowLeft)) gv.pos.addScaledVector(right, -speed);
      if (k.KeyD || (!this.split && k.ArrowRight)) gv.pos.addScaledVector(right, speed);
      if (k.KeyE) gv.pos.y += speed;
      if (k.KeyQ) gv.pos.y -= speed;
      gv.pos.y = SL.clamp(gv.pos.y, 0.3, 200);
      gv.pos.x = SL.clamp(gv.pos.x, -400, 400);
      gv.pos.z = SL.clamp(gv.pos.z, -400, 400);
      this.camera.position.copy(gv.pos);
      this.camera.rotation.set(gv.pitch, gv.yaw, 0, 'YXZ');
      // Up the stairs, or through the ceiling: the floor you are on is the one shown.
      if ((this.state.floors || 1) > 1) this.viewFloor = gv.pos.y > ROOF_H ? 1 : 0;
    },

    updateCamera(dt) {
      const k = this.keys || {};
      const two = this.split;
      if (this.ghostOn) {
        this.flyGhost(dt);
        if (two) this.moveCam(dt, this.cam2, this.camera2, {
          f: k.ArrowUp, b: k.ArrowDown, l: k.ArrowLeft, r: k.ArrowRight,
          tl: k.Comma, tr: k.Period, zi: k.Equal || k.NumpadAdd || k.PageUp, zo: k.Minus || k.NumpadSubtract || k.PageDown
        });
        return;
      }
      this.moveCam(dt, this.cam, this.camera, {
        f: k.KeyW || (!two && k.ArrowUp), b: k.KeyS || (!two && k.ArrowDown), l: k.KeyA || (!two && k.ArrowLeft), r: k.KeyD || (!two && k.ArrowRight),
        tl: k.KeyQ, tr: k.KeyE, zi: k.KeyR, zo: k.KeyF
      });
      if (two) {
        this.moveCam(dt, this.cam2, this.camera2, {
          f: k.ArrowUp, b: k.ArrowDown, l: k.ArrowLeft, r: k.ArrowRight,
          tl: k.Comma, tr: k.Period, zi: k.Equal || k.NumpadAdd || k.PageUp, zo: k.Minus || k.NumpadSubtract || k.PageDown
        });
      }
    },

    moveCam(dt, c, cam, keys) {
      const pan = c.dist * 0.8 * dt;
      const fwd = new THREE.Vector3(-Math.sin(c.yaw), 0, -Math.cos(c.yaw));
      const right = new THREE.Vector3(Math.cos(c.yaw), 0, -Math.sin(c.yaw));
      if (keys.f) { c.target.addScaledVector(fwd, pan); c.goal = null; }
      if (keys.b) { c.target.addScaledVector(fwd, -pan); c.goal = null; }
      if (keys.l) { c.target.addScaledVector(right, -pan); c.goal = null; }
      if (keys.r) { c.target.addScaledVector(right, pan); c.goal = null; }
      if (keys.tl) c.yaw += dt * 1.5;
      if (keys.tr) c.yaw -= dt * 1.5;
      if (keys.zi) { c.dist *= Math.exp(-dt * 1.2); c.goal = null; }
      if (keys.zo) { c.dist *= Math.exp(dt * 1.2); c.goal = null; }
      if (c.goal) {
        const k = 1 - Math.exp(-dt * 4);
        c.target.lerp(c.goal.target, k);
        c.dist += (c.goal.dist - c.dist) * k;
        c.pitch += (c.goal.pitch - c.pitch) * k;
        if (c.goal.yaw !== undefined) {
          let dy = c.goal.yaw - c.yaw;
          while (dy > Math.PI) dy -= Math.PI * 2;
          while (dy < -Math.PI) dy += Math.PI * 2;
          c.yaw += dy * k;
        }
        if (c.target.distanceTo(c.goal.target) < 0.05 && Math.abs(c.goal.dist - c.dist) < 0.05) c.goal = null;
      }
      const half = this.halfSize();
      c.target.x = SL.clamp(c.target.x, -half.x - 30, half.x + 30);
      c.target.z = SL.clamp(c.target.z, -half.z - 30, half.z + 30);
      c.pitch = SL.clamp(c.pitch, 0.02, 1.45);
      c.dist = SL.clamp(c.dist, 3, 160);
      cam.position.set(
        c.target.x + Math.sin(c.yaw) * Math.cos(c.pitch) * c.dist,
        c.target.y + Math.sin(c.pitch) * c.dist,
        c.target.z + Math.cos(c.yaw) * Math.cos(c.pitch) * c.dist);
      if (cam.position.y < 0.5) cam.position.y = 0.5;
      cam.lookAt(c.target);
    },

    // --- Input ---------------------------------------------------------------

    bindInput() {
      const canvas = this.game.canvas;
      this.keys = {};
      let down = null;
      this.h = {
        down: (e) => {
          if (!this.active) return;
          down = { x: e.clientX, y: e.clientY, b: e.button, moved: 0, shift: e.shiftKey, c: this.viewAt(e.clientX).c };
          e.preventDefault();
        },
        move: (e) => {
          if (this.active) this._lastMouse = { clientX: e.clientX, clientY: e.clientY };
          if (this.active && (this.mode === 'build' || this.mode === 'move') && e.target === this.game.canvas) this.hover(e);
          if (!this.active || !down) return;
          const dx = e.clientX - down.x, dy = e.clientY - down.y;
          down.moved += Math.abs(dx) + Math.abs(dy);
          down.x = e.clientX; down.y = e.clientY;
          const c = down.c;
          if (this.ghostOn && c === this.cam) {
            this.ghostView.yaw -= dx * 0.004;
            this.ghostView.pitch = SL.clamp(this.ghostView.pitch - dy * 0.004, -1.5, 1.5);
            return;
          }
          if (down.b === 2 || down.shift) {
            const right = new THREE.Vector3(Math.cos(c.yaw), 0, -Math.sin(c.yaw));
            const fwd = new THREE.Vector3(-Math.sin(c.yaw), 0, -Math.cos(c.yaw));
            c.target.addScaledVector(right, -dx * c.dist * 0.002).addScaledVector(fwd, dy * c.dist * 0.002);
          } else {
            c.yaw -= dx * 0.005;
            c.pitch += dy * 0.004;
          }
          c.goal = null;
        },
        up: (e) => {
          if (!this.active || !down) return;
          const d = down;
          down = null;
          if (d.moved < 6 && d.b === 0 && e.target === canvas) this.click(e);
          // Right-click while placing a tank turns it.
          if (d.moved < 6 && d.b === 2 && e.target === canvas && (this.mode === 'build' || this.mode === 'move')) this.turnGhost();
        },
        wheel: (e) => {
          if (!this.active) return;
          const c = this.viewAt(e.clientX).c;
          if (this.ghostOn && c === this.cam) {
            const gv = this.ghostView;
            const fwd = new THREE.Vector3(-Math.sin(gv.yaw) * Math.cos(gv.pitch), Math.sin(gv.pitch), -Math.cos(gv.yaw) * Math.cos(gv.pitch));
            gv.pos.addScaledVector(fwd, -e.deltaY * 0.02);
            e.preventDefault();
            return;
          }
          c.dist *= Math.pow(1.0015, e.deltaY);
          c.goal = null;
          e.preventDefault();
        },
        menu: (e) => { if (this.active) e.preventDefault(); },
        key: (e) => {
          if (!this.active) return;
          if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
          this.keys[e.code] = true;
          if (e.code === 'Escape') { this.closeModal(); if (this.mode === 'build' || this.mode === 'move') this.stopPlacing(); else { this.mode = null; this.refreshTools(); } }
          if (e.code === 'KeyG') this.toggleGhost();
          if (e.code === 'Escape' && this.ghostOn && !(this.mode === 'build' || this.mode === 'move')) this.toggleGhost();
          if (e.code === 'KeyT' && (this.mode === 'build' || this.mode === 'move')) this.turnGhost();
          if (e.code === 'Space') { this.speed = this.speed ? 0 : 1; this.refreshTop(); e.preventDefault(); }
          if (this.split && /^Arrow|^Page/.test(e.code)) e.preventDefault();
          // Player two looks into the tank nearest the middle of their view.
          if (this.split && (e.code === 'Enter' || e.code === 'NumpadEnter')) {
            e.preventDefault();
            if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
            let best = null, bd = Infinity;
            for (const t of this.state.tanks) {
              const d = this.tankPos(t).setY(0).distanceTo(this.cam2.target.clone().setY(0));
              if (d < bd) { bd = d; best = t; }
            }
            if (best) this.select(best, this.cam2);
          }
        },
        keyup: (e) => { if (this.keys) this.keys[e.code] = false; }
      };
      canvas.addEventListener('mousedown', this.h.down);
      window.addEventListener('mousemove', this.h.move);
      window.addEventListener('mouseup', this.h.up);
      canvas.addEventListener('wheel', this.h.wheel, { passive: false });
      canvas.addEventListener('contextmenu', this.h.menu);
      window.addEventListener('keydown', this.h.key);
      window.addEventListener('keyup', this.h.keyup);
    },

    unbindInput() {
      if (!this.h) return;
      const canvas = this.game.canvas;
      canvas.removeEventListener('mousedown', this.h.down);
      window.removeEventListener('mousemove', this.h.move);
      window.removeEventListener('mouseup', this.h.up);
      canvas.removeEventListener('wheel', this.h.wheel);
      canvas.removeEventListener('contextmenu', this.h.menu);
      window.removeEventListener('keydown', this.h.key);
      window.removeEventListener('keyup', this.h.keyup);
      this.h = null;
    },

    click(e) {
      const view = this.viewAt(e.clientX);
      const rect = view.rect;
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, view.camera);
      this._clickCam = view.c;
      if (this.mode === 'build' || this.mode === 'move') {
        this.hover(e);
        this.place();
        return;
      }
      if (this.mode === 'decor' && this.selected) {
        const view = this.tankViews.get(this.selected);
        const hit = view && ray.intersectObject(view.sand, false)[0];
        if (hit) {
          const local = view.inner.worldToLocal(hit.point.clone());
          this.placeDecor(this.selected, local.x, local.z);
          return;
        }
      }
      if (this.bagViews && this.bagViews.size) {
        const bags = [];
        for (const v of this.bagViews.values()) if (v.g.visible) bags.push(v.water);
        const bh = ray.intersectObjects(bags, false)[0];
        if (bh) { this.openBag(bh.object.userData.bag); return; }
      }
      const targets = [];
      for (const [t, view] of this.tankViews) if (view.root.visible) targets.push(view.glass, view.sand);
      const hit = ray.intersectObjects(targets, false)[0];
      if (hit) this.select(hit.object.userData.tank, view.c);
    },

    /** Which half of the screen a point is in: its camera and its rectangle. */
    viewAt(x) {
      const r = this.game.canvas.getBoundingClientRect();
      if (!this.split) return { c: this.cam, camera: this.camera, rect: r };
      const half = r.width / 2;
      if (x - r.left < half) return { c: this.cam, camera: this.camera, rect: { left: r.left, top: r.top, width: half, height: r.height } };
      return { c: this.cam2, camera: this.camera2, rect: { left: r.left + half, top: r.top, width: r.width - half, height: r.height } };
    },

    toggleSplit() {
      this.split = !this.split;
      if (this.split) { this.cam2.target.copy(this.cam.target); this.cam2.dist = this.cam.dist; this.cam2.pitch = this.cam.pitch; this.cam2.yaw = this.cam.yaw + 1.2; }
      this.ui.classList.toggle('is-split', this.split);
      this.toast(this.split ? '👥 Split screen · P2: controller, or arrows , . + - Enter' : 'Split screen off.');
      this.refresh();
    },

    // --- Panels ------------------------------------------------------------

    toast(text) {
      if (!this.ui) { this._pending = (this._pending || []).concat(text); return; }
      const t = $('div', 'ty-toast', esc(text));
      this.el.toasts.prepend(t);
      setTimeout(() => t.classList.add('is-gone'), 5200);
      setTimeout(() => t.remove(), 6000);
      while (this.el.toasts.children.length > 5) this.el.toasts.lastChild.remove();
    },

    buildUI() {
      const ui = $('div', 'ty');
      ui.id = 'tycoon';
      ui.innerHTML = `
        <div class="ty-top">
          <div class="ty-name" id="tyName"></div>
          <div class="ty-stat"><b id="tyMoney"></b><span>money</span></div>
          <div class="ty-stat"><b id="tyFood"></b><span>fish food</span></div>
          <div class="ty-stat"><b id="tyDay"></b><span id="tyClock"></span></div>
          <div class="ty-stat"><b id="tyVisitors"></b><span>visitors today</span></div>
          <div class="ty-stat"><b id="tyStars"></b><span id="tyRating"></span></div>
          <div class="ty-speed" id="tySpeed"></div>
          <button class="ty-btn" id="tyGhost">👻 Ghost camera</button>
          <button class="ty-btn" id="tyFloor"></button>
          <button class="ty-btn" id="tyRoof"></button>
          <button class="ty-btn" id="tySplit">👥 Split screen</button>
          <button class="ty-btn ty-btn--quit" id="tyQuit">Save &amp; quit</button>
        </div>
        <div class="ty-tools" id="tyTools"></div>
        <div class="ty-panel" id="tyPanel"></div>
        <div class="ty-orders" id="tyOrders"></div>
        <div class="ty-toasts" id="tyToasts"></div>
        <div class="ty-help" id="tyHelp">Drag: turn · Right-drag / WASD: move · Wheel: zoom · Click a tank to look in · Space: pause</div>
        <div class="ty-modal" id="tyModal"><div class="ty-modal__box" id="tyModalBox"></div></div>`;
      document.body.appendChild(ui);
      this.ui = ui;
      this.el = {};
      for (const id of ['tyHelp', 'tyName', 'tyMoney', 'tyFood', 'tyDay', 'tyClock', 'tyVisitors', 'tyStars', 'tyRating', 'tySpeed', 'tyQuit', 'tyTools', 'tyPanel', 'tyOrders', 'tyToasts', 'tyModal', 'tyModalBox']) {
        this.el[id.slice(2).toLowerCase()] = ui.querySelector('#' + id);
      }
      this.el.toasts = this.el.toasts;
      this.el.quit.addEventListener('click', () => this.quit());
      ui.querySelector('#tySplit').addEventListener('click', (e) => { this.game.audio.click(); this.toggleSplit(); e.currentTarget.blur(); });
      ui.insertBefore($('div', 'ty-divider'), this.el.modal);
      ui.insertBefore($('div', 'ty-p2tag', 'PLAYER 2 · 🎮 or arrows move · , . turn · + − zoom · Enter look in'), this.el.modal);
      this.el.modal.addEventListener('mousedown', (e) => { if (e.target === this.el.modal) this.closeModal(); });
      this._splitBtn = ui.querySelector('#tySplit');
      this._roofBtn = ui.querySelector('#tyRoof');
      this._floorBtn = ui.querySelector('#tyFloor');
      this._ghostBtn = ui.querySelector('#tyGhost');
      this._ghostBtn.addEventListener('click', (e) => { this.game.audio.click(); e.currentTarget.blur(); this.toggleGhost(); });
      this._floorBtn.addEventListener('click', (e) => { this.game.audio.click(); e.currentTarget.blur(); this.setFloor(this.viewFloor ? 0 : 1); });
      this._roofBtn.addEventListener('click', (e) => {
        const order = ['auto', 'on', 'off'];
        this.state.roof = order[(order.indexOf(this.state.roof || 'auto') + 1) % 3];
        this.game.audio.click();
        e.currentTarget.blur();
        this.toast({ auto: 'Roof: auto', on: 'Roof: always on.', off: 'Roof: off.' }[this.state.roof]);
        this.refreshTop();
      });
      for (const sp of [0, 1, 2, 4, 8]) {
        const b = $('button', 'ty-btn ty-btn--small', sp ? sp + 'x' : '❚❚');
        b.dataset.speed = sp;
        b.addEventListener('click', () => { this.speed = sp; this.refreshTop(); });
        this.el.speed.appendChild(b);
      }
      this.refreshTools();
      if (this._pending) { for (const t of this._pending) this.toast(t); this._pending = null; }
    },

    async quit() {
      await this.save();
      this.stop();
      this.game.world = null;
      await SL.Menu.open(this.game);
    },

    refresh() {
      this.refreshTop();
      this.refreshTools();
      this.refreshPanel();
    },

    refreshTop() {
      if (!this.ui) return;
      const st = this.state;
      const ap = this.rating || this.appeal();
      this.el.name.textContent = st.name;
      this.el.money.textContent = st.infinite ? '∞' : money(st.money);
      this.el.money.classList.toggle('is-bad', st.money < 0);
      this.el.day.textContent = 'Day ' + st.day;
      this.el.food.textContent = st.infinite ? '∞' : st.food;
      this.el.food.classList.toggle('is-bad', !st.infinite && st.food < 10);
      const hours = 6 + (st.time / DAY) * 24 * 0.75;
      const hh = Math.floor(hours) % 24, mm = Math.floor((hours % 1) * 60);
      const open = st.time > DAY * 0.25 && st.time < DAY * 0.85;
      this.el.clock.textContent = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm + (open ? ' · open' : ' · closed');
      this.el.visitors.textContent = st.stats.today;
      const stars = Math.round(ap.rating * 2) / 2;
      this.el.stars.textContent = '★★★★★'.slice(0, Math.floor(stars)) + (stars % 1 ? '½' : '') + '☆☆☆☆☆'.slice(0, 5 - Math.ceil(stars));
      this.el.rating.textContent = ap.species + ' species · ' + ap.fish + ' animals';
      for (const b of this.el.speed.children) b.classList.toggle('is-on', +b.dataset.speed === this.speed);
      if (this._splitBtn) this._splitBtn.classList.toggle('is-on', !!this.split);
      if (this._ghostBtn) this._ghostBtn.classList.toggle('is-on', !!this.ghostOn);
      if (this._floorBtn) {
        this._floorBtn.style.display = (st.floors || 1) > 1 ? '' : 'none';
        this._floorBtn.textContent = '🏢 Floor ' + (this.viewFloor + 1) + ' of 2';
      }
      if (this._roofBtn) this._roofBtn.textContent = '🏠 Roof: ' + { auto: 'Auto', on: 'On', off: 'Off' }[this.state.roof || 'auto'];
      // Orders in flight.
      const lines = st.orders.map((o) => {
        if (o.food) return '<div>🍤 ' + o.food + ' fish food <b>' + Math.ceil(o.eta) + ' s</b></div>';
        const s = SL.Species.list.find((x) => x.id === o.s);
        const t = st.tanks.find((x) => x.id === o.tank);
        return '<div>🚀 ' + esc(s ? s.name : o.s) + ' → ' + esc(t ? t.name : '?') + ' <b>' + Math.ceil(o.eta) + ' s</b></div>';
      });
      if (this.holding && this.holding.length) lines.unshift('<div>🛰️ A rocket is waiting for a free pad…</div>');
      if (this.rockets.length) lines.unshift('<div>🛬 A NASA rocket is landing…</div>');
      const nb = (st.bags || []).length;
      if (nb) lines.push('<div>🛍️ <b>' + nb + '</b> fish waiting in bags - click a bag to put it in a tank</div>');
      const html = lines.length ? '<h4>Deliveries</h4>' + lines.join('') : '';
      if (html !== this._ordersHtml) { this._ordersHtml = html; this.el.orders.innerHTML = html; }
    },

    refreshTools() {
      if (!this.ui) return;
      const box = this.el.tools;
      box.innerHTML = '';
      if (this.el.help && this.mode !== 'build' && this.mode !== 'move') {
        this.el.help.textContent = this.ghostOn ? '👻 W A S D fly · E up · Q down · Shift faster · Drag to look · Wheel: forward/back · G: stop'
          : 'Drag: turn · Right-drag / WASD: move · Wheel: zoom · Click a tank to look in · G: ghost camera · Space: pause';
      }
      const tool = (icon, label, fn, on) => {
        const b = $('button', 'ty-tool' + (on ? ' is-on' : ''), '<span>' + icon + '</span>' + label);
        b.addEventListener('click', () => { this.game.audio.click(); fn(); });
        box.appendChild(b);
      };
      tool('🏗️', 'Build tank', () => (this.mode === 'build' ? this.stopPlacing() : this.openBuild()), this.mode === 'build');
      if (this.mode === 'build' || this.mode === 'move') tool('⟳', 'Turn it (T / right-click)', () => this.turnGhost(), false);
      tool('🚀', 'Order from NASA', () => this.openShop());
      tool('🍤', 'Order food', () => this.openFood());
      tool('🌿', 'Decorate', () => {
        if (!this.selected) { this.toast('Click a tank first, then decorate it.'); return; }
        this.mode = this.mode === 'decor' ? null : 'decor';
        this.refresh();
      }, this.mode === 'decor');
      tool('📐', 'Expand', () => this.openExpand());
      tool('🎨', 'Customize', () => this.openCustomize());
      if ((this.state.bags || []).length) tool('🛍️', 'Bags (' + this.state.bags.length + ')', () => this.openBags());
      tool('📊', 'Stats', () => this.openStats());
      tool('👷', 'Staff', () => this.openStaff());
      tool('🏆', 'Goals', () => this.openGoals());
      tool('🏛️', 'Whole hall', () => { this.selected = null; if (this.split) this.cam2.goal = { target: new THREE.Vector3(0, 1, 0), dist: 30 + this.state.cols * 6, pitch: 0.8 }; this.cam.goal = { target: new THREE.Vector3(0, 1, 0), dist: 30 + this.state.cols * 6, pitch: 0.8 }; this.refreshPanel(); });
    },

    bar(v, cls) {
      return '<div class="ty-bar ' + (cls || '') + '"><i style="width:' + Math.round(SL.clamp(v, 0, 1) * 100) + '%"></i></div>';
    },

    refreshPanelBars() {
      if (!this.ui || !this.selected) return;
      const t = this.selected;
      const p = this.el.panel;
      const c = p.querySelector('[data-bar=clean] i');
      if (c) c.style.width = Math.round(t.clean * 100) + '%';
      for (const f of t.fish) {
        const row = p.querySelector('[data-fish="' + f.id + '"]');
        if (!row) continue;
        const bars = row.querySelectorAll('.ty-bar i');
        if (bars[0]) bars[0].style.width = Math.round(f.food * 100) + '%';
        if (bars[1]) bars[1].style.width = Math.round(f.health * 100) + '%';
      }
      if (t.fish.length !== this._panelCount) this.refreshPanel();
    },

    refreshPanel() {
      if (!this.ui) return;
      const p = this.el.panel;
      const t = this.selected;
      if (!t || this.state.tanks.indexOf(t) < 0) {
        this.selected = null;
        p.classList.remove('is-visible');
        return;
      }
      p.classList.add('is-visible');
      this._panelCount = t.fish.length;
      const st = this.state;
      const S = SIZES[t.size];
      const used = this.used(t);
      let html = '<div class="ty-panel__head"><input class="ty-input" id="tyTankName" value="' + esc(t.name) + '" maxlength="24"><button class="ty-btn ty-btn--small" id="tyClose">✕</button></div>'
        + '<div class="ty-sub">' + S.name + ' · fits animals up to ' + (isFinite(this.maxLenOf(t)) ? S.maxLen + ' m' : 'any size') + '</div>'
        + '<div class="ty-row"><span>Space</span>' + this.bar(st.noLimit ? 0 : used / S.cap, !st.noLimit && used > S.cap ? 'is-bad' : '') + '<em>' + used + '/' + this.capText(t) + '</em></div>'
        + '<div class="ty-row"><span>Clean</span><div class="ty-bar" data-bar="clean"><i style="width:' + Math.round(t.clean * 100) + '%"></i></div></div>'
        + '<div class="ty-buttons">'
        + '<button class="ty-btn" data-act="order">🚀 Order fish</button>'
        + '<button class="ty-btn" data-act="feed">🍤 Feed (' + t.fish.length + ' food)</button>'
        + '<button class="ty-btn' + (t.showDay === this.state.day ? '' : ' ty-btn--buy') + '" data-act="show"' + (t.showDay === this.state.day || !t.fish.length ? ' disabled' : '') + '>🎤 Feeding show' + (t.showDay === this.state.day ? ' (done today)' : '') + '</button>'
        + '<button class="ty-btn" data-act="clean">🧽 Clean ($25)</button>'
        + (t.feeder ? '' : '<button class="ty-btn" data-act="feeder">Auto-feeder ($600)</button>')
        + (t.filter ? '' : '<button class="ty-btn" data-act="filter">Filter ($900)</button>')
        + '<button class="ty-btn" data-act="decor">' + (this.mode === 'decor' ? '✔ Done decorating' : '🌿 Decorate') + '</button>'
        + '<button class="ty-btn" data-act="move">↔ Move tank</button>'
        + '<button class="ty-btn" data-act="turn">⟳ Turn</button>'
        + '</div>'
        + '<div class="ty-colors">'
        + '<label>Water<input type="color" data-col="water" value="' + t.water + '"></label>'
        + '<label>Sand<input type="color" data-col="sand" value="' + t.sand + '"></label>'
        + '<label>Light<input type="color" data-col="light" value="' + t.light + '"></label>'
        + '</div>';
      if (this.mode === 'decor') {
        html += '<div class="ty-sub">Pick one, click the sand.</div><div class="ty-decor">'
          + DECOR.map((d) => '<button class="ty-chip' + (d.type === this.decorType ? ' is-on' : '') + '" data-decor="' + d.type + '">' + d.name + ' <b>$' + d.cost + '</b></button>').join('')
          + '</div><div class="ty-buttons"><button class="ty-btn" data-act="undo">Remove last piece</button><button class="ty-btn" data-act="cleardecor">Clear all</button></div>';
      }
      const waiting = (this.state.bags || []).filter((b) => b.tank === t.id);
      if (waiting.length) html += '<div class="ty-buttons"><button class="ty-btn ty-btn--buy" data-act="bags">🛍️ Put in ' + waiting.length + ' bagged fish</button></div>';
      html += '<h4>Animals (' + t.fish.length + ')</h4><div class="ty-fish">';
      if (!t.fish.length) html += '<div class="ty-sub">Empty</div>';
      const others = this.state.tanks.filter((x) => x !== t);
      for (const f of t.fish) {
        const s = SL.Species.list.find((x) => x.id === f.s);
        html += '<div class="ty-fishrow" data-fish="' + f.id + '">'
          + '<div class="ty-fishrow__name"><input class="ty-input ty-input--small" data-rename="' + f.id + '" value="' + esc(f.name) + '" maxlength="24"><small>' + esc(s ? s.name : '?') + (f.shownAt && f.shownAt < 0.9 ? ' · adult, shown at ' + Math.max(1, Math.round(f.shownAt * 100)) + '% size to fit' : '') + '</small></div>'
          + '<div class="ty-fishrow__bars"><span>Food</span>' + this.bar(f.food) + '<span>Health</span>' + this.bar(f.health, 'is-health') + '</div>'
          + '<div class="ty-fishrow__acts">'
          + (others.length ? '<select class="ty-input ty-input--small" data-move="' + f.id + '"><option value="">Move to…</option>' + others.map((o) => '<option value="' + o.id + '">' + esc(o.name) + '</option>').join('') + '</select>' : '')
          + '<button class="ty-btn ty-btn--small" data-sell="' + f.id + '">Sell</button></div></div>';
      }
      html += '</div><button class="ty-btn ty-btn--danger" data-act="selltank">Sell this tank</button>';
      p.innerHTML = html;

      p.querySelector('#tyClose').onclick = () => { this.selected = null; this.mode = null; this.refresh(); };
      p.querySelector('#tyTankName').onchange = (e) => { t.name = e.target.value.trim() || S.name; this.rebuildTank(t); this.refreshTop(); };
      for (const b of p.querySelectorAll('[data-act]')) {
        b.onclick = () => {
          const a = b.dataset.act;
          if (a === 'move') { this.toast('Move ' + t.name + ' · T turn · Esc cancel'); this.startPlacing('move', t); return; }
          if (a === 'turn') { this.turnTank(t); return; }
          if (a === 'bags') { for (const b of (this.state.bags || []).filter((x) => x.tank === t.id)) this.release(b, t); return; }
          if (a === 'order') this.openShop(t);
          if (a === 'feed') this.feed(t);
          if (a === 'show') this.startShow(t);
          if (a === 'clean') this.clean(t);
          if (a === 'feeder' && this.spend(600)) { t.feeder = true; this.toast('Auto-feeder on'); }
          if (a === 'filter' && this.spend(900)) { t.filter = true; this.toast('Filter fitted: the water stays much cleaner.'); }
          if (a === 'decor') this.mode = this.mode === 'decor' ? null : 'decor';
          if (a === 'undo' && t.decor.length) { t.decor.pop(); this.rebuildTank(t); }
          if (a === 'cleardecor') { t.decor = []; this.rebuildTank(t); }
          if (a === 'selltank' && window.confirm('Sell ' + t.name + ' and everything in it for half price?')) { this.sellTank(t); return; }
          this.refresh();
        };
      }
      for (const inp of p.querySelectorAll('[data-col]')) {
        inp.oninput = () => { t[inp.dataset.col] = inp.value; this.recolorTank(t); };
        inp.onchange = () => this.rebuildTank(t);
      }
      for (const b of p.querySelectorAll('[data-decor]')) b.onclick = () => { this.decorType = b.dataset.decor; this.refreshPanel(); };
      for (const inp of p.querySelectorAll('[data-rename]')) {
        inp.onchange = () => { const f = t.fish.find((x) => x.id === +inp.dataset.rename); if (f) f.name = inp.value.trim() || f.name; };
      }
      for (const sel of p.querySelectorAll('[data-move]')) {
        sel.onchange = () => {
          const f = t.fish.find((x) => x.id === +sel.dataset.move);
          const to = this.state.tanks.find((x) => x.id === +sel.value);
          if (f && to) this.moveFish(t, f, to);
        };
      }
      for (const b of p.querySelectorAll('[data-sell]')) {
        b.onclick = () => { const f = t.fish.find((x) => x.id === +b.dataset.sell); if (f) this.sellFish(t, f); };
      }
    },

    recolorTank(t) {
      const view = this.tankViews.get(t);
      if (!view) return;
      view.water.material.color.set(t.water);
      view.sand.material.color.set(t.sand);
    },

    openModal(html) {
      this.el.modalbox.innerHTML = '<button class="ty-btn ty-btn--small ty-modal__x">✕</button>' + html;
      this.el.modalbox.querySelector('.ty-modal__x').onclick = () => this.closeModal();
      this.el.modal.classList.add('is-visible');
      return this.el.modalbox;
    },

    closeModal() { if (this.el) this.el.modal.classList.remove('is-visible'); },

    openBuild() {
      const box = this.openModal('<h2>🏗️ Build a tank</h2><div class="ty-sizes">'
        + SIZE_ORDER.map((k) => {
          const S = SIZES[k];
          return '<button class="ty-size" data-size="' + k + '"><b>' + S.name + '</b><span>' + S.w + ' × ' + S.d + ' m · holds ' + S.cap + ' space</span>'
            + '<span>Animals up to ' + (isFinite(S.maxLen) ? S.maxLen + ' m long' : 'any size - even leviathans') + ' · ' + S.h + ' m tall</span>'
            + (S.floors ? '<span>🏢 Goes up through both floors' + ((this.state.floors || 1) < 2 ? ' - build the second floor first' : '') + '</span>' : '')
            + '<em>' + money(S.cost) + '</em></button>';
        }).join('') + '</div>');
      for (const b of box.querySelectorAll('[data-size]')) {
        b.onclick = () => {
          this.buildSize = b.dataset.size;
          this.closeModal();
          this.cam.goal = { target: new THREE.Vector3(0, this.viewFloor * ROOF_H + 1, 0), dist: 30 + this.state.cols * 6, pitch: 0.95 };
          this.toast('Place your ' + SIZES[this.buildSize].name + ' · T turn');
          this.startPlacing('build');
        };
      }
    },

    openShop(forTank) {
      const st = this.state;
      if (!st.tanks.length) { this.toast('Build a tank first - the fish need somewhere to live!'); this.openBuild(); return; }
      this.shop = { planet: 0, q: '', tank: (forTank || this.selected || st.tanks[0]).id, page: 0 };
      const box = this.openModal('<h2>🚀 NASA Deep Space Fish Delivery</h2>'
        + ''
        + '<div class="ty-shopbar"><div class="ty-tabs" id="tyTabs"></div>'
        + '<input class="ty-input" id="tyQ" placeholder="Search fish…">'
        + '<label>Deliver to <select class="ty-input" id="tyTo">' + st.tanks.map((t) => '<option value="' + t.id + '">' + esc(t.name) + ' (' + SIZES[t.size].name + ')</option>').join('') + '</select></label></div>'
        + '<div class="ty-cards" id="tyCards"></div><div class="ty-more" id="tyMore"></div>');
      box.classList.add('is-wide');
      const tabs = box.querySelector('#tyTabs');
      [{ n: 0, name: 'All planets' }].concat(PLANETS).forEach((p) => {
        const b = $('button', 'ty-chip', p.name);
        b.dataset.p = p.n;
        b.onclick = () => { this.shop.planet = p.n; this.shop.page = 0; this.renderShop(); };
        tabs.appendChild(b);
      });
      box.querySelector('#tyQ').oninput = (e) => { this.shop.q = e.target.value.toLowerCase(); this.shop.page = 0; this.renderShop(); };
      const to = box.querySelector('#tyTo');
      to.value = this.shop.tank;
      to.onchange = () => { this.shop.tank = +to.value; this.renderShop(); };
      this.renderShop();
    },

    renderShop() {
      const box = this.el.modalbox;
      const sh = this.shop;
      for (const b of box.querySelectorAll('#tyTabs .ty-chip')) b.classList.toggle('is-on', +b.dataset.p === sh.planet);
      const tank = this.state.tanks.find((t) => t.id === sh.tank);
      let list = catalogue().filter((s) => {
        if (sh.q && s.name.toLowerCase().indexOf(sh.q) < 0 && SL.tr(s.name).toLowerCase().indexOf(sh.q) < 0) return false;
        if (sh.planet && !(SL.Planet && SL.Planet.livesOn(s, sh.planet))) return false;
        return true;
      });
      list.sort((a, b) => facts(a).price - facts(b).price);
      // Every fish at once; each picture is drawn when it scrolls into view.
      const show = list;
      const cards = box.querySelector('#tyCards');
      cards.innerHTML = '';
      if (this._shopObs) this._shopObs.disconnect();
      const obs = window.IntersectionObserver ? new IntersectionObserver((entries) => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          const cv = en.target;
          obs.unobserve(cv);
          try { SL.Index.drawFish(cv.getContext('2d'), cv._species, true); } catch (e) { /* no picture */ }
        }
      }, { root: this.el.modalbox, rootMargin: '300px' }) : null;
      this._shopObs = obs;
      for (const s of show) {
        const f = facts(s);
        const fits = !tank || f.L <= this.maxLenOf(tank);
        const card = $('div', 'ty-card' + (fits ? '' : ' is-off'));
        const cv = document.createElement('canvas');
        cv.width = 240; cv.height = 144;
        card.appendChild(cv);
        cv._species = s;
        if (obs) obs.observe(cv);
        else { try { SL.Index.drawFish(cv.getContext('2d'), s, true); } catch (e) { /* no picture */ } }
        card.appendChild($('div', 'ty-card__info',
          '<b>' + esc(s.name) + '</b><span>' + f.home.name + ' · ' + (f.L < 1 ? Math.round(f.L * 100) + ' cm' : f.L.toFixed(1) + ' m')
          + (f.fierce ? ' · <i title="Gets along with other hunters. Only eats smaller fish when it is starving.">🦈 hunter</i>' : '') + '</span>'
          + '<span>' + (fits ? 'Lands in ' + f.home.trip + ' s · space ' + f.units : 'Needs a ' + SIZES[f.size].name) + '</span>'));
        const room = tank ? this.spaceLeft(tank) >= f.units : true;
        const b = $('button', 'ty-btn ty-btn--buy', money(f.price));
        b.disabled = !fits;
        if (fits && !room) { card.classList.add('is-full'); b.title = 'Tank full'; }
        b.onclick = () => {
          const n = this.state.orders.length;
          this.order(s, this.state.tanks.find((t) => t.id === sh.tank));
          this.refreshTop();
          // Say what happened right on the button.
          const ok = this.state.orders.length > n;
          const why = ok ? '' : (this.el.toasts.firstElementChild ? this.el.toasts.firstElementChild.textContent : 'Can\'t order');
          b.classList.remove('is-ok', 'is-no'); void b.offsetWidth;
          b.classList.add(ok ? 'is-ok' : 'is-no');
          b.textContent = ok ? '✓ Ordered' : '✗ ' + (/full/i.test(why) ? 'Full' : /money|need \$/i.test(why) ? 'No cash' : /NASA says no/.test(why) ? 'Not allowed' : /too big/i.test(why) ? 'Too big' : 'No');
          b.title = why;
          clearTimeout(b._t);
          b._t = setTimeout(() => { b.textContent = money(f.price); b.classList.remove('is-ok', 'is-no'); }, 1400);
          // The tank may be full now: grey out what no longer fits.
          const tk = this.state.tanks.find((t) => t.id === sh.tank);
          if (ok && tk) {
            const left = this.spaceLeft(tk);
            for (const c of cards.children) { const cs = c._species; if (cs) c.classList.toggle('is-full', facts(cs).L <= this.maxLenOf(tk) && left < facts(cs).units); }
          }
        };
        card._species = s;
        card.appendChild(b);
        cards.appendChild(card);
      }
      const more = box.querySelector('#tyMore');
      more.textContent = list.length ? list.length + ' animals' : 'No fish found.';
    },

    openFood() {
      const packs = [[20, 30], [60, 80], [200, 240], [1000, 1000]];
      const box = this.openModal('<h2>🍤 Order fish food</h2><p class="ty-sub">1 portion per fish per meal. You have <b>'
        + this.state.food + '</b> portions. NASA flies it in from Earth in 6 seconds.</p><div class="ty-sizes">'
        + packs.map((p) => '<button class="ty-size" data-n="' + p[0] + '"><b>' + p[0] + ' portions</b><span>' + (p[0] >= 200 ? 'Bulk - cheaper per portion' : 'A small tub') + '</span><em>' + money(p[1]) + '</em></button>').join('')
        + '</div>');
      for (const b of box.querySelectorAll('[data-n]')) {
        b.onclick = () => {
          const p = packs.find((x) => x[0] === +b.dataset.n);
          if (!this.spend(p[1])) return;
          this.state.orders.push({ food: p[0], eta: 6, from: 'Earth' });
          this.toast('NASA: ' + p[0] + ' portions of fish food on the way.');
          this.closeModal();
          this.refresh();
        };
      }
    },

    openExpand() {
      const st = this.state;
      const cost = this.expandCost();
      const box = this.openModal('<h2>📐 Expand</h2><p class="ty-sub">Your hall is ' + Math.round(this.halfSize().x * 2) + ' × ' + Math.round(this.halfSize().z * 2) + ' m' + ((st.floors || 1) > 1 ? ', on two floors' : '') + '. Buy land to make it wider or deeper, or build a second floor on top.</p>'
        + '<div class="ty-buttons">'
        + (st.cols < (st.noLimit ? BIG_COLS : MAX_COLS) ? '<button class="ty-btn" data-x="col">↔ Make it wider - ' + money(cost) + '</button>' : '<span class="ty-sub">The hall is as wide as it gets.</span>')
        + (st.rows < (st.noLimit ? BIG_ROWS : MAX_ROWS) ? '<button class="ty-btn" data-x="row">↕ Make it deeper - ' + money(cost) + '</button>' : '<span class="ty-sub">The hall is as deep as it gets.</span>')
        + ((st.floors || 1) < 2 ? '<button class="ty-btn" data-floor="1">🏢 Build a second floor - $25,000</button>' : '<span class="ty-sub">✅ Two floors</span>')
        + '</div><h3>Buildings for the grounds</h3><div class="ty-sizes">'
        + EXTRAS.map((x) => '<button class="ty-size" data-extra="' + x.id + '"' + (this.has(x.id) ? ' disabled' : '') + '><b>' + x.name + '</b><span>' + x.blurb + '</span><em>' + (this.has(x.id) ? '✅ Built' : money(x.cost)) + '</em></button>').join('')
        + '</div>');
      for (const b of box.querySelectorAll('[data-x]')) b.onclick = () => { this.expand(b.dataset.x); this.openExpand(); };
      for (const b of box.querySelectorAll('[data-floor]')) b.onclick = () => { this.buyFloor(); this.openExpand(); };
      for (const b of box.querySelectorAll('[data-extra]')) b.onclick = () => { this.buyExtra(b.dataset.extra); this.openExpand(); };
    },

    openCustomize() {
      const st = this.state;
      const box = this.openModal('<h2>🎨 Customize everything</h2>'
        + '<div class="ty-form">'
        + '<label>Aquarium name<input class="ty-input" id="tyCName" maxlength="22" value="' + esc(st.name) + '"></label>'
        + '<label>Ticket price <b id="tyTicketV">' + money(st.ticket) + '</b><input type="range" id="tyTicket" min="0" max="120" value="' + st.ticket + '"></label>'
        + ''
        + '<label>Walls<input type="color" data-c="wall" value="' + st.colors.wall + '"></label>'
        + '<label>Floor<input type="color" data-c="floor" value="' + st.colors.floor + '"></label>'
        + '<label>Lamps<input type="color" data-c="lamp" value="' + st.colors.lamp + '"></label>'
        + '<label>Sky<input type="color" data-c="sky" value="' + st.colors.sky + '"></label>'
        + '<label>Roof<input type="color" data-c="roof" value="' + st.colors.roof + '"></label>'
        + '<label class="ty-check"><input type="checkbox" id="tyInf"' + (st.infinite ? ' checked' : '') + '> Sandbox: unlimited money and food</label>'
        + '<label class="ty-check"><input type="checkbox" id="tyNoLim"' + (st.noLimit ? ' checked' : '') + '> No limits: tanks never fill and grow to fit, fish stay full size, huge hall, fish arrive at once</label>'
        + '<label>Every tank at once<span class="ty-buttons"><button class="ty-btn" data-all="feed">Feed all</button><button class="ty-btn" data-all="clean">Clean all</button></span></label>'
        + '</div>');
      box.querySelector('.ty-form').prepend(SL.Lang.buttons());
      SL.Lang.mark();
      box.querySelector('#tyCName').onchange = (e) => { st.name = e.target.value.trim() || st.name; this.rebuildHall(); this.refreshTop(); };
      const tk = box.querySelector('#tyTicket');
      tk.oninput = () => { st.ticket = +tk.value; box.querySelector('#tyTicketV').textContent = money(st.ticket); };
      for (const inp of box.querySelectorAll('[data-c]')) {
        inp.onchange = () => { st.colors[inp.dataset.c] = inp.value; this.rebuildHall(); };
      }
      box.querySelector('#tyInf').onchange = (e) => { st.infinite = e.target.checked; this.refreshTop(); };
      box.querySelector('#tyNoLim').onchange = (e) => {
        st.noLimit = e.target.checked;
        if (st.noLimit) { st.infinite = true; this._growDue = true; }
        this.openCustomize();
        this.refresh();
      };
      for (const b of box.querySelectorAll('[data-all]')) {
        b.onclick = () => { for (const t of st.tanks) (b.dataset.all === 'feed' ? this.feed(t) : this.clean(t)); this.refresh(); };
      }
    },

    openStats() {
      const st = this.state;
      const ap = this.appeal();
      const rows = [
        ['Visitors ever', st.stats.visitors.toLocaleString('en-US')],
        ['Ticket money ever', money(st.stats.earned)],
        ['Tanks', st.tanks.length],
        ['Floors', st.floors || 1],
        ['Animals', ap.fish],
        ['Different species', ap.species],
        ['Happy fish', Math.round(ap.happy * 100) + '%'],
        ['Clean water', Math.round(ap.clean * 100) + '%'],
        ['Rating', ap.rating.toFixed(1) + ' / 5'],
        ['Best rating', st.stats.bestRating.toFixed(1) + ' / 5'],
        ['Fair ticket price right now', money(4 + ap.appeal / 25)],
        ['Visitors pay (fed & clean fish)', Math.round(this.care().pay * 100) + '%']
      ];
      this.openModal('<h2>📊 ' + esc(st.name) + '</h2><table class="ty-table">' + rows.map((r) => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>').join('') + '</table>'
        + '');
    }
  };

  // Shared with tycoon-fun.js (walking about, cheers and levels).
  Tycoon._lib = { personMesh, animatePerson, SIZES, ROOF_H, PLINTH, facts, money, materials, PLANETS, DAY, catalogue };
  SL.Tycoon = Tycoon;
})(window.SL);
