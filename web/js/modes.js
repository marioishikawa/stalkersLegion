/**
 * World modes, chosen when a world is made.
 *
 *  normal    - health and air, as the game was built.
 *  creative  - you deal damage and take none, and there is no air to run out of.
 *  noair     - health as normal; air does not exist.
 *  nohealth  - nothing can hurt you, but you still breathe: run out of air and
 *              that is the one way to die.
 */
(function (SL) {
  'use strict';

  const MODES = {
    normal: { name: 'Normal', note: 'Health and air. Things bite; air runs out.', hurt: true, air: true },
    creative: { name: 'Creative', note: 'You deal damage, you take none, and there is no air to worry about.', hurt: false, air: false },
    noair: { name: 'No Air', note: 'Health as normal, but air does not exist - stay down as long as you like.', hurt: true, air: false },
    aquarium: { name: 'Aquarium Simulator', note: 'No diving: run your own aquarium. Build tanks, order fish from every planet through NASA, decorate, and pull in the visitors. Difficulty sets your starting money.', hurt: false, air: false },
    aquariumx: { name: 'Aquarium: No Limits', note: 'The aquarium with no limits: endless money and food, tanks never fill up, every animal stays full size and its tank grows to fit, a huge hall, and fish arrive at once.', hurt: false, air: false },
    nohealth: { name: 'No Health', note: 'Nothing can hurt you - but run out of air and you die.', hurt: false, air: true }
  };

  /**
   * Difficulty, chosen alongside the mode. Medium is the game as it was built.
   *  taken  - how much of every hurt reaches you
   *  dealt  - how hard your knife lands on animals
   *  air    - how fast your air runs out
   *  heal   - how fast health comes back, and `calm` how long you must go
   *           unbitten before it starts
   */
  const DIFFICULTY = {
    easy: { name: 'Easy', note: 'Bites hurt half as much, your air lasts longer, your knife hits harder and you heal quickly.',
      taken: 0.5, dealt: 1.35, air: 0.7, heal: 2, calm: 8 },
    medium: { name: 'Medium', note: 'The sea as it was made.', taken: 1, dealt: 1, air: 1, heal: 1, calm: 18 },
    hard: { name: 'Hard', note: 'Bites hurt a lot more, air runs out faster, animals are tougher and you heal slowly.',
      taken: 1.6, dealt: 0.8, air: 1.35, heal: 0.6, calm: 30 }
  };

  SL.Difficulty = {
    list: DIFFICULTY,
    of(game) { return DIFFICULTY[(game && game.difficulty) || 'medium'] || DIFFICULTY.medium; },
    nameOf(id) { return (DIFFICULTY[id] || DIFFICULTY.medium).name; }
  };

  SL.Modes = {
    list: MODES,
    of(game) { return MODES[(game && game.mode) || 'normal'] || MODES.normal; },
    nameOf(id) { return (MODES[id] || MODES.normal).name; }
  };
})(window.SL);
