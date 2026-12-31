/**
 * The Chimejaw: a tiny silver fish with a glass bell on its head.
 *
 * Swim close to one and it takes a liking to you and follows you about,
 * ringing softly now and then. It is the ocean's alarm bell: when a leviathan
 * comes near, it rings loudly, over and over, and bolts. It never attacks
 * anything.
 */
(function (SL) {
  'use strict';

  const _tmp = new THREE.Vector3();
  const _slot = new THREE.Vector3();

  /** How close you must swim for one to start following you. */
  const BEFRIEND_RANGE = 9;
  /** Most that will follow you at once. */
  const MAX_FOLLOWERS = 3;
  /** How near a leviathan sets the bell off. */
  const ALARM_RANGE = 55;
  /** How long it flees once it has rung the alarm. */
  const FLEE_SECONDS = 7;

  const Chime = {
    /** Chimejaws currently following the diver. */
    followers(game) {
      return game.fish.filter((f) => f.chimeFollowing && !f.dead);
    },

    /** The nearest living leviathan to a point, within range. */
    nearestLeviathan(game, at, range) {
      let best = null, bestD = range;
      for (const lev of game.leviathans()) {
        if (!lev || lev.dead || !lev.position) continue;
        const d = lev.position.distanceTo(at) - (lev.bodyLength || 0) * 0.5;
        if (d < bestD) { bestD = d; best = lev; }
      }
      return best;
    },

    /** Steering for one Chimejaw; null to let ordinary fish behaviour run. */
    steer(fish, dt) {
      const game = fish.game, player = game.player, S = fish.species;
      fish.chimeBob = (fish.chimeBob || SL.random() * 6) + dt;
      fish.chimeSense = (fish.chimeSense || 0) - dt;
      fish.chimeFlee = Math.max(0, (fish.chimeFlee || 0) - dt);
      fish.chimeRing = (fish.chimeRing === undefined ? SL.randRange(2, 6) : fish.chimeRing) - dt;
      fish.chimeAlarmCooldown = Math.max(0, (fish.chimeAlarmCooldown || 0) - dt);
      const toPlayer = player.position.distanceTo(fish.position);

      // --- The alarm -----------------------------------------------------------
      if (fish.chimeSense <= 0) {
        fish.chimeSense = 0.5;
        // Only worth the search when someone could hear it.
        if (toPlayer < 70) {
          const lev = this.nearestLeviathan(game, fish.position, ALARM_RANGE);
          if (lev && fish.chimeAlarmCooldown <= 0) {
            fish.chimeAlarmCooldown = 10;
            fish.chimeFlee = FLEE_SECONDS;
            fish.chimeFrom = lev;
            game.audio.chime && game.audio.chime(true, toPlayer);
            if (fish.chimeFollowing && !game.chimeWarned) {
              game.chimeWarned = 6;
              const name = lev.species.name.replace(' Leviathan', '');
              game.hud.notice
                ? game.hud.notice('Your Chimejaw rings loudly - a leviathan is near! (' + name + ')', 4)
                : game.hud.toast('Your Chimejaw rings loudly - a leviathan is near!');
            }
          }
        }
      }

      // --- Fleeing: away from the leviathan, as fast as it can go --------------
      if (fish.chimeFlee > 0 && fish.chimeFrom && !fish.chimeFrom.dead) {
        fish.holdStill = false;
        _tmp.subVectors(fish.position, fish.chimeFrom.position).setY(0.15);
        if (_tmp.lengthSq() < 1e-6) _tmp.set(1, 0, 0);
        return _tmp.normalize().multiplyScalar(S.sprintSpeed);
      }

      // --- Making a friend -------------------------------------------------------
      if (!fish.chimeFollowing) {
        if (toPlayer < BEFRIEND_RANGE && !player.dead && this.followers(game).length < MAX_FOLLOWERS) {
          fish.chimeFollowing = true;
          fish.chimeIndex = this.followers(game).length - 1;
          game.audio.chime && game.audio.chime(false, toPlayer);
          game.hud.toast('A Chimejaw has started following you');
        } else {
          return null;
        }
      }

      // Left behind (you travelled, or swam off faster than it can): it gives up.
      if (toPlayer > 80 || player.dead) {
        fish.chimeFollowing = false;
        return null;
      }

      // --- Following: a soft ring now and then, beside you ------------------------
      if (fish.chimeRing <= 0) {
        fish.chimeRing = SL.randRange(4, 9);
        game.audio.chime && game.audio.chime(false, toPlayer);
      }

      const i = fish.chimeIndex || 0;
      const side = i % 2 ? -1 : 1;
      _slot.set(side * (1.4 + i * 0.6), 0.6 + Math.sin(fish.chimeBob * 1.3) * 0.35, -2.2 - i * 0.8)
        .applyQuaternion(game.camera.quaternion)
        .add(player.position);
      const to = _tmp.subVectors(_slot, fish.position);
      const d = to.length();
      if (d < 0.4) return _tmp.set(0, 0, 0);
      const speed = SL.lerp(S.cruiseSpeed, S.sprintSpeed * 1.6, SL.clamp((d - 0.5) / 8, 0, 1));
      return to.normalize().multiplyScalar(speed);
    },

    /** Counts down the "your Chimejaw rang" notice so it is not repeated every second. */
    update(game, dt) {
      if (game.chimeWarned) game.chimeWarned = Math.max(0, game.chimeWarned - dt) || 0;
    }
  };

  SL.Chime = Chime;
})(window.SL);
