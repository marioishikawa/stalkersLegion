/**
 * Boots the game: renderer, scene, world generation, input and the frame loop.
 */
(function (SL) {
  'use strict';

  const _look = new THREE.Vector3(), _lookTo = new THREE.Vector3(), _lookQ = new THREE.Quaternion();

  /** A developer's copy: the cheats only work here. */
  SL.devMode = (() => {
    try {
      return /[?&]dev(=|&|$)/.test(window.location.search) || window.localStorage.getItem('rustjaw.dev') === '1';
    } catch (e) { return false; }
  })();

  /** Distance past which creatures stop being drawn and think at a lower rate. */
  const CULL_DISTANCE = 55;

  /** The three fish update tiers: full rate, quarter rate, sixteenth rate. */
  const NEAR_DISTANCE_SQ = CULL_DISTANCE * CULL_DISTANCE;
  const MID_DISTANCE_SQ = (CULL_DISTANCE * 2.6) * (CULL_DISTANCE * 2.6);
  const FAR_DISTANCE_SQ = 300 * 300;

  /** Frame rate below which the renderer drops resolution to keep input snappy. */
  const TARGET_FPS = 48;

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.time = 0;
      this.running = false;
      this.started = false;

      this.fish = [];
      this.stalkers = [];
      this.scrap = [];
      this.pickups = [];
      this.crystals = [];
      this.kings = [];
      this.whales = [];
      this.puffers = [];
      this.kelperLevs = [];
      this.glowLevs = [];
      this.diamondLevs = [];
      this.seahorseLevs = [];
      this.megalodons = [];
      this.jellies = [];
      this.sharks = [];
      /** Where the diver last died and left their kit, for the chart. */
      this.deathDrop = null;
      /** Set once they have swum away from it, so returning can clear it. */
      this.deathDropArmed = false;
      /** True once the bonded stalker has been sent away with `untame`. */
      this.petDismissed = false;
      this.carniLevs = [];
      this.crabers = [];
      this.kelpers = [];
      this.pets = [];
      this.petRespawn = 0;
      this.beacons = [];
      this.vines = [];
      this.bubbles = [];
      this.nests = [];
      this.carnis = [];

      // Paused covers the title card, the pause screen and the fabricator. The
      // world keeps moving so the ocean stays alive behind them, but the diver
      // is frozen - no air burned, no bites landed.
      this.paused = true;
      this.fabricatorOpen = false;
      this.indexOpen = false;

      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      // Deliberately left in the renderer's linear pipeline. Every colour in the
      // game is an authored vertex colour rather than a texture, and sRGB output
      // encoding lifts those mid-tones until the sea floor reads as white. Linear
      // output plus total light near 1.0 renders the palette as written.

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x0b4a52, 0.012);
      this.scene.background = this.scene.fog.color;

      this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.05, 400);
      this.scene.add(this.camera);

      this.materials = {
        // Everything here is hand-wound geometry, and fins, kelp leaves and
        // the water surface are all meant to be seen from either face, so the
        // shared materials are double-sided rather than relying on winding.
        surface: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
        glow: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
        water: new THREE.MeshBasicMaterial({
          vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.9
        }),

        // The sky dome. Unlit, unfogged and written behind everything, so it
        // reads as distance rather than as a painted ceiling.
        sky: new THREE.MeshBasicMaterial({
          vertexColors: true, side: THREE.BackSide, fog: false,
          depthWrite: false, transparent: true, opacity: 1
        }),

        // Light bleeding into the water around something that produces it.
        // Additive and depth-write-off so it layers over whatever is behind it
        // instead of cutting a hole, and back-faced so the body still reads
        // through its own halo.
        halo: new THREE.MeshBasicMaterial({
          color: 0x6ee8ff, transparent: true, opacity: 0.16, depthWrite: false,
          side: THREE.BackSide, blending: THREE.AdditiveBlending
        }),

        // Jellyfish: lit, and see-through, so a bell reads as glass with the
        // water behind it rather than as a painted dome. No depth write, so a
        // bloom of them layers over itself instead of cutting holes.
        jelly: new THREE.MeshLambertMaterial({
          vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.6,
          depthWrite: false
        }),
        // Slime: thinner than a jelly - mostly see-through - and wet, with
        // sharp bright highlights where the light catches it, and a faint
        // green of its own so it never goes dead grey in the dark.
        slime: new THREE.MeshPhongMaterial({
          vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.38,
          depthWrite: false, shininess: 120, specular: 0xeaffe0, emissive: 0x0c2a08
        }),
        // Glass: fins you can see straight through, with a hard bright shine.
        glass: new THREE.MeshPhongMaterial({
          vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.2,
          depthWrite: false, shininess: 140, specular: 0xffffff, emissive: 0x0a0816
        }),
        // The same, glowing, for the deep one that makes its own light.
        jellyGlow: new THREE.MeshBasicMaterial({
          vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.75,
          depthWrite: false
        })
      };

      // The High / Low look, which decides which lit materials are used.
      if (SL.Graphics) SL.Graphics.setup(this);
      // Sunlight under the water: caustics on everything lit, and sun shafts.
      if (SL.Light) SL.Light.attach(this);
      const gfxButton = document.getElementById('graphicsButton');
      if (gfxButton && SL.Graphics) {
        const label = () => { gfxButton.textContent = 'Graphics: ' + (SL.Graphics.high ? 'High' : 'Low'); };
        label();
        gfxButton.addEventListener('click', () => {
          SL.Graphics.set(SL.Graphics.high ? 'low' : 'high');
          label();
          this.audio.click();
        });
      }

      // Split screen: a second diver on the same computer.
      const splitButton = document.getElementById('splitButton');
      if (splitButton && SL.Split) {
        const label = () => { splitButton.textContent = 'Split screen: ' + (SL.Split.on ? 'On (2 players)' : 'Off'); };
        label();
        splitButton.addEventListener('click', () => {
          SL.Split.toggle(this);
          label();
          this.audio.click();
        });
      }

      // Hats: the holiday's by default, or any one all year round, or none.
      const hatButton = document.getElementById('hatButton');
      if (hatButton && SL.Hats) {
        const label = () => { hatButton.textContent = 'Hats: ' + SL.Hats.choiceName(); };
        label();
        hatButton.addEventListener('click', () => {
          SL.Hats.nextChoice();
          SL.Hats.redress(this);
          label();
          this.audio.click();
        });
      }

      // 'pointerlock' is the good path. Some embeddings (an iframe without the
      // pointer-lock permission, for one) refuse it, and without a fallback the
      // game would simply be unaimable - so 'drag' exists as a second mode.
      this.lookMode = 'pointerlock';

      this.audio = new SL.Audio();
      this.input = {
        forward: false, back: false, left: false, right: false,
        up: false, down: false, sprint: false, scan: false
      };

      this.scrapTimer = 20;
      this._tmp = new THREE.Vector3();

      // Seconds played in the current world, which is what a save records.
      this.worldTime = 0;
      this.world = null;
      this.completionOpen = false;
      this.worldGroup = new THREE.Group();
      this.scene.add(this.worldGroup);

      // Adaptive resolution. A retina display at devicePixelRatio 2 costs four
      // times the pixels of 1, which is the usual reason a scene like this feels
      // sluggish to the mouse.
      this.pixelRatio = Math.min(window.devicePixelRatio, 1.5);
      this.renderer.setPixelRatio(this.pixelRatio);
      this.frameTimes = [];
    }

    /** Everything belonging to the current world, so it can be torn down. */
    addToWorld(object) {
      this.worldGroup.add(object);
      return object;
    }

    /**
     * Removes the current world completely. Geometry shared between worlds
     * (creature bodies, pickup shapes) is marked and left alone; everything
     * else - terrain, kelp, scrap - is disposed so switching worlds does not
     * leak the old one onto the GPU.
     */
    teardownWorld() {
      if (SL.Earth) SL.Earth.leave();
      if (SL.Poison) SL.Poison.reset();
      for (const fish of this.fish) fish.object.parent && fish.object.parent.remove(fish.object);
      this.fish.length = 0;
      this._census = null;
      this.lures = [];
      this.stalkers.length = 0;
      this.scrap.length = 0;
      this.pickups.length = 0;
      this.crystals.length = 0;
      this.kings.length = 0;
      this.whales.length = 0;
      this.puffers.length = 0;
      this.kelperLevs.length = 0;
      this.glowLevs.length = 0;
      this.diamondLevs.length = 0;
      this.seahorseLevs.length = 0;
      this.megalodons.length = 0;
      this.jellies.length = 0;
      this.sharks.length = 0;
      this.deathDrop = null;
      this.deathDropArmed = false;
      this.petDismissed = false;
      this.carniLevs.length = 0;
      this.crabers.length = 0;
      // The surface patch lives in worldGroup and is rebuilt with it.
      this.water = null;
      this.kelpers.length = 0;
      this.pets.length = 0;
      this.petRespawn = 0;
      this.beacons.length = 0;
      this.vines.length = 0;
      this.bubbles.length = 0;
      this.nests.length = 0;
      this.carnis.length = 0;

      if (this.worldGroup) {
        this.worldGroup.traverse((node) => {
          if (node.geometry && !node.geometry.userData.shared) node.geometry.dispose();
        });
        this.scene.remove(this.worldGroup);
      }

      this.worldGroup = new THREE.Group();
      this.scene.add(this.worldGroup);
    }

    /** Every leviathan in the world, in the one list the chart wants. */
    /**
     * What the tracker shows: the leviathans, and on Earth - which has none -
     * the whale sharks, the biggest things in its sea.
     */
    tracked() {
      const levs = this.leviathans().filter((lev) => !this.trackerHides(lev));
      if (!(SL.Planet && SL.Planet.onEarth)) return levs;
      return levs.concat(this.fish.filter((f) => f.species.id === 'whaleshark' && !f.dead));
    }

    /**
     * The Rustjaw King goes quiet now and then: down in the dark of its basin,
     * for stretches at a time, the tracker loses it. Two slow beats against
     * each other, so the gaps come irregularly - about a third of the time,
     * for anything from a few seconds to over a minute.
     */
    trackerHides(lev) {
      if (!lev || lev.species.id !== 'kingstalker') return false;
      const t = this.worldTime || this.time || 0;
      return Math.sin(t / 37) + Math.sin(t / 13 + 1.7) > 0.75;
    }

    leviathans() {
      return this.kings.concat(this.whales, this.puffers, this.kelperLevs,
        this.glowLevs, this.carniLevs.filter((c) => c.species.leviathan), this.diamondLevs, this.seahorseLevs, this.megalodons,
        this.stalkers.filter((s) => s.species.leviathan),
        this.jellies.filter((j) => j.species.leviathan));
    }

    /**
     * Every wild animal in the world, in one list.
     *
     * The bonded stalker is left out on purpose: it is not out there to be
     * found, it is at your shoulder.
     */
    creatures() {
      return this.fish.concat(this.stalkers, this.kings, this.whales, this.puffers,
        this.kelperLevs, this.kelpers, this.carnis, this.carniLevs, this.glowLevs,
        this.diamondLevs, this.sharks, this.crabers, this.seahorseLevs, this.jellies, this.megalodons);
    }

    /** Generates a world from a seed. The same seed always gives the same ocean. */
    build(seed) {
      const started = performance.now();

      this.seed = seed >>> 0;
      // Which planet: decides the water's colour and which fish live here.
      if (SL.Planet) SL.Planet.set((this.world && this.world.planet) || 1);
      // Earth has no wreck: you came by ship, and there is a town instead.
      // Decided before anything asks the sea floor its height, because the
      // crater the wreck lies in is part of that height - set it late and the
      // floor is shaped for the last planet's answer, which on the way from
      // Earth to Vireth buried the wreck in undug sand.
      if (SL.Wreck) SL.Wreck.absent = !!(SL.Planet && SL.Planet.onEarth);
      SL.setSeed(this.seed);
      SL.Biomes.setSeed(this.seed);
      // One sampling pass builds both the spawn index and the chart.
      SL.Biomes.buildIndex();
      // Found before the terrain is built, so the sand under it is level.
      if (SL.LobsterCave) SL.LobsterCave.place();
      if (SL.Hollows) { SL.Hollows.game = this; SL.Hollows.place(this.seed); }
      this.teardownWorld();

      SL.World.buildLighting(this);
      SL.World.buildTerrain(this);
      if (SL.Wreck) SL.Wreck.build(this);
      if (SL.LobsterCave) SL.LobsterCave.build(this);
      if (SL.Hollows) SL.Hollows.build(this);
      if (SL.Volcano) SL.Volcano.build(this);
      SL.World.buildWaterSurface(this);
      if (!this.sky) SL.World.buildSky(this);
      const plants = SL.World.scatterFlora(this);
      if (SL.Treasure) SL.Treasure.build(this);
      // The last sea's animals are gone; forget which of them wore hats.
      if (SL.Hats) SL.Hats.worn.clear();
      // No scrap metal and no crystal on Earth: that is the alien sea's.
      if (!(SL.Planet && SL.Planet.onEarth)) {
        SL.World.scatterScrap(this);
        SL.World.scatterCrystals(this);
      }

      // The player and HUD survive world changes; only the ocean is rebuilt.
      if (!this.player) this.player = new SL.Player(this);
      if (!this.hud) this.hud = new SL.Hud(this);
      SL.Index.init(this);
      SL.Crafting.reset();
      SL.Index.reset();
      this.player.resetLoadout();
      if (SL.Mech) SL.Mech.setup(this);
      if (SL.Rocket) SL.Rocket.setup(this);
      if (SL.Computer) SL.Computer.setup(this);
      if (SL.Aquarium) SL.Aquarium.setup(this);
      if (SL.People) { SL.People.reset(); SL.People.game = this; }
      if (SL.Earth && SL.Planet && SL.Planet.onEarth) SL.Earth.enter(this, true);

      SL.World.spawnCreatures(this);
      this.detachFish();
      // The rustjaws' tunnels, round wherever they were placed - then, on
      // Legion, the Wormstalker that lives in them.
      if (SL.Burrows) {
        SL.Burrows.reset();
        SL.Burrows.settle(this);
        this.spawnWormstalker();
      }
      // The caves the rustjaws live in, and what lives in them with them.
      if (SL.Hollows) SL.Hollows.populate(this);
      this.spawnLavaJaws();
      if (SL.War) SL.War.reset(this);
      // Last of all, so it draws nothing the rest of the world was seeded with.
      if (SL.OctoCoral) SL.OctoCoral.place(this);

      this.stats = {
        plants,
        fish: this.fish.length,
        stalkers: this.stalkers.length,
        scrap: this.scrap.length,
        ms: Math.round(performance.now() - started)
      };
      console.log('[Rustjaw Legion] ocean generated in ' + this.stats.ms + 'ms:',
        this.stats.fish + ' fish,', this.stats.stalkers + ' stalkers,',
        this.stats.scrap + ' scrap,', plants + ' plants');
    }

    /**
     * Takes every fish out of the scene. They are put back, a few at a time,
     * as they come near enough to see (see the fish loop in update).
     *
     * The renderer walks the whole scene every frame working out where every
     * object is - visible or not - and with tens of thousands of fish, each
     * several meshes, that walk was costing more than drawing the picture.
     * Done in one sweep, not one removal at a time, which would be slow.
     */
    detachFish() {
      const fishObjects = new Set(this.fish.map((f) => f.object));
      const kids = this.worldGroup.children;
      this.worldGroup.children = kids.filter((o) => !fishObjects.has(o));
      for (const o of fishObjects) o.parent = null;
      if (!this.fishLayer) {
        this.fishLayer = new THREE.Group();
        this.scene.add(this.fishLayer);
      }
    }

    /**
     * The fish near enough to be seen - a few hundred rather than the whole
     * sea's twenty thousand. Everything the diver does that can only reach a
     * few metres (bumping, cutting, scanning, the crosshair) looks here.
     */
    /**
     * How many of a species are alive, from a count taken at most every two
     * seconds - so the nests and the sharks keeping an eye on numbers do not
     * each go through the whole sea to find out.
     */
    countOf(speciesId) {
      const age = this.time - (this._censusAt || 0);
      if (!this._census || age < 0 || age > 2) {
        const c = this._census = {};
        for (const f of this.fish) if (!f.dead) c[f.species.id] = (c[f.species.id] || 0) + 1;
        this._censusAt = this.time;
      }
      return this._census[speciesId] || 0;
    }

    nearFish() {
      return this._nearFish && this.fishLayer ? this._nearFish : this.fish;
    }

    distanceToPlayer(position) {
      return this.player ? position.distanceTo(this.player.position) : 999;
    }

    /** Called from the first user gesture: starts audio and grabs the pointer. */
    enter() {
      this.audio.start();
      this.started = true;
      // A holiday greeting, once per visit.
      const hat = SL.Hats && SL.Hats.today();
      if (hat && !this._hatGreeted && SL.Hats.choice() === 'auto') {
        this._hatGreeted = true;
        const words = { newyear: 'Happy New Year!', santa: 'Merry Christmas!', valentine: "Happy Valentine's Day!",
          leprechaun: "Happy St Patrick's Day!", bunny: 'Happy Easter!', pumpkin: 'Happy Halloween!' };
        this.hud.toast((words[hat] || 'Happy holidays!') + ' Everything in the sea is wearing a hat.');
      }
      this.paused = false;
      this.fabricatorOpen = false;
      this.hud.setFabricatorOpen(false);
      this.indexOpen = false;
      SL.Index.setOpen(false);
      document.getElementById('pauseScreen').classList.remove('is-visible');

      if (this.lookMode !== 'pointerlock') { this.updateCursor(); return; }

      const lock = this.canvas.requestPointerLock();
      if (lock && typeof lock.catch === 'function') lock.catch(() => {});

      // If the lock has not engaged after asking, it is not going to - fall
      // back to drag-look rather than leaving the player unable to aim.
      //
      // Given a long rope deliberately. This changes how the game is played,
      // so it should only ever fire because the browser really will not hold
      // the cursor - not because the first frame of a world took a moment, and
      // never because the window happens not to have focus, which refuses the
      // lock every time and says nothing about whether it is available.
      clearTimeout(this._lockCheck);
      this._lockCheck = setTimeout(() => {
        if (document.pointerLockElement === this.canvas) return;
        if (!this.started || this.fabricatorOpen || this.indexOpen) return;
        if (!document.hasFocus()) return;
        this.useDragLook();
      }, 1800);

      this.updateCursor();
    }

    /**
     * Asks for the cursor back.
     *
     * Drag-look is a fallback, not a setting, and it used to be a one-way
     * door: nothing ever asked for the lock a second time, so a single refused
     * request - a slow first frame, an unfocused window - changed how the game
     * was played for the rest of the session. Every click in drag-look now has
     * another go. A click is a user gesture, which is exactly what the lock
     * wants; if it engages, `pointerlockchange` puts the mode back, and if it
     * does not, the drag that started with this click carries on as before.
     */
    retryMouseLook() {
      if (this.lookMode !== 'drag' || !this.started || this.paused) return;
      const lock = this.canvas.requestPointerLock();
      if (lock && typeof lock.catch === 'function') lock.catch(() => {});
    }

    useDragLook() {
      if (this.lookMode === 'drag') return;
      this.lookMode = 'drag';
      this.paused = false;
      document.getElementById('pauseScreen').classList.remove('is-visible');
      document.body.classList.add('is-drag-look');
      this.hud.showLookMode('drag');
      this.updateCursor();
    }

    /** The cursor is only free on the title card, the pause screen and the fabricator. */
    updateCursor() {
      const free = this.paused || !this.started || this.travelOpen;
      document.body.classList.toggle('is-cursor-free', free);
    }

    togglePause(paused) {
      this.setPaused(paused);
      const show = paused && this.started && !this.player.dead
        && !this.fabricatorOpen && !this.indexOpen && !this.completionOpen
        && !this.travelOpen;
      document.getElementById('pauseScreen').classList.toggle('is-visible', show);
      if (show) document.getElementById('pauseObjective').textContent = SL.Quest.summary();
      this.updateCursor();
    }

    /**
     * The world is finished. Nothing ends - this is a card you dismiss, and the
     * only lasting change is that the world can no longer be deleted.
     */
    showCompletion() {
      this.completionOpen = true;
      this.setPaused(true);
      document.getElementById('pauseScreen').classList.remove('is-visible');
      document.getElementById('completionScreen').classList.add('is-visible');
      this.updateCursor();
      this.audio.craft();
    }

    /** Vireth's Lava Jaw Eels: hunters of the hot places, placed after everything else. */
    spawnLavaJaws() {
      // Frostmere's Black Eyes: hunters, not scrap-hoarders, so they get no
      // burrows - they are placed after the rustjaws have been given theirs.
      if (SL.Planet && SL.Planet.onFrost) {
        this.spawnEels(SL.Species.byId.blackeye, { boulders: 10, kings: 6, abyss: 6, trench: 5, kelp: 4, farkelp: 3 });
        this.spawnEels(SL.Species.byId.eliteblackeye, { kings: 2, trench: 1, boulders: 1 });
        // Their enemies, the White Eyes, out on the open snow - and their leviathan.
        this.spawnEels(SL.Species.byId.whiteeye, { plateau: 9, shallows: 6, coldreef: 6, meadow: 5, coral: 4, crystal: 3 });
        this.spawnWhiteEyeLeviathan();
        this.spawnTempiathan(SL.Species.byId.frostback, 'abyss');
        // The Glacierjaw hunts over the Frozen Trench.
        this.spawnTempiathan(SL.Species.byId.glacierjaw, 'trench', 30);
        return;
      }
      // The Last World's Gigantaur, drifting over the deep between all three sides.
      if (SL.Planet && SL.Planet.onLast) {
        this.spawnTempiathan(SL.Species.byId.gigantaur, 'abyss', 30);
        this.spawnTempiathan(SL.Species.byId.prismback, 'plateau', 22);
        // The Emberfrost hunts the deep where the hot and cold sides meet.
        this.spawnTempiathan(SL.Species.byId.emberfrostlev, 'abyss', 30, (x, z) => {
          const w = SL.Planet.sideWeights(x, z); return w[1] > 0.2 && w[2] > 0.2;
        });
        return;
      }
      // Staqrust's gentle Greenback, out over the plateau.
      if (SL.Planet && SL.Planet.current === 1) {
        // It is thirty-four metres long: deep water over the plateau, or the abyss if there is none.
        this.spawnTempiathan(SL.Species.byId.greenback, 'plateau', 30);
        if (!this.stalkers.some((s) => s.species.id === 'greenback')) this.spawnTempiathan(SL.Species.byId.greenback, 'abyss', 30);
        // And the Yellow Fish Elites: big, and they bite back.
        this.spawnEels(SL.Species.byId.yellowelite, { shallows: 4, plateau: 3, coral: 2 });
        return;
      }
      // Earth's whales: the biggest animals there are, and gentle unless hit.
      if (SL.Planet && SL.Planet.onEarth) {
        this.spawnTempiathan(SL.Species.byId.bluewhale, 'abyss', 30);
        this.spawnTempiathan(SL.Species.byId.spermwhale, 'trench', 30);
        return;
      }
      if (!SL.Planet || !SL.Planet.onVireth) return;
      this.spawnTempiathan(SL.Species.byId.lavaback, 'abyss');
      this.spawnTempiathan(SL.Species.byId.cinderjaw, 'abyss', 30);
      this.spawnEels(SL.Species.byId.lavajaw, { vents: 8, abyss: 4, coral: 4 });
      this.spawnEels(SL.Species.byId.ashmouth, { plateau: 8, boulders: 5, kings: 3 });
    }

    /** The White Eye Leviathan, on the Snow Plateau - unless it was killed in this world. */
    spawnWhiteEyeLeviathan() {
      const S = SL.Species.byId.whiteeyelev, biome = SL.Biomes.byId.plateau;
      if (!S || !biome || (this.world && this.world.killed && this.world.killed[S.id])) return;
      for (let i = 0; i < 40; i++) {
        const pt = SL.Biomes.randomPointIn(biome);
        if (!pt) continue;
        const floor = SL.Biomes.floorHeightAt(pt.x, pt.z);
        if (floor > SL.WATER_LEVEL - 22) continue;
        const y = Math.min(floor + S.altitude, SL.WATER_LEVEL - 8);
        const lev = new SL.Stalker(this, S, pt.x, y, pt.z);
        lev.territory.set(pt.x, y, pt.z);
        lev.territoryRadius = 120;
        this.stalkers.push(lev);
        return;
      }
    }

    /**
     * A Tempiathan (the Lavaback on Vireth, the Frostback on Frostmere): a huge
     * slow whale that ignores you unless you hit it. Only scanning it is
     * needed, so it is not on the list of things to kill.
     */
    spawnTempiathan(S, biomeId, minDepth, where) {
      const biome = SL.Biomes.byId[biomeId];
      if (!S || !biome) return;
      for (let i = 0; i < 80; i++) {
        const pt = SL.Biomes.randomPointIn(biome);
        if (!pt) continue;
        // An extra test on the spot, tried first: past halfway, anywhere will do.
        if (where && i < 60 && !where(pt.x, pt.z)) continue;
        const floor = SL.Biomes.floorHeightAt(pt.x, pt.z);
        if (floor > SL.WATER_LEVEL - (minDepth || 35)) continue;
        const swim = (x, z) => Math.min(SL.Biomes.floorHeightAt(x, z) + SL.randRange(10, 22), SL.WATER_LEVEL - 9);
        const lev = new SL.Stalker(this, S, pt.x, swim(pt.x, pt.z), pt.z);
        lev.territory.set(pt.x, lev.position.y, pt.z);
        lev.territoryRadius = 160;
        // It cruises high in the water, not along the floor like a rustjaw.
        lev.newPatrolTarget = function () {
          const a = Math.random() * Math.PI * 2, d = SL.randRange(40, this.territoryRadius);
          const x = this.territory.x + Math.cos(a) * d, z = this.territory.z + Math.sin(a) * d;
          this.patrolTarget.set(x, swim(x, z), z);
        };
        lev.newPatrolTarget();
        this.stalkers.push(lev);
        return;
      }
    }

    /**
     * The first time a Tempiathan comes into view, say so: it is far too
     * strong to fight, and it does not need killing - only scanning.
     */
    warnTempiathans() {
      const p = this.player;
      if (!p || p.dead) return;
      const look = _look.set(0, 0, -1).applyQuaternion(this.camera.getWorldQuaternion(_lookQ));
      for (const lev of this.stalkers) {
        if (lev.warned || lev.dead || !(lev.species.tempiathan || lev.species.tooStrong)) continue;
        const to = _lookTo.subVectors(lev.position, p.position);
        const d = to.length();
        // Close enough to make out, and somewhere in front of you.
        if (d > lev.bodyLength * 3 + 30 || to.dot(look) < d * 0.55) continue;
        lev.warned = true;
        this.hud.notice('The ' + lev.species.name + ' - this one is too strong. You don\'t need to kill it: just scan it.', 6);
        this.audio.craft();
      }
    }

    /** Hunting eels, so many to each place. */
    spawnEels(species, plan) {
      if (!species) return;
      for (const id of Object.keys(plan)) {
        const biome = SL.Biomes.byId[id];
        if (!biome) continue;
        const n = plan[id];
        for (let i = 0; i < n; i++) {
          const pt = SL.Biomes.randomPointIn(biome);
          if (!pt) continue;
          const y = SL.Biomes.floorHeightAt(pt.x, pt.z) + 4;
          if (y > SL.WATER_LEVEL - 3) continue;
          const eel = new SL.Stalker(this, species, pt.x, y, pt.z);
          eel.territory.set(pt.x, y, pt.z);
          this.stalkers.push(eel);
        }
      }
    }

    spawnWormstalker() {
      const species = SL.Species.byId.wormstalker;
      if (!species || !SL.Wormstalker || !SL.Planet || !SL.Planet.onVireth) return;
      if (this.world && this.world.killed && this.world.killed.wormstalker) return;
      // At the warren with the most holes in the kelp.
      const warrens = SL.Burrows.warrens.filter((w) => SL.Biomes.biomeAt(w.x, w.z).id === 'kelp');
      const home = (warrens.length ? warrens : SL.Burrows.warrens)[0];
      if (!home) return;
      const worm = new SL.Wormstalker(this, species, home.x, home.z);
      this.megalodons.push(worm);
    }

    /** The Ember Lance has brought you back from Vireth: home to Earth, with the research. */
    returnFromVireth() {
      const research = {
        species: SL.Index.count, total: SL.Index.total,
        levs: SL.Quest.leviathansDown, levTotal: SL.Quest.leviathanTotal,
        fish: SL.Aquarium ? SL.Aquarium.names() : [],
        fisher: !!(SL.People && SL.People.joined)
      };
      this.hud.toast('Back on Earth - take your research to NAZA');
      this.goToEarth(research);
    }

    /** The ending: the rocket made it. */
    showHome() {
      this.completionOpen = true;
      this.setPaused(true);
      document.getElementById('pauseScreen').classList.remove('is-visible');
      const minutes = Math.round((this.worldTime || 0) / 60);
      const hours = Math.floor(minutes / 60);
      document.getElementById('homeStats').textContent =
        (hours ? hours + ' h ' + (minutes % 60) + ' min' : minutes + ' min') + ' in the water'
        + '  ·  ' + SL.Index.count + ' species catalogued'
        + '  ·  ' + SL.Quest.leviathansDown + ' leviathans killed';
      const fish = SL.Aquarium ? SL.Aquarium.names() : [];
      document.getElementById('homeFish').textContent = fish.length
        ? 'In the aquarium, home with you: ' + fish.join(', ')
        : 'You came home without any fish in the aquarium';
      document.getElementById('homeScreen').classList.add('is-visible');
      this.updateCursor();
      this.audio.craft();
    }

    /**
     * The sequel. NAZA takes your materials and builds a new ship, which
     * comes down on Vireth - a new world, with your gear, your aquarium and
     * none of your materials. Two screens: the build, and the crash.
     */
    toNasa() {
      document.getElementById('homeScreen').classList.remove('is-visible');
      this.completionOpen = false;
      this.goToEarth();
    }

    /** A world's name without the planet on the end. */
    baseName(world) {
      return ((world && world.name) || 'Untitled Reef').replace(/ · (Vireth|Earth|Frostmere|The Last World)$/, '');
    }

    /**
     * Home: Earth is its own world, with its own sea. You arrive in the town
     * with your gear, your materials and your aquarium. One Earth per world
     * you came home from: going again takes you back to the same one.
     */
    async goToEarth(research) {
      try {
        await this.goToEarthNow(research);
      } catch (e) {
        console.error(e);
        this.hud.toast('Could not reach Earth: ' + (e && e.message ? e.message : e));
      }
    }

    async goToEarthNow(research) {
      if (SL.Earth) SL.Earth.leave();
      const from = this.world;
      let world = from && from.earthId ? await SL.Saves.get(from.earthId) : null;
      if (!world) {
        world = SL.Saves.create(this.baseName(from) + ' · Earth');
        world.planet = 3;
        world.mode = (from && from.mode) || 'normal';
        world.difficulty = (from && from.difficulty) || 'medium';
      world.infinite = !!(from && from.infinite);
      world.fullDatabank = !!(from && from.fullDatabank);
        world.biome = 'Safe Shallows';
        if (from) from.earthId = world.id;
      }
      world.crafting = {
        inventory: Object.assign({}, SL.Crafting.inventory),
        stacks: Object.assign({}, SL.Crafting.stacks),
        built: Object.assign({}, SL.Crafting.built)
      };
      if (SL.Aquarium && SL.Aquarium.fish.length) world.aquarium = SL.Aquarium.capture();
      if (from && from.infinite) world.infinite = true;
      if (from && from.fullDatabank) world.fullDatabank = true;
      // What you did on Legion, for the newspaper.
      if (from && (from.planet || 1) === 1) {
        world.legion = { species: SL.Index.count, total: SL.Index.total,
          levs: SL.Quest.leviathansDown, levTotal: SL.Quest.leviathanTotal };
      }
      // Coming back from Vireth: everything you found there, for NAZA.
      if (research) { world.research = research; world.researchDone = false; }
      // Back from Frostmere: NAZA has one more planet for you.
      if (from && from.planet === 4) world.frostDone = true;
      // Arriving: in the town, at the start of the street.
      world.player = null;
      world.earth = null;
      if (from && from.planet !== 3) await this.saveWorld();
      await SL.Saves.put(world);
      this.enterWorld(world);
      this.hud.toast(world.frostDone && !(world.earth && world.earth.mission === 'last')
        ? 'Home on Earth. NAZA wants to see you - they have found one last planet'
        : 'Home on Earth. NAZA is at the end of the street - and someone is fishing off the pier');
    }

    /** The test flight is over, one way or another. */
    crashScreen() {
      this.setPaused(true);
      this.completionOpen = true;
      document.getElementById('pauseScreen').classList.remove('is-visible');
      this.nasaStep = 0;
      document.getElementById('nasaScreen').classList.add('is-visible');
      this.nasaNext();
      this.updateCursor();
    }

    /** The old two-screen version, kept for anything that still calls it. */
    nasaStory() {
      const screen = document.getElementById('nasaScreen');
      const title = document.getElementById('nasaTitle');
      const text = document.getElementById('nasaText');
      const button = document.getElementById('nasaButton');
      title.innerHTML = 'Back at <em>NAZA</em>';
      text.textContent = 'You hand NAZA everything you brought back, and they build you a new '
        + 'space ship - bigger, faster, and with a proper place for the aquarium. '
        + 'One short hop to test it. What could go wrong?';
      button.textContent = 'Launch';
      this.nasaStep = 0;
      screen.classList.add('is-visible');
      this.updateCursor();
    }

    nasaNext() {
      const title = document.getElementById('nasaTitle');
      const text = document.getElementById('nasaText');
      const button = document.getElementById('nasaButton');
      if (this.nasaStep === 0) {
        this.nasaStep = 1;
        this.audio.bite(0);
        title.innerHTML = 'Something went <em>wrong</em>';
        text.textContent = 'Warning lights, a lot of shaking, then a long way down. The new ship '
          + 'is lying on the floor of an ocean on a planet nobody has a name for yet - you call '
          + 'it Vireth. The water is violet. There are stalkers here too. But some of the fish '
          + 'from home, like the Glimmerfin, are nowhere to be seen.';
        button.textContent = 'Climb out';
        return;
      }
      document.getElementById('nasaScreen').classList.remove('is-visible');
      this.completionOpen = false;
      this.crashOnNewPlanet();
    }

    async crashOnNewPlanet() {
      try {
        await this.crashOnNewPlanetNow();
      } catch (e) {
        console.error(e);
        this.hud.toast('Could not reach Vireth: ' + (e && e.message ? e.message : e));
      }
    }

    async crashOnNewPlanetNow() {
      if (SL.Earth) SL.Earth.leave();
      // The world you leave keeps you in its wreck, for if you ever go back.
      if (SL.Wreck) { const s = SL.Wreck.spawnPoint(); this.player.position.copy(s.position); this.player.yaw = s.yaw; }
      const from = this.world;
      const world = SL.Saves.create(this.baseName(from) + ' · Vireth');
      world.planet = 2;
      world.mode = (from && from.mode) || 'normal';
      world.difficulty = (from && from.difficulty) || 'medium';
      world.infinite = !!(from && from.infinite);
      world.fullDatabank = !!(from && from.fullDatabank);
      // The Earth this trip set off from, for the flight back.
      world.earthId = from && from.planet === 3 ? from.id : (from && from.earthId) || null;
      // The fisherman, if you asked him along.
      if (SL.People && SL.People.joined) world.people = { stage: 'joined', coins: SL.People.coins, joined: true };
      world.biome = 'Safe Shallows';
      // Your gear came with you; your materials went into the ship.
      world.crafting = { inventory: {}, stacks: {}, built: Object.assign({}, SL.Crafting.built) };
      world.aquarium = SL.Aquarium && SL.Aquarium.fish.length ? { fish: SL.Aquarium.fish.slice(), net: [] } : null;
      await this.saveWorld();
      await SL.Saves.put(world);
      this.enterWorld(world);
      this.hud.toast('You crashed on Vireth');
    }

    /** Off to Frostmere, the cold planet: a new world there, with your gear and aquarium. */
    async goToFrost() {
      try {
        if (SL.Earth) SL.Earth.leave();
        if (SL.Wreck) { const sp = SL.Wreck.spawnPoint(); this.player.position.copy(sp.position); this.player.yaw = sp.yaw; }
        const from = this.world;
        const world = SL.Saves.create(this.baseName(from) + ' · Frostmere');
        world.planet = 4;
        world.mode = (from && from.mode) || 'normal';
        world.difficulty = (from && from.difficulty) || 'medium';
      world.infinite = !!(from && from.infinite);
      world.fullDatabank = !!(from && from.fullDatabank);
        world.earthId = from && from.planet === 3 ? from.id : (from && from.earthId) || null;
        // The fisherman stays on Earth: he does not like the cold.
        world.biome = 'Frost Shallows';
        world.crafting = { inventory: {}, stacks: {}, built: Object.assign({}, SL.Crafting.built) };
        world.aquarium = SL.Aquarium && SL.Aquarium.fish.length ? { fish: SL.Aquarium.fish.slice(), net: [] } : null;
        await this.saveWorld();
        await SL.Saves.put(world);
        this.enterWorld(world);
        this.hud.toast('You landed on Frostmere. The water is freezing');
      } catch (e) {
        console.error(e);
        this.hud.toast('Could not reach Frostmere: ' + (e && e.message ? e.message : e));
      }
    }

    /** Off to The Last World: three planets in one. A new world there, with your gear and aquarium. */
    async goToLast() {
      try {
        if (SL.Earth) SL.Earth.leave();
        if (SL.Wreck) { const sp = SL.Wreck.spawnPoint(); this.player.position.copy(sp.position); this.player.yaw = sp.yaw; }
        const from = this.world;
        const world = SL.Saves.create(this.baseName(from) + ' · The Last World');
        world.planet = 5;
        world.mode = (from && from.mode) || 'normal';
        world.difficulty = (from && from.difficulty) || 'medium';
        world.infinite = !!(from && from.infinite);
      world.fullDatabank = !!(from && from.fullDatabank);
        world.earthId = from && from.planet === 3 ? from.id : (from && from.earthId) || null;
        world.biome = 'Safe Shallows';
        world.crafting = { inventory: {}, stacks: {}, built: Object.assign({}, SL.Crafting.built) };
        world.aquarium = SL.Aquarium && SL.Aquarium.fish.length ? { fish: SL.Aquarium.fish.slice(), net: [] } : null;
        await this.saveWorld();
        await SL.Saves.put(world);
        this.enterWorld(world);
        this.hud.toast('You landed on The Last World. One side burns, one side freezes');
      } catch (e) {
        console.error(e);
        this.hud.toast('Could not reach The Last World: ' + (e && e.message ? e.message : e));
      }
    }

    closeHome(andLeave) {
      this.completionOpen = false;
      document.getElementById('homeScreen').classList.remove('is-visible');
      if (andLeave) this.quitToMenu();
      else this.enter();
    }

    closeCompletion(andLeave) {
      this.completionOpen = false;
      document.getElementById('completionScreen').classList.remove('is-visible');
      if (andLeave) this.quitToMenu();
      else this.enter();
    }

    /** Writes the current run into its world record. Never blocks the game. */
    saveWorld(options) {
      if (!this.world || !this.player) return Promise.resolve(false);

      SL.Saves.capture(this.world, this);
      const saved = SL.Saves.put(this.world);

      if (options && options.announce) {
        saved.then((ok) => this.hud.toast(ok ? 'World saved' : 'Could not save'));
      }
      return saved;
    }

    /** Generates `world`'s ocean and drops the diver back into it. */
    enterWorld(world) {
      if (SL.Split) SL.Split.reset(this);
      this.world = world;
      // The aquarium is a game of its own: no sea, no diver.
      if (world.mode === 'aquarium' && SL.Tycoon) { SL.Tycoon.start(this, world); return; }
      this.mode = world.mode || 'normal';
      this.difficulty = world.difficulty || 'medium';
      this.completionOpen = false;
      this.travelOpen = false;
      document.getElementById('travelScreen').classList.remove('is-visible');
      document.getElementById('completionScreen').classList.remove('is-visible');
      this.build(world.seed);
      SL.Saves.restore(world, this);
      // What the rest of the journey scanned, loaded now rather than the
      // first time the databank is opened.
      SL.Index.gatherPast();
      // Infinite materials are a creative world's, switched on at the ship's computer.
      SL.Crafting.infinite = !!(world.infinite && this.mode === 'creative');
      // A full databank, filled at the ship's computer, follows you to every planet.
      if (world.fullDatabank && this.mode === 'creative' && SL.Index.fillAll) SL.Index.fillAll();
      this.hud.refreshFabricator();
      this.hud.setWorldName(world.name);
      this.enter();
    }

    /** Saves and returns to the world list. */
    async quitToMenu() {
      // Leaving while dead: wake up first, or the death screen stays over the
      // world list and nothing on it can be clicked.
      if (this.player && this.player.dead) this.player.respawn();
      if (SL.Split) SL.Split.reset(this);
      await this.saveWorld();
      this.started = false;
      this.setPaused(true);
      document.getElementById('pauseScreen').classList.remove('is-visible');
      this.hud.setFabricatorOpen(false);
      this.fabricatorOpen = false;
      await SL.Menu.open(this);
    }

    setPaused(paused) {
      this.paused = paused;
      if (paused && document.pointerLockElement === this.canvas) document.exitPointerLock();
      this.updateCursor();
    }

    /** The databank is a reading screen, so it pauses like the fabricator. */
    toggleIndex() {
      if (!this.started || this.player.dead) return;
      this.indexOpen = !this.indexOpen;
      SL.Index.setOpen(this.indexOpen);
      this.setPaused(this.indexOpen);
      this.audio.click();
      if (!this.indexOpen) this.enter();
    }

    toggleFabricator() {
      if (!this.started || this.player.dead) return;
      this.fabricatorOpen = !this.fabricatorOpen;
      this.hud.setFabricatorOpen(this.fabricatorOpen);
      this.setPaused(this.fabricatorOpen);
      this.audio.click();
      if (!this.fabricatorOpen) this.enter();
    }

    update(dt) {
      this.time += dt;
      if (SL.Light) SL.Light.update(dt);

      // The diver only ticks while actually playing - this is what stops air
      // draining behind the title card and the pause screen.
      if (!this.paused) {
        this.player.update(dt, this.input);
        if (SL.Split && SL.Split.on) SL.Split.update(dt);
        if (SL.Taxi) SL.Taxi.update(this, dt);
        if (SL.Treasure) SL.Treasure.update(this, dt);
        if (SL.Mech) SL.Mech.update(dt);
        if (SL.Rocket) SL.Rocket.update(dt);
        if (SL.Aquarium) SL.Aquarium.update(dt);
        if (SL.Earth) SL.Earth.update(dt);
        if (SL.People) SL.People.update(dt);
        if (SL.Poison) SL.Poison.update(dt);
        // Spent lures go out.
        if (this.lures && this.lures.length) {
          this.lures = this.lures.filter((l) => {
            if (l.until > this.time) { l.mesh.scale.setScalar(1 + Math.sin(this.time * 5) * 0.2); return true; }
            if (l.mesh.parent) l.mesh.parent.remove(l.mesh);
            return false;
          });
        }
        this.worldTime += dt;

        this.autosaveTimer = (this.autosaveTimer || 0) - dt;
        if (this.autosaveTimer <= 0) { this.autosaveTimer = 25; this.saveWorld(); }
      }

      const playerPos = this.player.position;

      // Creatures past the fog are neither drawn nor stepped at full rate, in
      // three tiers rather than two.
      //
      // Two tiers was fine on a smaller map. The world is now 2,400 m across
      // and carries most of its fish somewhere you are not, so the outer tier
      // exists to stop the frame cost growing with the map: the far majority
      // are stepped once every sixteen frames with a correspondingly longer
      // step, which is invisible at 140 m and costs a sixteenth of the work.
      // Everything close enough to be drawn, collected as it is stepped: the
      // separation pass below runs over these and nothing else, because a
      // school smearing through itself two hundred metres away in the fog is
      // not a problem anybody has.
      const crowd = this._crowd || (this._crowd = []);
      crowd.length = 0;

      const layer = this.fishLayer;
      const nearList = this._nearFish || (this._nearFish = []);
      nearList.length = 0;
      for (const fish of this.fish) {
        const d2 = fish.position.distanceToSquared(playerPos);
        const near = d2 <= NEAR_DISTANCE_SQ;
        // In the scene only while near enough to be seen.
        const obj = fish.object;
        if (layer && !fish.dead) {
          if (near) { if (obj.parent !== layer) layer.add(obj); }
          else if (obj.parent) obj.parent.remove(obj);
        }
        obj.visible = near;
        // Close enough for the expensive parts of avoidance to be worth doing:
        // the middle tier rather than the near one, so nothing pops out of a
        // rock as you swim up to it.
        fish.inSight = d2 <= MID_DISTANCE_SQ;

        if (near || fish.dead) {
          fish.update(dt);
          if (near && !fish.dead) { crowd.push(fish); nearList.push(fish); }
          continue;
        }

        if (d2 <= MID_DISTANCE_SQ) {
          if ((this.frame & 3) !== 0) continue;
          fish.update(dt * 4);
        } else if (d2 <= FAR_DISTANCE_SQ) {
          if ((this.frame & 15) !== 0) continue;
          // Capped, because a long step and a fast fish is how something ends
          // up on the wrong side of a seamount.
          fish.update(Math.min(dt * 16, 0.4));
        }
        // Further still, it waits where it is until you come within 300 m:
        // a fish idling in its territory far past the fog looks exactly like
        // one swimming about in it.
      }

      // Stalkers always think - one hunting you from out in the murk is the point.
      for (const stalker of this.stalkers) {
        stalker.object.visible = !stalker.underground
          && stalker.position.distanceToSquared(playerPos) < (stalker.species.leviathan ? 9 : 1.8) * CULL_DISTANCE * CULL_DISTANCE;
        stalker.update(dt);
      }

      // The apexes are visible from much further off, being the size they are,
      // and they keep running their standoff whether or not anyone is watching.
      for (const king of this.kings) {
        king.object.visible = king.position.distanceToSquared(playerPos) < 9 * CULL_DISTANCE * CULL_DISTANCE;
        king.update(dt);
      }
      for (const whale of this.whales) {
        whale.object.visible = whale.position.distanceToSquared(playerPos) < 16 * CULL_DISTANCE * CULL_DISTANCE;
        whale.update(dt);
      }
      for (const puffer of this.puffers) {
        puffer.object.visible = puffer.position.distanceToSquared(playerPos) < 6 * CULL_DISTANCE * CULL_DISTANCE;
        puffer.update(dt);
      }
      for (const lev of this.kelperLevs) {
        lev.object.visible = lev.position.distanceToSquared(playerPos) < 9 * CULL_DISTANCE * CULL_DISTANCE;
        lev.update(dt);
      }

      // The glow one carries a light that reaches ninety metres, so it stays
      // drawn well past the range anything else would be culled at - being
      // visible from a long way off in the dark is the entire animal.
      for (const lev of this.glowLevs) {
        lev.object.visible = lev.position.distanceToSquared(playerPos) < 25 * CULL_DISTANCE * CULL_DISTANCE;
        lev.update(dt);
      }

      for (const lev of this.diamondLevs) {
        lev.object.visible = lev.position.distanceToSquared(playerPos) < 9 * CULL_DISTANCE * CULL_DISTANCE;
        lev.update(dt);
      }

      for (const lev of this.seahorseLevs) {
        lev.object.visible = lev.position.distanceToSquared(playerPos) < 9 * CULL_DISTANCE * CULL_DISTANCE;
        lev.update(dt);
      }

      for (const lev of this.megalodons) {
        lev.object.visible = !lev.underground && lev.position.distanceToSquared(playerPos) < 9 * CULL_DISTANCE * CULL_DISTANCE;
        lev.update(dt);
      }

      if (SL.Wreck) SL.Wreck.update(dt);
      if (SL.Hollows) SL.Hollows.update(dt);
      if (SL.War) SL.War.update(dt);
      this.warnTempiathans();
      if (SL.OctoCoral) SL.OctoCoral.update(dt);
      if (SL.Volcano) SL.Volcano.update(dt);

      // Jellies are small and slow, so they are culled like the crabs.
      for (const jelly of this.jellies) {
        const near = jelly.position.distanceToSquared(playerPos) <= NEAR_DISTANCE_SQ;
        // The leviathan is seen from as far as any other leviathan.
        jelly.object.visible = jelly.species.leviathan
          ? jelly.position.distanceToSquared(playerPos) < 9 * CULL_DISTANCE * CULL_DISTANCE
          : near;
        if (near || jelly.dead) jelly.update(dt);
        else if ((this.frame & 3) === 0) jelly.update(dt * 4);
      }

      // The forest keeps a thief or two in it whether or not the leviathan
      // that commands them is still alive, because the species has to stay
      // catalogue-able after you have killed the thing the objective told you
      // to kill.
      // Kelpers belong to Legion's far forest.
      if (SL.Kelpers && !(SL.Planet && (SL.Planet.onEarth || SL.Planet.onVireth || SL.Planet.onFrost || SL.Planet.onLast))) SL.Kelpers.tick(this, dt);
      if (SL.Frost) SL.Frost.tick(this, dt);
      if (SL.Crafting.infinite) SL.Crafting.topUp();

      // Sharks always think, the same way stalkers do: a hunt that only runs
      // when you are watching is not a population, it is a cutscene.
      for (const shark of this.sharks) {
        shark.object.visible = shark.position.distanceToSquared(playerPos) < 6 * CULL_DISTANCE * CULL_DISTANCE;
        shark.update(dt);
      }

      // Kelpers exist to reach you, so they always think - and they remove
      // themselves the moment they get away, hence the backwards walk.
      for (let i = this.kelpers.length - 1; i >= 0; i--) {
        const kelper = this.kelpers[i];
        kelper.object.visible = kelper.position.distanceToSquared(playerPos) < 4 * CULL_DISTANCE * CULL_DISTANCE;
        kelper.update(dt);
      }

      // The islander walks the one island in the world; there are never more
      // than a couple and they are worth seeing from a long way off.
      for (const carni of this.carnis) {
        carni.object.visible = carni.position.distanceToSquared(playerPos) < 6 * CULL_DISTANCE * CULL_DISTANCE;
        carni.update(dt);
      }
      for (const carni of this.carniLevs) {
        carni.object.visible = carni.position.distanceToSquared(playerPos) < 12 * CULL_DISTANCE * CULL_DISTANCE;
        carni.update(dt);
      }

      // Crabs are small and low to the floor, so they are culled like fish.
      for (const crab of this.crabers) {
        const near = crab.position.distanceToSquared(playerPos) <= NEAR_DISTANCE_SQ;
        crab.object.visible = near;
        if (near || crab.dead) crab.update(dt);
        else if ((this.frame & 3) === 0) crab.update(dt * 4);
      }

      // Nothing goes through anything else. Run after every creature has had
      // its step, so a fish cannot finish its frame inside another one or
      // inside the diver.
      for (const stalker of this.stalkers) {
        if (!stalker.dead && stalker.position.distanceToSquared(playerPos) <= NEAR_DISTANCE_SQ) {
          crowd.push(stalker);
        }
      }
      for (const shark of this.sharks) {
        if (!shark.dead && shark.position.distanceToSquared(playerPos) <= NEAR_DISTANCE_SQ) {
          crowd.push(shark);
        }
      }
      SL.Crowd.separate(this, crowd);

      // The pet is always beside you, so it is never culled.
      for (const pet of this.pets) pet.update(dt);
      SL.Pet.update(this, dt);
      if (SL.Chime) SL.Chime.update(this, dt);

      for (let i = this.scrap.length - 1; i >= 0; i--) this.scrap[i].update(dt);
      for (let i = this.pickups.length - 1; i >= 0; i--) this.pickups[i].update(dt);

      // The drop marker clears itself once you have been back to it - but you
      // have to have LEFT first, which is the whole of this little state
      // machine. You die on top of your own drop, so a plain "am I near it"
      // test wiped the marker on the very next frame, before the corpse had
      // finished sinking.
      if (this.deathDrop) {
        const far = this.player.position.distanceToSquared(this.deathDrop) >= 36;
        if (far && !this.player.dead) this.deathDropArmed = true;
        else if (!far && this.deathDropArmed) { this.deathDrop = null; this.deathDropArmed = false; }
      }
      for (let i = this.crystals.length - 1; i >= 0; i--) this.crystals[i].update(dt);
      for (const beacon of this.beacons) beacon.update(dt);
      // Nests tick everywhere, not just where you are looking - a species
      // getting wiped out at one end of the map has to be able to recover at
      // the other.
      for (const nest of this.nests) nest.update(dt);
      for (let i = this.vines.length - 1; i >= 0; i--) this.vines[i].update(dt);
      for (let i = this.bubbles.length - 1; i >= 0; i--) this.bubbles[i].update(dt);

      this.scrapTimer -= dt;
      if (this.scrapTimer <= 0) { this.scrapTimer = 20; if (!(SL.Planet && SL.Planet.onEarth)) SL.World.replenishScrap(this); }

      SL.World.updateWater(this, dt);
      SL.World.updateAmbience(this, dt);
      this.hud.update(dt);

      // A death is worth recording the moment it happens.
      if (this.player.dead && !this._deathSaved) {
        this._deathSaved = true;
        if (this.world) this.world.deaths = (this.world.deaths || 0) + 1;
        this.saveWorld();
      } else if (!this.player.dead) {
        this._deathSaved = false;
      }
    }

    loop(now) {
      requestAnimationFrame((t) => this.loop(t));

      const dt = Math.min((now - (this.lastFrame || now)) / 1000, 0.05);
      this.lastFrame = now;
      this.frame = (this.frame || 0) + 1;
      this.measurePerformance(dt);
      if (SL.Tycoon && SL.Tycoon.active) { SL.Tycoon.frame(dt); return; }

      // Paused means everything: the fish, the leviathans, the water and the
      // light all hold still until you come back. (Behind the title screen,
      // before a game starts, the sea still moves.)
      if (dt > 0 && !(this.paused && this.started)) this.update(dt);
      if (SL.Split && SL.Split.on) SL.Split.render();
      else if (SL.Graphics) SL.Graphics.render(this);
      else this.renderer.render(this.scene, this.camera);
    }

    /**
     * Watches the frame rate and drops resolution once if the machine cannot
     * hold the target. Resolution is never raised again, so this settles rather
     * than oscillating.
     */
    measurePerformance(dt) {
      if (dt <= 0) return;
      this.frameTimes.push(dt);
      if (this.frameTimes.length < 90) return;

      const average = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
      this.fps = Math.round(1 / average);
      this.frameTimes.length = 0;

      if (this.fps < TARGET_FPS && this.pixelRatio > 0.75) {
        this.pixelRatio = this.fps < 30 ? 0.75 : 1;
        this.renderer.setPixelRatio(this.pixelRatio);
        this.renderer.setSize(window.innerWidth, window.innerHeight);
      }
    }

    resize() {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(this.pixelRatio);
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
  }

  // ---------------------------------------------------------------------------
  // Bootstrap
  // ---------------------------------------------------------------------------

  /**
   * Cheat codes, typed anywhere during play. Only the last few letters pressed
   * are kept, so they never interfere with the movement keys.
   */
  const CHEATS = {
    // Everything unlocked, stocked, and nothing can touch you.
    sus(game) {
      SL.Crafting.unlockAll(game);
      game.hud.toast('CHEAT — all gear, infinite health and air, and fast');
      game.hud.refreshFabricator();
    },
    // Put the two leviathans on each other and pull up a seat.
    sandwich(game) {
      SL.forceClash(game);
    },
    // A candle that burns underwater, in exactly one place.
    candle(game) {
      const on = game.player.toggleCandle();
      game.hud.toast(on
        ? 'CHEAT — hacked candle lit. It only burns in the Deep Trench'
        : 'CHEAT — candle out');
    },
    // A finished mech beside you, charged and full of air, with you in it.
    mechstalker(game) {
      if (SL.Earth && SL.Earth.active) { game.hud.toast('CHEAT — no mech on Earth: go back down first'); return; }
      if (!SL.Mech || !SL.Mech.cheat(game.player)) return;
      game.hud.toast('CHEAT — mech ready: battery 100%, air 500s');
    },
    // Straight to the little Earth town, to walk it and try NAZA.
    earthsus(game) {
      if (SL.Planet && SL.Planet.onEarth) { game.hud.toast('CHEAT — you are already on Earth'); return; }
      if (SL.Rocket && SL.Rocket.flying) return;
      ['homeScreen', 'completionScreen', 'nasaScreen'].forEach((id) => document.getElementById(id).classList.remove('is-visible'));
      game.completionOpen = false;
      game.hud.toast('CHEAT — going home to Earth');
      game.goToEarth();
    },
    // Crash straight onto Vireth: a new Vireth world, with your gear and aquarium.
    virethsus(game) {
      if (SL.Rocket && SL.Rocket.flying) return;
      ['homeScreen', 'completionScreen', 'nasaScreen'].forEach((id) => document.getElementById(id).classList.remove('is-visible'));
      game.completionOpen = false;
      game.hud.toast('CHEAT — crashing on Vireth');
      game.crashOnNewPlanet();
    },
    // Off to Frostmere, the cold planet.
    frostsus(game) {
      if (SL.Rocket && SL.Rocket.flying) return;
      if (SL.Planet && SL.Planet.onFrost) { game.hud.toast('CHEAT — you are already on Frostmere'); return; }
      ['homeScreen', 'completionScreen', 'nasaScreen'].forEach((id) => document.getElementById(id).classList.remove('is-visible'));
      game.completionOpen = false;
      game.hud.toast('CHEAT — flying to Frostmere');
      game.goToFrost();
    },
    // Off to The Last World.
    lastsus(game) {
      if (SL.Rocket && SL.Rocket.flying) return;
      if (SL.Planet && SL.Planet.onLast) { game.hud.toast('CHEAT — you are already on The Last World'); return; }
      ['homeScreen', 'completionScreen', 'nasaScreen'].forEach((id) => document.getElementById(id).classList.remove('is-visible'));
      game.completionOpen = false;
      game.hud.toast('CHEAT — flying to The Last World');
      game.goToLast();
    },
    // Straight to the end: back to Earth from Vireth with your research.
    endingsus(game) {
      ['homeScreen', 'completionScreen', 'nasaScreen'].forEach((id) => document.getElementById(id).classList.remove('is-visible'));
      game.completionOpen = false;
      game.hud.toast('CHEAT — flying home with your research');
      game.returnFromVireth();
    },
    // Write a place, go to it.
    teletransportsus(game) {
      if (SL.Travel) SL.Travel.open(game);
    },
    // The stalker you would otherwise have to fill the databank for.
    tame(game) {
      game.petDismissed = false;
      if (game.pets.length) {
        game.hud.toast('CHEAT — your stalker is already with you');
        return;
      }
      game.petRespawn = 0;
      SL.Pet.spawn(game);
      game.hud.toast('CHEAT — a stalker has bonded to you');
    },
    // And the undo, for when you would rather dive alone. It stays gone until
    // you type `tame` again - including across a save, and including the
    // databank award, which would otherwise hand it straight back.
    untame(game) {
      const had = SL.Pet.dismiss(game);
      game.hud.toast(had
        ? 'CHEAT — your stalker has gone'
        : 'CHEAT — no stalker will bond to you');
    }
  };

  const CHEAT_CODES = Object.keys(CHEATS);

  /**
   * Feeds a keystroke to the cheat buffer and reports what it meant.
   *
   * The buffer only ever holds the longest tail that could still grow into a
   * code, which is what lets the caller tell a letter typed mid-cheat from an
   * ordinary keypress: 'sandwich' contains i, h, c and b, all of which are
   * bound to actions, so typing it would otherwise open the databank and spend
   * a medkit on the way past.
   *
   * Returns 'fired', 'prefix' (mid-code, so swallow the key) or 'none'.
   */
  function checkCheat(game, key) {
    if (!game.started) return 'none';
    // Cheats are off for players. They only work in a developer's copy (the
    // page opened with ?dev, or the rustjaw.dev setting) - in a creative world
    // the ship's computer does the useful parts of them instead.
    if (!SL.devMode) return 'none';
    // A space in the middle of a code ("vireth sus") is ignored, not a reset.
    if (key === ' ') return 'none';

    const buffer = (game.cheatBuffer || '') + key;

    let live = '';
    for (let i = 0; i < buffer.length; i++) {
      const tail = buffer.slice(i);
      if (CHEAT_CODES.some((code) => code.startsWith(tail))) { live = tail; break; }
    }
    game.cheatBuffer = live;

    if (CHEATS[live]) {
      game.cheatBuffer = '';
      game.audio.cheat();
      CHEATS[live](game);
      return 'fired';
    }

    // One letter is not a code yet: E, T and the rest still do their jobs, or
    // the start of every code would be a dead key. From the second letter on,
    // the key belongs to the code.
    if (live.length === 1) return 'start';
    return live ? 'prefix' : 'none';
  }

  function bindInput(game) {
    const KEYS = {
      KeyW: 'forward', KeyS: 'back', KeyA: 'left', KeyD: 'right',
      ArrowUp: 'forward', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right',
      Space: 'up', ControlLeft: 'down', KeyC: 'down', ShiftLeft: 'sprint',
      KeyX: 'scan', KeyQ: 'fire', KeyR: 'refill'
    };

    // Any keypress or click is a gesture, and a gesture is permission to make
    // noise - so every one of them is a chance to wake an audio context the
    // browser suspended behind our back.
    for (const gesture of ['pointerdown', 'keydown', 'touchstart']) {
      window.addEventListener(gesture, () => {
        if (game.started) game.audio.start();
      }, { capture: true, passive: true });
    }

    // Coming back to the tab is the single most likely moment to find the
    // sound switched off, because backgrounding it is what switched it off.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && game.started) game.audio.start();
    });

    window.addEventListener('keydown', (e) => {
      if (SL.Tycoon && SL.Tycoon.active) return;
      if (SL.Split && !game.travelOpen && SL.Split.key(e, true)) return;
      // While the teleport box is open the keyboard belongs to its text field:
      // no movement keys, no hotkeys, and no feeding the cheat buffer letters
      // that are part of a place name.
      if (game.travelOpen) {
        if (e.code === 'Escape') SL.Travel.close(game);
        return;
      }

      if (KEYS[e.code] !== undefined) { game.input[KEYS[e.code]] = true; e.preventDefault(); }
      const cheat = (e.key && e.key.length === 1)
        ? checkCheat(game, e.key.toLowerCase())
        : 'none';

      // A letter part-way through a cheat code belongs to the code, not to
      // whatever it is normally bound to. The first letter still counts as a
      // key - except V, which spends a repel charge: that waits a moment to
      // see whether "virethsus" is being typed, and only fires if it is not.
      if (game.pendingKey) {
        // The key after a held letter: unless it carried on into a code, the
        // letter was just that letter.
        const held = game.pendingKey;
        clearTimeout(held.timer);
        game.pendingKey = null;
        if (!(game.cheatBuffer || '').startsWith(held.letter) || (game.cheatBuffer || '').length < 2) {
          if (cheat !== 'fired') held.run();
        }
      }
      const HELD = {
        KeyV: () => game.player.useRepel(),
        // F starts "frostsus", so the flashlight waits a moment too.
        KeyF: () => game.player.toggleFlashlight(),
        KeyM: () => { game.audio.setMuted(!game.audio.muted); game.hud.showMuted(game.audio.muted); }
      };
      if (cheat === 'start' && HELD[e.code]) {
        const letter = e.key.toLowerCase();
        const run = HELD[e.code];
        game.pendingKey = { letter, run, timer: setTimeout(() => {
          game.pendingKey = null;
          if (game.cheatBuffer === letter) { game.cheatBuffer = ''; run(); }
        }, 260) };
      } else if (cheat === 'none' || cheat === 'start') {
        switch (e.code) {
          case 'KeyE': game.player.interact(); break;
          case 'KeyF': game.player.toggleFlashlight(); break;
          case 'KeyH': game.player.useMedkit(); break;
          case 'KeyG': game.player.dropBeacon(); break;
          case 'KeyB': game.player.throwBait(); break;
          case 'KeyV': game.player.useRepel(); break;
          case 'KeyL': game.player.useLure(); break;
          case 'KeyT': if (SL.Mech) SL.Mech.toggleRope(game.player); break;
          case 'KeyZ': if (SL.People) SL.People.whistle(); break;
          case 'KeyI':
            e.preventDefault();
            game.toggleIndex();
            break;
          case 'KeyR': if (game.player.dead) game.player.respawn(); break;
          case 'KeyM':
            game.audio.setMuted(!game.audio.muted);
            game.hud.showMuted(game.audio.muted);
            break;
        }
      }

      switch (e.code) {
        case 'Tab':
          e.preventDefault();
          game.toggleFabricator();
          break;
        case 'Escape':
          // Esc always pauses and hands the cursor back, in either look mode.
          // Browsers release pointer lock on Esc themselves, but doing it here
          // too means pausing never depends on that happening.
          if (game.started && !game.fabricatorOpen && !game.paused) game.togglePause(true);
          break;
      }
    });

    window.addEventListener('keyup', (e) => {
      if (SL.Split && SL.Split.key(e, false)) return;
      if (KEYS[e.code] !== undefined) { game.input[KEYS[e.code]] = false; e.preventDefault(); }
    });

    // Losing focus should not leave the diver swimming into the dark.
    window.addEventListener('blur', () => {
      for (const key of Object.keys(game.input)) game.input[key] = false;
    });

    // --- Looking around -------------------------------------------------------
    //
    // With pointer lock the cursor is captured and every mousemove is a raw
    // delta. Without it the cursor stays on screen, so looking is done by
    // dragging - and a click that did not drag is still a knife swing.

    let dragging = false;
    let dragDistance = 0;

    const isLocked = () => document.pointerLockElement === game.canvas;

    document.addEventListener('mousemove', (e) => {
      if (game.paused) return;

      if (isLocked()) {
        game.player.look(e.movementX, e.movementY);
      } else if (dragging && game.lookMode === 'drag') {
        const dx = e.movementX || 0;
        const dy = e.movementY || 0;
        dragDistance += Math.abs(dx) + Math.abs(dy);
        game.player.look(dx, dy);
      }
    });

    game.canvas.addEventListener('mousedown', (e) => {
      if (!game.started || game.paused) return;

      if (isLocked()) {
        if (e.button === 0) {
          // In the mech the button is the laser, held down to keep firing.
          if (SL.Mech && SL.Mech.piloting) game.input.fire = true;
          else game.player.swing();
        }
        return;
      }

      if (game.lookMode === 'drag') {
        dragging = true;
        dragDistance = 0;
        game.retryMouseLook();
        e.preventDefault();
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0 && isLocked()) game.input.fire = false;
      if (!dragging) return;
      dragging = false;
      // A press that barely moved was aimed at something, not a look.
      if (e.button === 0 && dragDistance < 6 && !game.paused) game.player.swing();
    });

    // Right-drag should not open the context menu mid-look.
    game.canvas.addEventListener('contextmenu', (e) => {
      if (game.lookMode === 'drag' && game.started) e.preventDefault();
    });

    document.addEventListener('pointerlockchange', () => {
      const locked = isLocked();
      document.body.classList.toggle('is-paused', !locked && game.started);

      if (locked) {
        clearTimeout(game._lockCheck);
        // The click that won the lock back was asking for the cursor, not
        // swinging at anything.
        dragging = false;
        game.lookMode = 'pointerlock';
        document.body.classList.remove('is-drag-look');
        game.paused = false;
        document.getElementById('pauseScreen').classList.remove('is-visible');
        game.updateCursor();
        return;
      }

      for (const key of Object.keys(game.input)) game.input[key] = false;

      // Losing the lock means Esc, or the window lost focus. Either way: pause,
      // free the cursor, and wait for a click. Drag-look never pauses this way,
      // because it never held the cursor in the first place.
      if (game.lookMode === 'pointerlock' && game.started
        && !game.fabricatorOpen && !game.indexOpen) {
        game.togglePause(true);
      }
    });

    window.addEventListener('resize', () => game.resize());
  }

  function boot() {
    const canvas = document.getElementById('scene');

    if (!window.THREE) {
      document.getElementById('loadError').classList.add('is-visible');
      return;
    }

    const game = new Game(canvas);
    window.SL.game = game;

    // A world is generated straight away so the menu sits over a living ocean
    // rather than a black screen. Picking a world replaces it.
    game.build(SL.newSeed());
    bindInput(game);
    game.loop(performance.now());
    document.body.classList.add('is-ready');

    SL.Menu.init(game);
    SL.Menu.open(game);

    // --- Pause menu -----------------------------------------------------------
    const pauseScreen = document.getElementById('pauseScreen');

    document.getElementById('resumeButton').addEventListener('click', () => {
      pauseScreen.classList.remove('is-visible');
      game.enter();
    });

    document.getElementById('saveButton').addEventListener('click', () => {
      game.saveWorld({ announce: true });
    });

    document.getElementById('quitButton').addEventListener('click', () => {
      game.quitToMenu();
    });

    document.getElementById('keepDivingButton').addEventListener('click', () => {
      game.closeCompletion(false);
    });

    document.getElementById('leaveCompleteButton').addEventListener('click', () => {
      game.closeCompletion(true);
    });

    document.getElementById('homeStayButton').addEventListener('click', () => game.closeHome(false));
    document.getElementById('homeNasaButton').addEventListener('click', () => game.toNasa());
    document.getElementById('nasaButton').addEventListener('click', () => game.nasaNext());
    document.getElementById('homeLeaveButton').addEventListener('click', () => game.closeHome(true));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.SL);
