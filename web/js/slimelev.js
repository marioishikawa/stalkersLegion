/**
 * The Blue Slime Leviathan, in Frostmere's Glacier Basin.
 *
 * A huge wobbling blob of blue slime. It does not bite: it hangs back and
 * spits big, slow bubbles of slime at you, and a bubble that touches you
 * kills you outright. They are slow enough to swim out of the way of - that
 * is the fight. Every bubble is a piece of the slime itself, so each shot
 * leaves it smaller. While it is big a knife goes straight through it; once it
 * has spat itself down small enough, it can be cut like anything else.
 *
 * Leave it alone and it slowly grows back.
 */
(function (SL) {
  'use strict';

  const _tmp = new THREE.Vector3();
  const _aim = new THREE.Vector3();

  /** How small it has to get before the knife works. */
  const CUTTABLE = 0.42;
  /** How much of itself each bubble takes. */
  const SHRINK = 0.9;
  const MIN_SIZE = 0.3;
  const BUBBLE_SPEED = 4.2;
  const BUBBLE_LIFE = 14;
  const SIGHT = 48;

  let bubbleGeo = null, bubbleMat = null, glowMat = null;

  class SlimeLeviathan extends SL.Creature {
    constructor(game, species, x, y, z) {
      super(game, species, x, y, z);
      // Blue, see-through, wet.
      const slime = new THREE.MeshPhongMaterial({
        vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.62,
        depthWrite: false, shininess: 120, specular: 0xe0f4ff, emissive: 0x0a2a4a
      });
      this.object.traverse((m) => { if (m.isMesh) m.material = slime; });
      this.baseLength = this.bodyLength;
      this.baseRadius = this.radius;
      this.size = 1;
      this.wobble = 0;
      this.shootTimer = 3;
      this.quietFor = 0;
      this.bubbles = [];
      this.state = 'drift';
      this.territoryRadius = 120;
    }

    get cuttable() { return this.size <= CUTTABLE; }
    get stateLabel() { return this.cuttable ? 'small enough to cut' : this.state === 'shoot' ? 'spitting slime' : 'drifting'; }
    get hunting() { return !this.dead && this.state === 'shoot'; }

    hurt(damage, source) {
      if (this.dead) return;
      if (!this.cuttable) {
        // Too much slime: the blade goes in and out and nothing happens.
        this.wobble = 1;
        if (source === this.game.player && this.game.time - (this.slimeNote || -99) > 3) {
          this.slimeNote = this.game.time;
          this.game.hud.toast('The knife goes straight through the slime - dodge its bubbles until it shrinks');
        }
        return;
      }
      this.wobble = 1;
      super.hurt(damage, source);
    }

    onDeath() {
      if (SL.Pickup) {
        SL.Pickup.burst(this.game, 'titanium', this.position, 8);
        SL.Pickup.burst(this.game, 'quartz', this.position, 4);
      }
      this.game.hud.toast('The Blue Slime Leviathan splits apart into the water');
      for (const b of this.bubbles) this.popBubble(b);
      this.bubbles.length = 0;
    }

    desiredVelocity(dt) {
      const S = this.species;
      const player = this.game.player;
      const d = player.dead ? Infinity : player.position.distanceTo(this.position);
      const seen = d < SIGHT && player.position.y < SL.WATER_LEVEL - 0.3;
      this.state = seen ? 'shoot' : 'drift';

      if (seen) {
        this.quietFor = 0;
        // Small and out of slime: it tries to get away.
        if (this.size <= MIN_SIZE + 0.01) {
          return _tmp.subVectors(this.position, player.position).normalize().multiplyScalar(S.cruiseSpeed * 1.3);
        }
        this.shootTimer -= dt;
        if (this.shootTimer <= 0) {
          this.shootTimer = SL.randRange(3.2, 4.6);
          this.shoot(player);
        }
        // Holds off at a distance, turning to face you.
        _tmp.subVectors(player.position, this.position);
        const want = 22;
        const k = SL.clamp((d - want) / 10, -1, 1);
        return _tmp.normalize().multiplyScalar(S.cruiseSpeed * k);
      }

      // Nobody about: it slowly grows its slime back.
      this.quietFor += dt;
      if (this.quietFor > 30 && this.size < 1) this.size = Math.min(1, this.size + dt * 0.006);
      _tmp.subVectors(this.territory, this.position);
      if (_tmp.length() < 8) {
        const a = this.game.time * 0.05 + this.swimPhase;
        _tmp.set(Math.cos(a) * 30, Math.sin(a * 0.7) * 3, Math.sin(a) * 30).add(this.territory).sub(this.position);
      }
      return _tmp.normalize().multiplyScalar(S.cruiseSpeed * 0.5);
    }

    /** One big slow bubble of slime, straight at where you are now. */
    shoot(player) {
      if (!bubbleGeo) {
        bubbleGeo = new THREE.SphereGeometry(1, 16, 12);
        bubbleMat = new THREE.MeshPhongMaterial({ color: 0x5ab8ff, transparent: true, opacity: 0.55, shininess: 140,
          specular: 0xffffff, emissive: 0x0c3a66, depthWrite: false });
        glowMat = new THREE.MeshBasicMaterial({ color: 0x3aa0ff, transparent: true, opacity: 0.18, depthWrite: false,
          side: THREE.BackSide, blending: THREE.AdditiveBlending });
      }
      _aim.subVectors(player.position, this.position).normalize();
      const r = 0.75 + 0.5 * this.size;
      const mesh = new THREE.Mesh(bubbleGeo, bubbleMat);
      mesh.scale.setScalar(r);
      const halo = new THREE.Mesh(bubbleGeo, glowMat);
      halo.scale.setScalar(1.5);
      mesh.add(halo);
      mesh.position.copy(this.position).addScaledVector(_aim, this.bodyLength * 0.55 + r);
      this.game.addToWorld(mesh);
      this.bubbles.push({ mesh, velocity: _aim.clone().multiplyScalar(BUBBLE_SPEED), life: BUBBLE_LIFE, r });
      this.wobble = 1;
      this.jawOpen = 1;
      this.game.audio.blow && this.game.audio.blow(this.game.distanceToPlayer(this.position));
      // The bubble is made of it: smaller every time.
      const before = this.cuttable;
      this.size = Math.max(MIN_SIZE, this.size * SHRINK);
      if (!before && this.cuttable) this.game.hud.toast('The Blue Slime Leviathan has shrunk - now you can cut it!');
      else if (this.game.time - (this.shotNote || -99) > 25) {
        this.shotNote = this.game.time;
        this.game.hud.toast('A slime bubble! Dodge it - it kills in one touch');
      }
    }

    popBubble(b) {
      if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
      if (SL.Bubbles) SL.Bubbles.puff(this.game, b.mesh.position, 8, 0.15, 0.2);
    }

    updateBubbles(dt) {
      const player = this.game.player;
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        b.life -= dt;
        b.mesh.position.addScaledVector(b.velocity, dt);
        const wob = 1 + Math.sin(this.game.time * 6 + i) * 0.06;
        b.mesh.scale.set(b.r * wob, b.r / wob, b.r * wob);
        const floor = SL.Biomes.floorHeightAt(b.mesh.position.x, b.mesh.position.z);
        let gone = b.life <= 0 || b.mesh.position.y < floor || b.mesh.position.y > SL.WATER_LEVEL;
        if (!gone && !player.dead && player.position.distanceTo(b.mesh.position) < b.r + 0.45) {
          // Swallowed by the slime: no second chances.
          this.game.hud.toast('The slime bubble swallowed you');
          player.hurt(player.health + 9999, this);
          gone = true;
        }
        if (gone) { this.popBubble(b); this.bubbles.splice(i, 1); }
      }
    }

    update(dt) {
      this.updateBubbles(dt);
      super.update(dt);
      if (this.dead) return;
      // The size it has spat itself down to, and the wobble of slime.
      this.wobble = Math.max(0, this.wobble - dt * 1.2);
      const w = 0.05 + this.wobble * 0.18;
      const t = this.game.time * (3 + this.wobble * 6) + this.swimPhase;
      const s = this.size;
      this.object.scale.set(s * (1 + Math.sin(t) * w), s * (1 + Math.sin(t + 2.1) * w), s * (1 + Math.sin(t + 4.2) * w * 0.6));
      this.bodyLength = this.baseLength * s;
      this.radius = this.baseRadius * s;
    }

    destroy() {
      for (const b of this.bubbles) if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
      this.bubbles.length = 0;
      super.destroy();
    }
  }

  SL.SlimeLeviathan = SlimeLeviathan;
})(window.SL);
