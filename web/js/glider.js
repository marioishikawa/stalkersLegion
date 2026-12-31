/**
 * Flying fish.
 *
 * A species with `glider: true` swims just under the surface and every so
 * often bursts out of it: it leaps up and out, spreads its great wing fins
 * and glides low over the water for a second or two, then drops back in with
 * a splash. Only the ones near enough to be seen bother - past the fog a fish
 * in the air and a fish in the water look the same.
 *
 * While it is in the air this has the frame to itself: the usual steering,
 * which holds every fish under the surface, is skipped.
 */
(function (SL) {
  'use strict';

  const GRAVITY = 9.8;
  // While the wings are spread, the air holds it up almost level.
  const GLIDE_GRAVITY = 1.4;
  const _look = new THREE.Vector3();
  const _mouth = new THREE.Vector3();

  function splash(fish) {
    const game = fish.game;
    const d = game.distanceToPlayer(fish.position);
    if (SL.Bubbles && d < 42) {
      _mouth.copy(fish.position); _mouth.y = SL.WATER_LEVEL - 0.25;
      SL.Bubbles.puff(game, _mouth, 6, fish.bodyLength * 0.5, fish.bodyLength * 0.1);
    }
    if (game.audio && game.audio.splash && d < 40) game.audio.splash(d);
  }

  const Glider = {
    /** True while the fish is in the air: it has been moved, and needs nothing else this frame. */
    update(fish, dt) {
      const p = fish.object.position;
      const L = fish.leap;

      if (L) {
        L.t += dt;
        // Counting only the time out of the water: the wings open once it is clear.
        if (p.y > SL.WATER_LEVEL) L.air += dt;
        const gliding = L.air > 0.12 && L.air < L.glide;
        fish.velocity.y -= (gliding ? GLIDE_GRAVITY : GRAVITY) * dt;
        // Gliding it levels out instead of still rising.
        if (gliding && fish.velocity.y > 0.6) fish.velocity.y = SL.damp(fish.velocity.y, 0.6, 4, dt);
        const wasUnder = p.y < SL.WATER_LEVEL;
        p.addScaledVector(fish.velocity, dt);
        if (wasUnder && p.y >= SL.WATER_LEVEL) splash(fish);

        _look.copy(p).add(fish.velocity);
        fish.object.lookAt(_look);
        // A little roll from side to side as it rides the air.
        fish.object.rotateZ(Math.sin(L.t * 7) * 0.12);
        fish.animate(dt);

        // Back in - or, if it somehow never got out, given up on after a while.
        if ((p.y < SL.WATER_LEVEL - 0.2 && fish.velocity.y < 0) || L.t > 8) {
          fish.leap = null;
          fish.leapWait = SL.randRange(5, 14);
          fish.velocity.y *= 0.3;
          splash(fish);
        }
        return true;
      }

      if (fish.inSight === false || fish.stunTimer > 0 || fish.dead) return false;
      fish.leapWait = (fish.leapWait === undefined ? SL.randRange(1, 9) : fish.leapWait) - dt;
      if (fish.leapWait > 0) return false;

      // Only from near the top, and only over water deep enough to land in.
      const floor = SL.Biomes.floorHeightAt(p.x, p.z);
      const depth = SL.WATER_LEVEL - p.y;
      if (depth > 7 || floor > SL.WATER_LEVEL - 3) { fish.leapWait = SL.randRange(1, 3); return false; }

      let dx = fish.velocity.x, dz = fish.velocity.z;
      const h = Math.hypot(dx, dz);
      if (h < 0.05) { const a = Math.random() * Math.PI * 2; dx = Math.cos(a); dz = Math.sin(a); } else { dx /= h; dz /= h; }
      const speed = SL.randRange(8, 11);
      // Up hard enough to clear the surface by a metre or so from wherever it is.
      const up = Math.min(13, Math.sqrt(2 * GRAVITY * (Math.max(depth, 0) + SL.randRange(1, 1.8))));
      fish.velocity.set(dx * speed, up, dz * speed);
      fish.leap = { t: 0, air: 0, glide: SL.randRange(1.4, 2.6) };
      return true;
    }
  };

  SL.Glider = Glider;
})(window.SL);
