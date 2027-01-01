/**
 * Sunken treasure chests.
 *
 * Sixteen old chests lie on the floor of every sea, half buried, with a
 * gem on the lid that glows so they can be spotted in the murk. Swim up and
 * press E: the lid swings open and you get a handful of whatever the chest
 * held - titanium, quartz, gold, and now and then a diamond. An opened chest
 * stays open, and the world remembers it.
 *
 * Placed from the world seed alone, with its own hash, so adding them does
 * not move one fish or one plant of the world around them.
 */
(function (SL) {
  'use strict';

  const COUNT = 16;
  const RANGE = 3.2;
  const SALT = 91733;

  let geo = null;

  function buildGeometry() {
    const wood = new THREE.Color(0.40, 0.24, 0.12), band = new THREE.Color(0.55, 0.50, 0.36);
    const dark = new THREE.Color(0.18, 0.10, 0.05);
    const base = new SL.MeshData();
    SL.Geo.box(base, 0, 0.3, 0, 0.55, 0.3, 0.36, wood);
    for (const x of [-0.4, 0, 0.4]) SL.Geo.box(base, x, 0.3, 0, 0.04, 0.31, 0.37, band);
    SL.Geo.box(base, 0, 0.56, 0, 0.5, 0.03, 0.31, dark);
    // The hoard inside: a heap of gold and a few gems, seen once the lid opens.
    const gold = new THREE.Color(1.0, 0.80, 0.20);
    for (let i = 0; i < 14; i++) {
      const x = (SL.hash(i, 1, 7) - 0.5) * 0.8, z = (SL.hash(i, 2, 7) - 0.5) * 0.45;
      SL.Geo.sphere(base, x, 0.58 + SL.hash(i, 3, 7) * 0.08, z, 0.07, 5, gold);
    }
    SL.Geo.sphere(base, -0.2, 0.66, 0.05, 0.06, 5, new THREE.Color(0.2, 0.5, 1.0));
    SL.Geo.sphere(base, 0.25, 0.65, -0.08, 0.06, 5, new THREE.Color(0.9, 0.1, 0.3));
    base.computeNormals();

    // The lid: a half barrel, hinged along its back edge (the origin).
    const lid = new SL.MeshData();
    const segs = 8;
    for (let k = 0; k < segs; k++) {
      const a0 = (k / segs) * Math.PI, a1 = ((k + 1) / segs) * Math.PI;
      const p = (a, x) => new THREE.Vector3(x, Math.sin(a) * 0.36, 0.36 - Math.cos(a) * 0.36);
      SL.Geo.quadPoly(lid, p(a0, -0.55), p(a0, 0.55), p(a1, 0.55), p(a1, -0.55), wood, true);
    }
    for (const sx of [-0.55, 0.55]) {
      for (let k = 0; k < segs; k++) {
        const a0 = (k / segs) * Math.PI, a1 = ((k + 1) / segs) * Math.PI;
        SL.Geo.fin(lid, new THREE.Vector3(sx, 0, 0.36), new THREE.Vector3(sx, Math.sin(a0) * 0.36, 0.36 - Math.cos(a0) * 0.36),
          new THREE.Vector3(sx, Math.sin(a1) * 0.36, 0.36 - Math.cos(a1) * 0.36), dark);
        SL.Geo.fin(lid, new THREE.Vector3(sx, 0, 0.36), new THREE.Vector3(sx, Math.sin(a1) * 0.36, 0.36 - Math.cos(a1) * 0.36),
          new THREE.Vector3(sx, Math.sin(a0) * 0.36, 0.36 - Math.cos(a0) * 0.36), dark);
      }
    }
    for (const x of [-0.4, 0, 0.4]) {
      for (let k = 0; k < segs; k++) {
        const a = ((k + 0.5) / segs) * Math.PI;
        SL.Geo.box(lid, x, Math.sin(a) * 0.37, 0.36 - Math.cos(a) * 0.37, 0.04, 0.03, 0.05, band);
      }
    }
    SL.Geo.box(lid, 0, 0.18, 0.74, 0.08, 0.08, 0.02, band);
    lid.computeNormals();

    const gem = new SL.MeshData();
    SL.Geo.sphere(gem, 0, 0.38, 0.36, 0.09, 6, new THREE.Color(0.3, 1.0, 0.8));
    return { base: base.toGeometry(), lid: lid.toGeometry(), gem: gem.toGeometry() };
  }

  const Treasure = {
    chests: [],

    /** Lays this world's chests on the floor. */
    build(game) {
      this.chests = [];
      if (!geo) geo = buildGeometry();
      const world = game.world || {};
      const opened = world.chests || [];
      const seed = game.seed | 0;
      let placed = 0;
      for (let i = 0; i < 600 && placed < COUNT; i++) {
        const a = SL.hash(i, 1, seed + SALT) * Math.PI * 2;
        const r = 40 + Math.sqrt(SL.hash(i, 2, seed + SALT)) * SL.WORLD_RADIUS * 0.6;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        const y = SL.Biomes.floorHeightAt(x, z);
        if (!(y < SL.WATER_LEVEL - 4)) continue;
        if (SL.Wreck && SL.Wreck.covers && SL.Wreck.covers(x, z, 2)) continue;
        if (SL.Hollows && SL.Hollows.covers && SL.Hollows.covers(x, z, 2)) continue;
        if (SL.LobsterCave && SL.LobsterCave.covers && SL.LobsterCave.covers(x, z, 2)) continue;

        const id = placed;
        const group = new THREE.Group();
        group.position.set(x, y - 0.12, z);
        group.rotation.set((SL.hash(i, 3, seed) - 0.5) * 0.25, SL.hash(i, 4, seed) * Math.PI * 2, (SL.hash(i, 5, seed) - 0.5) * 0.25);
        const base = new THREE.Mesh(geo.base, game.materials.surface);
        const hinge = new THREE.Group();
        hinge.position.set(0, 0.6, -0.36);
        const lid = new THREE.Mesh(geo.lid, game.materials.surface);
        hinge.add(lid);
        const gem = new THREE.Mesh(geo.gem, game.materials.glow);
        lid.add(gem);
        group.add(base, hinge);
        game.addToWorld(group);

        const chest = { id, group, hinge, gem, position: group.position, open: opened.indexOf(id) >= 0, seed: seed + i * 13 };
        if (chest.open) { hinge.rotation.x = -1.9; gem.visible = false; }
        this.chests.push(chest);
        placed++;
      }
    },

    nearest(player) {
      let best = null, bestD = RANGE;
      for (const c of this.chests) {
        if (c.open) continue;
        const d = c.position.distanceTo(player.position);
        if (d < bestD) { bestD = d; best = c; }
      }
      return best;
    },

    prompt(player) {
      if (player.dead) return null;
      return this.nearest(player) ? '[E] open the sunken treasure chest' : null;
    },

    interact(player) {
      if (player.dead) return false;
      const c = this.nearest(player);
      if (!c) return false;
      c.open = true;
      c.opening = 0;
      c.gem.visible = false;
      const game = player.game;
      if (game.world) {
        game.world.chests = game.world.chests || [];
        if (game.world.chests.indexOf(c.id) < 0) game.world.chests.push(c.id);
      }

      const h = (k) => SL.hash(c.seed, k, 4441);
      const loot = { titanium: 3 + Math.floor(h(1) * 4), quartz: 1 + Math.floor(h(2) * 3) };
      if (h(3) < 0.55) loot.gold = 1 + Math.floor(h(4) * 2);
      if (h(5) < 0.18) loot.diamond = 1;
      const words = [];
      for (const k of Object.keys(loot)) {
        SL.Crafting.add(k, loot[k]);
        words.push('+' + loot[k] + ' ' + k);
      }
      if (game.hud.refreshFabricator) game.hud.refreshFabricator();
      game.audio.pickUp();
      const left = this.chests.filter((x) => !x.open).length;
      game.hud.toast('Treasure! ' + words.join(', ') + '  -  ' + (left ? left + ' chests left in this sea' : 'every chest in this sea found!'));
      return true;
    },

    /** Swings opening lids and makes the closed ones' gems pulse. */
    update(game, dt) {
      const t = game.time || 0;
      for (const c of this.chests) {
        if (c.opening !== undefined) {
          c.opening = Math.min(1, c.opening + dt * 1.6);
          c.hinge.rotation.x = -1.9 * (1 - Math.pow(1 - c.opening, 3));
          if (c.opening >= 1) c.opening = undefined;
        } else if (!c.open) {
          c.gem.scale.setScalar(1 + Math.sin(t * 3 + c.id) * 0.2);
        }
      }
    }
  };

  SL.Treasure = Treasure;
})(window.SL);
