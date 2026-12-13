/**
 * Poison clouds: what a Puffpois lets go of when something hits it.
 *
 * A green haze that swells round the fish in a second, hangs in the water for
 * a while, and thins away. Inside it you lose health a little at a time, and
 * the small fish caught in it do too. Get out of it.
 */
(function (SL) {
  'use strict';

  const RADIUS = 5;
  const LIFE = 9;
  /** Health a second, to the diver, and to small fish caught in it. */
  const DIVER_DPS = 6;
  const FISH_DPS = 4;
  const TICK = 0.5;

  const Poison = {
    clouds: [],

    reset() {
      for (const c of this.clouds) if (c.mesh.parent) c.mesh.parent.remove(c.mesh);
      this.clouds = [];
    },

    spawn(game, at, kind) {
      this.game = game;
      // An ash cloud is thick and grey and hides things, and does no harm.
      const ash = kind === 'ash';
      const material = new THREE.MeshBasicMaterial({
        color: ash ? 0x5a5753 : 0x8fe04a, transparent: true, opacity: ash ? 0.55 : 0.32, depthWrite: false, side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), material);
      mesh.position.copy(at);
      mesh.scale.setScalar(0.3);
      // A lumpier second skin, so it reads as a cloud and not a bubble.
      const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), new THREE.MeshBasicMaterial({
        color: ash ? 0x3a3835 : 0xb8f060, transparent: true, opacity: ash ? 0.45 : 0.22, depthWrite: false
      }));
      mesh.add(inner);
      game.addToWorld(mesh);
      this.clouds.push({ mesh, inner, age: 0, tick: 0, ash });
      if (game.distanceToPlayer(at) < 40) game.hud.toast(ash ? 'The Ash Mouth Eel blows out a cloud of ash and vanishes into it'
        : 'The Puffpois lets out a cloud of poison');
    },

    update(dt) {
      const game = this.game;
      if (!game || !this.clouds.length) return;
      const p = game.player;
      for (const c of this.clouds) {
        c.age += dt;
        const grow = Math.min(1, c.age / 1.0);
        const fade = SL.clamp((LIFE - c.age) / 3, 0, 1);
        const r = RADIUS * (0.3 + 0.7 * grow);
        c.mesh.scale.setScalar(r);
        c.mesh.material.opacity = (c.ash ? 0.55 : 0.32) * fade;
        c.inner.material.opacity = (c.ash ? 0.45 : 0.22) * fade;
        c.inner.rotation.y += dt * 0.4;
        c.mesh.position.y += dt * 0.15;            // it drifts up, slowly

        c.tick -= dt;
        if (c.ash || c.tick > 0 || fade <= 0.05) continue;
        c.tick = TICK;
        if (!p.dead && p.position.distanceTo(c.mesh.position) < r) {
          p.hurt(DIVER_DPS * TICK, null);
          if (!c.warned) { c.warned = true; game.hud.toast('Poison! Swim out of the cloud'); }
        }
        for (const f of game.nearFish()) {
          if (f.dead || f.bodyLength > 1 || f.species.poisonCloud) continue;
          if (f.position.distanceTo(c.mesh.position) < r) f.hurt(FISH_DPS * TICK, null);
        }
      }
      // Gone ones go.
      this.clouds = this.clouds.filter((c) => {
        if (c.age < LIFE) return true;
        if (c.mesh.parent) c.mesh.parent.remove(c.mesh);
        return false;
      });
    }
  };

  SL.Poison = Poison;
})(window.SL);
