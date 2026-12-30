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
 * 5 - The Last World: three planets in one. A normal side like Staqrust, a
 *     hot side like Vireth and a cold side like Frostmere, each with its own
 *     planet's fish, blending into each other at the borders - plus fish found
 *     nowhere else, and the Gigantaur.
 *
 * A world's planet is set before its ocean is generated. Everything that asks
 * which species exist, which ones count for the databank, what a place is
 * called and what colour its water is goes through here.
 */
(function (SL) {
  'use strict';

  const NAMES = { 1: 'Staqrust', 2: 'Vireth', 3: 'Earth', 4: 'Frostmere', 5: 'The Last World' };
  const EARTH = 3;
  const FROSTMERE = 4;
  const LAST = 5;

  /** The Last World's sides, by number: which home planet each one is like. */
  const SIDE_NAMES = ['normal', 'hot', 'cold'];
  /** The Last World's own places, named whichever side they are on. */
  const LAST_NAMES = { penguins: 'Blazeye Isle' };
  const SIDE_OF_PLANET = { 1: 0, 2: 1, 4: 2 };
  const TAU = Math.PI * 2;
  const _hot = new THREE.Color(), _cold = new THREE.Color();
  const _w3 = [0, 0, 0];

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
    /** Whether this world is The Last World. */
    get onLast() { return this.current === LAST; },
    LAST,

    /** Whether a species lives on planet n. */
    livesOn(species, n) {
      const on = (species && species.planets) || [1];
      if (on.indexOf(n) >= 0) return true;
      // The Last World has every planet's ordinary schooling fish as well as
      // its own: not the leviathans, hunters or island animals.
      if (n === LAST) return this.schools(species) && (on.indexOf(1) >= 0 || on.indexOf(2) >= 0 || on.indexOf(4) >= 0);
      return false;
    },

    /** An ordinary schooling fish, the kind the school spawner places. */
    schools(s) {
      return !!s && (s.groups || 0) > 0 && !s.leviathan && !s.grounded && !s.drifter && !s.uncatalogued
        && s.diet !== 'carnivore' && s.diet !== 'whale';
    },

    // --- The Last World's three sides ------------------------------------------
    //
    // Three wedges round the middle of the map, a third of the circle each,
    // blending over a band at each border. Which way they face is set from
    // where the diver lands, so you always start on the normal side.

    sideAngle: Math.PI / 2,

    /** How much of each side (normal, hot, cold) a spot is: three weights summing to 1. */
    sideWeights(x, z, out) {
      out = out || [0, 0, 0];
      const a = Math.atan2(z, x) - this.sideAngle;
      let sum = 0;
      for (let k = 0; k < 3; k++) {
        let d = a - k * TAU / 3;
        d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
        out[k] = SL.clamp((Math.PI / 3 + 0.22 - d) / 0.44, 0, 1);
        sum += out[k];
      }
      for (let k = 0; k < 3; k++) out[k] = sum > 0 ? out[k] / sum : (k === 0 ? 1 : 0);
      return out;
    },

    /** Which side a spot is on: 0 normal, 1 hot, 2 cold. */
    sideOf(x, z) {
      const w = this.sideWeights(x, z, _w3);
      return w[1] > w[0] && w[1] >= w[2] ? 1 : w[2] > w[0] ? 2 : 0;
    },
    sideName(k) { return SIDE_NAMES[k]; },

    /** The sides a species belongs on: its home planets', or anywhere for a Last World native. */
    sidesOf(species) {
      if (species.lastSide !== undefined) return [species.lastSide];
      const on = species.planets || [1];
      const sides = on.map((p) => SIDE_OF_PLANET[p]).filter((k) => k !== undefined);
      return sides.length && on.indexOf(LAST) < 0 ? sides : [0, 1, 2];
    },

    /** Colours a biome's floor or water colour for where it is on The Last World. */
    tint(color, biomeId, kind, x, z) {
      if (this.current !== LAST) return color;
      const w = this.sideWeights(x, z, _w3);
      if (w[0] > 0.999) return color;
      _hot.copy((VIRETH[biomeId] || HOT)[kind]);
      _cold.copy((FROST[biomeId] || COLD)[kind]);
      return color.multiplyScalar(w[0]).add(_hot.multiplyScalar(w[1])).add(_cold.multiplyScalar(w[2]));
    },

    /** What a place is called on The Last World: its hot or cold name on those sides. */
    placeName(biome, x, z) {
      if (this.current !== LAST || !biome) return biome ? biome.name : '';
      if (LAST_NAMES[biome.id]) return LAST_NAMES[biome.id];
      const side = this.sideOf(x, z);
      if (side === 1) return (VIRETH[biome.id] && VIRETH[biome.id].name) || 'Hot ' + biome.name;
      if (side === 2) return (FROST[biome.id] && FROST[biome.id].name) || 'Frozen ' + biome.name;
      return biome.name;
    },

    /** What a biome is called on planet n - not only the one this world is on. */
    biomeName(id, n) {
      if (n === LAST && LAST_NAMES[id]) return LAST_NAMES[id];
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
      return !this.livesOn(species, this.current);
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
        } else if (this.current === LAST && LAST_NAMES[b.id]) {
          b.name = LAST_NAMES[b.id];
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
