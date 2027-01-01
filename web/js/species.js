/**
 * Every creature in the game, as data.
 *
 * Each entry is a set of numbers the body builder grows a mesh from, so two
 * species are genuinely different animals rather than recoloured copies. All
 * lengths are metres, speeds metres/second.
 */
(function (SL) {
  'use strict';

  const C = (r, g, b) => new THREE.Color(r, g, b);

  /** Shared defaults, so each entry below only states what makes it different. */
  function fish(id, name, biome, profile, overrides) {
    return Object.assign({
      id, name, biome, profile,
      diet: 'grazer',
      maxHealth: 14,
      cruiseSpeed: 1.7,
      sprintSpeed: 4.2,
      turnRate: 2.4,          // radians/second
      senseRadius: 11,
      schoolSize: 7,
      groups: 4,
      altitude: 3.5,          // preferred metres above the floor
      wagRate: 7,
      biteDamage: 0,
      glow: 0,
      eyeColor: C(0.02, 0.02, 0.03),
      shape: {}
    }, overrides, { shape: Object.assign({
      length: 0.4, height: 0.28, width: 0.14,
      bellyPosition: 0.35, crossSection: 2, noseSharpness: 0.5,
      tailHeight: 0.35, tailSweep: 0.25, tailFork: 0.4,
      dorsalFin: 0.18, ventralFin: 0, sideFin: 0.12,
      eyeSize: 0.05, stripes: 0, backSpikes: 0, jawLength: 0,
      antennae: 0, legPairs: 0, legScale: 0.11,
      eyePosition: 0.14, eyeHeight: 0.45, eyeRing: false, mouthLine: 0, jawTeeth: true,
      spots: 0, spotSize: 0.028,
      spineSegments: 14, radialSegments: 10,
      // How many linked pieces the body is built from. One is a rigid animal
      // that yaws and wags; more than one is a spine a wave can travel down.
      // bodySwing is how far each of those joints bends.
      bodySegments: 1, bodySwing: 0.24
    }, overrides.shape) });
  }

  /**
   * One turtle, worn three times.
   *
   * A flat wide shell rather than a tall one - the disc profile with the height
   * and the width swapped round from a reef fish - with a high cross-section
   * power so the section is a rounded box instead of a lens, two pairs of
   * flippers where a crab would have legs, and banded scutes from the stripe
   * term. Shared by all three so the colours are the only difference, which is
   * what was asked for and is also how the Craber and the Crober work.
   */
  const TURTLE = {
    length: 1.15, height: 0.19, width: 0.40, bellyPosition: 0.44,
    // Rounded rather than boxy: a high cross-section power made a brick with
    // spikes on it, which is not what a shell looks like from any angle.
    noseSharpness: 0.5, crossSection: 2.4,
    tailHeight: 0.06, tailSweep: 0.09, tailFork: 0.2,
    dorsalFin: 0, ventralFin: 0,
    // The front flippers, which are the big ones: the pectoral-fin builder
    // already sweeps a fin out and back from the shoulder, which is exactly
    // the shape wanted.
    sideFin: 0.32,
    // And the back pair, held almost flat rather than hanging down.
    legPairs: 1, legScale: 0.26, legDrop: 0.25,
    // The ridge down the shell, and the scutes across it.
    backSpikes: 3, stripes: 4,
    eyeSize: 0.038, eyeRing: true, eyePosition: 0.07, eyeHeight: 0.55,
    mouthLine: 0.012,
    spineSegments: 15, radialSegments: 12
  };

  const SPECIES = [
    // ------------------------------------------------------------- Safe Shallows
    fish('glimmerfin', 'Glimmerfin', 'shallows', 'torpedo', {
      alsoIn: ['islet'],
      // Nests, because something now hunts them on purpose. The scarcer they
      // get the faster the clutches come, which is what stops a shark - or a
      // diver - taking the shallows apart.
      nests: true,
      note: "Small, quick and mirror-bright. The first fish anyone sees.",
      // Small, quick, mirror-bright. The first fish you ever see.
      backColor: C(0.35, 0.72, 0.85), bellyColor: C(0.95, 0.96, 0.90), finColor: C(0.95, 0.78, 0.30),
      schoolSize: 10, groups: 6,
      shape: { length: 0.26, height: 0.26, width: 0.11, noseSharpness: 0.55, tailFork: 0.55, stripes: 4, sideFin: 0.11 }
    }),
    fish('gluppy', 'Gluppy', 'shallows', 'torpedo', {
      alsoIn: ['coral', 'kelp'],
      note: 'A tiny guppy with a huge flowing tail that glows a little - a soft sea-green body and a pink-violet fan of a tail. Little bunches of them drift about the shallows like loose sparks.',
      // Just over the line where a body is drawn by its own light, with
      // colours kept soft: a gentle glow, not a lamp.
      backColor: C(0.30, 0.62, 0.52), bellyColor: C(0.62, 0.86, 0.74), finColor: C(0.78, 0.40, 0.78),
      eyeColor: C(0.05, 0.05, 0.08), glow: 0.4,
      maxHealth: 6, cruiseSpeed: 1.2, sprintSpeed: 3.4, turnRate: 3,
      senseRadius: 8, schoolSize: 6, groups: 2, altitude: 2, wagRate: 9,
      shape: { length: 0.17, height: 0.24, width: 0.10, noseSharpness: 0.5,
               tailHeight: 0.75, tailSweep: 0.45, tailFork: 0.05, dorsalFin: 0.2, sideFin: 0.08, eyeSize: 0.07 }
    }),
    fish('tuppy', 'Tuppy', 'shallows', 'torpedo', {
      alsoIn: ['coral', 'kelp'],
      note: 'A guppy with a fin far too big for it: a tiny silver-blue body trailing an enormous orange-red fan of a tail, ' +
            'bigger than the rest of the fish put together, and a tall sail of a back fin to match. It swims slowly, ' +
            'because that tail is a lot to carry.',
      backColor: C(0.42, 0.62, 0.80), bellyColor: C(0.86, 0.92, 0.96), finColor: C(1.0, 0.36, 0.14),
      eyeColor: C(0.05, 0.05, 0.08),
      maxHealth: 6, cruiseSpeed: 0.9, sprintSpeed: 2.8, turnRate: 2.6,
      senseRadius: 8, schoolSize: 5, groups: 1.5, altitude: 2, wagRate: 7,
      shape: { length: 0.16, height: 0.22, width: 0.09, noseSharpness: 0.5,
               tailHeight: 1.25, tailSweep: 0.75, tailFork: 0.04, dorsalFin: 0.42, sideFin: 0.1, eyeSize: 0.07 }
    }),
    fish('ashtuppy', 'Ash Tuppy', 'plateau', 'torpedo', {
      alsoIn: ['boulders'], planets: [2],
      note: 'The Tuppy of Vireth\'s Ash Plateau: a little ash-grey guppy with orange eyes, trailing a huge smoky-grey ' +
            'fan of a tail, edged darker, like a wisp of smoke with a fish on the front.',
      backColor: C(0.56, 0.55, 0.52), bellyColor: C(0.80, 0.78, 0.75), finColor: C(0.36, 0.35, 0.33),
      eyeColor: C(1.0, 0.50, 0.10),
      maxHealth: 6, cruiseSpeed: 0.9, sprintSpeed: 2.8, turnRate: 2.6,
      senseRadius: 8, schoolSize: 5, groups: 0.5, altitude: 2, wagRate: 7,
      shape: { length: 0.16, height: 0.22, width: 0.09, noseSharpness: 0.5,
               tailHeight: 1.25, tailSweep: 0.75, tailFork: 0.04, dorsalFin: 0.42, sideFin: 0.1, eyeSize: 0.07 }
    }),
    fish('firetuppy', 'Fire Tuppy', 'shallows', 'torpedo', {
      alsoIn: ['coral', 'vents'], planets: [2],
      note: 'A Tuppy that looks like it is on fire: a glowing yellow body and an enormous tail of orange and red that ' +
            'flickers like a flame as it swims. It makes its own light, so a school of them over the ember flats is a ' +
            'little moving fire.',
      backColor: C(1.0, 0.70, 0.12), bellyColor: C(1.0, 0.92, 0.50), finColor: C(1.0, 0.26, 0.04),
      eyeColor: C(0.10, 0.02, 0.02), glow: 0.4,
      maxHealth: 6, cruiseSpeed: 0.9, sprintSpeed: 2.8, turnRate: 2.6,
      senseRadius: 8, schoolSize: 5, groups: 1.2, altitude: 2, wagRate: 8,
      shape: { length: 0.16, height: 0.22, width: 0.09, noseSharpness: 0.5,
               tailHeight: 1.25, tailSweep: 0.75, tailFork: 0.04, dorsalFin: 0.42, sideFin: 0.1, eyeSize: 0.07 }
    }),
    fish('bluppy', 'Bluppy', 'shallows', 'torpedo', {
      alsoIn: ['kelp', 'coral'], shootsBubbles: true,
      note: 'A little bright-blue guppy with a big sky-blue fan of a tail that loves shooting bubbles. Every few seconds ' +
            'it puffs a spray of them out ahead of it, and if you swim up close it shoots them at you. They do not hurt at all.',
      backColor: C(0.16, 0.44, 0.96), bellyColor: C(0.76, 0.88, 1.0), finColor: C(0.40, 0.76, 1.0),
      eyeColor: C(0.04, 0.05, 0.10),
      maxHealth: 8, cruiseSpeed: 1.0, sprintSpeed: 3.0, turnRate: 2.4,
      schoolSize: 4, groups: 1.5, altitude: 2.5, wagRate: 8,
      shape: { length: 0.17, height: 0.24, width: 0.1, noseSharpness: 0.45,
               tailHeight: 0.85, tailSweep: 0.55, tailFork: 0.05, dorsalFin: 0.3, sideFin: 0.1,
               eyeSize: 0.07, mouthLine: 0.02, jawLength: 0.06, jawTeeth: false }
    }),
    // ---------------------------------------------------------------- Earth
    // These live only in Earth's sea, which you reach by going home.
    fish('clownfish', 'Clownfish', 'coral', 'disc', {
      alsoIn: ['shallows'], planets: [3],
      note: 'Orange with three white bands edged in black, darting in and out of ' +
            'the sea fans. Small, bold, and famous.',
      backColor: C(1.0, 0.46, 0.08), bellyColor: C(1.0, 0.56, 0.18), finColor: C(1.0, 0.52, 0.14),
      eyeColor: C(0.04, 0.03, 0.02), stripeColor: C(0.98, 0.97, 0.95), stripeEdge: true,
      schoolSize: 4, groups: 5, altitude: 2, cruiseSpeed: 1.4,
      shape: { length: 0.16, height: 0.42, width: 0.14, noseSharpness: 0.3, tailFork: 0.1,
               stripes: 3, boldStripes: true, stripeCut: 0.86, spineSegments: 34, dorsalFin: 0.16, sideFin: 0.12, eyeSize: 0.07 }
    }),
    fish('goldfish', 'Goldfish', 'shallows', 'torpedo', {
      alsoIn: ['plateau'], planets: [3],
      note: 'A round gold fish with a long flowing tail. Someone let theirs go, and ' +
            'now there are rather a lot of them.',
      backColor: C(1.0, 0.62, 0.10), bellyColor: C(1.0, 0.86, 0.46), finColor: C(1.0, 0.70, 0.24),
      eyeColor: C(0.04, 0.03, 0.02),
      schoolSize: 8, groups: 6, altitude: 2.5, cruiseSpeed: 1.2,
      shape: { length: 0.2, height: 0.36, width: 0.15, bellyPosition: 0.4, noseSharpness: 0.3,
               tailHeight: 0.6, tailSweep: 0.4, tailFork: 0.5, dorsalFin: 0.16, sideFin: 0.12, eyeSize: 0.07 }
    }),
    fish('wobbegong', 'Wobbegong', 'kelp', 'shark', {
      alsoIn: ['shallows', 'coral'], planets: [3],
      note: 'A carpet shark: flat, blotched like the sea floor, with a fringe of weed ' +
            'round its mouth. It lies on the bottom and waits, and you swim right over it.',
      backColor: C(0.56, 0.46, 0.28), bellyColor: C(0.78, 0.70, 0.52), finColor: C(0.46, 0.38, 0.22),
      eyeColor: C(0.10, 0.08, 0.04),
      maxHealth: 60, schoolSize: 1, groups: 3, altitude: 0.3, cruiseSpeed: 0.5, sprintSpeed: 3, wagRate: 1.5,
      shape: { length: 1.6, height: 0.07, width: 0.16, noseSharpness: 0.1, crossSection: 3, carpet: true,
               tailHeight: 0.12, tailFork: 0.1, dorsalFin: 0.06, sideFin: 0.2,
               spots: 18, spotSize: 0.03, eyeSize: 0.02, spineSegments: 18 }
    }),
    fish('whaleshark', 'Whale Shark', 'plateau', 'shark', {
      alsoIn: ['boulders'], planets: [3], markerColor: '#8fd0ff',
      note: 'The biggest fish in the sea: twelve metres long, dark blue and covered in ' +
            'white spots, cruising with its huge mouth open for plankton. Gentle as anything. ' +
            'The fisherman wants one scanned.',
      backColor: C(0.18, 0.26, 0.36), bellyColor: C(0.88, 0.90, 0.88), finColor: C(0.16, 0.22, 0.30),
      spotColor: C(0.92, 0.94, 0.92),
      eyeColor: C(0.03, 0.03, 0.04),
      maxHealth: 900, schoolSize: 1, groups: 0.4, altitude: 8, cruiseSpeed: 1.6, sprintSpeed: 2.6,
      senseRadius: 4, turnRate: 0.6, wagRate: 1.2,
      shape: { length: 12, height: 0.16, width: 0.14, bellyPosition: 0.35, noseSharpness: 0.05, broadHead: true,
               crossSection: 2.4, tailHeight: 0.28, tailSweep: 0.2, tailFork: 0.5,
               dorsalFin: 0.12, sideFin: 0.18, spots: 60, spotSize: 0.012, eyeSize: 0.01,
               spineSegments: 22, radialSegments: 12 }
    }),

    // ---------------------------------------------------------------- Vireth
    // A hot world. Of everything from the Legion's sea only the rustjaw made it
    // here; all of these live on Vireth and nowhere else.
    fish('emberdart', 'Ember Dart', 'kelp', 'arrow', {
      alsoIn: ['farkelp'], planets: [2],
      note: 'A thin orange fish with a glowing yellow tip to its nose, darting through the scorchweed in quick straight lines.',
      backColor: C(0.95, 0.40, 0.08), bellyColor: C(1.0, 0.84, 0.40), finColor: C(1.0, 0.70, 0.12), glow: 0.2,
      schoolSize: 7, groups: 5, cruiseSpeed: 2.4, sprintSpeed: 6,
      shape: { length: 0.34, height: 0.16, width: 0.08, noseSharpness: 0.9, tailFork: 0.6, sideFin: 0.1, stripes: 2 }
    }),
    fish('ashwrasse', 'Ash Wrasse', 'plateau', 'disc', {
      alsoIn: ['shallows'], planets: [2],
      note: 'A flat round fish the colour of cold ash, with a hot red rim to every fin. It grazes the ash plateau in loose groups.',
      backColor: C(0.42, 0.40, 0.38), bellyColor: C(0.72, 0.68, 0.62), finColor: C(0.92, 0.24, 0.10),
      schoolSize: 6, groups: 5,
      shape: { length: 0.3, height: 0.5, width: 0.1, tailFork: 0.2, dorsalFin: 0.2, ventralFin: 0.14, sideFin: 0.1 }
    }),
    fish('slagback', 'Slagback', 'boulders', 'boxy', {
      alsoIn: ['crystal'], planets: [2],
      note: 'A blocky fish plated like cooled slag, black with orange cracks. Slow, and heavier than it looks.',
      backColor: C(0.16, 0.12, 0.10), bellyColor: C(0.46, 0.30, 0.18), finColor: C(1.0, 0.46, 0.10),
      maxHealth: 30, schoolSize: 3, groups: 4, cruiseSpeed: 1.0, altitude: 1.5,
      shape: { length: 0.5, height: 0.34, width: 0.24, backSpikes: 5, tailFork: 0.1, sideFin: 0.12, stripes: 3 }
    }),
    fish('magmamoth', 'Magma Moth', 'coral', 'diamond', {
      alsoIn: ['islet'], planets: [2],
      note: 'A fish with wide wing-like fins, red shading to yellow at the tips, that flutters over the magma reef like a moth round a lamp.',
      backColor: C(0.86, 0.12, 0.10), bellyColor: C(1.0, 0.80, 0.30), finColor: C(1.0, 0.86, 0.20), glow: 0.15,
      schoolSize: 5, groups: 5, wagRate: 9,
      shape: { length: 0.22, height: 0.3, width: 0.08, dorsalFin: 0.3, ventralFin: 0.24, sideFin: 0.26, tailFork: 0.5 }
    }),
    fish('sulphurshard', 'Sulphur Shard', 'crystal', 'arrow', {
      planets: [2],
      note: 'A glassy yellow fish you can almost see through, sharp at both ends, living among the sulphur crystals.',
      backColor: C(0.94, 0.86, 0.20), bellyColor: C(1.0, 0.96, 0.60), finColor: C(0.98, 0.90, 0.36), glow: 0.3,
      schoolSize: 8, groups: 4,
      shape: { length: 0.26, height: 0.18, width: 0.07, noseSharpness: 0.95, tailFork: 0.7 }
    }),
    fish('cindereel', 'Cinder Eel', 'vents', 'eel', {
      alsoIn: ['trench'], planets: [2],
      note: 'A long black eel with a line of glowing coals down its back, winding between the boiling chimneys.',
      backColor: C(0.08, 0.06, 0.06), bellyColor: C(0.30, 0.16, 0.10), finColor: C(1.0, 0.42, 0.06), glow: 0.4,
      maxHealth: 26, schoolSize: 2, groups: 4, altitude: 2,
      shape: { length: 1.2, height: 0.07, width: 0.06, dorsalFin: 0.05, spots: 14, spotSize: 0.02, spineSegments: 18 }
    }),
    fish('gloomgulp', 'Gloomgulp', 'trench', 'bulb', {
      planets: [2],
      note: 'All mouth and a red lure. In the burning trench the lure looks like one more ember - until it moves.',
      backColor: C(0.22, 0.06, 0.06), bellyColor: C(0.42, 0.14, 0.10), finColor: C(0.30, 0.08, 0.08), glow: 0.1,
      diet: 'ambusher', schoolSize: 1, groups: 3, cruiseSpeed: 0.6, lureColor: C(1.0, 0.30, 0.10),
      shape: { length: 0.5, height: 0.5, width: 0.4, lure: true, jawLength: 0.3, eyeSize: 0.03, noseSharpness: 0.04 }
    }),
    fish('smoulderray', 'Smoulder Ray', 'abyss', 'ray', {
      alsoIn: ['plateau'], planets: [2],
      note: 'A wide dark ray that glows faintly orange along the edges of its wings, gliding just over the smoulder plain.',
      backColor: C(0.18, 0.10, 0.08), bellyColor: C(0.70, 0.50, 0.36), finColor: C(0.96, 0.48, 0.14), glow: 0.25,
      maxHealth: 40, schoolSize: 1, groups: 4, altitude: 1.5, cruiseSpeed: 1.2,
      shape: { length: 1.4, height: 0.1, width: 0.6, crossSection: 3, tailHeight: 0.05, tailFork: 0, sideFin: 0.5, dorsalFin: 0 }
    }),
    fish('ashray', 'Ash Ray', 'plateau', 'ray', {
      alsoIn: ['boulders'], planets: [2],
      note: 'A wide flat ray the colour of ash, pale grey with darker speckles like soot, gliding low over the Ash ' +
            'Plateau with a long thin whip of a tail. When it settles it all but disappears into the ash. Harmless.',
      backColor: C(0.52, 0.51, 0.48), bellyColor: C(0.84, 0.82, 0.79), finColor: C(0.42, 0.41, 0.39),
      eyeColor: C(1.0, 0.50, 0.10), spotColor: C(0.22, 0.21, 0.20),
      maxHealth: 40, cruiseSpeed: 1.3, sprintSpeed: 3.2, turnRate: 1.3,
      schoolSize: 2, groups: 1.5, altitude: 1.4, wagRate: 1.8,
      shape: { length: 1.2, height: 0.05, width: 0.64, bellyPosition: 0.36, noseSharpness: 0.55,
               crossSection: 1.6, tailHeight: 0.04, tailSweep: 0.62, tailFork: 0,
               dorsalFin: 0, ventralFin: 0, sideFin: 0, eyeSize: 0.024, spots: 20, spotSize: 0.03, spineSegments: 18 }
    }),
    fish('ochrefin', 'Ochre Fin', 'coldreef', 'torpedo', {
      planets: [2],
      note: 'A plain, sturdy yellow-brown fish in big schools over the ochre reef, which on Vireth is about as dull as fish get.',
      backColor: C(0.72, 0.52, 0.18), bellyColor: C(0.94, 0.84, 0.56), finColor: C(0.80, 0.56, 0.16),
      schoolSize: 9, groups: 5,
      shape: { length: 0.3, height: 0.28, width: 0.12, tailFork: 0.45, stripes: 1 }
    }),
    fish('boilbubble', 'Boilbubble', 'vents', 'bulb', {
      planets: [2],
      note: 'A round red puff of a fish that hangs in the hot water rising off the chimneys, bobbing up and down with it.',
      backColor: C(0.94, 0.20, 0.12), bellyColor: C(1.0, 0.62, 0.40), finColor: C(1.0, 0.50, 0.24), glow: 0.2,
      schoolSize: 4, groups: 4, cruiseSpeed: 0.8, altitude: 6,
      shape: { length: 0.24, height: 0.44, width: 0.42, tailFork: 0.2, spots: 10, spotSize: 0.05 }
    }),
    fish('islefire', 'Isle Firefin', 'islet', 'torpedo', {
      alsoIn: ['shallows'], planets: [2],
      note: 'Red and gold in stripes, quick and everywhere round the volcano isle - Vireth\'s answer to a reef fish.',
      backColor: C(0.96, 0.24, 0.10), bellyColor: C(1.0, 0.82, 0.30), finColor: C(1.0, 0.66, 0.14),
      schoolSize: 8, groups: 5,
      shape: { length: 0.22, height: 0.3, width: 0.1, stripes: 5, tailFork: 0.5 }
    }),
    fish('saffronhorse', 'Saffron Seahorse', 'meadow', 'seahorse', {
      planets: [2], upright: true,
      note: 'A small yellow seahorse with red rings round its tail, clinging to the saffron grass.',
      backColor: C(0.98, 0.76, 0.14), bellyColor: C(1.0, 0.90, 0.50), finColor: C(0.96, 0.30, 0.12),
      schoolSize: 3, groups: 5, cruiseSpeed: 0.4, altitude: 1.5,
      shape: { length: 0.22, belly: 1.1, snout: 0.16, spots: 8, eyeSize: 0.04 }
    }),
    fish('lashsquid', 'Lash Squid', 'tentacles', 'squid', {
      alsoIn: ['coral'], planets: [2],
      note: 'An orange squid with a whip of a feeding tentacle twice its own length. Schools of them hunt the lash grounds.',
      backColor: C(0.96, 0.44, 0.10), bellyColor: C(1.0, 0.80, 0.56), finColor: C(1.0, 0.56, 0.20),
      schoolSize: 5, groups: 4, altitude: 6, cruiseSpeed: 2.2, sprintSpeed: 6.4,
      shape: { length: 0.6, width: 0.07, mantle: 0.45, fins: 0.18, eyeSize: 0.34, spots: 6 }
    }),
    fish('emberoctopus', 'Ember Octopus', 'tentacles', 'octopus', {
      alsoIn: ['boulders'], planets: [2],
      note: 'A deep red octopus that goes bright yellow when it is startled - and then dark again, and gone.',
      backColor: C(0.70, 0.10, 0.08), bellyColor: C(0.98, 0.62, 0.30), finColor: C(0.84, 0.18, 0.10),
      maxHealth: 30, schoolSize: 1, groups: 5, altitude: 1, cruiseSpeed: 0.9,
      shape: { length: 0.9, width: 0.13, mantle: 0.32, eyeSize: 0.3, spots: 8, spotSize: 0.13 }
    }),
    fish('basinglow', 'Basin Glow', 'kings', 'torpedo', {
      planets: [2],
      note: 'A pale fish lit gold from inside, in slow schools down in the cinder basin where nothing else much lives.',
      backColor: C(1.0, 0.82, 0.46), bellyColor: C(1.0, 0.94, 0.76), finColor: C(1.0, 0.70, 0.30), glow: 0.5,
      schoolSize: 6, groups: 4,
      shape: { length: 0.28, height: 0.24, width: 0.1, tailFork: 0.4 }
    }),
    fish('flaretail', 'Flaretail', 'farkelp', 'ribbon', {
      alsoIn: ['kelp'], planets: [2],
      note: 'A ribbon of a fish with a tail like a lit fuse, flickering through the flare forest.',
      backColor: C(0.98, 0.56, 0.12), bellyColor: C(1.0, 0.86, 0.50), finColor: C(1.0, 0.30, 0.08), glow: 0.3,
      schoolSize: 4, groups: 4,
      shape: { length: 0.6, height: 0.12, width: 0.05, tailHeight: 0.6, tailSweep: 0.5, dorsalFin: 0.1 }
    }),
    fish('dunecrawler', 'Dune Shrimp', 'shallows', 'shrimp', {
      alsoIn: ['plateau'], planets: [2],
      note: 'A sand-orange shrimp that hops over the ember flats in little clouds when you swim near.',
      backColor: C(0.94, 0.56, 0.24), bellyColor: C(1.0, 0.82, 0.60), finColor: C(0.96, 0.40, 0.18),
      schoolSize: 6, groups: 4, altitude: 1,
      shape: { length: 0.16, height: 0.2, width: 0.1, antennae: 1.2, legPairs: 4, tailFork: 0.2 }
    }),

    // --- Big fish ----------------------------------------------------------
    //
    // Not leviathans: just big, slow, gentle fish, three or four metres long,
    // cruising high over the floor in twos and threes. They spook and bolt like
    // any other fish. Staqrust has a blue one; Vireth has red, yellow and
    // orange ones - and one giant, nine metres of every hot colour at once.
    fish('bluehulk', 'Bluehulk', 'plateau', 'torpedo', {
      alsoIn: ['kelp', 'boulders'], planets: [1],
      note: 'A big, slow, deep-blue fish, three and a half metres of it, that cruises high over the plateau in twos and threes. Gentle as a cow.',
      backColor: C(0.08, 0.22, 0.62), bellyColor: C(0.52, 0.72, 0.96), finColor: C(0.16, 0.40, 0.90),
      eyeColor: C(0.02, 0.04, 0.10),
      maxHealth: 160, cruiseSpeed: 1.6, sprintSpeed: 4.4, turnRate: 1.1,
      senseRadius: 14, schoolSize: 2, groups: 0.15, altitude: 7, wagRate: 2.2,
      drops: { titanium: [1, 2] },
      shape: { length: 3.5, height: 0.26, width: 0.13, noseSharpness: 0.45, tailFork: 0.5,
               dorsalFin: 0.12, sideFin: 0.12, stripes: 3, eyeSize: 0.03, spineSegments: 18, radialSegments: 12 }
    }),
    fish('redhulk', 'Redhulk', 'shallows', 'torpedo', {
      alsoIn: ['kelp', 'plateau'], planets: [2],
      note: 'A big blood-red fish of the ember flats, as long as a diver is tall twice over. It cruises in pairs and turns away from anything that comes close.',
      backColor: C(0.62, 0.06, 0.04), bellyColor: C(0.98, 0.46, 0.34), finColor: C(0.86, 0.12, 0.06),
      eyeColor: C(0.10, 0.02, 0.02),
      maxHealth: 160, cruiseSpeed: 1.7, sprintSpeed: 4.6, turnRate: 1.1,
      senseRadius: 14, schoolSize: 2, groups: 0.4, altitude: 6, wagRate: 2.2,
      shape: { length: 3.4, height: 0.25, width: 0.13, noseSharpness: 0.45, tailFork: 0.5,
               dorsalFin: 0.12, sideFin: 0.12, eyeSize: 0.03, spineSegments: 18, radialSegments: 12 }
    }),
    fish('sunhulk', 'Sunhulk', 'meadow', 'disc', {
      alsoIn: ['farkelp', 'shallows'], planets: [2],
      note: 'A big round yellow fish over the saffron meadow, tall as it is long, that drifts along like a slow gold coin.',
      backColor: C(0.96, 0.78, 0.08), bellyColor: C(1.0, 0.96, 0.60), finColor: C(1.0, 0.62, 0.10),
      eyeColor: C(0.12, 0.06, 0.02),
      maxHealth: 140, cruiseSpeed: 1.3, sprintSpeed: 3.8, turnRate: 1.2,
      senseRadius: 13, schoolSize: 3, groups: 0.3, altitude: 5, wagRate: 2.6,
      shape: { length: 2.8, eyeSize: 0.04, spineSegments: 16, radialSegments: 12 }
    }),
    fish('emberhulk', 'Emberhulk', 'coral', 'torpedo', {
      alsoIn: ['plateau', 'coldreef'], planets: [2],
      note: 'A big orange fish with darker bands, nosing slowly round the magma reef. Three metres of it, and not a tooth worth worrying about.',
      backColor: C(0.92, 0.38, 0.04), bellyColor: C(1.0, 0.76, 0.42), finColor: C(0.98, 0.52, 0.10),
      eyeColor: C(0.10, 0.04, 0.02),
      maxHealth: 150, cruiseSpeed: 1.5, sprintSpeed: 4.2, turnRate: 1.2,
      senseRadius: 14, schoolSize: 2, groups: 0.2, altitude: 5, wagRate: 2.3,
      shape: { length: 3.1, height: 0.28, width: 0.14, noseSharpness: 0.4, tailFork: 0.4,
               dorsalFin: 0.14, sideFin: 0.12, stripes: 5, eyeSize: 0.032, spineSegments: 18, radialSegments: 12 }
    }),
    fish('ashfish', 'Ash Fish', 'plateau', 'torpedo', {
      alsoIn: ['boulders', 'shallows', 'kings'], planets: [2],
      note: 'A little fish the colour of cold ash, grey all over with a sooty back and two ember-orange eyes. Schools of them hang over the Ash Plateau, where they are almost impossible to see until they move.',
      backColor: C(0.44, 0.43, 0.41), bellyColor: C(0.82, 0.80, 0.77), finColor: C(0.58, 0.56, 0.53),
      eyeColor: C(1.0, 0.48, 0.10), glow: 0.1, spotColor: C(0.12, 0.11, 0.10),
      maxHealth: 12, cruiseSpeed: 1.8, sprintSpeed: 4.6,
      schoolSize: 10, groups: 2.6, altitude: 2.5, wagRate: 7,
      shape: { length: 0.38, height: 0.24, width: 0.12, noseSharpness: 0.5, tailFork: 0.5,
               dorsalFin: 0.16, sideFin: 0.1, spots: 10, spotSize: 0.03, eyeSize: 0.06 }
    }),
    fish('blazetitan', 'Blaze Titan', 'abyss', 'torpedo', {
      alsoIn: ['kings', 'boulders', 'trench'], planets: [2],
      note: 'A giant fish, nine metres long, in every hot colour at once: red on the back, orange down the sides, yellow underneath, with bands of flame between. It glides past slowly and takes no notice of you at all.',
      backColor: C(0.80, 0.08, 0.02), bellyColor: C(1.0, 0.86, 0.20), finColor: C(1.0, 0.46, 0.04),
      eyeColor: C(1.0, 0.92, 0.40), glow: 0.3,
      maxHealth: 600, cruiseSpeed: 1.8, sprintSpeed: 3.6, turnRate: 0.6,
      senseRadius: 10, schoolSize: 1, groups: 0.05, altitude: 12, wagRate: 1.2,
      shape: { length: 9, height: 0.24, width: 0.12, noseSharpness: 0.5, tailFork: 0.6, tailHeight: 0.4,
               dorsalFin: 0.16, sideFin: 0.14, stripes: 7, backSpikes: 6, eyeSize: 0.018,
               spineSegments: 24, radialSegments: 12 }
    }),

    // --- More of Vireth's fish ---------------------------------------------
    fish('scorchdarter', 'Scorchweed Darter', 'kelp', 'torpedo', {
      alsoIn: ['farkelp'], planets: [2],
      note: 'A slim red fish with black bands that darts through the Scorchweed Forest in tight little schools.',
      backColor: C(0.86, 0.16, 0.08), bellyColor: C(1.0, 0.66, 0.40), finColor: C(0.20, 0.06, 0.04),
      stripeColor: C(0.10, 0.03, 0.02),
      schoolSize: 8, groups: 1.5, altitude: 3, wagRate: 8,
      shape: { length: 0.28, height: 0.2, width: 0.09, noseSharpness: 0.6, tailFork: 0.55,
               stripes: 4, boldStripes: true, spineSegments: 30, eyeSize: 0.05 }
    }),
    fish('cinderangel', 'Cinder Angel', 'kelp', 'disc', {
      alsoIn: ['coral'], planets: [2],
      note: 'A tall flat angelfish, charcoal black with glowing orange edges to its long fins, drifting between the scorchweed.',
      backColor: C(0.14, 0.10, 0.09), bellyColor: C(0.40, 0.24, 0.16), finColor: C(1.0, 0.46, 0.08),
      schoolSize: 3, groups: 1.2, altitude: 3, wagRate: 4,
      shape: { length: 0.36, height: 0.9, width: 0.08, dorsalFin: 0.42, ventralFin: 0.36, tailHeight: 0.5, eyeSize: 0.06 }
    }),
    fish('slaggrouper', 'Slag Grouper', 'boulders', 'bulb', {
      alsoIn: ['plateau'], planets: [2],
      note: 'A big heavy fish the colour of cooled slag, dark grey with orange cracks, that hangs about the boulders of the slope with its mouth open.',
      backColor: C(0.24, 0.22, 0.21), bellyColor: C(0.46, 0.40, 0.36), finColor: C(0.30, 0.26, 0.24),
      spotColor: C(1.0, 0.42, 0.08), eyeColor: C(1.0, 0.70, 0.20),
      maxHealth: 90, cruiseSpeed: 0.9, sprintSpeed: 2.4, schoolSize: 1, groups: 0.8, altitude: 2, wagRate: 2.5,
      shape: { length: 1.1, height: 0.36, width: 0.3, noseSharpness: 0.1, tailFork: 0.1, dorsalFin: 0.12,
               spots: 20, spotSize: 0.035, jawLength: 0.12, mouthLine: 0.02, eyeSize: 0.03 }
    }),
    fish('embergoby', 'Ember Goby', 'boulders', 'torpedo', {
      alsoIn: ['shallows'], planets: [2], dodges: true,
      note: 'A tiny orange fish that sits on the rocks and is gone the moment anything goes for it - it sees a knife coming and darts aside, like the Fast Fish.',
      backColor: C(1.0, 0.50, 0.12), bellyColor: C(1.0, 0.84, 0.56), finColor: C(1.0, 0.30, 0.06),
      cruiseSpeed: 1.6, sprintSpeed: 7, turnRate: 5, schoolSize: 3, groups: 1.2, altitude: 0.6, wagRate: 10,
      shape: { length: 0.18, height: 0.18, width: 0.1, noseSharpness: 0.3, tailFork: 0.2, dorsalFin: 0.2, eyeSize: 0.09 }
    }),
    fish('sulphurpuffer', 'Sulphur Puffer', 'crystal', 'bulb', {
      alsoIn: ['meadow'], planets: [2], puffs: true,
      note: 'A bright yellow puffer of the Sulphur Caverns. Hit it and it blows up into a round yellow ball until it calms down.',
      backColor: C(0.92, 0.86, 0.14), bellyColor: C(1.0, 1.0, 0.70), finColor: C(0.70, 0.80, 0.18),
      eyeColor: C(0.06, 0.10, 0.02), spotColor: C(0.56, 0.52, 0.06),
      maxHealth: 26, cruiseSpeed: 0.8, sprintSpeed: 2.0, schoolSize: 2, groups: 1, wagRate: 3.5,
      shape: { length: 0.4, height: 0.38, width: 0.36, bellyPosition: 0.44, noseSharpness: 0.06, crossSection: 2.1,
               tailHeight: 0.18, tailSweep: 0.14, tailFork: 0, dorsalFin: 0.06, sideFin: 0.13, eyeSize: 0.08,
               backSpikes: 8, spots: 12, spotSize: 0.03 }
    }),
    fish('glassfish', 'Sulphur Glassfish', 'crystal', 'torpedo', {
      planets: [2], translucent: true, glow: 0.45,
      note: 'A see-through fish that glows faintly yellow, so in the Sulphur Caverns a school of them looks like a drift of lit glass.',
      backColor: C(0.96, 0.92, 0.40), bellyColor: C(1.0, 1.0, 0.76), finColor: C(1.0, 0.94, 0.50),
      schoolSize: 7, groups: 1.2, altitude: 3, wagRate: 7,
      shape: { length: 0.26, height: 0.24, width: 0.08, tailFork: 0.5, eyeSize: 0.07 }
    }),
    fish('emberlantern', 'Ember Lantern', 'trench', 'bulb', {
      alsoIn: ['abyss'], planets: [2], glow: 0.55, bubbleInterval: [1.5, 4],
      note: 'A round black fish of the Burning Trench with a glowing ember of a belly, so all you see in the dark is an orange light drifting past, trailing bubbles.',
      backColor: C(0.10, 0.05, 0.04), bellyColor: C(1.0, 0.46, 0.08), finColor: C(0.40, 0.12, 0.04),
      eyeColor: C(1.0, 0.86, 0.40),
      schoolSize: 2, groups: 1.5, altitude: 6, wagRate: 3,
      shape: { length: 0.5, height: 0.42, width: 0.36, bellyPosition: 0.45, noseSharpness: 0.05,
               tailHeight: 0.22, tailFork: 0.2, jawLength: 0.12, eyeSize: 0.08 }
    }),
    fish('gloomskate', 'Gloom Skate', 'trench', 'ray', {
      alsoIn: ['abyss'], planets: [2],
      note: 'A black skate with a faint red glow along the edges of its wings, gliding over the bottom of the Burning Trench.',
      backColor: C(0.08, 0.05, 0.05), bellyColor: C(0.40, 0.20, 0.16), finColor: C(0.90, 0.20, 0.08), glow: 0.25,
      maxHealth: 50, cruiseSpeed: 1.2, schoolSize: 1, groups: 1, altitude: 1.4, wagRate: 1.6,
      shape: { skateTail: true, roundWings: true, length: 1.2, height: 0.05, width: 0.62, bellyPosition: 0.36, noseSharpness: 0.55, crossSection: 1.6,
               tailHeight: 0.04, tailSweep: 0.62, tailFork: 0, dorsalFin: 0, ventralFin: 0, sideFin: 0, eyeSize: 0.024, spineSegments: 18 }
    }),
    fish('ochrebutterfly', 'Ochre Butterflyfish', 'coldreef', 'disc', {
      planets: [2],
      note: 'A round flat yellow-brown fish with bold dark bands, picking at the Ochre Reef in pairs.',
      backColor: C(0.92, 0.70, 0.24), bellyColor: C(1.0, 0.92, 0.70), finColor: C(0.80, 0.48, 0.12),
      stripeColor: C(0.24, 0.14, 0.06),
      schoolSize: 2, groups: 2, altitude: 2.5, wagRate: 5,
      shape: { length: 0.3, height: 0.8, width: 0.08, stripes: 3, boldStripes: true, dorsalFin: 0.3, ventralFin: 0.26,
               spineSegments: 30, eyeSize: 0.06 }
    }),
    fish('ochrebox', 'Ochre Boxfish', 'coldreef', 'boxy', {
      alsoIn: ['coral'], planets: [2],
      note: 'A little square yellow fish with black spots, paddling slowly round the Ochre Reef like a lost toy.',
      backColor: C(0.96, 0.80, 0.16), bellyColor: C(1.0, 0.94, 0.60), finColor: C(0.90, 0.60, 0.10),
      spotColor: C(0.10, 0.08, 0.04),
      cruiseSpeed: 0.7, schoolSize: 2, groups: 1.5, altitude: 2, wagRate: 6,
      shape: { length: 0.3, height: 0.32, width: 0.3, crossSection: 4, tailFork: 0.1, spots: 14, spotSize: 0.04, eyeSize: 0.07 }
    }),
    fish('isleleaper', 'Isle Leaper', 'islet', 'arrow', {
      alsoIn: ['shallows'], planets: [2], dodges: true,
      note: 'A slim orange-and-white fish round Lizard Isle, so quick it dodges a knife before it lands.',
      backColor: C(1.0, 0.56, 0.18), bellyColor: C(1.0, 0.96, 0.90), finColor: C(1.0, 0.84, 0.40),
      cruiseSpeed: 3, sprintSpeed: 8.5, turnRate: 5, schoolSize: 4, groups: 1.2, altitude: 2.5, wagRate: 11,
      shape: { length: 0.34, height: 0.16, width: 0.09, noseSharpness: 0.85, tailFork: 0.7, eyeSize: 0.05 }
    }),
    fish('volcanosunfish', 'Volcano Sunfish', 'islet', 'disc', {
      alsoIn: ['shallows'], planets: [2],
      note: 'A huge round flat fish, a metre and a half tall, the orange of a lava flow, lying on its side at the surface off Lizard Isle to soak up the heat.',
      backColor: C(0.96, 0.44, 0.10), bellyColor: C(1.0, 0.80, 0.50), finColor: C(0.90, 0.30, 0.06),
      maxHealth: 120, cruiseSpeed: 0.7, sprintSpeed: 1.8, turnRate: 0.8, schoolSize: 1, groups: 0.6, altitude: 4, wagRate: 1.2,
      shape: { length: 1.5, height: 1.1, width: 0.12, dorsalFin: 0.5, ventralFin: 0.5, tailHeight: 0.3, tailFork: 0, eyeSize: 0.03 }
    }),
    fish('cinderminnow', 'Cinder Minnow', 'kings', 'torpedo', {
      alsoIn: ['abyss'], planets: [2],
      note: 'A tiny charcoal-grey fish with an orange belly, in big flickering schools over the Cinder Basin.',
      backColor: C(0.18, 0.16, 0.15), bellyColor: C(1.0, 0.50, 0.14), finColor: C(0.30, 0.26, 0.24),
      schoolSize: 12, groups: 1, altitude: 3, wagRate: 9,
      shape: { length: 0.16, height: 0.22, width: 0.08, tailFork: 0.5, eyeSize: 0.06 }
    }),
    fish('basinghost', 'Basin Ghost', 'kings', 'ribbon', {
      alsoIn: ['trench'], planets: [2], translucent: true, glow: 0.4,
      note: 'A long see-through ribbon of a fish with a faint orange glow inside it, rippling slowly through the dark of the Cinder Basin.',
      backColor: C(0.96, 0.66, 0.40), bellyColor: C(1.0, 0.86, 0.66), finColor: C(1.0, 0.56, 0.24),
      cruiseSpeed: 1.0, schoolSize: 1, groups: 1.2, altitude: 5, wagRate: 2,
      shape: { length: 1.4, height: 0.1, width: 0.04, dorsalFin: 0.08, tailHeight: 0.1, bodySegments: 6, bodySwing: 0.3,
               spineSegments: 28, eyeSize: 0.012 }
    }),
    fish('flareribbon', 'Flare Ribbonfish', 'farkelp', 'ribbon', {
      alsoIn: ['kelp'], planets: [2],
      note: 'A long gold ribbon of a fish with a red fin running its whole length, rippling through the Flare Forest like a flag.',
      backColor: C(1.0, 0.76, 0.20), bellyColor: C(1.0, 0.92, 0.60), finColor: C(0.96, 0.20, 0.06),
      cruiseSpeed: 1.2, schoolSize: 1, groups: 1.5, altitude: 4, wagRate: 2.4,
      shape: { length: 1.2, height: 0.1, width: 0.04, dorsalFin: 0.12, tailHeight: 0.12, bodySegments: 6, bodySwing: 0.3,
               spineSegments: 28, eyeSize: 0.014 }
    }),
    fish('magmawrasse', 'Magma Wrasse', 'coral', 'torpedo', {
      alsoIn: ['tentacles'], planets: [2],
      note: 'A bright red wrasse with yellow bands that busies itself round the Magma Reef, never still for a moment.',
      backColor: C(0.94, 0.14, 0.06), bellyColor: C(1.0, 0.70, 0.30), finColor: C(1.0, 0.80, 0.16),
      stripeColor: C(1.0, 0.86, 0.20),
      schoolSize: 4, groups: 1.5, altitude: 2, wagRate: 7,
      shape: { length: 0.34, height: 0.26, width: 0.11, noseSharpness: 0.5, tailFork: 0.3,
               stripes: 4, boldStripes: true, spineSegments: 30, eyeSize: 0.05 }
    }),
    fish('lashtail', 'Lashtail', 'tentacles', 'eel', {
      alsoIn: ['coral'], planets: [2],
      note: 'A small red-and-white banded eel that weaves among the tentacles of the Lash Grounds and never seems to get stung.',
      backColor: C(0.96, 0.92, 0.88), bellyColor: C(1.0, 1.0, 0.96), finColor: C(0.80, 0.10, 0.06),
      stripeColor: C(0.86, 0.10, 0.06),
      schoolSize: 1, groups: 1.5, altitude: 1.5, wagRate: 3,
      shape: { length: 0.9, height: 0.07, width: 0.06, stripes: 8, boldStripes: true, bodySegments: 6, bodySwing: 0.3,
               spineSegments: 32, eyeSize: 0.015 }
    }),
    fish('saffronbutterfly', 'Saffron Butterflyfish', 'meadow', 'disc', {
      alsoIn: ['farkelp'], planets: [2],
      note: 'A tall round saffron-yellow fish with a black eye-stripe, fluttering over the Saffron Meadow in pairs.',
      backColor: C(1.0, 0.76, 0.10), bellyColor: C(1.0, 0.94, 0.60), finColor: C(1.0, 0.56, 0.06),
      schoolSize: 2, groups: 2, altitude: 2.5, wagRate: 5,
      shape: { length: 0.3, height: 0.82, width: 0.08, dorsalFin: 0.3, ventralFin: 0.26, eyeSize: 0.06, eyeRing: true }
    }),

    fish('firefin', 'Fire Fin', 'vents', 'torpedo', {
      alsoIn: ['shallows', 'coral'], planets: [2], flicker: true,
      note: 'A dark red fish with enormous fins the colours of a flame - red at the root, orange, then yellow at the tips - ' +
            'and a glow round it that flickers and dances like real fire. It looks as if it is burning. It is not, and it is harmless.',
      backColor: C(0.56, 0.06, 0.04), bellyColor: C(0.96, 0.42, 0.10), finColor: C(1.0, 0.62, 0.08),
      eyeColor: C(1.0, 0.92, 0.50), glow: 0.3,
      maxHealth: 20, cruiseSpeed: 1.3, sprintSpeed: 3.8, turnRate: 2.4,
      schoolSize: 3, groups: 2.5, altitude: 3, wagRate: 6,
      shape: { length: 0.36, height: 0.26, width: 0.11, noseSharpness: 0.5,
               tailHeight: 0.85, tailSweep: 0.5, tailFork: 0.35, dorsalFin: 0.5, ventralFin: 0.22, sideFin: 0.24, eyeSize: 0.06 }
    }),

    fish('embervail', 'Ember Veilfish', 'coral', 'torpedo', {
      alsoIn: ['farkelp', 'meadow'], planets: [2], glow: 0.3,
      note: 'A slow, graceful fish trailing long flowing veils of fin above, below and behind it, coloured like a bed of ' +
            'embers - deep orange shading to glowing red at the edges. It drifts more than it swims, and the veils ' +
            'billow after it like smoke over a fire.',
      backColor: C(0.96, 0.42, 0.10), bellyColor: C(1.0, 0.76, 0.36), finColor: C(0.90, 0.16, 0.06),
      eyeColor: C(0.12, 0.04, 0.02),
      maxHealth: 16, cruiseSpeed: 0.8, sprintSpeed: 2.4, turnRate: 1.8,
      schoolSize: 3, groups: 3, altitude: 3, wagRate: 3,
      shape: { length: 0.3, height: 0.28, width: 0.11, noseSharpness: 0.45, bellyPosition: 0.4,
               tailHeight: 1.1, tailSweep: 1.0, tailFork: 0.15, dorsalFin: 0.6, ventralFin: 0.45, sideFin: 0.22,
               eyeSize: 0.06, eyeRing: true }
    }),

    // --- Vireth, the third shoal -------------------------------------------
    fish('ashseahorse', 'Ash Seahorse', 'plateau', 'seahorse', {
      alsoIn: ['boulders'], planets: [2], upright: true,
      note: 'A grey seahorse speckled like soot, with orange eyes, clinging upright to the ash and almost invisible until it moves.',
      backColor: C(0.46, 0.45, 0.42), bellyColor: C(0.72, 0.70, 0.66), finColor: C(0.30, 0.29, 0.27),
      eyeColor: C(1.0, 0.50, 0.10), schoolSize: 2, groups: 1, cruiseSpeed: 0.4, altitude: 1.4,
      shape: { length: 0.24, belly: 1.1, snout: 0.16, spots: 10, eyeSize: 0.04 }
    }),
    fish('embersquid', 'Ember Squid', 'shallows', 'squid', {
      alsoIn: ['coral'], planets: [2], glow: 0.4,
      note: 'Little squid that glow like sparks, darting over the Ember Flats in quick bright schools.',
      backColor: C(1.0, 0.46, 0.10), bellyColor: C(1.0, 0.80, 0.40), finColor: C(1.0, 0.30, 0.06),
      schoolSize: 6, groups: 1.2, altitude: 3,
      shape: { length: 0.3, width: 0.08, mantle: 0.45, fins: 0.18, eyeSize: 0.34, spots: 4 }
    }),
    fish('magmaclown', 'Magma Clownfish', 'coral', 'disc', {
      alsoIn: ['tentacles'], planets: [2],
      note: 'A little orange fish with bold black bands, never far from the tentacles of the Lash Grounds and the Magma Reef.',
      backColor: C(1.0, 0.40, 0.06), bellyColor: C(1.0, 0.70, 0.30), finColor: C(0.10, 0.04, 0.02),
      stripeColor: C(0.06, 0.03, 0.02),
      schoolSize: 3, groups: 1.5, altitude: 1.6, wagRate: 7,
      shape: { length: 0.16, height: 0.55, width: 0.12, stripes: 3, boldStripes: true, spineSegments: 30, eyeSize: 0.08 }
    }),
    fish('cindermoray', 'Cinder Moray', 'boulders', 'eel', {
      alsoIn: ['vents'], planets: [2],
      note: 'A thick charcoal-black moray with glowing orange speckles, that pokes its head out between the boulders and gapes. It looks fierce; it eats only shrimp.',
      backColor: C(0.12, 0.10, 0.09), bellyColor: C(0.30, 0.22, 0.18), finColor: C(0.20, 0.14, 0.12),
      spotColor: C(1.0, 0.46, 0.10), eyeColor: C(1.0, 0.80, 0.30),
      maxHealth: 50, cruiseSpeed: 1.0, schoolSize: 1, groups: 1.2, altitude: 1, wagRate: 2.4,
      shape: { length: 1.3, height: 0.09, width: 0.08, spots: 22, spotSize: 0.02, jawLength: 0.12, mouthLine: 0.02,
               bodySegments: 6, bodySwing: 0.28, spineSegments: 32, eyeSize: 0.016 }
    }),
    fish('flameshrimp', 'Flame Shrimp', 'vents', 'shrimp', {
      alsoIn: ['coral'], planets: [2], glow: 0.45,
      note: 'Tiny glowing red shrimp that swarm over the vents of the Boiling Field like a cloud of sparks.',
      backColor: C(1.0, 0.24, 0.06), bellyColor: C(1.0, 0.62, 0.30), finColor: C(1.0, 0.40, 0.10),
      schoolSize: 8, groups: 1, altitude: 1,
      shape: { length: 0.12, height: 0.2, width: 0.1, antennae: 1.4, legPairs: 4, tailFork: 0.2 }
    }),
    fish('ochregrouper', 'Ochre Grouper', 'coldreef', 'bulb', {
      planets: [2],
      note: 'A big lazy ochre fish with brown blotches, a metre long, hanging in the shade of the Ochre Reef.',
      backColor: C(0.76, 0.54, 0.20), bellyColor: C(0.94, 0.82, 0.56), finColor: C(0.60, 0.38, 0.14),
      spotColor: C(0.40, 0.24, 0.10), maxHealth: 80, cruiseSpeed: 0.8, schoolSize: 1, groups: 1, altitude: 2, wagRate: 2.4,
      shape: { length: 1.0, height: 0.34, width: 0.28, noseSharpness: 0.1, tailFork: 0.1, dorsalFin: 0.14,
               spots: 16, spotSize: 0.05, jawLength: 0.1, mouthLine: 0.02, eyeSize: 0.03 }
    }),
    fish('smokeray', 'Smoke Ray', 'kings', 'ray', {
      alsoIn: ['abyss'], planets: [2], translucent: true,
      note: 'A pale grey see-through ray, like a drift of smoke, gliding low over the Cinder Basin.',
      backColor: C(0.62, 0.60, 0.58), bellyColor: C(0.84, 0.82, 0.80), finColor: C(0.50, 0.48, 0.46),
      maxHealth: 40, cruiseSpeed: 1.1, schoolSize: 1, groups: 1, altitude: 1.6, wagRate: 1.6,
      shape: { length: 1.2, height: 0.05, width: 0.64, bellyPosition: 0.36, noseSharpness: 0.55, crossSection: 1.6,
               tailHeight: 0.04, tailSweep: 0.62, tailFork: 0, dorsalFin: 0, ventralFin: 0, sideFin: 0, eyeSize: 0.024, spineSegments: 18 }
    }),
    fish('burntcuda', 'Burnt Barracuda', 'abyss', 'arrow', {
      alsoIn: ['trench', 'kings'], planets: [2],
      note: 'A long silver-and-charcoal barracuda, a metre and a half of it, that hangs perfectly still over the Smoulder Plain and then is suddenly somewhere else.',
      backColor: C(0.22, 0.22, 0.23), bellyColor: C(0.80, 0.80, 0.80), finColor: C(0.16, 0.16, 0.17),
      maxHealth: 60, cruiseSpeed: 2.2, sprintSpeed: 9, turnRate: 2.6, schoolSize: 3, groups: 0.6, altitude: 6, wagRate: 4,
      shape: { length: 1.5, height: 0.1, width: 0.07, noseSharpness: 0.9, bellyPosition: 0.4, tailFork: 0.7,
               jawLength: 0.12, stripes: 6, eyeSize: 0.02, spineSegments: 24 }
    }),
    fish('glowtetra', 'Ember Tetra', 'trench', 'torpedo', {
      alsoIn: ['abyss'], planets: [2], glow: 0.5,
      note: 'Tiny fish with a glowing orange stripe down each side, in schools that look like a string of lights wandering through the dark of the Burning Trench.',
      backColor: C(1.0, 0.50, 0.12), bellyColor: C(1.0, 0.80, 0.50), finColor: C(1.0, 0.30, 0.08),
      schoolSize: 12, groups: 0.8, altitude: 4, wagRate: 10,
      shape: { length: 0.12, height: 0.24, width: 0.08, tailFork: 0.5, eyeSize: 0.08 }
    }),
    fish('pumicefish', 'Pumice Fish', 'plateau', 'bulb', {
      alsoIn: ['islet'], planets: [2],
      note: 'A round pale-grey fish full of little holes like a lump of pumice, so light it bobs about near the surface.',
      backColor: C(0.80, 0.78, 0.74), bellyColor: C(0.92, 0.90, 0.86), finColor: C(0.70, 0.68, 0.64),
      spotColor: C(0.46, 0.44, 0.40),
      schoolSize: 3, groups: 1.8, altitude: 14, cruiseSpeed: 0.6, wagRate: 3,
      shape: { length: 0.34, height: 0.42, width: 0.4, bellyPosition: 0.48, noseSharpness: 0.05, crossSection: 2,
               tailHeight: 0.18, tailFork: 0.1, spots: 26, spotSize: 0.035, eyeSize: 0.06 }
    }),
    fish('saffronshrimp', 'Saffron Shrimp', 'meadow', 'shrimp', {
      planets: [2],
      note: 'Little yellow shrimp that hop about the Saffron Meadow in clouds whenever anything swims past.',
      backColor: C(1.0, 0.82, 0.16), bellyColor: C(1.0, 0.94, 0.60), finColor: C(1.0, 0.60, 0.10),
      schoolSize: 7, groups: 1, altitude: 0.8,
      shape: { length: 0.14, height: 0.2, width: 0.1, antennae: 1.2, legPairs: 4, tailFork: 0.2 }
    }),
    fish('lashpipe', 'Lash Pipefish', 'tentacles', 'ribbon', {
      alsoIn: ['coral'], planets: [2],
      note: 'A thin red pipe of a fish, as long as your arm and as thick as your finger, drifting upright among the tentacles like one of them.',
      backColor: C(0.84, 0.16, 0.10), bellyColor: C(1.0, 0.56, 0.36), finColor: C(1.0, 0.70, 0.30),
      cruiseSpeed: 0.4, schoolSize: 2, groups: 1, altitude: 1.5, wagRate: 2,
      shape: { length: 0.6, height: 0.05, width: 0.04, dorsalFin: 0.04, tailHeight: 0.1, spineSegments: 24, eyeSize: 0.02 }
    }),
    fish('sparkpuffer', 'Spark Puffer', 'vents', 'bulb', {
      alsoIn: ['coral'], planets: [2], shock: true, shockDamage: 12,
      note: 'Vireth\'s Elec Puffer: orange with crackling yellow spots. Hit it and it blows up round and shocks whatever hit it - it hurts, and for a second you cannot move.',
      backColor: C(0.96, 0.46, 0.08), bellyColor: C(1.0, 0.86, 0.50), finColor: C(1.0, 0.90, 0.20),
      eyeColor: C(0.10, 0.06, 0.02), glow: 0.3, spotColor: C(1.0, 0.94, 0.30),
      maxHealth: 30, cruiseSpeed: 0.8, sprintSpeed: 2.0, schoolSize: 2, groups: 1, wagRate: 3.5,
      shape: { length: 0.40, height: 0.40, width: 0.38, bellyPosition: 0.42, noseSharpness: 0.05, crossSection: 2.1,
               tailHeight: 0.18, tailSweep: 0.14, tailFork: 0, dorsalFin: 0.06, sideFin: 0.13, eyeSize: 0.08,
               backSpikes: 7, spots: 16, spotSize: 0.035 }
    }),
    fish('scorchlion', 'Scorch Lionfish', 'coral', 'torpedo', {
      alsoIn: ['farkelp'], planets: [2],
      note: 'A red-and-white striped fish with a crown of long spiny fins fanned out all round it, hanging still on the Magma Reef as if it owns it.',
      backColor: C(0.94, 0.90, 0.86), bellyColor: C(1.0, 0.96, 0.92), finColor: C(0.86, 0.16, 0.08),
      stripeColor: C(0.80, 0.12, 0.06),
      maxHealth: 30, cruiseSpeed: 0.6, schoolSize: 1, groups: 3.5, altitude: 2, wagRate: 3,
      shape: { length: 0.4, height: 0.3, width: 0.12, stripes: 6, boldStripes: true, dorsalFin: 0.55, ventralFin: 0.35,
               sideFin: 0.5, backSpikes: 10, spineSegments: 32, eyeSize: 0.05 }
    }),
    fish('isleparrot', 'Isle Parrotfish', 'islet', 'torpedo', {
      alsoIn: ['shallows', 'coral'], planets: [2],
      note: 'A chunky red-and-gold parrotfish with a beak, crunching away at the rocks round Lizard Isle.',
      backColor: C(0.90, 0.22, 0.12), bellyColor: C(1.0, 0.80, 0.30), finColor: C(1.0, 0.66, 0.10),
      schoolSize: 2, groups: 1.2, altitude: 2, wagRate: 5,
      shape: { length: 0.55, height: 0.3, width: 0.16, noseSharpness: 0.15, tailFork: 0.25, dorsalFin: 0.16,
               jawLength: 0.06, mouthLine: 0.02, eyeSize: 0.05 }
    }),
    fish('flarecoin', 'Flare Coin', 'farkelp', 'disc', {
      alsoIn: ['meadow', 'kelp'], planets: [2],
      note: 'A flat round gold fish no bigger than a coin, in big shimmering schools that flash in the light of the Flare Forest.',
      backColor: C(1.0, 0.80, 0.22), bellyColor: C(1.0, 0.94, 0.66), finColor: C(1.0, 0.60, 0.12),
      schoolSize: 10, groups: 0.8, altitude: 3, wagRate: 9,
      shape: { length: 0.1, height: 0.8, width: 0.06, eyeSize: 0.09 }
    }),

    fish('gloomfin', 'Gloomfin', 'trench', 'bulb', {
      planets: [2], lurker: true, glassFins: true,
      note: 'A dark purple fish of the cold bottom of the Burning Trench, with fins as clear as glass and a line of tiny ' +
            'glowing dots along its back like stars. It does not chase anything. It floats still, puts its lights out, ' +
            'and waits - and when a small fish swims close it flashes every dot at once, stunning it, and gulps it down. ' +
            'Quiet, sneaky, a little creepy, and beautiful when it lights up.',
      backColor: C(0.17, 0.05, 0.26), bellyColor: C(0.30, 0.14, 0.40), finColor: C(0.86, 0.82, 1.0),
      eyeColor: C(0.70, 0.62, 1.0),
      maxHealth: 40, cruiseSpeed: 0.6, sprintSpeed: 1.8, turnRate: 1.2,
      schoolSize: 1, groups: 2, altitude: 4, wagRate: 2,
      shape: { length: 0.7, height: 0.32, width: 0.2, bellyPosition: 0.38, noseSharpness: 0.15,
               tailHeight: 0.6, tailSweep: 0.45, tailFork: 0.2, dorsalFin: 0.45, ventralFin: 0.3, sideFin: 0.3,
               jawLength: 0.2, mouthLine: 0.03, eyeSize: 0.05, eyeRing: true }
    }),

    fish('blublava', 'Blub Lava Mouth', 'vents', 'torpedo', {
      alsoIn: ['shallows', 'coral'], planets: [2], shootsBubbles: true, hotBubbles: true, glow: 0.35,
      note: 'A little guppy with a body like a lump of glowing lava and a big flame-coloured fan of a tail. Like Bubbly, ' +
            'it loves shooting bubbles - but these come out of a mouth full of lava-heat, glowing orange, and they burn. ' +
            'Swim up close and it shoots them at you.',
      backColor: C(0.96, 0.32, 0.06), bellyColor: C(1.0, 0.72, 0.24), finColor: C(1.0, 0.50, 0.08),
      eyeColor: C(0.10, 0.02, 0.02), spotColor: C(0.30, 0.06, 0.02),
      maxHealth: 12, cruiseSpeed: 1.0, sprintSpeed: 3.0, turnRate: 2.4,
      schoolSize: 3, groups: 1.5, altitude: 2.5, wagRate: 7,
      shape: { length: 0.2, height: 0.24, width: 0.1, noseSharpness: 0.4,
               tailHeight: 0.9, tailSweep: 0.55, tailFork: 0.05, dorsalFin: 0.3, sideFin: 0.1,
               spots: 10, spotSize: 0.05, eyeSize: 0.07, mouthLine: 0.03, jawLength: 0.08, jawTeeth: false }
    }),

    fish('lavalizard', 'Lava Lizard', 'islet', 'lizard', {
      planets: [2], diet: 'carnivore', groups: 0,
      note: 'A black lizard cracked all over with glowing orange, like cooling lava, with a pair of leathery red wings. ' +
            'It lives on Lizard Isle and guards it: come near and it lifts off the ground and flaps down at you, jaws open. ' +
            'It cannot follow you into deep water.',
      backColor: C(0.12, 0.08, 0.07), bellyColor: C(0.40, 0.16, 0.08), finColor: C(0.90, 0.30, 0.08),
      eyeColor: C(1.0, 0.84, 0.20), spotColor: C(1.0, 0.46, 0.08), glow: 0.25,
      maxHealth: 220, cruiseSpeed: 1.8, sprintSpeed: 6, turnRate: 2.2,
      senseRadius: 30, biteDamage: 10, biteInterval: 3,
      schoolSize: 1, altitude: 0.6, wagRate: 2.4,
      drops: { tooth: [2, 4], emberite: [1, 2] },
      shape: { length: 2.2, height: 0.22, width: 0.28, bellyPosition: 0.46,
               noseSharpness: 0.4, crossSection: 4.2, tailHeight: 0.07,
               tailSweep: 0.62, tailFork: 0, dorsalFin: 0, ventralFin: 0,
               sideFin: 0, eyeSize: 0.04, eyeRing: true, eyePosition: 0.11,
               mouthLine: 0.014, jawLength: 0.22, backSpikes: 10, spots: 18, spotSize: 0.035,
               legPairs: 2, legScale: 0.30, spineSegments: 16, radialSegments: 10 }
    }),

    // Vireth's leviathans.
    fish('komodolev', 'Komodo Lava Lizard Leviathan', 'volcano', 'lizard', {
      leviathan: true, markerColor: '#ff6a1a', planets: [2],
      diet: 'carnivore', groups: 0,
      note: 'A lava lizard the size of a bus: seven metres of black, crusted hide split with glowing orange, a heavy ' +
            'tail, a jaw full of ember-coloured teeth, and no wings - it does not need them. It owns Fire Mountain, walks ' +
            'its slopes and the shallows round its foot, and comes down the mountain at anything that sets foot on it. ' +
            'It cannot swim. Deep water is the only safe place near it.',
      backColor: C(0.10, 0.07, 0.06), bellyColor: C(0.34, 0.14, 0.08), finColor: C(0.80, 0.26, 0.06),
      eyeColor: C(1.0, 0.80, 0.20), spotColor: C(1.0, 0.44, 0.08), glow: 0.25,
      maxHealth: 2400, cruiseSpeed: 1.8, sprintSpeed: 6.6, turnRate: 1.6,
      senseRadius: 95, biteDamage: 30, biteInterval: 3,
      schoolSize: 1, altitude: 1.4, wagRate: 1.4,
      drops: { tooth: [8, 12], emberite: [5, 8], titanium: [4, 6] },
      shape: { length: 7, height: 0.2, width: 0.28, bellyPosition: 0.46,
               noseSharpness: 0.36, crossSection: 4.6, tailHeight: 0.07,
               tailSweep: 0.7, tailFork: 0, dorsalFin: 0, ventralFin: 0,
               sideFin: 0, eyeSize: 0.026, eyeRing: true, eyePosition: 0.1,
               mouthLine: 0.012, jawLength: 0.22, backSpikes: 14, spots: 30, spotSize: 0.02,
               hiddenTeeth: true, toothColors: [[1.0, 0.70, 0.30], [1.0, 0.50, 0.14]],
               legPairs: 2, legScale: 0.3, spineSegments: 22, radialSegments: 12 }
    }),
    // The Komodo Lava Lizard crossed with a Blue Eye, on its own island on
    // The Last World. Unlike the Komodo it goes into the sea after fish.
    fish('blazeye', 'Blazeye Komodo Leviathan', 'penguins', 'lizard', {
      leviathan: true, markerColor: '#46b8ff', planets: [5],
      diet: 'carnivore', groups: 0,
      note: 'Half Komodo Lava Lizard, half Blue Eye Leviathan: a bus-sized lizard with the Komodo\'s crusted hide and ' +
            'heavy tail, but white as a Blue Eye, its cracks glowing ice blue instead of orange, and two huge glowing ' +
            'blue eyes you can see from far off. It lives on Blazeye Isle and it is always hungry - again and again it ' +
            'walks down off the island into the sea, holding its breath, to drag fish out of the water, then climbs back ' +
            'up to eat. Anything that comes onto its island, or into its reef, it comes for.',
      backColor: C(0.86, 0.90, 0.94), bellyColor: C(0.98, 0.99, 1.0), finColor: C(0.20, 0.64, 1.0),
      eyeColor: C(0.30, 0.80, 1.0), spotColor: C(0.30, 0.74, 1.0), glow: 0.35,
      maxHealth: 2800, cruiseSpeed: 2.0, sprintSpeed: 6.8, turnRate: 1.6,
      senseRadius: 60, biteDamage: 32, biteInterval: 3,
      schoolSize: 1, altitude: 1.4, wagRate: 1.4,
      drops: { tooth: [8, 12], emberite: [3, 5], titanium: [4, 6] },
      shape: { length: 8, height: 0.2, width: 0.28, bellyPosition: 0.46,
               noseSharpness: 0.36, crossSection: 4.6, tailHeight: 0.07,
               tailSweep: 0.7, tailFork: 0, dorsalFin: 0, ventralFin: 0,
               sideFin: 0, eyeSize: 0.04, eyeRing: true, eyePosition: 0.1, lizardEye: 2.2,
               mouthLine: 0.012, jawLength: 0.22, backSpikes: 14, spots: 30, spotSize: 0.02,
               hiddenTeeth: true, toothColors: [[0.80, 0.94, 1.0], [0.40, 0.80, 1.0]],
               legPairs: 2, legScale: 0.3, spineSegments: 22, radialSegments: 12 }
    }),
    fish('scorchmaw', 'Scorchmaw Leviathan', 'abyss', 'shark', {
      leviathan: true, markerColor: '#ff5a1e', planets: [2],
      diet: 'carnivore', groups: 0,
      note: 'Twenty metres of shark-shaped animal plated in black slag, glowing orange where the plates crack. It patrols the smoulder plain, circles what it finds, then charges.',
      backColor: C(0.10, 0.07, 0.06), bellyColor: C(0.52, 0.22, 0.10), finColor: C(1.0, 0.40, 0.06),
      eyeColor: C(1.0, 0.86, 0.20), glow: 0.2,
      maxHealth: 2600, cruiseSpeed: 3.0, sprintSpeed: 10, turnRate: 1.0,
      senseRadius: 60, biteDamage: 48, biteInterval: 4, schoolSize: 1, altitude: 20, wagRate: 1.5,
      shape: { length: 20, height: 0.17, width: 0.12, noseSharpness: 0.6, tailFork: 0.6, dorsalFin: 0.16,
               sideFin: 0.18, backSpikes: 9, slagPlates: true, eyeSize: 0.012, jawLength: 0.16, hiddenTeeth: true,
               toothColors: [[1.0, 0.86, 0.40], [1.0, 0.60, 0.20]], spineSegments: 22, radialSegments: 12 }
    }),
    fish('lashwyrm', 'Lashwyrm', 'tentacles', 'squid', {
      leviathan: true, markerColor: '#ffb020', planets: [2],
      diet: 'carnivore', groups: 0,
      note: 'A thirty-metre squid, gold and orange, over the lash grounds. Like the Kraken it watches, rushes and grabs - and it holds on harder. Cut it free.',
      backColor: C(0.86, 0.46, 0.06), bellyColor: C(1.0, 0.84, 0.50), finColor: C(0.96, 0.30, 0.06),
      eyeColor: C(0.10, 0.04, 0.02),
      maxHealth: 2800, cruiseSpeed: 2.8, sprintSpeed: 9, turnRate: 1.1,
      senseRadius: 70, biteDamage: 11, biteInterval: 1, schoolSize: 1, altitude: 14, wagRate: 0.8,
      shape: { length: 30, width: 0.06, mantle: 0.4, fins: 0.16, eyeSize: 0.4, spots: 14, spotSize: 0.1, radialSegments: 14 }
    }),
    fish('flarebell', 'Flarebell Leviathan', 'boulders', 'jelly', {
      leviathan: true, markerColor: '#ffd23c', planets: [2],
      drifter: true, upright: true, translucent: true, stings: true, diet: 'stinger', groups: 0,
      note: 'A jellyfish six metres across, burning yellow and red, with twenty-five metres of stinging tentacles hanging under it over the slag slope.',
      backColor: C(1.0, 0.80, 0.10), bellyColor: C(1.0, 0.40, 0.10), finColor: C(1.0, 0.24, 0.06), glow: 0.7,
      maxHealth: 1700, cruiseSpeed: 0.6, sprintSpeed: 1.0, turnRate: 0.6,
      senseRadius: 2, biteDamage: 16, schoolSize: 1, altitude: 20, wagRate: 0.9,
      shape: { bell: 3.0, bellHeight: 0.75, tentacleLength: 25, tentacles: 40, oralArms: 8 }
    }),
    fish('sunsteed', 'Sunsteed Leviathan', 'meadow', 'seahorse', {
      leviathan: true, markerColor: '#ff8c28', planets: [2],
      upright: true, diet: 'carnivore', groups: 0,
      note: 'A fifteen-metre seahorse the colour of a sunset, standing over the saffron meadow. Do not get in front of its head.',
      backColor: C(0.96, 0.36, 0.08), bellyColor: C(1.0, 0.82, 0.30), finColor: C(1.0, 0.56, 0.12),
      eyeColor: C(0.05, 0.02, 0.02), glow: 0.15,
      maxHealth: 2000, cruiseSpeed: 1.5, sprintSpeed: 3.4, turnRate: 0.9,
      senseRadius: 24, biteDamage: 42, biteInterval: 4, schoolSize: 1, altitude: 8, wagRate: 4,
      drops: {},
      shape: { length: 15, belly: 1.2, snout: 0.14, spots: 36, eyeSize: 0.026, radialSegments: 12 }
    }),

    fish('redglimmer', 'Red Glimmer', 'shallows', 'torpedo', {
      alsoIn: ['islet', 'kelp'], planets: [2],
      nests: true,
      // Only on Vireth: see planet.js.
      note: "Vireth's answer to the Glimmerfin: small, quick and bright as a coal, " +
            "with gold fins and a red mirror down each side. The first fish anyone sees here.",
      backColor: C(0.86, 0.16, 0.12), bellyColor: C(0.98, 0.84, 0.74), finColor: C(1.0, 0.72, 0.22),
      eyeColor: C(0.04, 0.02, 0.02), glow: 0.15,
      schoolSize: 10, groups: 6,
      shape: { length: 0.27, height: 0.26, width: 0.11, noseSharpness: 0.55, tailFork: 0.6, stripes: 4, sideFin: 0.12 }
    }),
    fish('anglerfish', 'Anglerfish', 'trench', 'bulb', {
      // Common down the trench; out on the open plain, only now and then.
      alsoIn: ['abyss'], rarity: { abyss: 0.06 },
      diet: 'ambusher',
      note: 'A round black fish that is mostly mouth, lined with long glassy ' +
            'teeth, with a rod growing off its forehead and a light on the end ' +
            'of it. In the dark of the trench the light is all you see - and ' +
            'all its prey see, until they are close enough to be eaten.',
      backColor: C(0.10, 0.09, 0.10), bellyColor: C(0.24, 0.20, 0.20), finColor: C(0.16, 0.14, 0.14),
      eyeColor: C(0.55, 0.62, 0.55), lureColor: C(0.45, 1.0, 0.85),
      maxHealth: 20, cruiseSpeed: 0.35, sprintSpeed: 1.6, turnRate: 1.4,
      senseRadius: 6, schoolSize: 1, groups: 2.2, altitude: 4, wagRate: 2.0,
      shape: { length: 0.55, height: 0.44, width: 0.36, bellyPosition: 0.45,
               noseSharpness: 0.04, crossSection: 2.2,
               tailHeight: 0.20, tailSweep: 0.16, tailFork: 0.1,
               dorsalFin: 0.06, ventralFin: 0.05, sideFin: 0.11,
               eyeSize: 0.03, eyePosition: 0.18, mouthLine: 0.01,
               // A huge mouth full of uneven, glassy fangs - always on show.
               jawLength: 0.30,
               toothColors: [[0.86, 0.90, 0.88], [0.72, 0.78, 0.76], [0.92, 0.94, 0.90]],
               lure: true, spineSegments: 16, radialSegments: 12 }
    }),
    fish('finfish', 'Fin Fish', 'shallows', 'torpedo', {
      alsoIn: ['coral'],
      note: 'All fin: a tall yellow sail along its back, nearly as high as the ' +
            'fish is long, and a broad tail to match. It raises the sail to ' +
            'look bigger than it is, which mostly works.',
      backColor: C(0.18, 0.42, 0.78), bellyColor: C(0.86, 0.90, 0.94), finColor: C(1.0, 0.78, 0.18),
      eyeColor: C(0.04, 0.04, 0.06),
      maxHealth: 12, cruiseSpeed: 1.6, sprintSpeed: 4.4, turnRate: 2.4,
      senseRadius: 9, schoolSize: 4, groups: 2.0, altitude: 2.5, wagRate: 5.5,
      shape: { length: 0.42, height: 0.17, width: 0.10, bellyPosition: 0.38,
               noseSharpness: 0.5, crossSection: 2.1,
               // The point of it: a sail of a dorsal fin, and a big tail.
               tailHeight: 0.42, tailSweep: 0.34, tailFork: 0.35,
               dorsalFin: 0.36, ventralFin: 0.08, sideFin: 0.13,
               eyeSize: 0.045, eyeRing: true, stripes: 0,
               spineSegments: 18, radialSegments: 11 }
    }),
    fish('oscar', 'Oscar', 'plateau', 'disc', {
      alsoIn: ['kelp'],
      note: 'A real fish: deep-bodied and dark olive, mottled orange-red, ' +
            'with a false eye ringed in orange just ahead of its tail so that ' +
            'whatever goes for its head goes for the wrong end. Curious about ' +
            'divers, and usually seen in pairs.',
      backColor: C(0.20, 0.24, 0.14), bellyColor: C(0.80, 0.42, 0.18), finColor: C(0.28, 0.24, 0.14),
      spotColor: C(0.92, 0.40, 0.12), eyespotColor: C(1.0, 0.50, 0.12),
      eyeColor: C(0.85, 0.20, 0.08),
      maxHealth: 16, cruiseSpeed: 1.2, sprintSpeed: 3.6, turnRate: 2.2,
      senseRadius: 8, schoolSize: 2, groups: 2.4, altitude: 2.5, wagRate: 4.5,
      shape: { length: 0.34, height: 0.38, width: 0.15, bellyPosition: 0.42,
               noseSharpness: 0.3, crossSection: 2.2,
               tailHeight: 0.30, tailSweep: 0.22, tailFork: 0.05,
               dorsalFin: 0.16, ventralFin: 0.10, sideFin: 0.12,
               eyeSize: 0.05, eyeRing: true, mouthLine: 0.01,
               spots: 22, spotSize: 0.038, eyespot: true,
               spineSegments: 16, radialSegments: 12 }
    }),
    fish('handfish', 'Spotted Handfish', 'shallows', 'bulb', {
      alsoIn: ['plateau'],
      // The whole animal: it lays a clutch and then does not leave it.
      nests: true,
      guards: true, guardRange: 15,
      note: 'A real fish, and a famously unlucky one: it walks the bottom on ' +
            'a pair of modified fins rather than swimming, and it will not ' +
            'leave its eggs. Come near the clutch and it puts itself between ' +
            'you and them - which works on most things and does not work on ' +
            'you at all.',
      backColor: C(0.88, 0.80, 0.64), bellyColor: C(0.98, 0.94, 0.86), finColor: C(0.84, 0.52, 0.30),
      spotColor: C(0.42, 0.20, 0.14),
      eyeColor: C(0.08, 0.06, 0.04),
      maxHealth: 14, cruiseSpeed: 0.7, sprintSpeed: 1.8, turnRate: 2.2,
      senseRadius: 12, schoolSize: 2, groups: 4, altitude: 0.7, wagRate: 2.4,
      drops: { titanium: [1, 1] },
      shape: { length: 0.22, height: 0.40, width: 0.26, bellyPosition: 0.34,
               noseSharpness: 0.2, crossSection: 2.4,
               tailHeight: 0.22, tailSweep: 0.14, tailFork: 0.1,
               dorsalFin: 0.20, ventralFin: 0.06,
               // The hands: one pair, held out and down, which is what it
               // props itself up on.
               sideFin: 0, legPairs: 1, legScale: 0.42, legDrop: 0.45,
               spots: 11, spotSize: 0.045,
               eyeSize: 0.065, eyeRing: true, eyePosition: 0.13, mouthLine: 0.02,
               spineSegments: 14, radialSegments: 11 }
    }),
    fish('spherefish', 'Sphere Fish', 'shallows', 'torpedo', {
      alsoIn: ['islet'],
      note: 'A ball with an eye and a tail. No spines, no teeth, no trick and ' +
            'no opinion - it is the roundest thing in the sea and it is ' +
            'entirely harmless.',
      backColor: C(0.95, 0.74, 0.26), bellyColor: C(1.0, 0.93, 0.70), finColor: C(0.98, 0.56, 0.22),
      eyeColor: C(0.05, 0.04, 0.03),
      maxHealth: 16, cruiseSpeed: 1.1, sprintSpeed: 2.6, turnRate: 2.0,
      schoolSize: 5, groups: 5, altitude: 3, wagRate: 5,
      // A sphere, and nothing but: the spindle peaks dead centre, the section
      // is a circle, and the height and the width are each half the length -
      // which makes the diameter the length. The nose sharpness is zero so
      // even the snout does not pinch in.
      shape: { length: 0.30, height: 0.5, width: 0.5, bellyPosition: 0.5,
               noseSharpness: 0, crossSection: 2,
               tailHeight: 0.16, tailSweep: 0.14, tailFork: 0.3,
               dorsalFin: 0.07, ventralFin: 0.05, sideFin: 0.09,
               eyeSize: 0.075, eyeRing: true, eyePosition: 0.16,
               spineSegments: 16, radialSegments: 14 }
    }),
    // --- More Sphere Fish: the same perfect ball, in other colours and sizes.
    fish('bluesphere', 'Blue Sphere', 'kelp', 'torpedo', {
      alsoIn: ['farkelp'],
      note: "A Sphere Fish in deep blue with a white belly, bobbing slowly through the kelp forest in little groups.",
      backColor: C(0.12, 0.34, 0.86), bellyColor: C(0.80, 0.90, 1.0), finColor: C(0.30, 0.62, 1.0),
      eyeColor: C(0.05, 0.04, 0.03),
      maxHealth: 16, cruiseSpeed: 1.0, sprintSpeed: 2.4, turnRate: 2.0, schoolSize: 4, groups: 2, altitude: 3, wagRate: 5,
      shape: { length: 0.32, height: 0.5, width: 0.5, bellyPosition: 0.5, noseSharpness: 0, crossSection: 2,
               tailHeight: 0.16, tailSweep: 0.14, tailFork: 0.3,
               dorsalFin: 0.07, ventralFin: 0.05, sideFin: 0.09,
               eyeSize: 0.075, eyeRing: true, eyePosition: 0.16,
               spineSegments: 16, radialSegments: 14 }
    }),
    fish('spottedsphere', 'Spotted Sphere', 'coral', 'torpedo', {
      alsoIn: ['shallows'],
      note: "A white Sphere Fish covered in black spots, round the reefs. It looks like a little floating ball of dice.",
      backColor: C(0.94, 0.94, 0.90), bellyColor: C(1.0, 1.0, 0.98), finColor: C(0.20, 0.20, 0.22),
      eyeColor: C(0.05, 0.04, 0.03),
      spotColor: C(0.06, 0.06, 0.08), maxHealth: 16, cruiseSpeed: 1.0, sprintSpeed: 2.4, turnRate: 2.0, schoolSize: 4, groups: 2, altitude: 3, wagRate: 5,
      shape: { length: 0.3, height: 0.5, width: 0.5, bellyPosition: 0.5, noseSharpness: 0, crossSection: 2,
               tailHeight: 0.16, tailSweep: 0.14, tailFork: 0.3,
               dorsalFin: 0.07, ventralFin: 0.05, sideFin: 0.09,
               eyeSize: 0.075, eyeRing: true, eyePosition: 0.16, spots: 14, spotSize: 0.05,
               spineSegments: 16, radialSegments: 14 }
    }),
    fish('glowsphere', 'Glow Sphere', 'abyss', 'torpedo', {
      alsoIn: ['trench'],
      note: "A Sphere Fish that makes its own light: a soft cyan ball drifting in the dark over the abyssal plain, like a lost lantern.",
      backColor: C(0.20, 0.80, 0.86), bellyColor: C(0.70, 1.0, 1.0), finColor: C(0.40, 1.0, 0.90),
      eyeColor: C(0.05, 0.04, 0.03),
      glow: 0.5, maxHealth: 16, cruiseSpeed: 0.8, sprintSpeed: 2.0, turnRate: 1.8, schoolSize: 3, groups: 0.7, altitude: 6, wagRate: 4,
      shape: { length: 0.34, height: 0.5, width: 0.5, bellyPosition: 0.5, noseSharpness: 0, crossSection: 2,
               tailHeight: 0.16, tailSweep: 0.14, tailFork: 0.3,
               dorsalFin: 0.07, ventralFin: 0.05, sideFin: 0.09,
               eyeSize: 0.075, eyeRing: true, eyePosition: 0.16,
               spineSegments: 16, radialSegments: 14 }
    }),
    fish('giantsphere', 'Giant Sphere', 'plateau', 'torpedo', {
      alsoIn: ['boulders'],
      note: "A Sphere Fish a metre and a half across - a great orange ball rolling slowly through the water over the plateau. Still harmless. Still round.",
      backColor: C(0.92, 0.50, 0.14), bellyColor: C(1.0, 0.86, 0.60), finColor: C(0.96, 0.36, 0.10),
      eyeColor: C(0.05, 0.04, 0.03),
      maxHealth: 90, cruiseSpeed: 1.0, sprintSpeed: 2.2, turnRate: 1.2, schoolSize: 1, groups: 0.4, altitude: 5, wagRate: 2.5,
      shape: { length: 1.5, height: 0.5, width: 0.5, bellyPosition: 0.5, noseSharpness: 0, crossSection: 2,
               tailHeight: 0.16, tailSweep: 0.14, tailFork: 0.3,
               dorsalFin: 0.07, ventralFin: 0.05, sideFin: 0.09,
               eyeSize: 0.075, eyeRing: true, eyePosition: 0.16,
               spineSegments: 16, radialSegments: 14 }
    }),
    fish('embersphere', 'Ember Sphere', 'shallows', 'torpedo', {
      alsoIn: ['kelp'], planets: [2],
      note: "The Sphere Fish of Vireth: a glowing red-orange ball, like a hot coal with a tail, over the ember flats.",
      backColor: C(0.94, 0.24, 0.06), bellyColor: C(1.0, 0.72, 0.30), finColor: C(1.0, 0.86, 0.20),
      eyeColor: C(0.05, 0.04, 0.03),
      glow: 0.3, maxHealth: 16, cruiseSpeed: 1.0, sprintSpeed: 2.4, turnRate: 2.0, schoolSize: 4, groups: 2, altitude: 3, wagRate: 5,
      shape: { length: 0.3, height: 0.5, width: 0.5, bellyPosition: 0.5, noseSharpness: 0, crossSection: 2,
               tailHeight: 0.16, tailSweep: 0.14, tailFork: 0.3,
               dorsalFin: 0.07, ventralFin: 0.05, sideFin: 0.09,
               eyeSize: 0.075, eyeRing: true, eyePosition: 0.16,
               spineSegments: 16, radialSegments: 14 }
    }),
    fish('ashsphere', 'Ash Sphere', 'plateau', 'torpedo', {
      alsoIn: ['boulders'], planets: [2],
      note: "A grey Sphere Fish with orange eyes from the Ash Plateau - a little round lump of ash that swims.",
      backColor: C(0.46, 0.45, 0.43), bellyColor: C(0.82, 0.80, 0.76), finColor: C(0.60, 0.58, 0.54),
      eyeColor: C(1.0, 0.50, 0.10),
      maxHealth: 16, cruiseSpeed: 1.0, sprintSpeed: 2.4, turnRate: 2.0, schoolSize: 4, groups: 0.6, altitude: 3, wagRate: 5,
      shape: { length: 0.3, height: 0.5, width: 0.5, bellyPosition: 0.5, noseSharpness: 0, crossSection: 2,
               tailHeight: 0.16, tailSweep: 0.14, tailFork: 0.3,
               dorsalFin: 0.07, ventralFin: 0.05, sideFin: 0.09,
               eyeSize: 0.075, eyeRing: true, eyePosition: 0.16,
               spineSegments: 16, radialSegments: 14 }
    }),

    fish('bubblepeep', 'Bubblepeep', 'shallows', 'bulb', {
      alsoIn: ['islet'],
      note: "Round, slow and comically wide-eyed. Bumps into things.",
      // Round, slow, comically wide-eyed. Easy knife practice.
      backColor: C(0.95, 0.55, 0.18), bellyColor: C(1.0, 0.92, 0.70), finColor: C(1.0, 0.80, 0.45),
      cruiseSpeed: 1.2, sprintSpeed: 3.0, schoolSize: 4, groups: 4, wagRate: 5,
      shape: { length: 0.34, height: 0.34, width: 0.30, bellyPosition: 0.34, noseSharpness: 0.1,
               crossSection: 2.2, tailHeight: 0.26, tailFork: 0.15, dorsalFin: 0.10, sideFin: 0.16, eyeSize: 0.095 }
    }),

    // -------------------------------------------------------------- Kelp Forest
    fish('bladefish', 'Bladefish', 'kelp', 'ribbon', {
      nests: true,
      note: "Tall, flat and green. Turns edge-on and vanishes into the kelp.",
      // Tall, flat and green - hides edge-on between kelp stalks.
      backColor: C(0.16, 0.42, 0.14), bellyColor: C(0.72, 0.80, 0.45), finColor: C(0.28, 0.55, 0.20),
      maxHealth: 18, schoolSize: 5, groups: 5, altitude: 5, wagRate: 4.5,
      shape: { length: 0.58, height: 0.30, width: 0.045, bellyPosition: 0.30, noseSharpness: 0.7,
               tailHeight: 0.24, tailSweep: 0.30, tailFork: 0.10, dorsalFin: 0.22, ventralFin: 0.16,
               sideFin: 0.08, eyeSize: 0.035, spineSegments: 18 }
    }),
    fish('stickfish', 'Stick Fish', 'kelp', 'eel', {
      note: 'A twig with an eye on it. Hangs vertically among the stalks and ' +
            'barely moves, which works until it has to go somewhere.',
      backColor: C(0.36, 0.30, 0.16), bellyColor: C(0.62, 0.56, 0.34), finColor: C(0.30, 0.26, 0.14),
      eyeColor: C(0.10, 0.08, 0.04),
      maxHealth: 10, cruiseSpeed: 0.7, sprintSpeed: 2.8, turnRate: 1.1,
      schoolSize: 3, groups: 6, altitude: 3.2,
      // Barely bends. It is a stick, and it drifts like one.
      wagRate: 1.1,
      shape: { length: 0.95, height: 0.035, width: 0.030, bellyPosition: 0.45,
               noseSharpness: 0.85, crossSection: 1.8, tailHeight: 0.035,
               tailSweep: 0.10, tailFork: 0, dorsalFin: 0.015, ventralFin: 0,
               sideFin: 0.02, eyeSize: 0.022, spineSegments: 20, radialSegments: 7 }
    }),
    fish('claunch', 'Claunch Fish', 'kelp', 'diamond', {
      alsoIn: ['plateau'],
      // Faces down what would chase anything else away.
      confronts: true, pinches: true, knockback: 0.35,
      note: 'A stocky fish that holds one big claw out in front of it. It does ' +
            'not run: a stalker, a shark or a diver that comes near gets turned ' +
            'on and faced down, claw first - and anything that comes right up ' +
            'to it gets pinched.',
      backColor: C(0.36, 0.20, 0.52), bellyColor: C(0.84, 0.76, 0.88), finColor: C(0.90, 0.46, 0.20),
      eyeColor: C(0.95, 0.70, 0.10),
      maxHealth: 22, cruiseSpeed: 1.3, sprintSpeed: 3.2, turnRate: 3.0,
      senseRadius: 7, biteDamage: 4, schoolSize: 1, groups: 3.0, altitude: 2, wagRate: 4,
      shape: { length: 0.36, height: 0.30, width: 0.16, bellyPosition: 0.40,
               noseSharpness: 0.3, crossSection: 2.4,
               tailHeight: 0.26, tailSweep: 0.18, tailFork: 0.15,
               dorsalFin: 0.10, ventralFin: 0.06, sideFin: 0.12,
               eyeSize: 0.055, eyeRing: true, backSpikes: 4,
               claws: 0.55, clawCount: 1, spineSegments: 14, radialSegments: 10 }
    }),
    fish('redfish', 'Red Fish', 'kelp', 'torpedo', {
      alsoIn: ['coral'],
      note: 'A plain red fish: bright red on top, pink underneath, an ordinary ' +
            'shape. It swims in small schools through the kelp and over the reef.',
      backColor: C(0.86, 0.14, 0.12), bellyColor: C(1.0, 0.70, 0.62), finColor: C(0.96, 0.34, 0.24),
      eyeColor: C(0.04, 0.03, 0.03),
      maxHealth: 8, cruiseSpeed: 1.8, sprintSpeed: 4.8, turnRate: 2.8,
      senseRadius: 9, schoolSize: 6, groups: 3.0, altitude: 2.5, wagRate: 7,
      shape: { length: 0.24, height: 0.24, width: 0.11, bellyPosition: 0.38,
               noseSharpness: 0.5, crossSection: 2.1,
               tailHeight: 0.30, tailSweep: 0.24, tailFork: 0.4,
               dorsalFin: 0.13, ventralFin: 0.05, sideFin: 0.12,
               eyeSize: 0.06, eyeRing: true, spineSegments: 14, radialSegments: 10 }
    }),
    fish('redlobster', 'Red Lobster', 'boulders', 'shrimp', {
      alsoIn: ['coral'],
      // Walks the floor, so the world builder places it by hand.
      grounded: true, groups: 0, walksForward: true, seeksCave: true,
      diet: 'scavenger',
      note: 'A lobster, and the colour you would expect: deep red, with two big ' +
            'claws out in front and antennae longer than it is. It walks forward and ' +
            'escapes backward, with a flip of its tail, still facing you.',
      backColor: C(0.78, 0.16, 0.10), bellyColor: C(0.94, 0.62, 0.42), finColor: C(0.70, 0.18, 0.12),
      eyeColor: C(0.04, 0.03, 0.03),
      maxHealth: 24, cruiseSpeed: 0.5, sprintSpeed: 4.0, turnRate: 3,
      senseRadius: 8, schoolSize: 1, altitude: 0.2, wagRate: 2,
      shape: { length: 0.6, height: 0.16, width: 0.18, bellyPosition: 0.34, noseSharpness: 0.3,
               tailHeight: 0.24, tailSweep: 0.16, tailFork: 0.05, dorsalFin: 0,
               sideFin: 0, eyeSize: 0.03, antennae: 1.4, legPairs: 4, legScale: 0.16,
               claws: 0.42, legStance: 0.12, spineSegments: 16, radialSegments: 10 }
    }),
    fish('bluelobster', 'Blue Lobster', 'boulders', 'shrimp', {
      
      // Walks the floor, so the world builder places it by hand.
      grounded: true, groups: 0, walksForward: true, seeksCave: true,
      diet: 'scavenger',
      note: 'A lobster that came out blue. Real ones do, about one in two million - ' +
            'and they are about that rare down here too. Same claws, same tail-flip.',
      backColor: C(0.16, 0.34, 0.82), bellyColor: C(0.62, 0.74, 0.94), finColor: C(0.20, 0.40, 0.86),
      eyeColor: C(0.04, 0.03, 0.03),
      maxHealth: 24, cruiseSpeed: 0.5, sprintSpeed: 4.0, turnRate: 3,
      senseRadius: 8, schoolSize: 1, altitude: 0.2, wagRate: 2,
      shape: { length: 0.6, height: 0.16, width: 0.18, bellyPosition: 0.34, noseSharpness: 0.3,
               tailHeight: 0.24, tailSweep: 0.16, tailFork: 0.05, dorsalFin: 0,
               sideFin: 0, eyeSize: 0.03, antennae: 1.4, legPairs: 4, legScale: 0.16,
               claws: 0.42, legStance: 0.12, spineSegments: 16, radialSegments: 10 }
    }),
    fish('yellowlobster', 'Yellow Lobster', 'coral', 'shrimp', {
      
      // Walks the floor, so the world builder places it by hand.
      grounded: true, groups: 0, walksForward: true, seeksCave: true,
      diet: 'scavenger',
      note: 'The rarest lobster of all. Real yellow lobsters turn up about once in ' +
            'thirty million; on the coral seamount there are only ever a handful.',
      backColor: C(0.96, 0.78, 0.16), bellyColor: C(1.0, 0.92, 0.60), finColor: C(0.92, 0.70, 0.14),
      eyeColor: C(0.04, 0.03, 0.03),
      maxHealth: 24, cruiseSpeed: 0.5, sprintSpeed: 4.0, turnRate: 3,
      senseRadius: 8, schoolSize: 1, altitude: 0.2, wagRate: 2,
      shape: { length: 0.6, height: 0.16, width: 0.18, bellyPosition: 0.34, noseSharpness: 0.3,
               tailHeight: 0.24, tailSweep: 0.16, tailFork: 0.05, dorsalFin: 0,
               sideFin: 0, eyeSize: 0.03, antennae: 1.4, legPairs: 4, legScale: 0.16,
               claws: 0.42, legStance: 0.12, spineSegments: 16, radialSegments: 10 }
    }),
    fish('biglobster', 'Big Lobster', 'shallows', 'shrimp', {
      // Lives in its sand cave; the world builder puts it there.
      grounded: true, groups: 0, walksForward: true, pinches: true, knockback: 1.4,
      diet: 'scavenger',
      note: 'A lobster two metres long, living in a cave of packed sand in the ' +
            'Safe Shallows. The other lobsters run to it when they are hurt. It lets ' +
            'you look round its cave - unless you have hurt a lobster. Then it comes ' +
            'for you with both claws until you are back out of the door.',
      backColor: C(0.56, 0.12, 0.08), bellyColor: C(0.92, 0.56, 0.36), finColor: C(0.48, 0.12, 0.08),
      eyeColor: C(0.04, 0.03, 0.03),
      maxHealth: 260, cruiseSpeed: 0.6, sprintSpeed: 3.0, turnRate: 2,
      senseRadius: 10, schoolSize: 1, altitude: 0.3, wagRate: 1.5, biteDamage: 10,
      shape: { length: 2.0, height: 0.16, width: 0.19, bellyPosition: 0.34, noseSharpness: 0.3,
               tailHeight: 0.24, tailSweep: 0.16, tailFork: 0.05, dorsalFin: 0,
               sideFin: 0, eyeSize: 0.03, antennae: 1.3, legPairs: 4, legScale: 0.17,
               claws: 0.5, legStance: 0.12, shellSpikes: 0, spineSegments: 18, radialSegments: 12 }
    }),
    fish('redsquid', 'Red Squid', 'tentacles', 'squid', {
      note: 'A squid the length of your forearm, in schools over the Tentacle ' +
            'Grounds. It swims mantle first, arms trailing, and when you come too ' +
            'close the whole school jets away backwards at once.',
      backColor: C(0.78, 0.18, 0.16), bellyColor: C(0.98, 0.70, 0.62), finColor: C(0.90, 0.36, 0.26),
      eyeColor: C(0.05, 0.04, 0.04),
      maxHealth: 10, cruiseSpeed: 2.2, sprintSpeed: 6.4, turnRate: 3.0,
      senseRadius: 10, schoolSize: 6, groups: 3.2, altitude: 6, wagRate: 4,
      shape: { length: 0.5, width: 0.075, mantle: 0.5, fins: 0.16, eyeSize: 0.34, spots: 8, spotSize: 0.10,
               radialSegments: 10 }
    }),
    fish('glasssquid', 'Glass Squid', 'tentacles', 'squid', {
      translucent: true,
      note: 'A squid you can see straight through, all but its eyes and the ' +
            'faint blue of its insides. It hangs still in the gloom over the spires.',
      backColor: C(0.62, 0.80, 0.92), bellyColor: C(0.88, 0.95, 1.0), finColor: C(0.52, 0.72, 0.90),
      eyeColor: C(0.04, 0.05, 0.10),
      maxHealth: 8, cruiseSpeed: 1.2, sprintSpeed: 4.6, turnRate: 2.4,
      senseRadius: 9, schoolSize: 3, groups: 2.2, altitude: 9, wagRate: 2,
      shape: { length: 0.36, width: 0.09, mantle: 0.55, fins: 0.12, finWidth: 0.8, eyeSize: 0.4,
               radialSegments: 10 }
    }),
    fish('fireflysquid', 'Firefly Squid', 'tentacles', 'squid', {
      glow: 0.6,
      note: 'A squid no longer than your finger that lights itself up blue. A ' +
            'school of them in the dark looks like a handful of thrown sparks.',
      backColor: C(0.30, 0.62, 1.0), bellyColor: C(0.62, 0.86, 1.0), finColor: C(0.40, 0.70, 1.0),
      eyeColor: C(0.02, 0.04, 0.10),
      maxHealth: 4, cruiseSpeed: 1.8, sprintSpeed: 5.0, turnRate: 3.4,
      senseRadius: 8, schoolSize: 10, groups: 2.4, altitude: 7, wagRate: 5,
      shape: { length: 0.2, width: 0.08, mantle: 0.5, fins: 0.14, eyeSize: 0.36, radialSegments: 8 }
    }),
    fish('octopus', 'Octopus', 'tentacles', 'octopus', {
      alsoIn: ['coral'], rarity: { coral: 0.3 },
      note: 'Eight arms and a soft round body, keeping low among the rocks. It ' +
            'creeps more than it swims, and it watches you back.',
      backColor: C(0.62, 0.30, 0.20), bellyColor: C(0.88, 0.64, 0.50), finColor: C(0.70, 0.36, 0.24),
      eyeColor: C(0.10, 0.08, 0.04),
      maxHealth: 30, cruiseSpeed: 0.9, sprintSpeed: 4.0, turnRate: 2.2,
      senseRadius: 8, schoolSize: 1, groups: 5, altitude: 1.0, wagRate: 1.6,
      shape: { length: 0.9, width: 0.13, mantle: 0.32, eyeSize: 0.3, spots: 6, spotSize: 0.14,
               radialSegments: 12 }
    }),
    fish('blueringoctopus', 'Blue-ringed Octopus', 'tentacles', 'octopus', {
      note: 'A small octopus, sandy yellow, covered in rings of electric blue. ' +
            'In the real sea it is one of the most venomous animals there is; down ' +
            'here it is shy, and keeps its rings to itself.',
      backColor: C(0.86, 0.72, 0.36), bellyColor: C(0.96, 0.88, 0.62), finColor: C(0.12, 0.42, 1.0),
      eyeColor: C(0.06, 0.05, 0.03),
      maxHealth: 12, cruiseSpeed: 0.8, sprintSpeed: 3.6, turnRate: 2.4,
      senseRadius: 8, schoolSize: 1, groups: 2.4, altitude: 0.8, wagRate: 1.8,
      shape: { length: 0.4, width: 0.13, mantle: 0.34, eyeSize: 0.3, spots: 16, spotSize: 0.16,
               radialSegments: 12 }
    }),
    fish('kraken', 'Kraken', 'tentacles', 'squid', {
      leviathan: true, markerColor: '#c27ad8',
      diet: 'carnivore', groups: 0,
      note: 'A squid twenty-six metres long, hanging in the gloom over the ' +
            'Tentacle Grounds. It watches, comes closer, then rushes you and wraps ' +
            'you up in its arms and squeezes. Cut it, hard and fast, and it lets go.',
      backColor: C(0.42, 0.08, 0.12), bellyColor: C(0.86, 0.56, 0.52), finColor: C(0.56, 0.12, 0.16),
      eyeColor: C(0.95, 0.75, 0.10),
      maxHealth: 1600, cruiseSpeed: 2.6, sprintSpeed: 8.5, turnRate: 1.1,
      senseRadius: 70, biteDamage: 9, biteInterval: 1,
      schoolSize: 1, altitude: 14, wagRate: 0.8,
      shape: { length: 26, width: 0.065, mantle: 0.42, fins: 0.14, eyeSize: 0.42, spots: 12, spotSize: 0.1,
               radialSegments: 14 }
    }),
    fish('yellowelite', 'Yellow Fish Elite', 'shallows', 'torpedo', {
      onlyIfHit: true, ignoresScrap: true, groups: 0,
      note: 'An ordinary-looking golden-yellow fish - except that it is a metre and a half long. It swims about ' +
            'minding its own business, but it is not scared of anything: hit it, or let anything else bite it, ' +
            'and it turns round and bites back, hard.',
      diet: 'grazer',
      backColor: C(1.0, 0.78, 0.10), bellyColor: C(1.0, 0.96, 0.62), finColor: C(1.0, 0.62, 0.08),
      eyeColor: C(0.03, 0.03, 0.04),
      maxHealth: 160, cruiseSpeed: 1.6, sprintSpeed: 5.6, turnRate: 2.4,
      senseRadius: 24, biteDamage: 11, biteInterval: 2.8,
      schoolSize: 1, altitude: 3, wagRate: 4,
      drops: { titanium: [1, 2], quartz: [1, 2] },
      shape: { length: 1.6, height: 0.24, width: 0.11, bellyPosition: 0.38,
               noseSharpness: 0.5, crossSection: 2.1,
               tailHeight: 0.30, tailSweep: 0.24, tailFork: 0.4,
               dorsalFin: 0.12, ventralFin: 0.05, sideFin: 0.12,
               eyeSize: 0.05, eyeRing: true, spineSegments: 14, radialSegments: 10 }
    }),
    fish('bluefish', 'Blue Fish', 'shallows', 'torpedo', {
      alsoIn: ['plateau'],
      note: 'A plain blue fish. Bright blue on top, pale blue underneath, an ' +
            'ordinary shape and nothing to hide. It swims in small schools and ' +
            'is one of the first things you will see.',
      backColor: C(0.12, 0.40, 0.92), bellyColor: C(0.70, 0.84, 0.98), finColor: C(0.36, 0.62, 0.98),
      eyeColor: C(0.03, 0.04, 0.08),
      maxHealth: 8, cruiseSpeed: 1.8, sprintSpeed: 4.8, turnRate: 2.8,
      senseRadius: 9, schoolSize: 6, groups: 3.0, altitude: 2.5, wagRate: 7,
      shape: { length: 0.22, height: 0.24, width: 0.11, bellyPosition: 0.38,
               noseSharpness: 0.5, crossSection: 2.1,
               tailHeight: 0.30, tailSweep: 0.24, tailFork: 0.4,
               dorsalFin: 0.12, ventralFin: 0.05, sideFin: 0.12,
               eyeSize: 0.06, eyeRing: true, spineSegments: 14, radialSegments: 10 }
    }),
    fish('bluelong', 'Blue Longfish', 'kelp', 'ribbon', {
      alsoIn: ['plateau'],
      note: 'A metre and a half of blue ribbon with a fish at one end. It ' +
            'does not dart and it does not hide - it just keeps going, in a ' +
            'straight line, at its own pace.',
      backColor: C(0.12, 0.34, 0.78), bellyColor: C(0.76, 0.88, 0.98), finColor: C(0.20, 0.52, 0.92),
      eyeColor: C(0.03, 0.04, 0.10),
      maxHealth: 24, cruiseSpeed: 1.6, sprintSpeed: 4.0, turnRate: 1.5,
      schoolSize: 3, groups: 5, altitude: 4.5, wagRate: 3.4,
      shape: { length: 1.5, height: 0.14, width: 0.035, bellyPosition: 0.30,
               noseSharpness: 0.65, crossSection: 1.7,
               tailHeight: 0.10, tailSweep: 0.18, tailFork: 0.25,
               dorsalFin: 0.09, ventralFin: 0.06, sideFin: 0.05,
               eyeSize: 0.022, stripes: 7, spineSegments: 22 }
    }),
    fish('bluefat', 'Blue Fatfish', 'shallows', 'bulb', {
      alsoIn: ['plateau'],
      note: 'Deep blue, nearly as wide as it is long, and built like ' +
            'something that has never had to hurry. It hangs just off the ' +
            'bottom and watches you go past.',
      backColor: C(0.10, 0.26, 0.62), bellyColor: C(0.70, 0.84, 0.94), finColor: C(0.16, 0.40, 0.80),
      eyeColor: C(0.04, 0.03, 0.06),
      maxHealth: 44, cruiseSpeed: 0.9, sprintSpeed: 2.2, turnRate: 1.3,
      schoolSize: 3, groups: 5, altitude: 2.6, wagRate: 3.2,
      shape: { length: 0.80, height: 0.44, width: 0.38, bellyPosition: 0.36,
               noseSharpness: 0.12, crossSection: 3.0,
               tailHeight: 0.20, tailSweep: 0.15, tailFork: 0.2,
               dorsalFin: 0.12, ventralFin: 0.09, sideFin: 0.17,
               eyeSize: 0.055, eyeRing: true, mouthLine: 0.016,
               spineSegments: 16, radialSegments: 12 }
    }),
    fish('darter', 'Kelp Darter', 'kelp', 'arrow', {
      note: "Needle-nosed sprinter. Bolts the instant anything looks at it.",
      // Needle-nosed sprinter. Bolts the instant anything looks at it.
      backColor: C(0.38, 0.46, 0.16), bellyColor: C(0.88, 0.90, 0.72), finColor: C(0.55, 0.62, 0.25),
      cruiseSpeed: 2.3, sprintSpeed: 5.6, turnRate: 3.4, schoolSize: 9, groups: 5, wagRate: 9,
      shape: { length: 0.40, height: 0.17, width: 0.10, bellyPosition: 0.42, noseSharpness: 0.95,
               tailHeight: 0.34, tailFork: 0.75, dorsalFin: 0.10, sideFin: 0.10, eyeSize: 0.04, stripes: 2 }
    }),

    // ----------------------------------------------------------- Grassy Plateau
    fish('spadefin', 'Spadefin', 'plateau', 'disc', {
      note: "A wafer-thin disc that turns sideways when it flees.",
      // Wafer-thin disc that turns sideways when it flees.
      backColor: C(0.12, 0.55, 0.55), bellyColor: C(0.93, 0.95, 0.88), finColor: C(0.10, 0.35, 0.42),
      schoolSize: 6, groups: 5,
      shape: { length: 0.44, height: 0.52, width: 0.06, bellyPosition: 0.42, noseSharpness: 0.35,
               tailHeight: 0.28, tailFork: 0.30, dorsalFin: 0.26, ventralFin: 0.24, sideFin: 0.13, stripes: 3 }
    }),
    fish('platefish', 'Plate Fish', 'plateau', 'disc', {
      alsoIn: ['islet'],
      note: 'Round, white and flat enough to serve dinner on. Turns edge-on ' +
            'when something looks at it and effectively vanishes.',
      backColor: C(0.90, 0.90, 0.86), bellyColor: C(0.98, 0.98, 0.96), finColor: C(0.68, 0.72, 0.74),
      eyeColor: C(0.06, 0.06, 0.07),
      maxHealth: 16, cruiseSpeed: 1.2, sprintSpeed: 3.4, turnRate: 2.8,
      schoolSize: 5, groups: 6, altitude: 2.6, wagRate: 4.5,
      shape: { length: 0.44, height: 0.62, width: 0.045, bellyPosition: 0.50,
               noseSharpness: 0.25, crossSection: 1.5, tailHeight: 0.20,
               tailSweep: 0.14, tailFork: 0.1, dorsalFin: 0.06, ventralFin: 0.06,
               sideFin: 0.07, eyeSize: 0.05, eyeRing: true, spineSegments: 16 }
    }),
    fish('nibbler', 'Grass Nibbler', 'plateau', 'diamond', {
      nests: true,
      note: "Angular grazer with hard shoulders, nosing through the grass.",
      // Angular grazer with hard shoulders; noses through the grass.
      backColor: C(0.45, 0.25, 0.62), bellyColor: C(0.90, 0.82, 0.95), finColor: C(0.62, 0.40, 0.80),
      maxHealth: 20, cruiseSpeed: 1.4, altitude: 1.8, groups: 5,
      shape: { length: 0.36, height: 0.30, width: 0.18, bellyPosition: 0.38, noseSharpness: 0.25,
               crossSection: 2.6, tailFork: 0.45, dorsalFin: 0.20, sideFin: 0.14, eyeSize: 0.06 }
    }),

    fish('stingray', 'Stingray', 'plateau', 'ray', {
      planets: [1, 3],
      alsoIn: ['islet'],
      note: "All wing and whip tail, hugging the plateau grass. Harmless.",
      // Broad wings, a whip tail, and it hugs the grass. Harmless.
      backColor: C(0.36, 0.30, 0.22), bellyColor: C(0.90, 0.86, 0.76), finColor: C(0.44, 0.37, 0.27),
      maxHealth: 40, cruiseSpeed: 1.5, sprintSpeed: 3.4, turnRate: 1.3,
      schoolSize: 2, groups: 5, altitude: 1.4, wagRate: 1.8,
      shape: { length: 1.1, height: 0.05, width: 0.62, bellyPosition: 0.36, noseSharpness: 0.55,
               crossSection: 1.6, tailHeight: 0.04, tailSweep: 0.62, tailFork: 0,
               dorsalFin: 0, ventralFin: 0, sideFin: 0, eyeSize: 0.024, spineSegments: 18 }
    }),

    // ------------------------------------------------------------- The mammals
    //
    // Air breathers. They hold a lungful, and when it runs low they break off
    // whatever they were doing and climb for the surface - which is why you
    // mostly meet them on the shelf, where the trip up is short.
    fish('porpoise', 'Reef Porpoise', 'kelp', 'porpoise', {
      diet: 'mammal',
      note: 'Air-breathing and curious. Pods work the kelp edge, then climb together to blow.',
      backColor: C(0.24, 0.28, 0.34), bellyColor: C(0.92, 0.93, 0.90), finColor: C(0.30, 0.34, 0.40),
      maxHealth: 60, cruiseSpeed: 2.6, sprintSpeed: 6.0, turnRate: 2.2,
      senseRadius: 16, schoolSize: 4, groups: 4, altitude: 6, wagRate: 4.5,
      breathSeconds: 70, voice: 'whistle', callInterval: [7, 18],
      shape: { length: 1.9, height: 0.17, width: 0.13, bellyPosition: 0.34, noseSharpness: 0.55,
               tailHeight: 0.17, tailSweep: 0.20, tailFork: 0.65, dorsalFin: 0.13,
               sideFin: 0.15, eyeSize: 0.018, spineSegments: 18 }
    }),
    // --------------------------------------------------------------- The turtles
    //
    // One animal in three coats, the way the Craber and the Crober are: a flat
    // wide shell, four flippers, a small beaked head, and a lungful of air that
    // lasts the best part of two minutes. They are all shallow-water animals
    // for that last reason - something that has to reach the surface has no
    // business living at eighty metres.
    //
    // They differ by colour and by where they live, and nothing else. Finding
    // all three is a tour of the sunlit half of the map rather than three
    // identical encounters in the same bay.
    fish('greenturtle', 'Green Turtle', 'shallows', 'turtle', {
      planets: [1, 3],
      alsoIn: ['kelp'],
      diet: 'mammal',
      note: 'Grazes the shallows at walking pace and climbs for air about ' +
            'twice a minute. Nothing hurries it and nothing much bothers it: ' +
            'the shell is the whole strategy.',
      backColor: C(0.26, 0.52, 0.26), bellyColor: C(0.90, 0.92, 0.74), finColor: C(0.34, 0.60, 0.30),
      eyeColor: C(0.06, 0.05, 0.03),
      maxHealth: 85, cruiseSpeed: 1.2, sprintSpeed: 3.6, turnRate: 1.4,
      // Solitary, and thin on the ground: a turtle should be something you
      // come across, not something you wade through.
      senseRadius: 14, schoolSize: 1, groups: 1.1, altitude: 3, wagRate: 2.2,
      breathSeconds: 110, voice: 'blow',
      shape: TURTLE
    }),
    fish('blueturtle', 'Blue Turtle', 'plateau', 'turtle', {
      alsoIn: ['shallows'],
      diet: 'mammal',
      note: 'The open-ground one: slate blue, and it works the grass flats ' +
            'rather than the weed. Slightly smaller than the green and no ' +
            'faster, which on a turtle means nothing at all.',
      backColor: C(0.22, 0.42, 0.72), bellyColor: C(0.84, 0.90, 0.96), finColor: C(0.30, 0.54, 0.80),
      eyeColor: C(0.04, 0.05, 0.08),
      maxHealth: 85, cruiseSpeed: 1.2, sprintSpeed: 3.6, turnRate: 1.4,
      // Solitary, and thin on the ground: a turtle should be something you
      // come across, not something you wade through.
      senseRadius: 14, schoolSize: 1, groups: 1.1, altitude: 3, wagRate: 2.2,
      breathSeconds: 110, voice: 'blow',
      shape: TURTLE
    }),
    fish('redturtle', 'Red Turtle', 'coral', 'turtle', {
      alsoIn: ['islet'],
      diet: 'mammal',
      note: 'Rust red, and it keeps to the reef, where a red shell on red ' +
            'coral is most of a hiding place. The seamount tops are its ' +
            'country, which is also the shortest climb to air in the game.',
      backColor: C(0.72, 0.26, 0.15), bellyColor: C(0.94, 0.84, 0.66), finColor: C(0.82, 0.36, 0.20),
      eyeColor: C(0.08, 0.03, 0.02),
      maxHealth: 85, cruiseSpeed: 1.2, sprintSpeed: 3.6, turnRate: 1.4,
      // Its two homes are the two smallest sunlit biomes in the game - the
      // Coral Seamount is 3.4% of the sea floor and the islet's reef flat is
      // 0.79% - so the group count that gives the green turtle twenty gave
      // this one nine, and it read as extinct.
      //
      // Raising the group count was the wrong lever and made it worse: more
      // reefs with one turtle on them is more reefs you swim to and find
      // nothing. Dropped onto six random seamounts, the nearest red turtle was
      // between 69 m and 563 m away - never once in sight. So the same animals
      // travel in pods now, and `spawnsHigh` puts those pods on the tops the
      // note claims rather than down the flanks: a reef either has turtles on
      // it, in which case you can see all four, or it does not.
      spawnsHigh: 12,
      senseRadius: 14, schoolSize: 4, groups: 0.45, altitude: 3, wagRate: 2.2,
      breathSeconds: 110, voice: 'blow',
      shape: TURTLE
    }),
    fish('fatfish', 'Fatfish', 'shallows', 'bulb', {
      alsoIn: ['islet'],
      note: 'Almost perfectly spherical and entirely unbothered about it. Too ' +
            'wide to hide anywhere and too slow to run, so it simply does not.',
      backColor: C(0.86, 0.56, 0.22), bellyColor: C(0.98, 0.90, 0.72), finColor: C(0.72, 0.40, 0.16),
      eyeColor: C(0.05, 0.04, 0.03),
      maxHealth: 30, cruiseSpeed: 0.8, sprintSpeed: 1.9, turnRate: 1.4,
      schoolSize: 3, groups: 5, altitude: 2.4, wagRate: 3.2,
      shape: { length: 0.42, height: 0.78, width: 0.72, bellyPosition: 0.50,
               noseSharpness: 0.10, crossSection: 3.4, tailHeight: 0.22,
               tailSweep: 0.16, tailFork: 0.2, dorsalFin: 0.10, ventralFin: 0.08,
               sideFin: 0.20, eyeSize: 0.075, eyeRing: true, spineSegments: 16,
               radialSegments: 12 }
    }),
    fish('seal', 'Sand Seal', 'shallows', 'bulb', {
      diet: 'mammal',
      note: 'Sleeps on the sand between breaths. Fat, fast off the mark, entirely harmless.',
      backColor: C(0.44, 0.40, 0.34), bellyColor: C(0.88, 0.85, 0.76), finColor: C(0.36, 0.33, 0.28),
      maxHealth: 70, cruiseSpeed: 1.9, sprintSpeed: 5.2, turnRate: 1.8,
      senseRadius: 14, schoolSize: 2, groups: 4, altitude: 2.5, wagRate: 3,
      breathSeconds: 95, voice: 'blow',
      shape: { length: 1.5, height: 0.20, width: 0.18, bellyPosition: 0.32, noseSharpness: 0.2,
               crossSection: 2.2, tailHeight: 0.13, tailSweep: 0.16, tailFork: 0.4,
               dorsalFin: 0, sideFin: 0.20, eyeSize: 0.035, spineSegments: 16 }
    }),

    // ------------------------------------------------------------- The shrimp
    fish('glassshrimp', 'Glass Shrimp', 'kelp', 'shrimp', {
      note: 'Near-invisible until it moves. Swarms hang in the kelp like dust in a sunbeam.',
      backColor: C(0.72, 0.82, 0.74), bellyColor: C(0.90, 0.95, 0.92), finColor: C(0.60, 0.76, 0.70),
      eyeColor: C(0.05, 0.05, 0.06), glow: 0.3,
      maxHealth: 6, cruiseSpeed: 0.8, sprintSpeed: 3.4, turnRate: 4.5,
      senseRadius: 7, schoolSize: 14, groups: 7, altitude: 1.6, wagRate: 11,
      shape: { length: 0.10, height: 0.20, width: 0.16, bellyPosition: 0.34, noseSharpness: 0.35,
               tailHeight: 0.26, tailSweep: 0.18, tailFork: 0.35, dorsalFin: 0,
               sideFin: 0, eyeSize: 0.09, antennae: 1.1, legPairs: 4,
               spineSegments: 12, radialSegments: 8 }
    }),
    fish('embershrimp', 'Ember Shrimp', 'coral', 'shrimp', {
      alsoIn: ['islet'],
      note: 'Banded red and cream, and it keeps to the coral it matches.',
      backColor: C(0.82, 0.22, 0.16), bellyColor: C(0.98, 0.88, 0.72), finColor: C(0.92, 0.46, 0.20),
      eyeColor: C(0.08, 0.05, 0.04), glow: 0.2,
      maxHealth: 9, cruiseSpeed: 0.7, sprintSpeed: 3.0, turnRate: 4,
      senseRadius: 7, schoolSize: 9, groups: 6, altitude: 1.2, wagRate: 10,
      shape: { length: 0.14, height: 0.22, width: 0.17, bellyPosition: 0.34, noseSharpness: 0.3,
               tailHeight: 0.28, tailSweep: 0.20, tailFork: 0.3, dorsalFin: 0,
               sideFin: 0, eyeSize: 0.08, stripes: 5, antennae: 0.9, legPairs: 4,
               spineSegments: 12, radialSegments: 8 }
    }),

    // ----------------------------------------------------------- Red Coral Reef
    fish('bubbleclown', 'Bubble Clown', 'coral', 'disc', {
      alsoIn: ['islet'],
      nests: true,
      note: 'Orange and banded, and it shoots bubbles. Nobody has worked out ' +
            'how. Startle one and it empties itself in a panic and bolts.',
      backColor: C(0.98, 0.44, 0.10), bellyColor: C(1.0, 0.96, 0.92), finColor: C(0.12, 0.11, 0.14),
      eyeColor: C(0.06, 0.05, 0.08), glow: 0.15,
      maxHealth: 16, cruiseSpeed: 1.5, sprintSpeed: 4.6, turnRate: 3.4,
      schoolSize: 5, groups: 6, altitude: 2.2, wagRate: 8,

      // The whole point of it: a puff every few seconds, far more when scared.
      bubbleInterval: [2.2, 5.0],

      shape: { length: 0.30, height: 0.34, width: 0.13, bellyPosition: 0.42,
               noseSharpness: 0.30, crossSection: 2.4, tailHeight: 0.26,
               tailSweep: 0.20, tailFork: 0.25, dorsalFin: 0.22, ventralFin: 0.16,
               sideFin: 0.17, eyeSize: 0.075, eyeRing: true, stripes: 3,
               spineSegments: 14 }
    }),
    fish('emberfin', 'Emberfin', 'coral', 'diamond', {
      alsoIn: ['islet'],
      note: "Hot-coloured reef fish with a deeply forked tail.",
      // Hot-coloured reef fish with a deep forked tail.
      backColor: C(0.85, 0.18, 0.10), bellyColor: C(1.0, 0.78, 0.40), finColor: C(1.0, 0.45, 0.08),
      glow: 0.15, schoolSize: 8, groups: 5,
      shape: { length: 0.32, height: 0.38, width: 0.10, bellyPosition: 0.33, noseSharpness: 0.6,
               tailHeight: 0.40, tailSweep: 0.30, tailFork: 0.80, dorsalFin: 0.24, ventralFin: 0.14, stripes: 5 }
    }),
    fish('boxfish', 'Coral Boxfish', 'coral', 'boxy', {
      alsoIn: ['islet'],
      note: "A swimming brick. Slow, armoured and entirely unbothered.",
      // A swimming brick. Slow, armoured, unbothered.
      backColor: C(0.95, 0.82, 0.15), bellyColor: C(0.98, 0.95, 0.75), finColor: C(0.20, 0.18, 0.15),
      maxHealth: 30, cruiseSpeed: 0.95, sprintSpeed: 2.0, turnRate: 1.4, schoolSize: 3, groups: 4, wagRate: 4,
      shape: { length: 0.30, height: 0.32, width: 0.28, bellyPosition: 0.45, noseSharpness: 0.05,
               crossSection: 5, tailHeight: 0.20, tailSweep: 0.16, tailFork: 0, dorsalFin: 0.08,
               sideFin: 0.12, eyeSize: 0.07, stripes: 6, radialSegments: 8 }
    }),

    fish('puffer', 'Cinder Puffer', 'coral', 'bulb', {
      note: "Spiky and ash-dark with an ember underside. Drifts rather than swims.",
      // Spiky, ash-dark, with an ember underside. Drifts rather than swims.
      backColor: C(0.28, 0.12, 0.10), bellyColor: C(0.95, 0.42, 0.12), finColor: C(0.55, 0.22, 0.12),
      glow: 0.2, maxHealth: 26, cruiseSpeed: 0.9, sprintSpeed: 2.2, turnRate: 1.3,
      schoolSize: 3, groups: 5, wagRate: 3.5,
      shape: { length: 0.38, height: 0.36, width: 0.34, bellyPosition: 0.40, noseSharpness: 0.06,
               crossSection: 2.1, tailHeight: 0.18, tailSweep: 0.14, tailFork: 0,
               dorsalFin: 0.06, sideFin: 0.13, eyeSize: 0.07, backSpikes: 6 }
    }),

    fish('puffpois', 'Puffpois', 'coral', 'bulb', {
      alsoIn: ['shallows', 'islet'], poisonCloud: true,
      note: "A round green puffer with yellow spines. Leave it alone: hit it and it lets go of " +
            "a cloud of poison all round itself, and anything caught in the cloud - you included - is hurt for as long as it stays in.",
      backColor: C(0.40, 0.62, 0.18), bellyColor: C(0.92, 0.90, 0.46), finColor: C(0.86, 0.80, 0.20),
      eyeColor: C(0.80, 0.10, 0.08),
      maxHealth: 30, cruiseSpeed: 0.8, sprintSpeed: 2.0, turnRate: 1.3,
      schoolSize: 2, groups: 4, wagRate: 3.5,
      shape: { length: 0.42, height: 0.42, width: 0.40, bellyPosition: 0.42, noseSharpness: 0.05,
               crossSection: 2.1, tailHeight: 0.18, tailSweep: 0.14, tailFork: 0,
               dorsalFin: 0.06, sideFin: 0.13, eyeSize: 0.08, backSpikes: 9, spots: 14, spotSize: 0.04 }
    }),

    fish('elecpuffer', 'Elec Puffer', 'coral', 'bulb', {
      alsoIn: ['shallows', 'coldreef'], shock: true, shockDamage: 12,
      note: "A little blue puffer with yellow spots that crackle. Hit it - with a knife, a bite, " +
            "anything - and it blows up round as a ball and gives whatever hit it a shock: it hurts, " +
            "and for a second you cannot move at all.",
      backColor: C(0.10, 0.36, 0.86), bellyColor: C(0.80, 0.92, 1.0), finColor: C(1.0, 0.90, 0.20),
      eyeColor: C(1.0, 0.95, 0.30), glow: 0.3, spotColor: C(1.0, 0.92, 0.25),
      maxHealth: 30, cruiseSpeed: 0.8, sprintSpeed: 2.0, turnRate: 1.3,
      schoolSize: 2, groups: 3, wagRate: 3.5,
      shape: { length: 0.40, height: 0.40, width: 0.38, bellyPosition: 0.42, noseSharpness: 0.05,
               crossSection: 2.1, tailHeight: 0.18, tailSweep: 0.14, tailFork: 0,
               dorsalFin: 0.06, sideFin: 0.13, eyeSize: 0.08, backSpikes: 7, spots: 16, spotSize: 0.035 }
    }),

    fish('slimefish', 'Slime Fish', 'kelp', 'bulb', {
      alsoIn: ['shallows', 'plateau'], translucent: true, slimy: true, unkillable: true, stalkerFood: true, nests: true,
      note: "Not so much a fish as a lump of green slime that swims, with one floppy slime fin along its back. " +
            "You can see right through it. Nothing hurts it - a knife goes in one side and out the other and it just " +
            "wobbles. The one thing that can end it is a stalker, which swallows it whole.",
      backColor: C(0.30, 0.74, 0.26), bellyColor: C(0.64, 0.96, 0.50), finColor: C(0.46, 0.90, 0.36),
      eyeColor: C(0.06, 0.16, 0.04), glow: 0.2,
      maxHealth: 40, cruiseSpeed: 0.9, sprintSpeed: 2.2, turnRate: 1.6,
      schoolSize: 3, groups: 2, altitude: 2, wagRate: 2.2,
      shape: { length: 0.55, height: 0.36, width: 0.30, bellyPosition: 0.48, noseSharpness: 0.04,
               crossSection: 2.0, tailHeight: 0.14, tailSweep: 0.10, tailFork: 0,
               dorsalFin: 0.32, ventralFin: 0, sideFin: 0, eyeSize: 0.05 }
    }),

    // --- Puffers: hit one and it blows itself up round, and that is all ---
    fish('commonpuffer', 'Puffer', 'coral', 'bulb', {
      alsoIn: ['shallows'], planets: [1, 3], puffs: true,
      note: "An ordinary puffer fish: speckled tan and cream, slow, a little goggle-eyed. Startle it or hit it " +
            "and it gulps water and blows up into a round prickly ball until the fright passes.",
      backColor: C(0.66, 0.56, 0.34), bellyColor: C(0.96, 0.94, 0.86), finColor: C(0.80, 0.66, 0.36),
      eyeColor: C(0.10, 0.26, 0.20), spotColor: C(0.30, 0.24, 0.14),
      maxHealth: 26, cruiseSpeed: 0.8, sprintSpeed: 2.0, turnRate: 1.3,
      schoolSize: 2, groups: 3, wagRate: 3.5,
      shape: { length: 0.40, height: 0.38, width: 0.36, bellyPosition: 0.44, noseSharpness: 0.06,
               crossSection: 2.1, tailHeight: 0.18, tailSweep: 0.14, tailFork: 0,
               dorsalFin: 0.06, sideFin: 0.13, eyeSize: 0.08, backSpikes: 6, spots: 18, spotSize: 0.03 }
    }),
    fish('ashpuffer', 'Ash Puffer', 'plateau', 'bulb', {
      alsoIn: ['boulders'], planets: [2], puffs: true,
      note: "A grey puffer of the Ash Plateau, sooty on top and pale underneath, with orange eyes. Hit it and it " +
            "puffs up into a round grey ball - like a lump of ash with spines.",
      backColor: C(0.42, 0.41, 0.39), bellyColor: C(0.80, 0.78, 0.74), finColor: C(0.56, 0.54, 0.50),
      eyeColor: C(1.0, 0.50, 0.10), spotColor: C(0.18, 0.17, 0.16),
      maxHealth: 26, cruiseSpeed: 0.8, sprintSpeed: 2.0, turnRate: 1.3,
      schoolSize: 2, groups: 0.6, wagRate: 3.5,
      shape: { length: 0.40, height: 0.38, width: 0.36, bellyPosition: 0.44, noseSharpness: 0.06,
               crossSection: 2.1, tailHeight: 0.18, tailSweep: 0.14, tailFork: 0,
               dorsalFin: 0.06, sideFin: 0.13, eyeSize: 0.08, backSpikes: 8, spots: 14, spotSize: 0.03 }
    }),
    fish('redpuffer', 'Red Puffer', 'coral', 'bulb', {
      alsoIn: ['shallows'], planets: [2], puffs: true,
      note: "A bright red puffer from the Magma Reef with a yellow belly. Hit it and it blows up into a red ball " +
            "bristling with spines, glowing like a coal, until it calms down.",
      backColor: C(0.84, 0.12, 0.06), bellyColor: C(1.0, 0.82, 0.30), finColor: C(1.0, 0.40, 0.10),
      eyeColor: C(0.10, 0.02, 0.02), spotColor: C(0.50, 0.04, 0.02),
      maxHealth: 26, cruiseSpeed: 0.8, sprintSpeed: 2.0, turnRate: 1.3,
      schoolSize: 2, groups: 1.6, wagRate: 3.5,
      shape: { length: 0.40, height: 0.38, width: 0.36, bellyPosition: 0.44, noseSharpness: 0.06,
               crossSection: 2.1, tailHeight: 0.18, tailSweep: 0.14, tailFork: 0,
               dorsalFin: 0.06, sideFin: 0.13, eyeSize: 0.08, backSpikes: 8, spots: 12, spotSize: 0.03 }
    }),

    fish('groffer', 'Groffer', 'kelp', 'bulb', {
      alsoIn: ['shallows', 'plateau'], grows: true, maxGrowth: 2,
      note: "A chubby purple fish with orange fins that gets bigger every time it is hit - a size bigger with " +
            "each one, up to three times what it started as. Leave it alone and it slowly shrinks back down to normal. " +
            "It has an enormous amount of health - you will not kill it, so do not try.",
      backColor: C(0.46, 0.24, 0.62), bellyColor: C(0.86, 0.74, 0.92), finColor: C(0.98, 0.56, 0.18),
      eyeColor: C(0.06, 0.04, 0.08), spotColor: C(0.30, 0.12, 0.44),
      // A huge amount of health: it is there to grow, not to be killed.
      maxHealth: 50000, cruiseSpeed: 1.0, sprintSpeed: 2.6, turnRate: 1.4,
      schoolSize: 2, groups: 1.5, altitude: 3, wagRate: 3,
      shape: { length: 0.5, height: 0.36, width: 0.26, bellyPosition: 0.44, noseSharpness: 0.2,
               tailHeight: 0.3, tailSweep: 0.2, tailFork: 0.3, dorsalFin: 0.14, sideFin: 0.14,
               eyeSize: 0.07, spots: 8, spotSize: 0.04 }
    }),

    // --- Triangle fish: a sharp point at the front, flat as a blade, and the
    //     back end the full height of the fish. Several kinds.
    fish('trianglefish', 'Triangle Fish', 'shallows', 'triangle', {
      alsoIn: ['coral'],
      note: 'A flat yellow fish shaped exactly like a triangle: a sharp point at the front and a straight back edge. Little schools of them flick about the shallows like thrown darts.',
      backColor: C(0.96, 0.82, 0.14), bellyColor: C(1.0, 0.96, 0.66), finColor: C(1.0, 0.66, 0.10),
      schoolSize: 5, groups: 2, altitude: 2.5, wagRate: 6,
      shape: { length: 0.34, height: 0.42, width: 0.07, noseSharpness: 0.9, crossSection: 3.2, bellyPosition: 0.82, tailSweep: 0.18, tailFork: 0.2, dorsalFin: 0, ventralFin: 0, sideFin: 0.08, eyeSize: 0.05 }
    }),
    fish('bluetriangle', 'Blue Triangle', 'kelp', 'triangle', {
      alsoIn: ['farkelp'],
      note: 'The kelp forest\'s triangle fish: deep blue with a pale edge, a little bigger, darting between the fronds in pairs.',
      backColor: C(0.10, 0.30, 0.80), bellyColor: C(0.70, 0.86, 1.0), finColor: C(0.30, 0.60, 1.0),
      schoolSize: 4, groups: 2, altitude: 3, wagRate: 5,
      shape: { length: 0.44, height: 0.42, width: 0.07, noseSharpness: 0.9, crossSection: 3.2, bellyPosition: 0.82, tailSweep: 0.18, tailFork: 0.2, dorsalFin: 0, ventralFin: 0, sideFin: 0.08, eyeSize: 0.05 }
    }),
    fish('stripetriangle', 'Striped Triangle', 'plateau', 'triangle', {
      alsoIn: ['boulders'],
      note: 'A white triangle fish with black stripes, from the plateau. The stripes run up and down, so a school of them flickering past is hard to count.',
      backColor: C(0.95, 0.95, 0.93), bellyColor: C(1.0, 1.0, 0.98), finColor: C(0.12, 0.12, 0.14),
      schoolSize: 6, groups: 0.4, altitude: 2.5, wagRate: 6,
      shape: { length: 0.36, height: 0.44, width: 0.07, noseSharpness: 0.9, crossSection: 3.2, bellyPosition: 0.82, tailSweep: 0.18, tailFork: 0.2, dorsalFin: 0, ventralFin: 0, sideFin: 0.08, stripes: 6, eyeSize: 0.05 }
    }),
    fish('gianttriangle', 'Giant Triangle', 'abyss', 'triangle', {
      alsoIn: ['trench'],
      note: 'A triangle fish two and a half metres long, dark violet with a faint glow along its back edge, gliding slowly over the abyssal plain on its own.',
      backColor: C(0.22, 0.10, 0.36), bellyColor: C(0.56, 0.40, 0.78), finColor: C(0.70, 0.46, 1.0),
      glow: 0.25, maxHealth: 140, cruiseSpeed: 1.4, sprintSpeed: 3.6, turnRate: 1.0,
      schoolSize: 1, groups: 0.5, altitude: 8, wagRate: 2,
      shape: { length: 2.5, height: 0.42, width: 0.06, noseSharpness: 0.9, crossSection: 3.2, bellyPosition: 0.82, tailSweep: 0.18, tailFork: 0.2, dorsalFin: 0, ventralFin: 0, sideFin: 0.08, eyeSize: 0.03, spineSegments: 18 }
    }),
    fish('embertriangle', 'Ember Triangle', 'shallows', 'triangle', {
      alsoIn: ['coral'], planets: [2],
      note: 'Vireth\'s triangle fish: orange shading to red at the back edge, like the tip of a flame, in quick little schools over the ember flats.',
      backColor: C(0.96, 0.34, 0.06), bellyColor: C(1.0, 0.78, 0.36), finColor: C(0.86, 0.10, 0.04),
      schoolSize: 5, groups: 2, altitude: 2.5, wagRate: 6,
      shape: { length: 0.36, height: 0.42, width: 0.07, noseSharpness: 0.9, crossSection: 3.2, bellyPosition: 0.82, tailSweep: 0.18, tailFork: 0.2, dorsalFin: 0, ventralFin: 0, sideFin: 0.08, eyeSize: 0.05 }
    }),
    fish('sulphurtriangle', 'Sulphur Triangle', 'crystal', 'triangle', {
      alsoIn: ['meadow'], planets: [2],
      note: 'A sulphur-yellow triangle fish with green edges that glows a little, from the Sulphur Caverns of Vireth.',
      backColor: C(0.86, 0.86, 0.12), bellyColor: C(1.0, 1.0, 0.66), finColor: C(0.46, 0.86, 0.22),
      glow: 0.4, schoolSize: 5, groups: 0.8, altitude: 2.5, wagRate: 6,
      shape: { length: 0.34, height: 0.42, width: 0.07, noseSharpness: 0.9, crossSection: 3.2, bellyPosition: 0.82, tailSweep: 0.18, tailFork: 0.2, dorsalFin: 0, ventralFin: 0, sideFin: 0.08, eyeSize: 0.05 }
    }),

    fish('zebrafish', 'Zebra Fish', 'shallows', 'torpedo', {
      alsoIn: ['kelp', 'coral'],
      note: 'A little white fish with bold black stripes all the way down it, exactly like a zebra. Schools of them ' +
            'flash past in the shallows, and the stripes make it hard to tell where one fish ends and the next begins.',
      backColor: C(0.97, 0.97, 0.95), bellyColor: C(1.0, 1.0, 1.0), finColor: C(0.08, 0.08, 0.09),
      stripeColor: C(0.05, 0.05, 0.06), eyeColor: C(0.04, 0.04, 0.05),
      schoolSize: 7, groups: 1.3, altitude: 2.5, wagRate: 7,
      shape: { length: 0.32, height: 0.26, width: 0.11, noseSharpness: 0.55, tailFork: 0.5,
               dorsalFin: 0.14, sideFin: 0.1, stripes: 7, boldStripes: true, eyeSize: 0.055,
               spineSegments: 44, radialSegments: 10 }
    }),

    fish('ashzebra', 'Ash Zebra Fish', 'plateau', 'torpedo', {
      alsoIn: ['boulders'], planets: [2],
      note: 'The Zebra Fish of Vireth: ash grey instead of white, but with the same bold black stripes all the way down, ' +
            'and orange eyes. Schools of them flicker over the Ash Plateau like smoke with stripes in it.',
      backColor: C(0.60, 0.59, 0.56), bellyColor: C(0.80, 0.78, 0.75), finColor: C(0.08, 0.08, 0.09),
      stripeColor: C(0.05, 0.05, 0.06), eyeColor: C(1.0, 0.50, 0.10),
      schoolSize: 7, groups: 0.6, altitude: 2.5, wagRate: 7,
      shape: { length: 0.32, height: 0.26, width: 0.11, noseSharpness: 0.55, tailFork: 0.5,
               dorsalFin: 0.14, sideFin: 0.1, stripes: 7, boldStripes: true, eyeSize: 0.055,
               spineSegments: 44, radialSegments: 10 }
    }),

    fish('bubbly', 'Bubbly', 'shallows', 'torpedo', {
      alsoIn: ['coral'], shootsBubbles: true,
      note: 'A little cream-coloured fish with a huge blue fin along its back, like a sail. It loves shooting bubbles: ' +
            'every few seconds it puffs a spray of them out ahead of it - and if you swim up close, it shoots them at you. ' +
            'They do not hurt at all.',
      backColor: C(0.98, 0.92, 0.72), bellyColor: C(1.0, 0.98, 0.90), finColor: C(0.12, 0.42, 1.0),
      eyeColor: C(0.04, 0.06, 0.12),
      maxHealth: 14, cruiseSpeed: 1.1, sprintSpeed: 3.0, turnRate: 2.2,
      schoolSize: 3, groups: 2.5, altitude: 2.5, wagRate: 5,
      shape: { length: 0.3, height: 0.26, width: 0.12, noseSharpness: 0.3, bellyPosition: 0.4,
               tailHeight: 0.5, tailSweep: 0.3, tailFork: 0.2, dorsalFin: 0.6, sideFin: 0.16,
               eyeSize: 0.075, mouthLine: 0.02, jawLength: 0.08, jawTeeth: false }
    }),

    fish('rockfish', 'Rock Fish', 'boulders', 'boxy', {
      alsoIn: ['plateau', 'coral'], armor: 0.8, stalkerProof: true,
      note: 'A lumpy grey fish that looks exactly like a stone, rough skin and all. It is hard as one too: a knife ' +
            'barely chips it, and stalkers do not bother hunting it - the ones that have tried broke their teeth.',
      backColor: C(0.40, 0.39, 0.36), bellyColor: C(0.56, 0.54, 0.50), finColor: C(0.32, 0.31, 0.29),
      eyeColor: C(0.80, 0.62, 0.20), spotColor: C(0.24, 0.23, 0.21),
      maxHealth: 60, cruiseSpeed: 0.8, sprintSpeed: 2.2, turnRate: 1.4,
      schoolSize: 2, groups: 1.5, altitude: 1.4, wagRate: 2.5,
      shape: { length: 0.46, height: 0.30, width: 0.26, noseSharpness: 0.1, crossSection: 3.6,
               tailHeight: 0.22, tailSweep: 0.16, tailFork: 0.1, dorsalFin: 0.08, sideFin: 0.12,
               backSpikes: 6, spots: 18, spotSize: 0.05, eyeSize: 0.05 }
    }),

    fish('roundstone', 'Round Stone', 'boulders', 'torpedo', {
      alsoIn: ['plateau'], armor: 0.8, stalkerProof: true,
      note: 'A fish that is a round grey stone with sharp edges: a ball of rock with a jagged rim of stone blades all ' +
            'the way round its middle, a little tail and two gold eyes. Hard as the Rock Fish, and stalkers leave it alone.',
      backColor: C(0.44, 0.43, 0.40), bellyColor: C(0.58, 0.56, 0.52), finColor: C(0.30, 0.29, 0.27),
      eyeColor: C(0.86, 0.66, 0.20), spotColor: C(0.26, 0.25, 0.23),
      maxHealth: 70, cruiseSpeed: 0.7, sprintSpeed: 2.0, turnRate: 1.6,
      schoolSize: 2, groups: 1.2, altitude: 2, wagRate: 3,
      shape: { length: 0.42, height: 0.5, width: 0.5, bellyPosition: 0.5, noseSharpness: 0, crossSection: 2.4,
               tailHeight: 0.18, tailSweep: 0.14, tailFork: 0.2, dorsalFin: 0, ventralFin: 0, sideFin: 0,
               edges: 12, edgeSize: 0.16, spots: 14, spotSize: 0.05, eyeSize: 0.06, eyePosition: 0.18,
               spineSegments: 16, radialSegments: 14 }
    }),

    fish('fastfish', 'Fast Fish', 'shallows', 'arrow', {
      alsoIn: ['kelp', 'plateau'], dodges: true,
      note: 'A slim silver-blue streak of a fish, the quickest thing in the sea. It watches everything: the moment ' +
            'something is about to go for it - a knife, a stalker\'s lunge - it darts sideways out of the way. ' +
            'It needs a second to be ready again, and that second is the only time anyone ever catches one.',
      backColor: C(0.30, 0.56, 0.86), bellyColor: C(0.90, 0.94, 0.98), finColor: C(0.60, 0.86, 1.0),
      eyeColor: C(0.04, 0.05, 0.08),
      maxHealth: 12, cruiseSpeed: 3.2, sprintSpeed: 9, turnRate: 5,
      senseRadius: 14, schoolSize: 4, groups: 1.5, altitude: 3, wagRate: 12,
      shape: { length: 0.36, height: 0.16, width: 0.09, noseSharpness: 0.85, bellyPosition: 0.35,
               tailHeight: 0.4, tailSweep: 0.35, tailFork: 0.75, dorsalFin: 0.12, sideFin: 0.1,
               stripes: 1, eyeSize: 0.05 }
    }),

    fish('lavaglooper', 'Lava Glooper', 'vents', 'bulb', {
      alsoIn: ['coral', 'abyss'], planets: [2],
      bubbleInterval: [0.25, 0.7], bubbleSize: 0.018,
      note: 'A fat, slow, round fish that looks like a lump of lava: glowing orange-yellow where it is hot, with dark ' +
            'cooled crust in patches all over it. It never stops fizzing - a steady trickle of very little bubbles ' +
            'comes off it wherever it goes. Harmless, however hot it looks.',
      backColor: C(1.0, 0.36, 0.04), bellyColor: C(1.0, 0.78, 0.22), finColor: C(0.96, 0.20, 0.02),
      eyeColor: C(1.0, 0.95, 0.60), spotColor: C(0.16, 0.06, 0.04), glow: 0.5,
      maxHealth: 70, cruiseSpeed: 0.7, sprintSpeed: 1.8, turnRate: 1.0,
      schoolSize: 2, groups: 1.2, altitude: 2.5, wagRate: 2.2,
      shape: { length: 0.8, height: 0.44, width: 0.42, bellyPosition: 0.42, noseSharpness: 0.05,
               crossSection: 2.0, tailHeight: 0.2, tailSweep: 0.14, tailFork: 0.1,
               dorsalFin: 0.06, sideFin: 0.12, eyeSize: 0.05, spots: 22, spotSize: 0.07,
               spineSegments: 16, radialSegments: 14 }
    }),

    fish('hotfish', 'Hot Fish', 'vents', 'torpedo', {
      alsoIn: ['shallows', 'coral'], planets: [2], heats: true,
      note: 'A dark red fish that keeps its heat inside - until something comes near. Then it heats up, glowing orange, ' +
            'then yellow, then almost white, and anything that stays close gets burned. Back off and it cools down again.',
      backColor: C(0.56, 0.10, 0.06), bellyColor: C(0.86, 0.36, 0.16), finColor: C(0.96, 0.30, 0.06),
      eyeColor: C(1.0, 0.80, 0.30),
      maxHealth: 40, cruiseSpeed: 1.0, sprintSpeed: 2.6, turnRate: 1.6,
      schoolSize: 2, groups: 2.5, altitude: 2.5, wagRate: 4,
      shape: { length: 0.55, height: 0.30, width: 0.18, noseSharpness: 0.45, tailFork: 0.4,
               dorsalFin: 0.16, sideFin: 0.12, backSpikes: 5, eyeSize: 0.05 }
    }),

    fish('lavajaw', 'Lava Jaw Eel', 'vents', 'eel', {
      planets: [2], ignoresScrap: true, groups: 0,
      note: 'A long black eel crusted like cooled lava, with bright orange cracks glowing in rings all down it, and a ' +
            'jaw full of teeth that glow like coals. It hunts the Boiling Field and the Smoulder Plain for fish - and ' +
            'bites anything that comes too close. It has no interest in scrap metal at all.',
      diet: 'carnivore',
      backColor: C(0.10, 0.07, 0.06), bellyColor: C(0.36, 0.14, 0.06), finColor: C(1.0, 0.40, 0.06),
      stripeColor: C(1.0, 0.48, 0.08), eyeColor: C(1.0, 0.86, 0.30), glow: 0.3,
      maxHealth: 160, cruiseSpeed: 2.4, sprintSpeed: 6.8, turnRate: 2.0,
      senseRadius: 28, biteDamage: 16, biteInterval: 3, schoolSize: 1, altitude: 3, wagRate: 2.8,
      shape: { length: 3.0, height: 0.10, width: 0.08, bellyPosition: 0.18, noseSharpness: 0.3,
               crossSection: 2.2, tailHeight: 0.16, tailSweep: 0.2, tailFork: 0.2,
               dorsalFin: 0.08, ventralFin: 0.04, sideFin: 0.08, eyeSize: 0.02,
               stripes: 9, boldStripes: true, hiddenTeeth: true,
               toothColors: [[1.0, 0.80, 0.30], [1.0, 0.56, 0.12], [1.0, 0.92, 0.50]],
               jawLength: 0.2, backSpikes: 9, spineSegments: 40, radialSegments: 10 }
    }),

    fish('mantafrog', 'Manta Frog', 'plateau', 'disc', {
      alsoIn: ['abyss', 'kelp'], tongue: true,
      note: 'A big green oceanic ray, two and a half metres from wingtip to wingtip, with a wide frog-like mouth. It eats ' +
            'like a frog, too: it picks out a small fish ahead of it, shoots out a long sticky pink tongue, and reels it ' +
            'in. Harmless to divers - you are far too big.',
      backColor: C(0.20, 0.52, 0.22), bellyColor: C(0.78, 0.92, 0.66), finColor: C(0.16, 0.42, 0.18),
      eyeColor: C(0.90, 0.80, 0.20), spotColor: C(0.10, 0.30, 0.12),
      maxHealth: 120, cruiseSpeed: 1.6, sprintSpeed: 3.8, turnRate: 1.0,
      schoolSize: 1, groups: 0.8, altitude: 6, wagRate: 1.4,
      shape: { length: 1.6, height: 0.08, width: 0.85, bellyPosition: 0.38, noseSharpness: 0.1,
               crossSection: 1.8, tailHeight: 0.04, tailSweep: 0.5, tailFork: 0,
               dorsalFin: 0, ventralFin: 0, sideFin: 0, eyeSize: 0.04, eyeRing: true,
               mouthLine: 0.03, jawLength: 0.12, jawTeeth: false, spots: 16, spotSize: 0.04, spineSegments: 18 }
    }),

    fish('bigfinfast', 'Big Fin Fast Fish', 'plateau', 'arrow', {
      alsoIn: ['kelp', 'abyss'], dodges: true,
      note: 'A bigger, faster cousin of the Fast Fish: a metre and a half of sleek blue and silver with a pointed snout ' +
            'and an enormous spotted sail of a fin along its back, which it raises when it turns. It is the fastest thing ' +
            'in the sea, and like the Fast Fish it sees an attack coming and is somewhere else before it lands.',
      backColor: C(0.10, 0.26, 0.62), bellyColor: C(0.86, 0.90, 0.94), finColor: C(0.18, 0.40, 0.90),
      eyeColor: C(0.04, 0.05, 0.08), spotColor: C(0.10, 0.18, 0.40),
      maxHealth: 70, cruiseSpeed: 4.2, sprintSpeed: 12, turnRate: 3.2,
      senseRadius: 18, schoolSize: 2, groups: 0.8, altitude: 5, wagRate: 6,
      shape: { length: 1.45, height: 0.14, width: 0.08, noseSharpness: 0.95, bellyPosition: 0.35,
               tailHeight: 0.42, tailSweep: 0.4, tailFork: 0.85, dorsalFin: 0.75, ventralFin: 0.1, sideFin: 0.08,
               spots: 10, spotSize: 0.02, stripes: 1, eyeSize: 0.025, spineSegments: 22 }
    }),

    fish('ashfinfast', 'Ash Fin Fast Fish', 'plateau', 'arrow', {
      alsoIn: ['boulders', 'abyss'], planets: [2], dodges: true,
      note: 'The Big Fin Fast Fish of Vireth: ash grey all over, with a great charcoal sail of a fin speckled like soot ' +
            'and two orange eyes. It streaks over the Ash Plateau faster than anything else there, and dodges anything ' +
            'that tries to catch it.',
      backColor: C(0.40, 0.39, 0.37), bellyColor: C(0.80, 0.78, 0.75), finColor: C(0.20, 0.19, 0.18),
      eyeColor: C(1.0, 0.50, 0.10), spotColor: C(0.10, 0.10, 0.09),
      maxHealth: 70, cruiseSpeed: 4.2, sprintSpeed: 12, turnRate: 3.2,
      senseRadius: 18, schoolSize: 2, groups: 0.6, altitude: 5, wagRate: 6,
      shape: { length: 1.45, height: 0.14, width: 0.08, noseSharpness: 0.95, bellyPosition: 0.35,
               tailHeight: 0.42, tailSweep: 0.4, tailFork: 0.85, dorsalFin: 0.75, ventralFin: 0.1, sideFin: 0.08,
               spots: 10, spotSize: 0.02, stripes: 1, eyeSize: 0.025, spineSegments: 22 }
    }),

    fish('ashmouth', 'Ash Mouth Eel', 'plateau', 'eel', {
      planets: [2], ignoresScrap: true, ashCloud: true, groups: 0,
      note: 'A long ash-grey eel with an enormous black mouth, hunting low over the Ash Plateau. It bites anything that ' +
            'comes close - and hurt it, and it blows a thick cloud of ash out of that mouth and slips away inside it.',
      diet: 'carnivore',
      backColor: C(0.36, 0.35, 0.33), bellyColor: C(0.66, 0.64, 0.60), finColor: C(0.22, 0.21, 0.20),
      eyeColor: C(1.0, 0.50, 0.10), spotColor: C(0.16, 0.15, 0.14),
      maxHealth: 140, cruiseSpeed: 2.2, sprintSpeed: 6.2, turnRate: 2.0,
      senseRadius: 26, biteDamage: 12, biteInterval: 3, schoolSize: 1, altitude: 2, wagRate: 2.6,
      shape: { length: 2.6, height: 0.11, width: 0.09, bellyPosition: 0.16, noseSharpness: 0.15,
               crossSection: 2.2, tailHeight: 0.14, tailSweep: 0.2, tailFork: 0.2,
               dorsalFin: 0.07, ventralFin: 0.04, sideFin: 0.07, eyeSize: 0.02,
               spots: 18, spotSize: 0.03, hiddenTeeth: true,
               toothColors: [[0.30, 0.29, 0.27], [0.20, 0.19, 0.18]],
               jawLength: 0.26, mouthLine: 0.03, backSpikes: 6, spineSegments: 36, radialSegments: 10 }
    }),

    // ------------------------------------------------------------ Boulder Field
    fish('gulper', 'Stone Gulper', 'boulders', 'bulb', {
      nests: true,
      note: "Heavy bottom-feeder with a huge round head and a spined back.",
      // Heavy bottom-feeder with a huge round head.
      backColor: C(0.30, 0.30, 0.33), bellyColor: C(0.70, 0.68, 0.60), finColor: C(0.42, 0.40, 0.38),
      maxHealth: 45, cruiseSpeed: 1.1, sprintSpeed: 2.4, turnRate: 1.2,
      schoolSize: 2, groups: 6, altitude: 1.5, wagRate: 3.5,
      shape: { length: 0.72, height: 0.30, width: 0.26, bellyPosition: 0.28, noseSharpness: 0.08,
               crossSection: 2.4, tailHeight: 0.24, tailFork: 0.20, dorsalFin: 0.12, sideFin: 0.18,
               eyeSize: 0.045, backSpikes: 4, spineSegments: 16 }
    }),

    fish('cobblejaw', 'Cobblejaw', 'boulders', 'boxy', {
      nests: true,
      note: 'Squat and armoured, the colour of the rubble it grazes. Sits ' +
            'still often enough that you find them by moving, not by looking.',
      backColor: C(0.40, 0.38, 0.34), bellyColor: C(0.72, 0.70, 0.62), finColor: C(0.52, 0.46, 0.36),
      maxHealth: 40, cruiseSpeed: 1.0, sprintSpeed: 2.9, turnRate: 1.6,
      schoolSize: 4, groups: 8, altitude: 1.6, wagRate: 3.2,
      shape: { length: 0.44, height: 0.34, width: 0.32, bellyPosition: 0.44,
               noseSharpness: 0.18, crossSection: 5.5, tailHeight: 0.20,
               tailSweep: 0.16, tailFork: 0.1, dorsalFin: 0.10, ventralFin: 0.06,
               sideFin: 0.16, eyeSize: 0.055, backSpikes: 5, spineSegments: 12 }
    }),
    fish('skate', 'Rift Skate', 'boulders', 'ray', {
      note: "Wide and flat, gliding low over the rubble.",
      // Wide and flat rather than tall - a ray gliding over the rubble.
      backColor: C(0.26, 0.24, 0.28), bellyColor: C(0.78, 0.76, 0.70), finColor: C(0.34, 0.32, 0.34),
      maxHealth: 34, cruiseSpeed: 1.3, sprintSpeed: 3.2, turnRate: 1.5,
      schoolSize: 2, groups: 7, altitude: 1.2, wagRate: 2.4,
      shape: { skateTail: true, roundWings: true, length: 0.66, height: 0.055, width: 0.44, bellyPosition: 0.38, noseSharpness: 0.5,
               crossSection: 1.7, tailHeight: 0.07, tailSweep: 0.34, tailFork: 0,
               dorsalFin: 0, ventralFin: 0, sideFin: 0, eyeSize: 0.028, spineSegments: 16 }
    }),

    fish('snakefish', 'Snake Fish', 'boulders', 'eel', {
      alsoIn: ['coral'],
      note: 'Three and a half metres of banded rope. It has no trick for ' +
            'hiding and no speed to run with, so it simply pours itself ' +
            'between the boulders and is gone.',
      backColor: C(0.15, 0.20, 0.13), bellyColor: C(0.88, 0.86, 0.52), finColor: C(0.22, 0.30, 0.16),
      eyeColor: C(0.72, 0.62, 0.10),
      maxHealth: 26, cruiseSpeed: 1.5, sprintSpeed: 3.4,
      // Long things do not corner. It swings its whole length around instead.
      turnRate: 1.2,
      // Solitary, and thin on the ground: one of these is already plenty of
      // animal, and a reef with sixty of them in it is not a reef with a
      // snake in it.
      schoolSize: 1, groups: 2, altitude: 3,
      // Slow beats, big ones - the wave is what moves it, not a tail flick.
      wagRate: 3.4,
      shape: { length: 4.2, height: 0.026, width: 0.023, bellyPosition: 0.42,
               noseSharpness: 0.75, crossSection: 2.1, tailHeight: 0.042,
               tailSweep: 0.08, tailFork: 0, dorsalFin: 0.018, ventralFin: 0,
               sideFin: 0, eyeSize: 0.010, eyePosition: 0.045, eyeHeight: 0.55,
               stripes: 14, mouthLine: 0.010,
               // Eleven links and a long stride to the wave: a proper serpent.
               bodySegments: 11, bodySwing: 0.3,
               spineSegments: 33, radialSegments: 8 }
    }),

    // ------------------------------------------------------------- The Cold Reef
    fish('coralfish', 'Coral Fish', 'coldreef', 'disc', {
      alsoIn: ['coral'],
      note: 'It does not hide behind the coral, it hides as the coral: stops ' +
            'dead, stands on its nose and holds a fan of red spines out into ' +
            'the current. The colours are the sea fan\'s own, down to the ' +
            'dark red at the base. Swim close enough to touch one and it ' +
            'stops being a plant very suddenly.',
      // The sea fan's own palette - dark red at the root, bright at the edge.
      backColor: C(0.55, 0.10, 0.12), bellyColor: C(0.95, 0.35, 0.28), finColor: C(0.88, 0.28, 0.22),
      eyeColor: C(0.12, 0.03, 0.04),
      maxHealth: 24, cruiseSpeed: 1.0, sprintSpeed: 4.8, turnRate: 2.6,
      senseRadius: 13, schoolSize: 2, groups: 6, altitude: 1.8, wagRate: 3.2,
      // Freezes when anything comes within this, and gives up the act at the
      // second one, which is close enough to have been about to touch it.
      mimic: true, mimicRange: 26, mimicBreak: 4.2,
      drops: { titanium: [1, 1] },
      shape: { length: 0.42, height: 0.54, width: 0.05, bellyPosition: 0.46,
               noseSharpness: 0.3, crossSection: 1.5, tailHeight: 0.30,
               tailSweep: 0.16, tailFork: 0.15, dorsalFin: 0.20, ventralFin: 0.16,
               sideFin: 0.06, eyeSize: 0.028, eyePosition: 0.10,
               // The branches. Nine of them, which is what sells it.
               backSpikes: 9,
               spineSegments: 16, radialSegments: 9 }
    }),

    fish('lacefish', 'Lacefish', 'coldreef', 'ribbon', {
      note: 'Trails through the cold coral like something come loose from it. ' +
            'Almost transparent, and lit faintly along the edges, which is ' +
            'the only reason you ever see one.',
      backColor: C(0.72, 0.60, 0.70), bellyColor: C(0.94, 0.88, 0.92), finColor: C(0.86, 0.66, 0.80),
      eyeColor: C(0.20, 0.08, 0.16), glow: 0.4,
      maxHealth: 18, cruiseSpeed: 1.1, sprintSpeed: 3.0, turnRate: 1.8,
      schoolSize: 4, groups: 6, altitude: 4, wagRate: 2.8,
      shape: { length: 0.62, height: 0.22, width: 0.03, bellyPosition: 0.34,
               noseSharpness: 0.5, crossSection: 1.6, tailHeight: 0.18,
               tailSweep: 0.26, tailFork: 0.15, dorsalFin: 0.16, ventralFin: 0.13,
               sideFin: 0.06, eyeSize: 0.030, spineSegments: 18 }
    }),
    fish('polypfish', 'Polyp Fish', 'coldreef', 'bulb', {
      note: 'Short, round and covered in stubby growths it did not grow. It ' +
            'lives among the coral heads and looks enough like one of them to ' +
            'be missed by most things.',
      backColor: C(0.78, 0.46, 0.50), bellyColor: C(0.96, 0.84, 0.82), finColor: C(0.62, 0.30, 0.36),
      eyeColor: C(0.08, 0.03, 0.04),
      maxHealth: 28, cruiseSpeed: 0.9, sprintSpeed: 2.4, turnRate: 2.0,
      schoolSize: 3, groups: 6, altitude: 1.8, wagRate: 3.0,
      drops: { quartz: [1, 1] },
      shape: { length: 0.34, height: 0.38, width: 0.32, bellyPosition: 0.40,
               noseSharpness: 0.15, crossSection: 2.8, tailHeight: 0.18,
               tailSweep: 0.14, tailFork: 0.2, dorsalFin: 0.10, ventralFin: 0.07,
               sideFin: 0.14, eyeSize: 0.055, eyeRing: true, backSpikes: 6,
               spineSegments: 14, radialSegments: 11 }
    }),
    fish('deepgrazer', 'Deep Grazer', 'coldreef', 'diamond', {
      alsoIn: ['abyss'],
      note: 'Works the coral in slow sweeps, head down, and does not look up ' +
            'for anything. The most ordinary animal in the deep, and there ' +
            'are a great many of them.',
      backColor: C(0.40, 0.44, 0.52), bellyColor: C(0.84, 0.86, 0.88), finColor: C(0.52, 0.56, 0.64),
      eyeColor: C(0.06, 0.07, 0.09),
      maxHealth: 22, cruiseSpeed: 1.4, sprintSpeed: 3.6, turnRate: 2.4,
      // Common, not infinite: it also ranges over the plain, which is more
      // than half the map, so every group here is a group everywhere.
      schoolSize: 8, groups: 4, altitude: 2.6, wagRate: 5.0,
      shape: { length: 0.36, height: 0.30, width: 0.12, bellyPosition: 0.42,
               noseSharpness: 0.45, tailHeight: 0.26, tailSweep: 0.20,
               tailFork: 0.45, dorsalFin: 0.14, sideFin: 0.11, eyeSize: 0.042,
               stripes: 2 }
    }),
    fish('thicketeel', 'Thicket Eel', 'coldreef', 'eel', {
      note: 'Lives in the coral rather than over it: a head in a gap and two ' +
            'metres of body somewhere behind it. Comes out at the exact ' +
            'moment you have decided it will not.',
      backColor: C(0.34, 0.26, 0.34), bellyColor: C(0.70, 0.62, 0.60), finColor: C(0.46, 0.34, 0.44),
      eyeColor: C(0.88, 0.76, 0.22), glow: 0.2,
      maxHealth: 36, cruiseSpeed: 1.0, sprintSpeed: 4.2, turnRate: 1.6,
      schoolSize: 1, groups: 5, altitude: 1.4, wagRate: 2.0,
      shape: { length: 2.0, height: 0.075, width: 0.06, bellyPosition: 0.30,
               noseSharpness: 0.5, crossSection: 2.0, tailHeight: 0.09,
               tailSweep: 0.16, tailFork: 0, dorsalFin: 0.05, ventralFin: 0,
               sideFin: 0.04, eyeSize: 0.024, mouthLine: 0.012,
               bodySegments: 6, bodySwing: 0.26,
               spineSegments: 22, radialSegments: 8 }
    }),

    // ------------------------------------------------------------ The Vent Field
    fish('smokerfin', 'Smokerfin', 'vents', 'torpedo', {
      note: 'Soot-black with a seam of heat down each flank. It holds station ' +
            'in the shimmer coming off a chimney, which is warm, and which is ' +
            'where its food is, and it will not be moved off it.',
      backColor: C(0.13, 0.11, 0.11), bellyColor: C(0.52, 0.30, 0.18), finColor: C(0.86, 0.32, 0.10),
      eyeColor: C(1.0, 0.72, 0.22), glow: 0.5,
      maxHealth: 30, cruiseSpeed: 1.4, sprintSpeed: 4.4, turnRate: 2.2,
      schoolSize: 5, groups: 6, altitude: 6, wagRate: 5.5,
      drops: { titanium: [1, 2] },
      shape: { length: 0.48, height: 0.26, width: 0.14, bellyPosition: 0.38,
               noseSharpness: 0.6, crossSection: 2.2, tailHeight: 0.32,
               tailSweep: 0.24, tailFork: 0.5, dorsalFin: 0.16, ventralFin: 0.08,
               sideFin: 0.12, eyeSize: 0.045, eyeRing: true, stripes: 5 }
    }),
    fish('ashskate', 'Ash Skate', 'vents', 'ray', {
      note: 'Grey as the floor it lies on, and usually half buried in it. ' +
            'The first you know of one is the cloud it leaves behind.',
      backColor: C(0.28, 0.26, 0.25), bellyColor: C(0.72, 0.68, 0.62), finColor: C(0.36, 0.30, 0.28),
      eyeColor: C(0.90, 0.58, 0.16),
      maxHealth: 40, cruiseSpeed: 1.2, sprintSpeed: 3.4, turnRate: 1.5,
      schoolSize: 2, groups: 5, altitude: 1.4, wagRate: 2.2,
      shape: { skateTail: true, roundWings: true, length: 0.72, height: 0.06, width: 0.48, bellyPosition: 0.40,
               noseSharpness: 0.45, crossSection: 1.6, tailHeight: 0.07,
               tailSweep: 0.36, tailFork: 0, dorsalFin: 0, ventralFin: 0,
               sideFin: 0, eyeSize: 0.03, eyePosition: 0.18, eyeHeight: 0.9,
               spineSegments: 16 }
    }),
    fish('ventshrimp', 'Vent Shrimp', 'vents', 'shrimp', {
      note: 'They swarm the hot water in their thousands and they are blind, ' +
            'every one of them - there is nothing down here to see. The heat ' +
            'is what they follow.',
      backColor: C(0.94, 0.86, 0.80), bellyColor: C(1.0, 0.94, 0.88), finColor: C(0.88, 0.62, 0.48),
      eyeColor: C(0.62, 0.42, 0.34), glow: 0.4,
      maxHealth: 6, cruiseSpeed: 1.0, sprintSpeed: 3.4, turnRate: 4.2,
      senseRadius: 8, schoolSize: 14, groups: 7, altitude: 2.4, wagRate: 11,
      drops: { titanium: [1, 1] },
      shape: { length: 0.10, height: 0.20, width: 0.15, bellyPosition: 0.34,
               noseSharpness: 0.35, tailHeight: 0.24, tailSweep: 0.18,
               tailFork: 0.3, dorsalFin: 0, sideFin: 0,
               // Blind: no eye at all, which on a card reads instantly.
               eyeSize: 0, antennae: 1.4, legPairs: 3,
               spineSegments: 12, radialSegments: 8 }
    }),

    // ---------------------------------------------------------- Crystal Caverns
    fish('goldfin', 'Goldfin', 'crystal', 'diamond', {
      note: "Cast in soft gold. Slow, heavy, and worth cutting open.",
      // Cast in soft gold. Slow, heavy, and worth cutting open.
      backColor: C(0.95, 0.72, 0.12), bellyColor: C(1.0, 0.90, 0.52), finColor: C(0.78, 0.52, 0.06),
      eyeColor: C(0.15, 0.10, 0.02), glow: 0.25,
      maxHealth: 38, cruiseSpeed: 1.1, sprintSpeed: 2.6, turnRate: 1.3,
      schoolSize: 4, groups: 5, altitude: 3, wagRate: 3.2,
      drops: { gold: [1, 2] },
      shape: { length: 0.44, height: 0.34, width: 0.16, bellyPosition: 0.36, noseSharpness: 0.4,
               crossSection: 2.8, tailHeight: 0.30, tailSweep: 0.22, tailFork: 0.5,
               dorsalFin: 0.16, sideFin: 0.12, eyeSize: 0.05, stripes: 2 }
    }),
    fish('diamondfish', 'Prism Diamondfish', 'crystal', 'boxy', {
      note: "Faceted and near-colourless. Catches what little light gets down here.",
      // Faceted and near-colourless; it catches what little light reaches here.
      backColor: C(0.78, 0.92, 0.98), bellyColor: C(0.95, 0.99, 1.0), finColor: C(0.62, 0.86, 0.96),
      eyeColor: C(0.20, 0.35, 0.45), glow: 0.7,
      maxHealth: 52, cruiseSpeed: 0.9, sprintSpeed: 2.2, turnRate: 1.1,
      schoolSize: 2, groups: 5, altitude: 4, wagRate: 2.6,
      drops: { diamond: [1, 1], quartz: [1, 2] },
      shape: { length: 0.36, height: 0.30, width: 0.26, bellyPosition: 0.45, noseSharpness: 0.6,
               crossSection: 6, tailHeight: 0.20, tailSweep: 0.16, tailFork: 0.2,
               dorsalFin: 0.12, sideFin: 0.10, eyeSize: 0.05, backSpikes: 3, radialSegments: 7 }
    }),
    fish('krill', 'Crystal Krill', 'crystal', 'shrimp', {
      note: 'Swarms that glow faintly pink. The caverns are never entirely dark because of them.',
      backColor: C(0.92, 0.52, 0.76), bellyColor: C(1.0, 0.80, 0.92), finColor: C(0.86, 0.40, 0.70),
      eyeColor: C(0.20, 0.05, 0.14), glow: 1,
      maxHealth: 5, cruiseSpeed: 0.9, sprintSpeed: 3.2, turnRate: 4.5,
      senseRadius: 8, schoolSize: 16, groups: 7, altitude: 3, wagRate: 12,
      drops: { quartz: [1, 1] },
      shape: { length: 0.09, height: 0.20, width: 0.15, bellyPosition: 0.32, noseSharpness: 0.35,
               tailHeight: 0.26, tailSweep: 0.18, tailFork: 0.35, dorsalFin: 0,
               sideFin: 0, eyeSize: 0.09, antennae: 1.2, legPairs: 3,
               spineSegments: 12, radialSegments: 8 }
    }),
    fish('silverscale', 'Silverscale', 'crystal', 'torpedo', {
      note: "Quick and bright. The crystal country has no shortage of them.",
      // Quick, bright and common - the biome's small change.
      backColor: C(0.80, 0.84, 0.88), bellyColor: C(0.96, 0.98, 1.0), finColor: C(0.60, 0.68, 0.76),
      glow: 0.3, maxHealth: 20, cruiseSpeed: 2.0, sprintSpeed: 4.6, turnRate: 2.6,
      schoolSize: 7, groups: 6, altitude: 5, wagRate: 6.5,
      drops: { titanium: [1, 1] },
      shape: { length: 0.30, height: 0.24, width: 0.12, noseSharpness: 0.7, tailFork: 0.6,
               dorsalFin: 0.14, sideFin: 0.10, eyeSize: 0.05, stripes: 3 }
    }),

    fish('diamondlev', 'Diamond Fish Leviathan', 'crystal', 'diamond', {
      leviathan: true, markerColor: '#bfe9ff',
      diet: 'carnivore', groups: 0,
      note: 'Eleven metres of cut stone with a fish inside it. Nothing else ' +
            'down here comes close to what it can take: hit it hard enough ' +
            'and it simply stops, sets, and grows the damage back while you ' +
            'watch. Whittling it away does not work. Only a diver who will ' +
            'not stop swinging ever finishes one.',
      backColor: C(0.60, 0.81, 0.95), bellyColor: C(0.95, 0.99, 1.0), finColor: C(0.74, 0.91, 1.0),
      eyeColor: C(0.10, 0.28, 0.42), glow: 0.3,
      // The whole animal. Three thousand, and it heals.
      maxHealth: 3000, cruiseSpeed: 1.3, sprintSpeed: 4.2, turnRate: 0.55,
      senseRadius: 52, biteDamage: 36, biteInterval: 4.2,
      schoolSize: 1, altitude: 12, wagRate: 0.8,
      shape: { length: 11, height: 0.34, width: 0.27, bellyPosition: 0.44,
               noseSharpness: 0.55,
               // Low power on the superellipse: a faceted section rather than
               // a round one, so it reads as cut rather than grown.
               crossSection: 1.35,
               tailHeight: 0.38, tailSweep: 0.30, tailFork: 0.30,
               dorsalFin: 0.16, ventralFin: 0.10, sideFin: 0.15,
               eyeSize: 0.018, eyeRing: true, eyePosition: 0.15,
               mouthLine: 0.012, jawLength: 0.13, backSpikes: 9, stripes: 5,
               spineSegments: 24, radialSegments: 10 }
    }),

    // -------------------------------------------------------------- Deep Trench
    fish('lanternjaw', 'Lanternjaw', 'trench', 'eel', {
      note: "Bioluminescent eel. Often the only thing visible in the trench.",
      // Bioluminescent eel. Often the only thing you can see down there.
      backColor: C(0.10, 0.55, 0.60), bellyColor: C(0.35, 0.95, 0.90), finColor: C(0.25, 0.85, 0.80),
      eyeColor: C(0.90, 1.0, 0.55), glow: 1, maxHealth: 26, cruiseSpeed: 1.3,
      schoolSize: 3, groups: 6, altitude: 6, wagRate: 3,
      shape: { length: 0.90, height: 0.10, width: 0.075, bellyPosition: 0.20, noseSharpness: 0.30,
               tailHeight: 0.16, tailFork: 0, dorsalFin: 0.07, ventralFin: 0.05, sideFin: 0.05,
               eyeSize: 0.03, spineSegments: 22, radialSegments: 8 }
    }),
    fish('trenchdart', 'Trench Dart', 'trench', 'arrow', {
      note: 'Mirror-sided and very fast, in schools that turn as one. The ' +
            'flash of a school turning is often the only light down here.',
      backColor: C(0.52, 0.58, 0.66), bellyColor: C(0.88, 0.92, 0.98), finColor: C(0.40, 0.50, 0.62),
      glow: 0.45, maxHealth: 12, cruiseSpeed: 2.0, sprintSpeed: 6.4, turnRate: 3.8,
      schoolSize: 9, groups: 8, altitude: 5, wagRate: 10,
      shape: { length: 0.30, height: 0.17, width: 0.09, bellyPosition: 0.40,
               noseSharpness: 0.92, tailHeight: 0.26, tailSweep: 0.28, tailFork: 0.65,
               dorsalFin: 0.14, ventralFin: 0.08, sideFin: 0.10, eyeSize: 0.06,
               spineSegments: 14 }
    }),
    fish('ribbon', 'Abyss Ribbon', 'trench', 'ribbon', {
      note: "A metre of violet streamer, drifting in the dark.",
      // Long violet streamer that drifts in the dark.
      backColor: C(0.30, 0.10, 0.45), bellyColor: C(0.65, 0.40, 0.95), finColor: C(0.50, 0.20, 0.75),
      glow: 0.4, maxHealth: 22, cruiseSpeed: 1.05, sprintSpeed: 2.6, turnRate: 1.1,
      schoolSize: 2, groups: 5, altitude: 9, wagRate: 2.2,
      shape: { length: 1.20, height: 0.16, width: 0.03, bellyPosition: 0.22, noseSharpness: 0.4,
               tailHeight: 0.12, tailSweep: 0.40, tailFork: 0, dorsalFin: 0.10, ventralFin: 0.08,
               sideFin: 0, eyeSize: 0.022, spineSegments: 24 }
    }),

    // ------------------------------------------------------------ King's Domain
    fish('crownfin', 'Crownfin', 'kings', 'diamond', {
      note: "Bronze and armoured, living in the shadow of the hoard.",
      // Lives in the hoard's shadow. Bronze, armoured, unbothered by stalkers.
      backColor: C(0.42, 0.28, 0.10), bellyColor: C(0.82, 0.70, 0.44), finColor: C(0.62, 0.44, 0.16),
      glow: 0.15, maxHealth: 40, cruiseSpeed: 1.4, sprintSpeed: 3.4,
      schoolSize: 4, groups: 5, altitude: 4, wagRate: 4,
      shape: { length: 0.5, height: 0.36, width: 0.14, bellyPosition: 0.34, noseSharpness: 0.5,
               tailHeight: 0.34, tailFork: 0.6, dorsalFin: 0.26, ventralFin: 0.12,
               sideFin: 0.12, eyeSize: 0.045, backSpikes: 3, stripes: 4 }
    }),

    // -------------------------------------------------------------- Whale Reach
    fish('snowfleck', 'Snowfleck', 'abyss', 'shrimp', {
      note: 'Feeds on the marine snow falling through the open water. Swarms ' +
            'of them hang in the dark like dust in a sunbeam, minus the sunbeam.',
      backColor: C(0.78, 0.80, 0.86), bellyColor: C(0.94, 0.96, 1.0), finColor: C(0.62, 0.68, 0.80),
      eyeColor: C(0.10, 0.10, 0.14), glow: 0.75,
      maxHealth: 4, cruiseSpeed: 0.7, sprintSpeed: 2.6, turnRate: 4.2,
      senseRadius: 7, schoolSize: 18, groups: 9, altitude: 14, wagRate: 13,
      shape: { length: 0.07, height: 0.22, width: 0.16, bellyPosition: 0.34,
               noseSharpness: 0.3, tailHeight: 0.24, tailSweep: 0.16, tailFork: 0.3,
               dorsalFin: 0, sideFin: 0, eyeSize: 0.10, antennae: 1.4, legPairs: 3,
               spineSegments: 10, radialSegments: 8 }
    }),
    fish('ghostbell', 'Ghost Bell', 'abyss', 'bulb', {
      note: 'A slow pale bell that pulses rather than swims. It has no eyes ' +
            'worth the name and does not appear to notice anything at all.',
      backColor: C(0.62, 0.70, 0.78), bellyColor: C(0.88, 0.94, 0.98), finColor: C(0.50, 0.62, 0.76),
      eyeColor: C(0.30, 0.38, 0.48), glow: 0.85,
      maxHealth: 20, cruiseSpeed: 0.55, sprintSpeed: 1.6, turnRate: 0.9,
      senseRadius: 9, schoolSize: 2, groups: 8, altitude: 18, wagRate: 1.1,
      shape: { length: 0.52, height: 0.66, width: 0.60, bellyPosition: 0.50,
               noseSharpness: 0.05, crossSection: 3.0, tailHeight: 0.44,
               tailSweep: 0.42, tailFork: 0, dorsalFin: 0, ventralFin: 0,
               sideFin: 0, eyeSize: 0.02, spineSegments: 16, radialSegments: 12 }
    }),
    fish('bluedrifter', 'Blue Drifter', 'abyss', 'ribbon', {
      note: "Open-water plankton feeder, drifting in loose ribbons.",
      // Open-water plankton feeder, drifting in loose ribbons near the whale.
      backColor: C(0.14, 0.32, 0.58), bellyColor: C(0.70, 0.88, 0.98), finColor: C(0.24, 0.48, 0.78),
      glow: 0.25, maxHealth: 24, cruiseSpeed: 1.2, sprintSpeed: 2.8, turnRate: 1.2,
      schoolSize: 6, groups: 6, altitude: 12, wagRate: 2.4,
      shape: { length: 0.8, height: 0.20, width: 0.05, bellyPosition: 0.28, noseSharpness: 0.45,
               tailHeight: 0.16, tailSweep: 0.3, tailFork: 0.15, dorsalFin: 0.14,
               ventralFin: 0.10, sideFin: 0.06, eyeSize: 0.03, spineSegments: 18 }
    }),

    // ------------------------------------------------------------- The predator
    fish('shark', 'Shark', 'shallows', 'shark', {
      planets: [1, 3],
      alsoIn: ['kelp'],
      diet: 'carnivore',
      note: 'Here for the Glimmerfin, and it will cross its whole range for ' +
            'one. It has no interest in scrap and none in you - but it will ' +
            'pick a fight with a stalker that gets in the way, and anything ' +
            'that cuts it has its full attention.',
      backColor: C(0.30, 0.34, 0.38), bellyColor: C(0.92, 0.93, 0.90), finColor: C(0.24, 0.28, 0.32),
      eyeColor: C(0.04, 0.04, 0.05),
      maxHealth: 180, cruiseSpeed: 2.4, sprintSpeed: 7.4, turnRate: 2.0,
      senseRadius: 34, biteDamage: 20, biteInterval: 3.0,
      schoolSize: 1, groups: 0, altitude: 5, wagRate: 3.0,
      shape: { length: 3.2, height: 0.15, width: 0.10, bellyPosition: 0.32,
               noseSharpness: 0.8, crossSection: 2.2,
               // The crescent tail and the fin that gives it away.
               tailHeight: 0.22, tailSweep: 0.24, tailFork: 0.7,
               dorsalFin: 0.17, ventralFin: 0.06, sideFin: 0.17,
               eyeSize: 0.016, eyePosition: 0.12, mouthLine: 0.014,
               jawLength: 0.15, spineSegments: 20, radialSegments: 11 }
    }),
    fish('megalodon', 'Megalodon Leviathan', 'abyss', 'shark', {
      leviathan: true, markerColor: '#9fb4c8',
      diet: 'carnivore', groups: 0,
      note: 'A shark eighteen metres long, patrolling the open water over the ' +
            'abyssal plain. It notices you from a long way off and comes in to ' +
            'circle; when the circling stops, it charges. Get out of the line ' +
            'of it - it turns wide at that speed - or cut it as it comes in.',
      backColor: C(0.25, 0.29, 0.33), bellyColor: C(0.88, 0.88, 0.84), finColor: C(0.19, 0.23, 0.27),
      eyeColor: C(0.03, 0.03, 0.04),
      maxHealth: 1500, cruiseSpeed: 3.0, sprintSpeed: 9.5, turnRate: 1.0,
      senseRadius: 60, biteDamage: 45, biteInterval: 4,
      schoolSize: 1, altitude: 22, wagRate: 1.6,
      shape: { length: 18, height: 0.16, width: 0.11, bellyPosition: 0.32,
               noseSharpness: 0.75, crossSection: 2.2,
               tailHeight: 0.24, tailSweep: 0.24, tailFork: 0.72,
               dorsalFin: 0.15, ventralFin: 0.06, sideFin: 0.18,
               eyeSize: 0.012, eyePosition: 0.12, mouthLine: 0.014,
               // Teeth that show only when it opens up - which is when it charges.
               hiddenTeeth: true, toothColors: [[0.96, 0.95, 0.90], [0.90, 0.88, 0.82]],
               jawLength: 0.16, spineSegments: 22, radialSegments: 12 }
    }),
    fish('stalker', 'Stalker', 'kelp', 'rustjaw', {
      planets: [1, 2, 4, 5],
      note: "Obsessed with scrap metal. Chews it, hauls it, and bites whatever interrupts.",
      diet: 'carnivore',
      backColor: C(0.22, 0.26, 0.20), bellyColor: C(0.62, 0.60, 0.46), finColor: C(0.30, 0.34, 0.24),
      eyeColor: C(0.95, 0.85, 0.15),
      maxHealth: 130, cruiseSpeed: 2.2, sprintSpeed: 6.2, turnRate: 1.9,
      // A stalker that bites every 1.8s for 22 kills a full-health diver in
      // four passes with no way to answer. It now hits for less, far less
      // often, and breaks off after every bite (see the 'veerOff' state).
      senseRadius: 30, biteDamage: 13, biteInterval: 3.4,
      schoolSize: 1, groups: 0, altitude: 4.5, wagRate: 2.6,
      shape: { length: 2.6, height: 0.115, width: 0.085, bellyPosition: 0.18, noseSharpness: 0.25,
               crossSection: 2.3, tailHeight: 0.20, tailSweep: 0.22, tailFork: 0.25,
               dorsalFin: 0.09, ventralFin: 0.05, sideFin: 0.10, eyeSize: 0.022,
               hiddenTeeth: true,
               toothColors: [[0.56, 0.52, 0.46], [0.48, 0.34, 0.22], [0.66, 0.62, 0.54], [0.40, 0.29, 0.20], [0.58, 0.46, 0.34]],
               jawLength: 0.17, backSpikes: 7, spineSegments: 20, radialSegments: 10 }
    }),

    // ---------------------------------------------- Down in the rustjaws' caves
    fish('eliterustjaw', 'Elite Stalker', 'kelp', 'rustjaw', {
      planets: [1, 2, 4, 5], groups: 0, cave: true,
      note: "The stalkers' protector, half again the size of the others and scarred all over. " +
            "It lies in the great chamber of their caves and leaves you alone - until one of them " +
            "is hurt. Then the others call it, and it comes for whoever did it, and it does not " +
            "stop until they are out of the caves.",
      diet: 'carnivore',
      backColor: C(0.30, 0.16, 0.10), bellyColor: C(0.70, 0.52, 0.36), finColor: C(0.46, 0.18, 0.10),
      eyeColor: C(1.0, 0.30, 0.10), glow: 0.3,
      maxHealth: 420, cruiseSpeed: 2.6, sprintSpeed: 7.4, turnRate: 2.2,
      senseRadius: 34, biteDamage: 24, biteInterval: 2.6,
      schoolSize: 1, altitude: 3, wagRate: 2.4,
      shape: { length: 3.9, height: 0.12, width: 0.09, bellyPosition: 0.18, noseSharpness: 0.25,
               crossSection: 2.3, tailHeight: 0.22, tailSweep: 0.22, tailFork: 0.25,
               dorsalFin: 0.11, ventralFin: 0.05, sideFin: 0.11, eyeSize: 0.022,
               hiddenTeeth: true,
               toothColors: [[0.80, 0.76, 0.66], [0.56, 0.40, 0.26], [0.70, 0.62, 0.50]],
               jawLength: 0.19, backSpikes: 11, stripes: 6, spineSegments: 22, radialSegments: 10 }
    }),
    // ---------------------------------------------- Frostmere's Black Eyes
    fish('blackeye', 'Black Eye', 'boulders', 'rustjaw', {
      planets: [4], ignoresScrap: true, groups: 0,
      note: 'A rustjaw cousin of Frostmere, slate-grey with a pale belly and big round eyes black ' +
            'as holes. It is bigger and tougher than the White Fur Rustjaw and bites harder - and it ' +
            'does not care about scrap metal at all. It hunts, and that is all it does.',
      diet: 'carnivore',
      backColor: C(0.34, 0.37, 0.41), bellyColor: C(0.78, 0.80, 0.82), finColor: C(0.18, 0.19, 0.22),
      eyeColor: C(0.01, 0.01, 0.01), glow: 0.12,
      maxHealth: 220, cruiseSpeed: 2.4, sprintSpeed: 6.8, turnRate: 2.0,
      senseRadius: 34, biteDamage: 18, biteInterval: 3.0,
      schoolSize: 1, altitude: 4, wagRate: 2.6,
      drops: { tooth: [2, 4], titanium: [1, 2] },
      shape: { length: 3.0, height: 0.12, width: 0.09, bellyPosition: 0.2, noseSharpness: 0.25,
               crossSection: 2.3, tailHeight: 0.21, tailSweep: 0.22, tailFork: 0.25,
               dorsalFin: 0.10, ventralFin: 0.05, sideFin: 0.11, eyeSize: 0.032, eyePosition: 0.11,
               hiddenTeeth: true,
               toothColors: [[0.96, 0.96, 0.94], [0.86, 0.86, 0.84]],
               jawLength: 0.18, backSpikes: 8, spineSegments: 20, radialSegments: 10 }
    }),
    fish('eliteblackeye', 'Elite Black Eye', 'kings', 'rustjaw', {
      planets: [4], ignoresScrap: true, groups: 0,
      armor: 0.25, armorNote: 'The knife skids off the Elite Black Eye\'s hide',
      note: 'The biggest Black Eye there is: four and a half metres, jet black, scarred pale all over, ' +
            'with teeth like icicles. Not a leviathan - but strong enough that you will wish it was ' +
            'slower. It patrols the deep basins alone and goes for anything that swims into them.',
      diet: 'carnivore',
      backColor: C(0.05, 0.05, 0.06), bellyColor: C(0.40, 0.42, 0.46), finColor: C(0.03, 0.03, 0.04),
      stripeColor: C(0.70, 0.74, 0.78), eyeColor: C(0.02, 0.02, 0.02), glow: 0.2,
      maxHealth: 750, cruiseSpeed: 2.6, sprintSpeed: 7.6, turnRate: 2.1,
      senseRadius: 40, biteDamage: 30, biteInterval: 2.6,
      schoolSize: 1, altitude: 4, wagRate: 2.4,
      drops: { tooth: [5, 8], titanium: [3, 5], gold: [1, 2] },
      shape: { length: 4.5, height: 0.125, width: 0.095, bellyPosition: 0.2, noseSharpness: 0.25,
               crossSection: 2.3, tailHeight: 0.23, tailSweep: 0.22, tailFork: 0.28,
               dorsalFin: 0.12, ventralFin: 0.05, sideFin: 0.12, eyeSize: 0.03, eyePosition: 0.11,
               hiddenTeeth: true,
               toothColors: [[0.88, 0.96, 1.0], [0.96, 0.98, 1.0], [0.76, 0.90, 1.0]],
               jawLength: 0.2, backSpikes: 13, stripes: 7, spineSegments: 22, radialSegments: 10 }
    }),
    // ---------------------------------------------- Frostmere's White Eyes
    fish('whiteeye', 'White Eye', 'plateau', 'rustjaw', {
      planets: [4], ignoresScrap: true, groups: 0,
      note: 'The Black Eyes\' old enemy: a pale blue-white rustjaw cousin with huge glowing white eyes. ' +
            'On its own it hunts like any other. But every so often the White Eyes gather into an army ' +
            'and go to war on the Black Eyes - and sometimes their leviathan leads them.',
      diet: 'carnivore',
      backColor: C(0.78, 0.86, 0.94), bellyColor: C(0.96, 0.98, 1.0), finColor: C(0.60, 0.72, 0.86),
      eyeColor: C(1.0, 1.0, 1.0), glow: 0.35,
      maxHealth: 210, cruiseSpeed: 2.4, sprintSpeed: 6.9, turnRate: 2.0,
      senseRadius: 34, biteDamage: 17, biteInterval: 3.0,
      schoolSize: 1, altitude: 4, wagRate: 2.6,
      drops: { tooth: [2, 4], titanium: [1, 2] },
      shape: { length: 2.9, height: 0.12, width: 0.09, bellyPosition: 0.2, noseSharpness: 0.25,
               crossSection: 2.3, tailHeight: 0.21, tailSweep: 0.22, tailFork: 0.3,
               dorsalFin: 0.10, ventralFin: 0.05, sideFin: 0.11, eyeSize: 0.034, eyePosition: 0.11,
               hiddenTeeth: true,
               toothColors: [[0.70, 0.86, 1.0], [0.90, 0.96, 1.0]],
               jawLength: 0.18, backSpikes: 8, spineSegments: 20, radialSegments: 10 }
    }),
    fish('whiteeyelev', 'White Eye Leviathan', 'plateau', 'rustjaw', {
      planets: [4], ignoresScrap: true, groups: 0, leviathan: true, markerColor: '#eaf4ff',
      armor: 0.2, armorNote: 'The knife scrapes off the White Eye Leviathan\'s hide',
      note: 'The White Eyes have no elites. They have this instead: a White Eye grown to thirteen metres, ' +
            'eyes like two moons. Most of the time it cruises the Snow Plateau alone. When the White Eyes ' +
            'go to war, it often leads them - and a Black Eye camp does not last long after it arrives.',
      diet: 'carnivore',
      backColor: C(0.84, 0.90, 0.96), bellyColor: C(0.98, 0.99, 1.0), finColor: C(0.62, 0.76, 0.92),
      stripeColor: C(0.56, 0.70, 0.88), eyeColor: C(1.0, 1.0, 1.0), glow: 0.45,
      maxHealth: 2600, cruiseSpeed: 2.8, sprintSpeed: 7.2, turnRate: 1.3,
      senseRadius: 52, biteDamage: 42, biteInterval: 3.2,
      schoolSize: 1, altitude: 7, wagRate: 1.6,
      drops: { tooth: [14, 18], titanium: [8, 10], gold: [4, 6] },
      shape: { length: 13, height: 0.12, width: 0.09, bellyPosition: 0.2, noseSharpness: 0.25,
               crossSection: 2.3, tailHeight: 0.22, tailSweep: 0.22, tailFork: 0.3,
               dorsalFin: 0.11, ventralFin: 0.05, sideFin: 0.12, eyeSize: 0.03, eyePosition: 0.11,
               hiddenTeeth: true,
               toothColors: [[0.80, 0.92, 1.0], [0.96, 0.98, 1.0]],
               jawLength: 0.2, backSpikes: 16, stripes: 8, spineSegments: 26, radialSegments: 12 }
    }),
    fish('spiderfish', 'Spiderfish', 'kelp', 'bulb', {
      planets: [1, 2, 5], grounded: true, groups: 0, cave: true,
      note: "A fish on eight long legs that lives on the floors of the stalkers' caves. Most of the " +
            "time it is just there, standing in the dark. Get close and it scuttles at you and bites.",
      diet: 'carnivore',
      backColor: C(0.20, 0.16, 0.22), bellyColor: C(0.58, 0.50, 0.56), finColor: C(0.14, 0.10, 0.14),
      eyeColor: C(0.70, 1.0, 0.40), glow: 0.4,
      maxHealth: 40, cruiseSpeed: 0.9, sprintSpeed: 3.6, turnRate: 3,
      senseRadius: 7, biteDamage: 5, schoolSize: 1, altitude: 0.6, wagRate: 1,
      shape: { length: 0.6, height: 0.34, width: 0.32, bellyPosition: 0.5,
               noseSharpness: 0.4, crossSection: 2.4, tailHeight: 0.22, tailSweep: 0.2,
               dorsalFin: 0.12, sideFin: 0.06, eyeSize: 0.07, eyeRing: true,
               jawLength: 0.12, backSpikes: 3,
               legPairs: 4, legScale: 1.4, legStyle: 'jointed', legStance: 0.55,
               spineSegments: 12, radialSegments: 10 }
    }),

    fish('wormstalker', 'Wormstalker Leviathan', 'kelp', 'eel', {
      // Vireth's tunnels, not Staqrust's: Staqrust's are the stalkers' own.
      planets: [2],
      leviathan: true, markerColor: '#c8a070',
      diet: 'carnivore', groups: 0,
      note: 'A stalker grown long as a whale and built like a worm. It lives in the stalkers\' ' +
            'tunnels and digs new ones of its own: the sand heaves, a hole opens, and it comes up ' +
            'out of it a piece at a time. It goes back down the same way - and comes up somewhere else.',
      backColor: C(0.34, 0.28, 0.20), bellyColor: C(0.66, 0.58, 0.44), finColor: C(0.42, 0.30, 0.18),
      eyeColor: C(0.95, 0.80, 0.15),
      maxHealth: 2600, cruiseSpeed: 3.2, sprintSpeed: 7.5, turnRate: 1.2,
      senseRadius: 45, biteDamage: 34, biteInterval: 2.5, schoolSize: 1, altitude: 5, wagRate: 1,
      shape: { length: 24, height: 0.06, width: 0.05, bellyPosition: 0.2, noseSharpness: 0.3,
               crossSection: 2.2, tailHeight: 0.08, tailSweep: 0.1, tailFork: 0.1,
               dorsalFin: 0.03, sideFin: 0.03, eyeSize: 0.008, jawLength: 0.06, hiddenTeeth: true,
               toothColors: [[0.56, 0.52, 0.46], [0.48, 0.34, 0.22], [0.40, 0.29, 0.20]],
               backSpikes: 18, stripes: 10, bodySegments: 12, spineSegments: 36, radialSegments: 10 }
    }),

    // ------------------------------------------------------- The Stalker King
    fish('lavaback', 'Lavaback Tempiathan', 'abyss', 'whale', {
      planets: [2], leviathan: true, tempiathan: true, markerColor: '#ff7a1a', onlyIfHit: true, ignoresScrap: true,
      armor: 0.3, armorNote: 'The knife skids off the Lavaback\'s stone crust',
      note: 'A Tempiathan: a giant that only fights if you start it. This one is a slow whale of Vireth, eighteen metres long, its back a crust of black rock with ' +
            'lava glowing through the cracks. It is so strong that it knows nothing here can hurt it, so it ' +
            'ignores divers completely - until one hits it. Then it turns round. You do not have to kill it: ' +
            'scanning it is enough, and much wiser.',
      diet: 'whale',
      backColor: C(0.10, 0.08, 0.07), bellyColor: C(0.46, 0.22, 0.12), finColor: C(0.16, 0.10, 0.08),
      spotColor: C(1.0, 0.46, 0.08), stripeColor: C(1.0, 0.40, 0.06), eyeColor: C(1.0, 0.70, 0.20), glow: 0.4,
      maxHealth: 3600, cruiseSpeed: 1.6, sprintSpeed: 5.6, turnRate: 2.2,
      senseRadius: 70, biteDamage: 45, biteInterval: 3.6,
      schoolSize: 1, groups: 0, altitude: 18, wagRate: 0.7,
      drops: { titanium: [10, 14], gold: [5, 8], tooth: [6, 10] },
      shape: { length: 18, height: 0.19, width: 0.17, bellyPosition: 0.30, noseSharpness: 0.12,
               crossSection: 2.2, tailHeight: 0.26, tailSweep: 0.24, tailFork: 0.5,
               dorsalFin: 0.06, ventralFin: 0.04, sideFin: 0.15,
               eyeSize: 0.016, eyePosition: 0.19, eyeHeight: 0.05, eyeRing: true,
               mouthLine: 0.012, jawLength: 0.17, jawTeeth: false,
               knobs: 70, knobSize: 1.6, knobColor: [1.0, 0.42, 0.06],
               spineSegments: 26, radialSegments: 12 }
    }),
    fish('greenback', 'Greenback Tempiathan', 'plateau', 'whale', {
      leviathan: true, tempiathan: true, markerColor: '#6fd36a', onlyIfHit: true, ignoresScrap: true,
      armor: 0.35, armorNote: 'The knife sinks into moss and stops on the Greenback\'s hide',
      note: 'The biggest and strongest of all the Tempiathans: a green whale of Staqrust thirty-four ' +
            'metres long - only the Gigantaur of The Last World is bigger - with a ' +
            'back so overgrown with weed and moss that whole schools of small fish live on it. It is peaceful, like ' +
            'the Glasswhale, and ignores divers completely - but hit it and you will have woken the most powerful ' +
            'animal on the planet. Scan it. You do not need to kill it.',
      diet: 'whale',
      backColor: C(0.22, 0.42, 0.20), bellyColor: C(0.80, 0.88, 0.66), finColor: C(0.18, 0.34, 0.16),
      eyeColor: C(0.06, 0.08, 0.04), glow: 0.15,
      maxHealth: 6500, cruiseSpeed: 1.5, sprintSpeed: 5.8, turnRate: 2.2,
      senseRadius: 80, biteDamage: 55, biteInterval: 3.6,
      schoolSize: 1, groups: 0, altitude: 20, wagRate: 0.8,
      drops: { titanium: [14, 20], gold: [8, 12], diamond: [2, 4] },
      shape: { length: 34, height: 0.19, width: 0.17, bellyPosition: 0.30, noseSharpness: 0.12,
               crossSection: 2.2, tailHeight: 0.26, tailSweep: 0.24, tailFork: 0.5,
               dorsalFin: 0.06, ventralFin: 0.04, sideFin: 0.15,
               eyeSize: 0.016, eyePosition: 0.19, eyeHeight: 0.05, eyeRing: true,
               mouthLine: 0.012, jawLength: 0.17, jawTeeth: false,
               knobs: 170, knobSize: 3, knobColor: [0.36, 0.66, 0.22],
               spineSegments: 26, radialSegments: 12 }
    }),
    fish('frostback', 'Frostback Tempiathan', 'abyss', 'whale', {
      planets: [4], leviathan: true, tempiathan: true, markerColor: '#bfe8ff', onlyIfHit: true, ignoresScrap: true,
      armor: 0.3, armorNote: 'The knife bounces off the Frostback\'s ice',
      note: 'A Tempiathan of Frostmere: a giant pale-blue whale, eighteen metres long, with a back covered in ' +
            'a thick shell of ice that never melts. It is strong enough to fear nothing, so it ignores divers ' +
            'completely - unless one hits it. Then it turns round. Scan it, do not fight it: you do not need to kill it.',
      diet: 'whale',
      backColor: C(0.56, 0.70, 0.82), bellyColor: C(0.92, 0.96, 1.0), finColor: C(0.46, 0.60, 0.74),
      eyeColor: C(0.10, 0.20, 0.30), glow: 0.25,
      maxHealth: 3600, cruiseSpeed: 1.6, sprintSpeed: 5.6, turnRate: 2.2,
      senseRadius: 70, biteDamage: 45, biteInterval: 3.6,
      schoolSize: 1, groups: 0, altitude: 18, wagRate: 0.7,
      drops: { titanium: [10, 14], gold: [5, 8], tooth: [6, 10] },
      shape: { length: 18, height: 0.19, width: 0.17, bellyPosition: 0.30, noseSharpness: 0.12,
               crossSection: 2.2, tailHeight: 0.26, tailSweep: 0.24, tailFork: 0.5,
               dorsalFin: 0.06, ventralFin: 0.04, sideFin: 0.15,
               eyeSize: 0.016, eyePosition: 0.19, eyeHeight: 0.05, eyeRing: true,
               mouthLine: 0.012, jawLength: 0.17, jawTeeth: false,
               knobs: 80, knobSize: 2, knobColor: [0.86, 0.96, 1.0],
               spineSegments: 26, radialSegments: 12 }
    }),
    fish('kingstalker', 'Stalker Leviathan', 'kings', 'rustjaw', {
      planets: [1, 2],
      note: "Sits on a hoard its subjects drag out to it. Ignores divers until struck.",
      leviathan: true, markerColor: '#e08a2c',
      // Three times a stalker in every dimension, sitting on a hoard of scrap
      // its subjects drag out to it. It will not start a fight with the diver -
      // but it finishes one.
      diet: 'carnivore',
      backColor: C(0.16, 0.19, 0.15), bellyColor: C(0.52, 0.48, 0.34), finColor: C(0.34, 0.30, 0.14),
      eyeColor: C(1.0, 0.55, 0.05), glow: 0.2,
      maxHealth: 900, cruiseSpeed: 2.4, sprintSpeed: 7.0, turnRate: 1.0,
      senseRadius: 46, biteDamage: 34, biteInterval: 4.2,
      schoolSize: 1, groups: 0, altitude: 8, wagRate: 1.4,
      shape: { length: 8.4, height: 0.125, width: 0.10, bellyPosition: 0.20, noseSharpness: 0.22,
               crossSection: 2.4, tailHeight: 0.26, tailSweep: 0.30, tailFork: 0.3,
               dorsalFin: 0.13, ventralFin: 0.07, sideFin: 0.13,
               eyeSize: 0.020, eyeRing: true, mouthLine: 0.006,
               hiddenTeeth: true,
               toothColors: [[0.56, 0.52, 0.46], [0.48, 0.34, 0.22], [0.66, 0.62, 0.54], [0.40, 0.29, 0.20], [0.58, 0.46, 0.34]],
               jawLength: 0.20, backSpikes: 12, spineSegments: 24, radialSegments: 11 }
    }),

    // ---------------------------------------------------- Kelper's Reach
    fish('frondfish', 'Frondfish', 'farkelp', 'ribbon', {
      note: "Drifts in the far forest with its fins spread like torn leaves.",
      backColor: C(0.22, 0.40, 0.18), bellyColor: C(0.80, 0.86, 0.58), finColor: C(0.34, 0.52, 0.22),
      glow: 0.2, maxHealth: 24, cruiseSpeed: 1.3, sprintSpeed: 3.2,
      schoolSize: 5, groups: 6, altitude: 5, wagRate: 3.4,
      shape: { length: 0.7, height: 0.28, width: 0.05, bellyPosition: 0.30, noseSharpness: 0.55,
               tailHeight: 0.26, tailSweep: 0.32, tailFork: 0.15, dorsalFin: 0.24,
               ventralFin: 0.18, sideFin: 0.08, eyeSize: 0.035, spineSegments: 18 }
    }),

    // The leviathan's servants: small, quick, and after your pockets.
    fish('weaverfish', 'Weaverfish', 'farkelp', 'diamond', {
      nests: true,
      note: 'Hangs between the fronds of the far forest with its fins spread, ' +
            'and is almost impossible to pick out until it moves.',
      backColor: C(0.30, 0.44, 0.20), bellyColor: C(0.86, 0.88, 0.62), finColor: C(0.44, 0.58, 0.24),
      maxHealth: 20, cruiseSpeed: 1.1, sprintSpeed: 3.6, turnRate: 2.6,
      schoolSize: 4, groups: 7, altitude: 4, wagRate: 5,
      shape: { length: 0.34, height: 0.46, width: 0.08, bellyPosition: 0.48,
               noseSharpness: 0.40, crossSection: 1.8, tailHeight: 0.30,
               tailSweep: 0.26, tailFork: 0.2, dorsalFin: 0.30, ventralFin: 0.26,
               sideFin: 0.12, eyeSize: 0.055, spineSegments: 14 }
    }),
    fish('glowlev', 'Glow Leviathan', 'abyss', 'torpedo', {
      leviathan: true, markerColor: '#5ce7ff',
      diet: 'carnivore', groups: 0,
      note: 'A very large fish that is lit from the inside, throwing enough ' +
            'light to read the sea floor by, and the only thing you will ever ' +
            'see out there. The light is bait. Come close enough and it puts ' +
            'itself out, and the plain is very dark without it.',
      // Everything about it is the glow, so the colours are the light.
      backColor: C(0.20, 0.86, 1.0), bellyColor: C(0.86, 1.0, 1.0), finColor: C(0.36, 0.72, 1.0),
      eyeColor: C(1.0, 0.98, 0.72), glow: 1,
      maxHealth: 1400, cruiseSpeed: 1.7, sprintSpeed: 5.0, turnRate: 0.7,
      senseRadius: 70, biteDamage: 30, biteInterval: 3.4,
      schoolSize: 1, altitude: 20, wagRate: 0.9,
      shape: { length: 13, height: 0.30, width: 0.22, bellyPosition: 0.38,
               noseSharpness: 0.42, crossSection: 2.4, tailHeight: 0.34,
               tailSweep: 0.26, tailFork: 0.45, dorsalFin: 0.20,
               ventralFin: 0.12, sideFin: 0.16,
               eyeSize: 0.022, eyeRing: true, eyePosition: 0.16,
               mouthLine: 0.010, jawLength: 0.14, stripes: 7,
               spineSegments: 26, radialSegments: 12 }
    }),
    fish('carnilev', 'Walkingcarni Leviathan', 'islet', 'lizard', {
      leviathan: true, markerColor: '#e2a33c',
      diet: 'carnivore', groups: 0,
      note: 'What the Walkingcarni grows into if nothing on the island eats ' +
            'it. Six and a half metres of lizard, and none of its smaller ' +
            "relative's indifference: the island is its island, and it comes " +
            'down the slope at anything that walks up it. It cannot follow ' +
            'you into deep water. That is the whole of your defence.',
      backColor: C(0.28, 0.32, 0.15), bellyColor: C(0.88, 0.82, 0.56), finColor: C(0.18, 0.22, 0.10),
      eyeColor: C(1.0, 0.66, 0.10), glow: 0.25,
      maxHealth: 900, cruiseSpeed: 2.0, sprintSpeed: 7.4, turnRate: 1.8,
      senseRadius: 95, biteDamage: 34, biteInterval: 3.0,
      schoolSize: 1, altitude: 1.4, wagRate: 1.6,
      drops: { tooth: [8, 12], titanium: [5, 8], gold: [2, 4] },

      // The same animal as the Walkingcarni, three and a half times the length,
      // and a third pair of legs under the middle to carry it.
      shape: { croc: true, length: 6.5, height: 0.22, width: 0.28, bellyPosition: 0.46,
               noseSharpness: 0.32, crossSection: 4.8, tailHeight: 0.07,
               tailSweep: 0.60, tailFork: 0, dorsalFin: 0, ventralFin: 0,
               sideFin: 0, eyeSize: 0.030, eyeRing: true, eyePosition: 0.10,
               mouthLine: 0.012, jawLength: 0.22, backSpikes: 11,
               legPairs: 3, legScale: 0.26,
               spineSegments: 20, radialSegments: 12 }
    }),
    fish('craber', 'Craber', 'shallows', 'boxy', {
      // Walks the floor rather than swimming it, so the school spawner leaves
      // it alone and the world builder places it by hand.
      grounded: true, groups: 0,
      diet: 'scavenger',
      note: 'Eight legs, two eyes on stalks and no interest in open water. It ' +
            'potters about the sand of the Safe Shallows and bolts sideways ' +
            'the moment anything comes near, which is most of what it does.',
      backColor: C(0.78, 0.34, 0.20), bellyColor: C(0.94, 0.80, 0.62), finColor: C(0.60, 0.22, 0.12),
      eyeColor: C(0.06, 0.05, 0.05),
      maxHealth: 18, cruiseSpeed: 1.1, sprintSpeed: 5.6, turnRate: 3.6,
      senseRadius: 12, schoolSize: 1, altitude: 0.3, wagRate: 2,
      drops: { titanium: [1, 1] },
      shape: { length: 0.34, height: 0.17, width: 0.52, bellyPosition: 0.50,
               noseSharpness: 0.3, crossSection: 4.2, tailHeight: 0.03,
               tailSweep: 0.10, tailFork: 0, dorsalFin: 0, ventralFin: 0,
               sideFin: 0, eyeSize: 0.075, eyeRing: true, eyePosition: 0.16,
               backSpikes: 0, shellSpikes: 6, antennae: 0.3, claws: 0.55, legPairs: 4, legScale: 0.72,
               legStyle: 'jointed', legStance: 0.22,
               spineSegments: 12, radialSegments: 10 }
    }),
    fish('crober', 'Crober', 'shallows', 'boxy', {
      // The same crab in a different coat: everything below the colours is the
      // Craber's own numbers, because that is what it is.
      grounded: true, groups: 0,
      diet: 'scavenger',
      note: 'The Craber, in blue. Same eight legs, same eyes on stalks, same ' +
            'sideways bolt for cover - it is simply the blue one, and there ' +
            'are fewer of them, so finding one on the sand is a small event.',
      backColor: C(0.18, 0.42, 0.82), bellyColor: C(0.72, 0.86, 0.96), finColor: C(0.12, 0.28, 0.62),
      eyeColor: C(0.04, 0.05, 0.08),
      maxHealth: 18, cruiseSpeed: 1.1, sprintSpeed: 5.6, turnRate: 3.6,
      senseRadius: 12, schoolSize: 1, altitude: 0.3, wagRate: 2,
      drops: { titanium: [1, 1] },
      shape: { length: 0.34, height: 0.17, width: 0.52, bellyPosition: 0.50,
               noseSharpness: 0.3, crossSection: 4.2, tailHeight: 0.03,
               tailSweep: 0.10, tailFork: 0, dorsalFin: 0, ventralFin: 0,
               sideFin: 0, eyeSize: 0.075, eyeRing: true, eyePosition: 0.16,
               backSpikes: 0, shellSpikes: 6, antennae: 0.3, claws: 0.55, legPairs: 4, legScale: 0.72,
               legStyle: 'jointed', legStance: 0.22,
               spineSegments: 12, radialSegments: 10 }
    }),
    fish('starfish', 'Starfishten', 'shallows', 'star', {
      // A plain five-armed starfish. It lies on the sand and creeps, so like
      // the crabs it is placed by hand rather than schooled.
      grounded: true, groups: 0,
      diet: 'scavenger',
      note: 'A starfish. Five arms, no face, and no hurry: it creeps across ' +
            'the sand of the Safe Shallows a few metres a minute and spends ' +
            'most of its life lying still. Touch it and it draws its arms in.',
      backColor: C(0.92, 0.42, 0.16), bellyColor: C(0.98, 0.76, 0.50), finColor: C(1.0, 0.88, 0.66),
      maxHealth: 12, cruiseSpeed: 0.06, sprintSpeed: 0.1, turnRate: 0.3,
      senseRadius: 4, schoolSize: 1, altitude: 0, wagRate: 0,
      // Tip to tip, then how thick and how broad an arm is, in fractions of
      // that - the body builder and the databank card both draw from these.
      shape: { length: 0.5, height: 0.06, arms: 5, armWidth: 0.24, discRadius: 0.3,
               spineSegments: 7, radialSegments: 8 }
    }),
    fish('stiltcrab', 'Stilt Crab', 'abyss', 'boxy', {
      // Like the crabs of the shallows it walks rather than swims, so it is
      // placed by hand. The same animal code; its own legs and its own ground.
      alsoIn: ['vents'],
      grounded: true, groups: 0,
      diet: 'scavenger',
      note: 'A small shell carried a metre off the sea floor on eight very ' +
            'long legs, and covered in thorns it never uses - it has nothing ' +
            'to bite with. It picks its way across the abyssal plain and around ' +
            'the vent chimneys, and backs off from anything that comes close.',
      backColor: C(0.80, 0.46, 0.34), bellyColor: C(0.96, 0.86, 0.76), finColor: C(0.86, 0.60, 0.46),
      eyeColor: C(0.05, 0.04, 0.04),
      maxHealth: 30, cruiseSpeed: 0.75, sprintSpeed: 3.4, turnRate: 2.2,
      senseRadius: 12, schoolSize: 1, altitude: 0.6, wagRate: 1.4,
      biteDamage: 0,
      drops: { titanium: [1, 2] },
      shape: { length: 0.55, height: 0.24, width: 0.42, bellyPosition: 0.50,
               noseSharpness: 0.3, crossSection: 3.2, tailHeight: 0.04,
               tailSweep: 0.06, tailFork: 0, dorsalFin: 0, ventralFin: 0,
               sideFin: 0, eyeSize: 0.06, eyeRing: true, eyePosition: 0.14,
               backSpikes: 7, shellSpikes: 14, antennae: 0.7,
               legPairs: 4, legScale: 1.7, legStyle: 'jointed', legStance: 0.85,
               spineSegments: 12, radialSegments: 10 }
    }),
    // ----------------------------------------------------------- Jellyfish
    //
    // Drifters, so the school spawner leaves them alone and the world builder
    // places them in blooms. All of them sting for 5 if touched.
    fish('sunjelly', 'Sun Jelly Leviathan', 'boulders', 'jelly', {
      leviathan: true, markerColor: '#ff9a2e',
      drifter: true, upright: true, translucent: true, stings: true, diet: 'stinger',
      groups: 0,
      note: 'A jellyfish five metres across, glowing orange, drifting with its ' +
            'bell just under the sunlit surface and twenty metres of tentacles ' +
            'trailing beneath it. Its bell is safe to touch. Its tentacles are ' +
            'not, and even a Sting Guard only takes the edge off them.',
      backColor: C(1.0, 0.52, 0.10), bellyColor: C(1.0, 0.82, 0.42), finColor: C(1.0, 0.62, 0.22),
      glow: 0.6,
      maxHealth: 900, cruiseSpeed: 0.6, sprintSpeed: 1.0, turnRate: 0.6,
      senseRadius: 2, biteDamage: 14, schoolSize: 1, altitude: 20, wagRate: 0.9,
      shape: { bell: 2.6, bellHeight: 0.7, tentacleLength: 20, tentacles: 36, oralArms: 6 }
    }),
    fish('moonjelly', 'Moon Jelly', 'shallows', 'jelly', {
      alsoIn: ['kelp'], drifter: true, upright: true, translucent: true, stings: true, diet: 'stinger',
      note: 'The plain one: a clear, pale bell with four rings showing through ' +
            'it and a fringe of short tentacles. It drifts in loose blooms over ' +
            'the shallows. Harmless-looking, and it stings all the same.',
      backColor: C(0.80, 0.90, 0.98), bellyColor: C(0.96, 0.98, 1.0), finColor: C(0.98, 0.78, 0.90),
      maxHealth: 6, cruiseSpeed: 0.22, sprintSpeed: 0.6, turnRate: 3,
      senseRadius: 2, biteDamage: 5, schoolSize: 5, groups: 0.7, altitude: 3, wagRate: 2.2,
      shape: { bell: 0.24, bellHeight: 0.7, tentacleLength: 0.38, tentacles: 16 }
    }),
    fish('rosejelly', 'Rose Jelly', 'plateau', 'jelly', {
      alsoIn: ['coral'], drifter: true, upright: true, translucent: true, stings: true, diet: 'stinger',
      note: 'Pink right through, with long pink tentacles and frilled arms ' +
            'trailing under it. Pretty, and it stings.',
      backColor: C(0.98, 0.50, 0.70), bellyColor: C(1.0, 0.80, 0.88), finColor: C(1.0, 0.62, 0.80),
      maxHealth: 7, cruiseSpeed: 0.2, sprintSpeed: 0.6, turnRate: 3,
      senseRadius: 2, biteDamage: 5, schoolSize: 4, groups: 0.8, altitude: 4, wagRate: 2.0,
      shape: { bell: 0.26, bellHeight: 0.85, tentacleLength: 0.85, tentacles: 12 }
    }),
    fish('amberjelly', 'Amber Jelly', 'boulders', 'jelly', {
      alsoIn: ['farkelp'], drifter: true, upright: true, translucent: true, stings: true, diet: 'stinger',
      note: 'An orange sea nettle: a deep amber bell and very long tentacles, ' +
            'so it reaches a good deal further below itself than it looks.',
      backColor: C(0.98, 0.56, 0.16), bellyColor: C(1.0, 0.82, 0.50), finColor: C(0.96, 0.66, 0.30),
      maxHealth: 9, cruiseSpeed: 0.2, sprintSpeed: 0.6, turnRate: 3,
      senseRadius: 2, biteDamage: 5, schoolSize: 3, groups: 0.6, altitude: 5, wagRate: 1.7,
      shape: { bell: 0.3, bellHeight: 0.8, tentacleLength: 1.7, tentacles: 10 }
    }),
    fish('violetjelly', 'Violet Jelly', 'trench', 'jelly', {
      alsoIn: ['abyss', 'coldreef'], drifter: true, upright: true, translucent: true, stings: true, diet: 'stinger',
      note: 'Purple, and it glows: the deep is dark and this is one of the few ' +
            'lights in it. Easy to see coming, which helps, because it stings.',
      backColor: C(0.62, 0.30, 0.96), bellyColor: C(0.86, 0.70, 1.0), finColor: C(0.76, 0.52, 1.0),
      glow: 0.6,
      maxHealth: 8, cruiseSpeed: 0.18, sprintSpeed: 0.5, turnRate: 3,
      senseRadius: 2, biteDamage: 5, schoolSize: 4, groups: 0.35, altitude: 8, wagRate: 1.6,
      shape: { bell: 0.28, bellHeight: 0.9, tentacleLength: 1.0, tentacles: 12 }
    }),
    fish('rainbowjelly', 'Rainbow Jelly', 'meadow', 'jelly', {
      alsoIn: ['islet'], drifter: true, upright: true, translucent: true, stings: true, diet: 'stinger',
      rainbow: true,
      note: 'Every colour at once: the bell runs through the rainbow all the way ' +
            'round, and every tentacle is a different shade. The prettiest thing ' +
            'in the sunlit water, and it stings exactly as hard as the plain one.',
      backColor: C(0.90, 0.40, 0.80), bellyColor: C(0.98, 0.90, 0.60), finColor: C(0.50, 0.85, 0.95),
      maxHealth: 7, cruiseSpeed: 0.22, sprintSpeed: 0.6, turnRate: 3,
      senseRadius: 2, biteDamage: 5, schoolSize: 4, groups: 1.0, altitude: 4, wagRate: 2.1,
      shape: { bell: 0.26, bellHeight: 0.8, tentacleLength: 0.9, tentacles: 14 }
    }),
    // ------------------------------------------------- The Seahorse Meadows
    //
    // Three seahorses and the thing they are named for. All four are built by
    // the seahorse builder rather than lofted like fish, and all four swim
    // upright: they turn to face where they are going and never tip over to
    // get there.
    fish('goldenseahorse', 'Golden Seahorse', 'meadow', 'seahorse', {
      upright: true,
      note: 'Bright gold, and nearly always in pairs - seahorses keep one ' +
            'partner and swim with it, tails sometimes linked. It drifts more ' +
            'than it swims, the little fin on its back a blur.',
      backColor: C(0.96, 0.70, 0.14), bellyColor: C(1.0, 0.90, 0.56), finColor: C(1.0, 0.84, 0.44),
      eyeColor: C(0.05, 0.04, 0.02),
      maxHealth: 10, cruiseSpeed: 0.3, sprintSpeed: 1.1, turnRate: 1.6,
      senseRadius: 6, schoolSize: 2, groups: 3.0, altitude: 1.2, wagRate: 9,
      shape: { length: 0.3, belly: 1, snout: 0.12, eyeSize: 0.026, radialSegments: 10 }
    }),
    fish('pygmyseahorse', 'Pygmy Seahorse', 'meadow', 'seahorse', {
      upright: true,
      note: 'The smallest seahorse in the meadow - about the length of a ' +
            'finger - pink, and covered in knobs that match the sea fans it ' +
            'lives on. Easy to swim past; there are usually three in one place.',
      backColor: C(0.92, 0.46, 0.58), bellyColor: C(0.98, 0.74, 0.80), finColor: C(0.98, 0.62, 0.72),
      eyeColor: C(0.06, 0.03, 0.04),
      maxHealth: 4, cruiseSpeed: 0.18, sprintSpeed: 0.6, turnRate: 1.8,
      senseRadius: 4, schoolSize: 3, groups: 2.4, altitude: 0.7, wagRate: 12,
      shape: { length: 0.18, belly: 1.15, snout: 0.08, knobs: 14, eyeSize: 0.03, radialSegments: 8 }
    }),
    fish('bigbellyseahorse', 'Big-belly Seahorse', 'meadow', 'seahorse', {
      upright: true,
      note: 'The largest of the small ones: half a metre of brown seahorse ' +
            'with a round, pale-spotted belly that is the brood pouch. It is ' +
            'the father who carries the eggs.',
      backColor: C(0.46, 0.35, 0.24), bellyColor: C(0.88, 0.80, 0.62), finColor: C(0.68, 0.56, 0.40),
      eyeColor: C(0.04, 0.03, 0.02),
      maxHealth: 16, cruiseSpeed: 0.32, sprintSpeed: 1.0, turnRate: 1.4,
      senseRadius: 7, schoolSize: 1, groups: 2.6, altitude: 1.6, wagRate: 7,
      shape: { length: 0.5, belly: 1.55, snout: 0.11, spots: 22, eyeSize: 0.024, radialSegments: 10 }
    }),
    fish('seahorselev', 'Seahorse Leviathan', 'meadow', 'seahorse', {
      leviathan: true, markerColor: '#f0b43c',
      upright: true, diet: 'carnivore', groups: 0,
      note: 'Thirteen metres of seahorse, upright over the meadow. It is slow ' +
            'and it is calm, and it is not to be stood in front of: a ' +
            'seahorse feeds with a flick of the head faster than anything else ' +
            'in the sea, and this one does it at your size.',
      backColor: C(0.86, 0.50, 0.14), bellyColor: C(1.0, 0.86, 0.52), finColor: C(0.98, 0.70, 0.30),
      eyeColor: C(0.05, 0.03, 0.02), glow: 0.1,
      maxHealth: 1100, cruiseSpeed: 1.4, sprintSpeed: 3.2, turnRate: 0.9,
      senseRadius: 22, biteDamage: 38, biteInterval: 4,
      schoolSize: 1, altitude: 8, wagRate: 4,
      drops: {},
      shape: { length: 13, belly: 1.2, snout: 0.13, spots: 30, eyeSize: 0.026, radialSegments: 12 }
    }),
    fish('scrapcrab', 'Scrap Crab', 'shallows', 'boxy', {
      // Lives on the wreck's hull and is placed there by hand.
      grounded: true, groups: 0,
      diet: 'scavenger',
      note: 'A crab that has made itself out of the wreck: a shell grown over ' +
            'with flakes of plate and rust. It lives on the outside of the ' +
            'submarine and nowhere else, creeping over the hull, and goes very ' +
            'still when anything comes near. It will not let go of it.',
      // Rust over a grey hull, so it shows against the plates it walks on,
      // with legs and spikes of bright bare metal.
      backColor: C(0.62, 0.36, 0.17), bellyColor: C(0.80, 0.70, 0.56), finColor: C(0.78, 0.78, 0.74),
      eyeColor: C(0.95, 0.70, 0.20),
      maxHealth: 22, cruiseSpeed: 0.35, sprintSpeed: 1.6, turnRate: 3,
      senseRadius: 4, schoolSize: 1, altitude: 0.2, wagRate: 2,
      shape: { length: 0.42, height: 0.24, width: 0.52, bellyPosition: 0.50,
               noseSharpness: 0.2, crossSection: 4.4, tailHeight: 0.05,
               tailSweep: 0.08, tailFork: 0, dorsalFin: 0, ventralFin: 0,
               sideFin: 0, eyeSize: 0.07, eyeRing: true, eyePosition: 0.16,
               backSpikes: 6, shellSpikes: 10, antennae: 0.3, legPairs: 4, legScale: 0.42,
               legStance: 0.2, spineSegments: 12, radialSegments: 10 }
    }),
    fish('walkingcarni', 'Walkingcarni', 'islet', 'lizard', {
      diet: 'carnivore', groups: 0,
      note: 'Lives on the islet and walks it. Four legs, a long jaw and very ' +
            'little appetite - it takes a fish or two a day out of the reef ' +
            'flat and spends the rest of its time doing nothing in particular. ' +
            'It has no interest in divers whatsoever, until one cuts it.',
      backColor: C(0.30, 0.36, 0.17), bellyColor: C(0.86, 0.82, 0.58), finColor: C(0.20, 0.24, 0.12),
      eyeColor: C(0.95, 0.72, 0.12), glow: 0.2,
      maxHealth: 120, cruiseSpeed: 1.6, sprintSpeed: 5.2, turnRate: 2.0,
      senseRadius: 26, biteDamage: 18, biteInterval: 2.6,
      schoolSize: 1, altitude: 0.6, wagRate: 2.2,
      drops: { tooth: [2, 4], titanium: [1, 2] },
      shape: { length: 1.8, height: 0.24, width: 0.30, bellyPosition: 0.46,
               noseSharpness: 0.34, crossSection: 4.6, tailHeight: 0.07,
               tailSweep: 0.62, tailFork: 0, dorsalFin: 0, ventralFin: 0,
               sideFin: 0, eyeSize: 0.040, eyeRing: true, eyePosition: 0.11,
               mouthLine: 0.014, jawLength: 0.22, backSpikes: 8,
               legPairs: 2, legScale: 0.30, croc: true,
               spineSegments: 16, radialSegments: 10 }
    }),
    fish('kelper', 'Kelper', 'farkelp', 'arrow', {
      diet: 'carnivore', groups: 0,
      note: "Called up by the leviathan to rob you. Grabs whatever it can get - a " +
            "medkit, a beacon, or a mouthful of titanium, quartz, gold, teeth or " +
            "diamonds - and runs for the forest with it. You can see what it took in " +
            "its mouth. Kill it and you get the lot back.",
      backColor: C(0.30, 0.46, 0.16), bellyColor: C(0.74, 0.82, 0.44), finColor: C(0.46, 0.62, 0.20),
      eyeColor: C(0.95, 0.80, 0.20), glow: 0.35,
      maxHealth: 26, cruiseSpeed: 3.2, sprintSpeed: 7.2, turnRate: 3.2,
      senseRadius: 34, biteDamage: 0, biteInterval: 1,
      schoolSize: 1, altitude: 4, wagRate: 8,
      shape: { length: 0.9, height: 0.20, width: 0.11, bellyPosition: 0.40, noseSharpness: 0.9,
               tailHeight: 0.30, tailSweep: 0.26, tailFork: 0.7, dorsalFin: 0.20,
               ventralFin: 0.10, sideFin: 0.14, eyeSize: 0.05, eyeRing: true,
               backSpikes: 4, spineSegments: 16 }
    }),

    fish('kelperlev', 'Kelper Leviathan', 'farkelp', 'ribbon', {
      leviathan: true, markerColor: '#7fc23a',
      diet: 'carnivore', groups: 0,
      note: "Holds the far forest and does not leave it. Rather than fight, it " +
            "calls up kelpers to strip anything loose off whoever came.",
      backColor: C(0.16, 0.34, 0.12), bellyColor: C(0.66, 0.78, 0.40), finColor: C(0.30, 0.56, 0.16),
      eyeColor: C(1.0, 0.86, 0.24), glow: 0.35,
      maxHealth: 780, cruiseSpeed: 1.9, sprintSpeed: 5.4, turnRate: 0.8,
      senseRadius: 52, biteDamage: 24, biteInterval: 3.6,
      schoolSize: 1, altitude: 9, wagRate: 1.2,
      shape: { length: 11, height: 0.26, width: 0.06, bellyPosition: 0.26, noseSharpness: 0.5,
               crossSection: 1.9, tailHeight: 0.30, tailSweep: 0.40, tailFork: 0.2,
               dorsalFin: 0.22, ventralFin: 0.14, sideFin: 0.10,
               eyeSize: 0.016, eyeRing: true, mouthLine: 0.008,
               jawLength: 0.13, backSpikes: 10, spineSegments: 26, radialSegments: 10 }
    }),

    // ---------------------------------------------------- The bonded stalker
    fish('petstalker', 'Bonded Stalker', 'kelp', 'eel', {
      planets: [1, 2],
      // Never spawns on its own - awarded for finishing the databank, which
      // is also why it is not in it. A reward that is also a requirement is a
      // circle: the card could only be filled after the thing it gates was
      // already earned, and until then it sat in the grid as a creature no
      // amount of diving would ever turn up.
      uncatalogued: true,
      diet: 'carnivore', groups: 0,
      note: 'Follows at your shoulder and goes after whatever comes for you. ' +
            'Paler than its kin, and it will not bite the hand that catalogued it.',
      backColor: C(0.46, 0.52, 0.40), bellyColor: C(0.88, 0.90, 0.76), finColor: C(0.60, 0.66, 0.44),
      eyeColor: C(0.35, 0.90, 0.95),
      glow: 0.25,
      maxHealth: 160, cruiseSpeed: 3.0, sprintSpeed: 7.4, turnRate: 2.6,
      senseRadius: 20, biteDamage: 26, biteInterval: 1.6,
      schoolSize: 1, altitude: 4, wagRate: 3.4,
      shape: { length: 2.4, height: 0.115, width: 0.085, bellyPosition: 0.18,
               noseSharpness: 0.25, crossSection: 2.3,
               tailHeight: 0.20, tailSweep: 0.22, tailFork: 0.25,
               dorsalFin: 0.09, ventralFin: 0.05, sideFin: 0.10,
               eyeSize: 0.026, eyeRing: true,
               hiddenTeeth: true,
               toothColors: [[0.56, 0.52, 0.46], [0.48, 0.34, 0.22], [0.66, 0.62, 0.54], [0.40, 0.29, 0.20], [0.58, 0.46, 0.34]],
               jawLength: 0.17, backSpikes: 7, spineSegments: 20, radialSegments: 10 }
    }),

    // --------------------------------------------------- The Red Puff Leviathan
    fish('redpuff', 'Red Puff Leviathan', 'coral', 'bulb', {
      leviathan: true, markerColor: '#e0452c',
      diet: 'carnivore',
      note: 'Grazes the reef and wants no trouble. Corner it and it swells, ' +
            'throws up a cage of thorned vines, and comes after you through them.',
      backColor: C(0.72, 0.12, 0.10), bellyColor: C(0.98, 0.86, 0.62), finColor: C(0.92, 0.38, 0.16),
      eyeColor: C(0.10, 0.06, 0.04), glow: 0.3,
      maxHealth: 520, cruiseSpeed: 1.3, sprintSpeed: 4.8, turnRate: 1.3,
      senseRadius: 40, biteDamage: 16, biteInterval: 3.8,
      schoolSize: 1, groups: 0, altitude: 5, wagRate: 1.8,
      shape: { length: 6.0, height: 0.34, width: 0.32, bellyPosition: 0.36,
               noseSharpness: 0.06, crossSection: 2.1,
               tailHeight: 0.16, tailSweep: 0.14, tailFork: 0.1,
               dorsalFin: 0.07, ventralFin: 0.05, sideFin: 0.14,
               eyeSize: 0.038, eyePosition: 0.16, eyeRing: true, mouthLine: 0.008,
               backSpikes: 14, spineSegments: 20, radialSegments: 12 }
    }),

    // ------------------------------------------------------------- The Whale
    fish('whale', 'Glasswhale Leviathan', 'abyss', 'whale', {
      note: "Eats stalkers whole. Has no concept of a diver as prey, never " +
            "harms one, and cannot be harmed by one - the knife will not land " +
            "on it. The only animal down here that is simply left alone.",
      leviathan: true, markerColor: '#5fb8e8',
      // The only thing out here that eats stalkers. It has no interest in
      // anything as small as a diver and will never harm one.
      diet: 'whale',
      backColor: C(0.24, 0.42, 0.60), bellyColor: C(0.80, 0.90, 0.95), finColor: C(0.30, 0.50, 0.66),
      eyeColor: C(0.06, 0.10, 0.14), glow: 0.18,
      maxHealth: 2600, cruiseSpeed: 1.8, sprintSpeed: 4.4, turnRate: 0.5,
      senseRadius: 60, biteDamage: 0, biteInterval: 5,
      schoolSize: 1, groups: 0, altitude: 16, wagRate: 0.8,
      shape: { length: 15, height: 0.19, width: 0.17, bellyPosition: 0.30, noseSharpness: 0.10,
               crossSection: 2.2, tailHeight: 0.26, tailSweep: 0.24, tailFork: 0.55,
               dorsalFin: 0.07, ventralFin: 0.04, sideFin: 0.16,
               // A face: small dark eyes set low and back behind a pale ring,
               // and a broad baleen mouth that opens when it feeds.
               eyeSize: 0.016, eyePosition: 0.19, eyeHeight: 0.05, eyeRing: true,
               mouthLine: 0.012, jawLength: 0.17, jawTeeth: false,
               spineSegments: 26, radialSegments: 12 }
    }),

    fish('rustwhale', 'Rustwhale Leviathan', 'abyss', 'whale', {
      note: "A Glasswhale gone to rust: the same huge, slow whale, but with a rustjaw's mouth - a heavy rusted jaw " +
            "that juts out past its snout, lined with rusty fangs - and a rustjaw's tall, forked, spiny tail. It hates " +
            "stalkers and rustjaws even more than the Glasswhale does, hunts them across the sea and swallows them whole, " +
            "and it picks fights with the Stalker Leviathan. Like the Glasswhale it has no interest in divers.",
      leviathan: true, markerColor: '#c8642a', planets: [1],
      diet: 'whale',
      backColor: C(0.42, 0.26, 0.18), bellyColor: C(0.84, 0.74, 0.62), finColor: C(0.56, 0.30, 0.16),
      eyeColor: C(1.0, 0.62, 0.16), glow: 0.15,
      maxHealth: 2800, cruiseSpeed: 2.0, sprintSpeed: 4.8, turnRate: 0.55,
      senseRadius: 65, biteDamage: 0, biteInterval: 5,
      schoolSize: 1, groups: 0, altitude: 16, wagRate: 0.9,
      shape: { length: 16, height: 0.19, width: 0.17, bellyPosition: 0.30, noseSharpness: 0.10,
               crossSection: 2.2, tailHeight: 0.26, tailSweep: 0.24, tailFork: 0.55,
               dorsalFin: 0.07, ventralFin: 0.04, sideFin: 0.16,
               eyeSize: 0.016, eyePosition: 0.19, eyeHeight: 0.05, eyeRing: true,
               mouthLine: 0.012, jawLength: 0.17, jawTeeth: false, rustJaw: true, rustTail: true,
               spineSegments: 26, radialSegments: 12 }
    }),

    // ============================================================ Frostmere
    //
    // The cold planet. Pale icy water, snow on the islands, and fish built for
    // the cold - silver and white and pale blue.
    fish('bluefinorca', 'Blue Fin Orca', 'islet', 'orca', {
      planets: [4], leviathan: true, markerColor: '#3aa0ff', diet: 'carnivore', grounded: true,
      note: 'A black and white orca with bright blue fins, patrolling round Frost Isle. It hunts the white ' +
            'sea lions and otters when they swim out, and it does not like divers coming near its island.',
      backColor: C(0.04, 0.05, 0.07), bellyColor: C(0.94, 0.96, 0.98), finColor: C(0.10, 0.46, 0.92),
      eyeColor: C(0.02, 0.02, 0.03),
      maxHealth: 2400, cruiseSpeed: 3.2, sprintSpeed: 9, turnRate: 1.1,
      senseRadius: 45, biteDamage: 22, biteInterval: 2.5,
      schoolSize: 1, groups: 0, altitude: 6, wagRate: 1.4,
      shape: { length: 8 }
    }),
    fish('whitesealion', 'White Sea Lion', 'islet', 'seal', {
      planets: [4], diet: 'carnivore', grounded: true,
      note: 'A sea lion as white as the snow it lies on - it adapted to the cold. It basks on the ' +
            'beach of Frost Isle in a noisy crowd, and slides into the water to catch fish.',
      backColor: C(0.90, 0.92, 0.94), bellyColor: C(0.98, 0.98, 0.99), finColor: C(0.62, 0.66, 0.70),
      eyeColor: C(0.03, 0.03, 0.04),
      maxHealth: 60, cruiseSpeed: 1.2, sprintSpeed: 5, turnRate: 2.4,
      schoolSize: 1, groups: 0, altitude: 2, wagRate: 2,
      shape: { length: 2.2 }
    }),
    fish('whiteotter', 'White Otter', 'islet', 'otter', {
      planets: [4], diet: 'carnivore', grounded: true,
      note: 'A small white otter, adapted to the cold like the sea lions. It floats on its back in the ' +
            'shallows round Frost Isle, and scampers up onto the snow when the orca comes by.',
      backColor: C(0.94, 0.94, 0.92), bellyColor: C(0.99, 0.99, 0.98), finColor: C(0.40, 0.36, 0.34),
      eyeColor: C(0.03, 0.03, 0.04),
      maxHealth: 30, cruiseSpeed: 1.0, sprintSpeed: 4, turnRate: 3,
      schoolSize: 1, groups: 0, altitude: 0.5, wagRate: 3,
      shape: { length: 1.1 }
    }),
    // Three of them, and all three have to die - but each is weaker than the
    // other planets' leviathans. One databank card covers all three.
    ...['blueeye', 'blueeye2', 'blueeye3'].map((id, i) => fish(id, 'Blue Eye Leviathan', ['abyss', 'trench', 'kings'][i], 'whale', {
      leviathan: true, markerColor: '#58c8ff', planets: [4], diet: 'carnivore', groups: 0,
      scanAs: i ? 'blueeye' : undefined, uncatalogued: i > 0,
      blueEyes: true,
      note: 'A huge white whale covered in thick shaggy fur against the cold, with two big glowing blue ' +
            'eyes you can see coming through the dark long before the rest of it. There are three of them on ' +
            'Frostmere, each in its own deep place. They circle, then charge - but they are weaker than most leviathans.',
      backColor: C(0.97, 0.98, 0.99), bellyColor: C(1.0, 1.0, 1.0), finColor: C(0.92, 0.94, 0.96),
      eyeColor: C(0.30, 0.80, 1.0),
      maxHealth: 1100, cruiseSpeed: 2.6, sprintSpeed: 8.5, turnRate: 1.0,
      senseRadius: 50, biteDamage: 26, biteInterval: 4, schoolSize: 1, altitude: 16, wagRate: 1.0,
      shape: { length: 16, fur: 3200, whaleEye: 0.018 }
    })),
    fish('glimmerfur', 'Glimmer Fur', 'shallows', 'torpedo', {
      alsoIn: ['islet', 'kelp', 'coral'], planets: [4],
      note: 'A Glimmerfin that adapted to the cold: the same quick, mirror-bright little fish, but wrapped in a ' +
            'coat of soft white fur that keeps it warm in the freezing water. The first fish you see on Frostmere.',
      backColor: C(0.84, 0.92, 0.97), bellyColor: C(1.0, 1.0, 0.98), finColor: C(0.95, 0.80, 0.36),
      schoolSize: 10, groups: 4,
      shape: { length: 0.26, height: 0.28, width: 0.13, noseSharpness: 0.55, tailFork: 0.55, stripes: 4, sideFin: 0.11,
               fur: 280, furLength: 0.05, furThick: 0.02 }
    }),
    fish('snowpuff', 'Snow Puff', 'plateau', 'bulb', {
      alsoIn: ['shallows', 'coldreef', 'islet'], planets: [4], puffs: true,
      note: 'A grey puffer fish of Frostmere, speckled with white like a snowy rock. Slow and round already - ' +
            'startle it or hit it and it gulps icy water and blows up into a big grey prickly ball.',
      backColor: C(0.64, 0.67, 0.70), bellyColor: C(0.90, 0.92, 0.94), finColor: C(0.70, 0.74, 0.78),
      eyeColor: C(0.08, 0.14, 0.20), spotColor: C(0.94, 0.96, 0.98),
      maxHealth: 28, cruiseSpeed: 0.8, sprintSpeed: 2.0, turnRate: 1.3,
      schoolSize: 2, groups: 3, wagRate: 3.5,
      shape: { length: 0.42, height: 0.38, width: 0.36, bellyPosition: 0.44, noseSharpness: 0.06,
               crossSection: 2.1, tailHeight: 0.18, tailSweep: 0.14, tailFork: 0,
               dorsalFin: 0.06, sideFin: 0.13, eyeSize: 0.08, backSpikes: 7, spots: 22, spotSize: 0.028 }
    }),
    fish('icecod', 'Ice Cod', 'shallows', 'torpedo', {
      alsoIn: ['kelp', 'plateau', 'islet'], planets: [4],
      note: 'A pale silver cod with a faint blue shine. Its blood has its own antifreeze, so the freezing water does not bother it.',
      backColor: C(0.62, 0.72, 0.80), bellyColor: C(0.94, 0.96, 0.98), finColor: C(0.50, 0.64, 0.78),
      schoolSize: 6, groups: 2.5, altitude: 3,
      shape: { length: 0.5, height: 0.22, width: 0.12, tailFork: 0.2, eyeSize: 0.05, dorsalFin: 0.12 }
    }),
    fish('snowherring', 'Snow Herring', 'shallows', 'torpedo', {
      alsoIn: ['coral', 'coldreef', 'islet', 'farkelp'], planets: [4],
      note: 'Small white herring that swim in big, glittering schools - the main food of everything bigger on Frostmere.',
      backColor: C(0.80, 0.86, 0.92), bellyColor: C(1.0, 1.0, 1.0), finColor: C(0.70, 0.80, 0.90),
      schoolSize: 12, groups: 2, altitude: 4,
      shape: { length: 0.22, height: 0.22, width: 0.08, tailFork: 0.6, eyeSize: 0.06 }
    }),
    fish('frostminnow', 'Frost Minnow', 'shallows', 'torpedo', {
      alsoIn: ['kelp', 'meadow', 'islet'], planets: [4], glow: 0.2,
      note: 'A tiny see-through minnow with a pale blue glow, like a chip of ice that learned to swim.',
      translucent: true,
      backColor: C(0.60, 0.86, 1.0), bellyColor: C(0.86, 0.96, 1.0), finColor: C(0.70, 0.90, 1.0),
      schoolSize: 9, groups: 2, altitude: 2,
      shape: { length: 0.12, height: 0.2, width: 0.08, tailFork: 0.4, eyeSize: 0.08 }
    }),
    fish('iceflounder', 'Ice Flounder', 'plateau', 'disc', {
      alsoIn: ['shallows', 'abyss'], planets: [4],
      note: 'A flat white flounder that lies on the snowy sea floor and is almost impossible to see until it moves.',
      backColor: C(0.84, 0.88, 0.90), bellyColor: C(0.96, 0.96, 0.96), finColor: C(0.76, 0.80, 0.84),
      maxHealth: 30, cruiseSpeed: 0.9, schoolSize: 1, groups: 2, altitude: 0.6, wagRate: 2,
      shape: { length: 0.6, height: 0.05, width: 0.42, crossSection: 1.6, tailHeight: 0.08, tailSweep: 0.3,
               tailFork: 0, dorsalFin: 0, sideFin: 0, eyeSize: 0.03 }
    }),
    fish('bluechar', 'Blue Char', 'kelp', 'torpedo', {
      alsoIn: ['farkelp', 'boulders'], planets: [4],
      note: 'A fat char with a deep blue back and pale spots, cruising the icekelp forests in pairs.',
      backColor: C(0.16, 0.30, 0.56), bellyColor: C(0.86, 0.90, 0.94), finColor: C(0.24, 0.40, 0.70),
      spotColor: C(0.80, 0.88, 0.96),
      maxHealth: 36, schoolSize: 2, groups: 2, altitude: 4,
      shape: { length: 0.7, height: 0.24, width: 0.13, tailFork: 0.25, eyeSize: 0.04, spots: 10, spotSize: 0.02 }
    }),
    fish('polarkrill', 'Polar Krill', 'coldreef', 'shrimp', {
      alsoIn: ['crystal', 'shallows', 'trench'], planets: [4], glow: 0.3,
      note: 'Little pink-and-white krill that drift about in clouds. Everything on Frostmere eats them.',
      backColor: C(0.96, 0.74, 0.76), bellyColor: C(1.0, 0.92, 0.92), finColor: C(0.96, 0.66, 0.70),
      cruiseSpeed: 0.7, sprintSpeed: 2, schoolSize: 12, groups: 1.5, altitude: 3,
      shape: { length: 0.08, height: 0.12, width: 0.1, antennae: 0.5, legPairs: 4, tailFork: 0, dorsalFin: 0, eyeSize: 0.07 }
    }),
    fish('glacierfish', 'Glacierfish', 'trench', 'bulb', {
      alsoIn: ['abyss', 'kings'], planets: [4], glow: 0.4,
      note: 'A round, slow fish of the Frozen Trench with a body clear as ice and a soft blue light inside it.',
      translucent: true,
      backColor: C(0.56, 0.78, 0.96), bellyColor: C(0.80, 0.92, 1.0), finColor: C(0.60, 0.84, 1.0),
      eyeColor: C(0.40, 0.80, 1.0),
      maxHealth: 30, cruiseSpeed: 0.7, schoolSize: 2, groups: 1.5, altitude: 6, wagRate: 3,
      shape: { length: 0.45, height: 0.4, width: 0.34, bellyPosition: 0.45, noseSharpness: 0.05, tailFork: 0.1, eyeSize: 0.08 }
    }),
    // --- More of Frostmere ---------------------------------------------------------
    fish('aurorajelly', 'Aurora Jelly', 'meadow', 'jelly', {
      alsoIn: ['shallows', 'coldreef'], planets: [4], drifter: true, upright: true, translucent: true,
      stings: true, diet: 'stinger', glow: 0.6,
      note: 'A clear bell that glows green and violet in slow waves, like the northern lights. Blooms of them ' +
            'light up the Snow Meadow at the surface. Pretty - and it stings.',
      backColor: C(0.40, 1.0, 0.70), bellyColor: C(0.70, 0.50, 1.0), finColor: C(0.80, 0.50, 1.0),
      maxHealth: 8, cruiseSpeed: 0.25, sprintSpeed: 0.7, turnRate: 3,
      senseRadius: 2, biteDamage: 6, schoolSize: 4, groups: 0.45, altitude: 4, wagRate: 1.8,
      shape: { bell: 0.32, bellHeight: 0.8, tentacleLength: 0.9, tentacles: 20 }
    }),
    fish('iciclesquid', 'Icicle Squid', 'tentacles', 'squid', {
      alsoIn: ['crystal', 'trench'], planets: [4], translucent: true, glow: 0.45,
      note: 'A long, pointed squid as clear as an icicle, with a cold blue light running down its middle. ' +
            'Schools of them hang still in the Icicle Grounds and dart off all at once.',
      backColor: C(0.70, 0.90, 1.0), bellyColor: C(0.90, 0.98, 1.0), finColor: C(0.50, 0.80, 1.0),
      schoolSize: 6, groups: 3, altitude: 5, cruiseSpeed: 2.0, sprintSpeed: 6.8,
      shape: { length: 0.7, width: 0.06, mantle: 0.55, fins: 0.16, eyeSize: 0.3, spots: 4 }
    }),
    fish('frosthorse', 'Frost Seahorse', 'meadow', 'seahorse', {
      alsoIn: ['kelp', 'coldreef'], planets: [4], upright: true,
      note: 'A little white seahorse with pale blue rings, holding on to the icekelp with its tail so the cold ' +
            'currents do not carry it away.',
      backColor: C(0.94, 0.96, 0.98), bellyColor: C(1.0, 1.0, 1.0), finColor: C(0.50, 0.76, 0.96),
      spotColor: C(0.46, 0.72, 0.96),
      schoolSize: 3, groups: 1.6, cruiseSpeed: 0.4, altitude: 1.5,
      shape: { length: 0.24, belly: 1.1, snout: 0.17, spots: 8, eyeSize: 0.04 }
    }),
    fish('penguinfish', 'Penguin Fish', 'islet', 'torpedo', {
      alsoIn: ['shallows', 'plateau'], planets: [4],
      note: 'Black on top, white underneath, with a bright orange beak of a nose - it looks like a penguin and ' +
            'swims like one, in fast, zig-zagging little gangs round Frost Isle.',
      backColor: C(0.08, 0.09, 0.11), bellyColor: C(0.98, 0.98, 0.98), finColor: C(0.10, 0.10, 0.12),
      eyeColor: C(1.0, 0.56, 0.10),
      cruiseSpeed: 2.6, sprintSpeed: 7.5, turnRate: 4, schoolSize: 7, groups: 3, altitude: 3, wagRate: 7,
      shape: { length: 0.45, height: 0.3, width: 0.2, noseSharpness: 0.75, tailFork: 0.3, sideFin: 0.16, eyeSize: 0.05 }
    }),
    fish('frostangler', 'Frost Angler', 'trench', 'bulb', {
      alsoIn: ['abyss', 'kings'], planets: [4], glow: 0.15,
      note: 'A dark blue anglerfish with a glowing ice-blue lure. In the black of the Frozen Trench the lure is ' +
            'the only light for a long way - so everything swims towards it.',
      backColor: C(0.06, 0.10, 0.20), bellyColor: C(0.14, 0.22, 0.36), finColor: C(0.08, 0.14, 0.26),
      diet: 'ambusher', schoolSize: 1, groups: 3, cruiseSpeed: 0.6, lureColor: C(0.40, 0.90, 1.0),
      shape: { length: 0.55, height: 0.5, width: 0.42, lure: true, jawLength: 0.32, eyeSize: 0.03, noseSharpness: 0.04 }
    }),
    fish('crystalray', 'Crystal Ray', 'crystal', 'ray', {
      alsoIn: ['plateau', 'coldreef', 'shallows'], planets: [4], translucent: true, glow: 0.35,
      note: 'A ray you can see straight through, with a faint blue light along the edges of its wings. It glides ' +
            'over the Ice Caverns like a sheet of ice that came loose.',
      backColor: C(0.66, 0.88, 1.0), bellyColor: C(0.90, 0.97, 1.0), finColor: C(0.56, 0.84, 1.0),
      maxHealth: 34, cruiseSpeed: 1.4, schoolSize: 1, groups: 2.5, altitude: 3, wagRate: 1.2,
      shape: { length: 1.1, height: 0.06, width: 1.2, crossSection: 1.6, tailHeight: 0.06, tailSweep: 0.6,
               tailFork: 0, dorsalFin: 0, sideFin: 0, eyeSize: 0.025 }
    }),
    fish('rimemoray', 'Rime Moray', 'boulders', 'eel', {
      alsoIn: ['coldreef', 'tentacles'], planets: [4],
      note: 'A thick white moray speckled with ice-blue, that pokes its head out of cracks in the icebergs and ' +
            'gapes at you. All show: it only eats krill.',
      backColor: C(0.88, 0.92, 0.95), bellyColor: C(0.96, 0.98, 1.0), finColor: C(0.80, 0.86, 0.92),
      spotColor: C(0.36, 0.70, 1.0), eyeColor: C(0.20, 0.50, 0.90),
      maxHealth: 50, cruiseSpeed: 1.0, schoolSize: 1, groups: 1.6, altitude: 1, wagRate: 2.4,
      shape: { length: 1.4, height: 0.09, width: 0.08, spots: 24, spotSize: 0.02, jawLength: 0.12, mouthLine: 0.02,
               bodySegments: 6, bodySwing: 0.28, spineSegments: 32, eyeSize: 0.016 }
    }),
    fish('auroratetra', 'Aurora Tetra', 'coldreef', 'torpedo', {
      alsoIn: ['coral', 'meadow', 'shallows'], planets: [4], glow: 0.5,
      note: 'Tiny fish striped in glowing green and violet. A school of them turning all at once looks like a ' +
            'scrap of the aurora fell into the sea.',
      backColor: C(0.36, 1.0, 0.66), bellyColor: C(0.76, 0.56, 1.0), finColor: C(0.70, 0.46, 1.0),
      schoolSize: 14, groups: 2.5, altitude: 3, cruiseSpeed: 2.0, sprintSpeed: 5.5, wagRate: 8,
      shape: { length: 0.1, height: 0.22, width: 0.07, tailFork: 0.5, eyeSize: 0.08, stripes: 3 }
    }),
    fish('icefang', 'Ice Fang', 'abyss', 'bulb', {
      alsoIn: ['trench', 'kings'], planets: [4],
      note: 'A squat, dark fish of the Polar Plain with a mouth full of long, clear fangs like icicles, always on ' +
            'show. It looks like a monster and is the size of a football.',
      backColor: C(0.12, 0.16, 0.22), bellyColor: C(0.28, 0.34, 0.42), finColor: C(0.18, 0.24, 0.32),
      eyeColor: C(0.50, 0.90, 1.0),
      maxHealth: 22, cruiseSpeed: 0.5, sprintSpeed: 1.8, turnRate: 1.4,
      senseRadius: 6, schoolSize: 1, groups: 2.2, altitude: 4, wagRate: 2.0,
      shape: { length: 0.5, height: 0.42, width: 0.34, bellyPosition: 0.45, noseSharpness: 0.04, crossSection: 2.2,
               tailHeight: 0.2, tailSweep: 0.16, tailFork: 0.1, dorsalFin: 0.06, ventralFin: 0.05, sideFin: 0.11,
               eyeSize: 0.04, eyePosition: 0.18, mouthLine: 0.01, jawLength: 0.3,
               toothColors: [[0.80, 0.94, 1.0], [0.66, 0.86, 0.98], [0.92, 0.98, 1.0]] }
    }),
    fish('snowcapoctopus', 'Snowcap Octopus', 'tentacles', 'octopus', {
      alsoIn: ['boulders', 'kelp'], planets: [4],
      note: 'A white octopus with blue-tipped arms that hides against the snow on the sea floor. Startle it and ' +
            'it blows a cloud and is gone.',
      backColor: C(0.92, 0.95, 0.98), bellyColor: C(0.70, 0.84, 0.96), finColor: C(0.40, 0.66, 0.94),
      spotColor: C(0.56, 0.76, 0.96),
      maxHealth: 30, schoolSize: 1, groups: 3, altitude: 1, cruiseSpeed: 0.9,
      shape: { length: 0.9, width: 0.13, mantle: 0.32, eyeSize: 0.3, spots: 8, spotSize: 0.13 }
    }),
    fish('tusker', 'Tusk Dart', 'farkelp', 'arrow', {
      alsoIn: ['kelp', 'boulders', 'plateau'], planets: [4],
      note: 'A slim grey fish with one long, spiral tusk out of its nose, like a tiny narwhal. Pairs of them ' +
            'joust over the Pale Forest with their tusks.',
      backColor: C(0.56, 0.60, 0.64), bellyColor: C(0.90, 0.92, 0.94), finColor: C(0.46, 0.52, 0.58),
      spotColor: C(0.36, 0.40, 0.46),
      cruiseSpeed: 2.4, sprintSpeed: 7, schoolSize: 2, groups: 3, altitude: 3,
      shape: { length: 0.8, height: 0.16, width: 0.09, noseSharpness: 1.0, tailFork: 0.4, spots: 12, spotSize: 0.02, eyeSize: 0.03,
               tusk: 0.55 }
    }),
    fish('whiteturtle', 'White Shell Turtle', 'shallows', 'turtle', {
      alsoIn: ['islet', 'plateau', 'meadow'], planets: [4], diet: 'mammal', hidesInShell: true, whiteCoat: true,
      note: 'A turtle with a thick, snow-white shell. It is shy: when something dangerous comes near - the orca, ' +
            'a Blue Eye, or you, too close - it pulls its head and flippers into the shell and sinks to the floor ' +
            'like a stone. A shut shell is almost impossible to hurt. Wait, keep still, and it peeks out again.',
      backColor: C(0.95, 0.96, 0.97), bellyColor: C(0.90, 0.88, 0.80), finColor: C(0.62, 0.68, 0.66),
      stripeColor: C(0.80, 0.83, 0.86),
      eyeColor: C(0.06, 0.05, 0.03),
      maxHealth: 90, cruiseSpeed: 1.1, sprintSpeed: 2.4, turnRate: 1.3,
      senseRadius: 22, schoolSize: 1, groups: 2.2, altitude: 3, wagRate: 1.5,
      breathSeconds: 110, voice: 'blow',
      shape: { length: 1.1, height: 0.24, width: 0.42, bellyPosition: 0.48, noseSharpness: 0.12, crossSection: 2.2,
               tailHeight: 0.02, tailSweep: 0.02, tailFork: 0, dorsalFin: 0, ventralFin: 0, sideFin: 0,
               backSpikes: 0, stripes: 5, eyeSize: 0.001, mouthLine: 0, spineSegments: 14, radialSegments: 14 }
    }),
    fish('blueslime', 'Blue Slime Leviathan', 'kings', 'bulb', {
      swallowsWhole: true,
      leviathan: true, markerColor: '#3a8cff', planets: [4], diet: 'carnivore', groups: 0,
      note: 'A huge wobbling blob of blue slime in the Glacier Basin. It never bites - it spits big, slow ' +
            'bubbles of slime, and one touch of a bubble is the end of you. Dodge them. Every bubble is made of ' +
            'its own slime, so each one leaves it smaller - and a knife only cuts it once it has shrunk right down.',
      backColor: C(0.24, 0.52, 0.96), bellyColor: C(0.50, 0.76, 1.0), finColor: C(0.30, 0.62, 1.0),
      eyeColor: C(0.05, 0.12, 0.30),
      maxHealth: 240, cruiseSpeed: 1.8, sprintSpeed: 3, turnRate: 1.2,
      senseRadius: 48, biteDamage: 0, schoolSize: 1, altitude: 12, wagRate: 1,
      shape: { length: 9, height: 0.42, width: 0.40, bellyPosition: 0.5, noseSharpness: 0.02, crossSection: 2,
               tailHeight: 0.12, tailSweep: 0.1, tailFork: 0, dorsalFin: 0.04, sideFin: 0.08, eyeSize: 0.03 }
    }),
    // --- More of Frostmere's fish ---------------------------------------------------
    fish('rimebutterfly', 'Rime Butterflyfish', 'coral', 'disc', {
      alsoIn: ['coldreef'], planets: [4],
      note: 'A flat round reef fish, white as frost with pale blue bands, picking at the ice crust on the Rime Reef in pairs.',
      backColor: C(0.94, 0.97, 1.0), bellyColor: C(1.0, 1.0, 1.0), finColor: C(0.56, 0.80, 0.98),
      stripeColor: C(0.40, 0.66, 0.94), eyeColor: C(0.04, 0.06, 0.10),
      schoolSize: 2, groups: 4, altitude: 2, cruiseSpeed: 1.1, wagRate: 4,
      shape: { length: 0.22, height: 0.62, width: 0.1, noseSharpness: 0.6, tailFork: 0.1, stripes: 4, boldStripes: true,
               stripeCut: 0.8, spineSegments: 30, dorsalFin: 0.2, ventralFin: 0.14, sideFin: 0.1, eyeSize: 0.06 }
    }),
    fish('snowclown', 'Snow Clownfish', 'coldreef', 'disc', {
      alsoIn: ['coral', 'shallows'], planets: [4],
      note: 'Frostmere\'s clownfish: pale ice blue with three white bands edged in navy, darting in and out of the frost anemones.',
      backColor: C(0.46, 0.72, 0.96), bellyColor: C(0.62, 0.84, 1.0), finColor: C(0.40, 0.66, 0.92),
      stripeColor: C(0.98, 0.99, 1.0), stripeEdge: true, eyeColor: C(0.03, 0.04, 0.08),
      schoolSize: 4, groups: 2, altitude: 2, cruiseSpeed: 1.4,
      shape: { length: 0.16, height: 0.42, width: 0.14, noseSharpness: 0.3, tailFork: 0.1, stripes: 3, boldStripes: true,
               stripeCut: 0.86, spineSegments: 34, dorsalFin: 0.16, sideFin: 0.12, eyeSize: 0.07 }
    }),
    fish('frostlion', 'Frost Lionfish', 'coral', 'torpedo', {
      alsoIn: ['tentacles'], planets: [4],
      note: 'A lionfish in white and icy blue, its long spined fins spread like frost on a window. Slow, proud and not to be touched.',
      backColor: C(0.96, 0.98, 1.0), bellyColor: C(1.0, 1.0, 1.0), finColor: C(0.50, 0.76, 1.0),
      stripeColor: C(0.36, 0.60, 0.92),
      maxHealth: 30, cruiseSpeed: 0.6, schoolSize: 1, groups: 2.5, altitude: 2, wagRate: 3,
      shape: { length: 0.4, height: 0.3, width: 0.12, stripes: 6, boldStripes: true, dorsalFin: 0.55, ventralFin: 0.35,
               sideFin: 0.5, backSpikes: 10, spineSegments: 32, eyeSize: 0.05 }
    }),
    fish('steamgoby', 'Steam Goby', 'vents', 'torpedo', {
      alsoIn: ['trench'], planets: [4], glow: 0.3,
      note: 'A little grey goby that lives in the warm water round the Steam Vents, the only place on Frostmere that is never cold. ' +
            'Its back is freckled warm orange.',
      backColor: C(0.42, 0.44, 0.46), bellyColor: C(0.78, 0.76, 0.72), finColor: C(0.96, 0.58, 0.24),
      spotColor: C(1.0, 0.60, 0.22), eyeColor: C(0.06, 0.05, 0.04),
      schoolSize: 4, groups: 4, altitude: 1, cruiseSpeed: 0.9, wagRate: 6,
      shape: { length: 0.14, height: 0.2, width: 0.12, noseSharpness: 0.2, tailFork: 0, spots: 12, spotSize: 0.034, eyeSize: 0.065 }
    }),
    fish('berggrouper', 'Iceberg Grouper', 'boulders', 'torpedo', {
      alsoIn: ['kings', 'abyss'], planets: [4],
      note: 'A heavy slate-blue grouper mottled with white, as big as a diver, that hangs by the iceberg slopes waiting for ' +
            'something to swim past its huge mouth.',
      backColor: C(0.30, 0.40, 0.50), bellyColor: C(0.76, 0.82, 0.86), finColor: C(0.26, 0.34, 0.44),
      spotColor: C(0.88, 0.92, 0.96), eyeColor: C(0.05, 0.06, 0.08),
      maxHealth: 120, cruiseSpeed: 0.8, sprintSpeed: 3.5, turnRate: 1.0, schoolSize: 1, groups: 2, altitude: 3, wagRate: 1.8,
      shape: { length: 1.6, height: 0.3, width: 0.2, bellyPosition: 0.42, noseSharpness: 0.2, tailFork: 0, tailHeight: 0.18,
               dorsalFin: 0.12, sideFin: 0.14, spots: 26, spotSize: 0.03, eyeSize: 0.03, jawLength: 0.12, mouthLine: 0.02,
               spineSegments: 22 }
    }),
    fish('glaciersturgeon', 'Glacier Sturgeon', 'kings', 'arrow', {
      alsoIn: ['abyss', 'trench'], planets: [4],
      note: 'An ancient grey sturgeon with a row of bony plates down its back, cruising the floor of the Glacier Basin as it ' +
            'has since before the ice.',
      backColor: C(0.40, 0.44, 0.48), bellyColor: C(0.84, 0.84, 0.82), finColor: C(0.34, 0.38, 0.42),
      maxHealth: 90, cruiseSpeed: 1.0, sprintSpeed: 3.6, schoolSize: 1, groups: 2, altitude: 1.5, wagRate: 2,
      shape: { length: 2.2, height: 0.1, width: 0.09, noseSharpness: 0.95, bellyPosition: 0.45, tailFork: 0.5,
               tailHeight: 0.16, dorsalFin: 0.05, sideFin: 0.1, backSpikes: 14, eyeSize: 0.014, spineSegments: 26 }
    }),
    fish('ghostpike', 'Ghost Pike', 'farkelp', 'arrow', {
      alsoIn: ['kelp'], planets: [4], translucent: true,
      note: 'A long see-through pike that hangs dead still among the pale kelp and strikes faster than you can follow.',
      backColor: C(0.82, 0.90, 0.94), bellyColor: C(0.94, 0.98, 1.0), finColor: C(0.70, 0.84, 0.92),
      maxHealth: 40, cruiseSpeed: 1.2, sprintSpeed: 9, turnRate: 2.4, schoolSize: 1, groups: 2.5, altitude: 4, wagRate: 3,
      shape: { length: 1.1, height: 0.1, width: 0.07, noseSharpness: 0.9, bellyPosition: 0.45, tailFork: 0.4,
               jawLength: 0.14, dorsalFin: 0.08, eyeSize: 0.025, spineSegments: 24 }
    }),
    fish('snowflakefish', 'Snowflake Fish', 'meadow', 'disc', {
      alsoIn: ['shallows', 'plateau'], planets: [4],
      note: 'A tiny navy-blue fish speckled all over with white, so a school of them drifting past looks like falling snow.',
      backColor: C(0.10, 0.18, 0.40), bellyColor: C(0.24, 0.34, 0.58), finColor: C(0.20, 0.30, 0.56),
      spotColor: C(1.0, 1.0, 1.0), eyeColor: C(0.02, 0.03, 0.06),
      schoolSize: 10, groups: 2, altitude: 2.5, cruiseSpeed: 1.3, wagRate: 7,
      shape: { length: 0.1, height: 0.46, width: 0.08, tailFork: 0.3, spots: 22, spotSize: 0.032, eyeSize: 0.08 }
    }),
    fish('prismshard', 'Prism Shard', 'crystal', 'boxy', {
      alsoIn: ['coldreef'], planets: [4], glow: 0.6, translucent: true,
      note: 'A small faceted fish like a splinter of blue ice, glowing faintly. Schools of them glitter through the Ice Caverns.',
      backColor: C(0.60, 0.86, 1.0), bellyColor: C(0.86, 0.96, 1.0), finColor: C(0.50, 0.80, 1.0),
      eyeColor: C(0.10, 0.24, 0.40),
      schoolSize: 6, groups: 1.2, altitude: 3, cruiseSpeed: 1.2, wagRate: 4,
      shape: { length: 0.16, height: 0.3, width: 0.2, noseSharpness: 0.7, crossSection: 6, tailHeight: 0.2, tailFork: 0.3,
               dorsalFin: 0.1, sideFin: 0.08, eyeSize: 0.06, radialSegments: 7 }
    }),

    // --- Frostmere, a third batch --------------------------------------------------
    fish('icemola', 'Ice Mola', 'abyss', 'disc', {
      alsoIn: ['kings', 'plateau'], planets: [4],
      note: 'A huge round sunfish as white as an ice floe, three metres tall from fin tip to fin tip, drifting slowly ' +
            'across the Polar Plain. It is mostly head and fins and has no idea it is enormous.',
      backColor: C(0.86, 0.90, 0.94), bellyColor: C(0.98, 0.99, 1.0), finColor: C(0.74, 0.82, 0.90),
      eyeColor: C(0.05, 0.07, 0.10), whiteCoat: true,
      maxHealth: 200, cruiseSpeed: 0.5, sprintSpeed: 1.6, turnRate: 0.6, schoolSize: 1, groups: 1, altitude: 8, wagRate: 1,
      shape: { length: 1.8, height: 1.0, width: 0.14, bellyPosition: 0.5, dorsalFin: 0.6, ventralFin: 0.6,
               tailHeight: 0.32, tailFork: 0, sideFin: 0.06, eyeSize: 0.03 }
    }),
    fish('frosthatchet', 'Frost Hatchetfish', 'trench', 'disc', {
      alsoIn: ['abyss'], planets: [4], glow: 0.5,
      note: 'A thin silver hatchetfish deep in the Frozen Trench, with a row of pale blue lights along its belly so ' +
            'that from below it vanishes against the little light coming down.',
      backColor: C(0.70, 0.76, 0.84), bellyColor: C(0.66, 0.90, 1.0), finColor: C(0.56, 0.80, 1.0),
      spotColor: C(0.60, 0.92, 1.0), eyeColor: C(0.10, 0.20, 0.30),
      schoolSize: 6, groups: 0.8, altitude: 6, cruiseSpeed: 1.0, wagRate: 6,
      shape: { length: 0.1, height: 0.7, width: 0.06, bellyPosition: 0.35, noseSharpness: 0.7, tailFork: 0.3,
               spots: 8, spotSize: 0.05, eyeSize: 0.14 }
    }),
    fish('needlefish', 'Icicle Needlefish', 'shallows', 'arrow', {
      alsoIn: ['islet', 'kelp'], planets: [4], translucent: true,
      note: 'Long thin see-through fish with needle beaks, skimming just under the surface in loose groups like ' +
            'icicles that broke off and swam away.',
      backColor: C(0.70, 0.88, 0.96), bellyColor: C(0.92, 0.98, 1.0), finColor: C(0.62, 0.84, 0.96),
      schoolSize: 5, groups: 2, altitude: 6, cruiseSpeed: 2.0, sprintSpeed: 7, wagRate: 6,
      shape: { length: 0.5, height: 0.06, width: 0.05, noseSharpness: 1.0, bellyPosition: 0.5, tailFork: 0.4,
               jawLength: 0.2, eyeSize: 0.03, spineSegments: 22 }
    }),
    fish('frostribbon', 'Frost Ribbon', 'tentacles', 'eel', {
      alsoIn: ['meadow'], planets: [4],
      note: 'A long white ribbon of a fish edged in pale blue that ripples slowly through the Icicle Grounds like a ' +
            'scarf caught in the current.',
      backColor: C(0.92, 0.95, 0.98), bellyColor: C(1.0, 1.0, 1.0), finColor: C(0.56, 0.80, 1.0),
      eyeColor: C(0.05, 0.08, 0.12),
      maxHealth: 30, schoolSize: 1, groups: 2, altitude: 3, cruiseSpeed: 0.9, wagRate: 2.2,
      shape: { length: 1.4, height: 0.1, width: 0.03, bellyPosition: 0.3, noseSharpness: 0.4, crossSection: 3,
               tailHeight: 0.1, tailFork: 0, dorsalFin: 0.09, ventralFin: 0.07, eyeSize: 0.03,
               bodySegments: 8, bodySwing: 0.35, spineSegments: 30 }
    }),
    fish('aurorawrasse', 'Aurora Wrasse', 'kelp', 'torpedo', {
      alsoIn: ['coldreef', 'farkelp'], planets: [4], glow: 0.35,
      note: 'A wrasse coloured like the polar lights: green along its back fading to pink at the belly, glowing ' +
            'softly as it picks through the icekelp.',
      backColor: C(0.30, 0.90, 0.62), bellyColor: C(0.96, 0.52, 0.86), finColor: C(0.56, 0.62, 1.0),
      eyeColor: C(0.05, 0.05, 0.10),
      schoolSize: 3, groups: 2, altitude: 3, cruiseSpeed: 1.4, wagRate: 5,
      shape: { length: 0.3, height: 0.26, width: 0.1, noseSharpness: 0.5, tailFork: 0.1,
               dorsalFin: 0.12, ventralFin: 0.08, sideFin: 0.1, eyeSize: 0.05 }
    }),
    fish('bergbox', 'Iceberg Boxfish', 'boulders', 'boxy', {
      alsoIn: ['coral'], planets: [4],
      note: 'A square white boxfish dotted with blue, paddling slowly round the iceberg slopes. Hard as a little ' +
            'ice cube; nothing much bothers trying to eat one.',
      backColor: C(0.92, 0.95, 0.98), bellyColor: C(1.0, 1.0, 1.0), finColor: C(0.46, 0.70, 0.96),
      spotColor: C(0.30, 0.56, 0.94), eyeColor: C(0.05, 0.06, 0.10),
      maxHealth: 40, schoolSize: 2, groups: 2.5, altitude: 2, cruiseSpeed: 0.7, wagRate: 5, armor: 0.6,
      shape: { length: 0.26, height: 0.32, width: 0.26, crossSection: 6, noseSharpness: 0.2, tailFork: 0,
               tailHeight: 0.18, dorsalFin: 0.06, sideFin: 0.08, spots: 18, spotSize: 0.04, eyeSize: 0.07, radialSegments: 8 }
    }),
    fish('frostcuda', 'Frost Barracuda', 'plateau', 'arrow', {
      alsoIn: ['abyss', 'boulders'], planets: [4],
      note: 'A long silver barracuda barred with icy blue, hanging motionless in small groups over the Snow Plateau ' +
            'and then gone in a flash.',
      backColor: C(0.66, 0.74, 0.82), bellyColor: C(0.92, 0.94, 0.96), finColor: C(0.40, 0.58, 0.80),
      stripeColor: C(0.36, 0.54, 0.80),
      maxHealth: 55, cruiseSpeed: 2.0, sprintSpeed: 9, turnRate: 2.6, schoolSize: 3, groups: 1, altitude: 6, wagRate: 4,
      shape: { length: 1.3, height: 0.1, width: 0.07, noseSharpness: 0.9, bellyPosition: 0.4, tailFork: 0.7,
               jawLength: 0.12, stripes: 7, eyeSize: 0.02, spineSegments: 24 }
    }),
    fish('frostgoggle', 'Frost Goggle', 'meadow', 'bulb', {
      alsoIn: ['shallows', 'plateau'], planets: [4],
      note: 'A small round pale-blue fish with two huge bulging eyes, the better to see in the long polar night. ' +
            'It stares at you and does not stop.',
      backColor: C(0.60, 0.78, 0.94), bellyColor: C(0.88, 0.94, 1.0), finColor: C(0.50, 0.70, 0.92),
      eyeColor: C(0.02, 0.03, 0.06),
      schoolSize: 3, groups: 2, altitude: 2, cruiseSpeed: 0.8, wagRate: 6,
      shape: { length: 0.16, height: 0.4, width: 0.34, noseSharpness: 0.05, tailFork: 0.2, tailHeight: 0.2,
               dorsalFin: 0.1, sideFin: 0.1, eyeSize: 0.13 }
    }),

    // --- Frostmere, batch three ------------------------------------------------
    fish('woolgrouper', 'Wool Grouper', 'boulders', 'torpedo', {
      alsoIn: ['coldreef'], planets: [4],
      note: 'A big, slow grouper wrapped in a thick coat of grey-white wool. The coat soaks up a knife blow, ' +
            'and it hangs about the iceberg slopes looking like a sheep that fell in.',
      backColor: C(0.80, 0.80, 0.78), bellyColor: C(0.96, 0.95, 0.92), finColor: C(0.56, 0.58, 0.62),
      eyeColor: C(0.06, 0.05, 0.05),
      maxHealth: 70, armor: 0.3, armorNote: 'The wool soaks up most of the blow',
      schoolSize: 1, groups: 1.5, altitude: 2.5, cruiseSpeed: 0.6, wagRate: 3,
      shape: { length: 0.9, height: 0.3, width: 0.2, noseSharpness: 0.25, tailFork: 0.05,
               dorsalFin: 0.08, sideFin: 0.12, eyeSize: 0.03, jawLength: 0.12,
               fur: 520, furLength: 0.07, furThick: 0.014 }
    }),
    fish('icelantern', 'Ice Lantern', 'abyss', 'bulb', {
      alsoIn: ['trench'], planets: [4], glow: 0.15,
      note: 'An anglerfish of the cold deep, black as the water, dangling a lure that glows the pale blue of ' +
            'glacier ice. Small things swim up to look at the light and do not swim away.',
      backColor: C(0.06, 0.08, 0.14), bellyColor: C(0.16, 0.20, 0.30), finColor: C(0.10, 0.14, 0.24),
      eyeColor: C(0.60, 0.86, 1.0),
      diet: 'ambusher', schoolSize: 1, groups: 2, cruiseSpeed: 0.5, lureColor: C(0.56, 0.90, 1.0),
      shape: { length: 0.6, height: 0.5, width: 0.4, lure: true, jawLength: 0.32, eyeSize: 0.025, noseSharpness: 0.04 }
    }),
    fish('icesprat', 'Ice Sprat', 'shallows', 'torpedo', {
      alsoIn: ['kelp', 'meadow'], planets: [4],
      note: 'Little silver fish in tight, flashing schools. Half the hunters on Frostmere live on them, the ' +
            'otters and sea lions most of all.',
      backColor: C(0.52, 0.62, 0.74), bellyColor: C(0.94, 0.96, 1.0), finColor: C(0.70, 0.78, 0.88),
      eyeColor: C(0.04, 0.04, 0.06),
      maxHealth: 4, schoolSize: 9, groups: 1.2, altitude: 3, cruiseSpeed: 1.8, sprintSpeed: 4.6, wagRate: 9,
      shape: { length: 0.14, height: 0.18, width: 0.07, noseSharpness: 0.6, tailFork: 0.4,
               dorsalFin: 0.06, sideFin: 0.06, eyeSize: 0.06 }
    }),
    fish('mintang', 'Mint Tang', 'coldreef', 'triangle', {
      alsoIn: ['coral'], planets: [4],
      note: 'A flat mint-green fish shaped like a triangle, with a white edge to it, flicking about the cold ' +
            'reef in little groups.',
      backColor: C(0.52, 0.94, 0.74), bellyColor: C(0.88, 1.0, 0.94), finColor: C(0.96, 1.0, 1.0),
      schoolSize: 4, groups: 2, altitude: 2.5, wagRate: 6,
      shape: { length: 0.3, height: 0.42, width: 0.07, noseSharpness: 0.9, crossSection: 3.2, bellyPosition: 0.82,
               tailSweep: 0.18, tailFork: 0.2, dorsalFin: 0, ventralFin: 0, sideFin: 0.08, eyeSize: 0.05 }
    }),
    fish('glaciereel', 'Glacier Eel', 'boulders', 'eel', {
      alsoIn: ['meadow', 'coldreef'], planets: [4],
      note: 'A long eel the clear blue of old glacier ice, ringed with white. It winds between the crystals ' +
            'and bites if you put your hand where it lives.',
      backColor: C(0.40, 0.70, 0.96), bellyColor: C(0.86, 0.94, 1.0), finColor: C(0.70, 0.86, 1.0),
      eyeColor: C(0.04, 0.06, 0.12), glow: 0.15,
      diet: 'ambusher', maxHealth: 40, biteDamage: 6, biteInterval: 2.4,
      schoolSize: 1, groups: 1.5, altitude: 1.5, cruiseSpeed: 1.0, wagRate: 3,
      shape: { length: 1.4, height: 0.08, width: 0.06, dorsalFin: 0.06, stripes: 10, boldStripes: true,
               bodySegments: 6, bodySwing: 0.3, spineSegments: 30, eyeSize: 0.02 }
    }),
    fish('snowowl', 'Snow Owlfish', 'trench', 'bulb', {
      alsoIn: ['abyss', 'boulders'], planets: [4],
      note: 'A round white fish with a flat face and two great forward-looking eyes, like an owl. It hangs ' +
            'still in the dark and turns its whole body to watch you go past.',
      backColor: C(0.90, 0.90, 0.88), bellyColor: C(1.0, 1.0, 0.98), finColor: C(0.70, 0.70, 0.72),
      eyeColor: C(0.95, 0.72, 0.10),
      schoolSize: 1, groups: 2, altitude: 3, cruiseSpeed: 0.6, wagRate: 4,
      shape: { length: 0.36, height: 0.5, width: 0.42, noseSharpness: 0.02, tailFork: 0.1, tailHeight: 0.2,
               dorsalFin: 0.08, sideFin: 0.14, eyeSize: 0.09, eyeRing: true, fur: 160, furLength: 0.04, furThick: 0.01 }
    }),

    // --- Frostmere leviathans, the second wave -----------------------------------
    fish('rimekraken', 'Rime Kraken', 'tentacles', 'squid', {
      leviathan: true, markerColor: '#9fe4ff', planets: [4],
      diet: 'carnivore', groups: 0,
      note: 'A squid twenty-eight metres long, pale as frost and spotted white like snow on ice, hanging over the ' +
            'Icicle Grounds. It watches, rushes, and wraps you up in its freezing arms. Cut it free, fast.',
      backColor: C(0.70, 0.86, 0.98), bellyColor: C(0.94, 0.98, 1.0), finColor: C(0.44, 0.70, 0.96),
      eyeColor: C(0.10, 0.30, 0.60), glow: 0.2,
      maxHealth: 2400, cruiseSpeed: 2.6, sprintSpeed: 8.8, turnRate: 1.1,
      senseRadius: 70, biteDamage: 11, biteInterval: 1, schoolSize: 1, altitude: 14, wagRate: 0.8,
      shape: { length: 28, width: 0.062, mantle: 0.42, fins: 0.15, eyeSize: 0.4, spots: 18, spotSize: 0.1, radialSegments: 14 }
    }),
    fish('icefanglev', 'Icefang Leviathan', 'abyss', 'shark', {
      leviathan: true, markerColor: '#5fd8ff', planets: [4],
      diet: 'carnivore', groups: 0,
      note: 'Thirty metres of white shark armoured in plates of old blue ice, with cold light glowing in the ' +
            'cracks between them and icicles down its back. It circles the deep places of Frostmere, then charges.',
      backColor: C(0.84, 0.90, 0.96), bellyColor: C(0.98, 0.99, 1.0), finColor: C(0.56, 0.78, 0.96),
      eyeColor: C(0.20, 0.80, 1.0), glow: 0.2,
      maxHealth: 3200, cruiseSpeed: 3.0, sprintSpeed: 10, turnRate: 1.0,
      senseRadius: 60, biteDamage: 46, biteInterval: 4, schoolSize: 1, altitude: 20, wagRate: 1.5,
      shape: { length: 30, height: 0.17, width: 0.12, noseSharpness: 0.6, tailFork: 0.6, dorsalFin: 0.16,
               sideFin: 0.18, backSpikes: 11, slagPlates: true, plateColor: [0.66, 0.82, 0.96], seamColor: [0.40, 0.92, 1.0],
               eyeSize: 0.012, jawLength: 0.16, hiddenTeeth: true,
               toothColors: [[0.92, 0.97, 1.0], [0.70, 0.88, 1.0]], spineSegments: 22, radialSegments: 12 }
    }),

    // --- Frostmere, batch four -----------------------------------------------------
    fish('frostparrot', 'Frost Parrotfish', 'coldreef', 'torpedo', {
      alsoIn: ['coral'], planets: [4],
      note: 'A chunky parrotfish in ice-blue and lilac with a hard white beak. It scrapes the frost off the cold ' +
            'reef and you can hear it crunching from a long way off.',
      backColor: C(0.46, 0.72, 0.96), bellyColor: C(0.86, 0.76, 0.98), finColor: C(0.70, 0.56, 0.96),
      eyeColor: C(0.05, 0.05, 0.10),
      maxHealth: 20, schoolSize: 2, groups: 1.5, altitude: 2, cruiseSpeed: 1.0, wagRate: 4,
      shape: { length: 0.55, height: 0.3, width: 0.14, noseSharpness: 0.2, tailFork: 0.05,
               dorsalFin: 0.1, ventralFin: 0.06, sideFin: 0.12, eyeSize: 0.04, stripes: 5 }
    }),
    fish('auroraribbon', 'Aurora Ribbon', 'farkelp', 'ribbon', {
      alsoIn: ['kelp'], planets: [4], glow: 0.45,
      note: 'A long thin ribbon of a fish glowing green and violet like the lights in the polar sky, rippling ' +
            'slowly through the icekelp.',
      backColor: C(0.34, 0.96, 0.66), bellyColor: C(0.78, 0.56, 1.0), finColor: C(0.60, 0.50, 1.0),
      schoolSize: 1, groups: 1.2, altitude: 4, cruiseSpeed: 0.6, wagRate: 2,
      shape: { length: 1.3, height: 0.1, width: 0.04, dorsalFin: 0.06, tailHeight: 0.1, bodySegments: 6, bodySwing: 0.3,
               spineSegments: 28, eyeSize: 0.014 }
    }),
    fish('snowdart', 'Snow Dart', 'shallows', 'arrow', {
      alsoIn: ['meadow'], planets: [4],
      note: 'Tiny white arrow-shaped fish that shoot about in a cloud, every one turning at the same instant.',
      backColor: C(0.90, 0.94, 1.0), bellyColor: C(1.0, 1.0, 1.0), finColor: C(0.60, 0.80, 1.0),
      maxHealth: 4, schoolSize: 8, groups: 1, altitude: 3, cruiseSpeed: 2.0, sprintSpeed: 5, wagRate: 9,
      shape: { length: 0.16, height: 0.2, width: 0.06, dorsalFin: 0.2, ventralFin: 0.16, sideFin: 0.18, tailFork: 0.5 }
    }),
    fish('rimediamond', 'Rime Diamondfish', 'plateau', 'diamond', {
      alsoIn: ['crystal', 'boulders'], planets: [4], translucent: true,
      note: 'A flat diamond-shaped fish as clear as ice, its bones showing through faintly. In the light it ' +
            'sparkles like a frozen puddle.',
      backColor: C(0.76, 0.92, 1.0), bellyColor: C(0.94, 0.98, 1.0), finColor: C(0.60, 0.86, 1.0),
      schoolSize: 3, groups: 1.2, altitude: 2.5, cruiseSpeed: 0.9, wagRate: 5,
      shape: { length: 0.3, height: 0.36, width: 0.07, dorsalFin: 0.28, ventralFin: 0.22, sideFin: 0.2, tailFork: 0.4 }
    }),
    fish('frostmoray', 'Frost Moray', 'boulders', 'eel', {
      alsoIn: ['coldreef'], planets: [4],
      note: 'A thick grey-white moray speckled like granite. It lives in the cracks of the iceberg slopes with ' +
            'only its head showing, mouth opening and shutting, and it bites anything that comes too close.',
      backColor: C(0.70, 0.72, 0.74), bellyColor: C(0.90, 0.90, 0.88), finColor: C(0.56, 0.58, 0.62),
      eyeColor: C(0.80, 0.84, 0.30), spotColor: C(0.94, 0.94, 0.92),
      diet: 'ambusher', maxHealth: 55, biteDamage: 8, biteInterval: 2.2,
      schoolSize: 1, groups: 1.2, altitude: 1.2, cruiseSpeed: 0.8, wagRate: 3,
      shape: { length: 1.5, height: 0.1, width: 0.08, dorsalFin: 0.05, spots: 26, spotSize: 0.009, jawLength: 0.14,
               bodySegments: 6, bodySwing: 0.28, spineSegments: 30, eyeSize: 0.016 }
    }),
    fish('snowskate', 'Snow Skate', 'shallows', 'ray', {
      alsoIn: ['meadow'], planets: [4],
      note: 'A round white skate with a long thin tail and a scatter of blue freckles, half buried in the snowy ' +
            'sand until something comes close.',
      backColor: C(0.88, 0.92, 0.96), bellyColor: C(1.0, 1.0, 1.0), finColor: C(0.70, 0.80, 0.92),
      spotColor: C(0.40, 0.62, 0.92),
      schoolSize: 1, groups: 1.2, altitude: 0.6, cruiseSpeed: 0.6, wagRate: 1.6,
      shape: { skateTail: true, roundWings: true, length: 1.0, height: 0.05, width: 0.62, bellyPosition: 0.36,
               noseSharpness: 0.55, crossSection: 1.6, tailHeight: 0.04, tailSweep: 0.62, tailFork: 0, dorsalFin: 0,
               ventralFin: 0, sideFin: 0, spots: 14, spotSize: 0.03, eyeSize: 0.024, spineSegments: 18 }
    }),
    fish('icequill', 'Ice Quillfish', 'plateau', 'bulb', {
      alsoIn: ['crystal'], planets: [4],
      note: 'A round fish bristling with clear spines like icicles. Touch it and you will wish you had not; ' +
            'the knife does not like it much either.',
      backColor: C(0.62, 0.80, 0.94), bellyColor: C(0.92, 0.96, 1.0), finColor: C(0.80, 0.92, 1.0),
      eyeColor: C(0.04, 0.05, 0.10),
      maxHealth: 30, armor: 0.4, armorNote: 'The icicle spines turn the blade',
      schoolSize: 1, groups: 1.5, altitude: 2, cruiseSpeed: 0.6, wagRate: 5,
      shape: { length: 0.3, height: 0.45, width: 0.4, noseSharpness: 0.05, tailFork: 0.2, tailHeight: 0.2,
               dorsalFin: 0.08, sideFin: 0.1, eyeSize: 0.06, shellSpikes: 22 }
    }),
    fish('polarcod', 'Polar Cod', 'meadow', 'torpedo', {
      alsoIn: ['shallows', 'kelp'], planets: [4],
      note: 'A plain brown-grey cod. Not much to look at, but it is the ' +
            'fish the whole cold sea eats - penguins, seals, otters and leviathans alike.',
      backColor: C(0.52, 0.50, 0.44), bellyColor: C(0.90, 0.88, 0.82), finColor: C(0.46, 0.44, 0.40),
      eyeColor: C(0.05, 0.05, 0.05),
      maxHealth: 8, schoolSize: 5, groups: 1.2, altitude: 2.5, cruiseSpeed: 1.4, wagRate: 6,
      shape: { length: 0.35, height: 0.2, width: 0.1, noseSharpness: 0.35, tailFork: 0.1,
               dorsalFin: 0.1, ventralFin: 0.08, sideFin: 0.1, eyeSize: 0.05 }
    }),

    // --- More Frostmere fish, for the quiet places ---------------------------------
    fish('steamshrimp', 'Steam Shrimp', 'vents', 'shrimp', {
      alsoIn: ['trench'], planets: [4], glow: 0.35,
      note: 'A bright orange shrimp that crowds round the Steam Vents in clouds, warming itself. ' +
            'Out in the cold it goes slow and pale.',
      backColor: C(1.0, 0.52, 0.20), bellyColor: C(1.0, 0.82, 0.60), finColor: C(1.0, 0.44, 0.16),
      cruiseSpeed: 0.8, sprintSpeed: 2.2, schoolSize: 10, groups: 3, altitude: 2,
      shape: { length: 0.09, height: 0.12, width: 0.1, antennae: 0.6, legPairs: 4, tailFork: 0, dorsalFin: 0, eyeSize: 0.07 }
    }),
    fish('cinderfish', 'Cinderfish', 'vents', 'torpedo', {
      alsoIn: ['trench', 'kings'], planets: [4], glow: 0.5,
      note: 'A dark grey fish with glowing red-orange spots like coals. It sits in the hot water ' +
            'over the vents and sulks when it has to leave.',
      backColor: C(0.20, 0.20, 0.22), bellyColor: C(0.46, 0.40, 0.38), finColor: C(0.80, 0.30, 0.14),
      spotColor: C(1.0, 0.46, 0.12), eyeColor: C(1.0, 0.70, 0.30),
      maxHealth: 14, schoolSize: 3, groups: 2.5, altitude: 1.5, cruiseSpeed: 1.0, wagRate: 5,
      shape: { length: 0.4, height: 0.22, width: 0.12, noseSharpness: 0.3, tailFork: 0.1,
               dorsalFin: 0.12, ventralFin: 0.06, sideFin: 0.1, spots: 16, spotSize: 0.03, eyeSize: 0.05 }
    }),
    fish('steamdisc', 'Steam Pomfret', 'vents', 'disc', {
      alsoIn: ['boulders'], planets: [4],
      note: 'A round silver fish that rides the warm bubbles going up from the vents, ' +
            'flashing like a coin every time it turns.',
      backColor: C(0.70, 0.72, 0.76), bellyColor: C(0.94, 0.94, 0.96), finColor: C(0.90, 0.60, 0.40),
      eyeColor: C(0.06, 0.06, 0.08),
      schoolSize: 5, groups: 1.5, altitude: 4, cruiseSpeed: 1.1, wagRate: 6,
      shape: { length: 0.22, height: 0.5, width: 0.06, bellyPosition: 0.5, noseSharpness: 0.4, tailFork: 0.4, eyeSize: 0.07 }
    }),
    fish('icicletang', 'Icicle Tang', 'tentacles', 'triangle', {
      alsoIn: ['crystal', 'coral'], planets: [4], translucent: true,
      note: 'A clear, flat little fish shaped like a broken shard of ice. Among the icicles ' +
            'it is almost invisible until it moves.',
      backColor: C(0.80, 0.94, 1.0), bellyColor: C(0.96, 1.0, 1.0), finColor: C(0.70, 0.90, 1.0),
      schoolSize: 4, groups: 2.5, altitude: 2.5, wagRate: 6,
      shape: { length: 0.28, height: 0.4, width: 0.06, noseSharpness: 0.9, crossSection: 3.2, bellyPosition: 0.82,
               tailSweep: 0.18, tailFork: 0.2, dorsalFin: 0, ventralFin: 0, sideFin: 0.08, eyeSize: 0.05 }
    }),
    fish('frostling', 'Frostling', 'tentacles', 'torpedo', {
      alsoIn: ['kelp', 'crystal'], planets: [4],
      note: 'A tiny white fish with a blue stripe that darts between the icicles in big nervy crowds. ' +
            'Everything on Frostmere eats it, so there are a lot of them.',
      backColor: C(0.92, 0.96, 1.0), bellyColor: C(1.0, 1.0, 1.0), finColor: C(0.40, 0.70, 1.0),
      eyeColor: C(0.04, 0.05, 0.10),
      maxHealth: 3, schoolSize: 9, groups: 1.6, altitude: 3, cruiseSpeed: 1.8, sprintSpeed: 4.6, wagRate: 9,
      shape: { length: 0.12, height: 0.2, width: 0.08, noseSharpness: 0.4, tailFork: 0.4,
               dorsalFin: 0.1, sideFin: 0.1, stripes: 1, eyeSize: 0.07 }
    }),
    fish('basinpuffer', 'Basin Puffer', 'kings', 'bulb', {
      alsoIn: ['abyss', 'tentacles'], planets: [4], glow: 0.3,
      armor: 0.3,
      note: 'A slow grey-blue puffer covered in pale freckles. It drifts about the Glacier Basin ' +
            'like a lost balloon and blows up into a prickly ball if you get too close.',
      backColor: C(0.42, 0.54, 0.66), bellyColor: C(0.86, 0.90, 0.94), finColor: C(0.56, 0.70, 0.84),
      spotColor: C(0.90, 0.96, 1.0), eyeColor: C(0.06, 0.08, 0.10),
      maxHealth: 24, cruiseSpeed: 0.6, sprintSpeed: 1.6, schoolSize: 2, groups: 2.5, altitude: 3, wagRate: 4,
      shape: { length: 0.4, height: 0.38, width: 0.34, bellyPosition: 0.45, noseSharpness: 0.05, crossSection: 2.1,
               tailHeight: 0.14, tailFork: 0.1, sideFin: 0.1, spots: 22, spotSize: 0.03, eyeSize: 0.07 }
    }),
    fish('glacierbream', 'Glacier Bream', 'kings', 'diamond', {
      alsoIn: ['abyss', 'farkelp'], planets: [4],
      note: 'A tall deep-blue bream with white edges on its fins. Big shoals of them turn all ' +
            'together in the Glacier Basin, like one huge blue fish.',
      backColor: C(0.18, 0.32, 0.60), bellyColor: C(0.70, 0.80, 0.94), finColor: C(0.94, 0.97, 1.0),
      schoolSize: 6, groups: 1.5, altitude: 3, cruiseSpeed: 1.1, wagRate: 5,
      shape: { length: 0.34, height: 0.4, width: 0.08, dorsalFin: 0.24, ventralFin: 0.2, sideFin: 0.18, tailFork: 0.4 }
    }),
    fish('crystalgoby', 'Crystal Goby', 'crystal', 'torpedo', {
      alsoIn: ['tentacles', 'coldreef'], planets: [4], glow: 0.55, translucent: true,
      note: 'A see-through goby that lives in the Ice Caverns. Its backbone glows soft blue, ' +
            'so a crowd of them lights up a cave like a string of lamps.',
      backColor: C(0.60, 0.86, 1.0), bellyColor: C(0.86, 0.96, 1.0), finColor: C(0.50, 0.80, 1.0),
      eyeColor: C(0.30, 0.70, 1.0),
      schoolSize: 5, groups: 2, altitude: 1.5, cruiseSpeed: 0.9, wagRate: 6,
      shape: { length: 0.15, height: 0.18, width: 0.1, noseSharpness: 0.2, tailFork: 0, eyeSize: 0.07 }
    }),
    fish('palepike', 'Pale Pike', 'farkelp', 'arrow', {
      alsoIn: ['kelp', 'tentacles'], planets: [4],
      note: 'A long white pike with faint grey bars, that hangs dead still in the Pale Forest and ' +
            'then is suddenly somewhere else.',
      backColor: C(0.84, 0.86, 0.88), bellyColor: C(0.98, 0.98, 0.98), finColor: C(0.70, 0.74, 0.78),
      eyeColor: C(0.08, 0.06, 0.04),
      maxHealth: 18, schoolSize: 2, groups: 2.5, altitude: 3, cruiseSpeed: 1.2, sprintSpeed: 6, wagRate: 5,
      shape: { length: 0.75, height: 0.16, width: 0.08, dorsalFin: 0.12, ventralFin: 0.1, sideFin: 0.1, tailFork: 0.3, stripes: 6 }
    }),
    fish('snowbutterfly', 'Snow Butterflyfish', 'coral', 'disc', {
      alsoIn: ['farkelp', 'coldreef'], planets: [4],
      note: 'A round white butterflyfish with a black stripe through its eye and a bright yellow tail, ' +
            'one of the few warm colours on Frostmere.',
      backColor: C(0.98, 0.98, 1.0), bellyColor: C(1.0, 1.0, 1.0), finColor: C(1.0, 0.86, 0.20),
      eyeColor: C(0.03, 0.03, 0.04),
      schoolSize: 3, groups: 3, altitude: 2, cruiseSpeed: 0.9, wagRate: 6,
      shape: { length: 0.2, height: 0.5, width: 0.06, bellyPosition: 0.5, noseSharpness: 0.6, tailFork: 0.1,
               stripes: 1, eyeSize: 0.07 }
    }),

    // --- And more for Frostmere ----------------------------------------------------
    fish('frostglimmer', 'Frost Glimmer', 'crystal', 'torpedo', {
      alsoIn: ['coldreef', 'tentacles'], planets: [4], glow: 0.6,
      note: 'Frostmere\'s own Glimmer: a small sky-blue fish that sparkles with tiny points of white light, ' +
            'like frost catching the sun. In the Ice Caverns a shoal of them is the brightest thing there is.',
      backColor: C(0.56, 0.80, 1.0), bellyColor: C(0.90, 0.96, 1.0), finColor: C(0.80, 0.92, 1.0),
      spotColor: C(1.0, 1.0, 1.0), eyeColor: C(0.10, 0.20, 0.40),
      schoolSize: 6, groups: 1.4, altitude: 3, cruiseSpeed: 1.3, wagRate: 7,
      shape: { length: 0.16, height: 0.22, width: 0.08, noseSharpness: 0.35, tailFork: 0.4,
               dorsalFin: 0.12, sideFin: 0.12, spots: 18, spotSize: 0.02, eyeSize: 0.07 }
    }),
    fish('ventcrab', 'Kettle Crab', 'vents', 'shrimp', {
      alsoIn: ['trench'], planets: [4], glow: 0.2,
      note: 'A fat little red-brown crab that sits right on the lip of a steam vent with its claws up, ' +
            'warming them like hands over a kettle.',
      backColor: C(0.70, 0.30, 0.18), bellyColor: C(0.96, 0.74, 0.56), finColor: C(0.80, 0.36, 0.20),
      cruiseSpeed: 0.5, sprintSpeed: 1.6, schoolSize: 3, groups: 2.5, altitude: 0.8,
      shape: { length: 0.14, height: 0.12, width: 0.16, antennae: 0.3, legPairs: 5, tailFork: 0, dorsalFin: 0, eyeSize: 0.07 }
    }),
    fish('soottetra', 'Soot Tetra', 'vents', 'torpedo', {
      alsoIn: ['kings'], planets: [4],
      note: 'A tiny charcoal-black fish with one bright orange stripe, which lives in the smoky water ' +
            'round the vents and disappears into it whenever anything bigger turns up.',
      backColor: C(0.12, 0.12, 0.14), bellyColor: C(0.34, 0.32, 0.32), finColor: C(1.0, 0.56, 0.18),
      eyeColor: C(1.0, 0.70, 0.30),
      maxHealth: 3, schoolSize: 8, groups: 2, altitude: 2.5, cruiseSpeed: 1.5, sprintSpeed: 4, wagRate: 9,
      shape: { length: 0.1, height: 0.22, width: 0.06, noseSharpness: 0.4, tailFork: 0.4, stripes: 1,
               dorsalFin: 0.12, sideFin: 0.1, eyeSize: 0.08 }
    }),
    fish('basinhalibut', 'Basin Halibut', 'kings', 'ray', {
      alsoIn: ['abyss'], planets: [4],
      note: 'A huge flat grey fish, as wide as a door, that lies on the floor of the Glacier Basin with ' +
            'both eyes on top looking up. You only see it when it lifts off in a cloud of silt.',
      backColor: C(0.40, 0.44, 0.48), bellyColor: C(0.92, 0.92, 0.90), finColor: C(0.34, 0.38, 0.42),
      spotColor: C(0.62, 0.66, 0.70), eyeColor: C(0.10, 0.08, 0.06),
      maxHealth: 60, cruiseSpeed: 0.8, sprintSpeed: 3, schoolSize: 1, groups: 2, altitude: 0.8, wagRate: 1.4,
      shape: { length: 1.3, height: 0.06, width: 0.9, spots: 20, spotSize: 0.05, eyeSize: 0.03 }
    }),
    fish('frostsnapper', 'Frost Snapper', 'coral', 'torpedo', {
      alsoIn: ['coldreef', 'islet'], planets: [4],
      note: 'A deep-bodied pink and silver snapper, the kind every penguin and seal on Frostmere is ' +
            'after. It swims in tidy little groups along the Rime Reef.',
      backColor: C(0.96, 0.60, 0.66), bellyColor: C(0.98, 0.92, 0.94), finColor: C(0.98, 0.50, 0.56),
      eyeColor: C(0.80, 0.20, 0.20),
      maxHealth: 14, schoolSize: 4, groups: 2.5, altitude: 2, cruiseSpeed: 1.1, wagRate: 5,
      shape: { length: 0.42, height: 0.32, width: 0.12, noseSharpness: 0.3, tailFork: 0.25,
               dorsalFin: 0.14, ventralFin: 0.08, sideFin: 0.12, eyeSize: 0.05 }
    }),
    fish('islepipefish', 'Isle Pipefish', 'islet', 'eel', {
      alsoIn: ['shallows', 'penguins'], planets: [4],
      note: 'A thin brown-and-cream pipefish no thicker than a pencil, hiding in the weed round the ' +
            'islands. It is related to the seahorses and swims just as slowly.',
      backColor: C(0.56, 0.44, 0.30), bellyColor: C(0.92, 0.86, 0.72), finColor: C(0.70, 0.60, 0.44),
      stripeColor: C(0.92, 0.86, 0.72),
      maxHealth: 4, schoolSize: 2, groups: 2.5, altitude: 1.5, cruiseSpeed: 0.4, wagRate: 3,
      shape: { length: 0.3, height: 0.04, width: 0.03, stripes: 8, tailFork: 0, dorsalFin: 0.03, eyeSize: 0.03,
               spineSegments: 12, radialSegments: 6 }
    }),
    fish('penguinsprat', 'Penguin Sprat', 'penguins', 'torpedo', {
      alsoIn: ['islet', 'shallows'], planets: [4],
      note: 'A shiny little silver fish that swarms the water round Penguin Isle in huge numbers - ' +
            'which is exactly why the penguins live there.',
      backColor: C(0.60, 0.68, 0.76), bellyColor: C(0.96, 0.97, 0.98), finColor: C(0.70, 0.76, 0.82),
      eyeColor: C(0.05, 0.05, 0.07),
      maxHealth: 3, schoolSize: 10, groups: 2.5, altitude: 2, cruiseSpeed: 1.6, sprintSpeed: 4.2, wagRate: 9,
      shape: { length: 0.1, height: 0.18, width: 0.06, noseSharpness: 0.4, tailFork: 0.45,
               dorsalFin: 0.08, sideFin: 0.08, eyeSize: 0.07 }
    }),
    fish('palelantern', 'Pale Lanternfish', 'farkelp', 'torpedo', {
      alsoIn: ['kelp', 'kings'], planets: [4], glow: 0.5,
      note: 'A small grey fish with a row of glowing green dots down each side. In the gloom of the ' +
            'Pale Forest a shoal of them looks like the lit windows of a passing train.',
      backColor: C(0.46, 0.50, 0.54), bellyColor: C(0.78, 0.82, 0.84), finColor: C(0.40, 0.44, 0.48),
      spotColor: C(0.50, 1.0, 0.66), eyeColor: C(0.40, 0.90, 0.60),
      schoolSize: 6, groups: 2.5, altitude: 4, cruiseSpeed: 1.1, wagRate: 6,
      shape: { length: 0.14, height: 0.2, width: 0.08, noseSharpness: 0.3, tailFork: 0.3,
               dorsalFin: 0.1, sideFin: 0.1, spots: 10, spotSize: 0.03, eyeSize: 0.08 }
    }),

    // --- Frostmere, third batch -----------------------------------------------------
    fish('icewing', 'Icewing Flyingfish', 'shallows', 'arrow', {
      alsoIn: ['meadow', 'islet'], planets: [4],
      note: 'A silver-blue fish with huge clear side fins like wings of ice. Frightened, it shoots up and ' +
            'glides over the surface for metres before splashing back down.',
      backColor: C(0.46, 0.66, 0.92), bellyColor: C(0.94, 0.97, 1.0), finColor: C(0.80, 0.92, 1.0),
      glider: true,
      maxHealth: 6, schoolSize: 5, groups: 2, altitude: 40, cruiseSpeed: 1.8, sprintSpeed: 5.5, wagRate: 8,
      shape: { length: 0.24, height: 0.18, width: 0.07, dorsalFin: 0.1, ventralFin: 0.08, sideFin: 0.42, tailFork: 0.5 }
    }),
    fish('snowmullet', 'Snow Mullet', 'meadow', 'torpedo', {
      alsoIn: ['shallows', 'kelp'], planets: [4],
      note: 'A chubby grey-white mullet that grubs about in the snowy mud with its soft lips, leaving ' +
            'little puffs of white behind it.',
      backColor: C(0.70, 0.74, 0.78), bellyColor: C(0.96, 0.96, 0.96), finColor: C(0.60, 0.64, 0.70),
      eyeColor: C(0.80, 0.60, 0.20),
      maxHealth: 12, schoolSize: 4, groups: 1.8, altitude: 1.2, cruiseSpeed: 0.9, wagRate: 5,
      shape: { length: 0.38, height: 0.22, width: 0.14, noseSharpness: 0.15, tailFork: 0.25,
               dorsalFin: 0.1, ventralFin: 0.06, sideFin: 0.1, eyeSize: 0.05 }
    }),
    fish('frostboxer', 'Frost Boxfish', 'coral', 'boxy', {
      alsoIn: ['coldreef', 'crystal'], planets: [4], armor: 0.5,
      note: 'A little cube of a fish, pale lilac with white hexagons all over like frost on a window. ' +
            'It paddles about with its tiny fins and is far too hard-shelled for anything to bother eating.',
      backColor: C(0.80, 0.72, 0.96), bellyColor: C(0.96, 0.94, 1.0), finColor: C(0.70, 0.60, 0.96),
      spotColor: C(1.0, 1.0, 1.0), eyeColor: C(0.10, 0.06, 0.16),
      maxHealth: 30, schoolSize: 2, groups: 1.8, altitude: 2, cruiseSpeed: 0.6, wagRate: 5,
      shape: { length: 0.2, height: 0.26, width: 0.2, crossSection: 6, noseSharpness: 0.2, tailFork: 0,
               tailHeight: 0.16, dorsalFin: 0.05, sideFin: 0.08, spots: 22, spotSize: 0.035, eyeSize: 0.08, radialSegments: 8 }
    }),
    fish('glacierskate', 'Glacier Skate', 'boulders', 'ray', {
      alsoIn: ['kings', 'plateau'], planets: [4],
      note: 'A blue-grey skate with a pattern of pale rings on its back, like ice on a frozen pond, that ' +
            'flaps slowly over the Iceberg Slope.',
      backColor: C(0.36, 0.50, 0.62), bellyColor: C(0.94, 0.96, 0.98), finColor: C(0.30, 0.44, 0.56),
      spotColor: C(0.80, 0.90, 1.0), eyeColor: C(0.05, 0.06, 0.08),
      maxHealth: 40, cruiseSpeed: 1.0, sprintSpeed: 3, schoolSize: 1, groups: 1.8, altitude: 1.5, wagRate: 1.6,
      shape: { length: 0.9, height: 0.06, width: 0.75, spots: 14, spotSize: 0.05, eyeSize: 0.03 }
    }),
    fish('auroraseahorse', 'Aurora Seahorse', 'kelp', 'seahorse', {
      alsoIn: ['farkelp', 'coldreef'], planets: [4], glow: 0.5,
      note: 'A tiny seahorse that glows in slow waves of green and violet, like the aurora. It hangs on to ' +
            'the icekelp with its tail and hardly ever lets go.',
      backColor: C(0.40, 0.96, 0.70), bellyColor: C(0.80, 0.60, 1.0), finColor: C(0.66, 0.56, 1.0),
      eyeColor: C(0.10, 0.10, 0.20),
      schoolSize: 1, groups: 1.8, altitude: 2, cruiseSpeed: 0.3, wagRate: 4,
      shape: { length: 0.12, belly: 1.1, snout: 0.12, spots: 8, eyeSize: 0.035 }
    }),
    fish('frostkillifish', 'Frost Killifish', 'tentacles', 'torpedo', {
      alsoIn: ['crystal', 'vents'], planets: [4],
      note: 'A small turquoise fish with red speckles that can live in the coldest water there is - it ' +
            'even makes its own antifreeze, so its blood never ices up.',
      backColor: C(0.24, 0.74, 0.76), bellyColor: C(0.80, 0.96, 0.94), finColor: C(0.90, 0.36, 0.30),
      spotColor: C(0.96, 0.30, 0.26), eyeColor: C(0.06, 0.06, 0.06),
      maxHealth: 4, schoolSize: 5, groups: 2, altitude: 2, cruiseSpeed: 1.3, wagRate: 7,
      shape: { length: 0.12, height: 0.22, width: 0.08, noseSharpness: 0.3, tailFork: 0, spots: 14, spotSize: 0.02,
               dorsalFin: 0.12, sideFin: 0.1, eyeSize: 0.07 }
    }),
    fish('polarsquid', 'Polar Firefly Squid', 'trench', 'squid', {
      alsoIn: ['abyss', 'kings'], planets: [4], glow: 0.7,
      note: 'A finger-sized squid speckled all over with tiny blue lights. In the dark of the Frozen ' +
            'Trench a swarm of them looks like a sky full of stars.',
      backColor: C(0.30, 0.42, 0.70), bellyColor: C(0.60, 0.80, 1.0), finColor: C(0.40, 0.60, 1.0),
      spotColor: C(0.50, 0.80, 1.0), eyeColor: C(0.20, 0.40, 0.80),
      maxHealth: 5, schoolSize: 6, groups: 1.8, altitude: 5, cruiseSpeed: 0.9, wagRate: 4,
      shape: { length: 0.12, width: 0.06, mantle: 0.45, fins: 0.18, eyeSize: 0.3, spots: 16 }
    }),
    fish('snowmoth', 'Snow Moth Fish', 'plateau', 'disc', {
      alsoIn: ['meadow', 'penguins'], planets: [4],
      note: 'A flat, fluttery white fish with soft grey-brown markings, like a moth. It drifts over the ' +
            'snow plateau in loose clouds, flapping its big side fins.',
      backColor: C(0.92, 0.90, 0.86), bellyColor: C(1.0, 1.0, 0.98), finColor: C(0.70, 0.64, 0.56),
      spotColor: C(0.56, 0.50, 0.44), eyeColor: C(0.05, 0.05, 0.05),
      schoolSize: 4, groups: 1.8, altitude: 2.5, cruiseSpeed: 0.8, wagRate: 4,
      shape: { length: 0.2, height: 0.4, width: 0.05, bellyPosition: 0.5, noseSharpness: 0.5, tailFork: 0.2,
               sideFin: 0.24, spots: 10, spotSize: 0.04, eyeSize: 0.06 }
    }),

    // --- The Last World -------------------------------------------------------------
    //
    // Its own animals. Everything else in its sea is the ordinary fish of
    // Staqrust, Vireth and Frostmere, each on its own side of the planet.
    fish('gigantaur', 'Gigantaur Purpleback Leviathan', 'abyss', 'whale', {
      planets: [5], leviathan: true, tooStrong: true, markerColor: '#b46cff', onlyIfHit: true, ignoresScrap: true,
      armor: 0.4, armorNote: 'The knife skids off the Gigantaur\'s purple plates',
      note: 'The biggest and strongest animal anywhere: a gentle giant forty metres long, with a deep purple ' +
            'back studded with glowing violet knobs. Little Purpleback Sprats live in its wake. It drifts ' +
            'between all three sides of the planet and is peaceful - kind of. Hit it once and it will turn ' +
            'round and come for you. Scan it, leave it alone.',
      diet: 'whale',
      backColor: C(0.30, 0.12, 0.46), bellyColor: C(0.82, 0.74, 0.94), finColor: C(0.40, 0.18, 0.60),
      eyeColor: C(0.90, 0.70, 1.0), glow: 0.3,
      maxHealth: 9000, cruiseSpeed: 1.5, sprintSpeed: 6, turnRate: 2.2,
      senseRadius: 90, biteDamage: 65, biteInterval: 3.6,
      schoolSize: 1, groups: 0, altitude: 24, wagRate: 0.5,
      drops: { titanium: [18, 26], gold: [10, 14], tooth: [10, 14], diamond: [3, 5] },
      shape: { length: 40, height: 0.2, width: 0.18, bellyPosition: 0.30, noseSharpness: 0.1,
               crossSection: 2.2, tailHeight: 0.28, tailSweep: 0.22, tailFork: 0.55,
               dorsalFin: 0.07, ventralFin: 0.04, sideFin: 0.16,
               eyeSize: 0.014, eyePosition: 0.19, eyeHeight: 0.05, eyeRing: true,
               mouthLine: 0.012, jawLength: 0.17, jawTeeth: false,
               knobs: 200, knobSize: 3.4, knobColor: [0.78, 0.46, 1.0],
               spineSegments: 28, radialSegments: 12 }
    }),
    fish('magmawalker', 'Magmawalker', 'islet', 'lizard', {
      planets: [5], diet: 'carnivore', groups: 0,
      note: 'Half Walkingcarni, half Lava Lizard: the long jaw and lazy walk of one and the black, lava-cracked ' +
            'hide of the other, glowing orange along every crack. It walks the island of The Last World, takes ' +
            'the odd fish out of the shallows and ignores divers - until one cuts it.',
      backColor: C(0.14, 0.10, 0.08), bellyColor: C(0.50, 0.26, 0.12), finColor: C(0.86, 0.34, 0.08),
      eyeColor: C(1.0, 0.80, 0.16), spotColor: C(1.0, 0.50, 0.10), glow: 0.3,
      maxHealth: 180, cruiseSpeed: 1.7, sprintSpeed: 5.6, turnRate: 2.0,
      senseRadius: 28, biteDamage: 16, biteInterval: 2.6,
      schoolSize: 1, altitude: 0.6, wagRate: 2.3,
      drops: { tooth: [2, 4], emberite: [1, 2], titanium: [1, 2] },
      shape: { length: 2.1, height: 0.23, width: 0.29, bellyPosition: 0.46,
               noseSharpness: 0.36, crossSection: 4.5, tailHeight: 0.07,
               tailSweep: 0.62, tailFork: 0, dorsalFin: 0, ventralFin: 0,
               sideFin: 0, eyeSize: 0.04, eyeRing: true, eyePosition: 0.11,
               mouthLine: 0.014, jawLength: 0.22, backSpikes: 10, spots: 20, spotSize: 0.035,
               legPairs: 2, legScale: 0.30, croc: true, spineSegments: 16, radialSegments: 10 }
    }),
    fish('greemerfin', 'Greemer Fin', 'shallows', 'torpedo', {
      alsoIn: ['islet', 'kelp', 'plateau'], planets: [5], glow: 0.5,
      note: 'The Last World\'s own glimmer: small, quick and bright green, flashing like a handful of emeralds ' +
            'every time the school turns. You find them on every side of the planet.',
      backColor: C(0.20, 0.82, 0.36), bellyColor: C(0.86, 1.0, 0.80), finColor: C(0.70, 1.0, 0.40),
      spotColor: C(0.80, 1.0, 0.70),
      schoolSize: 10, groups: 5,
      shape: { length: 0.26, height: 0.26, width: 0.11, noseSharpness: 0.55, tailFork: 0.55, stripes: 4, sideFin: 0.11 }
    }),
    // Crosses: where two planets' fish met at a border and mixed.
    fish('thawglimmer', 'Thaw Glimmer', 'crystal', 'torpedo', {
      alsoIn: ['shallows', 'vents'], planets: [5], glow: 0.55,
      note: 'A Frost Glimmer crossed with a fire fish: icy blue at the head, fading to ember orange at the tail. ' +
            'It lives where the hot side meets the cold.',
      backColor: C(0.46, 0.74, 1.0), bellyColor: C(1.0, 0.80, 0.60), finColor: C(1.0, 0.50, 0.20),
      spotColor: C(1.0, 0.70, 0.40), eyeColor: C(0.10, 0.20, 0.40),
      schoolSize: 7, groups: 2.5, altitude: 3, cruiseSpeed: 1.3, wagRate: 7,
      shape: { length: 0.18, height: 0.22, width: 0.08, noseSharpness: 0.35, tailFork: 0.4,
               dorsalFin: 0.12, sideFin: 0.12, spots: 14, spotSize: 0.02, eyeSize: 0.07 }
    }),
    fish('cinderfrost', 'Cinderfrost', 'vents', 'torpedo', {
      alsoIn: ['trench', 'boulders'], planets: [5], glow: 0.45,
      note: 'Half Cinderfish, half Frostling: a grey fish with glowing red spots down one side and pale blue ' +
            'ones down the other. Nobody knows which it prefers, least of all the fish.',
      backColor: C(0.30, 0.32, 0.38), bellyColor: C(0.70, 0.74, 0.82), finColor: C(0.60, 0.40, 0.70),
      spotColor: C(0.80, 0.50, 1.0), eyeColor: C(1.0, 0.70, 0.30),
      maxHealth: 14, schoolSize: 3, groups: 2.2, altitude: 1.5, cruiseSpeed: 1.0, wagRate: 5,
      shape: { length: 0.42, height: 0.22, width: 0.12, noseSharpness: 0.3, tailFork: 0.1,
               dorsalFin: 0.12, ventralFin: 0.06, sideFin: 0.1, spots: 18, spotSize: 0.03, eyeSize: 0.05 }
    }),
    fish('twinflameseahorse', 'Twinflame Seahorse', 'kelp', 'seahorse', {
      alsoIn: ['coldreef', 'coral'], planets: [5], glow: 0.45,
      note: 'A seahorse crossed from a hot one and a cold one: orange with icy white spots, holding on to the ' +
            'kelp with a curly blue tail.',
      backColor: C(1.0, 0.50, 0.20), bellyColor: C(0.70, 0.86, 1.0), finColor: C(0.50, 0.76, 1.0),
      eyeColor: C(0.10, 0.10, 0.20),
      schoolSize: 1, groups: 2, altitude: 2, cruiseSpeed: 0.3, wagRate: 4,
      shape: { length: 0.13, belly: 1.1, snout: 0.12, spots: 10, eyeSize: 0.035 }
    }),
    fish('steamskate', 'Steamfrost Skate', 'boulders', 'ray', {
      alsoIn: ['plateau', 'kings'], planets: [5],
      note: 'A Glacier Skate crossed with a hot-water ray: a broad pale wing speckled with orange. It flaps ' +
            'over the slopes on both the hot side and the cold.',
      backColor: C(0.50, 0.46, 0.50), bellyColor: C(0.96, 0.92, 0.90), finColor: C(0.60, 0.40, 0.36),
      spotColor: C(1.0, 0.56, 0.26), eyeColor: C(0.05, 0.06, 0.08),
      maxHealth: 40, cruiseSpeed: 1.0, sprintSpeed: 3, schoolSize: 1, groups: 1.8, altitude: 1.5, wagRate: 1.6,
      shape: { length: 0.95, height: 0.06, width: 0.78, spots: 16, spotSize: 0.05, eyeSize: 0.03 }
    }),
    fish('threeworldtetra', 'Three-World Tetra', 'coral', 'torpedo', {
      alsoIn: ['shallows', 'meadow'], planets: [5], glow: 0.3,
      note: 'A tiny fish with three stripes: green for the normal side, orange for the hot side and blue for ' +
            'the cold. It turns up everywhere on The Last World, in big nervous schools.',
      backColor: C(0.30, 0.70, 0.40), bellyColor: C(0.70, 0.86, 1.0), finColor: C(1.0, 0.56, 0.20),
      schoolSize: 12, groups: 3,
      shape: { length: 0.12, height: 0.22, width: 0.06, noseSharpness: 0.5, tailFork: 0.5, stripes: 3, boldStripes: true, sideFin: 0.1 }
    }),
    // And fish found nowhere else at all.
    fish('purplesprat', 'Purpleback Sprat', 'abyss', 'torpedo', {
      alsoIn: ['plateau', 'trench'], planets: [5], glow: 0.35,
      note: 'A small violet fish that follows the Gigantaur about in clouds, eating whatever it stirs up. ' +
            'Where there are a lot of them, the Gigantaur is not far away.',
      backColor: C(0.42, 0.22, 0.62), bellyColor: C(0.86, 0.80, 0.96), finColor: C(0.66, 0.40, 0.90),
      schoolSize: 12, groups: 2.5, altitude: 8, cruiseSpeed: 1.6,
      shape: { length: 0.16, height: 0.2, width: 0.07, noseSharpness: 0.6, tailFork: 0.6, sideFin: 0.1 }
    }),
    fish('prismpomfret', 'Prism Pomfret', 'plateau', 'disc', {
      alsoIn: ['coral', 'boulders'], planets: [5],
      note: 'A round flat fish whose scales split the light like a prism: turn it and it goes red, green, ' +
            'then violet.',
      backColor: C(0.60, 0.50, 0.86), bellyColor: C(0.90, 0.96, 0.86), finColor: C(0.96, 0.60, 0.40),
      eyeColor: C(0.06, 0.06, 0.08),
      schoolSize: 5, groups: 2, altitude: 3, cruiseSpeed: 1.1, wagRate: 6,
      shape: { length: 0.24, height: 0.52, width: 0.06, bellyPosition: 0.5, noseSharpness: 0.4, tailFork: 0.4, stripes: 5, eyeSize: 0.07 }
    }),
    fish('dusktriangle', 'Dusk Dartfish', 'coral', 'triangle', {
      alsoIn: ['shallows', 'kelp'], planets: [5],
      note: 'A flat, sharp little fish coloured like the sky at dusk: pink on the point, deep violet at the ' +
            'back edge. Schools of them flick about like thrown darts.',
      backColor: C(0.56, 0.26, 0.66), bellyColor: C(1.0, 0.70, 0.78), finColor: C(1.0, 0.56, 0.66),
      schoolSize: 6, groups: 2.2,
      shape: { length: 0.3, height: 0.4, width: 0.07, noseSharpness: 0.9, crossSection: 3.2, bellyPosition: 0.82, tailSweep: 0.18, tailFork: 0.2, dorsalFin: 0, ventralFin: 0, sideFin: 0.08, eyeSize: 0.05 }
    }),
    fish('twilightsquid', 'Twilight Squid', 'trench', 'squid', {
      alsoIn: ['abyss', 'crystal'], planets: [5], glow: 0.7,
      note: 'A little squid that glows green, orange and blue in turn, flashing the colours of the three ' +
            'sides of its planet at anything that gets close.',
      backColor: C(0.40, 0.30, 0.66), bellyColor: C(0.70, 0.90, 0.80), finColor: C(1.0, 0.60, 0.30),
      spotColor: C(0.50, 1.0, 0.70), eyeColor: C(0.30, 0.20, 0.60),
      maxHealth: 6, schoolSize: 5, groups: 1.8, altitude: 5, cruiseSpeed: 0.9, wagRate: 4,
      shape: { length: 0.16, width: 0.07, mantle: 0.45, fins: 0.2, eyeSize: 0.28, spots: 18 }
    }),
    fish('sunshellbox', 'Sunshell Boxfish', 'coral', 'boxy', {
      alsoIn: ['coldreef', 'shallows'], planets: [5], armor: 0.5,
      note: 'A golden box of a fish with a pattern of little suns on its shell. Nothing bothers eating it - the ' +
            'shell is far too hard.',
      backColor: C(0.96, 0.74, 0.20), bellyColor: C(1.0, 0.94, 0.70), finColor: C(0.96, 0.52, 0.16),
      schoolSize: 2, groups: 2,
      shape: { length: 0.36, height: 0.32, width: 0.26, backSpikes: 3, tailFork: 0.1, sideFin: 0.12, spots: 10, spotSize: 0.04 }
    }),
    fish('glassneedle', 'Glass Needlefish', 'shallows', 'arrow', {
      alsoIn: ['islet', 'meadow'], planets: [5], translucent: true,
      note: 'Long, thin and almost completely see-through, with a beak like a needle. You see its spine and ' +
            'its eyes and not much else.',
      backColor: C(0.70, 0.90, 0.86), bellyColor: C(0.94, 1.0, 0.98), finColor: C(0.70, 0.96, 0.90),
      schoolSize: 5, groups: 2, altitude: 2, cruiseSpeed: 2.0, sprintSpeed: 6,
      shape: { length: 0.5, height: 0.07, width: 0.05, noseSharpness: 0.95, tailFork: 0.4, dorsalFin: 0.06, sideFin: 0.06, eyeSize: 0.04 }
    }),
    fish('frostfireshrimp', 'Frostfire Shrimp', 'vents', 'shrimp', {
      alsoIn: ['crystal', 'coldreef'], planets: [5], glow: 0.4,
      note: 'A shrimp that is orange at the front and ice blue at the back. Big clouds of them swirl over the ' +
            'vents on the border between the hot and cold sides.',
      backColor: C(1.0, 0.56, 0.30), bellyColor: C(0.76, 0.90, 1.0), finColor: C(0.50, 0.76, 1.0),
      cruiseSpeed: 0.8, sprintSpeed: 2.2, schoolSize: 10, groups: 2.5, altitude: 2,
      shape: { length: 0.1, height: 0.12, width: 0.1, antennae: 0.6, legPairs: 4, tailFork: 0, dorsalFin: 0, eyeSize: 0.07 }
    }),
    fish('ashribbon', 'Ash Ribbon Eel', 'boulders', 'eel', {
      alsoIn: ['trench', 'kings'], planets: [5],
      note: 'A long grey eel speckled white like ash, with a thin violet fin all along its back. It weaves ' +
            'between the rocks and never seems to hurry.',
      backColor: C(0.40, 0.40, 0.44), bellyColor: C(0.80, 0.80, 0.84), finColor: C(0.60, 0.40, 0.80),
      spotColor: C(0.92, 0.92, 0.94),
      maxHealth: 20, schoolSize: 1, groups: 1.6, altitude: 1, cruiseSpeed: 0.9, wagRate: 3,
      shape: { length: 1.1, height: 0.07, width: 0.06, dorsalFin: 0.05, spots: 16, spotSize: 0.02, spineSegments: 18 }
    }),
    fish('mossgillbream', 'Mossgill Bream', 'kelp', 'disc', {
      alsoIn: ['farkelp', 'plateau'], planets: [5],
      note: 'A deep-bodied olive fish with bright green gills that look like moss. It picks at the kelp in ' +
            'slow little groups.',
      backColor: C(0.40, 0.46, 0.24), bellyColor: C(0.84, 0.86, 0.66), finColor: C(0.30, 0.70, 0.30),
      schoolSize: 4, groups: 2, altitude: 3, cruiseSpeed: 1.0, wagRate: 5,
      shape: { length: 0.34, height: 0.44, width: 0.09, bellyPosition: 0.5, noseSharpness: 0.35, tailFork: 0.3, eyeSize: 0.06 }
    }),
    fish('starspeckgrouper', 'Starspeck Grouper', 'boulders', 'torpedo', {
      alsoIn: ['coral', 'kings'], planets: [5],
      note: 'A big, slow, heavy fish, dark blue and covered in tiny white specks like a night sky. It hangs ' +
            'by the rocks and stares at you.',
      backColor: C(0.12, 0.16, 0.36), bellyColor: C(0.50, 0.56, 0.74), finColor: C(0.16, 0.22, 0.46),
      spotColor: C(1.0, 1.0, 1.0), eyeColor: C(0.90, 0.80, 0.30),
      maxHealth: 40, schoolSize: 1, groups: 1.6, altitude: 1.5, cruiseSpeed: 0.7, wagRate: 3,
      shape: { length: 0.9, height: 0.32, width: 0.2, noseSharpness: 0.2, tailFork: 0.05, dorsalFin: 0.14,
               ventralFin: 0.06, sideFin: 0.12, spots: 40, spotSize: 0.012, eyeSize: 0.04, mouthLine: 0.02 }
    }),
    fish('duskmackerel', 'Duskfin Mackerel', 'farkelp', 'arrow', {
      alsoIn: ['kelp', 'abyss'], planets: [5],
      note: 'A fast silver fish with violet fins, always on the move in long streaming schools.',
      backColor: C(0.40, 0.46, 0.60), bellyColor: C(0.92, 0.94, 0.96), finColor: C(0.56, 0.30, 0.80),
      schoolSize: 9, groups: 2.5, altitude: 5, cruiseSpeed: 2.4, sprintSpeed: 6.5,
      shape: { length: 0.42, height: 0.16, width: 0.08, noseSharpness: 0.8, tailFork: 0.8, stripes: 6, dorsalFin: 0.12, sideFin: 0.1 }
    }),
    fish('rosepuffer', 'Rose Puffer', 'meadow', 'boxy', {
      alsoIn: ['coral', 'shallows'], planets: [5],
      note: 'A pink, round, spotty puffer that swells up into a prickly ball when it is frightened. ' +
            'Do not eat it.',
      backColor: C(0.96, 0.56, 0.66), bellyColor: C(1.0, 0.90, 0.92), finColor: C(0.96, 0.40, 0.56),
      spotColor: C(0.60, 0.20, 0.36),
      schoolSize: 2, groups: 1.8, altitude: 1.5, cruiseSpeed: 0.7,
      shape: { length: 0.3, height: 0.3, width: 0.26, backSpikes: 8, tailFork: 0.1, sideFin: 0.12, spots: 14, spotSize: 0.03 }
    }),
    fish('lanternbream', 'Last Lanternfish', 'abyss', 'torpedo', {
      alsoIn: ['trench', 'crystal'], planets: [5], glow: 0.8,
      note: 'A small dark fish with a row of lights down each side - green on some, orange on others, blue on ' +
            'the rest. Shoals of them light up the deep water on every side of the planet.',
      backColor: C(0.10, 0.12, 0.18), bellyColor: C(0.30, 0.34, 0.40), finColor: C(0.20, 0.24, 0.30),
      spotColor: C(0.50, 1.0, 0.70), eyeColor: C(0.70, 0.90, 1.0),
      schoolSize: 8, groups: 2.2, altitude: 6, cruiseSpeed: 1.2,
      shape: { length: 0.18, height: 0.18, width: 0.07, noseSharpness: 0.4, tailFork: 0.4, spots: 12, spotSize: 0.025, eyeSize: 0.08 }
    }),
    fish('gardenwrasse', 'Garden Wrasse', 'plateau', 'torpedo', {
      alsoIn: ['meadow', 'coral'], planets: [5],
      note: 'A bright little wrasse in every colour at once - yellow head, green body, blue tail - that ' +
            'picks the parasites off bigger fish.',
      backColor: C(0.30, 0.80, 0.40), bellyColor: C(1.0, 0.92, 0.40), finColor: C(0.30, 0.50, 1.0),
      schoolSize: 3, groups: 2.2, altitude: 2,
      shape: { length: 0.22, height: 0.18, width: 0.07, noseSharpness: 0.5, tailFork: 0.1, stripes: 2, sideFin: 0.1 }
    }),

    // --- More fish for the emptier seas: Earth, Vireth, Frostmere and The Last World ---
    fish('atlcod', 'Atlantic Cod', 'plateau', 'torpedo', {
      alsoIn: ['boulders',  'kelp'], planets: [3],
      note: "A big brown-spotted cod with a little whisker on its chin. People have eaten so many that the fisherman is surprised to see one.",
      backColor: C(0.46, 0.44, 0.30), bellyColor: C(0.90, 0.88, 0.80), finColor: C(0.40, 0.38, 0.26),
      maxHealth: 18, schoolSize: 5, groups: 2.5, altitude: 2, cruiseSpeed: 1.1,
      shape: { length: 0.6, height: 0.2, width: 0.12, noseSharpness: 0.3, tailFork: 0.05, dorsalFin: 0.14, sideFin: 0.1, spots: 30, spotSize: 0.015 }
    }),
    fish('mackerel', 'Mackerel', 'shallows', 'arrow', {
      alsoIn: ['plateau',  'kelp'], planets: [3],
      note: "Fast, silver-bellied, with wavy dark stripes on a green-blue back. Big shoals of them flash past the pier.",
      backColor: C(0.20, 0.46, 0.42), bellyColor: C(0.92, 0.94, 0.94), finColor: C(0.30, 0.40, 0.40),
      schoolSize: 12, groups: 3, altitude: 4, cruiseSpeed: 2.2, sprintSpeed: 6,
      shape: { length: 0.36, height: 0.15, width: 0.08, noseSharpness: 0.8, tailFork: 0.8, stripes: 10, boldStripes: true, dorsalFin: 0.1, sideFin: 0.1 }
    }),
    fish('sardine', 'Sardine', 'shallows', 'torpedo', {
      alsoIn: ['plateau',  'coral'], planets: [3],
      note: "A tiny silver fish that lives in enormous shoals. When something hunts them they ball up into one big shining swirl.",
      backColor: C(0.30, 0.48, 0.62), bellyColor: C(0.94, 0.96, 0.98), finColor: C(0.70, 0.80, 0.86),
      schoolSize: 16, groups: 3, altitude: 4, cruiseSpeed: 1.8,
      shape: { length: 0.14, height: 0.2, width: 0.06, noseSharpness: 0.6, tailFork: 0.6, sideFin: 0.08 }
    }),
    fish('sergeantmajor', 'Sergeant Major', 'coral', 'torpedo', {
      alsoIn: ['shallows'], planets: [3],
      note: "A little yellow-and-white fish with five black stripes, like a soldier's sleeve. It guards its patch of reef very bravely.",
      backColor: C(0.90, 0.86, 0.30), bellyColor: C(0.96, 0.96, 0.90), finColor: C(0.10, 0.10, 0.10),
      schoolSize: 2, groups: 3, altitude: 1, cruiseSpeed: 0.8,
      shape: { length: 0.14, height: 0.3, width: 0.08, noseSharpness: 0.2, tailFork: 0.3, stripes: 5, boldStripes: true, sideFin: 0.12 }
    }),
    fish('bluetang', 'Blue Tang', 'coral', 'disc', {
      alsoIn: ['shallows'], planets: [3],
      note: "Royal blue with a black squiggle along its side and a yellow tail. Very friendly and very forgetful.",
      backColor: C(0.12, 0.30, 0.86), bellyColor: C(0.30, 0.50, 1.00), finColor: C(1.00, 0.86, 0.10),
      schoolSize: 4, groups: 2.5, altitude: 2, cruiseSpeed: 1.1,
      shape: { length: 0.24, height: 0.46, width: 0.07, bellyPosition: 0.5, noseSharpness: 0.4, tailFork: 0.2, eyeSize: 0.06 }
    }),
    fish('parrotfish', 'Parrotfish', 'coral', 'torpedo', {
      alsoIn: ['boulders'], planets: [3],
      note: "Green-blue and pink, with a beak made of fused teeth. It bites bits off the coral and turns them into white sand.",
      backColor: C(0.20, 0.76, 0.66), bellyColor: C(0.60, 0.92, 0.80), finColor: C(0.90, 0.40, 0.70),
      maxHealth: 20, schoolSize: 3, groups: 2, altitude: 1.5, cruiseSpeed: 1,
      shape: { length: 0.5, height: 0.28, width: 0.14, noseSharpness: 0.15, tailFork: 0.3, dorsalFin: 0.12, sideFin: 0.1, eyeSize: 0.05 }
    }),
    fish('barracuda', 'Barracuda', 'plateau', 'arrow', {
      alsoIn: ['coral',  'shallows'], planets: [3],
      note: "Long, silver and full of teeth, with a mean underbite. It looks dangerous and it hangs about staring at you, but it leaves divers alone.",
      backColor: C(0.36, 0.42, 0.46), bellyColor: C(0.88, 0.90, 0.90), finColor: C(0.30, 0.34, 0.36),
      diet: 'grazer', maxHealth: 26, schoolSize: 3, groups: 1.6, altitude: 4, cruiseSpeed: 1.6, sprintSpeed: 8,
      shape: { length: 1.1, height: 0.12, width: 0.08, noseSharpness: 0.95, tailFork: 0.6, dorsalFin: 0.08, sideFin: 0.06, spots: 12, spotSize: 0.02 }
    }),
    fish('flounder', 'Flounder', 'shallows', 'ray', {
      alsoIn: ['plateau'], planets: [3],
      note: "A flat fish that lies on the sand and changes colour to match it. Both its eyes are on the same side of its head.",
      backColor: C(0.56, 0.48, 0.36), bellyColor: C(0.96, 0.94, 0.90), finColor: C(0.50, 0.42, 0.30),
      maxHealth: 16, schoolSize: 1, groups: 2, altitude: 0.3, cruiseSpeed: 0.6,
      shape: { length: 0.4, height: 0.05, width: 0.34, spots: 20, spotSize: 0.04, eyeSize: 0.03 }
    }),
    fish('lionfish', 'Lionfish', 'coral', 'torpedo', {
      alsoIn: ['boulders'], planets: [3],
      note: "Red and white stripes and a mane of long spiny fins like a lion. Pretty to look at - the spines sting.",
      backColor: C(0.80, 0.30, 0.20), bellyColor: C(0.98, 0.90, 0.84), finColor: C(0.90, 0.40, 0.30),
      maxHealth: 14, schoolSize: 1, groups: 2, altitude: 1.5, cruiseSpeed: 0.6,
      shape: { length: 0.32, height: 0.3, width: 0.1, noseSharpness: 0.3, tailFork: 0, stripes: 9, boldStripes: true, dorsalFin: 0.3, sideFin: 0.3, backSpikes: 9 }
    }),
    fish('moray', 'Green Moray', 'boulders', 'eel', {
      alsoIn: ['coral'], planets: [3],
      note: "A thick green eel that lives in a hole in the rocks with its mouth open. It is not angry - it breathes that way.",
      backColor: C(0.24, 0.42, 0.18), bellyColor: C(0.40, 0.56, 0.26), finColor: C(0.22, 0.38, 0.16),
      maxHealth: 30, schoolSize: 1, groups: 1.6, altitude: 0.8, cruiseSpeed: 0.6, wagRate: 3,
      shape: { length: 1.4, height: 0.09, width: 0.08, dorsalFin: 0.05, spineSegments: 18 }
    }),
    fish('seabream', 'Sea Bream', 'kelp', 'disc', {
      alsoIn: ['plateau'], planets: [3],
      note: "A deep, silver, thin-striped bream that picks round the kelp in little groups. The fisherman's favourite.",
      backColor: C(0.70, 0.72, 0.76), bellyColor: C(0.94, 0.94, 0.96), finColor: C(0.60, 0.62, 0.66),
      schoolSize: 5, groups: 2.5, altitude: 3, cruiseSpeed: 1,
      shape: { length: 0.3, height: 0.4, width: 0.08, bellyPosition: 0.5, noseSharpness: 0.35, tailFork: 0.4, stripes: 6, eyeSize: 0.06 }
    }),
    fish('yellowtang', 'Yellow Tang', 'coral', 'disc', {
      alsoIn: ['shallows'], planets: [3],
      note: "Bright lemon yellow all over. Shoals of them glow against the reef.",
      backColor: C(1.00, 0.86, 0.10), bellyColor: C(1.00, 0.94, 0.40), finColor: C(1.00, 0.80, 0.10),
      schoolSize: 5, groups: 2.5, altitude: 2, cruiseSpeed: 1,
      shape: { length: 0.2, height: 0.48, width: 0.06, bellyPosition: 0.5, noseSharpness: 0.5, tailFork: 0.1, eyeSize: 0.06 }
    }),
    fish('earthseahorse', 'Spotted Seahorse', 'kelp', 'seahorse', {
      alsoIn: ['coral'], planets: [3],
      note: "A little golden seahorse with brown spots that holds on to the kelp with its tail. The father carries the eggs.",
      backColor: C(0.90, 0.70, 0.30), bellyColor: C(0.96, 0.86, 0.60), finColor: C(0.90, 0.70, 0.40),
      schoolSize: 1, groups: 2, altitude: 1.5, cruiseSpeed: 0.3, wagRate: 4,
      shape: { length: 0.12, belly: 1.1, snout: 0.12, spots: 10, eyeSize: 0.035 }
    }),
    fish('mantaray', 'Manta Ray', 'plateau', 'ray', {
      alsoIn: ['boulders',  'abyss'], planets: [3],
      note: "A huge black-and-white ray, wider than a car, that flies slowly through the water eating plankton. Completely harmless.",
      backColor: C(0.12, 0.14, 0.18), bellyColor: C(0.94, 0.94, 0.94), finColor: C(0.10, 0.12, 0.16),
      maxHealth: 120, schoolSize: 1, groups: 0.8, altitude: 6, cruiseSpeed: 1.2, sprintSpeed: 3, wagRate: 1,
      shape: { length: 2.2, height: 0.06, width: 2.4, eyeSize: 0.02 }
    }),
    fish('ashsardine', 'Ash Sardine', 'shallows', 'torpedo', {
      alsoIn: ['plateau',  'coral'], planets: [2],
      note: "A little grey fish dusted with ash, in huge shoals that drift over the Ember Flats like smoke.",
      backColor: C(0.36, 0.34, 0.32), bellyColor: C(0.80, 0.70, 0.60), finColor: C(0.90, 0.40, 0.16),
      schoolSize: 14, groups: 3, altitude: 4, cruiseSpeed: 1.8,
      shape: { length: 0.14, height: 0.2, width: 0.06, noseSharpness: 0.6, tailFork: 0.6, sideFin: 0.08 }
    }),
    fish('magmatang', 'Magma Tang', 'coral', 'disc', {
      alsoIn: ['shallows',  'vents'], planets: [2],
      note: "Deep red with a glowing orange edge, like a coal you have just blown on.",
      backColor: C(0.86, 0.20, 0.06), bellyColor: C(1.00, 0.60, 0.20), finColor: C(1.00, 0.84, 0.20),
      glow: 0.35, schoolSize: 4, groups: 2.5, altitude: 2,
      shape: { length: 0.22, height: 0.46, width: 0.06, bellyPosition: 0.5, noseSharpness: 0.4, tailFork: 0.2, eyeSize: 0.06 }
    }),
    fish('sulphurgoby', 'Sulphur Goby', 'crystal', 'torpedo', {
      alsoIn: ['meadow',  'coldreef'], planets: [2],
      note: "A bright yellow goby that sits on the sulphur rocks and blends in perfectly - until it hops.",
      backColor: C(0.90, 0.80, 0.16), bellyColor: C(1.00, 0.96, 0.60), finColor: C(0.80, 0.60, 0.10),
      schoolSize: 2, groups: 2.5, altitude: 0.6, cruiseSpeed: 0.7,
      shape: { length: 0.12, height: 0.18, width: 0.08, noseSharpness: 0.2, tailFork: 0, sideFin: 0.12, eyeSize: 0.07 }
    }),
    fish('scorchray', 'Scorch Ray', 'plateau', 'ray', {
      alsoIn: ['boulders',  'kings'], planets: [2],
      note: "A black ray with glowing orange spots that flaps low over the Ash Plateau, stirring up ash as it goes.",
      backColor: C(0.20, 0.10, 0.08), bellyColor: C(0.80, 0.50, 0.30), finColor: C(0.30, 0.12, 0.08),
      spotColor: C(1.0, 0.50, 0.10), glow: 0.3, maxHealth: 40, schoolSize: 1, groups: 1.8, altitude: 1.2, cruiseSpeed: 1, wagRate: 1.6,
      shape: { length: 0.9, height: 0.06, width: 0.8, spots: 16, spotSize: 0.05, eyeSize: 0.03 }
    }),
    fish('cinderseahorse', 'Cinder Seahorse', 'kelp', 'seahorse', {
      alsoIn: ['farkelp'], planets: [2],
      note: "A black seahorse with glowing orange rings, curled round a scorchweed stalk.",
      backColor: C(0.30, 0.12, 0.08), bellyColor: C(1.00, 0.50, 0.16), finColor: C(1.00, 0.40, 0.10),
      glow: 0.4, schoolSize: 1, groups: 2, altitude: 1.5, cruiseSpeed: 0.3, wagRate: 4,
      shape: { length: 0.12, belly: 1.1, snout: 0.12, spots: 8, eyeSize: 0.035 }
    }),
    fish('flarebarracuda', 'Flare Barracuda', 'farkelp', 'arrow', {
      alsoIn: ['plateau'], planets: [2],
      note: "A long orange barracuda with a jaw full of teeth. Fast, nosy and - luckily - only interested in smaller fish.",
      backColor: C(0.60, 0.24, 0.10), bellyColor: C(1.00, 0.80, 0.60), finColor: C(1.00, 0.40, 0.10),
      maxHealth: 24, schoolSize: 3, groups: 1.6, altitude: 4, cruiseSpeed: 1.6, sprintSpeed: 8,
      shape: { length: 1.0, height: 0.12, width: 0.08, noseSharpness: 0.95, tailFork: 0.6, dorsalFin: 0.08, sideFin: 0.06, stripes: 8 }
    }),
    fish('emberbox', 'Ember Boxfish', 'coral', 'boxy', {
      alsoIn: ['vents'], planets: [2],
      note: "A black box of a fish with glowing spots, armoured like cooled lava.",
      backColor: C(0.30, 0.14, 0.10), bellyColor: C(0.70, 0.40, 0.24), finColor: C(1.00, 0.50, 0.10),
      spotColor: C(1.0, 0.56, 0.12), glow: 0.4, armor: 0.5, schoolSize: 2, groups: 2,
      shape: { length: 0.34, height: 0.3, width: 0.26, backSpikes: 3, tailFork: 0.1, sideFin: 0.12, spots: 12, spotSize: 0.04 }
    }),
    fish('lavamoray', 'Lava Moray', 'boulders', 'eel', {
      alsoIn: ['vents',  'trench'], planets: [2],
      note: "A fat black eel speckled with glowing orange, living in cracks on the Slag Slope.",
      backColor: C(0.14, 0.08, 0.06), bellyColor: C(0.40, 0.16, 0.08), finColor: C(1.00, 0.40, 0.10),
      spotColor: C(1.0, 0.50, 0.10), glow: 0.3, maxHealth: 30, schoolSize: 1, groups: 1.6, altitude: 0.8, cruiseSpeed: 0.6, wagRate: 3,
      shape: { length: 1.4, height: 0.09, width: 0.08, dorsalFin: 0.05, spots: 20, spotSize: 0.02, spineSegments: 18 }
    }),
    fish('smokesquid', 'Smoke Squid', 'trench', 'squid', {
      alsoIn: ['abyss'], planets: [2],
      note: "A grey squid that squirts black ink like a puff of smoke when it is scared.",
      backColor: C(0.30, 0.26, 0.24), bellyColor: C(0.60, 0.50, 0.46), finColor: C(0.90, 0.40, 0.20),
      spotColor: C(1.0, 0.50, 0.20), glow: 0.5, maxHealth: 6, schoolSize: 5, groups: 1.8, altitude: 5, cruiseSpeed: 0.9, wagRate: 4,
      shape: { length: 0.16, width: 0.07, mantle: 0.45, fins: 0.2, eyeSize: 0.28, spots: 14 }
    }),
    fish('sunwrasse', 'Sun Wrasse', 'meadow', 'torpedo', {
      alsoIn: ['shallows',  'coral'], planets: [2],
      note: "A golden wrasse that picks parasites off the bigger fish of the Saffron Meadow.",
      backColor: C(1.00, 0.70, 0.10), bellyColor: C(1.00, 0.90, 0.50), finColor: C(1.00, 0.40, 0.10),
      schoolSize: 3, groups: 2.2, altitude: 2,
      shape: { length: 0.2, height: 0.18, width: 0.07, noseSharpness: 0.5, tailFork: 0.1, stripes: 2, sideFin: 0.1 }
    }),
    fish('arcticchar', 'Arctic Char', 'plateau', 'torpedo', {
      alsoIn: ['boulders',  'kings'], planets: [4],
      note: "A pale blue-grey cod whose blood has its own antifreeze. Shoals of them cruise over the snow.",
      backColor: C(0.60, 0.68, 0.76), bellyColor: C(0.94, 0.96, 0.98), finColor: C(0.50, 0.60, 0.70),
      maxHealth: 18, schoolSize: 5, groups: 2.5, altitude: 2, cruiseSpeed: 1,
      shape: { length: 0.55, height: 0.2, width: 0.12, noseSharpness: 0.3, tailFork: 0.05, dorsalFin: 0.14, sideFin: 0.1, spots: 26, spotSize: 0.015 }
    }),
    fish('frostsardine', 'Frost Sardine', 'shallows', 'torpedo', {
      alsoIn: ['plateau',  'meadow'], planets: [4],
      note: "Tiny, icy blue and silver, in huge shoals that turn all at once like a flock of birds.",
      backColor: C(0.50, 0.70, 0.90), bellyColor: C(0.96, 0.98, 1.00), finColor: C(0.80, 0.90, 1.00),
      schoolSize: 16, groups: 3, altitude: 4, cruiseSpeed: 1.8,
      shape: { length: 0.14, height: 0.2, width: 0.06, noseSharpness: 0.6, tailFork: 0.6, sideFin: 0.08 }
    }),
    fish('snowray', 'Snowflake Ray', 'plateau', 'ray', {
      alsoIn: ['meadow',  'shallows'], planets: [4],
      note: "A white ray patterned with pale blue snowflakes. On the Snow Plateau you only see it when it moves.",
      backColor: C(0.86, 0.90, 0.96), bellyColor: C(1.00, 1.00, 1.00), finColor: C(0.70, 0.80, 0.90),
      spotColor: C(0.60, 0.80, 1.0), maxHealth: 40, schoolSize: 1, groups: 1.8, altitude: 1, cruiseSpeed: 1, wagRate: 1.6,
      shape: { length: 0.8, height: 0.06, width: 0.72, spots: 20, spotSize: 0.04, eyeSize: 0.03 }
    }),
    fish('glaciertang', 'Glacier Tang', 'coral', 'disc', {
      alsoIn: ['coldreef'], planets: [4],
      note: "A sky-blue tang with a white tail, bright against the Rime Reef.",
      backColor: C(0.40, 0.70, 0.96), bellyColor: C(0.86, 0.96, 1.00), finColor: C(0.90, 0.96, 1.00),
      schoolSize: 4, groups: 2.5, altitude: 2,
      shape: { length: 0.22, height: 0.46, width: 0.06, bellyPosition: 0.5, noseSharpness: 0.4, tailFork: 0.2, eyeSize: 0.06 }
    }),
    fish('icemoray', 'Ice Moray', 'boulders', 'eel', {
      alsoIn: ['crystal',  'trench'], planets: [4],
      note: "A pale moray that lives in holes in the icebergs, with only its head poking out.",
      backColor: C(0.70, 0.80, 0.88), bellyColor: C(0.90, 0.94, 0.98), finColor: C(0.50, 0.70, 0.90),
      maxHealth: 30, schoolSize: 1, groups: 1.6, altitude: 0.8, cruiseSpeed: 0.6, wagRate: 3,
      shape: { length: 1.3, height: 0.09, width: 0.08, dorsalFin: 0.05, spineSegments: 18 }
    }),
    fish('frostseahorse', 'Rime Seahorse', 'coral', 'seahorse', {
      alsoIn: ['coldreef'], planets: [4],
      note: "A white seahorse covered in little ice-crystal spikes, like a twig after a frost.",
      backColor: C(0.86, 0.92, 1.00), bellyColor: C(0.70, 0.86, 1.00), finColor: C(0.60, 0.80, 1.00),
      schoolSize: 1, groups: 2, altitude: 1.5, cruiseSpeed: 0.3, wagRate: 4,
      shape: { length: 0.12, belly: 1.1, snout: 0.12, spots: 6, eyeSize: 0.035 }
    }),
    fish('lightswrasse', 'Northern Lights Wrasse', 'meadow', 'torpedo', {
      alsoIn: ['kelp',  'coldreef'], planets: [4],
      note: "Green fading to violet like the northern lights. It cleans the bigger fish of the Snow Meadow.",
      backColor: C(0.30, 0.90, 0.70), bellyColor: C(0.70, 0.60, 1.00), finColor: C(0.80, 0.50, 1.00),
      glow: 0.4, schoolSize: 3, groups: 2.2, altitude: 2,
      shape: { length: 0.2, height: 0.18, width: 0.07, noseSharpness: 0.5, tailFork: 0.1, stripes: 3, sideFin: 0.1 }
    }),
    fish('polarlantern', 'Polar Lanternfish', 'abyss', 'torpedo', {
      alsoIn: ['trench',  'kings'], planets: [4],
      note: "A small dark fish with rows of blue lights along its sides, glittering through the deep Polar Plain.",
      backColor: C(0.10, 0.14, 0.20), bellyColor: C(0.30, 0.36, 0.44), finColor: C(0.20, 0.26, 0.32),
      spotColor: C(0.50, 0.80, 1.0), glow: 0.8, schoolSize: 8, groups: 2.2, altitude: 6, cruiseSpeed: 1.2,
      shape: { length: 0.16, height: 0.18, width: 0.07, noseSharpness: 0.4, tailFork: 0.4, spots: 12, spotSize: 0.025, eyeSize: 0.08 }
    }),
    fish('lastcod', 'Banded Cod', 'plateau', 'torpedo', {
      alsoIn: ['boulders'], planets: [5],
      note: "A chunky cod with three bands - green, orange and blue. It swims from side to side of the planet without caring which.",
      backColor: C(0.40, 0.50, 0.30), bellyColor: C(0.90, 0.90, 0.80), finColor: C(0.30, 0.50, 0.80),
      maxHealth: 18, schoolSize: 5, groups: 2.5, altitude: 2,
      shape: { length: 0.55, height: 0.2, width: 0.12, noseSharpness: 0.3, tailFork: 0.05, dorsalFin: 0.14, sideFin: 0.1, stripes: 3, boldStripes: true }
    }),
    fish('lastsardine', 'Rainbow Sardine', 'shallows', 'torpedo', {
      alsoIn: ['plateau',  'coral'], planets: [5],
      note: "Tiny and silver, but the light turns every shoal into a rainbow as it wheels.",
      backColor: C(0.50, 0.60, 0.80), bellyColor: C(0.96, 0.96, 0.98), finColor: C(1.00, 0.50, 0.70),
      schoolSize: 16, groups: 3, altitude: 4, cruiseSpeed: 1.8,
      shape: { length: 0.14, height: 0.2, width: 0.06, noseSharpness: 0.6, tailFork: 0.6, sideFin: 0.08, stripes: 4 }
    }),
    fish('violetray', 'Violet Ray', 'plateau', 'ray', {
      alsoIn: ['abyss',  'boulders'], planets: [5],
      note: "A deep violet ray with pale spots, the same colour as the Gigantaur. Some people think they are related.",
      backColor: C(0.40, 0.20, 0.60), bellyColor: C(0.90, 0.86, 0.96), finColor: C(0.50, 0.30, 0.70),
      spotColor: C(0.90, 0.70, 1.0), glow: 0.3, maxHealth: 40, schoolSize: 1, groups: 1.8, altitude: 2, cruiseSpeed: 1, wagRate: 1.6,
      shape: { length: 1.0, height: 0.06, width: 0.9, spots: 16, spotSize: 0.05, eyeSize: 0.03 }
    }),
    fish('emberfrosttang', 'Emberfrost Tang', 'coral', 'disc', {
      alsoIn: ['coldreef',  'vents'], planets: [5],
      note: "Half orange, half ice blue, split right down the middle. A cross of a hot-side tang and a cold-side one.",
      backColor: C(1.00, 0.50, 0.20), bellyColor: C(0.80, 0.90, 1.00), finColor: C(0.50, 0.80, 1.00),
      glow: 0.3, schoolSize: 4, groups: 2.5, altitude: 2,
      shape: { length: 0.22, height: 0.46, width: 0.06, bellyPosition: 0.5, noseSharpness: 0.4, tailFork: 0.2, eyeSize: 0.06 }
    }),
    fish('borderwrasse', 'Border Wrasse', 'meadow', 'torpedo', {
      alsoIn: ['kelp',  'coral'], planets: [5],
      note: "A little wrasse that only lives where two sides of the planet meet, cleaning fish from both.",
      backColor: C(0.60, 0.80, 0.30), bellyColor: C(1.00, 0.90, 0.60), finColor: C(0.40, 0.60, 1.00),
      schoolSize: 3, groups: 2.2, altitude: 2,
      shape: { length: 0.2, height: 0.18, width: 0.07, noseSharpness: 0.5, tailFork: 0.1, stripes: 2, sideFin: 0.1 }
    }),
    fish('stormmoray', 'Stormcloud Moray', 'boulders', 'eel', {
      alsoIn: ['trench'], planets: [5],
      note: "A storm-grey moray with violet fins and white specks, hiding in the rocks on all three sides.",
      backColor: C(0.30, 0.30, 0.40), bellyColor: C(0.60, 0.60, 0.70), finColor: C(0.60, 0.40, 0.90),
      spotColor: C(0.80, 0.80, 1.0), maxHealth: 30, schoolSize: 1, groups: 1.6, altitude: 0.8, cruiseSpeed: 0.6, wagRate: 3,
      shape: { length: 1.4, height: 0.09, width: 0.08, dorsalFin: 0.05, spots: 18, spotSize: 0.02, spineSegments: 18 }
    }),
    fish('mixseahorse', 'Patchwork Seahorse', 'kelp', 'seahorse', {
      alsoIn: ['coral',  'meadow'], planets: [5],
      note: "A seahorse in patches of green, orange and blue, as if it could not decide which side it came from.",
      backColor: C(0.40, 0.80, 0.40), bellyColor: C(1.00, 0.60, 0.30), finColor: C(0.50, 0.70, 1.00),
      schoolSize: 1, groups: 2, altitude: 1.5, cruiseSpeed: 0.3, wagRate: 4,
      shape: { length: 0.12, belly: 1.1, snout: 0.12, spots: 12, eyeSize: 0.035 }
    }),
    fish('prismsquid', 'Prism Squid', 'trench', 'squid', {
      alsoIn: ['abyss',  'crystal'], planets: [5],
      note: "A see-through squid that splits light into rainbows as it pulses through the deep.",
      backColor: C(0.70, 0.70, 0.90), bellyColor: C(0.90, 0.90, 1.00), finColor: C(0.90, 0.60, 1.00),
      spotColor: C(1.0, 0.80, 1.0), glow: 0.6, maxHealth: 6, schoolSize: 5, groups: 1.8, altitude: 5, cruiseSpeed: 0.9, wagRate: 4,
      shape: { length: 0.18, width: 0.08, mantle: 0.45, fins: 0.2, eyeSize: 0.28, spots: 16 }
    }),
    fish('glowbox', 'Glowbox', 'coral', 'boxy', {
      alsoIn: ['shallows',  'crystal'], planets: [5],
      note: "A little green box of a fish that glows like a nightlight.",
      backColor: C(0.30, 0.90, 0.60), bellyColor: C(0.80, 1.00, 0.90), finColor: C(0.40, 1.00, 0.70),
      glow: 0.6, armor: 0.5, schoolSize: 2, groups: 2,
      shape: { length: 0.3, height: 0.28, width: 0.24, backSpikes: 3, tailFork: 0.1, sideFin: 0.12, spots: 8, spotSize: 0.04 }
    }),
    fish('lastbarracuda', 'Twinfang Barracuda', 'farkelp', 'arrow', {
      alsoIn: ['plateau',  'abyss'], planets: [5],
      note: "A purple barracuda with two long fangs sticking out. All teeth, no manners - but it only eats sprats.",
      backColor: C(0.40, 0.30, 0.60), bellyColor: C(0.90, 0.90, 0.96), finColor: C(0.60, 0.40, 0.90),
      maxHealth: 24, schoolSize: 3, groups: 1.6, altitude: 4, cruiseSpeed: 1.6, sprintSpeed: 8,
      shape: { length: 1.0, height: 0.12, width: 0.08, noseSharpness: 0.95, tailFork: 0.6, dorsalFin: 0.08, sideFin: 0.06, stripes: 6 }
    }),
    fish('starflounder', 'Star Flounder', 'shallows', 'ray', {
      alsoIn: ['plateau',  'meadow'], planets: [5],
      note: "A flat fish with golden star-shaped spots that lies on the sand and copies its colour.",
      backColor: C(0.50, 0.46, 0.60), bellyColor: C(0.96, 0.94, 0.98), finColor: C(0.50, 0.40, 0.70),
      spotColor: C(1.0, 0.90, 0.40), maxHealth: 16, schoolSize: 1, groups: 2, altitude: 0.3, cruiseSpeed: 0.6,
      shape: { length: 0.4, height: 0.05, width: 0.34, spots: 14, spotSize: 0.04, eyeSize: 0.03 }
    }),
    fish('lastmanta', 'Dusk Manta', 'abyss', 'ray', {
      alsoIn: ['plateau',  'trench'], planets: [5],
      note: "A huge dark-violet manta that glides between the sides of the planet, as gentle as the Gigantaur.",
      backColor: C(0.20, 0.10, 0.30), bellyColor: C(0.90, 0.80, 0.96), finColor: C(0.20, 0.10, 0.30),
      glow: 0.2, maxHealth: 120, schoolSize: 1, groups: 0.8, altitude: 6, cruiseSpeed: 1.2, sprintSpeed: 3, wagRate: 1,
      shape: { length: 2.2, height: 0.06, width: 2.4, eyeSize: 0.02 }
    }),

    // --- And a few more leviathans for the emptier seas -------------------------------
    fish('bluewhale', 'Blue Whale', 'abyss', 'whale', {
      planets: [3], leviathan: true, markerColor: '#7fb2ff', onlyIfHit: true, ignoresScrap: true,
      note: 'The biggest animal that has ever lived on Earth: twenty-four metres of blue-grey whale, mottled with ' +
            'pale spots, singing to other whales hundreds of kilometres away. It eats nothing bigger than a shrimp ' +
            'and ignores divers completely. Hit it, though, and it will turn on you.',
      diet: 'whale',
      backColor: C(0.30, 0.40, 0.52), bellyColor: C(0.80, 0.84, 0.88), finColor: C(0.26, 0.34, 0.46),
      spotColor: C(0.70, 0.76, 0.84), eyeColor: C(0.04, 0.04, 0.05),
      maxHealth: 4200, cruiseSpeed: 1.6, sprintSpeed: 5, turnRate: 2.2,
      senseRadius: 70, biteDamage: 40, biteInterval: 3.8,
      schoolSize: 1, groups: 0, altitude: 18, wagRate: 0.6,
      drops: { titanium: [8, 12], gold: [4, 6] },
      shape: { length: 24, height: 0.15, width: 0.15, bellyPosition: 0.30, noseSharpness: 0.12,
               crossSection: 2.2, tailHeight: 0.26, tailSweep: 0.22, tailFork: 0.5,
               dorsalFin: 0.03, ventralFin: 0.03, sideFin: 0.14, spots: 50, spotSize: 0.01,
               eyeSize: 0.012, eyePosition: 0.2, eyeHeight: 0.05, mouthLine: 0.012, jawLength: 0.17, jawTeeth: false,
               spineSegments: 28, radialSegments: 12 }
    }),
    fish('spermwhale', 'Sperm Whale', 'trench', 'whale', {
      planets: [3], leviathan: true, markerColor: '#9a8f86', onlyIfHit: true, ignoresScrap: true,
      note: 'A dark grey whale with a huge square head, sixteen metres long, that dives into the deep trench to hunt ' +
            'giant squid. It has teeth, and it knows how to use them - but it leaves divers alone unless one hits it.',
      diet: 'whale',
      backColor: C(0.26, 0.26, 0.28), bellyColor: C(0.50, 0.50, 0.52), finColor: C(0.22, 0.22, 0.24),
      eyeColor: C(0.04, 0.04, 0.05),
      maxHealth: 3000, cruiseSpeed: 1.6, sprintSpeed: 5.4, turnRate: 2.2,
      senseRadius: 70, biteDamage: 42, biteInterval: 3.4,
      schoolSize: 1, groups: 0, altitude: 14, wagRate: 0.7,
      drops: { titanium: [6, 10], tooth: [6, 10] },
      shape: { length: 16, height: 0.2, width: 0.17, bellyPosition: 0.30, noseSharpness: 0.02, broadHead: true,
               crossSection: 2.6, tailHeight: 0.26, tailSweep: 0.24, tailFork: 0.5,
               dorsalFin: 0.03, ventralFin: 0.03, sideFin: 0.1,
               eyeSize: 0.012, eyePosition: 0.25, eyeHeight: 0.05, mouthLine: 0.012, jawLength: 0.2,
               spineSegments: 26, radialSegments: 12 }
    }),
    fish('cinderjaw', 'Cinderjaw Leviathan', 'abyss', 'whale', {
      planets: [2], leviathan: true, markerColor: '#ff3d1a', ignoresScrap: true,
      armor: 0.15, armorNote: 'The knife scrapes on the Cinderjaw\'s burnt crust',
      note: 'A fifteen-metre hunter of the Smoulder Plain: a black whale-shaped body crusted like burnt rock, with ' +
            'glowing red cracks and a jaw full of ember-coloured teeth. Unlike the Lavaback it does not wait to be ' +
            'hit. If it sees you, it comes.',
      diet: 'carnivore',
      backColor: C(0.12, 0.08, 0.07), bellyColor: C(0.40, 0.16, 0.08), finColor: C(0.70, 0.18, 0.06),
      spotColor: C(1.0, 0.30, 0.06), eyeColor: C(1.0, 0.50, 0.10), glow: 0.3,
      maxHealth: 2600, cruiseSpeed: 2, sprintSpeed: 6.6, turnRate: 2.2,
      senseRadius: 60, biteReach: 12, biteDamage: 32, biteInterval: 3.4,
      schoolSize: 1, groups: 0, altitude: 14, wagRate: 0.9,
      drops: { emberite: [6, 10], tooth: [6, 10], titanium: [4, 6] },
      shape: { length: 15, height: 0.18, width: 0.16, bellyPosition: 0.30, noseSharpness: 0.3,
               crossSection: 2.4, tailHeight: 0.26, tailSweep: 0.26, tailFork: 0.5,
               dorsalFin: 0.08, ventralFin: 0.04, sideFin: 0.14, spots: 40, spotSize: 0.012,
               eyeSize: 0.016, eyePosition: 0.18, eyeHeight: 0.05, eyeRing: true, mouthLine: 0.014, jawLength: 0.2,
               backSpikes: 12, spineSegments: 26, radialSegments: 12 }
    }),
    fish('glacierjaw', 'Glacierjaw Leviathan', 'trench', 'whale', {
      planets: [4], leviathan: true, markerColor: '#6fd8ff', ignoresScrap: true,
      armor: 0.15, armorNote: 'The knife chips the Glacierjaw\'s ice',
      note: 'A pale, fourteen-metre hunter of the Frozen Trench, with a jaw like a broken glacier and a row of ice ' +
            'spikes down its back. It comes up out of the dark for anything that swims over the trench - you included.',
      diet: 'carnivore',
      backColor: C(0.60, 0.74, 0.86), bellyColor: C(0.92, 0.96, 1.0), finColor: C(0.46, 0.62, 0.78),
      eyeColor: C(0.20, 0.60, 1.0), glow: 0.3,
      maxHealth: 2500, cruiseSpeed: 2, sprintSpeed: 6.6, turnRate: 2.2,
      senseRadius: 60, biteReach: 12, biteDamage: 32, biteInterval: 3.4,
      schoolSize: 1, groups: 0, altitude: 12, wagRate: 0.9,
      drops: { titanium: [6, 10], tooth: [6, 10], quartz: [4, 6] },
      shape: { length: 14, height: 0.18, width: 0.16, bellyPosition: 0.30, noseSharpness: 0.35,
               crossSection: 2.4, tailHeight: 0.26, tailSweep: 0.26, tailFork: 0.5,
               dorsalFin: 0.08, ventralFin: 0.04, sideFin: 0.14,
               eyeSize: 0.016, eyePosition: 0.18, eyeHeight: 0.05, eyeRing: true, mouthLine: 0.014, jawLength: 0.22,
               backSpikes: 14, knobs: 40, knobSize: 1.2, knobColor: [0.86, 0.96, 1.0],
               spineSegments: 26, radialSegments: 12 }
    }),
    fish('emberfrostlev', 'Emberfrost Leviathan', 'abyss', 'whale', {
      planets: [5], leviathan: true, markerColor: '#ff8a5c', ignoresScrap: true,
      armor: 0.2, armorNote: 'The knife bounces off the Emberfrost\'s crust',
      note: 'A hunter born on the border of fire and ice: sixteen metres long, its front half black and glowing ' +
            'orange, its back half white with ice. It patrols the deep where the hot and cold sides meet and attacks ' +
            'anything it sees. Nothing like the Gigantaur.',
      diet: 'carnivore',
      backColor: C(0.30, 0.20, 0.24), bellyColor: C(0.86, 0.90, 0.96), finColor: C(0.60, 0.80, 1.0),
      spotColor: C(1.0, 0.46, 0.10), eyeColor: C(1.0, 0.60, 0.20), glow: 0.3,
      maxHealth: 3000, cruiseSpeed: 2, sprintSpeed: 6.8, turnRate: 2.2,
      senseRadius: 60, biteReach: 12, biteDamage: 35, biteInterval: 3.4,
      schoolSize: 1, groups: 0, altitude: 14, wagRate: 0.9,
      drops: { emberite: [4, 6], quartz: [4, 6], tooth: [6, 10] },
      shape: { length: 16, height: 0.18, width: 0.16, bellyPosition: 0.30, noseSharpness: 0.3,
               crossSection: 2.4, tailHeight: 0.26, tailSweep: 0.26, tailFork: 0.5,
               dorsalFin: 0.08, ventralFin: 0.04, sideFin: 0.14, spots: 30, spotSize: 0.014,
               eyeSize: 0.016, eyePosition: 0.18, eyeHeight: 0.05, eyeRing: true, mouthLine: 0.014, jawLength: 0.2,
               backSpikes: 12, knobs: 40, knobSize: 1.2, knobColor: [0.86, 0.96, 1.0],
               spineSegments: 26, radialSegments: 12 }
    }),
    fish('prismback', 'Prismback Leviathan', 'plateau', 'whale', {
      planets: [5], leviathan: true, markerColor: '#d9b8ff', onlyIfHit: true, ignoresScrap: true,
      note: 'A twelve-metre whale with a back of clear crystal plates that split the light into rainbows. It floats ' +
            'over the plateau with schools of little fish in its shadow and minds its own business - unless you hit it.',
      diet: 'whale',
      backColor: C(0.70, 0.66, 0.86), bellyColor: C(0.96, 0.94, 1.0), finColor: C(0.80, 0.70, 1.0),
      eyeColor: C(0.30, 0.20, 0.50), glow: 0.3,
      maxHealth: 2200, cruiseSpeed: 1.5, sprintSpeed: 5, turnRate: 2.2,
      senseRadius: 60, biteDamage: 24, biteInterval: 3.6,
      schoolSize: 1, groups: 0, altitude: 14, wagRate: 0.7,
      drops: { quartz: [6, 10], gold: [3, 5] },
      shape: { length: 12, height: 0.19, width: 0.17, bellyPosition: 0.30, noseSharpness: 0.12,
               crossSection: 2.2, tailHeight: 0.26, tailSweep: 0.24, tailFork: 0.5,
               dorsalFin: 0.06, ventralFin: 0.04, sideFin: 0.15,
               eyeSize: 0.018, eyePosition: 0.19, eyeHeight: 0.05, eyeRing: true, mouthLine: 0.012, jawLength: 0.17, jawTeeth: false,
               knobs: 60, knobSize: 1.4, knobColor: [0.90, 0.80, 1.0],
               spineSegments: 24, radialSegments: 12 }
    }),


    // --- Yet more fish, on every planet ---
    fish('rustgoby', 'Rust Goby', 'shallows', 'torpedo', {
      alsoIn: ['coral'], planets: [1],
      note: "A little rust-coloured goby that sits on old bits of wreck, perfectly matched to the corrosion.",
      backColor: C(0.62, 0.34, 0.18), bellyColor: C(0.90, 0.76, 0.60), finColor: C(0.70, 0.40, 0.20),
      schoolSize: 2, groups: 2.5, altitude: 0.6, cruiseSpeed: 0.7,
      shape: { length: 0.12, height: 0.18, width: 0.08, noseSharpness: 0.2, tailFork: 0, sideFin: 0.12, spots: 10, spotSize: 0.03, eyeSize: 0.07 }
    }),
    fish('boltfish', 'Boltfish', 'plateau', 'arrow', {
      alsoIn: ['kelp',  'shallows'], planets: [1],
      note: "A steel-grey fish with a yellow zigzag down each side. Schools of them shoot past like sparks.",
      backColor: C(0.50, 0.56, 0.62), bellyColor: C(0.90, 0.92, 0.94), finColor: C(0.96, 0.80, 0.20),
      schoolSize: 8, groups: 2.5, altitude: 4, cruiseSpeed: 2.4, sprintSpeed: 7,
      shape: { length: 0.3, height: 0.12, width: 0.06, noseSharpness: 0.9, tailFork: 0.8, stripes: 2, boldStripes: true, sideFin: 0.08 }
    }),
    fish('kelpbream', 'Kelp Bream', 'kelp', 'disc', {
      alsoIn: ['farkelp'], planets: [1],
      note: "An olive bream striped like the kelp it hides in. Nibbles the fronds all day.",
      backColor: C(0.36, 0.46, 0.20), bellyColor: C(0.80, 0.84, 0.60), finColor: C(0.50, 0.60, 0.24),
      schoolSize: 4, groups: 2.5, altitude: 3, cruiseSpeed: 1,
      shape: { length: 0.3, height: 0.42, width: 0.08, bellyPosition: 0.5, noseSharpness: 0.35, tailFork: 0.3, stripes: 4, eyeSize: 0.06 }
    }),
    fish('copperpuffer', 'Copper Puffer', 'coral', 'boxy', {
      alsoIn: ['boulders'], planets: [1],
      note: "A round puffer the colour of an old copper pipe, with green patches like verdigris.",
      backColor: C(0.76, 0.44, 0.24), bellyColor: C(0.96, 0.84, 0.70), finColor: C(0.80, 0.50, 0.26),
      spotColor: C(0.30, 0.56, 0.46), schoolSize: 2, groups: 1.8, altitude: 1.5, cruiseSpeed: 0.7,
      shape: { length: 0.3, height: 0.3, width: 0.26, backSpikes: 8, tailFork: 0.1, sideFin: 0.12, spots: 14, spotSize: 0.03 }
    }),
    fish('wreckray', 'Wreck Ray', 'boulders', 'ray', {
      alsoIn: ['kings',  'plateau'], planets: [1],
      note: "A dark ray with rusty spots that lies flat on old hull plates. It looks like a bit of the wreck until it flaps away.",
      backColor: C(0.34, 0.30, 0.26), bellyColor: C(0.86, 0.84, 0.80), finColor: C(0.30, 0.26, 0.22),
      spotColor: C(0.70, 0.44, 0.24), maxHealth: 40, schoolSize: 1, groups: 1.8, altitude: 1, cruiseSpeed: 1, wagRate: 1.6,
      shape: { length: 0.9, height: 0.06, width: 0.8, spots: 18, spotSize: 0.05, eyeSize: 0.03 }
    }),
    fish('scrapseahorse', 'Scrap Seahorse', 'kelp', 'seahorse', {
      alsoIn: ['coral'], planets: [1],
      note: "A grey seahorse with bumpy plates like rivets. It curls its tail round bits of scrap instead of kelp.",
      backColor: C(0.56, 0.58, 0.60), bellyColor: C(0.80, 0.80, 0.80), finColor: C(0.70, 0.50, 0.30),
      schoolSize: 1, groups: 2, altitude: 1.5, cruiseSpeed: 0.3, wagRate: 4,
      shape: { length: 0.12, belly: 1.1, snout: 0.12, spots: 8, eyeSize: 0.035 }
    }),
    fish('crystalsquid', 'Crystal Squid', 'crystal', 'squid', {
      alsoIn: ['trench'], planets: [1],
      note: "A see-through squid that glitters like the crystals of the caverns it lives in.",
      backColor: C(0.60, 0.80, 0.90), bellyColor: C(0.90, 0.96, 1.00), finColor: C(0.70, 0.90, 1.00),
      spotColor: C(0.80, 1.0, 1.0), glow: 0.6, maxHealth: 6, schoolSize: 5, groups: 1.8, altitude: 4, cruiseSpeed: 0.9, wagRate: 4,
      shape: { length: 0.16, width: 0.07, mantle: 0.45, fins: 0.2, eyeSize: 0.28, spots: 14 }
    }),
    fish('lampjaw', 'Lampjaw', 'abyss', 'torpedo', {
      alsoIn: ['trench'], planets: [1],
      note: "A black fish with a huge mouth and a row of glowing green dots along its jaw. It hangs in the dark and waits.",
      backColor: C(0.10, 0.10, 0.14), bellyColor: C(0.26, 0.26, 0.30), finColor: C(0.14, 0.14, 0.18),
      spotColor: C(0.60, 1.0, 0.80), glow: 0.7, maxHealth: 18, schoolSize: 1, groups: 1.6, altitude: 2, cruiseSpeed: 0.6,
      shape: { length: 0.4, height: 0.3, width: 0.2, noseSharpness: 0.1, tailFork: 0.1, spots: 10, spotSize: 0.03, eyeSize: 0.04, mouthLine: 0.03 }
    }),
    fish('glowcoal', 'Glowcoal', 'vents', 'torpedo', {
      alsoIn: ['boulders'], planets: [2],
      note: "A little black fish that glows from inside like a coal. Shoals of them make the Boiling Field twinkle.",
      backColor: C(0.16, 0.10, 0.08), bellyColor: C(0.40, 0.20, 0.10), finColor: C(1.00, 0.40, 0.10),
      spotColor: C(1.0, 0.56, 0.12), glow: 0.6, schoolSize: 4, groups: 2.5, altitude: 2, cruiseSpeed: 1,
      shape: { length: 0.2, height: 0.22, width: 0.1, noseSharpness: 0.4, tailFork: 0.3, spots: 16, spotSize: 0.03, eyeSize: 0.06 }
    }),
    fish('cinderpuff', 'Cinder Puff', 'plateau', 'boxy', {
      alsoIn: ['shallows'], planets: [2],
      note: "A pale grey fish full of tiny holes like pumice stone. It floats so easily it hardly has to swim.",
      backColor: C(0.70, 0.66, 0.60), bellyColor: C(0.90, 0.86, 0.80), finColor: C(0.60, 0.56, 0.50),
      schoolSize: 3, groups: 2, altitude: 2, cruiseSpeed: 0.6,
      shape: { length: 0.32, height: 0.28, width: 0.24, tailFork: 0.1, sideFin: 0.12, spots: 30, spotSize: 0.015 }
    }),
    fish('flamewrasse', 'Flame Angelfish', 'coral', 'triangle', {
      alsoIn: ['meadow'], planets: [2],
      note: "A tall red-orange angelfish with yellow stripes, like a little flame flickering over the Magma Reef.",
      backColor: C(1.00, 0.30, 0.06), bellyColor: C(1.00, 0.70, 0.20), finColor: C(1.00, 0.86, 0.30),
      schoolSize: 3, groups: 2.2,
      shape: { length: 0.28, height: 0.44, width: 0.07, noseSharpness: 0.8, crossSection: 3.2, bellyPosition: 0.8, tailSweep: 0.18, tailFork: 0.2, dorsalFin: 0, ventralFin: 0, sideFin: 0.08, stripes: 3, eyeSize: 0.05 }
    }),
    fish('sootray', 'Soot Ray', 'abyss', 'ray', {
      alsoIn: ['trench',  'kings'], planets: [2],
      note: "A ray as black as soot that glides over the Smoulder Plain, leaving a little trail of ash behind it.",
      backColor: C(0.10, 0.08, 0.08), bellyColor: C(0.40, 0.30, 0.26), finColor: C(0.14, 0.10, 0.10),
      maxHealth: 40, schoolSize: 1, groups: 1.6, altitude: 1, cruiseSpeed: 1, wagRate: 1.6,
      shape: { length: 0.9, height: 0.06, width: 0.82, eyeSize: 0.03 }
    }),
    fish('sulphurshrimp', 'Sulphur Shrimp', 'crystal', 'shrimp', {
      alsoIn: ['vents'], planets: [2],
      note: "A bright yellow shrimp that swarms over the sulphur rocks in clouds.",
      backColor: C(0.96, 0.84, 0.20), bellyColor: C(1.00, 0.96, 0.60), finColor: C(0.90, 0.70, 0.10),
      glow: 0.3, cruiseSpeed: 0.8, sprintSpeed: 2.2, schoolSize: 10, groups: 2.5, altitude: 2,
      shape: { length: 0.09, height: 0.12, width: 0.1, antennae: 0.6, legPairs: 4, tailFork: 0, dorsalFin: 0, eyeSize: 0.07 }
    }),
    fish('emberneedle', 'Ember Needlefish', 'shallows', 'arrow', {
      alsoIn: ['farkelp'], planets: [2],
      note: "A long thin orange fish with a needle beak and a glowing tip, darting about the Ember Flats.",
      backColor: C(0.80, 0.40, 0.16), bellyColor: C(1.00, 0.80, 0.60), finColor: C(1.00, 0.50, 0.20),
      glow: 0.3, schoolSize: 5, groups: 2, altitude: 2, cruiseSpeed: 2, sprintSpeed: 6,
      shape: { length: 0.5, height: 0.07, width: 0.05, noseSharpness: 0.95, tailFork: 0.4, dorsalFin: 0.06, sideFin: 0.06, eyeSize: 0.04 }
    }),
    fish('smokeseahorse', 'Smoke Seahorse', 'plateau', 'seahorse', {
      alsoIn: ['boulders'], planets: [2],
      note: "A grey seahorse with orange fins, almost invisible against the ash.",
      backColor: C(0.50, 0.48, 0.46), bellyColor: C(0.70, 0.66, 0.62), finColor: C(0.90, 0.40, 0.16),
      schoolSize: 1, groups: 2, altitude: 1.5, cruiseSpeed: 0.3, wagRate: 4,
      shape: { length: 0.12, belly: 1.1, snout: 0.12, spots: 8, eyeSize: 0.035 }
    }),
    fish('lavagrouper', 'Lava Grouper', 'boulders', 'torpedo', {
      alsoIn: ['kings',  'coral'], planets: [2],
      note: "A big, heavy red-brown grouper speckled with glowing orange. It sulks by the rocks and stares.",
      backColor: C(0.30, 0.12, 0.08), bellyColor: C(0.70, 0.36, 0.20), finColor: C(0.50, 0.16, 0.08),
      spotColor: C(1.0, 0.50, 0.10), glow: 0.3, maxHealth: 40, schoolSize: 1, groups: 1.6, altitude: 1.5, cruiseSpeed: 0.7, wagRate: 3,
      shape: { length: 0.9, height: 0.32, width: 0.2, noseSharpness: 0.2, tailFork: 0.05, dorsalFin: 0.14, ventralFin: 0.06, sideFin: 0.12, spots: 40, spotSize: 0.012, eyeSize: 0.04, mouthLine: 0.02 }
    }),
    fish('snowgoby', 'Snow Goby', 'meadow', 'torpedo', {
      alsoIn: ['shallows'], planets: [4],
      note: "A tiny white goby that hops about the Snow Meadow. You see its black eyes before you see the rest of it.",
      backColor: C(0.90, 0.92, 0.96), bellyColor: C(1.00, 1.00, 1.00), finColor: C(0.70, 0.80, 0.90),
      schoolSize: 2, groups: 2.5, altitude: 0.6, cruiseSpeed: 0.7,
      shape: { length: 0.12, height: 0.18, width: 0.08, noseSharpness: 0.2, tailFork: 0, sideFin: 0.12, eyeSize: 0.07 }
    }),
    fish('icicleeel', 'Icicle Eel', 'tentacles', 'eel', {
      alsoIn: ['crystal'], planets: [4],
      note: "A thin, clear, pale-blue eel that hangs straight down among the icicles, pretending to be one.",
      backColor: C(0.80, 0.90, 1.00), bellyColor: C(0.94, 0.98, 1.00), finColor: C(0.60, 0.80, 1.00),
      glow: 0.3, maxHealth: 20, schoolSize: 1, groups: 1.8, altitude: 1, cruiseSpeed: 0.9, wagRate: 3,
      shape: { length: 1.0, height: 0.06, width: 0.05, dorsalFin: 0.05, spineSegments: 18 }
    }),
    fish('frostangel', 'Frost Angelfish', 'coral', 'triangle', {
      alsoIn: ['coldreef'], planets: [4],
      note: "A tall white angelfish with blue stripes, like a sliver of frosted glass.",
      backColor: C(0.80, 0.90, 1.00), bellyColor: C(0.96, 0.98, 1.00), finColor: C(0.50, 0.70, 1.00),
      schoolSize: 3, groups: 2.2,
      shape: { length: 0.28, height: 0.44, width: 0.07, noseSharpness: 0.8, crossSection: 3.2, bellyPosition: 0.8, tailSweep: 0.18, tailFork: 0.2, dorsalFin: 0, ventralFin: 0, sideFin: 0.08, stripes: 3, eyeSize: 0.05 }
    }),
    fish('blizzardbream', 'Blizzard Bream', 'plateau', 'disc', {
      alsoIn: ['kings'], planets: [4],
      note: "A silvery bream speckled with white like falling snow. Big groups of them drift over the plateau.",
      backColor: C(0.70, 0.76, 0.82), bellyColor: C(0.96, 0.98, 1.00), finColor: C(0.60, 0.70, 0.80),
      schoolSize: 5, groups: 2.5, altitude: 3, cruiseSpeed: 1,
      shape: { length: 0.3, height: 0.42, width: 0.08, bellyPosition: 0.5, noseSharpness: 0.35, tailFork: 0.3, spots: 20, spotSize: 0.015, eyeSize: 0.06 }
    }),
    fish('glacierpuffer', 'Glacier Puffer', 'boulders', 'boxy', {
      alsoIn: ['coral'], planets: [4],
      note: "A pale blue puffer that blows up into a spiky ball of ice when you get too close.",
      backColor: C(0.70, 0.84, 0.96), bellyColor: C(0.96, 0.98, 1.00), finColor: C(0.60, 0.80, 0.96),
      schoolSize: 2, groups: 1.8, altitude: 1.5, cruiseSpeed: 0.7,
      shape: { length: 0.3, height: 0.3, width: 0.26, backSpikes: 10, tailFork: 0.1, sideFin: 0.12 }
    }),
    fish('frostshrimp', 'Frost Shrimp', 'coldreef', 'shrimp', {
      alsoIn: ['crystal',  'tentacles'], planets: [4],
      note: "A see-through white shrimp in clouds over the Blue Reef. Only its eyes and a faint blue glow give it away.",
      backColor: C(0.80, 0.90, 1.00), bellyColor: C(0.96, 1.00, 1.00), finColor: C(0.70, 0.86, 1.00),
      glow: 0.25, cruiseSpeed: 0.8, sprintSpeed: 2.2, schoolSize: 10, groups: 2.5, altitude: 2,
      shape: { length: 0.09, height: 0.12, width: 0.1, antennae: 0.6, legPairs: 4, tailFork: 0, dorsalFin: 0, eyeSize: 0.07 }
    }),
    fish('auroraneedle', 'Aurora Needlefish', 'shallows', 'arrow', {
      alsoIn: ['meadow'], planets: [4],
      note: "A long thin fish that shimmers green and violet like the northern lights.",
      backColor: C(0.30, 0.90, 0.70), bellyColor: C(0.80, 0.90, 1.00), finColor: C(0.70, 0.50, 1.00),
      glow: 0.35, schoolSize: 5, groups: 2, altitude: 2, cruiseSpeed: 2, sprintSpeed: 6,
      shape: { length: 0.5, height: 0.07, width: 0.05, noseSharpness: 0.95, tailFork: 0.4, dorsalFin: 0.06, sideFin: 0.06, eyeSize: 0.04 }
    }),
    fish('polargrouper', 'Polar Grouper', 'boulders', 'torpedo', {
      alsoIn: ['kings',  'trench'], planets: [4],
      note: "A big slow blue-grey grouper covered in white flecks. It lives under the icebergs and barely moves.",
      backColor: C(0.40, 0.50, 0.60), bellyColor: C(0.80, 0.86, 0.92), finColor: C(0.36, 0.46, 0.56),
      spotColor: C(0.90, 0.96, 1.0), maxHealth: 40, schoolSize: 1, groups: 1.6, altitude: 1.5, cruiseSpeed: 0.7, wagRate: 3,
      shape: { length: 0.9, height: 0.32, width: 0.2, noseSharpness: 0.2, tailFork: 0.05, dorsalFin: 0.14, ventralFin: 0.06, sideFin: 0.12, spots: 40, spotSize: 0.012, eyeSize: 0.04, mouthLine: 0.02 }
    }),
    fish('triggerfish', 'Picasso Triggerfish', 'coral', 'disc', {
      alsoIn: ['shallows'], planets: [3],
      note: "A fish that looks painted by a child: beige, with black, blue and yellow stripes and a bright orange lip. It grunts when it is cross.",
      backColor: C(0.80, 0.76, 0.60), bellyColor: C(0.96, 0.94, 0.86), finColor: C(0.10, 0.10, 0.14),
      schoolSize: 1, groups: 2.2, altitude: 1.5, cruiseSpeed: 0.9,
      shape: { length: 0.24, height: 0.4, width: 0.08, bellyPosition: 0.5, noseSharpness: 0.5, tailFork: 0.1, stripes: 4, boldStripes: true, eyeSize: 0.06 }
    }),
    fish('herring', 'Herring', 'plateau', 'torpedo', {
      alsoIn: ['shallows',  'kelp'], planets: [3],
      note: "A blue-backed, silver-sided fish in shoals of thousands. The fisherman says his grandad caught these.",
      backColor: C(0.30, 0.46, 0.56), bellyColor: C(0.94, 0.96, 0.98), finColor: C(0.60, 0.70, 0.76),
      schoolSize: 16, groups: 3, altitude: 5, cruiseSpeed: 2,
      shape: { length: 0.22, height: 0.18, width: 0.07, noseSharpness: 0.6, tailFork: 0.7, sideFin: 0.08 }
    }),
    fish('pufferfish', 'Pufferfish', 'coral', 'boxy', {
      alsoIn: ['shallows'], planets: [3],
      note: "A spotty yellow-brown fish that gulps water and blows up into a spiky ball when it is scared.",
      backColor: C(0.70, 0.66, 0.40), bellyColor: C(0.96, 0.94, 0.86), finColor: C(0.70, 0.60, 0.30),
      spotColor: C(0.20, 0.18, 0.12), schoolSize: 1, groups: 2, altitude: 1.5, cruiseSpeed: 0.6,
      shape: { length: 0.3, height: 0.3, width: 0.26, backSpikes: 10, tailFork: 0.1, sideFin: 0.12, spots: 24, spotSize: 0.02 }
    }),
    fish('angelfish', 'Queen Angelfish', 'coral', 'triangle', {
      alsoIn: ['boulders'], planets: [3],
      note: "Electric blue and bright yellow, with a little blue crown on its head. The most beautiful fish on the reef, and it knows it.",
      backColor: C(0.20, 0.40, 0.86), bellyColor: C(1.00, 0.86, 0.10), finColor: C(1.00, 0.80, 0.10),
      schoolSize: 2, groups: 2,
      shape: { length: 0.3, height: 0.44, width: 0.07, noseSharpness: 0.8, crossSection: 3.2, bellyPosition: 0.8, tailSweep: 0.18, tailFork: 0.2, dorsalFin: 0, ventralFin: 0, sideFin: 0.08, eyeSize: 0.05 }
    }),
    fish('southernstingray', 'Southern Stingray', 'shallows', 'ray', {
      alsoIn: ['plateau'], planets: [3],
      note: "A flat brown ray that buries itself in the sand with only its eyes showing. Leave it alone and it leaves you alone.",
      backColor: C(0.50, 0.44, 0.36), bellyColor: C(0.96, 0.94, 0.90), finColor: C(0.44, 0.38, 0.30),
      maxHealth: 40, schoolSize: 1, groups: 1.8, altitude: 0.4, cruiseSpeed: 0.9, wagRate: 1.6,
      shape: { length: 1.0, height: 0.06, width: 0.9, eyeSize: 0.03 }
    }),
    fish('garibaldi', 'Garibaldi', 'kelp', 'torpedo', {
      alsoIn: ['boulders'], planets: [3],
      note: "A bright orange fish that guards its patch of the kelp forest and chases off anything that comes near, divers included.",
      backColor: C(1.00, 0.50, 0.06), bellyColor: C(1.00, 0.60, 0.16), finColor: C(1.00, 0.46, 0.06),
      schoolSize: 1, groups: 2.2, altitude: 1.5, cruiseSpeed: 0.8,
      shape: { length: 0.26, height: 0.3, width: 0.1, noseSharpness: 0.3, tailFork: 0.1, dorsalFin: 0.16, sideFin: 0.12, eyeSize: 0.05 }
    }),
    fish('cleanerwrasse', 'Wrasse Cleaner', 'coral', 'torpedo', {
      alsoIn: ['shallows'], planets: [3],
      note: "A tiny blue fish with a black stripe that runs a cleaning station on the reef. Big fish queue up to have their teeth picked.",
      backColor: C(0.20, 0.40, 0.90), bellyColor: C(0.90, 0.94, 1.00), finColor: C(0.10, 0.10, 0.10),
      schoolSize: 2, groups: 2.2, altitude: 1.5,
      shape: { length: 0.1, height: 0.16, width: 0.06, noseSharpness: 0.6, tailFork: 0.1, stripes: 1, boldStripes: true, sideFin: 0.1 }
    }),
    fish('swordfish', 'Swordfish', 'abyss', 'arrow', {
      alsoIn: ['plateau'], planets: [3],
      note: "A big dark-blue fish with a long flat sword for a nose. One of the fastest things in the sea.",
      backColor: C(0.20, 0.24, 0.34), bellyColor: C(0.80, 0.82, 0.86), finColor: C(0.18, 0.22, 0.30),
      maxHealth: 60, schoolSize: 1, groups: 0.8, altitude: 8, cruiseSpeed: 2.4, sprintSpeed: 9,
      shape: { length: 2.2, height: 0.12, width: 0.08, noseSharpness: 1.0, tailFork: 0.8, dorsalFin: 0.2, sideFin: 0.08, eyeSize: 0.03 }
    }),
    fish('tripletang', 'Triple Tang', 'coral', 'disc', {
      alsoIn: ['shallows',  'coldreef'], planets: [5],
      note: "A tang in three colours - green head, orange middle, blue tail - one for each side of its world.",
      backColor: C(0.30, 0.70, 0.40), bellyColor: C(1.00, 0.70, 0.40), finColor: C(0.40, 0.70, 1.00),
      schoolSize: 5, groups: 2.5, altitude: 2,
      shape: { length: 0.22, height: 0.46, width: 0.06, bellyPosition: 0.5, noseSharpness: 0.4, tailFork: 0.2, stripes: 3, eyeSize: 0.06 }
    }),
    fish('twilightgoby', 'Twilight Goby', 'meadow', 'torpedo', {
      alsoIn: ['shallows',  'plateau'], planets: [5],
      note: "A tiny violet goby that hops about on the sand on every side of The Last World.",
      backColor: C(0.50, 0.30, 0.70), bellyColor: C(0.90, 0.80, 1.00), finColor: C(0.70, 0.50, 1.00),
      schoolSize: 2, groups: 2.5, altitude: 0.6, cruiseSpeed: 0.7,
      shape: { length: 0.12, height: 0.18, width: 0.08, noseSharpness: 0.2, tailFork: 0, sideFin: 0.12, eyeSize: 0.07 }
    }),
    fish('steamwing', 'Steamwing', 'vents', 'arrow', {
      alsoIn: ['coldreef',  'shallows'], planets: [5],
      note: "A flying fish with huge wing fins, white like steam. It glides over the water where hot and cold sea meet and fog rises.",
      backColor: C(0.80, 0.80, 0.84), bellyColor: C(1.00, 1.00, 1.00), finColor: C(1.00, 0.70, 0.50),
      glider: true,
      schoolSize: 5, groups: 2, altitude: 40, cruiseSpeed: 1.8, sprintSpeed: 5.5,
      shape: { length: 0.24, height: 0.18, width: 0.07, dorsalFin: 0.1, ventralFin: 0.08, sideFin: 0.42, tailFork: 0.5 }
    }),
    fish('mosaicray', 'Mosaic Ray', 'plateau', 'ray', {
      alsoIn: ['boulders',  'meadow'], planets: [5],
      note: "A ray patterned in green, orange and blue tiles, like a mosaic floor that learned to swim.",
      backColor: C(0.40, 0.50, 0.40), bellyColor: C(0.94, 0.92, 0.96), finColor: C(0.40, 0.36, 0.60),
      spotColor: C(1.0, 0.60, 0.30), maxHealth: 40, schoolSize: 1, groups: 1.8, altitude: 1, cruiseSpeed: 1, wagRate: 1.6,
      shape: { length: 0.9, height: 0.06, width: 0.8, spots: 24, spotSize: 0.04, eyeSize: 0.03 }
    }),
    fish('auroraeel', 'Borealis Eel', 'kelp', 'eel', {
      alsoIn: ['farkelp',  'tentacles'], planets: [5],
      note: "A long eel that ripples through green and violet as it swims, like the lights over the cold side of the planet.",
      backColor: C(0.30, 0.70, 0.60), bellyColor: C(0.70, 0.90, 0.90), finColor: C(0.70, 0.40, 1.00),
      glow: 0.4, maxHealth: 20, schoolSize: 1, groups: 1.8, altitude: 1, cruiseSpeed: 0.9, wagRate: 3,
      shape: { length: 1.2, height: 0.07, width: 0.06, dorsalFin: 0.05, stripes: 8, spineSegments: 18 }
    }),
    fish('cindergoldfish', 'Cinder Goldfish', 'shallows', 'torpedo', {
      alsoIn: ['coral',  'vents'], planets: [5],
      note: "A plump golden fish with a long flowing tail that glows faintly orange at the edges.",
      backColor: C(1.00, 0.56, 0.10), bellyColor: C(1.00, 0.84, 0.40), finColor: C(1.00, 0.40, 0.10),
      glow: 0.3, schoolSize: 4, groups: 2.5, altitude: 2,
      shape: { length: 0.16, height: 0.26, width: 0.1, noseSharpness: 0.3, tailFork: 0.6, tailHeight: 0.5, sideFin: 0.12, eyeSize: 0.07 }
    }),
    fish('icefire', 'Icefire Grouper', 'boulders', 'torpedo', {
      alsoIn: ['kings',  'trench'], planets: [5],
      note: "A big purple grouper with orange spots on one side and blue on the other.",
      backColor: C(0.40, 0.30, 0.50), bellyColor: C(0.86, 0.86, 0.94), finColor: C(0.50, 0.60, 0.90),
      spotColor: C(1.0, 0.50, 0.20), glow: 0.2, maxHealth: 40, schoolSize: 1, groups: 1.6, altitude: 1.5, cruiseSpeed: 0.7, wagRate: 3,
      shape: { length: 0.9, height: 0.32, width: 0.2, noseSharpness: 0.2, tailFork: 0.05, dorsalFin: 0.14, ventralFin: 0.06, sideFin: 0.12, spots: 40, spotSize: 0.012, eyeSize: 0.04, mouthLine: 0.02 }
    }),
    fish('lastshrimp', 'Prism Shrimp', 'coral', 'shrimp', {
      alsoIn: ['crystal',  'vents'], planets: [5],
      note: "A little shrimp whose shell flashes every colour in turn. Clouds of them look like spilled glitter.",
      backColor: C(0.80, 0.60, 0.90), bellyColor: C(1.00, 0.90, 1.00), finColor: C(0.60, 0.80, 1.00),
      glow: 0.35, cruiseSpeed: 0.8, sprintSpeed: 2.2, schoolSize: 10, groups: 2.5, altitude: 2,
      shape: { length: 0.09, height: 0.12, width: 0.1, antennae: 0.6, legPairs: 4, tailFork: 0, dorsalFin: 0, eyeSize: 0.07 }
    }),

    // --- Sea creatures: crabs, octopuses, turtles, squid and shrimp ---
    fish('tincrab', 'Tin Crab', 'shallows', 'shrimp', {
      alsoIn: ['plateau',  'coral'], planets: [1],
      note: "A crab that wears an old tin can on its back as a shell. It drags it everywhere.",
      backColor: C(0.56, 0.40, 0.26), bellyColor: C(0.86, 0.74, 0.60), finColor: C(0.60, 0.30, 0.20),
      maxHealth: 20, schoolSize: 2, groups: 2, altitude: 0.4, cruiseSpeed: 0.5, sprintSpeed: 2,
      shape: { length: 0.16, height: 0.12, width: 0.18, antennae: 0.3, legPairs: 5, tailFork: 0, dorsalFin: 0, eyeSize: 0.07 }
    }),
    fish('rustoctopus', 'Rust Octopus', 'boulders', 'octopus', {
      alsoIn: ['coral',  'kings'], planets: [1],
      note: "An octopus the exact orange-brown of old rust. It hides inside broken pipes and squeezes out to hunt crabs.",
      backColor: C(0.64, 0.32, 0.16), bellyColor: C(0.90, 0.70, 0.54), finColor: C(0.70, 0.36, 0.18),
      maxHealth: 30, cruiseSpeed: 0.9, sprintSpeed: 4, schoolSize: 1, groups: 2, altitude: 1, wagRate: 1.6,
      shape: { length: 0.8, width: 0.12, mantle: 0.32, eyeSize: 0.3, spots: 10, spotSize: 0.13, radialSegments: 12 }
    }),
    fish('kelpturtle', 'Kelp Turtle', 'kelp', 'turtle', {
      alsoIn: ['farkelp'], planets: [1],
      note: "A turtle with weed growing on its shell, so it disappears into the kelp forest whenever it stops swimming.",
      backColor: C(0.30, 0.42, 0.20), bellyColor: C(0.84, 0.86, 0.66), finColor: C(0.34, 0.48, 0.24),
      diet: 'mammal', maxHealth: 85, cruiseSpeed: 1.2, sprintSpeed: 3.6, turnRate: 1.4, senseRadius: 14, schoolSize: 1, groups: 1, altitude: 3, wagRate: 2.2,
      shape: TURTLE
    }),
    fish('needlesquid', 'Needle Squid', 'plateau', 'squid', {
      alsoIn: ['abyss'], planets: [1],
      note: "A long, thin, pinkish squid that shoots about in small groups over the plateau.",
      backColor: C(0.70, 0.60, 0.56), bellyColor: C(0.94, 0.90, 0.88), finColor: C(0.80, 0.50, 0.40),
      glow: 0.2, maxHealth: 10, schoolSize: 4, groups: 1.8, altitude: 4, cruiseSpeed: 1.2, wagRate: 4,
      shape: { length: 0.3, width: 0.1, mantle: 0.45, fins: 0.2, eyeSize: 0.28, spots: 10 }
    }),
    fish('magmacrab', 'Magma Crab', 'vents', 'shrimp', {
      alsoIn: ['volcano',  'boulders'], planets: [2],
      note: "A black crab with glowing orange joints, scuttling over the hot rocks of the Boiling Field.",
      backColor: C(0.20, 0.10, 0.08), bellyColor: C(0.60, 0.30, 0.16), finColor: C(1.00, 0.40, 0.10),
      glow: 0.4, maxHealth: 20, schoolSize: 2, groups: 2, altitude: 0.4, cruiseSpeed: 0.5, sprintSpeed: 2,
      shape: { length: 0.16, height: 0.12, width: 0.18, antennae: 0.3, legPairs: 5, tailFork: 0, dorsalFin: 0, eyeSize: 0.07 }
    }),
    fish('ashoctopus', 'Ash Octopus', 'plateau', 'octopus', {
      alsoIn: ['abyss'], planets: [2],
      note: "A grey octopus that buries itself in the ash with only its eyes showing. When it moves, a little cloud goes up.",
      backColor: C(0.46, 0.44, 0.42), bellyColor: C(0.76, 0.72, 0.68), finColor: C(0.90, 0.40, 0.16),
      maxHealth: 30, cruiseSpeed: 0.9, sprintSpeed: 4, schoolSize: 1, groups: 2, altitude: 1, wagRate: 1.6,
      shape: { length: 0.8, width: 0.12, mantle: 0.32, eyeSize: 0.3, spots: 4, spotSize: 0.13, radialSegments: 12 }
    }),
    fish('emberturtle', 'Ember Turtle', 'shallows', 'turtle', {
      alsoIn: ['coral',  'meadow'], planets: [2],
      note: "A turtle with a black shell cracked with glowing orange, like a stone just out of a fire.",
      backColor: C(0.30, 0.12, 0.08), bellyColor: C(0.80, 0.50, 0.30), finColor: C(0.90, 0.36, 0.10),
      glow: 0.3, diet: 'mammal', maxHealth: 85, cruiseSpeed: 1.2, sprintSpeed: 3.6, turnRate: 1.4, senseRadius: 14, schoolSize: 1, groups: 1, altitude: 3, wagRate: 2.2,
      shape: TURTLE
    }),
    fish('flaresquid', 'Flare Squid', 'trench', 'squid', {
      alsoIn: ['abyss',  'vents'], planets: [2],
      note: "A red squid that flashes bright orange when it is startled, like a flare going off in the dark.",
      backColor: C(0.80, 0.30, 0.10), bellyColor: C(1.00, 0.70, 0.40), finColor: C(1.00, 0.50, 0.20),
      glow: 0.6, maxHealth: 10, schoolSize: 4, groups: 1.8, altitude: 4, cruiseSpeed: 1.2, wagRate: 4,
      shape: { length: 0.3, width: 0.1, mantle: 0.45, fins: 0.2, eyeSize: 0.28, spots: 10 }
    }),
    fish('hermitcrab', 'Hermit Crab', 'shallows', 'shrimp', {
      alsoIn: ['coral'], planets: [3],
      note: "A little red crab living in a borrowed snail shell. When it outgrows it, it finds a bigger one.",
      backColor: C(0.80, 0.40, 0.30), bellyColor: C(0.96, 0.80, 0.70), finColor: C(0.70, 0.30, 0.20),
      maxHealth: 20, schoolSize: 2, groups: 2, altitude: 0.4, cruiseSpeed: 0.5, sprintSpeed: 2,
      shape: { length: 0.16, height: 0.12, width: 0.18, antennae: 0.3, legPairs: 5, tailFork: 0, dorsalFin: 0, eyeSize: 0.07 }
    }),
    fish('commonoctopus', 'Common Octopus', 'boulders', 'octopus', {
      alsoIn: ['coral',  'kelp'], planets: [3],
      note: "A clever brown octopus that can change colour in a blink and open jars. It watches you as closely as you watch it.",
      backColor: C(0.70, 0.46, 0.30), bellyColor: C(0.94, 0.80, 0.66), finColor: C(0.76, 0.50, 0.34),
      maxHealth: 30, cruiseSpeed: 0.9, sprintSpeed: 4, schoolSize: 1, groups: 2, altitude: 1, wagRate: 1.6,
      shape: { length: 0.8, width: 0.12, mantle: 0.32, eyeSize: 0.3, spots: 8, spotSize: 0.13, radialSegments: 12 }
    }),
    fish('loggerhead', 'Loggerhead Turtle', 'plateau', 'turtle', {
      alsoIn: ['shallows',  'coral'], planets: [3],
      note: "A big sea turtle with a huge head and a reddish-brown shell. It swims thousands of kilometres and comes back to the beach where it hatched.",
      backColor: C(0.56, 0.36, 0.20), bellyColor: C(0.90, 0.80, 0.56), finColor: C(0.60, 0.40, 0.24),
      diet: 'mammal', maxHealth: 85, cruiseSpeed: 1.2, sprintSpeed: 3.6, turnRate: 1.4, senseRadius: 14, schoolSize: 1, groups: 1, altitude: 3, wagRate: 2.2,
      shape: TURTLE
    }),
    fish('reefsquid', 'Reef Squid', 'coral', 'squid', {
      alsoIn: ['shallows',  'kelp'], planets: [3],
      note: "A small squid that ripples with colours as it hovers over the reef, talking to other squid with its skin.",
      backColor: C(0.80, 0.70, 0.60), bellyColor: C(0.96, 0.92, 0.88), finColor: C(0.60, 0.80, 0.70),
      glow: 0.1, maxHealth: 10, schoolSize: 4, groups: 1.8, altitude: 4, cruiseSpeed: 1.2, wagRate: 4,
      shape: { length: 0.3, width: 0.1, mantle: 0.45, fins: 0.2, eyeSize: 0.28, spots: 10 }
    }),
    fish('icecrab', 'Ice Crab', 'shallows', 'shrimp', {
      alsoIn: ['coldreef',  'crystal'], planets: [4],
      note: "A white crab with long, spiky legs that walks over the frozen sand. Its shell is as cold as the water.",
      backColor: C(0.80, 0.88, 0.96), bellyColor: C(0.96, 0.98, 1.00), finColor: C(0.60, 0.80, 1.00),
      maxHealth: 20, schoolSize: 2, groups: 2, altitude: 0.4, cruiseSpeed: 0.5, sprintSpeed: 2,
      shape: { length: 0.16, height: 0.12, width: 0.18, antennae: 0.3, legPairs: 5, tailFork: 0, dorsalFin: 0, eyeSize: 0.07 }
    }),
    fish('frostoctopus', 'Frost Octopus', 'crystal', 'octopus', {
      alsoIn: ['tentacles',  'trench'], planets: [4],
      note: "A pale, see-through blue octopus that creeps around the Ice Caverns and glows softly when it is hunting.",
      backColor: C(0.70, 0.86, 1.00), bellyColor: C(0.94, 0.98, 1.00), finColor: C(0.50, 0.70, 1.00),
      glow: 0.3, maxHealth: 30, cruiseSpeed: 0.9, sprintSpeed: 4, schoolSize: 1, groups: 2, altitude: 1, wagRate: 1.6,
      shape: { length: 0.8, width: 0.12, mantle: 0.32, eyeSize: 0.3, spots: 6, spotSize: 0.13, radialSegments: 12 }
    }),
    fish('snowturtle', 'Snow Turtle', 'plateau', 'turtle', {
      alsoIn: ['meadow',  'shallows'], planets: [4],
      note: "A white turtle with a shell like a snowdrift. It has a thick layer of fat to keep warm.",
      backColor: C(0.86, 0.90, 0.94), bellyColor: C(0.98, 0.98, 1.00), finColor: C(0.70, 0.78, 0.86),
      diet: 'mammal', maxHealth: 85, cruiseSpeed: 1.2, sprintSpeed: 3.6, turnRate: 1.4, senseRadius: 14, schoolSize: 1, groups: 1, altitude: 3, wagRate: 2.2,
      shape: TURTLE
    }),
    fish('glacierquid', 'Glacier Squid', 'abyss', 'squid', {
      alsoIn: ['trench',  'kings'], planets: [4],
      note: "A big pale-blue squid that rises out of the Polar Plain at night in huge, glowing groups.",
      backColor: C(0.60, 0.80, 0.96), bellyColor: C(0.90, 0.96, 1.00), finColor: C(0.70, 0.90, 1.00),
      glow: 0.6, maxHealth: 10, schoolSize: 4, groups: 1.8, altitude: 4, cruiseSpeed: 1.2, wagRate: 4,
      shape: { length: 0.3, width: 0.1, mantle: 0.45, fins: 0.2, eyeSize: 0.28, spots: 10 }
    }),
    fish('bordercrab', 'Border Crab', 'shallows', 'shrimp', {
      alsoIn: ['meadow',  'vents'], planets: [5],
      note: "A crab with one orange claw and one blue claw. It lives where the hot and cold sides meet and fights with both.",
      backColor: C(0.90, 0.40, 0.16), bellyColor: C(0.80, 0.90, 1.00), finColor: C(0.50, 0.70, 1.00),
      maxHealth: 20, schoolSize: 2, groups: 2, altitude: 0.4, cruiseSpeed: 0.5, sprintSpeed: 2,
      shape: { length: 0.16, height: 0.12, width: 0.18, antennae: 0.3, legPairs: 5, tailFork: 0, dorsalFin: 0, eyeSize: 0.07 }
    }),
    fish('twilightoctopus', 'Twilight Octopus', 'tentacles', 'octopus', {
      alsoIn: ['coral',  'trench'], planets: [5],
      note: "A violet octopus with glowing spots that change colour - green, orange, blue - as it crawls across the planet.",
      backColor: C(0.40, 0.20, 0.60), bellyColor: C(0.80, 0.70, 0.96), finColor: C(0.60, 0.40, 0.90),
      glow: 0.4, maxHealth: 30, cruiseSpeed: 0.9, sprintSpeed: 4, schoolSize: 1, groups: 2, altitude: 1, wagRate: 1.6,
      shape: { length: 0.8, width: 0.12, mantle: 0.32, eyeSize: 0.3, spots: 12, spotSize: 0.13, radialSegments: 12 }
    }),
    fish('prismturtle', 'Prism Turtle', 'plateau', 'turtle', {
      alsoIn: ['coral',  'shallows'], planets: [5],
      note: "A turtle with a shell of clear crystal plates, splitting the light into little rainbows as it swims.",
      backColor: C(0.50, 0.60, 0.80), bellyColor: C(0.94, 0.92, 0.98), finColor: C(0.70, 0.60, 0.90),
      glow: 0.2, diet: 'mammal', maxHealth: 85, cruiseSpeed: 1.2, sprintSpeed: 3.6, turnRate: 1.4, senseRadius: 14, schoolSize: 1, groups: 1, altitude: 3, wagRate: 2.2,
      shape: TURTLE
    }),
    fish('emberfrostsquid', 'Emberfrost Squid', 'vents', 'squid', {
      alsoIn: ['coldreef',  'abyss'], planets: [5],
      note: "A squid that is orange at the top and ice blue at the bottom, flashing both colours when it is frightened.",
      backColor: C(1.00, 0.50, 0.20), bellyColor: C(0.80, 0.90, 1.00), finColor: C(0.50, 0.80, 1.00),
      glow: 0.5, maxHealth: 10, schoolSize: 4, groups: 1.8, altitude: 4, cruiseSpeed: 1.2, wagRate: 4,
      shape: { length: 0.3, width: 0.1, mantle: 0.45, fins: 0.2, eyeSize: 0.28, spots: 10 }
    }),

    // --- Creatures with special abilities, on every planet ---
    fish('voltpuffer', 'Volt Puffer', 'plateau', 'bulb', {
      alsoIn: ['coral', 'kelp'], planets: [1], puffs: true,
      note: 'A rusty-orange puffer that does two things when you get close: it blows up into a spiky ball, and ' +
            'it gives you an electric shock. Don\'t hug it.',
      shock: true, shockDamage: 12,
      backColor: C(0.70, 0.40, 0.16), bellyColor: C(0.96, 0.84, 0.60), finColor: C(1.00, 0.80, 0.20),
      eyeColor: C(0.10, 0.06, 0.02), glow: 0.3, spotColor: C(1.0, 0.94, 0.30),
      maxHealth: 30, cruiseSpeed: 0.8, sprintSpeed: 2.0, schoolSize: 2, groups: 1, wagRate: 3.5,
      shape: { length: 0.40, height: 0.40, width: 0.38, bellyPosition: 0.42, noseSharpness: 0.05, crossSection: 2.1,
               tailHeight: 0.18, tailSweep: 0.14, tailFork: 0, dorsalFin: 0.06, sideFin: 0.13, eyeSize: 0.08,
               backSpikes: 7, spots: 16, spotSize: 0.035 }
    }),
    fish('scrapmimic', 'Scrap Mimic', 'shallows', 'disc', {
      alsoIn: ['plateau', 'boulders'], planets: [1],
      note: 'A flat fish that hides by holding perfectly still and turning the colour of old rusty scrap. You ' +
            'only see it when you are right on top of it - then it shoots off.',
      backColor: C(0.50, 0.32, 0.20), bellyColor: C(0.70, 0.52, 0.36), finColor: C(0.56, 0.36, 0.22),
      eyeColor: C(0.12, 0.03, 0.04),
      maxHealth: 24, cruiseSpeed: 1.0, sprintSpeed: 4.8, turnRate: 2.6,
      senseRadius: 13, schoolSize: 2, groups: 3, altitude: 1.8, wagRate: 3.2,
      mimic: true, mimicRange: 26, mimicBreak: 4.2,
      drops: { titanium: [1, 1] },
      shape: { length: 0.42, height: 0.54, width: 0.05, bellyPosition: 0.46,
               noseSharpness: 0.3, crossSection: 1.5, tailHeight: 0.30,
               tailSweep: 0.16, tailFork: 0.15, dorsalFin: 0.20, ventralFin: 0.16,
               sideFin: 0.06, eyeSize: 0.028, eyePosition: 0.10,
               backSpikes: 9,
               spineSegments: 16, radialSegments: 9 }
    }),
    fish('bubblegunner', 'Bubble Gunner', 'kelp', 'torpedo', {
      alsoIn: ['shallows', 'coral'], planets: [1],
      note: 'A little fish with a round mouth that fires streams of bubbles at anything that bothers it, like a ' +
            'tiny water pistol.',
      shootsBubbles: true,
      backColor: C(0.30, 0.60, 0.80), bellyColor: C(0.90, 0.96, 1.00), finColor: C(0.40, 0.80, 1.00),
      eyeColor: C(0.04, 0.05, 0.10),
      maxHealth: 8, cruiseSpeed: 1.0, sprintSpeed: 3.0, turnRate: 2.4,
      schoolSize: 4, groups: 1.5, altitude: 2.5, wagRate: 8,
      shape: { length: 0.17, height: 0.24, width: 0.1, noseSharpness: 0.45,
               tailHeight: 0.85, tailSweep: 0.55, tailFork: 0.05, dorsalFin: 0.3, sideFin: 0.1,
               eyeSize: 0.07, mouthLine: 0.02, jawLength: 0.06, jawTeeth: false }
    }),
    fish('ashmimic', 'Ash Mimic', 'plateau', 'disc', {
      alsoIn: ['volcano', 'boulders'], planets: [2],
      note: 'A flat grey fish that lies on the ash and turns exactly the colour of it. When it moves, it\'s gone ' +
            'in a puff of grey.',
      backColor: C(0.36, 0.34, 0.32), bellyColor: C(0.56, 0.52, 0.48), finColor: C(0.70, 0.30, 0.12),
      eyeColor: C(0.12, 0.03, 0.04),
      maxHealth: 24, cruiseSpeed: 1.0, sprintSpeed: 4.8, turnRate: 2.6,
      senseRadius: 13, schoolSize: 2, groups: 3, altitude: 1.8, wagRate: 3.2,
      mimic: true, mimicRange: 26, mimicBreak: 4.2,
      drops: { titanium: [1, 1] },
      shape: { length: 0.42, height: 0.54, width: 0.05, bellyPosition: 0.46,
               noseSharpness: 0.3, crossSection: 1.5, tailHeight: 0.30,
               tailSweep: 0.16, tailFork: 0.15, dorsalFin: 0.20, ventralFin: 0.16,
               sideFin: 0.06, eyeSize: 0.028, eyePosition: 0.10,
               backSpikes: 9,
               spineSegments: 16, radialSegments: 9 }
    }),
    fish('brimstonepuff', 'Brimstone Puff', 'vents', 'bulb', {
      alsoIn: ['plateau', 'coral'], planets: [2],
      note: 'A yellow, sulphur-smelling puffer. Scare it and it lets out a cloud of poison around itself - swim ' +
            'away from the yellow cloud.',
      poisonCloud: true,
      backColor: C(0.86, 0.76, 0.20), bellyColor: C(1.00, 0.96, 0.70), finColor: C(0.90, 0.50, 0.10),
      eyeColor: C(0.80, 0.10, 0.08),
      maxHealth: 30, cruiseSpeed: 0.8, sprintSpeed: 2.0, turnRate: 1.3,
      schoolSize: 2, groups: 4, wagRate: 3.5,
      shape: { length: 0.42, height: 0.42, width: 0.40, bellyPosition: 0.42, noseSharpness: 0.05,
               crossSection: 2.1, tailHeight: 0.18, tailSweep: 0.14, tailFork: 0,
               dorsalFin: 0.06, sideFin: 0.13, eyeSize: 0.08, backSpikes: 9, spots: 14, spotSize: 0.04 }
    }),
    fish('emberlurker', 'Ember Lurker', 'trench', 'bulb', {
      alsoIn: ['abyss', 'vents'], planets: [2], glow: 0.3,
      note: 'Sits still and dark in the deep with glass fins, then goes off like a firework - a blinding orange ' +
            'flash that stuns you for a moment.',
      lurker: true, glassFins: true,
      backColor: C(0.20, 0.08, 0.06), bellyColor: C(0.50, 0.20, 0.10), finColor: C(1.00, 0.50, 0.16),
      eyeColor: C(0.70, 0.62, 1.0),
      maxHealth: 40, cruiseSpeed: 0.6, sprintSpeed: 1.8, turnRate: 1.2,
      schoolSize: 1, groups: 2, altitude: 4, wagRate: 2,
      shape: { length: 0.7, height: 0.32, width: 0.2, bellyPosition: 0.38, noseSharpness: 0.15,
               tailHeight: 0.6, tailSweep: 0.45, tailFork: 0.2, dorsalFin: 0.45, ventralFin: 0.3, sideFin: 0.3,
               jawLength: 0.2, mouthLine: 0.03, eyeSize: 0.05, eyeRing: true }
    }),
    fish('stonefish', 'Stonefish', 'coral', 'bulb', {
      alsoIn: ['shallows', 'boulders'], planets: [3],
      note: 'A real fish that looks exactly like a lumpy rock. It waits without moving for something to swim ' +
            'past, then strikes - the most venomous fish in the world.',
      lurker: true, backColor: C(0.40, 0.36, 0.30), bellyColor: C(0.60, 0.54, 0.46), finColor: C(0.50, 0.40, 0.30),
      eyeColor: C(0.90, 0.50, 0.20),
      maxHealth: 40, cruiseSpeed: 0.6, sprintSpeed: 1.8, turnRate: 1.2,
      schoolSize: 1, groups: 2, altitude: 4, wagRate: 2,
      shape: { length: 0.7, height: 0.32, width: 0.2, bellyPosition: 0.38, noseSharpness: 0.15,
               tailHeight: 0.6, tailSweep: 0.45, tailFork: 0.2, dorsalFin: 0.45, ventralFin: 0.3, sideFin: 0.3,
               jawLength: 0.2, mouthLine: 0.03, eyeSize: 0.05, eyeRing: true }
    }),
    fish('porcupinefish', 'Porcupinefish', 'coral', 'bulb', {
      alsoIn: ['shallows', 'kelp'], planets: [3],
      note: 'A real puffer covered in long spines. When it\'s scared it swallows water and becomes a round ball ' +
            'of spikes that nothing can bite.',
      puffs: true,
      backColor: C(0.70, 0.62, 0.40), bellyColor: C(0.96, 0.94, 0.86), finColor: C(0.76, 0.66, 0.44),
      eyeColor: C(0.08, 0.14, 0.20), spotColor: C(0.94, 0.96, 0.98),
      maxHealth: 28, cruiseSpeed: 0.8, sprintSpeed: 2.0, turnRate: 1.3,
      schoolSize: 2, groups: 3, wagRate: 3.5,
      shape: { length: 0.42, height: 0.38, width: 0.36, bellyPosition: 0.44, noseSharpness: 0.06,
               crossSection: 2.1, tailHeight: 0.18, tailSweep: 0.14, tailFork: 0,
               dorsalFin: 0.06, sideFin: 0.13, eyeSize: 0.08, backSpikes: 7, spots: 22, spotSize: 0.028 }
    }),
    fish('archerfish', 'Archerfish', 'shallows', 'torpedo', {
      alsoIn: ['kelp', 'coral'], planets: [3],
      note: 'A real fish that shoots jets of water out of its mouth to knock insects off leaves. Here it shoots ' +
            'streams of bubbles at you.',
      shootsBubbles: true,
      backColor: C(0.80, 0.80, 0.70), bellyColor: C(0.98, 0.98, 0.92), finColor: C(0.20, 0.20, 0.20),
      eyeColor: C(0.04, 0.05, 0.10),
      maxHealth: 8, cruiseSpeed: 1.0, sprintSpeed: 3.0, turnRate: 2.4,
      schoolSize: 4, groups: 1.5, altitude: 2.5, wagRate: 8,
      shape: { length: 0.17, height: 0.24, width: 0.1, noseSharpness: 0.45,
               tailHeight: 0.85, tailSweep: 0.55, tailFork: 0.05, dorsalFin: 0.3, sideFin: 0.1,
               eyeSize: 0.07, mouthLine: 0.02, jawLength: 0.06, jawTeeth: false }
    }),
    fish('auroraflicker', 'Aurora Flicker', 'plateau', 'torpedo', {
      alsoIn: ['coldreef', 'shallows'], planets: [4], glow: 0.4,
      note: 'A fish whose fins flicker green and pink like the aurora in the sky above Frostmere, so it\'s hard ' +
            'to tell where it really is.',
      flicker: true,
      backColor: C(0.30, 0.80, 0.60), bellyColor: C(0.90, 1.00, 0.96), finColor: C(0.90, 0.50, 0.90),
      eyeColor: C(1.0, 0.92, 0.50), glow: 0.3,
      maxHealth: 20, cruiseSpeed: 1.3, sprintSpeed: 3.8, turnRate: 2.4,
      schoolSize: 3, groups: 2.5, altitude: 3, wagRate: 6,
      shape: { length: 0.36, height: 0.26, width: 0.11, noseSharpness: 0.5,
               tailHeight: 0.85, tailSweep: 0.5, tailFork: 0.35, dorsalFin: 0.5, ventralFin: 0.22, sideFin: 0.24, eyeSize: 0.06 }
    }),
    fish('icemimic', 'Ice Mimic', 'crystal', 'disc', {
      alsoIn: ['coldreef', 'shallows'], planets: [4],
      note: 'A flat, see-through fish that freezes still against the ice and turns pale blue-white. It\'s ' +
            'invisible until it darts away.',
      backColor: C(0.80, 0.90, 0.98), bellyColor: C(0.96, 0.99, 1.00), finColor: C(0.60, 0.80, 1.00),
      eyeColor: C(0.12, 0.03, 0.04),
      maxHealth: 24, cruiseSpeed: 1.0, sprintSpeed: 4.8, turnRate: 2.6,
      senseRadius: 13, schoolSize: 2, groups: 3, altitude: 1.8, wagRate: 3.2,
      mimic: true, mimicRange: 26, mimicBreak: 4.2,
      drops: { titanium: [1, 1] },
      shape: { length: 0.42, height: 0.54, width: 0.05, bellyPosition: 0.46,
               noseSharpness: 0.3, crossSection: 1.5, tailHeight: 0.30,
               tailSweep: 0.16, tailFork: 0.15, dorsalFin: 0.20, ventralFin: 0.16,
               sideFin: 0.06, eyeSize: 0.028, eyePosition: 0.10,
               backSpikes: 9,
               spineSegments: 16, radialSegments: 9 }
    }),
    fish('snowflick', 'Snowflick', 'shallows', 'torpedo', {
      alsoIn: ['coldreef', 'plateau'], planets: [4],
      note: 'A tiny white fish so quick that it dodges sideways the moment you try to grab it or cut at it.',
      dodges: true,
      backColor: C(0.92, 0.96, 1.00), bellyColor: C(1.00, 1.00, 1.00), finColor: C(0.60, 0.80, 1.00),
      cruiseSpeed: 1.6, sprintSpeed: 7, turnRate: 5, schoolSize: 3, groups: 1.2, altitude: 0.6, wagRate: 10,
      shape: { length: 0.18, height: 0.18, width: 0.1, noseSharpness: 0.3, tailFork: 0.2, dorsalFin: 0.2, eyeSize: 0.09 }
    }),
    fish('pinchback', 'Pinchback', 'plateau', 'diamond', {
      alsoIn: ['crystal', 'coldreef'], planets: [4],
      note: 'A small icy fish with claws on its face. It doesn\'t run away - it swims straight up to you and ' +
            'pinches.',
      confronts: true, pinches: true, knockback: 0.35,
      backColor: C(0.60, 0.76, 0.90), bellyColor: C(0.92, 0.96, 1.00), finColor: C(0.40, 0.60, 0.90),
      eyeColor: C(0.95, 0.70, 0.10),
      maxHealth: 22, cruiseSpeed: 1.3, sprintSpeed: 3.2, turnRate: 3.0,
      senseRadius: 7, biteDamage: 4, schoolSize: 1, groups: 3.0, altitude: 2, wagRate: 4,
      shape: { length: 0.36, height: 0.30, width: 0.16, bellyPosition: 0.40,
               noseSharpness: 0.3, crossSection: 2.4,
               tailHeight: 0.26, tailSweep: 0.18, tailFork: 0.15,
               dorsalFin: 0.10, ventralFin: 0.06, sideFin: 0.12,
               eyeSize: 0.055, eyeRing: true, backSpikes: 4,
               claws: 0.55, clawCount: 1, spineSegments: 14, radialSegments: 10 }
    }),
    fish('prismzapper', 'Prism Zapper', 'coral', 'bulb', {
      alsoIn: ['meadow', 'shallows'], planets: [5], glow: 0.4,
      note: 'A crystal-clear puffer full of rainbow light. Touch it and it gives you an electric shock that ' +
            'flashes every colour.',
      shock: true, shockDamage: 12,
      backColor: C(0.70, 0.60, 0.90), bellyColor: C(0.96, 0.94, 1.00), finColor: C(0.50, 0.90, 1.00),
      eyeColor: C(0.10, 0.06, 0.02), glow: 0.3, spotColor: C(1.0, 0.94, 0.30),
      maxHealth: 30, cruiseSpeed: 0.8, sprintSpeed: 2.0, schoolSize: 2, groups: 1, wagRate: 3.5,
      shape: { length: 0.40, height: 0.40, width: 0.38, bellyPosition: 0.42, noseSharpness: 0.05, crossSection: 2.1,
               tailHeight: 0.18, tailSweep: 0.14, tailFork: 0, dorsalFin: 0.06, sideFin: 0.13, eyeSize: 0.08,
               backSpikes: 7, spots: 16, spotSize: 0.035 }
    }),
    fish('scaldfin', 'Scaldfin', 'vents', 'torpedo', {
      alsoIn: ['shallows', 'coral'], planets: [5],
      note: 'A fish from the hot side of The Last World. Its body heats the water around it so much that ' +
            'swimming next to it hurts.',
      heats: true,
      backColor: C(0.90, 0.36, 0.10), bellyColor: C(1.00, 0.80, 0.50), finColor: C(1.00, 0.60, 0.10),
      eyeColor: C(1.0, 0.80, 0.30),
      maxHealth: 40, cruiseSpeed: 1.0, sprintSpeed: 2.6, turnRate: 1.6,
      schoolSize: 2, groups: 2.5, altitude: 2.5, wagRate: 4,
      shape: { length: 0.55, height: 0.30, width: 0.18, noseSharpness: 0.45, tailFork: 0.4,
               dorsalFin: 0.16, sideFin: 0.12, backSpikes: 5, eyeSize: 0.05 }
    }),
    fish('voidlurker', 'Void Lurker', 'trench', 'bulb', {
      alsoIn: ['abyss', 'tentacles'], planets: [5], glow: 0.2,
      note: 'A black fish you can barely see, with fins like dark glass. It hangs perfectly still, then explodes ' +
            'in a purple flash that stuns you.',
      lurker: true, glassFins: true,
      backColor: C(0.10, 0.06, 0.16), bellyColor: C(0.30, 0.20, 0.40), finColor: C(0.60, 0.30, 1.00),
      eyeColor: C(0.70, 0.62, 1.0),
      maxHealth: 40, cruiseSpeed: 0.6, sprintSpeed: 1.8, turnRate: 1.2,
      schoolSize: 1, groups: 2, altitude: 4, wagRate: 2,
      shape: { length: 0.7, height: 0.32, width: 0.2, bellyPosition: 0.38, noseSharpness: 0.15,
               tailHeight: 0.6, tailSweep: 0.45, tailFork: 0.2, dorsalFin: 0.45, ventralFin: 0.3, sideFin: 0.3,
               jawLength: 0.2, mouthLine: 0.03, eyeSize: 0.05, eyeRing: true }
    }),
    fish('tongueray', 'Tongue Ray', 'plateau', 'disc', {
      alsoIn: ['abyss', 'coral'], planets: [5, 4],
      note: 'Half ray, half frog: a wide flat swimmer that shoots out a long sticky tongue to snatch small fish ' +
            '- and sometimes your tools.',
      tongue: true,
      backColor: C(0.30, 0.50, 0.70), bellyColor: C(0.90, 0.80, 0.90), finColor: C(0.80, 0.40, 0.70),
      eyeColor: C(0.90, 0.80, 0.20), spotColor: C(0.10, 0.30, 0.12),
      maxHealth: 120, cruiseSpeed: 1.6, sprintSpeed: 3.8, turnRate: 1.0,
      schoolSize: 1, groups: 0.8, altitude: 6, wagRate: 1.4,
      shape: { length: 1.6, height: 0.08, width: 0.85, bellyPosition: 0.38, noseSharpness: 0.1,
               crossSection: 1.8, tailHeight: 0.04, tailSweep: 0.5, tailFork: 0,
               dorsalFin: 0, ventralFin: 0, sideFin: 0, eyeSize: 0.04, eyeRing: true,
               mouthLine: 0.03, jawLength: 0.12, jawTeeth: false, spots: 16, spotSize: 0.04, spineSegments: 18 }
    }),
    fish('snowballer', 'Snowballer', 'plateau', 'bulb', {
      alsoIn: ['shallows', 'kelp'], planets: [4],
      note: 'A round white fish that keeps growing the more it eats, from a little ball to something twice as ' +
            'big. It can\'t be killed - only out-swum.',
      grows: true, maxGrowth: 2,
      backColor: C(0.94, 0.96, 1.00), bellyColor: C(1.00, 1.00, 1.00), finColor: C(0.70, 0.84, 1.00),
      eyeColor: C(0.06, 0.04, 0.08), spotColor: C(0.30, 0.12, 0.44),
      maxHealth: 50000, cruiseSpeed: 1.0, sprintSpeed: 2.6, turnRate: 1.4,
      schoolSize: 2, groups: 1.5, altitude: 3, wagRate: 3,
      shape: { length: 0.5, height: 0.36, width: 0.26, bellyPosition: 0.44, noseSharpness: 0.2,
               tailHeight: 0.3, tailSweep: 0.2, tailFork: 0.3, dorsalFin: 0.14, sideFin: 0.14,
               eyeSize: 0.07, spots: 8, spotSize: 0.04 }
    }),

    // The Chimejaw: a tiny silver fish with a glass bell on its head. It
    // follows the diver, ringing softly, and rings loud and flees when a
    // leviathan is near (js/chime.js). It never attacks.
    fish('chimejaw', 'Chimejaw', 'shallows', 'torpedo', {
      alsoIn: ['kelp', 'coral', 'plateau', 'coldreef', 'meadow'], planets: [1, 2, 3, 4, 5],
      chime: true, peaceful: true,
      note: 'A tiny silver fish with a little glass bell growing on top of its head. Swim close and it decides ' +
            'it likes you: it follows you around, ringing softly now and then. It is the best friend a diver can ' +
            'have - when a leviathan comes near, its bell rings loud, over and over, and it races away. Listen ' +
            'for it. It never attacks anything.',
      backColor: C(0.80, 0.84, 0.88), bellyColor: C(0.97, 0.98, 1.0), finColor: C(0.86, 0.92, 0.98),
      eyeColor: C(0.10, 0.16, 0.24), glow: 0.15,
      maxHealth: 10, cruiseSpeed: 1.4, sprintSpeed: 5.5, turnRate: 3.2,
      senseRadius: 8, schoolSize: 3, groups: 3, altitude: 2.5, wagRate: 6,
      shape: { length: 0.2, height: 0.2, width: 0.08, noseSharpness: 0.5, tailFork: 0.5,
               dorsalFin: 0.1, sideFin: 0.1, eyeSize: 0.06, bell: 0.11 }
    }),
    // The Bubble Taxi: grab it with E and it puffs up and floats you to the
    // surface, then pops off and swims away (js/taxi.js).
    fish('bubbletaxi', 'Bubble Taxi', 'plateau', 'bulb', {
      alsoIn: ['kelp', 'abyss', 'trench', 'coldreef', 'boulders', 'crystal'], planets: [1, 2, 3, 4, 5],
      taxi: true, puffs: true, peaceful: true,
      note: 'A big, round, friendly blue fish. Swim up to it and grab it [E] - it gulps water, blows up like a ' +
            'balloon and floats you straight up to the surface, fast. The best friend you can have when your air is ' +
            'running low. At the top it pops off you, shrinks back down and swims away, and it needs a little rest ' +
            'before it will carry you again. It never attacks.',
      backColor: C(0.20, 0.52, 0.92), bellyColor: C(0.80, 0.92, 1.0), finColor: C(0.40, 0.74, 1.0),
      eyeColor: C(0.04, 0.08, 0.16), spotColor: C(0.90, 0.97, 1.0), glow: 0.12,
      maxHealth: 60, cruiseSpeed: 0.9, sprintSpeed: 3.4, turnRate: 1.3,
      senseRadius: 6, schoolSize: 1, groups: 2, altitude: 4, wagRate: 3,
      shape: { length: 1.2, height: 0.42, width: 0.4, bellyPosition: 0.44, noseSharpness: 0.06,
               crossSection: 2.1, tailHeight: 0.2, tailSweep: 0.14, tailFork: 0.2,
               dorsalFin: 0.08, sideFin: 0.15, eyeSize: 0.07, eyeRing: true, spots: 18, spotSize: 0.03 }
    }),
    // --- The flyers and the show-offs ------------------------------------------
    //
    // Fish that make the most of the new fins: flying fish that really leave
    // the water and glide (js/glider.js), sailfish with a sail you can see
    // the rays in, veil-tailed fancy fish and fan-finned lionfish.
    fish('flyingfish', 'Flying Fish', 'shallows', 'arrow', {
      alsoIn: ['coral', 'plateau'], planets: [3], glider: true,
      note: 'A sleek blue-and-silver fish with side fins as long as its body. It swims just under the surface, and ' +
            'every few seconds it bursts out of the sea, spreads its fins like wings and glides over the water for ' +
            'metres before it splashes back in. Look up from the shallows and watch them fly.',
      backColor: C(0.16, 0.34, 0.70), bellyColor: C(0.92, 0.95, 1.0), finColor: C(0.66, 0.80, 0.98),
      irisColor: C(0.85, 0.88, 0.92),
      maxHealth: 8, schoolSize: 6, groups: 2.5, altitude: 40, cruiseSpeed: 2, sprintSpeed: 6, wagRate: 9,
      shape: { length: 0.32, height: 0.17, width: 0.08, noseSharpness: 0.6, dorsalFin: 0.08, ventralFin: 0.1,
               sideFin: 0.62, tailFork: 0.7, tailHeight: 0.4, eyeSize: 0.06 }
    }),
    fish('rustwing', 'Rustwing Flyer', 'shallows', 'arrow', {
      alsoIn: ['kelp', 'plateau'], planets: [1], glider: true,
      note: 'A flying fish the colour of an old rusty can, with huge copper wing fins. It leaps out of the sea ' +
            'and glides over the waves, and when the light catches its wings they flash like new pennies.',
      backColor: C(0.56, 0.28, 0.14), bellyColor: C(0.94, 0.80, 0.62), finColor: C(0.92, 0.56, 0.24),
      maxHealth: 8, schoolSize: 5, groups: 2.2, altitude: 40, cruiseSpeed: 2, sprintSpeed: 6, wagRate: 9,
      shape: { length: 0.34, height: 0.17, width: 0.08, noseSharpness: 0.6, dorsalFin: 0.08, ventralFin: 0.1,
               sideFin: 0.6, tailFork: 0.7, tailHeight: 0.4, eyeSize: 0.06 }
    }),
    fish('emberwing', 'Emberwing Flyer', 'shallows', 'arrow', {
      alsoIn: ['vents', 'coral'], planets: [2], glider: true,
      note: 'A black flying fish with glowing red wing fins. It jumps out of the hot sea and glides over it like a ' +
            'spark blown off a fire, and its fins glow even in the dark.',
      backColor: C(0.10, 0.08, 0.08), bellyColor: C(0.40, 0.20, 0.14), finColor: C(1.0, 0.36, 0.10),
      eyeColor: C(1.0, 0.7, 0.2), glow: 0.25,
      maxHealth: 8, schoolSize: 5, groups: 2.2, altitude: 40, cruiseSpeed: 2, sprintSpeed: 6, wagRate: 9,
      shape: { length: 0.34, height: 0.17, width: 0.08, noseSharpness: 0.6, dorsalFin: 0.08, ventralFin: 0.1,
               sideFin: 0.64, tailFork: 0.7, tailHeight: 0.4, eyeSize: 0.06 }
    }),
    fish('frostwing', 'Frostwing Flyer', 'shallows', 'arrow', {
      alsoIn: ['meadow', 'kelp'], planets: [4], glider: true,
      note: 'A white flying fish with wing fins as clear as ice. It shoots out of the freezing sea and glides over ' +
            'the ice floes, and lands with a tiny splash that freezes on the water for a moment.',
      backColor: C(0.80, 0.88, 0.96), bellyColor: C(1.0, 1.0, 1.0), finColor: C(0.80, 0.94, 1.0),
      eyeColor: C(0.10, 0.20, 0.40),
      maxHealth: 8, schoolSize: 5, groups: 2.2, altitude: 40, cruiseSpeed: 2, sprintSpeed: 6, wagRate: 9,
      shape: { length: 0.3, height: 0.17, width: 0.08, noseSharpness: 0.6, dorsalFin: 0.08, ventralFin: 0.1,
               sideFin: 0.6, tailFork: 0.7, tailHeight: 0.4, eyeSize: 0.065 }
    }),
    fish('prismwing', 'Prism Flyer', 'shallows', 'arrow', {
      alsoIn: ['coldreef', 'meadow'], planets: [5], glider: true,
      note: 'A violet flying fish whose wing fins shine every colour of the rainbow when it glides through the air. ' +
            'A school of them leaping at once looks like someone threw a handful of rainbows over the sea.',
      backColor: C(0.46, 0.22, 0.70), bellyColor: C(0.90, 0.86, 1.0), finColor: C(0.50, 0.90, 0.96),
      glow: 0.12,
      maxHealth: 8, schoolSize: 6, groups: 2.2, altitude: 40, cruiseSpeed: 2, sprintSpeed: 6, wagRate: 9,
      shape: { length: 0.32, height: 0.17, width: 0.08, noseSharpness: 0.6, dorsalFin: 0.08, ventralFin: 0.1,
               sideFin: 0.62, tailFork: 0.7, tailHeight: 0.4, eyeSize: 0.06 }
    }),
    fish('sailfish', 'Sailfish', 'abyss', 'arrow', {
      alsoIn: ['plateau', 'shallows'], planets: [3],
      note: 'A long blue fish with a spear for a nose and a huge sail of a fin along its back, blue with black spots. ' +
            'It folds the sail down to swim fast and throws it up to look big. The fastest fish in Earth\'s sea.',
      backColor: C(0.12, 0.20, 0.42), bellyColor: C(0.86, 0.88, 0.92), finColor: C(0.18, 0.36, 0.80),
      maxHealth: 50, schoolSize: 1, groups: 1, altitude: 6, cruiseSpeed: 2.6, sprintSpeed: 10, turnRate: 1.8,
      shape: { length: 2.4, height: 0.14, width: 0.09, noseSharpness: 1.0, jawLength: 0.24, dorsalFin: 0.34,
               sideFin: 0.1, tailFork: 0.85, tailHeight: 0.45, eyeSize: 0.03, spots: 14, spotSize: 0.022 }
    }),
    fish('boltsail', 'Bolt Sailfin', 'plateau', 'arrow', {
      alsoIn: ['abyss', 'kelp'], planets: [1],
      note: 'A grey sailfish with a sail like a sheet of riveted metal and a yellow lightning stripe down each side. ' +
            'It races about the plateau so fast you hear it before you see it.',
      backColor: C(0.36, 0.38, 0.42), bellyColor: C(0.80, 0.80, 0.76), finColor: C(0.56, 0.58, 0.62),
      stripeColor: C(1.0, 0.86, 0.2),
      maxHealth: 45, schoolSize: 1, groups: 1.2, altitude: 5, cruiseSpeed: 2.6, sprintSpeed: 10, turnRate: 1.8,
      shape: { length: 1.8, height: 0.14, width: 0.09, noseSharpness: 1.0, jawLength: 0.2, dorsalFin: 0.32,
               sideFin: 0.1, tailFork: 0.85, tailHeight: 0.45, eyeSize: 0.035, stripes: 1, boldStripes: true }
    }),
    fish('eclipsesail', 'Eclipse Sailfin', 'abyss', 'arrow', {
      alsoIn: ['plateau', 'meadow'], planets: [5],
      note: 'A sailfish split down the middle: its sail is black on one end and gold on the other, like the sun ' +
            'going behind a moon. It turns slowly in the deep, then shoots off faster than you can follow.',
      backColor: C(0.10, 0.10, 0.14), bellyColor: C(0.96, 0.82, 0.40), finColor: C(0.96, 0.72, 0.18),
      maxHealth: 50, schoolSize: 1, groups: 1, altitude: 6, cruiseSpeed: 2.4, sprintSpeed: 10, turnRate: 1.8,
      shape: { length: 2.1, height: 0.14, width: 0.09, noseSharpness: 1.0, jawLength: 0.22, dorsalFin: 0.36,
               sideFin: 0.1, tailFork: 0.85, tailHeight: 0.45, eyeSize: 0.03 }
    }),
    fish('magmasail', 'Magma Sailfin', 'vents', 'arrow', {
      alsoIn: ['abyss', 'plateau'], planets: [2],
      note: 'A sailfish with a sail like a sheet of cooling lava - black with glowing orange cracks. It hunts small ' +
            'fish around the vents, slashing at them with its sword of a nose.',
      backColor: C(0.14, 0.10, 0.10), bellyColor: C(0.40, 0.24, 0.18), finColor: C(1.0, 0.40, 0.10),
      glow: 0.2, spotColor: C(1.0, 0.56, 0.12),
      maxHealth: 50, schoolSize: 1, groups: 1, altitude: 6, cruiseSpeed: 2.4, sprintSpeed: 10, turnRate: 1.8,
      shape: { length: 2, height: 0.14, width: 0.09, noseSharpness: 1.0, jawLength: 0.22, dorsalFin: 0.34,
               sideFin: 0.1, tailFork: 0.85, tailHeight: 0.45, eyeSize: 0.03, spots: 16, spotSize: 0.02 }
    }),
    fish('betta', 'Betta', 'coral', 'torpedo', {
      alsoIn: ['shallows', 'meadow'], planets: [3],
      note: 'A small fish wearing far more fin than it needs: a huge flowing tail and long veils above and below, in ' +
            'deep blue and red. It drifts more than it swims, and it flares everything at once at any fish that comes near.',
      backColor: C(0.12, 0.18, 0.62), bellyColor: C(0.40, 0.14, 0.40), finColor: C(0.80, 0.10, 0.26),
      maxHealth: 8, schoolSize: 1, groups: 2.5, altitude: 1.5, cruiseSpeed: 0.6, sprintSpeed: 2.5, wagRate: 3,
      shape: { length: 0.16, height: 0.2, width: 0.07, noseSharpness: 0.3, dorsalFin: 0.34, ventralFin: 0.32,
               sideFin: 0.12, tailFork: 0, tailHeight: 0.9, tailSweep: 0.55, eyeSize: 0.06 }
    }),
    fish('cinderbetta', 'Cinder Betta', 'coral', 'torpedo', {
      alsoIn: ['vents', 'shallows'], planets: [2],
      note: 'A betta from Vireth, black as soot with huge veils of fin that fade from orange to glowing yellow at the ' +
            'edges. When it flares them it looks like a little fire burning underwater.',
      backColor: C(0.12, 0.08, 0.06), bellyColor: C(0.40, 0.16, 0.08), finColor: C(1.0, 0.62, 0.10),
      glow: 0.18,
      maxHealth: 8, schoolSize: 1, groups: 2.5, altitude: 1.5, cruiseSpeed: 0.6, sprintSpeed: 2.5, wagRate: 3,
      shape: { length: 0.18, height: 0.2, width: 0.07, noseSharpness: 0.3, dorsalFin: 0.36, ventralFin: 0.34,
               sideFin: 0.12, tailFork: 0, tailHeight: 0.95, tailSweep: 0.6, eyeSize: 0.06 }
    }),
    fish('starveil', 'Starveil', 'coldreef', 'torpedo', {
      alsoIn: ['coral', 'meadow'], planets: [5],
      note: 'A slow, beautiful fish with a long sweeping veil of a tail, deep blue and speckled with little glowing ' +
            'white dots like a night sky. At night you can follow one by the stars it carries.',
      backColor: C(0.06, 0.08, 0.26), bellyColor: C(0.20, 0.24, 0.50), finColor: C(0.20, 0.28, 0.70),
      spotColor: C(1.0, 1.0, 1.0), glow: 0.3,
      maxHealth: 10, schoolSize: 1, groups: 2.2, altitude: 2, cruiseSpeed: 0.6, sprintSpeed: 2.5, wagRate: 3,
      shape: { length: 0.24, height: 0.2, width: 0.08, noseSharpness: 0.3, dorsalFin: 0.3, ventralFin: 0.28,
               sideFin: 0.12, tailFork: 0, tailHeight: 0.9, tailSweep: 0.6, eyeSize: 0.06, spots: 24, spotSize: 0.016 }
    }),
    fish('frostveil', 'Frostveil', 'coldreef', 'torpedo', {
      alsoIn: ['kelp', 'meadow'], planets: [4],
      note: 'A pale little fish with long, lacy veils of fin like frost on a window. It hangs very still in the cold ' +
            'water, and its veils drift around it as if it were made of snow.',
      backColor: C(0.80, 0.88, 0.96), bellyColor: C(0.96, 0.98, 1.0), finColor: C(0.70, 0.86, 1.0),
      eyeColor: C(0.12, 0.24, 0.46),
      maxHealth: 8, schoolSize: 1, groups: 2.5, altitude: 1.5, cruiseSpeed: 0.5, sprintSpeed: 2.4, wagRate: 3,
      shape: { length: 0.18, height: 0.2, width: 0.07, noseSharpness: 0.3, dorsalFin: 0.32, ventralFin: 0.3,
               sideFin: 0.14, tailFork: 0, tailHeight: 0.85, tailSweep: 0.55, eyeSize: 0.06 }
    }),
    fish('gearlion', 'Gear Lionfish', 'coral', 'torpedo', {
      alsoIn: ['boulders', 'plateau'], planets: [1],
      note: 'A lionfish striped in rust and cream, with big fan fins and a crest of spines like the teeth of a gear. ' +
            'It hovers by the scrap, proud and slow. It does not look for trouble, but the spines sting.',
      backColor: C(0.60, 0.26, 0.12), bellyColor: C(0.96, 0.88, 0.76), finColor: C(0.86, 0.50, 0.28),
      maxHealth: 20, schoolSize: 1, groups: 2, altitude: 1.6, cruiseSpeed: 0.5, sprintSpeed: 2.2, wagRate: 3,
      shape: { length: 0.36, height: 0.26, width: 0.12, noseSharpness: 0.35, dorsalFin: 0.3, ventralFin: 0.16,
               sideFin: 0.36, tailFork: 0, tailHeight: 0.4, stripes: 6, boldStripes: true, backSpikes: 9, eyeSize: 0.05 }
    }),
    fish('icefanangel', 'Icefan Angel', 'coldreef', 'disc', {
      alsoIn: ['coral', 'kelp'], planets: [4],
      note: 'A tall, thin angelfish in white and pale blue, with fins above and below that reach back past its tail ' +
            'like the points of a snowflake.',
      backColor: C(0.78, 0.86, 0.96), bellyColor: C(0.96, 0.98, 1.0), finColor: C(0.56, 0.74, 0.96),
      schoolSize: 2, groups: 2.5, altitude: 2,
      shape: { length: 0.24, height: 0.5, width: 0.06, bellyPosition: 0.45, noseSharpness: 0.4, dorsalFin: 0.5,
               ventralFin: 0.46, sideFin: 0.1, tailFork: 0.3, stripes: 2, eyeSize: 0.06 }
    }),
    // --- Whiskers, banners and crests ---------------------------------------------
    fish('catfish', 'Catfish', 'meadow', 'torpedo', {
      alsoIn: ['kelp', 'boulders'], planets: [3], diet: 'scavenger',
      note: 'A heavy grey-brown fish with a wide flat head and long whiskers hanging from its chin. It grubs along the bottom feeling for food with its whiskers, and eats almost anything.',
      backColor: C(0.32, 0.30, 0.26), bellyColor: C(0.80, 0.76, 0.66), finColor: C(0.30, 0.28, 0.24),
      maxHealth: 30, schoolSize: 1, groups: 2, altitude: 0.8, cruiseSpeed: 0.7, sprintSpeed: 3, turnRate: 1.6, wagRate: 4,
      shape: { length: 0.7, height: 0.16, width: 0.17, bellyPosition: 0.3, noseSharpness: 0.05, crossSection: 2.2,
               tailFork: 0.15, tailHeight: 0.26, dorsalFin: 0.12, ventralFin: 0.1, sideFin: 0.14, eyeSize: 0.025,
               eyeHeight: 0.6, barbels: 0.32, barbelPairs: 2 }
    }),
    fish('boltcat', 'Bolt Whiskerfish', 'boulders', 'torpedo', {
      alsoIn: ['plateau', 'kelp'], planets: [1], diet: 'scavenger',
      note: 'A catfish of Staqrust, dull steel grey with a row of rivet-like dots, and whiskers like bent copper wire. It noses around the scrap piles all day looking for something to eat.',
      backColor: C(0.40, 0.42, 0.44), bellyColor: C(0.70, 0.70, 0.68), finColor: C(0.80, 0.50, 0.24),
      spotColor: C(0.75, 0.75, 0.72),
      maxHealth: 30, schoolSize: 1, groups: 2, altitude: 0.8, cruiseSpeed: 0.7, sprintSpeed: 3, turnRate: 1.6, wagRate: 4,
      shape: { length: 0.7, height: 0.16, width: 0.17, bellyPosition: 0.3, noseSharpness: 0.05, crossSection: 2.2,
               tailFork: 0.15, tailHeight: 0.26, dorsalFin: 0.12, ventralFin: 0.1, sideFin: 0.14, eyeSize: 0.025,
               eyeHeight: 0.6, barbels: 0.32, barbelPairs: 2 }
    }),
    fish('lavacat', 'Lava Whiskerfish', 'vents', 'torpedo', {
      alsoIn: ['plateau', 'abyss'], planets: [2], diet: 'scavenger',
      note: 'A black catfish whose whiskers glow orange at the tips like matches. It warms itself by the vents and feels about in the hot ash for food.',
      backColor: C(0.10, 0.08, 0.08), bellyColor: C(0.36, 0.20, 0.14), finColor: C(1.0, 0.46, 0.12),
      glow: 0.2,
      maxHealth: 30, schoolSize: 1, groups: 2, altitude: 0.8, cruiseSpeed: 0.7, sprintSpeed: 3, turnRate: 1.6, wagRate: 4,
      shape: { length: 0.7, height: 0.16, width: 0.17, bellyPosition: 0.3, noseSharpness: 0.05, crossSection: 2.2,
               tailFork: 0.15, tailHeight: 0.26, dorsalFin: 0.12, ventralFin: 0.1, sideFin: 0.14, eyeSize: 0.025,
               eyeHeight: 0.6, barbels: 0.32, barbelPairs: 2 }
    }),
    fish('frostcat', 'Frost Whiskerfish', 'meadow', 'torpedo', {
      alsoIn: ['kelp', 'trench'], planets: [4], diet: 'scavenger',
      note: 'A fat pale catfish with long white whiskers, like an old man with a frosty beard. It moves slowly along the snowy mud and is never in a hurry.',
      backColor: C(0.70, 0.76, 0.82), bellyColor: C(0.95, 0.97, 1.0), finColor: C(0.86, 0.92, 1.0),
      maxHealth: 30, schoolSize: 1, groups: 2, altitude: 0.8, cruiseSpeed: 0.7, sprintSpeed: 3, turnRate: 1.6, wagRate: 4,
      shape: { length: 0.8, height: 0.16, width: 0.17, bellyPosition: 0.3, noseSharpness: 0.05, crossSection: 2.2,
               tailFork: 0.15, tailHeight: 0.26, dorsalFin: 0.12, ventralFin: 0.1, sideFin: 0.14, eyeSize: 0.025,
               eyeHeight: 0.6, barbels: 0.32, barbelPairs: 2 }
    }),
    fish('voidcat', 'Void Whiskerfish', 'abyss', 'torpedo', {
      alsoIn: ['trench', 'meadow'], planets: [5], diet: 'scavenger',
      note: 'A catfish as dark as the deep sea, with violet whiskers that shine faintly. It feels its way through the black water where its eyes are no use.',
      backColor: C(0.08, 0.06, 0.14), bellyColor: C(0.20, 0.16, 0.30), finColor: C(0.62, 0.38, 1.0),
      glow: 0.25,
      maxHealth: 30, schoolSize: 1, groups: 2, altitude: 0.8, cruiseSpeed: 0.7, sprintSpeed: 3, turnRate: 1.6, wagRate: 4,
      shape: { length: 0.7, height: 0.16, width: 0.17, bellyPosition: 0.3, noseSharpness: 0.05, crossSection: 2.2,
               tailFork: 0.15, tailHeight: 0.26, dorsalFin: 0.12, ventralFin: 0.1, sideFin: 0.14, eyeSize: 0.025,
               eyeHeight: 0.6, barbels: 0.32, barbelPairs: 2 }
    }),
    fish('bannerfish', 'Bannerfish', 'coral', 'disc', {
      alsoIn: ['shallows'], planets: [3],
      note: 'A tall white reef fish with two black bands and a yellow tail. One spine of its back fin grows into a long white streamer that trails behind it like a flag.',
      backColor: C(0.96, 0.96, 0.92), bellyColor: C(0.98, 0.98, 0.96), finColor: C(1.0, 0.86, 0.20), stripeColor: C(0.08, 0.08, 0.10),
      schoolSize: 3, groups: 2.5, altitude: 2.5, cruiseSpeed: 1.1,
      shape: { length: 0.24, height: 0.44, width: 0.06, bellyPosition: 0.42, noseSharpness: 0.75, tailFork: 0.2,
               dorsalFin: 0.2, ventralFin: 0.16, sideFin: 0.1, stripes: 2, boldStripes: true, eyeSize: 0.055, banner: 0.9 }
    }),
    fish('scrapbanner', 'Scrap Bannerfish', 'coral', 'disc', {
      alsoIn: ['boulders', 'kelp'], planets: [1],
      note: 'A bannerfish striped like warning tape, rust and cream, with a long streamer of a fin that waves behind it as it picks at the scrap.',
      backColor: C(0.90, 0.80, 0.62), bellyColor: C(0.96, 0.90, 0.78), finColor: C(0.86, 0.46, 0.20), stripeColor: C(0.56, 0.24, 0.10),
      schoolSize: 3, groups: 2.5, altitude: 2.5, cruiseSpeed: 1.1,
      shape: { length: 0.24, height: 0.44, width: 0.06, bellyPosition: 0.42, noseSharpness: 0.75, tailFork: 0.2,
               dorsalFin: 0.2, ventralFin: 0.16, sideFin: 0.1, stripes: 2, boldStripes: true, eyeSize: 0.055, banner: 0.9 }
    }),
    fish('emberbanner', 'Ember Bannerfish', 'coral', 'disc', {
      alsoIn: ['vents', 'shallows'], planets: [2],
      note: 'A bannerfish black as soot with glowing orange bands, trailing a streamer of fin like a ribbon of flame.',
      backColor: C(0.12, 0.08, 0.06), bellyColor: C(0.30, 0.16, 0.10), finColor: C(1.0, 0.50, 0.12), stripeColor: C(1.0, 0.45, 0.10),
      glow: 0.15,
      schoolSize: 3, groups: 2.5, altitude: 2.5, cruiseSpeed: 1.1,
      shape: { length: 0.24, height: 0.44, width: 0.06, bellyPosition: 0.42, noseSharpness: 0.75, tailFork: 0.2,
               dorsalFin: 0.2, ventralFin: 0.16, sideFin: 0.1, stripes: 2, boldStripes: true, eyeSize: 0.055, banner: 0.9 }
    }),
    fish('icebanner', 'Ice Bannerfish', 'coldreef', 'disc', {
      alsoIn: ['kelp', 'coral'], planets: [4],
      note: 'A bannerfish in white and frosty blue, its long streamer clear like a thread of ice.',
      backColor: C(0.88, 0.94, 1.0), bellyColor: C(0.98, 1.0, 1.0), finColor: C(0.70, 0.86, 1.0), stripeColor: C(0.36, 0.56, 0.86),
      schoolSize: 3, groups: 2.5, altitude: 2.5, cruiseSpeed: 1.1,
      shape: { length: 0.24, height: 0.44, width: 0.06, bellyPosition: 0.42, noseSharpness: 0.75, tailFork: 0.2,
               dorsalFin: 0.2, ventralFin: 0.16, sideFin: 0.1, stripes: 2, boldStripes: true, eyeSize: 0.055, banner: 0.9 }
    }),
    fish('twinbanner', 'Twin-Sun Bannerfish', 'coldreef', 'disc', {
      alsoIn: ['coral', 'meadow'], planets: [5],
      note: 'A bannerfish half gold and half violet, with two streamers of fin - one for each of the suns of its world.',
      backColor: C(0.98, 0.80, 0.30), bellyColor: C(0.60, 0.40, 0.90), finColor: C(0.98, 0.80, 0.30), stripeColor: C(0.40, 0.20, 0.70),
      glow: 0.1,
      schoolSize: 3, groups: 2.5, altitude: 2.5, cruiseSpeed: 1.1,
      shape: { length: 0.24, height: 0.44, width: 0.06, bellyPosition: 0.42, noseSharpness: 0.75, tailFork: 0.2,
               dorsalFin: 0.2, ventralFin: 0.16, sideFin: 0.1, stripes: 2, boldStripes: true, eyeSize: 0.055, banner: 0.9 }
    }),
    fish('oarfish', 'Oarfish', 'abyss', 'ribbon', {
      alsoIn: ['trench', 'plateau'], planets: [3], peaceful: true,
      note: 'The longest bony fish in the sea: a silver ribbon six metres long, with a bright red crest of fin running the whole length of its back and a tall red plume on its head. It hangs upright in the deep and ripples slowly along. Gentle and harmless.',
      backColor: C(0.72, 0.74, 0.80), bellyColor: C(0.92, 0.94, 0.98), finColor: C(0.92, 0.14, 0.16), crestColor: C(0.92, 0.14, 0.16),
      maxHealth: 70, schoolSize: 1, groups: 0.8, altitude: 10, cruiseSpeed: 0.7, sprintSpeed: 2.5, turnRate: 0.9, wagRate: 2,
      shape: { length: 6, height: 0.045, width: 0.02, noseSharpness: 0.3, tailFork: 0, tailHeight: 0.03, tailSweep: 0.05,
               dorsalFin: 0, sideFin: 0.02, eyeSize: 0.012, crest: 0.035, bodySegments: 8, bodySwing: 0.3, spineSegments: 34 }
    }),
    fish('rustoar', 'Rust Oarfish', 'abyss', 'ribbon', {
      alsoIn: ['trench', 'plateau'], planets: [1], peaceful: true,
      note: 'A long ribbon of a fish the colour of tarnished copper, with a rusty orange crest down its whole back. It drifts through the deep plateau like a loose cable.',
      backColor: C(0.56, 0.40, 0.28), bellyColor: C(0.80, 0.66, 0.50), finColor: C(0.86, 0.40, 0.14), crestColor: C(0.86, 0.40, 0.14),
      maxHealth: 70, schoolSize: 1, groups: 0.8, altitude: 10, cruiseSpeed: 0.7, sprintSpeed: 2.5, turnRate: 0.9, wagRate: 2,
      shape: { length: 6, height: 0.045, width: 0.02, noseSharpness: 0.3, tailFork: 0, tailHeight: 0.03, tailSweep: 0.05,
               dorsalFin: 0, sideFin: 0.02, eyeSize: 0.012, crest: 0.035, bodySegments: 8, bodySwing: 0.3, spineSegments: 34 }
    }),
    fish('flareoar', 'Flare Oarfish', 'abyss', 'ribbon', {
      alsoIn: ['vents', 'trench'], planets: [2], peaceful: true,
      note: 'A black oarfish with a crest of fin that burns bright orange from end to end. Seen from far off in the dark, it looks like a crack of lava drifting through the water.',
      backColor: C(0.12, 0.10, 0.10), bellyColor: C(0.30, 0.20, 0.16), finColor: C(1.0, 0.50, 0.10), crestColor: C(1.0, 0.50, 0.10),
      glow: 0.3,
      maxHealth: 70, schoolSize: 1, groups: 0.8, altitude: 10, cruiseSpeed: 0.7, sprintSpeed: 2.5, turnRate: 0.9, wagRate: 2,
      shape: { length: 6, height: 0.045, width: 0.02, noseSharpness: 0.3, tailFork: 0, tailHeight: 0.03, tailSweep: 0.05,
               dorsalFin: 0, sideFin: 0.02, eyeSize: 0.012, crest: 0.035, bodySegments: 8, bodySwing: 0.3, spineSegments: 34 }
    }),
    fish('glacieroar', 'Glacier Oarfish', 'trench', 'ribbon', {
      alsoIn: ['abyss', 'kelp'], planets: [4], peaceful: true,
      note: 'A pale blue oarfish with a white crest, six metres of it, drifting under the ice so slowly it seems to be frozen in place.',
      backColor: C(0.62, 0.74, 0.86), bellyColor: C(0.90, 0.95, 1.0), finColor: C(0.95, 0.98, 1.0), crestColor: C(0.95, 0.98, 1.0),
      maxHealth: 70, schoolSize: 1, groups: 0.8, altitude: 10, cruiseSpeed: 0.7, sprintSpeed: 2.5, turnRate: 0.9, wagRate: 2,
      shape: { length: 6, height: 0.045, width: 0.02, noseSharpness: 0.3, tailFork: 0, tailHeight: 0.03, tailSweep: 0.05,
               dorsalFin: 0, sideFin: 0.02, eyeSize: 0.012, crest: 0.035, bodySegments: 8, bodySwing: 0.3, spineSegments: 34 }
    }),
    fish('auroraoar', 'Aurora Oarfish', 'abyss', 'ribbon', {
      alsoIn: ['meadow', 'trench'], planets: [5], peaceful: true,
      note: 'An oarfish whose long crest glows green and violet, rippling like the northern lights. Seeing one is said to be good luck.',
      backColor: C(0.20, 0.20, 0.34), bellyColor: C(0.50, 0.70, 0.66), finColor: C(0.40, 1.0, 0.70), crestColor: C(0.40, 1.0, 0.70),
      glow: 0.35,
      maxHealth: 70, schoolSize: 1, groups: 0.8, altitude: 10, cruiseSpeed: 0.7, sprintSpeed: 2.5, turnRate: 0.9, wagRate: 2,
      shape: { length: 6, height: 0.045, width: 0.02, noseSharpness: 0.3, tailFork: 0, tailHeight: 0.03, tailSweep: 0.05,
               dorsalFin: 0, sideFin: 0.02, eyeSize: 0.012, crest: 0.035, bodySegments: 8, bodySwing: 0.3, spineSegments: 34 }
    }),
    fish('mandarinfish', 'Mandarin Fish', 'coral', 'bulb', {
      alsoIn: ['shallows'], planets: [3],
      note: 'A tiny fish painted like a stained-glass window: swirls of orange and electric blue all over, with big round fins. It shuffles shyly about the coral and comes out at dusk.',
      backColor: C(0.10, 0.40, 0.90), bellyColor: C(1.0, 0.50, 0.12), finColor: C(1.0, 0.56, 0.16),
      stripeColor: C(1.0, 0.50, 0.12), spotColor: C(0.10, 0.80, 0.90),
      maxHealth: 6, schoolSize: 1, groups: 2.5, altitude: 0.8, cruiseSpeed: 0.5, sprintSpeed: 2, wagRate: 4,
      shape: { length: 0.08, height: 0.36, width: 0.3, bellyPosition: 0.4, noseSharpness: 0.2, tailFork: 0, tailHeight: 0.4,
               dorsalFin: 0.3, ventralFin: 0.24, sideFin: 0.3, stripes: 5, spots: 14, spotSize: 0.022, eyeSize: 0.09 }
    }),
    // --- Mix and match: new looks from old parts -----------------------------------
    fish('whiskerlamp', 'Whisker Lamp', 'trench', 'torpedo', {
      alsoIn: ['abyss'], planets: [5], diet: 'ambusher', lureColor: C(0.5, 1.0, 0.9), glow: 0.3,
      note: 'A deep-sea catfish with long whiskers AND a glowing lure on a stalk over its head. Small fish swim up to ' +
            'the light, bump into the whiskers, and that is the last thing they do.',
      backColor: C(0.10, 0.10, 0.16), bellyColor: C(0.24, 0.22, 0.32), finColor: C(0.30, 0.60, 0.70),
      maxHealth: 30, schoolSize: 1, groups: 1.8, altitude: 1, cruiseSpeed: 0.6, sprintSpeed: 3.5,
      shape: { length: 0.7, height: 0.18, width: 0.18, bellyPosition: 0.3, noseSharpness: 0.05, crossSection: 2.2,
               tailFork: 0.1, dorsalFin: 0.08, sideFin: 0.14, eyeSize: 0.02, lure: true, barbels: 0.36, barbelPairs: 2 }
    }),
    fish('silkbanner', 'Silk Bannerfish', 'coral', 'disc', {
      alsoIn: ['shallows', 'meadow'], planets: [3],
      note: 'A bannerfish that has gone all out: a long silky streamer off its back AND a huge flowing veil of a tail, ' +
            'both pale pink. It moves through the reef like a dancer trailing scarves.',
      backColor: C(0.98, 0.86, 0.90), bellyColor: C(1.0, 0.96, 0.96), finColor: C(1.0, 0.62, 0.74), stripeColor: C(0.80, 0.30, 0.46),
      schoolSize: 2, groups: 2.2, altitude: 2, cruiseSpeed: 0.8,
      shape: { length: 0.24, height: 0.42, width: 0.06, bellyPosition: 0.42, noseSharpness: 0.7, tailFork: 0,
               tailHeight: 0.8, tailSweep: 0.5, dorsalFin: 0.2, ventralFin: 0.2, stripes: 1, boldStripes: true,
               eyeSize: 0.055, banner: 1.0 }
    }),
    fish('moorishidol', 'Moorish Idol', 'coral', 'disc', {
      alsoIn: ['shallows'], planets: [3],
      note: 'A tall reef fish in bold black, white and yellow bands, with a long pointed snout and one spine of its ' +
            'back fin drawn out into a white streamer longer than the fish. Every reef has a few, always in pairs.',
      backColor: C(0.98, 0.94, 0.80), bellyColor: C(1.0, 0.98, 0.94), finColor: C(1.0, 0.84, 0.10), stripeColor: C(0.06, 0.06, 0.08),
      schoolSize: 2, groups: 2.2, altitude: 2.5, cruiseSpeed: 1,
      shape: { length: 0.24, height: 0.5, width: 0.05, bellyPosition: 0.45, noseSharpness: 0.95, tailFork: 0.3,
               dorsalFin: 0.22, ventralFin: 0.18, stripes: 3, boldStripes: true, eyeSize: 0.05, banner: 1.2 }
    }),
    fish('moonfish', 'Moonfish', 'abyss', 'disc', {
      alsoIn: ['plateau'], planets: [3],
      note: 'A big round fish as flat as a dinner plate and nearly as wide as you are tall - silvery rose with white ' +
            'spots and bright red fins. It is one of the only fish that is warm-blooded, which keeps it quick in cold deep water.',
      backColor: C(0.56, 0.44, 0.62), bellyColor: C(0.96, 0.72, 0.68), finColor: C(0.94, 0.14, 0.16), spotColor: C(1, 1, 1),
      maxHealth: 70, schoolSize: 1, groups: 1, altitude: 8, cruiseSpeed: 1.3, sprintSpeed: 4,
      shape: { length: 1.8, height: 0.62, width: 0.14, bellyPosition: 0.45, noseSharpness: 0.3, tailFork: 0.6,
               dorsalFin: 0.18, ventralFin: 0.1, sideFin: 0.14, eyeSize: 0.04, spots: 30, spotSize: 0.012 }
    }),
    fish('stargazer', 'Stargazer', 'meadow', 'boxy', {
      alsoIn: ['shallows', 'plateau'], planets: [3], diet: 'ambusher',
      note: 'A lumpy brown fish that buries itself in the sand with only its eyes poking out - and its eyes are on ' +
            'top of its head, staring straight up, beside a wide grumpy mouth. When a fish passes over: gulp.',
      backColor: C(0.46, 0.38, 0.28), bellyColor: C(0.86, 0.80, 0.70), finColor: C(0.40, 0.34, 0.26), spotColor: C(0.92, 0.88, 0.80),
      maxHealth: 25, schoolSize: 1, groups: 2, altitude: 0.2, cruiseSpeed: 0.3, sprintSpeed: 3,
      shape: { length: 0.4, height: 0.2, width: 0.24, noseSharpness: 0.02, tailFork: 0, sideFin: 0.2, dorsalFin: 0.06,
               eyeSize: 0.05, eyeHeight: 0.95, eyePosition: 0.18, mouthLine: 0.03, spots: 20, spotSize: 0.02 }
    }),
    fish('thunderoar', 'Thunder Oarfish', 'abyss', 'ribbon', {
      alsoIn: ['plateau', 'trench'], planets: [1], peaceful: true, onlyIfHit: true, shock: true, shockDamage: 14,
      note: 'A steel-grey oarfish with a crackling yellow crest down its whole six-metre length. It never goes after ' +
            'anybody - but hit it and the whole crest flashes and it zaps you.',
      backColor: C(0.40, 0.42, 0.48), bellyColor: C(0.70, 0.72, 0.76), finColor: C(1.0, 0.92, 0.20), crestColor: C(1.0, 0.92, 0.20),
      glow: 0.25,
      maxHealth: 80, schoolSize: 1, groups: 0.8, altitude: 10, cruiseSpeed: 0.7, sprintSpeed: 2.5, turnRate: 0.9, wagRate: 2,
      shape: { length: 6, height: 0.045, width: 0.02, noseSharpness: 0.3, tailFork: 0, tailHeight: 0.03, tailSweep: 0.05,
               dorsalFin: 0, sideFin: 0.02, eyeSize: 0.012, crest: 0.04, bodySegments: 8, bodySwing: 0.3, spineSegments: 34 }
    }),
    fish('spikecrest', 'Spikecrest', 'vents', 'eel', {
      alsoIn: ['abyss', 'coral'], planets: [2], diet: 'ambusher', biteDamage: 6,
      note: 'A thick black eel with a ragged orange crest down its back and a row of spines poking up through it. ' +
            'It weaves between the vents looking for small fish, and it bites if you get in its way.',
      backColor: C(0.12, 0.08, 0.06), bellyColor: C(0.36, 0.20, 0.12), finColor: C(1.0, 0.42, 0.10), crestColor: C(1.0, 0.42, 0.10),
      glow: 0.12,
      maxHealth: 40, schoolSize: 1, groups: 1.5, altitude: 1.5, cruiseSpeed: 1, sprintSpeed: 4,
      shape: { length: 1.6, height: 0.07, width: 0.07, noseSharpness: 0.4, tailFork: 0, dorsalFin: 0, sideFin: 0.04,
               eyeSize: 0.025, crest: 0.05, backSpikes: 12, bodySegments: 6, bodySwing: 0.3, spineSegments: 28 }
    }),
    fish('voltwing', 'Voltwing', 'shallows', 'arrow', {
      alsoIn: ['vents', 'coral'], planets: [2], glider: true, onlyIfHit: true, shock: true, shockDamage: 8,
      note: 'A flying fish with wings that crackle with sparks. It leaps out of the hot sea and glides for metres, and ' +
            'anything that grabs one gets a nasty zap.',
      backColor: C(0.18, 0.14, 0.30), bellyColor: C(0.86, 0.84, 1.0), finColor: C(1.0, 0.90, 0.30), glow: 0.2,
      maxHealth: 8, schoolSize: 5, groups: 2, altitude: 40, cruiseSpeed: 2, sprintSpeed: 6, wagRate: 9,
      shape: { length: 0.32, height: 0.17, width: 0.08, noseSharpness: 0.6, dorsalFin: 0.08, ventralFin: 0.1,
               sideFin: 0.62, tailFork: 0.7, tailHeight: 0.4, eyeSize: 0.06 }
    }),
    fish('mirrorfin', 'Mirrorfin Flyer', 'shallows', 'arrow', {
      alsoIn: ['meadow', 'coldreef'], planets: [4], glider: true,
      note: 'A flying fish as shiny as a mirror, with wide clear wings. When a school of them leap out of the icy sea ' +
            'together the sun flashes off them like a handful of thrown coins.',
      backColor: C(0.72, 0.76, 0.82), bellyColor: C(0.98, 0.99, 1.0), finColor: C(0.86, 0.94, 1.0),
      maxHealth: 8, schoolSize: 7, groups: 2, altitude: 40, cruiseSpeed: 2, sprintSpeed: 6, wagRate: 9,
      shape: { length: 0.3, height: 0.17, width: 0.08, noseSharpness: 0.6, dorsalFin: 0.08, ventralFin: 0.1,
               sideFin: 0.6, tailFork: 0.7, tailHeight: 0.4, eyeSize: 0.065 }
    }),
    fish('puffveil', 'Puffveil', 'coldreef', 'bulb', {
      alsoIn: ['kelp', 'meadow'], planets: [4], puffs: true,
      note: 'A round little white puffer with a flowing veil of a tail, like a snowball wearing a wedding dress. ' +
            'Startle it and it blows up into a fluffy ball with the veil floating out behind.',
      backColor: C(0.90, 0.94, 0.98), bellyColor: C(1.0, 1.0, 1.0), finColor: C(0.72, 0.86, 1.0), spotColor: C(0.40, 0.60, 0.90),
      maxHealth: 18, schoolSize: 1, groups: 2.2, altitude: 2, cruiseSpeed: 0.5, sprintSpeed: 2, wagRate: 3,
      shape: { length: 0.3, height: 0.36, width: 0.32, bellyPosition: 0.42, noseSharpness: 0.05, crossSection: 2.1,
               tailFork: 0, tailHeight: 0.8, tailSweep: 0.5, dorsalFin: 0.16, ventralFin: 0.14, sideFin: 0.12,
               eyeSize: 0.08, spots: 16, spotSize: 0.02 }
    }),
    fish('tigerbetta', 'Tiger Betta', 'coral', 'torpedo', {
      alsoIn: ['kelp', 'boulders'], planets: [1],
      note: 'A betta striped orange and black like a tiger, with a huge flowing tail that is striped too. Small, ' +
            'fierce and very proud of itself.',
      backColor: C(1.0, 0.52, 0.10), bellyColor: C(1.0, 0.76, 0.40), finColor: C(1.0, 0.46, 0.08), stripeColor: C(0.08, 0.06, 0.04),
      maxHealth: 8, schoolSize: 1, groups: 2.5, altitude: 1.5, cruiseSpeed: 0.6, sprintSpeed: 2.5, wagRate: 3,
      shape: { length: 0.18, height: 0.2, width: 0.07, noseSharpness: 0.3, dorsalFin: 0.34, ventralFin: 0.32,
               sideFin: 0.12, tailFork: 0, tailHeight: 0.9, tailSweep: 0.55, stripes: 4, boldStripes: true, eyeSize: 0.06 }
    }),
    fish('glassbanner', 'Glass Bannerfish', 'coldreef', 'disc', {
      alsoIn: ['coral', 'meadow'], planets: [5], translucent: true, glow: 0.3,
      note: 'A bannerfish you can see right through, glowing faintly blue, with a streamer like a thread of light ' +
            'trailing behind it. In a school they look like ghosts of fish.',
      backColor: C(0.60, 0.80, 1.0), bellyColor: C(0.86, 0.94, 1.0), finColor: C(0.70, 0.90, 1.0), stripeColor: C(0.30, 0.50, 0.90),
      schoolSize: 4, groups: 2.2, altitude: 2.5, cruiseSpeed: 1,
      shape: { length: 0.24, height: 0.44, width: 0.06, bellyPosition: 0.42, noseSharpness: 0.75, tailFork: 0.2,
               dorsalFin: 0.2, ventralFin: 0.16, stripes: 2, eyeSize: 0.055, banner: 0.9 }
    }),
    fish('rubyveil', 'Ruby Veil', 'coral', 'torpedo', {
      alsoIn: ['coldreef', 'shallows'], planets: [5], glow: 0.15,
      note: 'A deep red fish with veils of fin above, below and behind, edged in gold. It looks like a jewel drifting ' +
            'over the reef, and it knows it.',
      backColor: C(0.60, 0.04, 0.10), bellyColor: C(0.80, 0.16, 0.20), finColor: C(1.0, 0.72, 0.20),
      maxHealth: 10, schoolSize: 1, groups: 2.2, altitude: 2, cruiseSpeed: 0.6, sprintSpeed: 2.5, wagRate: 3,
      shape: { length: 0.24, height: 0.22, width: 0.08, noseSharpness: 0.3, dorsalFin: 0.34, ventralFin: 0.32,
               sideFin: 0.12, tailFork: 0, tailHeight: 0.9, tailSweep: 0.6, eyeSize: 0.06 }
    }),
    fish('scrapstar', 'Scrap Stargazer', 'boulders', 'boxy', {
      alsoIn: ['plateau', 'meadow'], planets: [1], diet: 'ambusher',
      note: 'A stargazer of Staqrust, rust-red and lumpy like a lump of old metal, buried in the gravel with its eyes ' +
            'on top staring up. More than one diver has stepped on what they thought was a bolt.',
      backColor: C(0.50, 0.26, 0.16), bellyColor: C(0.80, 0.64, 0.50), finColor: C(0.46, 0.26, 0.16), spotColor: C(0.30, 0.16, 0.10),
      maxHealth: 25, schoolSize: 1, groups: 2, altitude: 0.2, cruiseSpeed: 0.3, sprintSpeed: 3,
      shape: { length: 0.42, height: 0.2, width: 0.24, noseSharpness: 0.02, tailFork: 0, sideFin: 0.2, dorsalFin: 0.06,
               eyeSize: 0.05, eyeHeight: 0.95, eyePosition: 0.18, mouthLine: 0.03, spots: 20, spotSize: 0.024 }
    }),
    fish('frostbarbel', 'Frost Bannerwhisker', 'kelp', 'torpedo', {
      alsoIn: ['coldreef', 'farkelp'], planets: [4], diet: 'scavenger',
      note: 'A slim pale-blue fish with whiskers under its chin and a long white streamer off its back. It noses ' +
            'about the icekelp roots, its streamer waving above it like a little flag.',
      backColor: C(0.56, 0.70, 0.86), bellyColor: C(0.92, 0.96, 1.0), finColor: C(0.90, 0.96, 1.0),
      maxHealth: 12, schoolSize: 3, groups: 2.2, altitude: 1, cruiseSpeed: 0.9, sprintSpeed: 3.5,
      shape: { length: 0.36, height: 0.18, width: 0.1, noseSharpness: 0.3, tailFork: 0.4, dorsalFin: 0.14,
               sideFin: 0.12, eyeSize: 0.05, barbels: 0.22, barbelPairs: 1, banner: 0.8 }
    }),
    // --- More reef and deep fish ---------------------------------------------------
    fish('cowfish', 'Longhorn Cowfish', 'coral', 'boxy', {
      alsoIn: ['shallows', 'meadow'], planets: [3],
      note: 'A yellow box with blue spots and a little horn sticking forward off its face, like a cow\'s. It ' +
            'hovers about the reef by fanning its tiny fins, and it cannot turn quickly at all.',
      backColor: C(1.0, 0.80, 0.12), bellyColor: C(1.0, 0.92, 0.50), finColor: C(1.0, 0.76, 0.20), spotColor: C(0.20, 0.50, 0.90),
      maxHealth: 12, schoolSize: 1, groups: 2.2, altitude: 2, cruiseSpeed: 0.4, sprintSpeed: 1.6, turnRate: 1.2,
      shape: { length: 0.3, height: 0.22, width: 0.2, crossSection: 4, noseSharpness: 0.05, tailFork: 0, tailHeight: 0.5,
               dorsalFin: 0.08, sideFin: 0.1, eyeSize: 0.06, eyeRing: true, spots: 24, spotSize: 0.02, tusk: 0.14 }
    }),
    fish('unicornfish', 'Unicornfish', 'coral', 'disc', {
      alsoIn: ['boulders', 'shallows'], planets: [3],
      note: 'A grey-blue fish with a long horn sticking straight out of its forehead. Nobody is quite sure what the ' +
            'horn is for - it might just be for showing off.',
      backColor: C(0.40, 0.50, 0.60), bellyColor: C(0.70, 0.78, 0.84), finColor: C(0.30, 0.50, 0.80),
      schoolSize: 4, groups: 2, altitude: 3, cruiseSpeed: 1.2,
      shape: { length: 0.4, height: 0.3, width: 0.08, bellyPosition: 0.45, noseSharpness: 0.5, tailFork: 0.5,
               dorsalFin: 0.12, ventralFin: 0.1, eyeSize: 0.045, tusk: 0.3 }
    }),
    fish('searobin', 'Sea Robin', 'meadow', 'torpedo', {
      alsoIn: ['shallows', 'plateau'], planets: [3], diet: 'scavenger',
      note: 'A fish that walks. It has little finger-like legs under its chin and tiptoes across the sand on them, ' +
            'feeling for food, with huge blue wings of fins spread out at its sides like a bird about to fly.',
      backColor: C(0.60, 0.36, 0.24), bellyColor: C(0.92, 0.84, 0.74), finColor: C(0.20, 0.50, 0.90), spotColor: C(0.40, 0.20, 0.12),
      maxHealth: 14, schoolSize: 2, groups: 2.2, altitude: 0.3, cruiseSpeed: 0.5, sprintSpeed: 3,
      shape: { length: 0.36, height: 0.16, width: 0.14, noseSharpness: 0.1, tailFork: 0.2, dorsalFin: 0.12,
               sideFin: 0.5, eyeSize: 0.05, eyeHeight: 0.8, legPairs: 3, legScale: 0.14, spots: 16, spotSize: 0.02 }
    }),
    fish('frogfish', 'Frogfish', 'coral', 'bulb', {
      alsoIn: ['kelp', 'boulders'], planets: [3], diet: 'ambusher', lureColor: C(1.0, 0.8, 0.5),
      note: 'A lumpy, warty pink blob that looks exactly like a sponge. It sits still waving a little lure over its ' +
            'head, and when a fish comes close its mouth opens faster than you can blink.',
      backColor: C(0.96, 0.46, 0.56), bellyColor: C(1.0, 0.70, 0.70), finColor: C(0.90, 0.40, 0.50), spotColor: C(0.70, 0.22, 0.30),
      maxHealth: 20, schoolSize: 1, groups: 1.8, altitude: 0.6, cruiseSpeed: 0.2, sprintSpeed: 2,
      shape: { length: 0.3, height: 0.28, width: 0.24, bellyPosition: 0.4, noseSharpness: 0.02, crossSection: 2.2,
               tailFork: 0, sideFin: 0.16, dorsalFin: 0.1, eyeSize: 0.03, lure: true, spots: 30, spotSize: 0.024, mouthLine: 0.04 }
    }),
    fish('batfish', 'Batfish', 'coral', 'disc', {
      alsoIn: ['shallows'], planets: [3],
      note: 'A tall silver fish with enormous back and belly fins that make it taller than it is long. Batfish are ' +
            'curious and swim right up to divers to have a look.',
      backColor: C(0.78, 0.80, 0.82), bellyColor: C(0.96, 0.96, 0.96), finColor: C(0.30, 0.30, 0.34), stripeColor: C(0.18, 0.18, 0.20),
      schoolSize: 5, groups: 2, altitude: 3, cruiseSpeed: 0.8,
      shape: { length: 0.36, height: 0.44, width: 0.06, bellyPosition: 0.45, noseSharpness: 0.6, tailFork: 0.1,
               dorsalFin: 0.4, ventralFin: 0.4, eyeSize: 0.05, stripes: 2, boldStripes: true }
    }),
    fish('discus', 'Discus', 'meadow', 'disc', {
      alsoIn: ['kelp', 'shallows'], planets: [3],
      note: 'A perfectly round, flat fish covered in wavy turquoise and red lines, like a painted dinner plate.',
      backColor: C(0.94, 0.36, 0.20), bellyColor: C(1.0, 0.60, 0.36), finColor: C(0.20, 0.80, 0.80), stripeColor: C(0.10, 0.80, 0.80),
      schoolSize: 4, groups: 2, altitude: 2, cruiseSpeed: 0.7,
      shape: { length: 0.2, height: 0.42, width: 0.05, bellyPosition: 0.5, noseSharpness: 0.2, tailFork: 0,
               dorsalFin: 0.12, ventralFin: 0.12, eyeSize: 0.06, stripes: 7 }
    }),
    fish('sweetlips', 'Harlequin Sweetlips', 'coral', 'torpedo', {
      alsoIn: ['boulders'], planets: [3],
      note: 'A fat white fish with big black spots and thick rubbery lips, which it uses to suck little animals out ' +
            'of the sand. It always looks like it is about to give you a kiss.',
      backColor: C(0.96, 0.94, 0.90), bellyColor: C(1, 1, 1), finColor: C(0.96, 0.84, 0.30), spotColor: C(0.05, 0.05, 0.05),
      maxHealth: 16, schoolSize: 2, groups: 2, altitude: 2, cruiseSpeed: 0.8,
      shape: { length: 0.5, height: 0.2, width: 0.12, noseSharpness: 0.2, tailFork: 0.1, dorsalFin: 0.12,
               eyeSize: 0.04, spots: 24, spotSize: 0.04, mouthLine: 0.05 }
    }),
    fish('rustgrouper', 'Rust Grouper', 'boulders', 'torpedo', {
      alsoIn: ['trench', 'plateau'], planets: [1], diet: 'ambusher', biteDamage: 8,
      note: 'A huge lazy grouper the colour of old iron, as big as a diver, lurking in the gaps between the boulders. ' +
            'It swallows anything that fits in its mouth, and that mouth is very big.',
      backColor: C(0.42, 0.24, 0.14), bellyColor: C(0.66, 0.46, 0.32), finColor: C(0.36, 0.20, 0.12), spotColor: C(0.70, 0.50, 0.30),
      maxHealth: 90, schoolSize: 1, groups: 1, altitude: 1.5, cruiseSpeed: 0.5, sprintSpeed: 4,
      shape: { length: 1.6, height: 0.26, width: 0.18, noseSharpness: 0.1, tailFork: 0, dorsalFin: 0.1, sideFin: 0.14,
               eyeSize: 0.025, spots: 30, spotSize: 0.018, mouthLine: 0.06, backSpikes: 8 }
    }),
    fish('emberwrasse', 'Ember Wrasse', 'vents', 'torpedo', {
      alsoIn: ['coral', 'shallows'], planets: [2], glow: 0.2,
      note: 'A slim fish that glows orange-red along its back like a stick pulled out of a fire. Schools of them ' +
            'streak between the vents, always in a hurry.',
      backColor: C(1.0, 0.36, 0.06), bellyColor: C(1.0, 0.80, 0.40), finColor: C(1.0, 0.90, 0.30), stripeColor: C(0.5, 0.05, 0.02),
      schoolSize: 8, groups: 2.2, altitude: 2, cruiseSpeed: 1.5, sprintSpeed: 5,
      shape: { length: 0.22, height: 0.13, width: 0.06, noseSharpness: 0.4, tailFork: 0.3, dorsalFin: 0.1,
               eyeSize: 0.05, stripes: 1 }
    }),
    fish('frostgoby', 'Frost Goby', 'coldreef', 'torpedo', {
      alsoIn: ['shallows', 'meadow'], planets: [4],
      note: 'A tiny pale fish that lives in a hole in the ice-coral and pops its head out to look at you with ' +
            'big blue eyes. Tap near its hole and it vanishes.',
      backColor: C(0.80, 0.88, 0.96), bellyColor: C(1, 1, 1), finColor: C(0.60, 0.80, 1.0), spotColor: C(0.30, 0.50, 0.90),
      maxHealth: 4, schoolSize: 1, groups: 3, altitude: 0.3, cruiseSpeed: 0.3, sprintSpeed: 3,
      shape: { length: 0.12, height: 0.14, width: 0.1, noseSharpness: 0.05, tailFork: 0, dorsalFin: 0.14,
               sideFin: 0.16, eyeSize: 0.09, eyeHeight: 0.8, eyeRing: true, spots: 10, spotSize: 0.018 }
    }),
    fish('hogfish', 'Frost Hogfish', 'kelp', 'torpedo', {
      alsoIn: ['coldreef'], planets: [4],
      note: 'A fish with a long pig-like snout that it shoves into the sand, snorting up shellfish. The front ' +
            'spines of its back fin stick up long and loose like a mohawk.',
      backColor: C(0.70, 0.60, 0.80), bellyColor: C(0.94, 0.90, 0.96), finColor: C(0.80, 0.70, 0.90),
      maxHealth: 18, schoolSize: 2, groups: 2, altitude: 1, cruiseSpeed: 0.8, diet: 'scavenger',
      shape: { length: 0.5, height: 0.24, width: 0.1, noseSharpness: 0.85, tailFork: 0.2, dorsalFin: 0.22,
               eyeSize: 0.035, eyeHeight: 0.7, backSpikes: 4 }
    }),
    fish('voidhatchet', 'Void Hatchetfish', 'abyss', 'disc', {
      alsoIn: ['trench'], planets: [5], glow: 0.35,
      note: 'A tiny silver fish shaped like the head of an axe, with big tube eyes that point straight up and a row ' +
            'of glowing dots along its belly that hide its shadow from things looking up from below.',
      backColor: C(0.60, 0.64, 0.72), bellyColor: C(0.90, 0.92, 0.98), finColor: C(0.70, 0.80, 0.90), spotColor: C(0.40, 0.90, 1.0),
      maxHealth: 4, schoolSize: 10, groups: 2, altitude: 12, cruiseSpeed: 0.8,
      shape: { length: 0.12, height: 0.18, width: 0.04, bellyPosition: 0.2, noseSharpness: 0.3, tailFork: 0.4,
               dorsalFin: 0.08, ventralFin: 0.04, eyeSize: 0.1, eyeHeight: 0.85, spots: 12, spotSize: 0.016 }
    }),
    fish('blenny', 'Star Blenny', 'coral', 'eel', {
      alsoIn: ['coldreef', 'shallows'], planets: [5],
      note: 'A little wiggly fish with two feathery tufts above its eyes like eyebrows, peeping out of holes in the ' +
            'coral with a worried look. Its body is speckled with glowing stars.',
      backColor: C(0.24, 0.16, 0.40), bellyColor: C(0.60, 0.50, 0.80), finColor: C(0.60, 0.40, 0.90), spotColor: C(1.0, 0.96, 0.60),
      glow: 0.18, maxHealth: 5, schoolSize: 1, groups: 3, altitude: 0.5, cruiseSpeed: 0.4, sprintSpeed: 2.5,
      shape: { length: 0.18, height: 0.06, width: 0.05, noseSharpness: 0.05, tailFork: 0, dorsalFin: 0, sideFin: 0.06,
               eyeSize: 0.08, eyeHeight: 0.8, crest: 0.03, antennae: 0.35, spots: 14, spotSize: 0.012, spineSegments: 18 }
    }),
    fish('tilefish', 'Scrap Tilefish', 'plateau', 'torpedo', {
      alsoIn: ['boulders', 'meadow'], planets: [1],
      note: 'A pale yellow fish that digs itself a burrow in the gravel and piles scrap up round the entrance. ' +
            'Follow a trail of neatly stacked bolts and you will find one.',
      backColor: C(0.88, 0.78, 0.40), bellyColor: C(0.98, 0.94, 0.80), finColor: C(0.40, 0.70, 0.90), spotColor: C(0.60, 0.50, 0.24),
      maxHealth: 14, schoolSize: 1, groups: 2.2, altitude: 0.6, cruiseSpeed: 0.6,
      shape: { length: 0.4, height: 0.12, width: 0.08, noseSharpness: 0.4, tailFork: 0.3, dorsalFin: 0.1,
               ventralFin: 0.08, eyeSize: 0.05, spots: 14, spotSize: 0.016 }
    }),
    // --- Penguin Isle ------------------------------------------------------------
    fish('bluepenguin', 'Blue Penguin', 'penguins', 'seal', {
      planets: [4], diet: 'carnivore', grounded: true, penguin: true,
      note: 'A small penguin with a shiny blue back and a white front. Crowds of them stand about on Penguin ' +
            'Isle, waddle down to the water, and then shoot through it like little torpedoes, flying with their wings.',
      backColor: C(0.20, 0.42, 0.78), bellyColor: C(0.97, 0.98, 1.0), finColor: C(0.20, 0.42, 0.78),
      beakColor: 0x2a2a2e, eyeColor: C(0.03, 0.03, 0.04),
      maxHealth: 25, cruiseSpeed: 0.8, sprintSpeed: 6, turnRate: 3,
      schoolSize: 1, groups: 0, altitude: 2, wagRate: 3,
      shape: { length: 0.62 }
    }),
    fish('blackpenguin', 'Black Penguin', 'penguins', 'seal', {
      planets: [4], diet: 'carnivore', grounded: true, penguin: true, whiteFace: true,
      note: 'A big penguin, black as coal on top, with a white front, an orange beak and a tuft of yellow ' +
            'feathers over each eye. It stands taller than the blue ones and is the boss of Penguin Isle.',
      backColor: C(0.06, 0.06, 0.08), bellyColor: C(0.98, 0.98, 0.98), finColor: C(0.06, 0.06, 0.08),
      beakColor: 0xf08a18, crestColor: 0xffd22a, eyeColor: C(0.03, 0.03, 0.04),
      maxHealth: 40, cruiseSpeed: 0.7, sprintSpeed: 5.5, turnRate: 2.6,
      schoolSize: 1, groups: 0, altitude: 2, wagRate: 3,
      shape: { length: 0.95 }
    }),
    fish('blackfish', 'Black Fish', 'kelp', 'torpedo', {
      alsoIn: ['farkelp', 'boulders', 'penguins', 'trench'], planets: [4],
      note: 'A fish as black as ink from nose to tail, with pale blue eyes. Against the white snow of the sea ' +
            'floor it stands out a mile - so it keeps to the dark of the icekelp and the deep water.',
      backColor: C(0.04, 0.04, 0.05), bellyColor: C(0.10, 0.10, 0.12), finColor: C(0.06, 0.06, 0.08),
      eyeColor: C(0.60, 0.90, 1.0),
      schoolSize: 5, groups: 3, altitude: 3, cruiseSpeed: 1.8, sprintSpeed: 5,
      shape: { length: 0.55, height: 0.26, width: 0.12, tailFork: 0.45, dorsalFin: 0.14, sideFin: 0.1, eyeSize: 0.06 }
    }),
    fish('flufffish', 'Fluff Fish', 'plateau', 'bulb', {
      alsoIn: ['shallows', 'meadow', 'penguins', 'islet'], planets: [4],
      whiteCoat: true, armor: 0.55, armorNote: 'The knife sinks into the Fluff Fish\'s fur - it hardly feels it',
      note: 'A round little fish so covered in thick white fur that it looks like a swimming snowball. All that ' +
            'fluff keeps it warm, and it works as armour too: bites and blades get lost in it, so it takes much ' +
            'less damage than anything its size.',
      backColor: C(0.96, 0.95, 0.93), bellyColor: C(1.0, 1.0, 0.98), finColor: C(0.86, 0.84, 0.80),
      eyeColor: C(0.10, 0.08, 0.06),
      maxHealth: 40, cruiseSpeed: 0.9, sprintSpeed: 2.6, turnRate: 1.8,
      schoolSize: 3, groups: 3, altitude: 2, wagRate: 3.5,
      shape: { length: 0.36, height: 0.36, width: 0.32, bellyPosition: 0.45, noseSharpness: 0.05, crossSection: 2.1,
               tailHeight: 0.16, tailFork: 0.1, sideFin: 0.1, eyeSize: 0.08,
               fur: 1100, furLength: 0.09, furThick: 0.035 }
    })
  ];

  const byId = {};
  SPECIES.forEach((s) => {
    // Two species with one id share a databank entry, a tracker target and a
    // place on the leviathan list - a small fish once stood in for a leviathan
    // that way. Say so loudly rather than let it happen quietly.
    if (byId[s.id]) console.error('Two species share the id "' + s.id + '": ' + byId[s.id].name + ' and ' + s.name);
    byId[s.id] = s;
  });

  // The leviathans, made tougher: a world takes long enough to get round that
  // each of these should be a fight, not an errand. Every one is still
  // killable with the Diamond Blade - it is just a longer fight. The Diamond
  // Leviathan already heals and already has three thousand, so it gets less.
  const TOUGHER = { kingstalker: 1.6, redpuff: 1.6, kelperlev: 1.6, glowlev: 1.6, carnilev: 1.6,
    diamondlev: 1.3, seahorselev: 1.6, megalodon: 1.6, sunjelly: 1.6, kraken: 1.6 };
  for (const id of Object.keys(TOUGHER)) {
    if (byId[id]) byId[id].maxHealth = Math.round(byId[id].maxHealth * TOUGHER[id]);
  }

  /**
   * The rustjaw, in each planet's coat. The same animal everywhere - same
   * hunting, same bite - but on Vireth it came out red, and on Frostmere it
   * grew a thick white fur coat against the cold.
   */
  const STALKER_COATS = {
    2: { variant: 'red', name: 'Red Rustjaw',
      note: 'The rustjaw of Vireth: the same scrap-obsessed hunter as the stalkers of Staqrust, but blood-red ' +
            'from nose to tail, the colour of the hot water it lives in.',
      backColor: C(0.60, 0.10, 0.07), bellyColor: C(0.92, 0.50, 0.32), finColor: C(0.80, 0.18, 0.08),
      eyeColor: C(1.0, 0.86, 0.20) },
    4: { variant: 'fur', name: 'White Fur Rustjaw', whiteCoat: true,
      note: 'The rustjaw of Frostmere grew a thick coat of white fur against the cold. It is just as fierce as ' +
            'its cousins and just as mad about scrap metal - only fluffier, and much harder to see against the snow.',
      backColor: C(0.95, 0.96, 0.97), bellyColor: C(1.0, 1.0, 1.0), finColor: C(0.82, 0.86, 0.90),
      eyeColor: C(0.40, 0.85, 1.0), shape: { fur: 900, furLength: 0.028, furThick: 0.006 } }
  };
  let stalkerBase = null;
  function dressStalker(planet) {
    const st = byId.stalker;
    if (!st) return;
    if (!stalkerBase) {
      stalkerBase = { name: st.name, note: st.note, backColor: st.backColor.clone(), bellyColor: st.bellyColor.clone(),
        finColor: st.finColor.clone(), eyeColor: st.eyeColor.clone(), shape: Object.assign({}, st.shape) };
    }
    const coat = STALKER_COATS[planet];
    st.name = coat ? coat.name : stalkerBase.name;
    st.note = coat ? coat.note : stalkerBase.note;
    for (const k of ['backColor', 'bellyColor', 'finColor', 'eyeColor']) st[k].copy(coat ? coat[k] : stalkerBase[k]);
    st.shape = Object.assign({}, stalkerBase.shape, (coat && coat.shape) || {});
    st.variant = coat ? coat.variant : null;
    st.whiteCoat = !!(coat && coat.whiteCoat);
  }

  SL.Species = {
    list: SPECIES,
    /** Called when the world changes planet. */
    dressForPlanet: dressStalker,

    /**
     * The species the databank keeps cards for.
     *
     * Everything that lives out there, which is everything except the bonded
     * stalker - that one is handed to you for finishing this list, so it can
     * hardly be on it.
     */
    get catalogue() {
      return SPECIES.filter((s) => !s.uncatalogued && !(SL.Planet && SL.Planet.absent(s)));
    },

    byId,
    stalker: byId.stalker,
    kingStalker: byId.kingstalker,
    whale: byId.whale,
    redPuff: byId.redpuff,
    petStalker: byId.petstalker,
    shark: byId.shark,
    kelperLeviathan: byId.kelperlev,
    kelper: byId.kelper,
    walkingcarni: byId.walkingcarni,
    carniLeviathan: byId.carnilev,
    craber: byId.craber,
    crober: byId.crober,
    starfish: byId.starfish,
    scrapcrab: byId.scrapcrab,
    stiltcrab: byId.stiltcrab,
    seahorseLeviathan: byId.seahorselev,
    megalodon: byId.megalodon,
    glowLeviathan: byId.glowlev,
    diamondLeviathan: byId.diamondlev,
    // Only ordinary prey spawns from the biome roster; the predators and the
    // whale are placed individually by the world builder.
    ofBiome: (biomeId) => SPECIES.filter(
      (s) => (s.biome === biomeId || (s.alsoIn && s.alsoIn.indexOf(biomeId) >= 0))
        && s.diet !== 'carnivore' && s.diet !== 'whale' && !s.grounded && !s.drifter
        && !(SL.Planet && SL.Planet.absent(s)))
  };
})(window.SL);
