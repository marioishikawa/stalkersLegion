/**
 * Which planet a world is on.
 *
 * 1 - Legion, the Rustjaw Legion's own sea, where the game starts.
 * 2 - Vireth, where the second ship comes down: a hot world, red and orange
 *     and yellow, with its own places and its own animals. Of everything from
 *     Legion only the rustjaw made it there.
 * 3 - Earth, home: a real sea, a little town, and a fisherman.
 * 4 - Frostmere, the cold one: pale icy water, snow on the islands, and a
 *     Blue Fin Orca patrolling round Frost Isle.
 *
 * A world's planet is set before its ocean is generated. Everything that asks
 * which species exist, which ones count for the databank, what a place is
 * called and what colour its water is goes through here.
 */
(function (SL) {
  'use strict';

  const NAMES = { 1: 'Staqrust', 2: 'Vireth', 3: 'Earth', 4: 'Frostmere' };
  const EARTH = 3;
  const FROSTMERE = 4;

  const C = (r, g, b) => new THREE.Color(r, g, b);

  /**
   * Vireth's places. The sea floor has the same shape - a shelf, a kelp-like
   * forest, a plateau, seamounts, a trench - but every one of them is a
   * different place there, with its own name and its own hot colours.
   */
  const VIRETH = {
    shallows: { name: 'Ember Flats', water: C(0.42, 0.24, 0.10), floor: C(0.86, 0.56, 0.30) },
    kelp: { name: 'Scorchweed Forest', water: C(0.36, 0.16, 0.06), floor: C(0.58, 0.30, 0.14) },
    plateau: { name: 'Ash Plateau', water: C(0.34, 0.20, 0.10), floor: C(0.54, 0.48, 0.42) },
    coral: { name: 'Magma Reef', water: C(0.44, 0.14, 0.06), floor: C(0.70, 0.20, 0.10) },
    boulders: { name: 'Slag Slope', water: C(0.26, 0.12, 0.06), floor: C(0.30, 0.22, 0.18) },
    crystal: { name: 'Sulphur Caverns', water: C(0.34, 0.30, 0.06), floor: C(0.80, 0.70, 0.18) },
    trench: { name: 'Burning Trench', water: C(0.20, 0.04, 0.02), floor: C(0.24, 0.06, 0.04) },
    kings: { name: 'Cinder Basin', water: C(0.22, 0.10, 0.04), floor: C(0.26, 0.18, 0.12) },
    farkelp: { name: 'Flare Forest', water: C(0.46, 0.26, 0.06), floor: C(0.72, 0.50, 0.16) },
    abyss: { name: 'Smoulder Plain', water: C(0.16, 0.06, 0.04), floor: C(0.24, 0.12, 0.08) },
    coldreef: { name: 'Ochre Reef', water: C(0.30, 0.18, 0.06), floor: C(0.66, 0.46, 0.18) },
    vents: { name: 'Boiling Field', water: C(0.42, 0.10, 0.02), floor: C(0.18, 0.08, 0.06) },
    islet: { name: 'Lizard Isle', water: C(0.48, 0.26, 0.10), floor: C(0.40, 0.22, 0.16) },
    volcano: { name: 'Fire Mountain', water: C(0.42, 0.14, 0.06), floor: C(0.18, 0.13, 0.12) },
    meadow: { name: 'Saffron Meadow', water: C(0.46, 0.34, 0.08), floor: C(0.86, 0.64, 0.16) },
    tentacles: { name: 'Lash Grounds', water: C(0.40, 0.12, 0.10), floor: C(0.62, 0.22, 0.20) }
  };

  /** Frostmere's places: the same sea floor, frozen. */
  const FROST = {
    shallows: { name: 'Frost Shallows', water: C(0.20, 0.42, 0.52), floor: C(0.78, 0.84, 0.88) },
    kelp: { name: 'Icekelp Forest', water: C(0.12, 0.30, 0.40), floor: C(0.52, 0.60, 0.66) },
    plateau: { name: 'Snow Plateau', water: C(0.16, 0.34, 0.46), floor: C(0.86, 0.90, 0.94) },
    coral: { name: 'Rime Reef', water: C(0.16, 0.38, 0.50), floor: C(0.70, 0.82, 0.90) },
    boulders: { name: 'Iceberg Slope', water: C(0.10, 0.24, 0.34), floor: C(0.46, 0.54, 0.60) },
    crystal: { name: 'Ice Caverns', water: C(0.14, 0.36, 0.50), floor: C(0.66, 0.86, 0.96) },
    trench: { name: 'Frozen Trench', water: C(0.03, 0.08, 0.14), floor: C(0.16, 0.22, 0.28) },
    kings: { name: 'Glacier Basin', water: C(0.06, 0.16, 0.24), floor: C(0.36, 0.44, 0.52) },
    farkelp: { name: 'Pale Forest', water: C(0.14, 0.32, 0.42), floor: C(0.60, 0.68, 0.72) },
    abyss: { name: 'Polar Plain', water: C(0.05, 0.12, 0.20), floor: C(0.28, 0.34, 0.40) },
    coldreef: { name: 'Blue Reef', water: C(0.12, 0.32, 0.48), floor: C(0.50, 0.68, 0.82) },
    vents: { name: 'Steam Vents', water: C(0.14, 0.24, 0.30), floor: C(0.30, 0.32, 0.34) },
    islet: { name: 'Frost Isle', water: C(0.22, 0.44, 0.54), floor: C(0.92, 0.95, 0.98) },
    meadow: { name: 'Snow Meadow', water: C(0.20, 0.40, 0.50), floor: C(0.88, 0.92, 0.95) },
    tentacles: { name: 'Icicle Grounds', water: C(0.12, 0.28, 0.40), floor: C(0.62, 0.74, 0.82) },
    penguins: { name: 'Penguin Isle', water: C(0.20, 0.42, 0.54), floor: C(0.94, 0.96, 0.99) }
  };
  const COLD = { water: C(0.14, 0.32, 0.44), floor: C(0.70, 0.78, 0.84) };

  /** Everything not listed above on Vireth still gets the heat. */
  const HOT = { water: C(0.40, 0.18, 0.06), floor: C(0.70, 0.42, 0.20) };

  let originals = null;

  const Planet = {
    current: 1,

    get name() { return NAMES[this.current] || 'Staqrust'; },
    nameOf(n) { return NAMES[n] || 'Staqrust'; },

    /** The little bright fish the sharks hunt, which differs from planet to planet. */
    get prey() { return this.current === 2 ? 'redglimmer' : this.current === EARTH ? 'goldfish' : 'glimmerfin'; },

    /** Whether this world is Earth. */
    get onEarth() { return this.current === EARTH; },
    /** Whether this world is Frostmere. */
    get onFrost() { return this.current === FROSTMERE; },
    FROSTMERE,
    /** Whether this world is Vireth. */
    get onVireth() { return this.current === 2; },
    EARTH,

    /** Whether a species lives on planet n. */
    livesOn(species, n) {
      return ((species && species.planets) || [1]).indexOf(n) >= 0;
    },

    /** What a biome is called on planet n - not only the one this world is on. */
    biomeName(id, n) {
      if (n === 2 && VIRETH[id] && VIRETH[id].name) return VIRETH[id].name;
      if (n === FROSTMERE && FROST[id] && FROST[id].name) return FROST[id].name;
      const i = SL.Biomes ? SL.Biomes.list.findIndex((b) => b.id === id) : -1;
      if (i < 0) return null;
      // Before the first switch the biomes still carry their own names.
      return originals && originals[i] ? originals[i].name : SL.Biomes.list[i].name;
    },

    /** Whether a species is missing from the planet this world is on. */
    absent(species) {
      // A species lives on the planets it lists - by default only Legion.
      const on = (species && species.planets) || [1];
      return on.indexOf(this.current) < 0;
    },

    /** Switches to a planet: call before the ocean is built. */
    set(n) {
      this.current = NAMES[n] ? n : 1;
      // The rustjaw wears this planet's coat: red on Vireth, white fur on Frostmere.
      if (SL.Species && SL.Species.dressForPlanet) SL.Species.dressForPlanet(this.current);
      if (!SL.Biomes) return;
      if (!originals) {
        originals = SL.Biomes.list.map((b) => ({ water: b.waterColor.clone(), floor: b.floorColor.clone(), name: b.name }));
      }
      SL.Biomes.list.forEach((b, i) => {
        const o = originals[i];
        if (!o) return;
        b.waterColor.copy(o.water);
        b.floorColor.copy(o.floor);
        b.name = o.name;
        if (this.current === 2) {
          const v = VIRETH[b.id] || HOT;
          if (v.name) b.name = v.name;
          b.waterColor.copy(v.water);
          b.floorColor.copy(v.floor);
        } else if (this.current === FROSTMERE) {
          const f = FROST[b.id] || COLD;
          if (f.name) b.name = f.name;
          b.waterColor.copy(f.water);
          b.floorColor.copy(f.floor);
        }
      });
    }
  };

  SL.Planet = Planet;
})(window.SL);
