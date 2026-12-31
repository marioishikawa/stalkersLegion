/**
 * The Bubble Taxi: a big round blue fish you can grab with E.
 *
 * Hold on and it gulps water, blows up like a balloon and floats you straight
 * up to the surface, fast - the way out when your air is running low. At the
 * top it pops off you, shrinks back down and swims away. It won't carry you
 * again for a little while.
 */
(function (SL) {
  'use strict';

  const _tmp = new THREE.Vector3();

  /** How close you must be to grab one. */
  const GRAB_RANGE = 3.6;
  /** How fast it floats you up, in metres a second. */
  const RISE_SPEED = 9;
  /** Seconds before one that has carried you will do it again. */
  const REST_SECONDS = 25;

  const Taxi = {
    riding: null,

    reset() { this.riding = null; },

    /** The nearest Bubble Taxi in reach that is willing to carry you. */
    find(player) {
      const game = player.game;
      let best = null, bestD = GRAB_RANGE;
      for (const f of game.fish) {
        if (f.dead || !f.species.taxi || (f.taxiRest || 0) > 0) continue;
        const d = f.position.distanceTo(player.position) - f.bodyLength * 0.5;
        if (d < bestD) { bestD = d; best = f; }
      }
      return best;
    },

    /** The note at the bottom of the screen. */
    prompt(player) {
      if (player.dead) return null;
      if (this.riding) return 'Riding the Bubble Taxi up to the surface   [E] let go';
      if (player.position.y > SL.WATER_LEVEL - 2) return null;
      const f = this.find(player);
      if (!f) return null;
      const low = player.oxygen < player.maxOxygen * 0.5;
      return '[E] grab the Bubble Taxi' + (low ? ' - it will float you up for air!' : ' - it floats you to the surface');
    },

    /** E: grab one, or let go of the one you are holding. */
    interact(player) {
      if (player.dead) return false;
      if (this.riding) { this.release(player.game, false); return true; }
      if (player.position.y > SL.WATER_LEVEL - 2) return false;
      const f = this.find(player);
      if (!f) return false;
      this.riding = f;
      f.taxiRiding = true;
      f.inflated = 99;
      player.game.audio.pickUp();
      player.game.hud.toast('The Bubble Taxi puffs up and starts floating you up!');
      return true;
    },

    /** It lets go: popped off at the top, or you let go of it. */
    release(game, popped) {
      const f = this.riding;
      this.riding = null;
      if (!f) return;
      f.taxiRiding = false;
      f.inflated = 0.6;
      f.taxiRest = REST_SECONDS;
      f.taxiFlee = 6;
      if (popped) {
        game.audio.blow && game.audio.blow(0);
        game.hud.toast('Pop! The Bubble Taxi lets go and swims away');
      }
    },

    /** Carry the diver up, every frame they are holding on. */
    update(game, dt) {
      const f = this.riding;
      if (!f) return;
      const p = game.player;
      if (f.dead || p.dead || !game.fish.includes(f)) { this.release(game, false); return; }
      f.inflated = 99;

      // Straight up, fast, with a little drift towards the fish so it looks
      // like it is the fish doing the pulling.
      p.position.y = Math.min(SL.WATER_LEVEL - 0.5, p.position.y + RISE_SPEED * dt);
      p.velocity.set(0, RISE_SPEED * 0.4, 0);
      if (p.clampToWorld) p.clampToWorld();

      // At the top: it pops off.
      if (p.position.y >= SL.WATER_LEVEL - 0.6) this.release(game, true);
    },

    /** Steering for a Bubble Taxi; null for ordinary fish behaviour. */
    steer(fish, dt) {
      fish.taxiRest = Math.max(0, (fish.taxiRest || 0) - dt);
      fish.taxiFlee = Math.max(0, (fish.taxiFlee || 0) - dt);
      const p = fish.game.player;

      if (fish.taxiRiding) {
        // Just above the diver's head, holding them.
        _tmp.copy(p.position).add(new THREE.Vector3(0, 1.1 + fish.bodyLength * 0.3, 0)).sub(fish.position);
        fish.position.addScaledVector(_tmp, Math.min(1, dt * 10));
        return _tmp.set(0, RISE_SPEED, 0);
      }

      if (fish.taxiFlee > 0) {
        // Swims off, and back down out of the sunlight.
        _tmp.subVectors(fish.position, p.position).setY(0);
        if (_tmp.lengthSq() < 1e-6) _tmp.set(1, 0, 0);
        _tmp.normalize().multiplyScalar(fish.species.sprintSpeed);
        _tmp.y = -fish.species.cruiseSpeed;
        return _tmp;
      }
      return null;
    }
  };

  SL.Taxi = Taxi;
})(window.SL);
