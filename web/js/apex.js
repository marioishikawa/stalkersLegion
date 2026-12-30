/**
 * The two apex creatures, and the standoff between them.
 *
 * Neither is a scaled-up stalker in behaviour. The King Stalker sits on a hoard
 * and ignores the diver entirely until struck; the Glasswhale hunts stalkers
 * across open water and has no concept of the diver as prey. When the two meet
 * they clash, neither wins, and both withdraw - which is the only time you can
 * watch something out here that has nothing to do with you.
 */
(function (SL) {
  'use strict';

  const _tmp = new THREE.Vector3();
  const _look = new THREE.Vector3();

  /** How close the two apexes must be before they square up. */
  const CLASH_RANGE = 26;
  const CLASH_DURATION = 14;
  const CLASH_COOLDOWN = 45;
  /** How far the king will come off its hoard to meet the whale. */
  const KING_CHALLENGE_RANGE = 90;

  /**
   * Starts a clash if both are willing. Neither dies - they trade a few real
   * blows, break off, and stay away from each other for a while.
   */
  function tryClash(a, b, game) {
    if (!a || !b || a.dead || b.dead) return false;
    if (a.clashCooldown > 0 || b.clashCooldown > 0) return false;
    if (a.position.distanceTo(b.position) > CLASH_RANGE) return false;

    for (const [self, other] of [[a, b], [b, a]]) {
      self.clashTarget = other;
      self.clashTimer = CLASH_DURATION;
      self.clashCooldown = CLASH_COOLDOWN;
      self.enterState('clash');
    }

    game.hud.toast(game.distanceToPlayer(a.position) < 160
      ? 'The ' + whaleName(a.species.id === 'kingstalker' ? b : a) + ' and the Stalker Leviathan are fighting!'
      : 'Something enormous is fighting out there');
    game.audio.bite(game.distanceToPlayer(a.position));
    return true;
  }

  /** A whale's short name: "Glasswhale", "Rustwhale". */
  function whaleName(w) { return w.species.name.replace(' Leviathan', ''); }

  /** Shared clash steering: circle the opponent, snapping at it. */
  function clashStep(self, dt, game) {
    const other = self.clashTarget;
    self.clashTimer -= dt;

    if (!other || other.dead || self.clashTimer <= 0) {
      self.clashTarget = null;
      self.enterState('withdraw');
      self.stateTimer = 0;
      return _tmp.copy(self.velocity).normalize().multiplyScalar(self.species.cruiseSpeed);
    }

    const distance = other.position.distanceTo(self.position);
    self.jawOpen = 0.5 + 0.5 * Math.sin(game.time * 5);

    // Lunge in, then swing wide, so the pair wheel around each other.
    const phase = Math.sin(self.clashTimer * 1.4);
    if (distance < self.bodyLength * 0.7 || phase < 0) {
      _look.subVectors(self.position, other.position).normalize()
        .multiplyScalar(self.bodyLength).add(other.position);
    } else {
      _look.copy(other.position);
    }

    if (distance < self.bodyLength * 0.8 && self.biteCooldown <= 0) {
      self.biteCooldown = 1.6;
      game.audio.bite(game.distanceToPlayer(self.position));
      // Real damage, but never enough to settle it either way.
      other.health = Math.max(other.species.maxHealth * 0.35, other.health - 40);
    }

    return _tmp.subVectors(_look, self.position).normalize()
      .multiplyScalar(self.species.sprintSpeed * 0.8);
  }

  // ---------------------------------------------------------------------------
  // The King Stalker
  // ---------------------------------------------------------------------------

  const KING_LABELS = {
    guard: 'guarding the hoard',
    clash: 'fighting the whale',
    challenge: 'going for the whale',
    withdraw: 'withdrawing',
    enraged: 'enraged'
  };

  class KingStalker extends SL.Creature {
    constructor(game, species, x, y, z) {
      super(game, species, x, y, z);
      this.territoryRadius = 16;
      this.state = 'guard';
      this.stateTimer = 0;
      this.biteCooldown = 0;
      this.clashTimer = 0;
      this.clashCooldown = 20;
      this.clashTarget = null;
      this.threat = null;
      this.aggro = 0;
      this.senseTimer = 0;

      /** Where its subjects pile the scrap they drag out here. */
      this.hoard = new THREE.Vector3(x, SL.Biomes.floorHeightAt(x, z) + 1, z);
      this.patrolTarget = new THREE.Vector3(x, y, z);
    }

    get stateLabel() { return KING_LABELS[this.state] || ''; }
    get biteReach() { return this.bodyLength * 0.45 + 2.5; }

    enterState(state) {
      if (this.state === state) return;
      this.state = state;
      this.stateTimer = 0;
    }

    /** Only ever provoked - it starts nothing with the diver. */
    provoke(threat) {
      if (this.dead || !threat) return;
      this.threat = threat;
      this.aggro = 26;
      this.enterState('enraged');
      this.game.hud.toast('The Stalker Leviathan has noticed you');
    }

    onHurt(damage, source) {
      if (source === this.game.player) this.provoke(source);
    }

    onDeath() {
      // A king's worth of salvage.
      SL.Pickup.burst(this.game, 'tooth', this.position, 14);
      SL.Pickup.burst(this.game, 'titanium', this.position, 8);
      SL.Pickup.burst(this.game, 'gold', this.position, 4);
      this.game.hud.toast('The Stalker Leviathan is dead');
    }

    desiredVelocity(dt) {
      const S = this.species;
      this.stateTimer += dt;
      this.biteCooldown = Math.max(0, this.biteCooldown - dt);
      this.clashCooldown = Math.max(0, this.clashCooldown - dt);
      this.aggro = Math.max(0, this.aggro - dt);

      // Look for the whale a few times a second.
      this.senseTimer -= dt;
      if (this.senseTimer <= 0) {
        this.senseTimer = 0.5;
        if (this.state === 'guard' || this.state === 'enraged' || this.state === 'challenge') {
          for (const whale of this.game.whales) tryClash(this, whale, this.game);
        }
        // Rivals: a Glasswhale anywhere near its water, and it goes out to meet it.
        if (this.state === 'guard' && this.clashCooldown <= 0) {
          const whale = this.game.whales.find((w) => !w.dead
            && w.position.distanceTo(this.hoard) < KING_CHALLENGE_RANGE);
          if (whale) { this.rivalWhale = whale; this.enterState('challenge'); }
        }
      }

      switch (this.state) {
        case 'clash':
          return clashStep(this, dt, this.game);

        case 'withdraw': {
          // Break off and go home to the hoard.
          this.jawOpen = SL.damp(this.jawOpen, 0, 2, dt);
          if (this.stateTimer > 14 || this.position.distanceTo(this.hoard) < 12) {
            this.enterState('guard');
          }
          return _tmp.subVectors(this.hoard, this.position).normalize().multiplyScalar(S.cruiseSpeed);
        }

        case 'challenge': {
          const whale = this.rivalWhale;
          if (!whale || whale.dead || this.stateTimer > 30
            || whale.position.distanceTo(this.hoard) > KING_CHALLENGE_RANGE * 1.4) {
            this.rivalWhale = null;
            this.enterState('withdraw');
            return _tmp.set(0, 0, 0);
          }
          this.jawOpen = SL.damp(this.jawOpen, 0.8, 3, dt);
          return _tmp.subVectors(whale.position, this.position).normalize().multiplyScalar(S.sprintSpeed);
        }

        case 'enraged': {
          const threat = this.threat;
          if (!threat || threat.dead || this.aggro <= 0) {
            this.threat = null;
            this.enterState('guard');
            return _tmp.set(0, 0, 0);
          }

          const distance = threat.position.distanceTo(this.position);
          this.jawOpen = SL.damp(this.jawOpen, distance < 12 ? 1 : 0.35, 4, dt);

          // It will not chase you across the ocean; leave and it loses interest.
          if (distance > S.senseRadius * 1.4) {
            this.threat = null;
            this.aggro = 0;
            this.enterState('guard');
            return _tmp.set(0, 0, 0);
          }

          if (distance < this.biteReach && this.biteCooldown <= 0) {
            this.biteCooldown = S.biteInterval;
            this.game.audio.bite(0);
            threat.hurt(S.biteDamage, this);
            _look.subVectors(this.position, threat.position).normalize()
              .multiplyScalar(18).add(this.position);
            return _tmp.subVectors(_look, this.position).normalize().multiplyScalar(S.sprintSpeed);
          }

          return _tmp.subVectors(threat.position, this.position).normalize().multiplyScalar(S.sprintSpeed);
        }

        case 'guard':
        default: {
          this.jawOpen = SL.damp(this.jawOpen, 0.1, 1.5, dt);

          // Slow circuits of the hoard.
          if (this.patrolTarget.distanceToSquared(this.position) < 25 || this.stateTimer > 16) {
            this.stateTimer = 0;
            const angle = Math.random() * Math.PI * 2;
            const radius = SL.randRange(6, this.territoryRadius);
            this.patrolTarget.set(
              this.hoard.x + Math.cos(angle) * radius,
              this.hoard.y + SL.randRange(3, 10),
              this.hoard.z + Math.sin(angle) * radius);
          }

          return _tmp.subVectors(this.patrolTarget, this.position).normalize()
            .multiplyScalar(S.cruiseSpeed * 0.7);
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // The Glasswhale
  // ---------------------------------------------------------------------------

  const WHALE_LABELS = {
    drift: 'drifting',
    hunt: 'hunting stalkers',
    raid: 'heading for the kelp forest',
    swallow: 'feeding',
    clash: 'fighting the king',
    rival: 'going after the Stalker Leviathan',
    withdraw: 'withdrawing'
  };

  class Whale extends SL.Creature {
    constructor(game, species, x, y, z) {
      super(game, species, x, y, z);
      this.territoryRadius = 60;
      this.state = 'drift';
      this.stateTimer = 0;
      this.senseTimer = 0;
      this.biteCooldown = 0;
      this.clashTimer = 0;
      this.clashCooldown = 30;
      this.clashTarget = null;
      this.prey = null;
      this.driftTarget = new THREE.Vector3(x, y, z);
      // Every so often it leaves its own water for the kelp forest, where the
      // stalkers are thickest, hunts there a while and then swims home.
      this.raidTimer = SL.randRange(60, 140);
      this.raidPoint = new THREE.Vector3();
      this.raiding = 0;
      // And every so often it goes looking for its rival, the Stalker Leviathan.
      this.rivalTimer = SL.randRange(50, 120);
      this.rival = null;
    }

    get stateLabel() { return WHALE_LABELS[this.state] || ''; }
    get biteReach() { return this.bodyLength * 0.42 + 3; }

    enterState(state) {
      if (this.state === state) return;
      this.state = state;
      this.stateTimer = 0;
    }

    /** Nothing the diver does makes a whale hostile. */
    provoke() {}
    onHurt() {}

    /** The diver cannot hurt it at all, and the knife should say so. */
    immuneTo(source) { return source === this.game.player; }

    /**
     * And nothing the diver does kills one either. The knife simply does not
     * land on it - it is the one animal in the ocean that is off the table,
     * and it says so rather than silently soaking the hit.
     *
     * A creature is otherwise damaged straight through Creature.hurt, so this
     * has to override the whole method rather than the hook it calls.
     */
    hurt(damage, source) {
      if (this.dead || damage <= 0) return;

      if (source !== this.game.player) {
        // The king can still mark it. Their standoff is the one thing that
        // does, and it is floored at a third of health either way.
        super.hurt(damage, source);
        return;
      }

      // Throttled, because the knife swings faster than anyone wants to read.
      if (this.game.time - (this.refusedAt || -99) > 2.5) {
        this.refusedAt = this.game.time;
        this.game.hud.toast('This is a peaceful leviathan');
      }
    }

    /**
     * A height to swim at over (x, z). The kelp forest is shallow - barely
     * deeper than the whale is long - so it hugs the middle of the water there
     * instead of breaching or scraping the bottom.
     */
    swimHeight(x, z, above) {
      const floor = SL.Biomes.floorHeightAt(x, z);
      const top = SL.WATER_LEVEL - 4;
      return Math.max(Math.min(floor + above, top), Math.min(floor + 4, (floor + top) / 2));
    }

    /** Off to the kelp forest, where the stalkers are. */
    startRaid() {
      this.raidTimer = SL.randRange(120, 240);
      const kelp = SL.Biomes.byId.kelp;
      if (!kelp || !SL.Biomes.randomPointIn) return false;

      // Aim for a stalker already out in the forest if there is one; any
      // point in it otherwise.
      let target = null;
      for (const s of this.game.stalkers) {
        if (s.dead || s.underground) continue;
        if (SL.Biomes.biomeAt(s.position.x, s.position.z) === kelp) { target = s.position; break; }
      }
      const point = target || SL.Biomes.randomPointIn(kelp);
      if (!point) return false;

      this.raidPoint.set(point.x, this.swimHeight(point.x, point.z, 8), point.z);
      this.enterState('raid');
      if (this.game.distanceToPlayer(this.raidPoint) < 90 || this.game.distanceToPlayer(this.position) < 90) {
        this.game.hud.toast('The ' + whaleName(this) + ' is heading for the kelp forest to hunt');
      }
      return true;
    }

    /** Off to pick a fight with the Stalker Leviathan. */
    startRival() {
      this.rivalTimer = SL.randRange(110, 220);
      const king = this.game.kings.find((k) => !k.dead);
      if (!king) return false;
      this.rival = king;
      this.enterState('rival');
      if (this.game.distanceToPlayer(king.position) < 120 || this.game.distanceToPlayer(this.position) < 90) {
        this.game.hud.toast('The ' + whaleName(this) + ' is going after the Stalker Leviathan');
      }
      return true;
    }

    onDeath() {
      SL.Pickup.burst(this.game, 'titanium', this.position, 10);
      SL.Pickup.burst(this.game, 'quartz', this.position, 6);
    }

    sense() {
      // Stalkers anywhere in its enormous range are food.
      let closest = null;
      let closestDistance = this.species.senseRadius;

      for (const stalker of this.game.stalkers) {
        // Not the giants that share the list with the rustjaws (the Greenback).
        if (stalker.dead || stalker.underground || stalker.species.leviathan || stalker.species.onlyIfHit) continue;
        const distance = stalker.position.distanceTo(this.position);
        if (distance < closestDistance) { closestDistance = distance; closest = stalker; }
      }

      for (const king of this.game.kings) tryClash(this, king, this.game);

      if (closest && (this.state === 'drift' || this.state === 'raid')) {
        this.prey = closest;
        this.enterState('hunt');
      }
    }

    desiredVelocity(dt) {
      const S = this.species;
      this.stateTimer += dt;
      this.biteCooldown = Math.max(0, this.biteCooldown - dt);
      this.clashCooldown = Math.max(0, this.clashCooldown - dt);

      this.senseTimer -= dt;
      if (this.senseTimer <= 0) {
        this.senseTimer = 0.8;
        if (this.state === 'drift' || this.state === 'hunt' || this.state === 'raid' || this.state === 'rival') this.sense();
      }

      // Time spent hunting the forest runs down; when it is gone it goes home.
      if (this.raiding > 0) this.raiding = Math.max(0, this.raiding - dt);
      if (this.state === 'drift' && this.raiding <= 0) {
        this.raidTimer -= dt;
        if (this.raidTimer <= 0) this.startRaid();
        this.rivalTimer -= dt;
        if (this.rivalTimer <= 0 && this.state === 'drift') this.startRival();
      }

      switch (this.state) {
        case 'clash':
          return clashStep(this, dt, this.game);

        case 'withdraw': {
          this.jawOpen = SL.damp(this.jawOpen, 0, 1.5, dt);
          if (this.stateTimer > 16) this.enterState('drift');
          const from = this.clashTarget ? this.clashTarget.position : this.driftTarget;
          return _tmp.subVectors(this.position, from).normalize().multiplyScalar(S.cruiseSpeed);
        }

        case 'hunt': {
          const prey = this.prey;
          if (!prey || prey.dead || this.stateTimer > 40) {
            this.prey = null;
            this.enterState('drift');
            return _tmp.set(0, 0, 0);
          }

          const distance = prey.position.distanceTo(this.position);
          this.jawOpen = SL.damp(this.jawOpen, distance < 16 ? 1 : 0.2, 2, dt);

          if (distance < this.biteReach) {
            // Swallowed whole.
            this.game.audio.bite(this.game.distanceToPlayer(this.position));
            prey.hurt(99999, this);
            this.prey = null;
            this.enterState('swallow');
            if (this.game.distanceToPlayer(this.position) < 70) {
              this.game.hud.toast('The ' + whaleName(this) + (prey.species.name && /Rustjaw/.test(prey.species.name) ? ' took a rustjaw' : ' took a stalker'));
            }
            return _tmp.set(0, 0, 0);
          }

          // Lead the target - it is slow, so it aims well ahead.
          _look.copy(prey.velocity).multiplyScalar(Math.min(distance / S.sprintSpeed, 3)).add(prey.position);
          // Never up into the surface after one - it stays a few metres under.
          _look.y = Math.min(_look.y, SL.WATER_LEVEL - 3.5);
          return _tmp.subVectors(_look, this.position).normalize().multiplyScalar(S.sprintSpeed);
        }

        case 'rival': {
          const king = this.rival;
          if (!king || king.dead || this.stateTimer > 300) {
            this.rival = null;
            this.enterState('drift');
            return _tmp.set(0, 0, 0);
          }
          this.jawOpen = SL.damp(this.jawOpen, 0.4, 1, dt);
          _look.copy(king.position);
          _look.y = Math.min(_look.y, SL.WATER_LEVEL - 3.5);
          return _tmp.subVectors(_look, this.position).normalize().multiplyScalar(S.sprintSpeed * 0.85);
        }

        case 'raid': {
          this.jawOpen = SL.damp(this.jawOpen, 0.1, 1, dt);
          const p = this.raidPoint;
          const here = SL.Biomes.biomeAt(this.position.x, this.position.z);
          if (p.distanceToSquared(this.position) < 400 || here === SL.Biomes.byId.kelp || this.stateTimer > 400) {
            // Arrived. Stay and hunt the forest for a while, around where it came in.
            this.raiding = SL.randRange(60, 100);
            p.set(this.position.x, this.swimHeight(this.position.x, this.position.z, 8), this.position.z);
            this.driftTarget.copy(p);
            this.enterState('drift');
            return _tmp.set(0, 0, 0);
          }
          return _tmp.subVectors(p, this.position).normalize().multiplyScalar(S.sprintSpeed * 0.85);
        }

        case 'swallow': {
          this.jawOpen = Math.max(0, 1 - this.stateTimer / 3);
          if (this.stateTimer > 3) this.enterState('drift');
          return _tmp.copy(this.velocity).normalize().multiplyScalar(S.cruiseSpeed * 0.4);
        }

        case 'drift':
        default: {
          this.jawOpen = SL.damp(this.jawOpen, 0.05, 1, dt);

          if (this.driftTarget.distanceToSquared(this.position) < 100 || this.stateTimer > 30) {
            this.stateTimer = 0;
            const angle = Math.random() * Math.PI * 2;
            // In the forest it circles the raid point; otherwise its own water.
            const home = this.raiding > 0 ? this.raidPoint : this.territory;
            const radius = SL.randRange(20, this.raiding > 0 ? 45 : this.territoryRadius);
            const x = home.x + Math.cos(angle) * radius;
            const z = home.z + Math.sin(angle) * radius;
            this.driftTarget.set(x, this.swimHeight(x, z, SL.randRange(12, 30)), z);
          }

          return _tmp.subVectors(this.driftTarget, this.position).normalize().multiplyScalar(S.cruiseSpeed);
        }
      }
    }
  }

  /**
   * Cheat: drag the two leviathans together and start a clash, then put the
   * diver somewhere safe to watch it from. Normally this only happens when the
   * whale's wandering brings it into the king's water, which can take a while.
   */
  SL.forceClash = function (game) {
    const king = game.kings.find((k) => !k.dead);
    const whale = game.whales.find((w) => !w.dead);

    if (!king || !whale) {
      game.hud.toast('Both leviathans have to be alive for that');
      return false;
    }

    // Reset them to full and clear the standoff cooldown.
    king.health = king.species.maxHealth;
    whale.health = whale.species.maxHealth;
    king.clashCooldown = 0;
    whale.clashCooldown = 0;
    king.threat = null;
    king.aggro = 0;

    // Bring the whale to the king, a little above and off to one side.
    whale.object.position.copy(king.position).add(new THREE.Vector3(16, 5, 0));
    whale.velocity.set(0, 0, 0);

    if (!tryClash(king, whale, game)) {
      game.hud.toast('They would not engage');
      return false;
    }

    // A ringside seat. Close enough to see through the murk out here, far
    // enough to stay clear of two animals throwing their weight around.
    const seat = king.position.clone().add(new THREE.Vector3(5, 9, 19));
    game.player.position.copy(seat);
    game.player.velocity.set(0, 0, 0);

    const look = new THREE.Vector3().subVectors(
      king.position.clone().lerp(whale.position, 0.5), seat).normalize();
    game.player.yaw = Math.atan2(-look.x, -look.z);
    game.player.pitch = Math.asin(SL.clamp(look.y, -1, 1));

    game.hud.toast('SANDWICH — the leviathans are fighting');
    return true;
  };

  SL.KingStalker = KingStalker;
  SL.Whale = Whale;
})(window.SL);

/**
 * The Red Puff Leviathan.
 *
 * The third leviathan, and the only one that never hunts anything. It grazes
 * the reef and would rather be left alone. Provoke it and it does not chase:
 * it swells to twice its size, throws a cage of thorned vines up around
 * whatever provoked it, then comes after it - slowly, because a swollen fish
 * is not a fast one, but it does not stop until the aggro runs out.
 *
 * Being caged is the threat. The vines are solid, they wither on their own, and
 * a knife cuts through one faster than waiting does.
 */
(function (SL) {
  'use strict';

  const _tmp = new THREE.Vector3();

  const LABELS = {
    graze: 'grazing the reef',
    puffed: 'swollen and furious',
    settle: 'deflating'
  };

  class RedPuff extends SL.Creature {
    constructor(game, species, x, y, z) {
      super(game, species, x, y, z);
      this.territoryRadius = 34;
      this.state = 'graze';
      this.stateTimer = 0;
      this.biteCooldown = 0;
      this.cageCooldown = 0;
      this.chargeCooldown = 0;
      this.threat = null;
      this.aggro = 0;
      this.puff = 0;                       // 0 slack, 1 fully inflated
      this.grazeTarget = new THREE.Vector3(x, y, z);
    }

    get stateLabel() { return LABELS[this.state] || ''; }
    get biteReach() { return this.bodyLength * 0.5 + 2; }

    enterState(state) {
      if (this.state === state) return;
      this.state = state;
      this.stateTimer = 0;
    }

    /** Purely defensive: it only ever reacts to being hit. */
    provoke(threat) {
      if (this.dead || !threat) return;
      this.threat = threat;
      this.aggro = 16;

      if (this.state !== 'puffed') {
        this.enterState('puffed');
        this.game.hud.toast('The Red Puff swells');
      }

      // Every hit stokes it further, up to a hard ceiling.
      this.aggro = Math.min(this.aggro + 8, 34);

      // Throw the cage, but not every single time it is touched.
      if (this.cageCooldown <= 0) {
        this.cageCooldown = 9;
        // Sixteen stalks on a three-metre ring puts roughly 1.2 m between
        // their centres and 0.3 m between their edges - comfortably narrower
        // than the diver, so the ring holds instead of being squeezed through.
        SL.Vine.cage(this.game, threat.position, 3.0, 16);
        this.game.audio.crystal();
      }
    }

    onHurt(damage, source) { this.provoke(source); }

    onDeath() {
      SL.Pickup.burst(this.game, 'quartz', this.position, 8);
      SL.Pickup.burst(this.game, 'titanium', this.position, 5);
      SL.Pickup.burst(this.game, 'diamond', this.position, 2);
    }

    /** Inflation is a scale on the body, so it reads at any distance. */
    animate(dt) {
      super.animate(dt);
      const scale = 1 + this.puff * 0.85;
      this.bodyMesh.scale.setScalar(scale);
      if (this.jawMesh) this.jawMesh.scale.setScalar(scale);
    }

    desiredVelocity(dt) {
      const S = this.species;
      this.stateTimer += dt;
      this.aggro = Math.max(0, this.aggro - dt);
      this.biteCooldown = Math.max(0, this.biteCooldown - dt);
      this.cageCooldown = Math.max(0, this.cageCooldown - dt);
      this.chargeCooldown = Math.max(0, this.chargeCooldown - dt);

      switch (this.state) {
        case 'puffed': {
          this.puff = SL.damp(this.puff, 1, 3, dt);
          this.jawOpen = SL.damp(this.jawOpen, 0.25, 2, dt);

          const threat = this.threat;
          if (!threat || threat.dead || this.aggro <= 0) {
            this.enterState('settle');
            return _tmp.set(0, 0, 0);
          }

          const distance = threat.position.distanceTo(this.position);

          if (distance < this.biteReach && this.biteCooldown <= 0) {
            this.biteCooldown = S.biteInterval;
            this.game.audio.bite(0);
            threat.hurt(S.biteDamage, this);
          }

          // Now that it is up, it comes for whoever woke it. A ball of spines
          // is slow, so this is a thing you can outswim in open water - which
          // is exactly why it cages you first.
          if (distance > 90) {
            this.enterState('settle');
            return _tmp.set(0, 0, 0);
          }

          // A fresh cage every so often, so running only buys you distance.
          if (this.cageCooldown <= 0 && distance < 30) {
            this.cageCooldown = 9;
            SL.Vine.cage(this.game, threat.position, 3.0, 16);
            this.game.audio.crystal();
          }

          _tmp.subVectors(threat.position, this.position).normalize();

          // It lunges in bursts rather than grinding along at one speed. The
          // burst is faster than a diver swims and the grind is slower, so
          // sprinting away works and paddling away does not - which is the
          // whole trade, because sprinting burns air you may not have.
          let speed = S.cruiseSpeed * 1.9;
          if (this.chargeCooldown <= 0 && distance < 34) {
            this.chargeCooldown = SL.randRange(3.5, 6);
            this.game.audio.bite(this.game.distanceToPlayer(this.position));
          }
          if (this.chargeCooldown > 2.6) speed = S.sprintSpeed;

          // Close enough to bite and it stops shoving, so it does not push the
          // diver out through its own vines.
          if (distance < this.biteReach * 0.8) speed *= 0.15;

          return _tmp.multiplyScalar(speed);
        }

        case 'settle': {
          this.puff = SL.damp(this.puff, 0, 1.2, dt);
          this.jawOpen = SL.damp(this.jawOpen, 0.05, 1.5, dt);
          if (this.stateTimer > 6) { this.threat = null; this.enterState('graze'); }
          return _tmp.set(0, 0, 0);
        }

        case 'graze':
        default: {
          this.puff = SL.damp(this.puff, 0, 1.5, dt);
          this.jawOpen = SL.damp(this.jawOpen, 0.1 + 0.1 * Math.sin(this.game.time * 0.7), 1, dt);

          if (this.grazeTarget.distanceToSquared(this.position) < 16 || this.stateTimer > 20) {
            this.stateTimer = 0;
            const angle = SL.random() * Math.PI * 2;
            const radius = SL.randRange(8, this.territoryRadius);
            const x = this.territory.x + Math.cos(angle) * radius;
            const z = this.territory.z + Math.sin(angle) * radius;
            this.grazeTarget.set(x, SL.Biomes.floorHeightAt(x, z) + SL.randRange(3, 8), z);
          }

          return _tmp.subVectors(this.grazeTarget, this.position).normalize()
            .multiplyScalar(S.cruiseSpeed * 0.7);
        }
      }
    }
  }

  SL.RedPuff = RedPuff;
})(window.SL);

/**
 * The Glow Leviathan.
 *
 * The abyssal plain is half the sea floor and it is meant to feel like
 * crossing nothing. This is the one thing out there - a thirteen-metre fish
 * lit from the inside, which is the only leviathan that is genuinely a light
 * source rather than a shape you make out. Everything else in the game is lit
 * by three fixed lights; this one carries its own and drags it across the dark.
 *
 * And the light is bait. It drifts and breathes and looks like a landmark from
 * two hundred metres, and when you come close enough it puts itself out - the
 * only light on the plain, gone - and takes you in the dark. Nothing else in
 * this game hunts the diver on purpose; the four other leviathans all have to
 * be provoked first, and the whale cannot hurt you at all.
 */
(function (SL) {
  'use strict';

  const _tmp = new THREE.Vector3();

  const LABELS = {
    drift: 'crossing the dark',
    lure: 'waiting for you',
    dark: 'gone out',
    strike: 'coming',
    withdraw: 'circling back',
    angry: 'blazing'
  };

  /** Inside this it stops drifting and starts working on you. */
  const LURE_RANGE = 44;

  /** How close it gets before it puts the light out and charges. */
  const STRIKE_RANGE = 22;

  /** Past this it loses interest and goes back to crossing. */
  const GIVE_UP_RANGE = 105;

  /** How close the mouth has to get. */
  const MOUTH_REACH = 5.5;

  const _mouth = new THREE.Vector3();

  /**
   * Resting light, and what a flare or a wound pushes it to.
   *
   * These are large against a scene whose three fixed lights deliberately total
   * about 1.0 - but this one is a local light in the darkest biome in the game,
   * and if it does not visibly lay a pool of light on the sea floor then it is
   * a painted fish rather than a lamp.
   */
  const CALM_LIGHT = 5.5;
  const FLARE_LIGHT = 14;

  /** How far the light reaches. Far - it is supposed to be a landmark. */
  const LIGHT_RANGE = 120;

  class GlowLeviathan extends SL.Creature {
    constructor(game, species, x, y, z) {
      super(game, species, x, y, z);
      this.territoryRadius = 150;
      this.state = 'drift';
      this.stateTimer = 0;
      this.biteCooldown = 0;
      this.aggro = 0;
      this.threat = null;
      this.hunts = 0;
      this.restTimer = 0;
      this.driftTarget = new THREE.Vector3(x, y, z);

      // Its own light, carried in the middle of the body. This is the whole
      // creature really - the mesh is unlit and would read the same in a jar;
      // what makes it a leviathan is that the sea floor lights up under it.
      this.glow = 1;
      // A slow falloff, so the light is a wide dim pool rather than a hotspot.
      this.lamp = new THREE.PointLight(0x69e4ff, CALM_LIGHT, LIGHT_RANGE, 1.0);
      this.object.add(this.lamp);

      // Its own materials, because of one flag: fog is off.
      //
      // Every other colour in the game is fogged, which is what makes the murk
      // work - but a fogged light source dims with distance, and a light that
      // dims with distance is not a landmark. Bioluminescence in dark water
      // reads at range precisely because it is emitting rather than reflecting,
      // so this animal is the one thing the murk does not eat.
      const lit = game.materials.glow.clone();
      lit.fog = false;
      this.bodyMesh.material = lit;
      this.tailMesh.material = lit;
      if (this.jawMesh) this.jawMesh.material = lit;

      // A halo, which is what actually reads as the light coming off it. The
      // lamp lights things near it, but the abyssal floor out here is coarse
      // terrain on per-vertex Lambert and a point light barely marks it - the
      // glow has to be something you can see in the water itself.
      this.halo = new THREE.Mesh(this.bodyMesh.geometry, game.materials.halo.clone());
      this.halo.material.fog = false;
      this.halo.scale.setScalar(1.5);
      this.object.add(this.halo);

      this.pulse = SL.random() * Math.PI * 2;
    }

    get stateLabel() { return LABELS[this.state] || ''; }
    get biteReach() { return this.bodyLength * 0.44 + 3; }

    /**
     * Where its mouth actually is.
     *
     * Measuring the bite from the pivot of a thirteen-metre animal is what let
     * it hang six metres over a diver on the sea floor looking like it was
     * biting and never landing anything: its nose was on them, its centre was
     * not. A long fish bites with its head, so the check uses the head.
     */
    mouthPosition() {
      return _mouth.set(0, 0, this.bodyLength * 0.45)
        .applyQuaternion(this.object.quaternion).add(this.position);
    }

    /** True if the mouth is on the target, however far away the pivot is. */
    canBite(target) {
      return this.mouthPosition().distanceToSquared(target.position) < MOUTH_REACH * MOUTH_REACH;
    }

    /** Whether it is currently working on the diver, for the proximity warning. */
    get hunting() {
      return !this.dead && (this.state === 'lure' || this.state === 'dark'
        || this.state === 'strike' || this.state === 'angry');
    }

    enterState(state) {
      if (this.state === state) return;
      this.state = state;
      this.stateTimer = 0;
    }

    /** Cutting it skips the theatre and puts it straight onto you. */
    provoke(threat) {
      if (this.dead || !threat) return;
      this.threat = threat;
      this.aggro = 24;
      if (this.state !== 'angry') {
        this.enterState('angry');
        this.game.hud.toast('The Glow Leviathan flares');
      }
    }

    onHurt(damage, source) { this.provoke(source); }

    onDeath() {
      // The light goes out with it.
      this.lamp.intensity = 0;
      SL.Pickup.burst(this.game, 'quartz', this.position, 12);
      SL.Pickup.burst(this.game, 'diamond', this.position, 4);
      SL.Pickup.burst(this.game, 'titanium', this.position, 8);
      this.game.hud.toast('The Glow Leviathan is dark');
    }

    /** The light breathes, and dies with the animal. */
    animate(dt) {
      super.animate(dt);

      this.pulse += dt * (this.state === 'drift' ? 0.9 : 2.6);

      // What the light is doing is the whole tell, so it is a per-state value
      // rather than on/off: steady while crossing, brighter while luring you
      // in, out while it closes, and white once it has committed.
      let target = CALM_LIGHT;
      if (this.dead) target = 0;
      else if (this.state === 'lure') target = CALM_LIGHT * 1.5;
      else if (this.state === 'dark') target = CALM_LIGHT * 0.06;
      else if (this.state === 'strike' || this.state === 'angry') target = FLARE_LIGHT;
      else if (this.state === 'withdraw') target = CALM_LIGHT * 0.5;

      // It goes out fast and comes back slowly, which is what makes the dark
      // feel like something happening rather than a fade.
      const rate = this.state === 'dark' ? 5.5 : 2.2;
      this.glow = SL.damp(this.glow, target / CALM_LIGHT, rate, dt);

      const breath = 1 + Math.sin(this.pulse) * 0.16 + Math.sin(this.pulse * 2.7) * 0.06;
      this.lamp.intensity = Math.max(0, this.glow * CALM_LIGHT * breath);

      // Cold blue at rest, hot white when it is angry, so the colour of the
      // water around it tells you what it is doing before the label does.
      const heat = SL.clamp((this.lamp.intensity - CALM_LIGHT) / (FLARE_LIGHT - CALM_LIGHT), 0, 1);
      this.lamp.color.setRGB(
        SL.lerp(0.41, 1.0, heat),
        SL.lerp(0.89, 0.97, heat),
        1.0);

      // The halo breathes with the lamp and swells when it flares, so the glow
      // reads from far enough away to be a landmark.
      // Capped well below the lamp's range. Additive at full flare the halo
      // turns into a solid white slab that swallows the animal - the blaze is
      // supposed to be light coming off it, so the lamp carries the intensity
      // and the halo only ever thickens a little.
      const shine = Math.min(this.glow, 1.9);
      this.halo.material.opacity = 0.17 * shine * breath;
      this.halo.material.color.copy(this.lamp.color);
      this.halo.scale.setScalar(1.35 + shine * 0.22 + Math.sin(this.pulse) * 0.05);
      this.halo.visible = this.halo.material.opacity > 0.01;
    }

    desiredVelocity(dt) {
      const S = this.species;
      const player = this.game.player;

      this.stateTimer += dt;
      this.aggro = Math.max(0, this.aggro - dt);
      this.biteCooldown = Math.max(0, this.biteCooldown - dt);

      this.restTimer = Math.max(0, this.restTimer - dt);

      const playerDistance = player.dead ? Infinity : player.position.distanceTo(this.position);

      // --- Hunting -------------------------------------------------------------
      //
      // Three beats: hang and glow while you close, put the light out and come
      // in dark, then bite. Split across states so each one is a thing you can
      // read off the water rather than one continuous chase.

      if (this.state === 'lure') {
        this.jawOpen = SL.damp(this.jawOpen, 0.3, 2, dt);

        if (playerDistance > GIVE_UP_RANGE) { this.enterState('drift'); return _tmp.set(0, 0, 0); }

        if (playerDistance < STRIKE_RANGE || this.stateTimer > 5) {
          this.enterState('dark');
          this.game.audio.blow(this.game.distanceToPlayer(this.position));
          this.game.hud.toast('The light goes out');
          return _tmp.set(0, 0, 0);
        }

        // Barely moving - it is letting you come to it.
        return _tmp.subVectors(player.position, this.position).normalize()
          .multiplyScalar(S.cruiseSpeed * 0.35);
      }

      if (this.state === 'dark') {
        this.jawOpen = SL.damp(this.jawOpen, 0.15, 3, dt);

        // A moment of nothing, then it commits.
        if (this.stateTimer > 1.6) {
          this.enterState('strike');
          this.game.audio.bite(this.game.distanceToPlayer(this.position));
        }

        return _tmp.subVectors(player.position, this.position).normalize()
          .multiplyScalar(S.cruiseSpeed);
      }

      if (this.state === 'strike') {
        this.jawOpen = SL.damp(this.jawOpen, 1, 6, dt);

        if (this.biteCooldown <= 0 && this.canBite(player)) {
          this.biteCooldown = S.biteInterval;
          this.game.audio.bite(0);
          player.hurt(S.biteDamage, this);
          this.hunts++;
          this.enterState('withdraw');
          return _tmp.set(0, 0, 0);
        }

        // A charge is a committed run, not a chase - it overshoots and has to
        // come round again, which is what gives you room to get away.
        if (this.stateTimer > 4.5 || playerDistance > GIVE_UP_RANGE) {
          this.enterState('withdraw');
          return _tmp.set(0, 0, 0);
        }

        return _tmp.subVectors(player.position, this.mouthPosition()).normalize()
          .multiplyScalar(S.sprintSpeed);
      }

      if (this.state === 'withdraw') {
        this.jawOpen = SL.damp(this.jawOpen, 0.1, 2, dt);

        // Short. A diver who stands their ground regenerates 2.5 health a
        // second once eighteen seconds pass without a hit, so a slow cycle
        // means it cannot kill anyone - it has to come back inside that window
        // or it is weather rather than a predator.
        if (this.stateTimer > 3.5) {
          this.restTimer = 2;
          this.enterState('drift');
          return _tmp.set(0, 0, 0);
        }

        // Swings wide before it relights, so the next pass comes from somewhere
        // else in the dark.
        return _tmp.subVectors(this.position, player.position).normalize()
          .multiplyScalar(S.cruiseSpeed * 1.3);
      }

      if (this.state === 'angry') {
        this.jawOpen = SL.damp(this.jawOpen, playerDistance < 18 ? 0.9 : 0.35, 3, dt);

        if (!this.threat || this.threat.dead || this.aggro <= 0 || playerDistance > 130) {
          this.threat = null;
          this.enterState('drift');
          return _tmp.set(0, 0, 0);
        }

        if (this.biteCooldown <= 0 && this.canBite(this.threat)) {
          this.biteCooldown = S.biteInterval;
          this.game.audio.bite(0);
          this.threat.hurt(S.biteDamage, this);
        }

        return _tmp.subVectors(this.threat.position, this.position).normalize()
          .multiplyScalar(S.sprintSpeed);
      }

      // Crossing, and something has swum into range: start working on it. The
      // rest timer after a pass is what stops it becoming an unbroken grind -
      // there is always a window to leave in.
      if (playerDistance < LURE_RANGE && this.restTimer <= 0 && !player.dead) {
        this.enterState('lure');
        this.game.hud.toast('The Glow Leviathan has seen you');
        return _tmp.set(0, 0, 0);
      }

      this.jawOpen = SL.damp(this.jawOpen, 0.12, 1, dt);

      // --- Crossing ------------------------------------------------------------
      //
      // A long, slow line across open water rather than a circuit, because the
      // point of it is that you meet it somewhere out there.
      if (this.driftTarget.distanceToSquared(this.position) < 225 || this.stateTimer > 70) {
        this.stateTimer = 0;
        const angle = SL.random() * Math.PI * 2;
        const radius = SL.randRange(60, this.territoryRadius);
        const x = this.territory.x + Math.cos(angle) * radius;
        const z = this.territory.z + Math.sin(angle) * radius;
        this.driftTarget.set(x,
          Math.min(SL.Biomes.floorHeightAt(x, z) + SL.randRange(7, 16), SL.WATER_LEVEL - 8), z);
      }

      return _tmp.subVectors(this.driftTarget, this.position).normalize()
        .multiplyScalar(S.cruiseSpeed);
    }
  }

  // ---------------------------------------------------------------------------
  // The Diamond Fish Leviathan
  // ---------------------------------------------------------------------------
  //
  // The crystal caverns' own, and the one animal in the game whose defining
  // stat is how much it can take. Everything else down there is a question of
  // whether you can land the hits before it lands them; this one is a question
  // of whether you can keep landing them for two solid minutes.
  //
  // Three thousand health is only the headline. What actually makes it what it
  // is:
  //
  //  * it heals whenever you stop, so chipping away at it between runs for air
  //    does nothing at all - the wound is gone by the time you are back;
  //  * hit it hard enough in a short enough window and it SETS: it stops dead,
  //    hardens, takes a third of the damage it otherwise would, and grows a
  //    couple of hundred health back while you stand there. That is the tell,
  //    and it is deliberately readable - it glitters and stops moving. Keep
  //    swinging through it and you still make progress, just slowly.
  //
  // It is slow and it turns like a barge, which is the counterweight. You can
  // out-swim it trivially; you simply cannot out-last it by half-measures.

  const DIAMOND_LABELS = {
    patrol: 'grinding crystal',
    close: 'coming for you',
    shrug: 'turning about',
    set: 'set hard'
  };

  /** Seconds without a hit before the wounds start closing. */
  const REGEN_DELAY = 5;

  /** Health a second it grows back, once it is left alone. */
  const REGEN_RATE = 7;

  /** Damage inside DAMAGE_WINDOW seconds that makes it set. */
  const SET_THRESHOLD = 300;
  const DAMAGE_WINDOW = 7;

  /** How long it stays set, what it heals while it is, and what it shrugs off. */
  const SET_SECONDS = 5;
  const SET_REGEN = 40;
  const SET_ARMOUR = 0.65;

  /** So it cannot chain them back to back. */
  const SET_COOLDOWN = 20;

  /** Past this it gives up and goes back to the crystal. */
  const DIAMOND_GIVE_UP = 95;

  /** How far from its own ground it will get before it turns round. */
  const DIAMOND_LEASH = 1.5;

  class DiamondLeviathan extends SL.Creature {
    constructor(game, species, x, y, z) {
      super(game, species, x, y, z);
      this.territoryRadius = 70;

      this.state = 'patrol';
      this.stateTimer = 0;
      this.biteCooldown = 0;
      this.aggro = 0;
      this.threat = null;

      /** Time since the last hit, and damage taken inside the window. */
      this.sinceHurt = 99;
      this.damageWindow = 0;
      this.windowTimer = 0;
      this.setCooldown = 0;
      this.sets = 0;

      this.driftTarget = new THREE.Vector3(x, y, z);
      this.shine = 0;

      // The glitter. Additive and back-faced, so it lies over the body as
      // light coming off the facets rather than as a shell around it - and it
      // is what makes setting hard something you can see from across a cavern
      // instead of a number you have to infer.
      this.halo = new THREE.Mesh(this.bodyMesh.geometry, game.materials.halo.clone());
      this.halo.material.color.setRGB(0.78, 0.93, 1.0);
      this.halo.scale.setScalar(1.12);
      this.halo.visible = false;
      this.object.add(this.halo);

      this.pulse = SL.random() * Math.PI * 2;
    }

    get stateLabel() { return DIAMOND_LABELS[this.state] || ''; }
    get biteReach() { return this.bodyLength * 0.45 + 2.5; }

    /** Eleven metres of animal bites with its head, not its middle. */
    mouthPosition() {
      return _mouth.set(0, 0, this.bodyLength * 0.45)
        .applyQuaternion(this.object.quaternion).add(this.position);
    }

    canBite(target) {
      const reach = Math.max(2.5, this.bodyLength * 0.28);
      return this.mouthPosition().distanceToSquared(target.position) < reach * reach;
    }

    get hunting() {
      return !this.dead && (this.state === 'close' || this.state === 'shrug');
    }

    /**
     * Whether a point is its own country.
     *
     * It is the caverns' animal and it stays in the caverns: the crystal runs
     * right up against the abyssal plain down here, and without this it drifts
     * off the mineral floor and spends its life over open mud. It is also the
     * defence against it - lead it to the edge of the crystal and it has to
     * let you go.
     */
    onCrystal(x, z) {
      return SL.Biomes.biomeAt(x, z) === SL.Biomes.byId.crystal;
    }

    /** Somewhere else on the crystal to be. */
    pickDrift() {
      for (let attempt = 0; attempt < 14; attempt++) {
        const angle = SL.random() * Math.PI * 2;
        const radius = SL.randRange(15, this.territoryRadius);
        const x = this.territory.x + Math.cos(angle) * radius;
        const z = this.territory.z + Math.sin(angle) * radius;
        if (!this.onCrystal(x, z)) continue;

        this.driftTarget.set(x,
          Math.min(SL.Biomes.floorHeightAt(x, z) + SL.randRange(8, 18), SL.WATER_LEVEL - 10), z);
        return;
      }
      this.driftTarget.copy(this.territory);
    }

    enterState(state) {
      if (this.state === state) return;
      this.state = state;
      this.stateTimer = 0;
    }

    /**
     * Damage, and the two things it feeds.
     *
     * A set animal shrugs most of a hit off, and every hit resets the clock on
     * its healing and adds to the running total that decides whether it sets
     * in the first place. Hitting it harder is what provokes the armour, which
     * is the trade at the heart of the fight.
     */
    hurt(damage, source) {
      if (this.dead || damage <= 0) return;

      const landed = this.state === 'set' ? damage * (1 - SET_ARMOUR) : damage;
      this.sinceHurt = 0;
      this.damageWindow += landed;
      this.windowTimer = DAMAGE_WINDOW;

      super.hurt(landed, source);
    }

    provoke(threat) {
      if (this.dead || !threat) return;
      this.threat = threat;
      this.aggro = 26;
      if (this.state === 'patrol') this.enterState('close');
    }

    onHurt(damage, source) { this.provoke(source); }

    onDeath() {
      // It is made of the thing you came down here for.
      SL.Pickup.burst(this.game, 'diamond', this.position, 14);
      SL.Pickup.burst(this.game, 'quartz', this.position, 10);
      SL.Pickup.burst(this.game, 'titanium', this.position, 6);
      this.game.hud.toast('The Diamond Fish Leviathan breaks');
    }

    /** The facets catch the light, and blaze while it is set. */
    animate(dt) {
      super.animate(dt);

      this.pulse += dt * (this.state === 'set' ? 5.5 : 1.4);
      const target = this.dead ? 0 : (this.state === 'set' ? 1 : 0.16);
      this.shine = SL.damp(this.shine, target, this.state === 'set' ? 6 : 2, dt);

      const glint = 1 + Math.sin(this.pulse) * 0.3;
      this.halo.material.opacity = 0.26 * this.shine * glint;
      this.halo.scale.setScalar(1.08 + this.shine * 0.16);
      this.halo.visible = this.halo.material.opacity > 0.015;
    }

    desiredVelocity(dt) {
      const S = this.species;
      const player = this.game.player;

      this.stateTimer += dt;
      this.aggro = Math.max(0, this.aggro - dt);
      this.biteCooldown = Math.max(0, this.biteCooldown - dt);
      this.setCooldown = Math.max(0, this.setCooldown - dt);
      this.sinceHurt += dt;

      // The damage window is a rolling one: stop hitting it and the total it
      // is measuring goes away, which is why a set has to be earned in one go.
      this.windowTimer -= dt;
      if (this.windowTimer <= 0) { this.damageWindow = 0; this.windowTimer = 0; }

      // --- Health, which is the whole animal ---------------------------------
      if (this.state === 'set') {
        this.health = Math.min(S.maxHealth, this.health + SET_REGEN * dt);
      } else if (this.sinceHurt > REGEN_DELAY && this.health < S.maxHealth) {
        this.health = Math.min(S.maxHealth, this.health + REGEN_RATE * dt);
      }

      if (this.state !== 'set' && this.setCooldown <= 0
        && this.damageWindow >= SET_THRESHOLD) {
        this.enterState('set');
        this.damageWindow = 0;
        this.sets++;
        this.game.audio.blow(this.game.distanceToPlayer(this.position));
        this.game.hud.toast('The Diamond Fish sets hard');
      }

      const playerDistance = player.dead ? Infinity : player.position.distanceTo(this.position);

      // --- Set: it stops, and the wound closes -------------------------------
      if (this.state === 'set') {
        this.jawOpen = SL.damp(this.jawOpen, 0, 3, dt);
        if (this.stateTimer > SET_SECONDS) {
          this.setCooldown = SET_COOLDOWN;
          this.enterState(playerDistance < DIAMOND_GIVE_UP ? 'close' : 'patrol');
        }
        // Dead still. That is the point of it.
        return _tmp.set(0, 0, 0);
      }

      // --- Shrug: the pause after a bite -------------------------------------
      if (this.state === 'shrug') {
        this.jawOpen = SL.damp(this.jawOpen, 0.1, 2, dt);
        if (this.stateTimer > 3) {
          this.enterState(playerDistance < DIAMOND_GIVE_UP && !player.dead ? 'close' : 'patrol');
          return _tmp.set(0, 0, 0);
        }
        // Swings away rather than sitting on top of you, so there is a window
        // to break off in - it is slow, and that is your whole advantage.
        return _tmp.subVectors(this.position, player.position).normalize()
          .multiplyScalar(S.cruiseSpeed);
      }

      // --- Closing -----------------------------------------------------------
      if (this.state === 'close') {
        const quarry = this.threat && !this.threat.dead && this.aggro > 0 ? this.threat : player;
        const gap = quarry.dead ? Infinity : quarry.position.distanceTo(this.position);

        this.jawOpen = SL.damp(this.jawOpen, gap < 20 ? 0.85 : 0.3, 3, dt);

        // Too far from the crystal, or the quarry is simply gone.
        const fromHome = Math.hypot(this.position.x - this.territory.x,
          this.position.z - this.territory.z);
        if (gap > DIAMOND_GIVE_UP || quarry.dead
          || fromHome > this.territoryRadius * DIAMOND_LEASH) {
          this.threat = null;
          this.enterState('patrol');
          this.pickDrift();
          return _tmp.set(0, 0, 0);
        }

        if (this.biteCooldown <= 0 && this.canBite(quarry)) {
          this.biteCooldown = S.biteInterval;
          this.game.audio.bite(this.game.distanceToPlayer(this.position));
          quarry.hurt(S.biteDamage, this);
          this.enterState('shrug');
          return _tmp.set(0, 0, 0);
        }

        // Aimed with the mouth, not the middle: driving the pivot at someone
        // puts the jaw five metres past them and the bite never fires.
        return _tmp.subVectors(quarry.position, this.mouthPosition()).normalize()
          .multiplyScalar(S.sprintSpeed);
      }

      // --- Patrol ------------------------------------------------------------
      this.jawOpen = SL.damp(this.jawOpen, 0.1, 1, dt);

      if (playerDistance < S.senseRadius && !player.dead) {
        this.enterState('close');
        this.game.hud.toast('The Diamond Fish Leviathan has seen you');
        return _tmp.set(0, 0, 0);
      }

      // Off its own ground - a chase, or a drift that clipped the edge of the
      // crystal - so the next thing it does is go back to the middle of it.
      if (!this.onCrystal(this.position.x, this.position.z)) {
        this.driftTarget.copy(this.territory);
      } else if (this.driftTarget.distanceToSquared(this.position) < 144 || this.stateTimer > 50) {
        this.stateTimer = 0;
        this.pickDrift();
      }

      return _tmp.subVectors(this.driftTarget, this.position).normalize()
        .multiplyScalar(S.cruiseSpeed);
    }
  }

  SL.GlowLeviathan = GlowLeviathan;
  SL.DiamondLeviathan = DiamondLeviathan;
})(window.SL);
