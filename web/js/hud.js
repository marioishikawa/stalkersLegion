/**
 * The HUD is plain DOM over the canvas - crisper than canvas text, and it means
 * the interface is styled in CSS rather than drawn by hand.
 *
 * It reads like a salvage diver's rig: two instrument bars for the things that
 * kill you, a depth readout, and a proximity line that only appears when a
 * stalker is actually close enough to matter.
 */
(function (SL) {
  'use strict';

  const HINT_DURATION = 24;

  class Hud {
    constructor(game) {
      this.game = game;
      this.el = {};
      for (const id of ['healthFill', 'healthValue', 'airFill', 'airValue', 'depthValue',
        'biomeName', 'focus', 'warning', 'warningText', 'hitMarker', 'damageFlash',
        'deathScreen', 'carryNote', 'hatchNote', 'hint', 'muteNote', 'titaniumCount', 'toothCount',
        'fabricator', 'recipeList', 'toasts', 'lookMode', 'fps', 'worldName',
        'quartzCount', 'goldCount', 'diamondCount', 'simyphitCount', 'emberiteCount', 'ashstoneCount', 'sulphurCount', 'medkitCount', 'resources',
        'beaconCount', 'baitCount', 'repelCount', 'lureCount', 'minimap', 'chartLegend',
        'scan', 'scanFill', 'scanLabel']) {
        this.el[id] = document.getElementById(id);
      }

      this.hitTimer = 0;
      this.damageTimer = 0;
      this.heartbeatTimer = 0;
      this.lastBiome = null;
      this.chart = new SL.Minimap(game, this.el.minimap);
      this.buildFabricator();
    }

    // --- Fabricator ---------------------------------------------------------

    /** Builds one row per recipe once; affordability is refreshed on open. */
    buildFabricator() {
      this.recipeRows = SL.Crafting.recipes.map((recipe) => {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'recipe';
        // Things you buy rather than build are not on the fabricator.
        if (recipe.hidden) row.style.display = 'none';

        const cost = Object.entries(recipe.cost)
          .map(([type, n]) => n + ' ' + (SL.Pickup.TYPES[type]
            ? SL.Pickup.TYPES[type].label.replace('Stalker ', '')
            : type))
          .join('  ·  ');

        row.innerHTML =
          '<span class="recipe__name"></span>' +
          '<span class="recipe__cost"></span>' +
          '<span class="recipe__blurb"></span>';
        row.querySelector('.recipe__name').textContent = recipe.name;
        row.querySelector('.recipe__cost').textContent = cost;
        row.querySelector('.recipe__blurb').textContent = recipe.blurb;

        row.addEventListener('click', () => {
          if (SL.Crafting.craft(recipe, this.game)) this.refreshFabricator();
        });

        this.el.recipeList.appendChild(row);
        return { recipe, row };
      });
    }

    refreshFabricator() {
      for (const { recipe, row } of this.recipeRows) {
        const blocked = SL.Crafting.blockedReason(recipe);
        row.classList.toggle('is-built', blocked === 'built');
        row.classList.toggle('is-locked', blocked !== null && blocked !== 'built');
        row.disabled = blocked !== null;

        const note = blocked === 'built' ? 'equipped'
          : blocked && blocked !== 'short' ? blocked
          : '';
        row.dataset.note = note;
      }
      this.updateResources();
    }

    updateResources() {
      const inventory = SL.Crafting.inventory;
      this.el.titaniumCount.textContent = inventory.titanium;
      this.el.toothCount.textContent = inventory.tooth;
      this.el.quartzCount.textContent = inventory.quartz;
      this.el.goldCount.textContent = inventory.gold;
      this.el.diamondCount.textContent = inventory.diamond;
      this.el.simyphitCount.textContent = inventory.simyphit || 0;
      for (const type of ['emberite', 'ashstone', 'sulphur']) {
        if (this.el[type + 'Count']) this.el[type + 'Count'].textContent = inventory[type] || 0;
      }
      this.el.medkitCount.textContent = SL.Crafting.stacks.medkit;
      this.el.beaconCount.textContent = SL.Crafting.stacks.beacon;
      this.el.baitCount.textContent = SL.Crafting.stacks.bait;
      this.el.repelCount.textContent = SL.Crafting.stacks.repel;
      this.el.lureCount.textContent = SL.Crafting.stacks.lure || 0;

      // A resource you have never seen stays hidden, so the strip starts small
      // and grows as the ocean gives things up.
      for (const node of this.el.resources.children) {
        const type = node.dataset.type;
        const held = type in SL.Crafting.stacks ? SL.Crafting.stacks[type] : inventory[type];
        node.classList.toggle('is-known', held > 0 || type === 'titanium' || type === 'tooth');
      }
    }

    setFabricatorOpen(open) {
      this.el.fabricator.classList.toggle('is-visible', open);
      if (open) this.refreshFabricator();
    }

    /** A short message that stacks and fades, for pickups and crafting. */
    toast(text) {
      const node = document.createElement('div');
      node.className = 'toast';
      node.textContent = text;
      this.el.toasts.appendChild(node);
      setTimeout(() => node.classList.add('is-fading'), 900);
      setTimeout(() => node.remove(), 1600);

      // Never let a long session pile up hundreds of nodes.
      while (this.el.toasts.childElementCount > 6) this.el.toasts.firstChild.remove();
    }

    /** Like a toast, but it stays up long enough to be read: for the things that matter. */
    notice(text, seconds) {
      const node = document.createElement('div');
      node.className = 'toast toast--notice';
      node.textContent = text;
      this.el.toasts.appendChild(node);
      const ms = (seconds || 5) * 1000;
      setTimeout(() => node.classList.add('is-fading'), ms);
      setTimeout(() => node.remove(), ms + 700);
    }

    flashDamage() { this.damageTimer = 0.8; }

    showHitMarker(name, killed) {
      this.el.hitMarker.textContent = killed ? name + ' killed' : name;
      this.el.hitMarker.classList.toggle('is-kill', !!killed);
      this.el.hitMarker.classList.add('is-visible');
      this.hitTimer = 1.1;
    }

    update(dt) {
      const p = this.game.player;

      // Cheap, and the one thing a silent game needs on screen.
      this.updateSound();

      // --- Instruments --------------------------------------------------------
      const healthFraction = p.health / p.maxHealth;
      const airFraction = p.oxygen / p.maxOxygen;

      this.el.healthFill.style.transform = 'scaleX(' + healthFraction.toFixed(3) + ')';
      this.el.airFill.style.transform = 'scaleX(' + airFraction.toFixed(3) + ')';
      const mode = SL.Modes ? SL.Modes.of(this.game) : { hurt: true, air: true };
      this.el.healthValue.textContent = mode.hurt ? Math.ceil(p.health) : '∞';
      this.el.airValue.textContent = mode.air ? Math.ceil(p.oxygen) + 's' : '∞';

      this.el.airFill.classList.toggle('is-critical', airFraction < 0.25);
      this.el.healthFill.classList.toggle('is-critical', healthFraction < 0.3);

      // A heartbeat that quickens as the air runs out.
      if (airFraction < 0.3 && !p.dead) {
        this.heartbeatTimer -= dt;
        if (this.heartbeatTimer <= 0) {
          this.heartbeatTimer = SL.lerp(0.45, 1.1, airFraction / 0.3);
          this.game.audio.heartbeat(1 - airFraction / 0.3);
        }
      }

      // --- Depth and biome ------------------------------------------------------
      this.el.depthValue.textContent = p.depth.toFixed(1);
      const biome = p.biome;
      // By name as well as by place: a place keeps its object from world to
      // world, but on Vireth it has a different name.
      // On The Last World the same place has a hot or a cold name on those sides.
      const place = SL.Planet && SL.Planet.onLast ? SL.Planet.placeName(biome, p.position.x, p.position.z) : biome.name;
      if (biome !== this.lastBiome || place !== this.lastBiomeName) {
        this.lastBiome = biome;
        this.lastBiomeName = place;
        this.el.biomeName.textContent = place;
        this.el.biomeName.classList.remove('is-entering');
        void this.el.biomeName.offsetWidth;   // restart the animation
        this.el.biomeName.classList.add('is-entering');
      }

      this.updateResources();

      // --- Crosshair focus -------------------------------------------------------
      this.el.focus.textContent = p.dead ? '' : p.focusLabel;

      if (this.hitTimer > 0) {
        this.hitTimer -= dt;
        if (this.hitTimer <= 0) this.el.hitMarker.classList.remove('is-visible');
      }

      // --- Proximity warning ------------------------------------------------------
      //
      // Stalkers, and anything larger that is actively working on the diver.
      // A leviathan that hunts in the dark with no warning at all is not
      // frightening, it is just unfair.
      let closest = null, closestDistance = 26, range = 26;

      for (const shark of this.game.sharks) {
        if (shark.dead || !shark.hunting) continue;
        const d = shark.position.distanceTo(p.position);
        if (d < closestDistance) { closestDistance = d; closest = shark; }
      }

      for (const stalker of this.game.stalkers) {
        if (stalker.dead) continue;
        const d = stalker.position.distanceTo(p.position);
        if (d < closestDistance) { closestDistance = d; closest = stalker; }
      }

      for (const lev of this.game.glowLevs.concat(this.game.carniLevs, this.game.kelperLevs,
        this.game.diamondLevs, this.game.seahorseLevs, this.game.megalodons,
        SL.LobsterCave && SL.LobsterCave.keeper ? [SL.LobsterCave.keeper] : [])) {
        if (!lev.hunting) continue;
        const d = lev.position.distanceTo(p.position);
        // Given a wider band than a stalker, because it closes far faster.
        if (d < 80 && (!closest || d / 80 < closestDistance / range)) {
          closest = lev; closestDistance = d; range = 80;
        }
      }

      if (closest && !p.dead) {
        const proximity = 1 - closestDistance / range;
        this.el.warning.classList.add('is-visible');
        this.el.warning.style.setProperty('--pulse', (0.35 + proximity * 0.65).toFixed(2));
        this.el.warning.style.setProperty('--beat', (1.4 - proximity).toFixed(2) + 's');
        this.el.warningText.textContent =
          closest.species.name.toUpperCase().replace(' LEVIATHAN', '')
          + '  ' + closestDistance.toFixed(0) + 'm  ·  ' + closest.stateLabel;
      } else {
        this.el.warning.classList.remove('is-visible');
        // Cleared as well as hidden, so a label from the last thing that was
        // after you cannot flash back up when the next one arrives.
        this.el.warningText.textContent = '';
      }

      // --- Carried scrap ---------------------------------------------------------
      this.el.carryNote.classList.toggle('is-visible', !!p.carriedScrap && !p.dead);

      // --- The wreck's hatch, when you are at it -----------------------------
      const atHatch = !p.dead && !p.carriedScrap && SL.Wreck && SL.Wreck.nearHatch(p.position);
      if (atHatch) {
        this.el.hatchNote.textContent = SL.Wreck.hatchOpen ? '[E] close the hatch' : '[E] open the hatch';
      }
      // Or the mech: its deployer, the mech itself, and its cockpit readout.
      const mechNote = atHatch ? null
        : (SL.Computer && SL.Computer.prompt(p)) || (SL.Taxi && SL.Taxi.prompt(p)) || (SL.Treasure && SL.Treasure.prompt(p)) || (SL.People && SL.People.prompt(p)) || (SL.Earth && SL.Earth.prompt(p)) || (SL.Mech && (SL.Mech.status() || SL.Mech.prompt(p))) || (SL.Aquarium && SL.Aquarium.prompt(p))
          || (SL.Rocket && SL.Rocket.prompt(p)) || null;
      if (mechNote) this.el.hatchNote.textContent = mechNote;
      // Some notes are two lines: a goal, and an optional one under it.
      this.el.hatchNote.style.whiteSpace = mechNote && mechNote.indexOf('\n') >= 0 ? 'pre' : '';
      this.el.hatchNote.style.textAlign = 'center';
      // The cockpit readout sits higher, clear of the health and air bars.
      this.el.hatchNote.style.bottom = SL.Mech && SL.Mech.piloting ? '150px' : '';
      this.el.hatchNote.classList.toggle('is-visible', !!(atHatch || mechNote));

      // --- Damage flash and death ------------------------------------------------
      if (this.damageTimer > 0) {
        this.damageTimer -= dt;
        this.el.damageFlash.style.opacity = Math.max(0, this.damageTimer / 0.8) * 0.5;
      } else {
        this.el.damageFlash.style.opacity = 0;
      }

      this.el.deathScreen.classList.toggle('is-visible', p.dead);

      // --- Scanner progress ------------------------------------------------------
      const scanning = p.scanTarget && p.scanProgress > 0;
      this.el.scan.classList.toggle('is-visible', !!scanning);
      if (scanning) {
        this.el.scanFill.style.transform = 'scaleX(' + p.scanProgress.toFixed(3) + ')';
        this.el.scanLabel.textContent = SL.Index.has(p.scanTarget.species.id)
          ? p.scanTarget.species.name + ' — known'
          : 'Scanning ' + p.scanTarget.species.name;
      }

      this.updateChart();

      if (this.game.fps) this.el.fps.textContent = this.game.fps + ' fps';

      // --- Controls hint ---------------------------------------------------------
      if (this.game.time < HINT_DURATION) {
        this.el.hint.style.opacity = SL.clamp((HINT_DURATION - this.game.time) / 3, 0, 1) * 0.9;
      } else if (this.el.hint.style.opacity !== '0') {
        this.el.hint.style.opacity = 0;
      }
    }

    /** Tells the player how to aim when pointer lock was refused. */
    showLookMode(mode) {
      if (mode !== 'drag') { this.el.lookMode.classList.remove('is-visible'); return; }
      this.el.lookMode.textContent =
        'Drag to look  ·  click to swing  ·  clicking also tries for normal mouse look';
      this.el.lookMode.classList.add('is-visible');
      clearTimeout(this._lookTimer);
      this._lookTimer = setTimeout(() => this.el.lookMode.classList.remove('is-visible'), 9000);
    }

    setWorldName(name) {
      this.el.worldName.textContent = name || '';
    }

    /** Redraws the chart, and lists whatever it can tell you about leviathans. */
    updateChart() {
      this.chart.draw();

      const player = this.game.player;
      const tracked = SL.Crafting.built.tracker;
      const lines = [];

      for (const apex of this.game.leviathans()) {
        if (apex.dead) continue;
        // The Rustjaw King, when it has gone quiet: unless it is right here.
        if (this.game.trackerHides(apex) && apex.position.distanceTo(player.position) > 70) continue;
        const distance = apex.position.distanceTo(player.position);

        // Without the tracker you only learn about one close enough to hear,
        // which is itself worth knowing.
        if (!tracked && distance > 70) continue;

        lines.push('<span style="color:' + (apex.species.markerColor || '#fff') + '">&#9679;</span> '
          + apex.species.name.replace(' Leviathan', '') + '  ' + Math.round(distance) + ' m');
      }

      // On Earth: the nearest whale shark, and how many are out there.
      if (SL.Planet && SL.Planet.onEarth) {
        let nearest = null, best = Infinity, count = 0;
        for (const f of this.game.fish) {
          if (f.dead || f.species.id !== 'whaleshark') continue;
          count++;
          const d = f.position.distanceTo(player.position);
          if (d < best) { best = d; nearest = f; }
        }
        if (nearest && (tracked || best <= 70)) {
          lines.push('<span style="color:' + (nearest.species.markerColor || '#fff') + '">&#9679;</span> '
            + 'Whale Shark  ' + Math.round(best) + ' m' + (count > 1 ? '  (' + count + ' out there)' : ''));
        }
      }

      // The nearest unopened chest, with the Treasure Compass.
      if (SL.Crafting.built.compass && SL.Treasure) {
        let best = Infinity, left = 0, near = null;
        for (const c of SL.Treasure.chests) {
          if (c.open) continue;
          left++;
          const d = c.position.distanceTo(player.position);
          if (d < best) { best = d; near = c; }
        }
        if (near) {
          // Which way: a compass arrow relative to where you are facing.
          const ang = Math.atan2(near.position.x - player.position.x, near.position.z - player.position.z);
          const look = player.camera.getWorldDirection(new THREE.Vector3());
          const rel = ang - Math.atan2(look.x, look.z);
          const arrows = ['&#8593;', '&#8599;', '&#8594;', '&#8600;', '&#8595;', '&#8601;', '&#8592;', '&#8598;'];
          const idx = ((Math.round(-rel / (Math.PI / 4)) % 8) + 8) % 8;
          lines.push('<span style="color:#ffd23a">&#9632;</span> Treasure  ' + Math.round(best) + ' m ' + arrows[idx]
            + '  (' + left + ' left)');
        } else {
          lines.push('<span style="color:#ffd23a">&#9632;</span> Every chest in this sea opened');
        }
      }

      if (!tracked && lines.length === 0) {
        lines.push('<span class="chart__hint">' + (SL.Planet && SL.Planet.onEarth
          ? 'Build a tracker to chart the whale sharks' : 'Build a tracker to chart leviathans') + '</span>');
      }

      const html = lines.join('<br>');
      if (html !== this._legendHtml) {
        this._legendHtml = html;
        this.el.chartLegend.innerHTML = html;
      }
    }

    /**
     * Says so while it is true, rather than for a second and a quarter.
     *
     * Muting is one keypress (M) and the note used to fade, so a diver who hit
     * it by accident - or in the middle of typing something - had a silent
     * game and nothing on screen to say why. Sound off now stays on screen
     * until it is not.
     */
    showMuted(muted) {
      this.el.muteNote.textContent = muted ? 'sound off  ·  M' : 'sound on';
      this.el.muteNote.classList.add('is-visible');
      clearTimeout(this._muteTimer);
      if (muted) return;
      this._muteTimer = setTimeout(() => this.el.muteNote.classList.remove('is-visible'), 1200);
    }

    /** Keeps that note honest without anyone having to press anything. */
    updateSound() {
      const silent = this.game.audio.silent;
      if (silent === this._wasSilent) return;
      this._wasSilent = silent;

      this.el.muteNote.textContent = this.game.audio.muted ? 'sound off  ·  M' : 'sound off';
      this.el.muteNote.classList.toggle('is-visible', silent);
    }
  }

  SL.Hud = Hud;
})(window.SL);
