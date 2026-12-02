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
    nohealth: { name: 'No Health', note: 'Nothing can hurt you - but run out of air and you die.', hurt: false, air: true }
  };

  SL.Modes = {
    list: MODES,
    of(game) { return MODES[(game && game.mode) || 'normal'] || MODES.normal; },
    nameOf(id) { return (MODES[id] || MODES.normal).name; }
  };
})(window.SL);
