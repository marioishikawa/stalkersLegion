/**
 * Builds and runs the ocean: terrain, water surface, lighting, and every plant,
 * scrap pile and creature in it. Also drives the ambience - fog colour and
 * density track whichever biome the player is swimming through.
 */
(function (SL) {
  'use strict';

  const { MeshData } = SL;

  const CELLS = 32;

  /** Emits one square tile of sea floor, sampled from the height field. */
  // The two terrain grids, shared by the builder and by SL.Terrain below so
  // that what you collide with is laid out exactly like what you can see.
  const FINE_CELL = 2.2;
  const COARSE_CELL = FINE_CELL * 3;  // 6.6 m, so the grids line up
  const FINE_TILE_COUNT = 12;         // 12 x 12 x 32 x 2.2 m = 845 m across
  const COARSE_TILE_COUNT = 22;       // 22 x 22 x 32 x 6.6 m = 4,646 m across
  const FINE_HALF = CELLS * FINE_CELL * FINE_TILE_COUNT * 0.5;
  const COARSE_HALF = CELLS * COARSE_CELL * COARSE_TILE_COUNT * 0.5;

  /**
   * The sea floor as it is drawn, rather than as it is defined.
   *
   * `floorHeightAt` is a smooth function; the floor on screen is that function
   * sampled every 2.2 m near home and every 6.6 m beyond, joined with flat
   * triangles. Between the samples the two disagree - by centimetres on the
   * shelf, by metres on a chimney or a seamount wall out on the coarse grid -
   * and the diver used to be kept out of the function, not the triangles.
   * Wherever the drawn floor bulged above the function, you swam into it and
   * saw the world from underneath.
   *
   * So the diver collides with this instead: the same vertices, the same
   * diagonal the mesh is cut along (`MeshData.quad` splits each cell from its
   * low corner to its high corner), and so exactly the surface you can see.
   */
  SL.Terrain = {
    surfaceAt(x, z) {
      const fine = Math.abs(x) < FINE_HALF && Math.abs(z) < FINE_HALF;
      const cell = fine ? FINE_CELL : COARSE_CELL;
      const origin = fine ? -FINE_HALF : -COARSE_HALF;

      const gx = (x - origin) / cell;
      const gz = (z - origin) / cell;
      const i = Math.floor(gx);
      const j = Math.floor(gz);
      const fx = gx - i;
      const fz = gz - j;

      const x0 = origin + i * cell, x1 = x0 + cell;
      const z0 = origin + j * cell, z1 = z0 + cell;
      const h = SL.Biomes.floorHeightAt;

      const h00 = h(x0, z0);
      const h11 = h(x1, z1);
      if (fz >= fx) {
        const h01 = h(x0, z1);
        return h00 + fz * (h01 - h00) + fx * (h11 - h01);
      }
      const h10 = h(x1, z0);
      return h00 + fx * (h10 - h00) + fz * (h11 - h10);
    }
  };

  function buildTile(game, originX, originZ, cellSize) {
    const mesh = new MeshData();
    const verts = CELLS + 1;

    for (let z = 0; z < verts; z++) {
      for (let x = 0; x < verts; x++) {
        // Vertices are in world space, so neighbouring tiles of the same
        // resolution share exact edge heights and the floor has no seams.
        const wx = originX + x * cellSize;
        const wz = originZ + z * cellSize;
        const color = SL.Biomes.floorColorAt(wx, wz);
        mesh.vertex(wx, SL.Biomes.floorHeightAt(wx, wz), wz, 0, 1, 0, color);
      }
    }

    for (let z = 0; z < CELLS; z++) {
      for (let x = 0; x < CELLS; x++) {
        const a = z * verts + x;
        mesh.quad(a, a + verts, a + verts + 1, a + 1);
      }
    }

    mesh.computeNormals();
    game.addToWorld(new THREE.Mesh(mesh.toGeometry(), game.materials.surface));
  }

  /**
   * The sea floor, in two resolutions.
   *
   * A single grid fine enough for the shelf, stretched over a 1,690 m map,
   * is 630,000 vertices and takes long enough to build that the dive stalls on
   * it. So the floor is a fine inner grid over the water you actually swim in
   * and a coarse outer ring over the abyss you cross, which costs a third of
   * that for the same extent.
   *
   * The coarse cells are exactly three fine cells wide and the ring starts on
   * a fine tile boundary, so the two grids share vertices along the seam rather
   * than tearing. What is left is T-junctions - two fine vertices between every
   * pair of coarse ones - which are sub-metre and 420 m out in water whose fog
   * hides anything past fifty.
   */
  function buildTerrain(game) {
    const FINE = FINE_CELL;
    const COARSE = COARSE_CELL;
    const FINE_TILES = FINE_TILE_COUNT;
    const COARSE_TILES = COARSE_TILE_COUNT;

    const fineTile = CELLS * FINE;
    const fineHalf = fineTile * FINE_TILES * 0.5;

    const coarseTile = CELLS * COARSE;
    const coarseHalf = coarseTile * COARSE_TILES * 0.5;

    // The coarse ring first, with the middle left out - the fine grid covers
    // exactly the central four-by-four block of it.
    for (let ty = 0; ty < COARSE_TILES; ty++) {
      for (let tx = 0; tx < COARSE_TILES; tx++) {
        const originX = -coarseHalf + tx * coarseTile;
        const originZ = -coarseHalf + ty * coarseTile;

        const inside = originX >= -fineHalf && originX + coarseTile <= fineHalf
          && originZ >= -fineHalf && originZ + coarseTile <= fineHalf;
        if (inside) continue;

        // The grid is square and the world is round. A tile whose nearest
        // corner is well past the edge can never be seen - you are held 8 m
        // inside the edge, and the fog closes in long before the next tile
        // out - so it is not built. On a 22-tile ring that is the four
        // corners' worth of tiles, and most of what growing the map would
        // otherwise have added to the time it takes to dive.
        const nearX = Math.max(originX, Math.min(0, originX + coarseTile));
        const nearZ = Math.max(originZ, Math.min(0, originZ + coarseTile));
        if (Math.hypot(nearX, nearZ) > SL.WORLD_RADIUS + 160) continue;

        buildTile(game, originX, originZ, COARSE);
      }
    }

    for (let ty = 0; ty < FINE_TILES; ty++) {
      for (let tx = 0; tx < FINE_TILES; tx++) {
        buildTile(game, -fineHalf + tx * fineTile, -fineHalf + ty * fineTile, FINE);
      }
    }
  }

  /**
   * The sea surface: a live patch of water that follows the diver.
   *
   * It used to be one enormous static sheet, which is all you need when the
   * only place you ever see it from is underneath. Now that you can put your
   * head out it has to read as water from above too, so it is a finer grid
   * covering rather less than the camera can see, recentred on the diver every
   * frame and displaced by a couple of crossing swells. The fog hides the far
   * edge long before the grid runs out.
   */
  const WATER_CELLS = 64;
  const WATER_EXTENT = 340;          // metres from the diver to the grid edge

  function buildWaterSurface(game) {
    const step = (WATER_EXTENT * 2) / WATER_CELLS;
    const mesh = new MeshData();
    const verts = WATER_CELLS + 1;
    const color = new THREE.Color(0.05, 0.24, 0.32);

    for (let z = 0; z < verts; z++) {
      for (let x = 0; x < verts; x++) {
        mesh.vertex(-WATER_EXTENT + x * step, SL.WATER_LEVEL, -WATER_EXTENT + z * step,
          0, 1, 0, color);
      }
    }

    for (let z = 0; z < WATER_CELLS; z++) {
      for (let x = 0; x < WATER_CELLS; x++) {
        const a = z * verts + x;
        mesh.quad(a, a + verts, a + verts + 1, a + 1);
      }
    }

    mesh.computeNormals();

    const surface = new THREE.Mesh(mesh.toGeometry(), game.materials.water);
    // It moves with the diver, so it must never be frustum-culled on the
    // strength of where it was built.
    surface.frustumCulled = false;
    game.addToWorld(surface);

    game.water = { mesh: surface, step, verts, centre: new THREE.Vector3(1e9, 0, 1e9) };
  }

  /**
   * Swell, and the patch keeping up with the diver.
   *
   * Recentring is snapped to whole cells, because sliding the grid continuously
   * under a wave function makes the whole sea crawl sideways; snapped, the
   * waves stay put in the world and only the patch moves.
   */
  function updateWater(game, dt) {
    const water = game.water;
    if (!water) return;

    const p = game.player.position;
    const cx = Math.round(p.x / water.step) * water.step;
    const cz = Math.round(p.z / water.step) * water.step;

    const geometry = water.mesh.geometry;
    const pos = geometry.attributes.position;
    const colours = geometry.attributes.color;
    const t = game.time;

    water.mesh.position.set(cx, 0, cz);
    water.centre.set(cx, 0, cz);

    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + cx;
      const wz = pos.getZ(i) + cz;

      // Two crossing swells and a small chop, which is enough to read as a
      // moving sea without anything as expensive as a real wave solver.
      const h =
        Math.sin(wx * 0.045 + t * 0.9) * 0.34 +
        Math.sin(wz * 0.031 - t * 0.7) * 0.28 +
        Math.sin((wx + wz) * 0.12 + t * 1.8) * 0.09;

      pos.setY(i, SL.WATER_LEVEL + h);

      // Crests catch the light, troughs go darker - the thing that actually
      // makes a flat-shaded sheet look wet.
      // Floored well above black: at eye level you are looking across wave
      // faces rather than down at them, and a dark trough colour turns the
      // whole horizon into a bar of soot.
      const lift = SL.clamp(0.5 + h * 0.9, 0, 1.4);
      colours.setXYZ(i, 0.09 + lift * 0.10, 0.30 + lift * 0.17, 0.38 + lift * 0.21);
    }

    pos.needsUpdate = true;
    colours.needsUpdate = true;
    geometry.computeVertexNormals();
  }

  /**
   * The sky, for the first time - there was never anywhere to see it from.
   *
   * An inverted sphere carried on the camera, vertex-shaded from a pale horizon
   * to a deeper zenith, with fog off so it does not get eaten by the haze it is
   * supposed to be behind. Hidden underwater, where the murk is the ceiling.
   */
  function buildSky(game) {
    const mesh = new MeshData();
    const radius = 360;
    const rings = 10;
    const segments = 20;

    const horizon = new THREE.Color(0.62, 0.76, 0.84);
    const zenith = new THREE.Color(0.16, 0.38, 0.62);
    const colour = new THREE.Color();

    for (let ring = 0; ring <= rings; ring++) {
      // Only the upper half is ever looked at; below the horizon is sea.
      const phi = (ring / rings) * Math.PI * 0.6;
      const y = Math.cos(phi), r = Math.sin(phi);

      for (let seg = 0; seg <= segments; seg++) {
        const theta = (seg / segments) * Math.PI * 2;
        // The dome reaches below the horizon, where y goes negative - and a
        // negative base under a fractional power is NaN, which the renderer
        // draws as black. That is what put a black band across the waterline
        // the moment the diver could see the sky at all. Below the horizon the
        // sky simply stays horizon-coloured, which is the air fog's colour too,
        // so the seam disappears into the haze.
        colour.copy(horizon).lerp(zenith, Math.pow(Math.max(y, 0), 0.65));
        mesh.vertex(Math.cos(theta) * r * radius, y * radius * 0.55 - 6,
          Math.sin(theta) * r * radius, 0, -1, 0, colour);
      }
    }

    const stride = segments + 1;
    for (let ring = 0; ring < rings; ring++) {
      for (let seg = 0; seg < segments; seg++) {
        const a = ring * stride + seg;
        mesh.quad(a, a + 1, a + stride + 1, a + stride);
      }
    }

    const sky = new THREE.Mesh(mesh.toGeometry(), game.materials.sky);
    sky.frustumCulled = false;
    sky.renderOrder = -1;
    game.camera.add(sky);
    game.sky = sky;
  }

  function buildLighting(game) {
    // Sunlight filtering down from above. Kept low deliberately: vertex colours
    // are already near full brightness, so anything above ~1.0 total blows the
    // sea floor out to white.
    const sun = new THREE.DirectionalLight(0xfff3d8, 0.62);
    sun.position.set(40, 80, 20);
    game.addToWorld(sun);

    // Sky above, dark water below - the classic underwater ambient split.
    // The three intensities deliberately total ~1.0 so vertex colours render at
    // roughly the value they were authored at.
    game.addToWorld(new THREE.HemisphereLight(0x9fd8e8, 0x081412, 0.28));
    game.addToWorld(new THREE.AmbientLight(0x1b3038, 0.12));
  }

  /**
   * Roughly how tall each kind of scenery grows at scale 1, in metres.
   *
   * Seamount tops come within a couple of metres of the surface and the shelf
   * is shallow, so a full-height kelp stalk or coral fan planted there would
   * stand up out of the sea. Every instance is scaled down to the headroom it
   * actually has, and skipped when there is not enough to look right.
   */
  const FLORA_HEIGHT = {
    kelp: 10.2, seagrass: 2.0, coralFan: 1.0, coralTube: 2.7, brainCoral: 0.55, staghorn: 0.8,
    boulder: 4.4, glowPod: 3.2, crystal: 1.8,
    tableCoral: 1.3, anemone: 0.7, barrelSponge: 1.6, seaWhip: 2.4, giantClam: 0.5, rockPillar: 7.2,
    rockArch: 4.6, pebbles: 0.2, tubeWorms: 2.0, urchins: 0.5, anchor: 1.2
  };

  /** Keeps the tallest point of anything planted this far under the surface. */
  const SURFACE_CLEARANCE = 0.8;

  function scatterFlora(game) {
    let total = 0;
    // Kept so the small stuff can be left undrawn once it is deep in the fog.
    game.floraPatches = [];

    // The rocks are about to be baked into merged patches, after which nobody
    // can tell where any single one of them is. Recorded here first, so fish
    // have something to not swim into.
    if (SL.Solids) SL.Solids.reset();
    if (SL.LobsterCave) SL.LobsterCave.addSolids();
    if (SL.Hollows) SL.Hollows.addSolids();

    for (const biome of SL.Biomes.list) {
      const patches = Math.round((biome.floraDensity || 0) * 34 * areaFactorOf(biome));
      for (let p = 0; p < patches; p++) {
        const center = SL.Biomes.randomPointIn(biome);
        if (!center) continue;

        const instances = [];
        const count = SL.randInt(8, 20);
        for (let i = 0; i < count; i++) {
          // Seeded throughout, so the same world regrows the same forest.
          const angle = SL.random() * Math.PI * 2;
          const dist = Math.sqrt(SL.random()) * 7;
          const x = center.x + Math.cos(angle) * dist;
          const z = center.z + Math.sin(angle) * dist;

          const type = SL.pick(biome.flora);
          const floorY = SL.Biomes.floorHeightAt(x, z);

          // Nothing is allowed to break the surface.
          const headroom = (SL.WATER_LEVEL - SURFACE_CLEARANCE) - floorY;
          const scale = Math.min(SL.randRange(0.7, 1.4), headroom / FLORA_HEIGHT[type]);
          if (scale < 0.25) continue;

          const seed = (SL.random() * 1e9) | 0;
          // Drawn in the same order as before, so the world is unchanged.
          const yaw = SL.random() * Math.PI * 2;

          // Nothing grows through the wreck. Skipped after every draw this
          // plant would have made, so the rest of the garden is unchanged.
          if (SL.Wreck && SL.Wreck.covers(x, z, 0.6)) continue;
          if (SL.LobsterCave && SL.LobsterCave.covers(x, z, 1.2)) continue;
          if (SL.Hollows && SL.Hollows.covers(x, z, 1.5)) continue;

          // A phone grows a thinner garden. Anything you could bump into stays,
          // or there would be walls nobody can see.
          const thin = SL.Phone && SL.Phone.on && !/^(coral|rock|boulder)/.test(type) && (seed % 100) >= SL.Phone.plants * 100;
          if (!thin) instances.push({
            type,
            // Patch-local, with each plant's foot on the sea floor.
            x: x - center.x,
            y: floorY,
            z: z - center.z,
            yaw,
            scale,
            seed
          });

          // Coral is solid to the diver, column by column - each tube of a
          // cluster is its own post, so you can rest on the short ones and
          // bump the tall ones. Fish still thread through it: a fish nosing
          // between coral heads is what a reef looks like.
          if (SL.coralColumns && SL.Solids && (type === 'coralTube' || type === 'coralFan')) {
            const cos = Math.cos(yaw), sin = Math.sin(yaw);
            for (const column of SL.coralColumns(type, seed, scale)) {
              // The patch turns each plant about +Y by its yaw.
              SL.Solids.addColumn(
                x + column.x * cos + column.z * sin,
                z - column.x * sin + column.z * cos,
                column.r, floorY - 0.3, floorY + column.h);
            }
          }

          // Pillars are a post; an arch is two legs and a roof you can swim under.
          if (type === 'rockPillar' && SL.Solids && SL.pillarSize) {
            const ps = SL.pillarSize(seed, scale);
            SL.Solids.addColumn(x, z, ps.r * 0.9, floorY - 0.3, floorY + ps.h);
          }
          if (type === 'rockArch' && SL.Solids && SL.archSize) {
            const as = SL.archSize(seed, scale);
            const cos = Math.cos(yaw), sin = Math.sin(yaw);
            for (const sx of [-1, 1]) {
              const lx = sx * as.span * 0.45;
              SL.Solids.addColumn(x + lx * cos, z - lx * sin, as.r * 1.1, floorY - 0.3, floorY + as.span * 0.45);
            }
          }

          // Only the rocks are solid. Kelp and grass are meant to be swum
          // through, and a fish threading a sea fan is what a reef looks like.
          if (type === 'boulder' && SL.Solids && SL.boulderRadius) {
            const r = SL.boulderRadius(seed, scale);
            // The builder lifts a boulder by a third of its radius so it sits
            // on the floor rather than in it; the sphere has to match.
            SL.Solids.add(x, floorY + r * 0.35, z, r);
          }
        }

        const patch = SL.buildFloraPatch(instances, game.materials);
        patch.position.set(center.x, 0, center.z);
        patch.userData.flora = true;
        // Plants never move: worked out once, not every frame.
        patch.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; });
        game.addToWorld(patch);
        game.floraPatches.push(patch);
        total += instances.length;
      }
    }

    return total;
  }

  /** Cuttable crystal clusters - the quartz source. */
  function scatterCrystals(game) {
    for (const biome of SL.Biomes.list) {
      const nodes = Math.round((biome.crystalDensity || 0) * 22 * areaFactorOf(biome));
      for (let i = 0; i < nodes; i++) {
        const point = SL.Biomes.randomPointIn(biome);
        if (!point) continue;

        const floorY = SL.Biomes.floorHeightAt(point.x, point.z);
        if ((SL.WATER_LEVEL - SURFACE_CLEARANCE) - floorY < 2.6) continue;

        game.crystals.push(new SL.Crystal(game, point.x, point.z, (SL.random() * 1e9) | 0));
      }
    }
  }

  function scatterScrap(game) {
    for (const biome of SL.Biomes.list) {
      const count = Math.round((biome.scrapDensity || 0) * 14 * areaFactorOf(biome));
      for (let i = 0; i < count; i++) {
        const point = SL.Biomes.randomPointIn(biome);
        if (!point) continue;
        game.scrap.push(new SL.Scrap(game, point.x, point.z, (SL.random() * 1e9) | 0));
      }
    }
  }

  /**
   * Scales every school count at once. Each fish is two draw calls, so this is
   * the dial to turn if the frame rate suffers on a weaker machine.
   *
   * This is a density, not a headcount: the number of schools it produces is
   * multiplied by how much sea floor a biome covers. Widening the map to 800 m
   * across therefore multiplied the area without touching this, and left the
   * ocean feeling empty - roughly seven fish inside the fifty-five metres you
   * can actually see. Tripled, that is around twenty, which is the density the
   * smaller map used to have.
   *
   * The cost of raising it is bounded: everything past CULL_DISTANCE is neither
   * drawn nor stepped at full rate, so what this really sets is how many fish
   * are near you, not how many exist.
   */
  // The sea had grown to over thirty thousand fish as species were added, and
  // most of the frame went on them. Fewer, evenly across every species.
  const POPULATION = 0.8;

  /**
   * The sea floor a biome covers, in square metres.
   *
   * This is deliberately absolute rather than a share of the map. It used to be
   * a share, and that is why the ocean emptied out every single time the world
   * got wider: a biome holding the same fraction of a map with four times the
   * area got the same number of schools spread over four times the water. Now
   * a biome that covers twice the ground gets twice the fish, and widening the
   * map adds ocean without thinning it.
   */
  function areaOf(biome) {
    return SL.Biomes.areaShareOf(biome) * Math.PI * SL.WORLD_RADIUS * SL.WORLD_RADIUS;
  }

  /**
   * Square metres of sea floor per unit of population. Derived from the map
   * this was last tuned by eye on - a 400 m radius, where a biome holding a
   * ninth of the floor felt right at a factor of 1 - so the numbers authored
   * per species still mean what they meant.
   */
  const AREA_PER_UNIT = Math.PI * 400 * 400 / 9;

  /**
   * The ceiling stops the one enormous biome eating the whole frame budget;
   * the floor keeps a small biome from being empty. Some biomes are meant to
   * be thick with fish regardless of size, and say so.
   */
  function areaFactorOf(biome) {
    const factor = areaOf(biome) / AREA_PER_UNIT;

    // The ceiling scales with the map, because it is a share guard rather than
    // a headcount: it exists so one enormous biome cannot eat the whole frame
    // budget. Left fixed, it started biting on the big biomes the moment the
    // world grew - the abyssal plain and the boulder slope both pinned at the
    // cap, covering twice the ground with the same number of fish, which is
    // the share-versus-absolute thinning all over again by another route.
    //
    // Pinned to the map as it was at 1,880 m, though. The ring the map grew
    // into is nearly all abyssal plain, and the plain is exactly the biome
    // this ceiling holds: scaled to 2,300 m it let the plain take five
    // thousand more fish and a third more of every frame, in water that is
    // meant to feel like crossing nothing. Held here, the plain keeps the
    // same animals over more ground, and every biome under the ceiling -
    // which is every other biome - is untouched by it.
    const ceiling = 14 * Math.pow(1880 / 1200, 2);

    return SL.clamp(factor * (biome.populationBoost || 1), 0.5, ceiling);
  }

  /**
   * The two leviathans are placed at the features that exist for them - the
   * king in his basin, the whale over its open ground - rather than scattered
   * anywhere their biome happens to reach.
   */
  /**
   * Whether this leviathan is still out there, or was killed in a past session.
   *
   * A world is a seed and nothing else, so loading one regenerates the entire
   * ocean - which used to include the leviathan you had already killed. The
   * kill list is part of the save; it is read off the world record here rather
   * than from SL.Quest, because the world is built before the save is restored
   * onto it, so at this point the quest still thinks nothing has died.
   *
   */
  function stillAlive(game, species) {
    const killed = game.world && game.world.killed;
    return !(killed && killed[species.id]);
  }

  /**
   * Adds a leviathan to the world, unless it was killed in a past session.
   *
   * Note that every caller below builds the animal first and hands it over,
   * even when it is about to be thrown straight away. That looks wasteful and
   * is deliberate: picking a spot and building a creature both draw from the
   * seeded stream, and skipping those draws would shift every draw after them
   * - the nests, the crabs and every school in the ocean would land somewhere
   * else the session after a kill, and the world would not be the same world.
   * Building it and dropping it costs one object at world build and keeps the
   * sea identical.
   */
  function keepUnlessKilled(game, list, creature) {
    if (stillAlive(game, creature.species)) {
      list.push(creature);
      return creature;
    }
    creature.destroy();
    return null;
  }

  /** The Stalker Leviathan, on Vireth: in the Cinder Basin, on its hoard. */
  function spawnVirethKing(game) {
    const basin = SL.Biomes.kingBasin;
    if (!basin) return;
    const y = SL.Biomes.floorHeightAt(basin.x, basin.z) + 10;
    const king = new SL.KingStalker(game, SL.Species.kingStalker, basin.x, y, basin.z);
    king.territory.set(basin.x, y, basin.z);
    if (!keepUnlessKilled(game, game.kings, king)) return;
    for (let j = 0; j < 10; j++) {
      const angle = SL.random() * Math.PI * 2;
      const radius = SL.randRange(1.5, 8);
      game.scrap.push(new SL.Scrap(game, basin.x + Math.cos(angle) * radius,
        basin.z + Math.sin(angle) * radius, (SL.random() * 1e9) | 0));
    }
  }

  function spawnLeviathans(game) {
    const basin = SL.Biomes.kingBasin;
    if (basin) {
      const y = SL.Biomes.floorHeightAt(basin.x, basin.z) + 10;
      const king = new SL.KingStalker(game, SL.Species.kingStalker, basin.x, y, basin.z);
      // Back in the Kings' Basin, as in the old days, where the Glasswhale and
      // the Rustwhale come to fight it. (Vireth has its own as well.)
      king.territory.set(basin.x, y, basin.z);
      keepUnlessKilled(game, game.kings, king);

      // The hoard outlives him.

      // He already sits on a pile; his subjects keep adding to it.
      for (let j = 0; j < 10; j++) {
        const angle = SL.random() * Math.PI * 2;
        const radius = SL.randRange(1.5, 8);
        game.scrap.push(new SL.Scrap(game,
          basin.x + Math.cos(angle) * radius,
          basin.z + Math.sin(angle) * radius,
          (SL.random() * 1e9) | 0));
      }
    }

    // The Red Puff keeps to the reef on a seamount top, which is where it
    // grazes - so it is placed from the coral biome's own ground rather than a
    // feature of its own.
    // Seamount tops come within a couple of metres of the surface, and a six
    // metre animal cannot live in two metres of water - so the reef point is
    // chosen for depth, falling back to the deepest of the tries.
    let reef = null;
    let reefDepth = 0;
    for (let attempt = 0; attempt < 20; attempt++) {
      const candidate = SL.Biomes.randomPointIn(SL.Biomes.byId.coral);
      if (!candidate) break;

      const depth = -SL.Biomes.floorHeightAt(candidate.x, candidate.z);
      if (depth > reefDepth) { reefDepth = depth; reef = candidate; }
      if (depth > 16) break;
    }

    if (reef) {
      const y = SL.Biomes.floorHeightAt(reef.x, reef.z) + Math.min(6, reefDepth * 0.45);
      const puffer = new SL.RedPuff(game, SL.Species.redPuff, reef.x, y, reef.z);
      puffer.territory.set(reef.x, y, reef.z);
      keepUnlessKilled(game, game.puffers, puffer);
    }

    // The far forest has a keeper, sat well inside the weeds - so the first
    // sign of it is usually its kelpers, not the animal itself.
    //
    // The bank's crown is the shallowest part of the forest, and eleven metres
    // of leviathan will not fit there, so the deepest forest point out of a
    // handful of tries is used instead.
    // Deep enough for eleven metres of animal, but still short of the rubble
    // the forest stops at, so it is standing in its own kelp.
    let grove = null;
    let groveDepth = 0;
    for (let attempt = 0; attempt < 24; attempt++) {
      const candidate = SL.Biomes.randomPointIn(SL.Biomes.byId.farkelp);
      if (!candidate) break;

      const depth = -SL.Biomes.floorHeightAt(candidate.x, candidate.z);
      if (depth > 30) continue;
      if (depth > groveDepth) { groveDepth = depth; grove = candidate; }
      if (depth > 22) break;
    }

    if (grove) {
      const floor = SL.Biomes.floorHeightAt(grove.x, grove.z);
      const y = Math.min(floor + groveDepth * 0.45, SL.WATER_LEVEL - 6);
      const lev = new SL.KelperLeviathan(game, grove.x, y, grove.z);
      lev.territory.set(grove.x, y, grove.z);
      keepUnlessKilled(game, game.kelperLevs, lev);
    }

    // The glow one lives out on the plain, which is otherwise the emptiest
    // water in the game. Placed deep and far, so crossing the abyss is how you
    // find it rather than swimming to a marked spot.
    let plain = null;
    let plainDepth = 0;
    for (let attempt = 0; attempt < 24; attempt++) {
      const candidate = SL.Biomes.randomPointIn(SL.Biomes.byId.abyss);
      if (!candidate) break;

      const depth = -SL.Biomes.floorHeightAt(candidate.x, candidate.z);
      if (depth > plainDepth) { plainDepth = depth; plain = candidate; }
      if (depth > 80) break;
    }

    if (plain) {
      const y = Math.min(SL.Biomes.floorHeightAt(plain.x, plain.z) + 24, SL.WATER_LEVEL - 20);
      const glow = new SL.GlowLeviathan(game, SL.Species.glowLeviathan, plain.x, y, plain.z);
      glow.territory.set(plain.x, y, plain.z);
      keepUnlessKilled(game, game.glowLevs, glow);
    }

    // The caverns' own. Placed on the deepest crystal floor out of a handful
    // of tries, because eleven metres of animal wants headroom over the
    // formations rather than a shelf to sit on.
    let cavern = null;
    let cavernDepth = 0;
    for (let attempt = 0; attempt < 24; attempt++) {
      const candidate = SL.Biomes.randomPointIn(SL.Biomes.byId.crystal);
      if (!candidate) break;

      const depth = -SL.Biomes.floorHeightAt(candidate.x, candidate.z);
      if (depth > cavernDepth) { cavernDepth = depth; cavern = candidate; }
      if (depth > 55) break;
    }

    if (cavern) {
      const y = Math.min(SL.Biomes.floorHeightAt(cavern.x, cavern.z) + 12, SL.WATER_LEVEL - 12);
      const diamond = new SL.DiamondLeviathan(game, SL.Species.diamondLeviathan,
        cavern.x, y, cavern.z);
      diamond.territory.set(cavern.x, y, cavern.z);
      keepUnlessKilled(game, game.diamondLevs, diamond);
    }

    const ground = SL.Biomes.whaleGround;
    if (ground) {
      const y = SL.Biomes.floorHeightAt(ground.x, ground.z) + 26;
      const whale = new SL.Whale(game, SL.Species.whale, ground.x, y, ground.z);
      whale.territory.set(ground.x, y, ground.z);
      game.whales.push(whale);

      // The Rustwhale: the Glasswhale's rusty cousin, across the sea from it.
      // Placed without dice so the rest of the world stays where it was.
      if (SL.Species.byId.rustwhale) {
        let spot = null;
        for (let i = 0; i < 24 && !spot; i++) {
          const a = Math.atan2(ground.z, ground.x) + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.2;
          const r = Math.hypot(ground.x, ground.z);
          const x = Math.cos(a) * r, z = Math.sin(a) * r;
          const basin = SL.Biomes.kingBasin;
          if (basin && Math.hypot(x - basin.x, z - basin.z) < 300) continue;
          if (SL.Biomes.floorHeightAt(x, z) < -45) spot = { x, z };
        }
        if (spot) {
          const ry = SL.Biomes.floorHeightAt(spot.x, spot.z) + 26;
          const rust = new SL.Whale(game, SL.Species.byId.rustwhale, spot.x, ry, spot.z);
          rust.territory.set(spot.x, ry, spot.z);
          game.whales.push(rust);
        }
      }
    }
  }

  /**
   * Nests, for the six species that build them.
   *
   * Placed before the schools are, because a nesting school is then anchored to
   * a nest rather than to an arbitrary point - which is what makes a nest worth
   * finding, instead of a decoration that happens to sit near some fish.
   */
  function scatterNests(game) {
    for (const species of SL.Species.list) {
      if (!species.nests || (SL.Planet && SL.Planet.absent(species))) continue;

      const biomes = [species.biome].concat(species.alsoIn || []);
      for (const biomeId of biomes) {
        const biome = SL.Biomes.byId[biomeId];
        if (!biome) continue;

        const count = Math.max(1, Math.round(3 * areaFactorOf(biome)));
        for (let i = 0; i < count; i++) {
          const point = SL.Biomes.randomPointIn(biome);
          if (!point) continue;

          // Nothing nests where it would be left high and dry.
          if (SL.Biomes.floorHeightAt(point.x, point.z) > SL.WATER_LEVEL - 2.5) continue;

          // Or inside the wreck, where its keepers could never reach it. The
          // seed is drawn first either way, so later nests are unchanged.
          const nestSeed = (SL.random() * 1e9) | 0;
          if (SL.Wreck && SL.Wreck.covers(point.x, point.z, 2)) continue;
          if (SL.LobsterCave && SL.LobsterCave.covers(point.x, point.z, 2)) continue;
          if (SL.Hollows && SL.Hollows.covers(point.x, point.z, 2)) continue;

          game.nests.push(new SL.Nest(game, species, point.x, point.z, nestSeed));
        }
      }
    }
  }

  /**
   * The islet's two residents, standing on the only dry ground in the world.
   *
   * Both are placed by taking the highest of a handful of tries, so they start
   * on the island rather than in the surf around it - the leviathan first, and
   * from a tighter radius, so it gets the summit and the small one gets the
   * slope.
   */
  function highestPointOn(islet, spread, tries) {
    let spot = null;
    let best = -1e9;
    for (let attempt = 0; attempt < tries; attempt++) {
      const angle = SL.random() * Math.PI * 2;
      const radius = Math.sqrt(SL.random()) * islet.peakRadius * spread;
      const x = islet.x + Math.cos(angle) * radius;
      const z = islet.z + Math.sin(angle) * radius;
      const y = SL.Biomes.floorHeightAt(x, z);
      if (y > best) { best = y; spot = { x, z }; }
    }
    return spot;
  }

  function spawnIslander(game) {
    const islet = SL.Biomes.islet;
    if (!islet || !SL.Walkingcarni) return;

    // The big one starts on the beach. It lives at the tideline - that is
    // where the fish are and where a diver can actually be - so putting it on
    // the summit just meant a long walk down before anything happened.
    if (SL.WalkingcarniLeviathan) {
      let shore = null;
      for (let attempt = 0; attempt < 60 && !shore; attempt++) {
        const angle = SL.random() * Math.PI * 2;
        const radius = SL.randRange(islet.peakRadius, islet.shoulderRadius * 1.4);
        const x = islet.x + Math.cos(angle) * radius;
        const z = islet.z + Math.sin(angle) * radius;
        const y = SL.Biomes.floorHeightAt(x, z);
        if (y > -1 && y < 6) shore = { x, z };
      }
      shore = shore || highestPointOn(islet, 0.9, 30);
      if (shore) {
        keepUnlessKilled(game, game.carniLevs,
          new SL.WalkingcarniLeviathan(game, shore.x, shore.z));
      }
    }

    // A band of small ones, spread from the summit down to the surf.
    //
    // There used to be exactly one. It barely eats and it has no quarrel with
    // anybody, so for a long time that was enough - until you consider that
    // killing it was the only way to meet the species and then it was gone,
    // taking its databank entry with it. A population survives being hunted.
    const SMALL_CARNIS = 5;
    for (let i = 0; i < SMALL_CARNIS; i++) {
      // Spread across the island rather than stacked on the peak: the first
      // goes high, the rest work their way down the flanks.
      const spread = SL.lerp(0.7, 2.2, i / Math.max(1, SMALL_CARNIS - 1));
      const spot = highestPointOn(islet, spread, 12);
      if (spot) game.carnis.push(new SL.Walkingcarni(game, spot.x, spot.z));
    }
  }

  /** Lizard Isle's Lava Lizards: a few, from the summit down to the tideline. */
  function spawnLavaLizards(game) {
    const islet = SL.Biomes.islet;
    if (!islet || !SL.LavaLizard || !SL.Species.byId.lavalizard) return;
    for (let i = 0; i < 4; i++) {
      const spot = highestPointOn(islet, SL.lerp(0.8, 1.8, i / 3), 12);
      if (spot) game.carniLevs.push(new SL.LavaLizard(game, spot.x, spot.z));
    }
  }

  /** Fire Mountain's leviathan, on the volcano's lower slopes. */
  function spawnKomodo(game) {
    const v = SL.Biomes.volcano;
    if (!v || !SL.KomodoLeviathan || !SL.Species.byId.komodolev) return;
    let spot = null;
    for (let i = 0; i < 60 && !spot; i++) {
      const a = (i / 60) * Math.PI * 2, r = v.coneRadius * 0.9;
      const x = v.x + Math.cos(a) * r, z = v.z + Math.sin(a) * r;
      const y = SL.Biomes.floorHeightAt(x, z);
      if (y > 1 && y < 14) spot = { x, z };
    }
    spot = spot || { x: v.x + v.coneRadius * 0.7, z: v.z };
    keepUnlessKilled(game, game.carniLevs, new SL.KomodoLeviathan(game, spot.x, spot.z));
  }

  /** Crabs, on the sand of the Safe Shallows and nowhere else. */
  function scatterCrabers(game) {
    if (!SL.Craber) return;

    const shallows = SL.Biomes.byId.shallows;
    const sand = areaFactorOf(shallows);

    // The blue ones are the same crab and there are fewer of them, which is
    // the whole of what makes turning one up worth anything.
    const kinds = [
      { species: SL.Species.craber, count: Math.round(7 * sand) },
      { species: SL.Species.crober, count: Math.round(3 * sand) }
    ];

    for (const kind of kinds) {
      if (!kind.species) continue;

      for (let i = 0; i < kind.count; i++) {
        // The index point carries up to half a cell of jitter - about eight
        // metres on a map this size - which is enough to drop a crab over the
        // line into the kelp. Checked, because "only the shallows" means it.
        let point = null;
        for (let attempt = 0; attempt < 8 && !point; attempt++) {
          const candidate = SL.Biomes.randomPointIn(shallows);
          if (!candidate) break;
          if (SL.Biomes.biomeAt(candidate.x, candidate.z) === shallows) point = candidate;
        }
        if (!point) continue;

        game.crabers.push(new SL.Craber(game, point.x, point.z, kind.species));
      }
    }
  }

  /**
   * Where one school of a species starts.
   *
   * Uniform across the biome, unless the species lives on the high ground.
   * The Red Turtle's country is the seamount tops - 3.4% of the sea floor is
   * Coral Seamount, and the flanks below the tops are most of that 3.4% - so
   * a uniform draw put the turtles down the sides, where there is nothing to
   * see them against and no reason for a diver to be. The tops, which the
   * animal's own note claims and which a diver heads for because they are
   * shallow, lit and the shortest climb to air, came up empty.
   */
  function schoolPoint(species, biome) {
    const tries = species.spawnsHigh || 0;
    if (!tries) return SL.Biomes.randomPointIn(biome);

    let best = null;
    let highest = -1e9;
    for (let i = 0; i < tries; i++) {
      const point = SL.Biomes.randomPointIn(biome);
      if (!point) continue;
      const floor = SL.Biomes.floorHeightAt(point.x, point.z);
      // The highest water, not the highest ground: a top that breaks the
      // surface is a rock, and the school still has to fit above the floor.
      if (floor > SL.WATER_LEVEL - 4) continue;
      if (floor > highest) { highest = floor; best = point; }
    }
    return best || SL.Biomes.randomPointIn(biome);
  }

  /** On The Last World, a school point on the fish's own side of the planet. */
  function sidePoint(species, biome) {
    const sides = SL.Planet.sidesOf(species);
    for (let i = 0; i < 14; i++) {
      const p = schoolPoint(species, biome);
      if (!p) return null;
      if (sides.indexOf(SL.Planet.sideOf(p.x, p.z)) >= 0) return p;
    }
    return null;
  }

  /** The Last World's islands: Magmawalkers on the islet, the Blazeye Komodo on its own isle. */
  function spawnLastIslanders(game) {
    const isle = SL.Biomes.penguinIsle;
    if (isle && SL.BlazeyeKomodo && SL.Species.byId.blazeye) {
      const spot = highestPointOn(isle, 0.6, 16) || { x: isle.x, z: isle.z };
      keepUnlessKilled(game, game.carniLevs, new SL.BlazeyeKomodo(game, spot.x, spot.z));
    }
    const islet = SL.Biomes.islet, S = SL.Species.byId.magmawalker;
    if (!islet || !SL.Walkingcarni || !S) return;
    for (let i = 0; i < 5; i++) {
      const spot = highestPointOn(islet, SL.lerp(0.7, 2.2, i / 4), 12);
      if (spot) game.carnis.push(new SL.Walkingcarni(game, spot.x, spot.z, S));
    }
  }

  function spawnCreatures(game) {
    // What a healthy sea looks like, species by species: whatever this world
    // started with. The nests measure themselves against it when deciding how
    // hard to work.
    game.startPopulation = {};

    // Earth's sea is a real one: fish, sharks and turtles, and none of the
    // alien planet's rustjaws, crabs, nests or leviathans.
    const earth = SL.Planet && SL.Planet.onEarth;
    // Vireth: the rustjaws came, and nothing else did. Its own fish come in
    // through the ordinary schools below; its leviathans are placed at the end.
    const vireth = SL.Planet && SL.Planet.onVireth;
    // Frostmere: nothing from the other planets at all - its own fish, and
    // round Frost Isle the orca, the sea lions and the otters.
    const frost = SL.Planet && SL.Planet.onFrost;
    // The Last World: the ordinary fish of all three planets, each on its own
    // side, and its own natives. None of the other planets' leviathans.
    const last = SL.Planet && SL.Planet.onLast;
    if (!earth && !vireth && !frost && !last) {
      spawnLeviathans(game);
      scatterNests(game);
      spawnIslander(game);
      scatterCrabers(game);
    }
    if (vireth) scatterNests(game);
    if (!vireth && !frost && !last) scatterSharks(game);

    for (const biome of SL.Biomes.list) {
      // Frostmere's sea is a big cold place: more schools, so a diver does
      // not swim for ages between fish.
      // Three planets' fish in one sea: fewer schools of each, or it would be
      // three times as crowded as anywhere else.
      const density = (SL.Phone && SL.Phone.on ? SL.Phone.fish : 1) * POPULATION * areaFactorOf(biome) * (frost ? 1.5 : last ? 0.45 : 1);

      // --- Fish -------------------------------------------------------------
      for (const species of SL.Species.ofBiome(biome.id)) {
        // A species can be common at home and rare somewhere else it also
        // turns up: `rarity` scales its schools biome by biome.
        const rarity = species.rarity && species.rarity[biome.id] !== undefined ? species.rarity[biome.id] : 1;
        const groups = Math.max(1, Math.round(species.groups * density * rarity));

        // A nesting species keeps most of its schools over its own clutches.
        const nests = species.nests
          ? game.nests.filter((n) => n.species === species
              && SL.Biomes.biomeAt(n.position.x, n.position.z) === biome)
          : null;

        for (let g = 0; g < groups; g++) {
          // A nesting species keeps most of its schools over its own clutches;
          // a GUARDING one is put on them every time and given a short leash.
          // Its whole behaviour is standing over the eggs, and a keeper that
          // spawned fifty metres away never finds a nest to keep.
          const guards = species.guards && nests && nests.length;
          const nest = nests && nests.length && (guards || SL.random() < 0.6)
            ? nests[Math.floor(SL.random() * nests.length)]
            : null;

          const point = nest
            ? { x: nest.position.x + SL.randRange(-4, 4), z: nest.position.z + SL.randRange(-4, 4) }
            : last ? sidePoint(species, biome) : schoolPoint(species, biome);
          if (!point) continue;

          const floor = SL.Biomes.floorHeightAt(point.x, point.z);
          // Not on the beach. A school dropped where the islet comes out of
          // the sea starts inside the hill and spends its life climbing out.
          if (floor > SL.WATER_LEVEL - 4) continue;

          const y = Math.min(floor + species.altitude * SL.randRange(0.8, 1.6), SL.WATER_LEVEL - 3);
          game.startPopulation[species.id] =
            (game.startPopulation[species.id] || 0) + species.schoolSize;

          let leader = null;
          for (let i = 0; i < species.schoolSize; i++) {
            const fish = new SL.Fish(game, species,
              point.x + SL.randRange(-2.6, 2.6),
              y + SL.randRange(-1.2, 1.2),
              point.z + SL.randRange(-2.6, 2.6));
            fish.territory.set(point.x, y, point.z);
            fish.territoryRadius = species.guards ? 7 : 22;

            if (i === 0) {
              leader = fish;
            } else {
              // Followers hold a slot in a loose wedge behind the leader.
              const spacing = Math.max(0.6, species.shape.length * 1.6);
              const row = Math.ceil(i / 2);
              const side = i % 2 === 0 ? 1 : -1;
              fish.setLeader(leader, new THREE.Vector3(
                side * row * spacing * 0.8,
                SL.randRange(-0.4, 0.4) * spacing,
                -row * spacing));
            }
            game.fish.push(fish);
          }
        }
      }

      // --- Stalkers -----------------------------------------------------------
      const stalkers = earth ? 0 : Math.round((biome.stalkerDensity || 0) * 9 * areaFactorOf(biome));
      for (let i = 0; i < stalkers; i++) {
        const point = SL.Biomes.randomPointIn(biome);
        if (!point) continue;
        const y = SL.Biomes.floorHeightAt(point.x, point.z) + 5;
        const stalker = new SL.Stalker(game, SL.Species.stalker, point.x, y, point.z);
        stalker.territory.set(point.x, y, point.z);
        game.stalkers.push(stalker);
      }
    }

    if (earth) return;
    if (last) { spawnLastIslanders(game); return; }
    if (frost) {
      if (SL.Frost) SL.Frost.populate(game, keepUnlessKilled);
      spawnBlueEyes(game);
      spawnBlueSlime(game);
      spawnKraken(game, SL.Species.byId.rimekraken);
      spawnDeepHunter(game, SL.Species.byId.icefanglev);
      scatterJellies(game);
      return;
    }
    if (vireth) { spawnLavaLizards(game); spawnKomodo(game); }
    if (vireth) {
      scatterSimyphit(game);
      const V = SL.Species.byId;
      spawnMegalodon(game, V.scorchmaw);
      spawnKraken(game, V.lashwyrm);
      spawnSunJelly(game, V.flarebell);
      spawnSeahorseLeviathan(game, V.sunsteed);
      spawnVirethKing(game);
      scatterVirethOres(game);
      return;
    }

    // Last, so the dice everything above was dealt with are unchanged and an
    // existing world keeps the same fish in the same places.
    scatterStarfish(game);
    scatterStiltCrabs(game);
    spawnSeahorseLeviathan(game);
    scatterJellies(game);
    scatterSimyphit(game);
    if (SL.Wreck) SL.Wreck.populate(game);
    // Last of all, so every creature placed before it keeps its place.
    spawnMegalodon(game);
    spawnSunJelly(game);
    scatterLobsters(game);
    spawnLobsterCave(game);
    spawnKraken(game);
  }

  /**
   * Lobsters, on the rocky ground: the boulder slope and the coral seamount.
   * Red ones are common; blue ones are rare and yellow ones rarer still, as
   * they are in the real sea.
   */
  function scatterLobsters(game) {
    if (!SL.Craber) return;
    const kinds = [['redlobster', 1.2, 4], ['bluelobster', 0.22, 2], ['yellowlobster', 0.25, 2]];
    for (const [id, rate, least] of kinds) {
      const species = SL.Species.byId[id];
      if (!species) continue;
      for (const biomeId of [species.biome].concat(species.alsoIn || [])) {
        const biome = SL.Biomes.byId[biomeId];
        if (!biome) continue;
        const count = Math.max(least, Math.round(rate * areaFactorOf(biome)));
        for (let i = 0; i < count; i++) {
          let point = null;
          for (let tries = 0; tries < 8 && !point; tries++) {
            const c = SL.Biomes.randomPointIn(biome);
            if (c && SL.Biomes.biomeAt(c.x, c.z) === biome) point = c;
          }
          if (point) game.crabers.push(new SL.Craber(game, point.x, point.z, species));
        }
      }
    }
  }

  /**
   * The Big Lobster in its cave, and a handful of red lobsters on the sand
   * round about - the ones that run to it when they are hurt. Last of all,
   * so nothing placed before it moves.
   */
  function spawnLobsterCave(game) {
    const cave = SL.LobsterCave;
    if (!cave || !cave.placed || !SL.BigLobster) return;
    cave.keeper = new SL.BigLobster(game);
    game.crabers.push(cave.keeper);

    const L = cave.layout;
    const yard = { x: L.x, z: L.z, r: 30 };
    const kinds = ['redlobster', 'redlobster', 'redlobster', 'redlobster', 'redlobster', 'redlobster', 'bluelobster'];
    for (const id of kinds) {
      const species = SL.Species.byId[id];
      if (!species) continue;
      for (let tries = 0; tries < 10; tries++) {
        const a = SL.random() * Math.PI * 2;
        const r = SL.randRange(L.R + 3, yard.r - 4);
        const x = L.x + Math.cos(a) * r, z = L.z + Math.sin(a) * r;
        if (SL.Biomes.floorHeightAt(x, z) > SL.WATER_LEVEL - 3) continue;
        const lobster = new SL.Craber(game, x, z, species);
        lobster.yard = yard;
        lobster.pickTarget();
        game.crabers.push(lobster);
        break;
      }
    }
  }

  /**
   * The Sun Jelly, over the deep part of the boulder slope.
   *
   * It needs water deeper than its tentacles are long, and it lives near the
   * surface, so its ground is found rather than rolled: round the shelf, out
   * where the slope falls past forty metres, the deepest such spot that is
   * still boulder slope. No dice, so nothing else in the world moves.
   */
  function spawnSunJelly(game, which) {
    const species = which || SL.Species.byId.sunjelly;
    if (!species || !SL.SunJelly) return;
    let best = null, bestDepth = 0;
    for (let i = 0; i < 96; i++) {
      const angle = (i / 96) * Math.PI * 2;
      for (const radius of [620, 700, 780]) {
        const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
        if (SL.Biomes.biomeAt(x, z).id !== 'boulders') continue;
        const depth = -SL.Biomes.floorHeightAt(x, z);
        if (depth > 40 && depth < 70 && depth > bestDepth) { bestDepth = depth; best = { x, z }; }
      }
    }
    if (!best) return;
    const J = SL.jellyLayout(species.shape);
    const y = SL.WATER_LEVEL - J.top - 1.5;
    const lev = new SL.SunJelly(game, species, best.x, y, best.z);
    lev.territory.set(best.x, y, best.z);
    keepUnlessKilled(game, game.jellies, lev);
  }

  /**
   * Simyphit clusters, in the two far places it grows.
   *
   * Placed after everything else so the dice the rest of the world was dealt
   * are unchanged. They are crystals of a different kind - the knife breaks
   * them the same way, they are just harder and give up the green stone.
   */
  /** Vireth's three materials, each in its own places. Placed last, so the rest of the sea is unchanged. */
  function scatterVirethOres(game) {
    const plan = { emberite: ['vents', 'coral'], ashstone: ['plateau', 'boulders'], sulphur: ['crystal', 'meadow'] };
    for (const kind of Object.keys(plan)) {
      for (const id of plan[kind]) {
        const biome = SL.Biomes.byId[id];
        if (!biome) continue;
        // Enough to find without hunting for it, not so many that a big biome is carpeted.
        const n = SL.clamp(Math.round(7 * areaFactorOf(biome)), 6, 70);
        for (let i = 0; i < n; i++) {
          const pt = SL.Biomes.randomPointIn(biome);
          if (!pt || SL.Biomes.biomeAt(pt.x, pt.z) !== biome) continue;
          if (SL.Biomes.floorHeightAt(pt.x, pt.z) > SL.WATER_LEVEL - 3) continue;
          game.crystals.push(new SL.Crystal(game, pt.x, pt.z, (SL.random() * 1e9) | 0, kind));
        }
      }
    }
  }

  function scatterSimyphit(game) {
    for (const biome of SL.Biomes.list) {
      const nodes = Math.round((biome.simyphitDensity || 0) * 14 * areaFactorOf(biome));
      for (let i = 0; i < nodes; i++) {
        let point = null;
        for (let attempt = 0; attempt < 6 && !point; attempt++) {
          const candidate = SL.Biomes.randomPointIn(biome);
          if (candidate && SL.Biomes.biomeAt(candidate.x, candidate.z) === biome) point = candidate;
        }
        if (!point) continue;
        game.crystals.push(new SL.Crystal(game, point.x, point.z, (SL.random() * 1e9) | 0, 'simyphit'));
      }
    }
  }

  /**
   * The Megalodon, patrolling open water over the abyssal plain.
   *
   * Its ground is chosen, not rolled: out at 1,650 m, well north or south of
   * the trench, on the bearing furthest from the far bank, the islet, the
   * vent field and the meadow - so it is a place of its own to find rather
   * than a hazard dropped on top of one of the others. Placed through
   * keepUnlessKilled, so once dead it stays dead in this world.
   */
  function spawnMegalodon(game, which) {
    const species = which || SL.Species.megalodon;
    if (!species || !SL.MegalodonLeviathan) return;

    const others = [SL.Biomes.farBank, SL.Biomes.islet, SL.Biomes.ventField, SL.Biomes.meadow, SL.Biomes.tentacles]
      .filter(Boolean).map((f) => Math.atan2(f.z, f.x));
    const apart = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    let best = null, bestGap = -1;
    for (let i = 0; i < 72; i++) {
      const angle = (i / 72) * Math.PI * 2;
      if (Math.abs(Math.sin(angle)) < 0.55) continue;      // clear of the trench
      const x = Math.cos(angle) * 1650, z = Math.sin(angle) * 1650;
      if (SL.Biomes.biomeAt(x, z).id !== 'abyss') continue;
      const gap = others.length ? Math.min(...others.map((o) => apart(angle, o))) : 1;
      if (gap > bestGap) { bestGap = gap; best = { x, z }; }
    }
    if (!best) return;

    const floor = SL.Biomes.floorHeightAt(best.x, best.z);
    const y = Math.min(floor + species.altitude, SL.WATER_LEVEL - 14);
    const lev = new SL.MegalodonLeviathan(game, species, best.x, y, best.z);
    lev.territory.set(best.x, y, best.z);
    keepUnlessKilled(game, game.megalodons, lev);
  }

  /**
   * A shark-like leviathan somewhere deep in its own biome: a random point
   * in it with at least forty metres of water, cruising well above the floor.
   */
  function spawnDeepHunter(game, species) {
    const biome = species && SL.Biomes.byId[species.biome];
    if (!biome || !SL.MegalodonLeviathan) return;
    let point = null;
    for (let i = 0; i < 30 && !point; i++) {
      const p = SL.Biomes.randomPointIn(biome);
      if (p && SL.Biomes.floorHeightAt(p.x, p.z) < SL.WATER_LEVEL - 40) point = p;
    }
    if (!point) return;
    const floor = SL.Biomes.floorHeightAt(point.x, point.z);
    const y = Math.min(floor + species.altitude, SL.WATER_LEVEL - 14);
    const lev = new SL.MegalodonLeviathan(game, species, point.x, y, point.z);
    lev.territory.set(point.x, y, point.z);
    lev.territoryRadius = 220;
    keepUnlessKilled(game, game.megalodons, lev);
  }

  /** Frostmere's three Blue Eye Leviathans, each in a deep place of its own. */
  function spawnBlueEyes(game) {
    if (!SL.MegalodonLeviathan) return;
    for (const id of ['blueeye', 'blueeye2', 'blueeye3']) {
      const species = SL.Species.byId[id];
      const biome = species && SL.Biomes.byId[species.biome];
      if (!biome) continue;
      let point = null;
      for (let i = 0; i < 20 && !point; i++) {
        const p = SL.Biomes.randomPointIn(biome);
        if (p && SL.Biomes.floorHeightAt(p.x, p.z) < SL.WATER_LEVEL - 30) point = p;
      }
      if (!point) continue;
      const floor = SL.Biomes.floorHeightAt(point.x, point.z);
      const y = Math.min(floor + species.altitude, SL.WATER_LEVEL - 14);
      const lev = new SL.MegalodonLeviathan(game, species, point.x, y, point.z);
      lev.territory.set(point.x, y, point.z);
      lev.territoryRadius = 200;
      if (keepUnlessKilled(game, game.megalodons, lev)) addBlueEyes(lev);
    }
  }

  /** The Blue Slime Leviathan, over the Glacier Basin. */
  function spawnBlueSlime(game) {
    const species = SL.Species.byId.blueslime;
    const biome = species && SL.Biomes.byId[species.biome];
    if (!SL.SlimeLeviathan || !biome) return;
    let point = null;
    for (let i = 0; i < 20 && !point; i++) {
      const p = SL.Biomes.randomPointIn(biome);
      if (p && SL.Biomes.floorHeightAt(p.x, p.z) < SL.WATER_LEVEL - 30) point = p;
    }
    point = point || SL.Biomes.randomPointIn(biome);
    if (!point) return;
    const floor = SL.Biomes.floorHeightAt(point.x, point.z);
    const y = Math.min(floor + species.altitude, SL.WATER_LEVEL - 12);
    const lev = new SL.SlimeLeviathan(game, species, point.x, y, point.z);
    lev.territory.set(point.x, y, point.z);
    keepUnlessKilled(game, game.megalodons, lev);
  }

  /** The eyes themselves: two glowing blue lights, and a soft glow round each. */
  function addBlueEyes(lev) {
    const built = SL.buildBody(lev.species);
    const L = built.length;
    if (!SL._softGlow) {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.45)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      SL._softGlow = new THREE.CanvasTexture(c);
    }
    if (!SL._blueEyeMat) {
      SL._blueEyeMat = new THREE.MeshBasicMaterial({ color: 0x8fe4ff });
      SL._blueEyeGlow = new THREE.SpriteMaterial({ map: SL._softGlow || null, color: 0x3ab8ff,
        transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
    }
    // White fur stays white down in the dark: a skin with a little light of its own.
    if (!SL._blueEyeSkin) {
      SL._blueEyeSkin = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0xa8b0b8 });
    }
    (lev.object || lev.bodyMesh).traverse((m) => {
      if (m.isMesh && m.material && m.material.isMeshLambertMaterial && m.material.vertexColors && !m.material.transparent) {
        m.material = SL._blueEyeSkin;
      }
    });
    const r = L * (lev.species.shape.whaleEye || 0.018);
    for (const at of built.eyes || []) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), SL._blueEyeMat);
      eye.position.copy(at);
      lev.bodyMesh.add(eye);
      const glow = new THREE.Sprite(SL._blueEyeGlow);
      glow.scale.setScalar(r * 9);
      eye.add(glow);
    }
  }

  /**
   * The Kraken, over the middle of the Tentacle Grounds.
   *
   * It goes on the megalodons' list: the same kind of animal as far as the
   * rest of the game is concerned - one big hunter on its own ground - so the
   * knife, the scanner, the warning and the collisions all already know it.
   */
  function spawnKraken(game, which) {
    const species = which || SL.Species.byId.kraken;
    const ground = SL.Biomes.tentacles;
    if (!species || !ground || !SL.KrakenLeviathan) return;
    const floor = SL.Biomes.floorHeightAt(ground.x, ground.z);
    const y = Math.min(floor + species.altitude, SL.WATER_LEVEL - 12);
    const lev = new SL.KrakenLeviathan(game, species, ground.x, y, ground.z);
    lev.territory.set(ground.x, y, ground.z);
    keepUnlessKilled(game, game.megalodons, lev);
  }

  /**
   * Jellyfish, in blooms.
   *
   * Drifters are not schooled - a bloom has no leader and no formation, just
   * a handful of jellies in the same patch of water - so they are placed here,
   * last, after everything else has had its dice.
   */
  function scatterJellies(game) {
    if (!SL.Jelly) return;

    for (const species of SL.Species.list) {
      // The Sun Jelly is a leviathan, placed on its own below.
      if (!species.drifter || species.leviathan) continue;
      // Each planet keeps its own jellies.
      if (SL.Planet && SL.Planet.absent(species)) continue;
      for (const id of [species.biome].concat(species.alsoIn || [])) {
        const biome = SL.Biomes.byId[id];
        if (!biome) continue;

        const blooms = Math.max(1, Math.round(species.groups * POPULATION * areaFactorOf(biome)));
        for (let b = 0; b < blooms; b++) {
          const point = SL.Biomes.randomPointIn(biome);
          if (!point) continue;
          const floor = SL.Biomes.floorHeightAt(point.x, point.z);
          // Not where the water is too shallow to hang in.
          if (floor > SL.WATER_LEVEL - 3) continue;

          const y = Math.min(floor + species.altitude * SL.randRange(0.8, 1.6), SL.WATER_LEVEL - 2);
          for (let i = 0; i < species.schoolSize; i++) {
            const jelly = new SL.Jelly(game, species,
              point.x + SL.randRange(-5, 5), y + SL.randRange(-1.5, 1.5), point.z + SL.randRange(-5, 5));
            jelly.territory.set(point.x, y, point.z);
            game.jellies.push(jelly);
          }
          game.startPopulation[species.id] = (game.startPopulation[species.id] || 0) + species.schoolSize;
        }
      }
    }
  }

  /**
   * The Seahorse Leviathan, standing over the middle of its meadow.
   *
   * Placed last, after everything else in the world has been dealt its dice,
   * and through keepUnlessKilled like every leviathan: kill it and it stays
   * dead in this world, update or no update.
   */
  function spawnSeahorseLeviathan(game, which) {
    const meadow = SL.Biomes.meadow;
    const species = which || SL.Species.seahorseLeviathan;
    if (!meadow || !species || !SL.SeahorseLeviathan) return;

    const floor = SL.Biomes.floorHeightAt(meadow.x, meadow.z);
    const y = Math.min(floor + species.shape.length * 0.5 + 3,
      SL.WATER_LEVEL - species.shape.length * 0.5 - 2);
    const lev = new SL.SeahorseLeviathan(game, species, meadow.x, y, meadow.z);
    lev.territory.set(meadow.x, y, meadow.z);
    keepUnlessKilled(game, game.seahorseLevs, lev);
  }

  /**
   * Stilt Crabs, on the abyssal plain and around the vent chimneys.
   *
   * The plain is the biggest biome in the game and has the fewest things
   * standing on it; a crab a metre tall picking its way across the mud is
   * something to see out there. The vent field is where real crabs like this
   * gather, on the warm ground round the chimneys.
   */
  function scatterStiltCrabs(game) {
    const species = SL.Species.stiltcrab;
    if (!SL.Craber || !species) return;

    for (const id of [species.biome].concat(species.alsoIn || [])) {
      const biome = SL.Biomes.byId[id];
      if (!biome) continue;
      const count = Math.max(4, Math.round(2 * areaFactorOf(biome)));

      for (let i = 0; i < count; i++) {
        let point = null;
        for (let attempt = 0; attempt < 8 && !point; attempt++) {
          const candidate = SL.Biomes.randomPointIn(biome);
          if (candidate && SL.Biomes.biomeAt(candidate.x, candidate.z) === biome) point = candidate;
        }
        if (!point) continue;
        game.crabers.push(new SL.Craber(game, point.x, point.z, species));
      }
    }
  }

  /**
   * Starfish, on the sand of the Safe Shallows and nowhere else.
   *
   * They share the crabs' list - both walk the floor, both are culled like
   * small fish, and both are scanned and bumped into the same way.
   */
  function scatterStarfish(game) {
    if (!SL.Starfish || !SL.Species.starfish) return;

    const shallows = SL.Biomes.byId.shallows;
    const count = Math.round(9 * areaFactorOf(shallows));

    for (let i = 0; i < count; i++) {
      let point = null;
      for (let attempt = 0; attempt < 8 && !point; attempt++) {
        const candidate = SL.Biomes.randomPointIn(shallows);
        if (!candidate) break;
        // In the shallows, and under water: not stranded on the beach.
        if (SL.Biomes.biomeAt(candidate.x, candidate.z) !== shallows) continue;
        if (SL.Biomes.floorHeightAt(candidate.x, candidate.z) > SL.WATER_LEVEL - 1.5) continue;
        point = candidate;
      }
      if (!point) continue;

      game.crabers.push(new SL.Starfish(game, point.x, point.z));
    }
  }

  /**
   * Sharks, where the Glimmerfin are.
   *
   * Few and widely spread: one shark is an event, six are a hazard, and sixty
   * would empty the shallows no matter how hard the nests worked.
   */
  function scatterSharks(game) {
    if (!SL.Shark) return;

    // The islet's reef flat is on the list because it is the densest water in
    // the game and the glimmerfin there had nothing hunting them at all.
    for (const biome of [SL.Biomes.byId.shallows, SL.Biomes.byId.kelp, SL.Biomes.byId.islet]) {
      if (!biome) continue;
      const count = Math.max(1, Math.round(0.55 * areaFactorOf(biome)));

      for (let i = 0; i < count; i++) {
        // A shark needs water over it, and on the islet's reef flat most
        // points do not have five metres of it - one try per shark meant the
        // island got none at all. Tried until it finds somewhere deep enough.
        let point = null;
        let floor = 0;
        for (let attempt = 0; attempt < 12 && !point; attempt++) {
          const candidate = SL.Biomes.randomPointIn(biome);
          if (!candidate) break;
          const y = SL.Biomes.floorHeightAt(candidate.x, candidate.z);
          if (y <= SL.WATER_LEVEL - 5) { point = candidate; floor = y; }
        }
        if (!point) continue;

        const y = Math.min(floor + 5, SL.WATER_LEVEL - 3);
        const shark = new SL.Shark(game, point.x, y, point.z);
        shark.territory.set(point.x, y, point.z);
        game.sharks.push(shark);
      }
    }
  }

  /**
   * Stalkers chew scrap out of existence, so top the kelp forest back up.
   * Without this the biome's whole reason to exist quietly disappears.
   */
  function replenishScrap(game) {
    const kelp = SL.Biomes.byId.kelp;
    const target = Math.round(kelp.scrapDensity * 14 * areaFactorOf(kelp));
    const alive = game.scrap.length;
    if (alive >= target) return;

    for (let i = alive; i < target; i++) {
      const point = SL.Biomes.randomPointIn(kelp);
      if (!point) continue;

      // Never pop a piece into existence in front of the player.
      const dx = point.x - game.player.position.x;
      const dz = point.z - game.player.position.z;
      if (dx * dx + dz * dz < 900) continue;

      game.scrap.push(new SL.Scrap(game, point.x, point.z, (SL.random() * 1e9) | 0));
    }
  }

  const _fogTarget = new THREE.Color();

  /** The colour the hacked candle drags the trench water toward. */
  const _candleWater = new THREE.Color(0.10, 0.062, 0.030);

  /** Where the air goes at distance, matched to the sky's horizon band. */
  const _airHaze = new THREE.Color(0.62, 0.76, 0.84);

  /** Thin, but enough to hide the rim of the water patch. */
  const AIR_FOG = 0.0045;

  function updateAmbience(game, dt) {
    const p = game.player.position;
    const biome = SL.Biomes.biomeAt(p.x, p.z);

    // Above the surface the haze lifts; deeper water is darker water.
    const submerged = SL.clamp((SL.WATER_LEVEL - p.y) / 4, 0, 1);
    const depthFade = SL.clamp(1 - (SL.WATER_LEVEL - p.y) / 90, 0.12, 1);

    // The mask's dark edges: a hint in the shallows, closing in further down.
    if (!game._lens) game._lens = document.getElementById('lens') || { style: {} };
    const lens = submerged * (0.55 + 0.45 * (1 - depthFade));
    if (Math.abs((game._lensValue || 0) - lens) > 0.02) {
      game._lensValue = lens;
      game._lens.style.opacity = lens.toFixed(2);
    }

    // The sky is only there when there is somewhere to see it from, and it
    // fades in across the same few metres the murk fades out over.
    if (game.sky) {
      game.sky.material.opacity = 1 - submerged;
      game.sky.visible = submerged < 0.995;
    }

    // The Quartz Visor cuts the murk everywhere.
    let clarity = 1 - (game.player.visionBonus || 0);

    // The hacked candle cuts it in one place only. The trench is by far the
    // thickest water in the game (0.070 against the shallows' 0.012), so
    // halving it there is the difference between two metres of visibility and
    // actually seeing the canyon you are in.
    const candle = game.player.candleGlow || 0;
    clarity *= 1 - candle * 0.55;

    _fogTarget.copy(biome.waterColor);
    if (SL.Planet && SL.Planet.onLast) SL.Planet.tint(_fogTarget, biome.id, 'water', game.player.position.x, game.player.position.z);
    _fogTarget.multiplyScalar(depthFade);

    // Warm the water it lights, so the trench reads as candlelit rather than
    // as the same black with less of it.
    if (candle > 0.01) _fogTarget.lerp(_candleWater, candle * 0.5);

    // Out of the water the fog becomes distance haze in the horizon's colour,
    // thin enough to see a long way and thick enough to swallow the edge of
    // the water patch before the camera's far plane cuts it.
    _fogTarget.lerp(_airHaze, 1 - submerged);
    const density = SL.lerp(AIR_FOG, biome.fogDensity * clarity, submerged);

    game.scene.fog.color.lerp(_fogTarget, 1 - Math.exp(-1.2 * dt));
    game.scene.fog.density = SL.damp(game.scene.fog.density, density, 1.2, dt);
    game.scene.background = game.scene.fog.color;

    // Nothing past where the fog is all but solid can be seen, so don't draw
    // it: the far plane follows the fog in. Under water that is a big saving,
    // since the drawing out there was a lot of rock and coral in thick murk.
    // Above water the air haze is thin and the far plane goes back out.
    const cam = game.camera;
    const far = SL.clamp(2.3 / Math.max(game.scene.fog.density, 1e-4), 120, 400);
    if (Math.abs(cam.far - far) > 4) { cam.far = far; cam.updateProjectionMatrix(); }

    // Plants and coral are small: well before the far plane the fog has
    // swallowed them, so a patch that far off is not drawn at all. Checked a
    // few times a second, which is plenty for something that does not move.
    const patches = game.floraPatches;
    if (patches && patches.length && ((game.frame || 0) & 7) === 0) {
      const reach = far * 0.66 + 12, reach2 = reach * reach;
      const cx = game.player.position.x, cz = game.player.position.z;
      for (const patch of patches) {
        const dx = patch.position.x - cx, dz = patch.position.z - cz;
        patch.visible = dx * dx + dz * dz < reach2;
      }
    }

    game.audio.setDepth(game.player.depth);
  }

  SL.World = { buildTerrain, buildWaterSurface, buildSky, updateWater, buildLighting,
    scatterFlora, scatterScrap, scatterCrystals, spawnCreatures, spawnLeviathans,
    scatterNests, spawnIslander, scatterCrabers, scatterSharks, replenishScrap,
    updateAmbience };
})(window.SL);
