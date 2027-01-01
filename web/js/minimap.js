/**
 * The chart.
 *
 * The world is 480 m across and the biomes no longer sit in rings you can
 * reason about from the middle, so navigating by feel does not work. This draws
 * the whole sea floor at once, coloured by biome, from the very same index the
 * world was populated from - what you see on the chart is literally where things
 * were placed.
 *
 * Leviathans only appear on it once you have built the tracker. Until then you
 * get a bearing when one is close enough to hear, which is its own kind of
 * information.
 */
(function (SL) {
  const _mc = new THREE.Color();
  'use strict';

  const SIZE = 168;

  class Minimap {
    constructor(game, canvas) {
      this.game = game;
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.base = document.createElement('canvas');
      this.built = false;
    }

    /** Paints the biome colours once per world into an offscreen canvas. */
    build() {
      const index = SL.Biomes.index;
      const n = index.resolution;
      // Remember which world this was painted for, so a new one is repainted.
      this.forIndex = index;
      this.forPlanet = SL.Planet ? SL.Planet.current : 1;

      this.base.width = n;
      this.base.height = n;

      const ctx = this.base.getContext('2d');
      const image = ctx.createImageData(n, n);
      const data = image.data;

      for (let i = 0; i < index.cells.length; i++) {
        const biome = index.cells[i];
        const offset = i * 4;

        if (!biome) {
          data[offset + 3] = 0;                   // outside the world
          continue;
        }

        // Lift the floor colour so the chart reads at a glance rather than
        // being as dark as the water it describes.
        let c = biome.floorColor;
        if (SL.Planet && SL.Planet.onLast) {
          const step = (SL.WORLD_RADIUS * 2) / n;
          c = SL.Planet.tint(_mc.copy(c), biome.id, 'floor',
            -SL.WORLD_RADIUS + ((i % n) + 0.5) * step, -SL.WORLD_RADIUS + (Math.floor(i / n) + 0.5) * step);
        }
        data[offset] = Math.min(255, c.r * 300);
        data[offset + 1] = Math.min(255, c.g * 300);
        data[offset + 2] = Math.min(255, c.b * 300);
        data[offset + 3] = 235;
      }

      ctx.putImageData(image, 0, 0);
      this.built = true;
    }

    /** World position to chart pixels. */
    project(x, z) {
      const scale = SIZE / (SL.WORLD_RADIUS * 2);
      return {
        x: (x + SL.WORLD_RADIUS) * scale,
        y: (z + SL.WORLD_RADIUS) * scale
      };
    }

    marker(point, color, radius) {
      const ctx = this.ctx;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    draw() {
      // Once per world: a new seed is a new index, and Vireth repaints the same
      // sea floor in its own colours.
      if (!this.built || this.forIndex !== SL.Biomes.index
        || this.forPlanet !== (SL.Planet ? SL.Planet.current : 1)) this.build();

      const ctx = this.ctx;
      const game = this.game;
      ctx.clearRect(0, 0, SIZE, SIZE);

      // The sea floor.
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.base, 0, 0, SIZE, SIZE);

      // Beacons the player has dropped.
      for (const beacon of game.beacons) {
        this.marker(this.project(beacon.position.x, beacon.position.z), '#67e8d8', 2.5);
      }

      // Where you died, and what you left there.
      if (game.deathDrop) {
        this.marker(this.project(game.deathDrop.x, game.deathDrop.z), '#c4551f', 3);
      }

      // Unopened treasure chests, once the compass exists.
      if (SL.Crafting.built.compass && SL.Treasure) {
        for (const c of SL.Treasure.chests) {
          if (c.open) continue;
          const point = this.project(c.position.x, c.position.z);
          ctx.fillStyle = '#ffd23a';
          ctx.fillRect(point.x - 2, point.y - 2, 4, 4);
          ctx.strokeStyle = 'rgba(0,0,0,0.6)';
          ctx.lineWidth = 1;
          ctx.strokeRect(point.x - 2, point.y - 2, 4, 4);
        }
      }

      // Leviathans, once the tracker exists.
      if (SL.Crafting.built.tracker) {
        for (const apex of (game.tracked ? game.tracked() : game.leviathans())) {
          if (apex.dead) continue;
          const point = this.project(apex.position.x, apex.position.z);
          this.marker(point, apex.species.markerColor || '#ffffff', 4);
          ctx.strokeStyle = 'rgba(0,0,0,0.55)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // The diver: a bright ringed dot so it is never lost against the sea
      // floor colours, with a short tick showing which way they are facing.
      const p = this.project(game.player.position.x, game.player.position.z);
      ctx.save();
      ctx.translate(p.x, p.y);

      ctx.rotate(-game.player.yaw);
      ctx.strokeStyle = '#e8efe6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(0, -9);
      ctx.stroke();
      ctx.rotate(game.player.yaw);

      // Dark halo first, so the dot reads on pale sand as well as dark abyss.
      ctx.fillStyle = 'rgba(4, 20, 27, 0.85)';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  SL.Minimap = Minimap;
})(window.SL);
