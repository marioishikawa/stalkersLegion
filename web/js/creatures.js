/**
 * Everything that swims.
 *
 * Creatures integrate their own velocity and stay between the sea floor and the
 * surface analytically - no physics, no navmesh (open water has no walkable
 * surface), no raycasts. Subclasses only supply a desired velocity, and the AI
 * that produces it runs a few times a second rather than every frame.
 */
(function (SL) {
  'use strict';

  const _tmp = new THREE.Vector3();
  const _ahead = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _right = new THREE.Vector3(1, 0, 0);
  const _rock = new THREE.Vector3();
  const _look = new THREE.Vector3();
  const _shore = new THREE.Vector3();
  const _axis = new THREE.Vector3();
  const _point = new THREE.Vector3();

  /**
   * How fast every fin and tail beats, on top of each species' own rate.
   * Raised so the whole sea looks livelier: tails, fins, a ray's wings, a
   * whale's flukes, an eel's wave and the penguins' and sea lions' flippers
   * all run off this one number.
   */
  const FIN_SPEED = 1.5;
  SL.FIN_SPEED = FIN_SPEED;
  const _push = new THREE.Vector3();
  const _sum = new THREE.Vector3();

  function groundUnder(x, z) {
    return SL.Terrain ? SL.Terrain.surfaceAt(x, z) : SL.Biomes.floorHeightAt(x, z);
  }

  class Creature {
    constructor(game, species, x, y, z) {
      this.game = game;
      this.species = species;
      this.health = species.maxHealth;
      this.dead = false;
      this.deathTimer = 0;

      this.velocity = new THREE.Vector3(0, 0, 1).multiplyScalar(species.cruiseSpeed);
      this.territory = new THREE.Vector3(x, y, z);
      this.territoryRadius = 22;

      this.exertion = 1;
      /** Set by a creature that is pretending not to be one. */
      this.holdStill = false;
      this.swimPhase = Math.random() * Math.PI * 2;
      this.jawOpen = 0;

      const built = SL.buildBody(species);
      this.bodyLength = built.length;
      this.radius = built.radius;

      this.object = new THREE.Group();
      this.object.position.set(x, y, z);

      let material = species.slimy && game.materials.slime ? game.materials.slime
        : species.translucent
        ? (species.glow > 0.35 ? game.materials.jellyGlow : game.materials.jelly)
        : (species.glow > 0.35 ? game.materials.glow : (game.materials.skin || game.materials.surface));
      // A white coat - fur, or a snow-white shell - stays white in dim water:
      // lit a little from within, so it does not go grey.
      if (species.whiteCoat) {
        if (!SL._whiteCoat) SL._whiteCoat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x5a6268 });
        material = SL._whiteCoat;
      }

      // Most bodies are a single mesh. A serpentine one comes back as a chain
      // of links, each parented to the one ahead of it, so yawing a joint
      // carries everything behind it - which is how a wave gets down a spine
      // with no skeleton to put it there.
      this.segmentMeshes = [];
      let parent = this.object;
      for (let i = 0; i < built.segments.length; i++) {
        const mesh = new THREE.Mesh(built.segments[i].geometry, material);
        if (i === 0) mesh.position.copy(built.rootOffset);
        else mesh.position.set(0, 0, -built.segments[i - 1].span);
        parent.add(mesh);
        parent = mesh;
        this.segmentMeshes.push(mesh);
      }
      this.bodyMesh = this.segmentMeshes[0];
      this.segmented = this.segmentMeshes.length > 1;

      // On a holiday, everything in the sea dresses up for it.
      if (SL.Hats) SL.Hats.dress(this, game);

      // A ray's wings are pieces of their own, hinged at the body, so they flap.
      if (built.wings) {
        this.wingMeshes = built.wings.map((w) => {
          const mesh = new THREE.Mesh(w.geometry, material);
          mesh.position.copy(w.pivot);
          mesh.userData.side = w.side;
          this.object.add(mesh);
          return mesh;
        });
      }

      // On a rigid animal the tail and jaw hang off the creature itself, as
      // they always have. On a chain they ride the link they grow out of.
      this.tailMesh = new THREE.Mesh(built.tail, species.glassFins && game.materials.glass ? game.materials.glass : material);
      // Glass fins: drawn see-through, riding the body.
      if (built.glass) this.segmentMeshes[0].add(new THREE.Mesh(built.glass, game.materials.glass || material));
      this.tailMesh.position.copy(built.tailPivot);
      (this.segmented ? this.segmentMeshes[built.tailSegment] : this.object).add(this.tailMesh);

      // A lure, for the things that fish with one: unlit, so it glows.
      if (built.lure) {
        this.lureMesh = new THREE.Mesh(built.lure, game.materials.glow);
        this.lureMesh.position.copy(built.lurePivot);
        this.object.add(this.lureMesh);

        // And a soft glow round the light: additive and faint, so it reads
        // as light in the water around the bulb rather than a bigger bulb.
        // One material per species, in the lure's own colour.
        if (!species._lureGlow) {
          species._lureGlow = new THREE.MeshBasicMaterial({
            color: (species.lureColor || new THREE.Color(0.45, 1.0, 0.85)).clone(),
            transparent: true, opacity: 0.22, depthWrite: false,
            side: THREE.BackSide, blending: THREE.AdditiveBlending
          });
        }
        const bulb = built.lureBulb;
        this.lureGlow = new THREE.Mesh(new THREE.SphereGeometry(bulb.r * 3.2, 12, 10), species._lureGlow);
        this.lureGlow.position.set(0, bulb.y, bulb.z);
        this.lureMesh.add(this.lureGlow);
      }

      if (built.jaw) {
        this.jawMesh = new THREE.Mesh(built.jaw, game.materials.surface);
        this.jawMesh.position.copy(built.jawPivot);
        (this.segmented ? this.segmentMeshes[built.jawSegment] : this.object).add(this.jawMesh);

        // Teeth kept apart from the jaw ride on it, and show only when the
        // mouth is open - see animate().
        if (built.teeth) {
          this.teethMesh = new THREE.Mesh(built.teeth, game.materials.surface);
          this.teethMesh.visible = false;
          this.jawMesh.add(this.teethMesh);
        }
      }

      game.addToWorld(this.object);
    }

    get position() { return this.object.position; }

    /** Subclass hook: the velocity this creature wants, in world space. */
    desiredVelocity(dt) { return _tmp.set(0, 0, 0); }

    /** Subclass hook: whether this creature simply cannot be hurt by someone. */
    immuneTo(source) { return false; }

    /**
     * How hard its bite throws the diver, as a multiple of the usual shove.
     * Zero means the damage lands and the diver stays where they were.
     */
    get knockback() { return this.species.knockback !== undefined ? this.species.knockback : 1; }

    /**
     * How much of a collision with the diver the diver absorbs. One is solid:
     * they bounce off it. Zero lets it walk through them without pushing them
     * around, for something big enough that being barged by it is worse than
     * the bite.
     */
    get diverPush() { return 1; }
    onHurt(damage, source) {}
    onDeath(killer) {}

    /**
     * A Fast Fish, seeing something about to go for it, darts out of the way:
     * a sudden sideways burst, mostly across the line of the attack. It needs
     * a moment to be ready again - which is the only time it can be caught.
     */
    dodge(from) {
      if (!this.species.dodges || this.dead || this.game.time < (this.dodgeReadyAt || 0)) return false;
      this.dodgeReadyAt = this.game.time + 1.0;
      const at = from && (from.position || from);
      _tmp.set(Math.random() - 0.5, 0, Math.random() - 0.5);
      if (at) _tmp.subVectors(this.position, at);
      _tmp.y = 0;
      if (_tmp.lengthSq() < 1e-6) _tmp.set(1, 0, 0);
      _tmp.normalize();
      const side = Math.random() < 0.5 ? 1 : -1;
      this.dashVel = (this.dashVel || new THREE.Vector3()).set(-_tmp.z * side, 0.15, _tmp.x * side)
        .multiplyScalar(0.85).addScaledVector(_tmp, 0.55).normalize().multiplyScalar(11);
      this.dashTime = 0.25;
      this.velocity.copy(this.dashVel).setLength(this.species.sprintSpeed);
      if (from === this.game.player && this.game.time - (this.dodgeNote || -99) > 3) {
        this.dodgeNote = this.game.time;
        this.game.hud.toast('Missed - the ' + this.species.name + ' saw it coming');
      }
      return true;
    }

    hurt(damage, source) {
      if (this.dead || damage <= 0) return;

      // Something that dodges: mid-dodge it is already gone, and if it is
      // ready it gets out of the way at the last moment.
      if (this.species.dodges && ((this.dashTime || 0) > 0 || this.dodge(source))) return;

      // Slime cannot be cut, stung, shocked or poisoned. It just wobbles. A
      // stalker is the one thing that ends it: it swallows it whole.
      if (this.species.unkillable) {
        const stalker = source && source.species && /stalker|eliterustjaw/.test(source.species.id);
        if (stalker) {
          this.dead = true;
          this.swallowed = true;
          this.health = 0;
          if (this.object.parent) this.object.parent.remove(this.object);
          this.deathTimer = 99;
          if (this.game.distanceToPlayer(this.position) < 25) this.game.hud.toast('A stalker swallows a Slime Fish whole');
          return;
        }
        this.wobble = 1;
        if (source) {
          _tmp.subVectors(this.position, source.position || source).normalize();
          this.velocity.addScaledVector(_tmp, 1.5);
        }
        if (source === this.game.player && this.game.time - (this.slimeNote || -99) > 3) {
          this.slimeNote = this.game.time;
          this.game.hud.toast('The knife goes straight through the slime');
        }
        return;
      }

      // Hard as stone: a Rock Fish takes a fraction of any hit - and a stalker's
      // bite, nothing at all.
      if (this.species.armor) {
        if (this.species.stalkerProof && source && source.species && /stalker|eliterustjaw/.test(source.species.id)) return;
        damage *= 1 - this.species.armor;
        if (source === this.game.player && this.game.time - (this.clangNote || -99) > 3) {
          this.clangNote = this.game.time;
          this.game.hud.toast(this.species.armorNote || ('Clang! The ' + this.species.name + ' is hard as stone'));
        }
      }

      this.health -= damage;

      // Nothing takes a knife lying down. A creature with no attack of its own
      // still fights back when you cut it: a nip from a small fish, a slam of
      // the tail from a big one - harder the bigger it is.
      if (source === this.game.player && !this.dead && this.health > 0 && SL.harmOf) {
        const harm = SL.harmOf(this.species);
        if (harm.retaliates && this.game.time - (this.lastNip || -99) > 1.4
          && this.position.distanceTo(source.position) < this.bodyLength * 0.8 + 2.2) {
          this.lastNip = this.game.time;
          source.hurt(harm.amount, { position: this.position, knockback: harm.amount >= 10 ? 1 : 0.3 });
        }
      }

      // A Puffpois hit by anything lets go of its poison - once in a while,
      // not on every cut, or one fish would fill the reef with it.
      if (this.species.poisonCloud && source && SL.Poison && this.game.time - (this.lastPoison || -99) > 6) {
        this.lastPoison = this.game.time;
        SL.Poison.spawn(this.game, this.position);
      }

      // A puffer, hit, blows itself up round.
      if (this.species.puffs) this.inflated = 4;
      // A Groffer, hit, grows - a size bigger each time, up to its limit.
      if (this.species.grows) {
        this.growth = Math.min(this.species.maxGrowth || 2, (this.growth || 0) + 0.35);
        this.growWait = 4;
      }

      // An Elec Puffer, hit by anything, puffs up and shocks whatever hit it.
      if (this.species.shock && source && source !== this && source.species !== this.species
        && this.game.time - (this.lastShock || -99) > 0.6) {
        this.lastShock = this.game.time;
        this.shockBack(source);
      }

      // Knocked back along the hit direction, so strikes feel like they land.
      if (source) {
        _tmp.subVectors(this.position, source.position || source).normalize();
        this.velocity.addScaledVector(_tmp, 2.6);
      }

      if (this.health <= 0) {
        this.health = 0;
        this.dead = true;
        this.deathTimer = 0;
        this.jawOpen = 0;
        this.onDeath(source);
        // A leviathan you killed is a leviathan you catalogued.
        if (SL.Quest) SL.Quest.recordKill(this.game, this.species, source);
      } else {
        this.onHurt(damage, source);
      }
    }

    /**
     * The Gloomfin's hunt. It does not chase anything. It drifts with its back
     * spangled with little lights like stars; then it stops, goes still, and
     * puts every light out. When something small swims close it lights them
     * all at once - a burst that stuns - and gulps the fish before it recovers.
     */
    updateLurker(dt, p) {
      const game = this.game;
      if (!this.dots) {
        const len = this.bodyLength, top = len * (this.species.shape.height || 0.3) * 0.5;
        const geo = SL._dotGeo || (SL._dotGeo = new THREE.SphereGeometry(1, 6, 4));
        geo.userData.shared = true;
        this.dotMat = new THREE.MeshBasicMaterial({ color: 0xd8c8ff, transparent: true, opacity: 0.5,
          depthWrite: false, blending: THREE.AdditiveBlending });
        this.dots = [];
        const n = 11;
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1);
          const m = new THREE.Mesh(geo, this.dotMat.clone());
          m.scale.setScalar(len * 0.024 * (0.8 + (i % 3) * 0.25));
          m.position.set((i % 2 ? 1 : -1) * len * 0.025, top * (0.8 + Math.sin(t * Math.PI) * 0.3), (0.32 - t * 0.6) * len);
          this.object.add(m);
          this.dots.push({ m, phase: i * 2.1 });
        }
        // A soft round burst that fades to nothing at its edge: a sprite, so it
        // always faces you and has no hard rim, unlike a sphere.
        if (!SL._softGlow) {
          const c = document.createElement('canvas'); c.width = c.height = 64;
          const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.45)');
          gr.addColorStop(1, 'rgba(255,255,255,0)');
          x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
          SL._softGlow = new THREE.CanvasTexture(c);
        }
        this.flashHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: SL._softGlow, color: 0xe6dcff,
          transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
        this.flashHalo.scale.setScalar(len * 2.4);
        this.flashHalo.visible = false;
        this.object.add(this.flashHalo);
        this.ambush = { mode: 'drift', t: SL.randRange(4, 10), prey: null };
      }
      const L = this.ambush, time = game.time;
      L.t -= dt;
      let glow = 0;
      switch (L.mode) {
        case 'drift':
          glow = 0.55;
          if (L.t <= 0) { L.mode = 'lurk'; L.t = SL.randRange(14, 26); }
          break;
        case 'lurk': {
          this.holdStill = true;
          glow = 0.02;
          // Something small, close, and not too clever to fall for it.
          if (game.distanceToPlayer(p) < 70) {
            let best = null, bd = 3.6 * 3.6;
            for (const f of game.nearFish()) {
              if (f === this || f.dead || f.caught || f.bodyLength > 0.45 || f.species.unkillable || f.species.armor
                || f.species.lurker) continue;
              const d = f.position.distanceToSquared(p);
              if (d < bd) { bd = d; best = f; }
            }
            if (best) {
              L.mode = 'flash'; L.t = 0.45; L.prey = best;
              best.caught = true;
              best.stunTimer = 1.8;
              this.flashHalo.visible = true;
              if (game.distanceToPlayer(p) < 22 && time - (this.flashNote || -99) > 12) {
                this.flashNote = time;
                game.hud.toast('A Gloomfin lights up all at once - and the fish beside it freezes');
              }
            }
          }
          if (L.mode === 'lurk' && L.t <= 0) { L.mode = 'drift'; L.t = SL.randRange(8, 14); }
          break;
        }
        case 'flash':
          this.holdStill = true;
          glow = 1;
          if (L.t <= 0) { L.mode = 'gulp'; L.t = 0.4; }
          break;
        case 'gulp': {
          this.holdStill = true;
          glow = 0.4;
          const prey = L.prey;
          if (!prey || prey.dead) { L.mode = 'drift'; L.t = SL.randRange(8, 14); break; }
          // A lunge and a gulp: up to it, mouth wide, and it is gone.
          p.lerp(prey.position, 1 - Math.exp(-9 * dt));
          this.object.lookAt(prey.position);
          this.jawOpen = 1;
          if (p.distanceTo(prey.position) < this.bodyLength * 0.45 || L.t <= 0) {
            prey.caught = false;
            prey.dead = true;
            prey.health = 0;
            if (prey.object.parent) prey.object.parent.remove(prey.object);
            prey.deathTimer = 99;
            L.prey = null;
            L.mode = 'drift'; L.t = SL.randRange(8, 14);
          }
          break;
        }
      }
      // The lights: twinkling like stars while it drifts, out while it waits,
      // all blazing at once when it strikes.
      for (const d of this.dots) {
        const tw = L.mode === 'drift' ? 0.55 + 0.45 * Math.sin(time * 2.2 + d.phase) : 1;
        d.m.material.opacity = SL.damp(d.m.material.opacity, glow * tw, L.mode === 'flash' ? 30 : 3, dt);
        d.m.scale.setScalar(this.bodyLength * 0.024 * (L.mode === 'flash' ? 1.8 : 1) * (1 + (d.phase % 3) * 0.12));
      }
      if (this.flashHalo.visible) {
        const o = L.mode === 'flash' ? 0.55 * Math.min(1, Math.max(0, L.t / 0.45)) + 0.15 : SL.damp(this.flashHalo.material.opacity, 0, 6, dt);
        this.flashHalo.material.opacity = o;
        if (o < 0.01 && L.mode !== 'flash') this.flashHalo.visible = false;
      }
    }

    updateTongue(dt, p) {
      const game = this.game;
      if (!this.tongue) {
        const geo = new THREE.CylinderGeometry(0.035, 0.05, 1, 6, 1);
        geo.translate(0, 0.5, 0);
        this.tongue = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xe86a8a }));
        this.tongue.visible = false;
        game.addToWorld(this.tongue);
        this.tongueTimer = SL.randRange(2, 6);
        this.tonguePhase = null;
      }
      const mouth = _ahead.set(0, 0, this.bodyLength * 0.42).applyQuaternion(this.object.quaternion).add(p);
      const prey = this.tonguePrey;
      if (!this.tonguePhase) {
        this.tongue.visible = false;
        this.tongueTimer -= dt;
        if (this.tongueTimer > 0 || game.distanceToPlayer(p) > 60) return;
        // Nothing in reach: look again in a moment rather than giving up for long.
        this.tongueTimer = 1;
        // Something small, in front, within reach of the tongue.
        _look.set(0, 0, 1).applyQuaternion(this.object.quaternion);
        let best = null, bd = 8 * 8;
        for (const f of game.nearFish()) {
          if (f === this || f.dead || f.bodyLength > 0.5 || f.species.leviathan || f.species.unkillable
            || f.species.armor || f.species.tongue || f.caught) continue;
          _tmp.subVectors(f.position, mouth);
          const d = _tmp.lengthSq();
          if (d > bd || _tmp.normalize().dot(_look) < -0.2) continue;
          bd = d; best = f;
        }
        if (!best) return;
        this.tongueTimer = SL.randRange(3, 7);
        this.tonguePrey = best;
        best.caught = true;
        this.tonguePhase = 'out';
        this.tongueT = 0;
        this.jawOpen = 1;
        return;
      }
      this.tongueT += dt;
      if (!prey || prey.dead && !prey.caught) { this.tonguePhase = null; this.tonguePrey = null; return; }
      _tmp.subVectors(prey.position, mouth);
      const reach = _tmp.length();
      let length;
      if (this.tonguePhase === 'out') {
        length = reach * Math.min(1, this.tongueT / 0.22);
        if (this.tongueT >= 0.22) { this.tonguePhase = 'back'; this.tongueT = 0; prey.holdStill = true; this.grabbedFrom = reach; }
      } else {
        // Reeling it in: the fish comes with the tip of the tongue.
        length = this.grabbedFrom * Math.max(0, 1 - this.tongueT / 0.4);
        _tmp.normalize();
        prey.position.copy(mouth).addScaledVector(_tmp, length);
        if (this.tongueT >= 0.4) {
          prey.caught = false;
          prey.dead = true;
          prey.health = 0;
          if (prey.object.parent) prey.object.parent.remove(prey.object);
          prey.deathTimer = 99;
          if (game.distanceToPlayer(p) < 25 && game.time - (this.eatNote || -99) > 6) {
            this.eatNote = game.time;
            game.hud.toast('A ' + this.species.name + ' snatches a ' + prey.species.name + ' with its tongue');
          }
          this.tonguePhase = null;
          this.tonguePrey = null;
          this.tongue.visible = false;
          return;
        }
      }
      _tmp.subVectors(prey.position, mouth).normalize();
      this.tongue.visible = length > 0.05;
      this.tongue.position.copy(mouth);
      this.tongue.quaternion.setFromUnitVectors(_up, _tmp);
      this.tongue.scale.set(1, Math.max(0.01, length), 1);
      this.jawOpen = 1;
    }

    /** Blown up round, with a crack of blue light - and whatever hit it gets the shock. */
    shockBack(source) {
      this.inflated = 4;
      const damage = this.species.shockDamage || 10;
      if (!this.spark) {
        this.spark = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({
          color: 0x9fe8ff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
        this.spark.scale.setScalar(this.bodyLength * 1.4);
        this.object.add(this.spark);
      }
      this.spark.visible = true;
      this.sparkTime = 0.35;
      if (source === this.game.player) {
        source.hurt(damage, this);
        if (source.stun) source.stun(1);
      } else if (source.hurt && !source.dead) {
        source.stunTimer = 1;
        source.hurt(damage, this);
      }
    }

    /** Keeps the creature off the floor, under the surface and inside the world. */
    avoidEnvironment(desired) {
      const p = this.position;
      const speed = Math.max(this.species.cruiseSpeed, 0.1);

      // Fish do not fly. Everything below steers them away from the shallows,
      // but steering takes time and there is no version of this where one ends
      // up over the beach and that is acceptable, so the surface is a hard lid
      // as well. Air breathers are on their own - going up is the point.
      if (!this.isMammal && this.state !== 'surfacing' && p.y > SL.WATER_LEVEL - 0.15) {
        p.y = SL.WATER_LEVEL - 0.15;
        if (this.velocity.y > 0) this.velocity.y = 0;
      }

      // Sea floor: look ahead so fast swimmers pull up in time.
      _ahead.copy(desired).normalize().multiplyScalar(Math.max(1.2, this.bodyLength * 2)).add(p);
      const floor = Math.max(
        SL.Biomes.floorHeightAt(p.x, p.z),
        SL.Biomes.floorHeightAt(_ahead.x, _ahead.z));
      this.floorHere = floor;
      const clearance = Math.max(0.6, this.bodyLength * 0.6);
      const ceiling = SL.WATER_LEVEL - (this.isMammal ? 0.35 : 1.2);

      if (floor + clearance > ceiling) {
        // The ground ahead has run out of water over it.
        //
        // Climbing is the answer to a seamount because there is always sea
        // above it. The islet is the one place where there is not: its slope
        // comes clean out of the water, and a fish that treated it as just
        // another hill swam up the beach and carried on over the island. So
        // where the water runs out the shore is a wall, not a slope - it gets
        // turned away from rather than climbed.
        const probe = Math.max(3, this.bodyLength * 2);
        const uphillX = SL.Biomes.floorHeightAt(p.x + probe, p.z) - SL.Biomes.floorHeightAt(p.x - probe, p.z);
        const uphillZ = SL.Biomes.floorHeightAt(p.x, p.z + probe) - SL.Biomes.floorHeightAt(p.x, p.z - probe);
        const steepness = Math.hypot(uphillX, uphillZ);
        if (steepness > 1e-4) {
          desired.addScaledVector(
            _shore.set(-uphillX / steepness, 0, -uphillZ / steepness), speed * 2.2);
        }
        desired.y = Math.min(desired.y, 0);
      } else if (p.y < floor + clearance) {
        desired.y += speed * SL.clamp((floor + clearance - p.y) / clearance, 0, 2) * 1.6;
      }

      // Rocks. The boulders on the floor are solid now, so a fish that is in
      // one is pushed out of it and then told to swim the other way - the
      // push alone would leave it grinding along the surface of the rock,
      // because its steering has no idea the rock is there.
      //
      // Only for creatures near enough to be seen. Past the fog this is a
      // grid lookup and a dozen distance tests, several thousand times a
      // frame, to decide something nobody can look at.
      if (this.inSight !== false && SL.Solids && SL.Solids.count) {
        const bulk = Math.max(this.radius, this.bodyLength * 0.3);
        if (SL.Solids.correction(p, bulk, _rock)) {
          p.add(_rock);
          desired.addScaledVector(_rock.normalize(), speed * 1.4);
        } else if (SL.Solids.correction(_ahead, bulk, _rock)) {
          // A rock ahead: turn away from it now, rather than meet it and slide.
          desired.addScaledVector(_rock.normalize(), speed * 1.1);
        }
      }

      // The wreck. Nothing that swims gets in - not through the walls, and
      // not through the breach either: to a swimmer the whole hull is solid.
      if (SL.Wreck) {
        const margin = Math.max(this.radius, this.bodyLength * 0.4) + 0.3;
        if (SL.Wreck.keepOut(p, margin, _rock)) {
          p.add(_rock);
          desired.addScaledVector(_rock.normalize(), speed * 1.4);
        }
      }

      // The lobster cave, likewise: it is the lobsters' and nobody else's.
      if (SL.LobsterCave && SL.LobsterCave.placed) {
        const margin = Math.max(this.radius, this.bodyLength * 0.4) + 0.3;
        if (SL.LobsterCave.keepOut(p, margin, _rock)) {
          p.add(_rock);
          desired.addScaledVector(_rock.normalize(), speed * 1.4);
        }
      }

      // The rustjaws' caves: solid from outside, and the walls that hold in
      // whatever lives inside.
      if (SL.Hollows && SL.Hollows.placed) {
        const margin = Math.max(this.radius, this.bodyLength * 0.25) + 0.3;
        const fix = this.caveDweller ? SL.Hollows.keepIn(p, margin, _rock) : SL.Hollows.keepOut(p, margin, _rock);
        if (fix) {
          p.add(_rock);
          desired.addScaledVector(_rock.normalize(), speed * 1.4);
        }
      }

      // Surface: fish are held under it, but an air breather on its way up is
      // allowed through - that is the whole point of the climb.
      if (p.y > ceiling && this.state !== 'surfacing') {
        desired.y -= speed * SL.clamp((p.y - ceiling) / 2, 0, 2) * 1.6;
      }

      // World bounds: turn back rather than swimming off the map.
      const distance = Math.hypot(p.x, p.z);
      if (distance > SL.WORLD_RADIUS) {
        const urgency = SL.clamp((distance - SL.WORLD_RADIUS) / 8, 0, 1);
        desired.lerp(_tmp.set(-p.x, 0, -p.z).normalize().multiplyScalar(speed), urgency);
      }

      return desired;
    }

    update(dt) {
      if (this.dead) return this.updateDeath(dt);

      // Flying fish: in the air, it is out of the water's rules (js/glider.js).
      if (this.species.glider && SL.Glider && SL.Glider.update(this, dt)) return;

      // Puffed up after a hit, and slowly letting it out again.
      if (this.inflated !== undefined) {
        this.inflated = Math.max(0, this.inflated - dt);
        const want = this.inflated > 0.6 ? 1.8 : 1 + 0.8 * (this.inflated / 0.6);
        // Round, not just bigger: a puffer swells up and out far more than it
        // grows along its length, which is what turns a fish into a ball.
        this.puffK = SL.damp(this.puffK || 1, want, 10, dt);
        const k = this.puffK - 1;
        this.object.scale.set(1 + k * 1.2, 1 + k * 1.2, 1 + k * 0.3);
        if (this.spark) {
          this.sparkTime -= dt;
          this.spark.visible = this.sparkTime > 0;
          this.spark.material.opacity = Math.max(0, this.sparkTime / 0.35) * 0.6;
        }
      }

      // A Groffer: grown by its hits, and shrinking back once they stop.
      if (this.species.grows && this.growth) {
        this.growWait = Math.max(0, (this.growWait || 0) - dt);
        if (this.growWait <= 0) this.growth = Math.max(0, this.growth - 0.12 * dt);
        this.growScale = SL.damp(this.growScale || 1, 1 + this.growth, 6, dt);
        this.object.scale.setScalar(this.growScale);
      } else if (this.species.grows && this.growScale && this.growScale !== 1) {
        this.growScale = SL.damp(this.growScale, 1, 6, dt);
        if (Math.abs(this.growScale - 1) < 0.002) this.growScale = 1;
        this.object.scale.setScalar(this.growScale);
      }

      // Slime: always a little wobble in it, and a lot just after it is hit.
      if (this.species.slimy) {
        this.wobble = Math.max(0, (this.wobble || 0) - dt * 1.2);
        const w = 0.06 + this.wobble * 0.28;
        const t = this.game.time * (5 + this.wobble * 8) + this.swimPhase;
        this.object.scale.set(1 + Math.sin(t) * w, 1 + Math.sin(t + 2.1) * w, 1 + Math.sin(t + 4.2) * w * 0.6);
      }

      // Shocked: it cannot swim for a moment, and just hangs there twitching.
      if (this.stunTimer > 0) {
        this.stunTimer -= dt;
        this.velocity.multiplyScalar(Math.max(0, 1 - 8 * dt));
        this.object.position.addScaledVector(this.velocity, dt);
        this.object.rotation.z = Math.sin(this.game.time * 60) * 0.08;
        this.animate(dt);
        return;
      }

      const desired = this.avoidEnvironment(this.desiredVelocity(dt));

      // Something pretending to be scenery is steered by nothing at all.
      //
      // avoidEnvironment above still runs, because its hard corrections - out
      // of a rock, off the floor, under the surface - should still apply. What
      // is thrown away is the steering it asks for: a mimic sitting on the
      // bottom gets a permanent nudge upward from floor clearance, and that
      // nudge is enough to keep it drifting, which keeps its speed above the
      // threshold where the body turns to face its travel, which drags it back
      // out of the pose it is holding. A coral does not hold station. It sits
      // there.
      if (this.holdStill) {
        this.velocity.set(0, 0, 0);
        this.exertion = SL.damp(this.exertion, 0.2, 3, dt);
        this.animate(dt);
        return;
      }

      const desiredSpeed = desired.length();

      if (desiredSpeed > 1e-4) {
        // The turn rate limits how fast the heading can rotate, which is what
        // gives each species its handling - darters snap, gulpers lumber.
        const maxTurn = this.species.turnRate * dt;
        _tmp.copy(desired).divideScalar(desiredSpeed);

        const current = this.velocity.lengthSq() > 1e-6
          ? _look.copy(this.velocity).normalize()
          : _look.set(0, 0, 1);

        const angle = Math.acos(SL.clamp(current.dot(_tmp), -1, 1));
        if (angle > 1e-4) current.lerp(_tmp, SL.clamp(maxTurn / angle, 0, 1)).normalize();

        const target = Math.min(desiredSpeed, this.species.sprintSpeed);
        const speed = SL.damp(this.velocity.length(), target, 2.5, dt);
        this.velocity.copy(current).multiplyScalar(speed);
        this.exertion = SL.clamp(speed / Math.max(this.species.cruiseSpeed, 0.1), 0.2, 2.2);
      } else {
        this.velocity.multiplyScalar(Math.max(0, 1 - 1.2 * dt));
        this.exertion = SL.damp(this.exertion, 0.25, 2, dt);
      }

      this.object.position.addScaledVector(this.velocity, dt);
      // In the middle of a dodge: the burst carries it.
      if (this.dashTime > 0) {
        this.dashTime -= dt;
        this.object.position.addScaledVector(this.dashVel, dt);
      }
      this.holdOutOfSolids();

      // Checked again on the way out. Far-off fish are stepped in catch-up
      // jumps of up to four tenths of a second, which is long enough for a
      // fast one to finish a step in mid-air over the beach and stay there
      // until its next turn comes round.
      if (!this.isMammal && this.state !== 'surfacing'
        && this.object.position.y > SL.WATER_LEVEL - 0.15) {
        this.object.position.y = SL.WATER_LEVEL - 0.15;
        if (this.velocity.y > 0) this.velocity.y = 0;
      }

      if (this.velocity.lengthSq() > 1e-6) {
        _look.copy(this.position).add(this.velocity);
        // Something that swims upright turns to face where it is going but
        // never tips over to get there - a seahorse rising is still a
        // seahorse standing up.
        if (this.species.upright) {
          _look.y = this.position.y;
          const dx = _look.x - this.position.x, dz = _look.z - this.position.z;
          if (dx * dx + dz * dz > 1e-8) this.object.lookAt(_look);
        } else {
          this.object.lookAt(_look);
        }
      }

      this.animate(dt);
    }

    /**
     * The last word on rock and sand, after the move.
     *
     * Steering only asks a fish to keep clear, and a fish turning hard, or
     * diving on prey, or stepped in a long catch-up jump, could still end its
     * frame with its nose in the sand or its body half through a boulder.
     * This checks the whole length of the body - nose, middle, tail and the
     * points between on a long one - against the floor as drawn and against
     * every rock, and moves the animal out of whatever it has got into, and
     * takes away the part of its speed that was carrying it in.
     *
     * Only for animals near enough to be seen: past the fog nobody can tell.
     */
    holdOutOfSolids() {
      if (this.inSight === false || this.underground) return;
      const p = this.position;
      const len = this.bodyLength;
      const r = Math.max(0.12, Math.min(this.radius || 0.2, len * 0.22));
      const n = len < 1.0 ? 1 : Math.min(7, 1 + 2 * Math.ceil(len / 3));
      if (n > 1) this.bodyAxis(_axis);

      // The floor: whichever point is deepest in it lifts the whole body.
      // Asking the terrain is not cheap, so a fish plainly clear of the sand
      // (most of them, most of the time) is not asked.
      const nearFloor = this.floorHere === undefined || p.y - this.floorHere < len * 0.5 + r + 1.5;
      let lift = 0;
      _sum.set(0, 0, 0);
      let pushes = 0;
      const rocks = SL.Solids && SL.Solids.count;
      for (let i = 0; i < n; i++) {
        const along = n > 1 ? (i / (n - 1) - 0.5) * len * 0.85 : 0;
        _point.copy(p);
        if (n > 1) _point.addScaledVector(_axis, along);
        if (nearFloor) {
          const floor = groundUnder(_point.x, _point.z) + r;
          if (_point.y < floor) lift = Math.max(lift, floor - _point.y);
        }
        if (rocks && SL.Solids.correction(_point, r, _push)) {
          // The biggest push on each axis, not the sum: two rocks of a patch
          // each wanting the same half metre should not throw it a metre.
          if (Math.abs(_push.x) > Math.abs(_sum.x)) _sum.x = _push.x;
          if (Math.abs(_push.y) > Math.abs(_sum.y)) _sum.y = _push.y;
          if (Math.abs(_push.z) > Math.abs(_sum.z)) _sum.z = _push.z;
          pushes++;
        }
      }
      if (lift > 0) {
        p.y += lift;
        if (this.velocity.y < 0) this.velocity.y = 0;
      }
      if (pushes) {
        p.add(_sum);
        const l = _sum.length();
        if (l > 1e-5) {
          _sum.divideScalar(l);
          const into = this.velocity.dot(_sum);
          if (into < 0) this.velocity.addScaledVector(_sum, -into);
        }
      }
      // Walls: the wreck, the lobster cave and the rustjaws' caves, again
      // after the move rather than only in the steering before it.
      const margin = Math.max(this.radius || 0.2, len * 0.25) + 0.2;
      if (SL.Wreck && SL.Wreck.keepOut(p, margin, _push)) p.add(_push);
      if (SL.LobsterCave && SL.LobsterCave.placed && SL.LobsterCave.keepOut(p, margin, _push)) p.add(_push);
      if (SL.Hollows && SL.Hollows.placed) {
        const fix = this.caveDweller ? SL.Hollows.keepIn(p, margin, _push) : SL.Hollows.keepOut(p, margin, _push);
        if (fix) p.add(_push);
      }
    }

    /**
     * The line its body runs along, in the world: nose to tail for anything
     * built lying down, head to tail for anything built standing up.
     *
     * The knife and the diver both treat a creature as a capsule round this
     * line. Measured nose to tail on a seahorse, a thirteen-metre animal
     * standing upright would be a thirteen-metre bar lying across the water
     * in front of it - solid where it is not, and not where it is.
     */
    bodyAxis(out) {
      if (this.species.upright) return out.set(0, 1, 0).applyQuaternion(this.object.quaternion);
      return this.object.getWorldDirection(out);
    }

    /**
     * No skeleton: the body yaws gently and the tail follows a beat behind,
     * which reads convincingly as swimming for almost no CPU.
     *
     * A segmented body gets the same idea taken all the way down its length -
     * every joint repeats its neighbour a beat later, which is a wave
     * travelling from head to tail, which is a snake swimming.
     */
    animate(dt) {
      this.swimPhase += dt * this.species.wagRate * FIN_SPEED * SL.clamp(this.exertion, 0.3, 2.2);
      const amp = SL.clamp(this.exertion, 0.3, 1.8);

      // A lizard is not a fish: it swims with slow, heavy sweeps of its tail,
      // the way a crocodile does, not a quick flick.
      const lizard = this.species.profile === 'lizard';
      const phase = lizard ? this.swimPhase * 0.4 : this.swimPhase;
      if (this.segmented) {
        const links = this.segmentMeshes.length;
        // Just over a wavelength along the body: enough for a clear S, not so
        // much that the animal ties itself in a knot.
        const lag = (Math.PI * 2 * 1.25) / links;
        const swing = (this.species.shape.bodySwing || 0.24) * amp;

        // The head barely moves and the tail end throws itself about, which is
        // the difference between a snake swimming and a rope being shaken.
        this.segmentMeshes[0].rotation.y = Math.sin(phase) * swing * (lizard ? 0.1 : 0.3);
        for (let i = 1; i < links; i++) {
          const along = i / (links - 1);
          this.segmentMeshes[i].rotation.y =
            Math.sin(phase - i * (lizard ? lag * 0.5 : lag)) * swing * (lizard ? 0.2 + 0.8 * along : 0.45 + 0.55 * along);
        }
      } else {
        this.bodyMesh.rotation.y = Math.sin(this.swimPhase) * 0.07 * amp;
      }

      if (this.wingMeshes) {
        // A ray flies: the wings beat in long slow waves and the body rides
        // them, rising a touch on each downstroke.
        const flap = Math.sin(this.swimPhase) * 0.24 * Math.min(amp, 1.4);
        for (const w of this.wingMeshes) w.rotation.z = w.userData.side * flap;
        this.bodyMesh.rotation.y = 0;
        this.bodyMesh.position.y = -Math.cos(this.swimPhase) * this.bodyLength * 0.012 * amp;
      }

      if (this.species.profile === 'whale' || this.species.profile === 'orca' || this.species.profile === 'porpoise') {
        // A whale's flukes beat up and down, and its body rocks with them.
        this.bodyMesh.rotation.y = 0;
        this.bodyMesh.rotation.x = Math.sin(this.swimPhase) * 0.03 * amp;
        this.tailMesh.rotation.x = Math.sin(this.swimPhase - 0.9) * 0.32 * amp;
      } else if (lizard) {
        this.tailMesh.rotation.y = Math.sin(phase - 1.2) * 0.22 * Math.min(amp, 1.2);
      } else {
        this.tailMesh.rotation.y = Math.sin(this.swimPhase - 0.9) * 0.38 * amp;
      }
      if (this.jawMesh) this.jawMesh.rotation.x = this.jawOpen * 0.55;
      if (this.teethMesh) this.teethMesh.visible = this.jawOpen > 0.4;
      // The lure bobs, slowly, the way a bait does on a line.
      if (this.lureMesh) this.lureMesh.rotation.x = Math.sin(this.swimPhase * 0.35) * 0.14;
      // The glow breathes a little.
      if (this.lureGlow) this.lureGlow.scale.setScalar(1 + Math.sin(this.swimPhase * 0.6) * 0.15);
    }

    updateDeath(dt) {
      this.deathTimer += dt;
      if (this.ambush && this.ambush.prey) { this.ambush.prey.caught = false; this.ambush.prey = null; }
      // Killed mid-catch: the tongue goes, and whatever was on it gets away.
      if (this.tongue && this.tongue.visible) this.tongue.visible = false;
      if (this.tonguePrey) {
        this.tonguePrey.caught = false;
        this.tonguePrey.holdStill = false;
        this.tonguePrey = null;
        this.tonguePhase = null;
      }

      // Roll belly-up and sink, then clean up once out of sight. Something
      // that lived standing up falls on its side instead.
      this.object.rotation.z = SL.damp(this.object.rotation.z,
        this.species.upright ? Math.PI / 2 : Math.PI, 1.2, dt);

      const p = this.position;
      const floor = SL.Biomes.floorHeightAt(p.x, p.z);
      if (p.y > floor + this.bodyLength * 0.25) {
        p.y -= Math.min(0.55, 0.18 + this.deathTimer * 0.14) * dt * 3;
      }

      if (this.deathTimer > 14) this.destroy();
    }

    destroy() {
      if (this.object.parent) this.object.parent.remove(this.object);

      for (const list of [this.game.fish, this.game.stalkers, this.game.kings,
        this.game.whales, this.game.puffers, this.game.kelperLevs,
        this.game.kelpers, this.game.carnis, this.game.carniLevs,
        this.game.crabers, this.game.glowLevs, this.game.diamondLevs,
        this.game.sharks, this.game.pets, this.game.seahorseLevs, this.game.jellies,
        this.game.megalodons]) {
        const i = list.indexOf(this);
        if (i >= 0) { list.splice(i, 1); return; }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Fish: prey
  // ---------------------------------------------------------------------------

  class Fish extends Creature {
    constructor(game, species, x, y, z) {
      super(game, species, x, y, z);

      // Mammals carry a lungful rather than gills. Staggered at spawn so a pod
      // does not all surface on the same tick.
      this.isMammal = species.diet === 'mammal';
      this.breath = species.breathSeconds
        ? species.breathSeconds * SL.randRange(0.35, 1)
        : 0;

      // Porpoises call to each other while they work, not only at the surface.
      this.callTimer = species.callInterval
        ? SL.randRange(species.callInterval[0], species.callInterval[1])
        : 0;

      // Some fish blow bubbles as they go. Staggered so a school does not puff
      // in unison.
      this.bubbleTimer = species.bubbleInterval
        ? SL.randRange(0, species.bubbleInterval[1])
        : 0;

      this.state = 'cruise';

      // A mimic holds one pose: nose to the surface, like the thing it is
      // pretending to be. The yaw is per-fish, so a patch of them does not all
      // face the same way - which is the sort of thing that gives a disguise
      // away at a glance.
      /** The clutch this one is standing over, for the species that do. */
      this.guardedNest = null;
      this.nestTimer = SL.random() * 2;

      this.mimicPose = species.mimic
        ? new THREE.Quaternion()
          .setFromAxisAngle(_up, SL.random() * Math.PI * 2)
          .multiply(new THREE.Quaternion().setFromAxisAngle(_right, -Math.PI / 2))
        : null;

      // Every turtle paddles on its own head and flippers; only some hide in it.
      if (species.hidesInShell || species.profile === 'turtle') this.buildShellParts();

      this.leader = null;
      this.slot = new THREE.Vector3();
      this.wanderTarget = new THREE.Vector3();
      this.fleeFrom = new THREE.Vector3();
      this.fleeTimer = 0;
      this.senseTimer = Math.random() * 0.5;
      this.stateTimer = 0;
      this.noise = Math.random() * 1000;
      this.chooseWanderTarget();
    }

    setLeader(leader, slot) { this.leader = leader; this.slot.copy(slot); }

    // --- A turtle that hides in its shell ------------------------------------
    //
    // The shell is the body mesh; the head and the four flippers are parts of
    // their own, so they can be pulled in. Danger close - a predator, a diver
    // right on top of it, a hit - and in they go: it stops, sinks, and lies
    // there as a shut white shell that a knife barely scratches. A few quiet
    // seconds later the head comes out first, then the flippers.

    buildShellParts() {
      const S = this.species;
      const geo = this.bodyMesh.geometry;
      geo.computeBoundingBox();
      const bb = geo.boundingBox;
      const front = bb.max.z + this.bodyMesh.position.z, back = bb.min.z + this.bodyMesh.position.z;
      const halfW = bb.max.x, low = bb.min.y + this.bodyMesh.position.y;
      const L = front - back;
      const skin = new THREE.MeshLambertMaterial({ color: S.finColor });
      const dark = new THREE.MeshBasicMaterial({ color: 0x101418 });
      this.shellParts = [];
      const part = (mesh, out, inside) => {
        mesh.userData.out = out.clone();
        mesh.userData.inside = inside.clone();
        mesh.position.copy(out);
        this.object.add(mesh);
        this.shellParts.push(mesh);
        return mesh;
      };
      // The head: a round head on a short neck, a beak, two dark eyes.
      const head = new THREE.Group();
      const skull = new THREE.Mesh(new THREE.SphereGeometry(L * 0.11, 12, 10), skin);
      skull.scale.set(1, 0.85, 1.25);
      head.add(skull);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(L * 0.07, L * 0.08, L * 0.14, 10), skin);
      neck.rotation.x = Math.PI / 2;
      neck.position.z = -L * 0.09;
      head.add(neck);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(L * 0.05, L * 0.08, 8), new THREE.MeshLambertMaterial({ color: 0x8a8070 }));
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, -L * 0.02, L * 0.14);
      head.add(beak);
      for (const side of [1, -1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(L * 0.022, 8, 6), dark);
        eye.position.set(side * L * 0.075, L * 0.03, L * 0.07);
        head.add(eye);
      }
      this.turtleHead = part(head, new THREE.Vector3(0, low * 0.3, front + L * 0.06), new THREE.Vector3(0, low * 0.3, front - L * 0.16));
      // Flippers: the big front pair, the small back pair.
      this.turtleFlippers = [];
      for (const [z, size, side] of [[0.25, 1, 1], [0.25, 1, -1], [-0.3, 0.55, 1], [-0.3, 0.55, -1]]) {
        const f = new THREE.Mesh(new THREE.SphereGeometry(L * 0.2 * size, 10, 6), skin);
        f.scale.set(1, 0.14, 0.42);
        const pivot = new THREE.Group();
        f.position.x = side * L * 0.17 * size;
        pivot.add(f);
        pivot.userData.side = side;
        pivot.userData.front = size === 1;
        const zz = back + (z + 0.5) * L;
        part(pivot, new THREE.Vector3(side * halfW * 0.85, low * 0.4, zz), new THREE.Vector3(side * halfW * 0.25, low * 0.3, zz * 0.6));
        this.turtleFlippers.push(pivot);
      }
      this.shellOut = 1;
      this.hiding = 0;
    }

    /** Pull in, or stay in a while longer. */
    hide(seconds) {
      if (!this.hiding && this.game.distanceToPlayer && this.game.distanceToPlayer(this.position) < 14
        && this.game.time - (this.species._hideNote || -99) > 20) {
        this.species._hideNote = this.game.time;
        this.game.hud.toast('The ' + this.species.name + ' pulls its head and flippers into its shell');
      }
      this.hiding = Math.max(this.hiding || 0, seconds);
    }

    /** Head and flippers, in or out; paddling when out. Returns true while hidden. */
    updateShell(dt) {
      if (this.hiding > 0) this.hiding = Math.max(0, this.hiding - dt);
      const want = this.hiding > 0 ? 0 : 1;
      // In fast, out slowly: a turtle snaps shut and only creeps out again.
      this.shellOut = SL.damp(this.shellOut, want, want ? 1.2 : 9, dt);
      const k = this.shellOut;
      for (const m of this.shellParts) {
        m.position.lerpVectors(m.userData.inside, m.userData.out, k);
        m.scale.setScalar(0.25 + 0.75 * k);
        m.visible = k > 0.08;
      }
      const t = this.game.time * 2.2 + this.swimPhase;
      for (const f of this.turtleFlippers) {
        const beat = f.userData.front ? Math.sin(t) * 0.55 : Math.sin(t + 1.2) * 0.3;
        f.rotation.z = f.userData.side * beat * k;
        f.rotation.y = f.userData.side * (f.userData.front ? -0.35 : 0.5);
      }
      this.turtleHead.rotation.y = Math.sin(this.game.time * 0.5 + this.swimPhase) * 0.25 * k;

      if (this.hiding <= 0 && k > 0.6) return false;
      // Shut: no swimming. It drifts to a stop and sinks to the floor.
      this.velocity.multiplyScalar(Math.max(0, 1 - 3 * dt));
      const floor = (SL.Terrain ? SL.Terrain.surfaceAt(this.position.x, this.position.z)
        : SL.Biomes.floorHeightAt(this.position.x, this.position.z)) + this.radius * 0.6;
      if (this.position.y > floor) this.velocity.y = Math.max(this.velocity.y - 2 * dt, -1.2);
      else { this.velocity.y = 0; this.position.y = floor; }
      this.object.position.addScaledVector(this.velocity, dt);
      this.bodyMesh.rotation.y = 0;
      this.tailMesh.rotation.y = 0;
      return true;
    }

    update(dt) {
      if (this.shellParts && !this.dead && this.updateShell(dt)) return;
      return super.update(dt);
    }

    hurt(damage, source) {
      // Shut in its shell, a hit mostly glances off.
      if (this.shellParts && this.shellOut < 0.4) {
        damage *= 0.15;
        if (source === this.game.player && this.game.time - (this.shellNote || -99) > 3) {
          this.shellNote = this.game.time;
          this.game.hud.toast('The knife skids off the shell');
        }
      }
      return super.hurt(damage, source);
    }

    /**
     * A mimic in the act does not animate.
     *
     * The wag is what gives a fish away at any distance, so it stops, and the
     * body turns nose-up into the pose it holds. Everything else animates the
     * way it always has.
     */
    animate(dt) {
      if (this.state !== 'mimic' || !this.mimicPose) return super.animate(dt);

      this.object.quaternion.slerp(this.mimicPose, 1 - Math.exp(-7 * dt));
      this.bodyMesh.rotation.y = SL.damp(this.bodyMesh.rotation.y, 0, 5, dt);
      this.tailMesh.rotation.y = SL.damp(this.tailMesh.rotation.y, 0, 5, dt);
      if (this.jawMesh) this.jawMesh.rotation.x = 0;
    }

    startle(from, duration) {
      if (this.dead) return;
      if (this.shellParts && this.species.hidesInShell) { this.hide(Math.max(5, duration + 3)); return; }
      // Drawn in by a lure, it holds its nerve until the lure goes out.
      if (this.luredUntil && this.game.time < this.luredUntil) return;
      this.fleeFrom.copy(from);
      this.fleeTimer = Math.max(this.fleeTimer, duration);
      this.state = 'flee';
    }

    onHurt(damage, source) {
      if (source) this.startle(source.position || source, 6);
    }

    onDeath(killer) {
      // Crystal-biome fish are made of the thing you are there to collect.
      const drops = this.species.drops;
      if (!drops || killer !== this.game.player) return;

      for (const type of Object.keys(drops)) {
        const [low, high] = drops[type];
        SL.Pickup.burst(this.game, type, this.position, SL.randInt(low, high));
      }
    }

    /** Cheap periodic threat scan; full-rate scanning is wasted on prey. */
    sense() {
      const p = this.position;
      const r = this.species.senseRadius;

      // A shelled turtle watches for the big hunters, too.
      if (this.shellParts && this.species.hidesInShell) {
        for (const list of [this.game.megalodons, this.game.carniLevs]) {
          for (const c of list || []) {
            if (!c.dead && c.position.distanceToSquared(p) < r * r * 2.2) { this.startle(c.position, 4); return; }
          }
        }
      }

      // Stalkers are the thing fish actually fear.
      for (const stalker of this.game.stalkers) {
        if (stalker.dead) continue;
        if (stalker.position.distanceToSquared(p) < r * r) {
          this.startle(stalker.position, 3.5);
          return;
        }
      }

      // The player counts too, but only up close - otherwise the shallows would
      // empty out the moment you arrived.
      const player = this.game.player;
      const personal = r * 0.3;
      if (player && player.position.distanceToSquared(p) < personal * personal) {
        this.startle(player.position, 2);
      }
    }

    chooseWanderTarget() {
      const angle = Math.random() * Math.PI * 2;
      const dist = SL.randRange(this.territoryRadius * 0.2, this.territoryRadius);
      const x = this.territory.x + Math.cos(angle) * dist;
      const z = this.territory.z + Math.sin(angle) * dist;
      const floor = SL.Biomes.floorHeightAt(x, z);
      const altitude = this.species.altitude * SL.randRange(0.6, 1.5);
      this.wanderTarget.set(x, Math.min(floor + altitude, SL.WATER_LEVEL - 2.5), z);
    }

    desiredVelocity(dt) {
      const p = this.position;
      this.holdStill = false;

      // The Chimejaw has its own mind: follow the diver, warn of leviathans.
      if (this.species.taxi && SL.Taxi) {
        const v = SL.Taxi.steer(this, dt);
        if (v) return v;
      }
      if (this.species.chime && SL.Chime) {
        const v = SL.Chime.steer(this, dt);
        if (v) return v;
      }

      this.senseTimer -= dt;
      if (this.senseTimer <= 0) { this.senseTimer = SL.randRange(0.3, 0.6); this.sense(); }
      this.stateTimer += dt;

      // --- Bubbles ------------------------------------------------------------
      //
      // Only worth spending on when someone is there to see them, so they are
      // skipped entirely past the fog.
      if (this.species.bubbleInterval && !this.dead) {
        this.bubbleTimer -= dt;
        if (this.bubbleTimer <= 0) {
          const [low, high] = this.species.bubbleInterval;
          // Startled fish blow far harder - it is what the bubbles are for.
          const panicking = this.fleeTimer > 0;
          this.bubbleTimer = panicking ? SL.randRange(low * 0.25, low * 0.5)
            : SL.randRange(low, high);

          if (this.game.distanceToPlayer(p) < 42) {
            // Out of the mouth, which is the nose end of a nose-forward body.
            _look.set(0, 0, this.bodyLength * 0.46).applyQuaternion(this.object.quaternion).add(p);
            SL.Bubbles.puff(this.game, _look, panicking ? SL.randInt(4, 7) : SL.randInt(1, 3),
              this.bodyLength * 0.16, this.species.bubbleSize || this.bodyLength * 0.09);
          }
        }
      }

      // --- The tongue -------------------------------------------------------------
      //
      // A Manta Frog eats like a frog: it picks a small fish ahead of it, shoots
      // out a long sticky tongue, and reels it back into its mouth. Only worth
      // doing where someone can see it.
      if (this.species.tongue && !this.dead) this.updateTongue(dt, p);

      // --- Hunting by trickery ----------------------------------------------------
      if (this.species.lurker && !this.dead) this.updateLurker(dt, p);

      // --- Flickering like a flame ----------------------------------------------
      //
      // A Fire Fin wears a halo of firelight that never holds still: it
      // flickers and dances round the fish, brighter and dimmer, as a flame does.
      if (this.species.flicker && !this.dead && this.object.visible) {
        if (!this.flame) {
          this.flame = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({
            color: 0xff7a1a, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
          this.flame.scale.set(this.bodyLength * 0.45, this.bodyLength * 0.5, this.bodyLength * 0.65);
          this.object.add(this.flame);
        }
        const t = this.game.time * 11 + this.swimPhase * 3;
        const f = 0.5 + 0.25 * Math.sin(t) + 0.15 * Math.sin(t * 2.7 + 1.3) + 0.1 * Math.sin(t * 5.1);
        this.flame.material.opacity = 0.07 + f * 0.15;
        this.flame.material.color.setRGB(1, 0.36 + f * 0.3, 0.06 + f * 0.08);
        this.flame.scale.y = this.bodyLength * (0.42 + f * 0.16);
      }

      // --- Heating up -------------------------------------------------------------
      //
      // A Hot Fish heats up while anything is close to it - you, or a stalker
      // nosing about - glowing from orange to yellow to nearly white, and it
      // burns whoever stays near it while it is hot. Left alone, it cools.
      if (this.species.heats && !this.dead) {
        const player = this.game.player;
        const dp = player.dead ? Infinity : player.position.distanceTo(p);
        let near = dp < 4.5;
        if (!near) for (const s of this.game.stalkers) {
          if (!s.dead && !s.underground && s.position.distanceToSquared(p) < 16) { near = true; break; }
        }
        this.heat = SL.clamp((this.heat || 0) + (near ? 0.45 : -0.3) * dt, 0, 1);
        if (this.heat > 0.01 || this.heatGlow) {
          if (!this.heatGlow) {
            this.heatGlow = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({
              color: 0xff6a10, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
            this.heatGlow.scale.set(this.bodyLength * 0.45, this.bodyLength * 0.4, this.bodyLength * 0.7);
            this.object.add(this.heatGlow);
          }
          const h = this.heat;
          this.heatGlow.visible = h > 0.01;
          this.heatGlow.material.opacity = h * (0.55 + Math.sin(this.game.time * 9 + this.swimPhase) * 0.1);
          this.heatGlow.material.color.setRGB(1, 0.35 + h * 0.6, 0.05 + h * h * 0.8);
        }
        // The burn: worse the hotter it is and the closer you are.
        // Gathered up and dealt in small bursts, so it stings rather than
        // flashing and crying out every frame.
        if (this.heat > 0.3 && dp < 3.2) {
          this.burnAcc = (this.burnAcc || 0) + this.heat * 14 * dt * (1.2 - dp / 3.2 * 0.6);
          if (this.burnAcc >= 3) { player.hurt(this.burnAcc, this); this.burnAcc = 0; }
          if (this.game.time - (this.burnNote || -99) > 3) {
            this.burnNote = this.game.time;
            this.game.hud.toast('Hot! The ' + this.species.name + ' is burning you - get away from it');
          }
        }
      }

      // --- Shooting bubbles ------------------------------------------------------
      //
      // Bubbly does it for fun, every few seconds: a spray of bubbles straight
      // out ahead of it - at you, if you are close. They do nothing to anyone.
      if (this.species.shootsBubbles && !this.dead && SL.Bubbles) {
        this.shootTimer = (this.shootTimer === undefined ? SL.randRange(0, 3) : this.shootTimer) - dt;
        const d = this.game.distanceToPlayer(p);
        if (this.shootTimer <= 0 && d < 40) {
          this.shootTimer = SL.randRange(1.4, 3.2);
          const player = this.game.player;
          _look.set(0, 0, 1).applyQuaternion(this.object.quaternion);
          if (d < 7 && !player.dead) _look.subVectors(player.position, p).normalize();
          const mouth = _ahead.copy(p).addScaledVector(_look, this.bodyLength * 0.5);
          SL.Bubbles.puff(this.game, mouth, SL.randInt(7, 12), this.bodyLength * 0.06,
            this.bodyLength * 0.07, _look.multiplyScalar(7.5), this.species.hotBubbles);
          this.jawOpen = 1;
        }
        this.jawOpen = SL.damp(this.jawOpen, 0, 3, dt);
      }

      // --- Breathing ----------------------------------------------------------
      //
      // An air breather that is running out of air stops caring about anything
      // else and climbs. It is the one thing that outranks fleeing.
      if (this.isMammal) {
        this.breath -= dt;

        const atSurface = p.y > SL.WATER_LEVEL - 1.4;
        if (atSurface && this.breath < this.species.breathSeconds) {
          // Break the surface, blow, and go back down with a full lungful.
          this.breath = this.species.breathSeconds;
          this.state = 'cruise';
          this.surfacedAt = this.game.time;
          this.game.audio.blow(this.game.distanceToPlayer(p));
        }

        // Idle calling, for the ones that have a voice for it.
        if (this.species.voice === 'whistle' && this.callTimer > 0) {
          this.callTimer -= dt;
          if (this.callTimer <= 0) {
            const [low, high] = this.species.callInterval;
            this.callTimer = SL.randRange(low, high);
            this.game.audio.dolphinWhistle(this.game.distanceToPlayer(p));
          }
        }

        // Start climbing with enough air left to actually get there.
        const climbDepth = SL.WATER_LEVEL - p.y;
        if (this.breath < 12 + climbDepth * 0.35) {
          this.state = 'surfacing';
          const rise = _tmp.set(0, 1, 0);
          // Keep a little forward motion so the climb reads as swimming.
          return rise.multiplyScalar(this.species.sprintSpeed * 0.75)
            .addScaledVector(_look.copy(this.velocity).setY(0).normalize(),
              this.species.cruiseSpeed * 0.5);
        }
      }

      // --- Guarding a clutch ---------------------------------------------------
      //
      // Deliberately ABOVE fleeing, which is the whole behaviour: a fish that
      // runs from its own eggs is not guarding them. It puts itself between
      // the threat and the clutch and stays there, and against a diver with a
      // knife that is a losing plan it makes anyway.
      if (this.species.guards) {
        this.nestTimer -= dt;
        if (this.nestTimer <= 0) {
          this.nestTimer = 2;
          this.guardedNest = null;
          let best = 900;                       // 30 m, squared
          for (const nest of this.game.nests) {
            if (nest.dead || nest.species !== this.species) continue;
            const d = nest.position.distanceToSquared(p);
            if (d < best) { best = d; this.guardedNest = nest; }
          }
        }

        const nest = this.guardedNest;
        if (nest && !nest.dead) {
          const player = this.game.player;
          const range = this.species.guardRange || 15;
          const threat = player.dead ? Infinity : player.position.distanceTo(nest.position);

          if (threat < range) {
            this.state = 'guard';
            this.fleeTimer = 0;

            // A body's length out from the clutch, on the side the threat is.
            _look.subVectors(player.position, nest.position);
            const reach = Math.min(1.4, Math.max(0.4, threat * 0.45));
            _look.setLength(reach).add(nest.position);
            _look.y = nest.position.y + 0.5;

            _tmp.subVectors(_look, p);
            if (_tmp.lengthSq() < 0.06) return _tmp.set(0, 0, 0);
            return _tmp.normalize().multiplyScalar(this.species.sprintSpeed);
          }
        }
      }

      // --- Standing its ground ---------------------------------------------------
      //
      // Also above fleeing: a fish that confronts does not run. The nearest
      // rustjaw, shark or diver inside its sense range gets faced, closed on
      // to just short of claw's reach, and held there - and a diver who comes
      // right up to it gets pinched.
      if (this.species.confronts) {
        this.foeTimer = (this.foeTimer || 0) - dt;
        this.pinchCooldown = Math.max(0, (this.pinchCooldown || 0) - dt);
        if (this.foeTimer <= 0) {
          this.foeTimer = 0.4;
          this.foe = null;
          const r = this.species.senseRadius;
          let best = r * r;
          const consider = (c) => {
            if (!c || c.dead) return;
            const d = c.position.distanceToSquared(p);
            if (d < best) { best = d; this.foe = c; }
          };
          for (const s of this.game.stalkers) consider(s);
          for (const s of this.game.sharks) consider(s);
          if (!this.game.player.dead) consider(this.game.player);
        }

        const foe = this.foe;
        if (foe && !foe.dead) {
          this.state = 'confront';
          this.fleeTimer = 0;
          _tmp.subVectors(foe.position, p);
          const distance = _tmp.length();
          _tmp.normalize();

          const player = this.game.player;
          if (foe === player && distance < this.bodyLength * 1.6 + 0.6 && this.pinchCooldown <= 0) {
            this.pinchCooldown = 1.6;
            player.hurt(this.species.biteDamage, this);
          }

          // Close in to just short of reach, slowing as it gets there so it
          // stops facing the thing instead of sliding past it and having to
          // turn round - then hold, still facing it.
          const hold = this.bodyLength * 2.5 + 0.8;
          const speed = SL.clamp((distance - hold) * 0.8, 0.03, this.species.cruiseSpeed * 1.4);
          return _tmp.multiplyScalar(speed);
        }
      }

      // --- Fleeing ------------------------------------------------------------
      if (this.fleeTimer > 0) {
        this.fleeTimer -= dt;
        this.state = 'flee';

        _tmp.subVectors(p, this.fleeFrom);
        _tmp.y += 0.6;            // prey breaks upward as well as away
        _tmp.normalize();

        // Weave while fleeing, so the escape is not a straight, easy line.
        const weave = Math.sin(this.game.time * 6 + this.noise);
        _look.set(-_tmp.z, 0, _tmp.x).multiplyScalar(weave * 0.45);

        if (this.fleeTimer <= 0) { this.state = 'cruise'; this.chooseWanderTarget(); this.stateTimer = 0; }
        return _tmp.add(_look).normalize().multiplyScalar(this.species.sprintSpeed);
      }

      // --- Being a coral ---------------------------------------------------------
      //
      // Fleeing outranks this, which is the right order: once the act is blown,
      // running beats standing there. Everything the fish would otherwise be
      // doing loses to it.
      if (this.species.mimic) {
        const S = this.species;
        // Explicit undefined checks rather than `||`: zero is a perfectly
        // sensible thing for either of these to be, and `|| 4` quietly turns
        // "never break the act" into "break it at four metres".
        const range = S.mimicRange !== undefined ? S.mimicRange : 24;
        const breakAt = S.mimicBreak !== undefined ? S.mimicBreak : 4;
        const distance = this.game.distanceToPlayer(p);

        if (distance < range) {
          // Close enough to have been reaching for it: the act is over.
          if (distance < breakAt) {
            this.startle(this.game.player.position, 7);
            this.state = 'flee';
            return _tmp.set(0, 0, 0);
          }

          this.state = 'mimic';
          this.holdStill = true;
          return _tmp.set(0, 0, 0);
        }

        if (this.state === 'mimic') { this.state = 'cruise'; this.chooseWanderTarget(); }
      }

      // --- Following a leader ---------------------------------------------------
      if (this.leader) {
        if (!this.leader.dead) {
          // Hold a slot behind and beside the leader, in the leader's frame.
          _look.copy(this.slot).applyQuaternion(this.leader.object.quaternion).add(this.leader.position);
          _tmp.subVectors(_look, p);
          const distance = _tmp.length();

          const catchup = SL.clamp((distance - 0.6) / 8.4, 0, 1);
          const speed = SL.lerp(this.species.cruiseSpeed * 0.55, this.species.sprintSpeed, catchup);

          // Independent drift keeps the school from looking rigid.
          const t = this.game.time;
          _look.set(Math.sin(t * 0.9 + this.noise), Math.sin(t * 1.3 + this.noise * 0.6) * 0.5,
            Math.cos(t * 0.7 + this.noise * 1.3)).multiplyScalar(0.4);

          return _tmp.normalize().multiplyScalar(speed).add(_look);
        }
        this.leader = null;        // on its own now
        this.chooseWanderTarget();
      }

      // --- Wandering -------------------------------------------------------------
      _tmp.subVectors(this.wanderTarget, p);
      if (_tmp.lengthSq() < 3.2 || this.stateTimer > 12) {
        this.stateTimer = 0;
        if (this.state !== 'graze' && Math.random() < 0.35) {
          // Grazers periodically drop to the floor to pick at it.
          this.state = 'graze';
          const x = p.x + SL.randRange(-3, 3);
          const z = p.z + SL.randRange(-3, 3);
          this.wanderTarget.set(x, SL.Biomes.floorHeightAt(x, z) + SL.randRange(0.4, 1.1), z);
        } else {
          this.state = 'cruise';
          this.chooseWanderTarget();
        }
        _tmp.subVectors(this.wanderTarget, p);
      }

      const speed = this.state === 'graze' ? this.species.cruiseSpeed * 0.45 : this.species.cruiseSpeed;
      return _tmp.normalize().multiplyScalar(speed);
    }
  }

  // ---------------------------------------------------------------------------
  // Stalker: the predator
  // ---------------------------------------------------------------------------

  const BITES_BEFORE_CARRY = 3;
  const SCRAP_BITE_DAMAGE = 14;

  /**
   * How far a stalker will carry scrap to the king.
   *
   * Far enough that the basin's own stalkers still feed the hoard and you see
   * the behaviour when you go there, short enough that the kelp forest keeps
   * the stalkers that live in it.
   */
  const TRIBUTE_RANGE = 300;

  const STATE_LABELS = {
    patrol: 'patrolling',
    seekScrap: 'drawn to scrap',
    march: 'marching to war',
    chewScrap: 'chewing metal',
    carryScrap: 'carrying scrap',
    huntFish: 'hunting',
    feed: 'feeding',
    attack: 'attacking you',
    veerOff: 'circling back',
    retreat: 'retreating',
    homeward: 'heading home'
  };

  class Stalker extends Creature {
    constructor(game, species, x, y, z) {
      super(game, species, x, y, z);
      this.territoryRadius = 26;
      this.state = 'patrol';
      this.stateTimer = 0;
      this.senseTimer = Math.random() * 0.35;
      this.biteCooldown = 0;
      this.aggro = 0;
      this.scrapBites = 0;
      this.snap = 0;

      this.targetScrap = null;
      this.carriedScrap = null;
      this.targetFish = null;
      this.threat = null;

      this.patrolTarget = new THREE.Vector3(x, y, z);
      this.carryDestination = new THREE.Vector3();

      // Scrap is carried in the jaws, just in front of the head.
      this.carryPoint = new THREE.Object3D();
      this.carryPoint.position.set(0, -this.bodyLength * 0.04, this.bodyLength * 0.34);
      this.object.add(this.carryPoint);
    }

    get stateLabel() { return STATE_LABELS[this.state] || ''; }
    get biteReach() {
      // A thirteen-metre animal does not bite from ten metres away.
      if (this.species.biteReach) return this.species.biteReach;
      return this.species.leviathan ? this.bodyLength * 0.5 + 2 : this.bodyLength * 0.75 + 0.9;
    }

    // --- Living underground ------------------------------------------------
    //
    // A rustjaw with a warren spends most of its life down its tunnels: out of
    // sight, out of reach, well under the floor. It comes up through one hole
    // or another, mostly for scrap, and goes back down with what it found.

    /** Down a hole, and out of the world for a while. */
    goUnder(forSeconds) {
      if (this.carriedScrap) {
        // Into the stock it goes.
        const scrap = this.carriedScrap;
        this.carriedScrap = null;
        if (scrap.destroy) scrap.destroy(); else if (scrap.object && scrap.object.parent) scrap.object.parent.remove(scrap.object);
        scrap.dead = true;
        if (SL.Burrows && this.burrow) SL.Burrows.stockUp(this.burrow);
      }
      this.underground = true;
      this.undergroundFor = forSeconds;
      this.object.visible = false;
      const h = this.burrow.holes[0];
      this.position.set(h.x, h.y - SL.Burrows.BURY, h.z);
      this.velocity.set(0, 0, 0);
      this.state = 'patrol';
      this.aggro = 0;
      this.threat = null;
    }

    /** Up through one of its warren's holes. */
    emerge() {
      const holes = this.burrow.holes;
      const h = holes[Math.floor(Math.random() * holes.length)];
      this.underground = false;
      this.position.set(h.x, h.y + 1.5, h.z);
      this.velocity.set(0, 2, 0);
      this.territory.set(h.x, h.y + 4, h.z);
      this.outFor = SL.randRange(35, 75);
      // Out for scrap, mostly; now and then out to hunt.
      this.huntingTrip = Math.random() < 0.2;
      this.enterState('patrol');
      this.newPatrolTarget();
    }

    update(dt) {
      if (this.burrow && !this.dead) {
        if (this.underground) {
          this.undergroundFor -= dt;
          if (this.undergroundFor <= 0) this.emerge();
          else return;
        } else {
          this.outFor -= dt;
          // Time to go home, unless it is busy with something it cares about.
          if (this.outFor <= 0 && (this.state === 'patrol' || this.state === 'huntFish' || this.state === 'retreat')) {
            this.enterState('homeward');
          }
        }
      }
      super.update(dt);
    }

    enterState(state) {
      // A rustjaw with a warren takes what it finds home, not to a stash.
      if (state === 'carryScrap' && this.burrow) {
        const king = this.game.kings.find((k) => !k.dead);
        if (!(king && king.hoard.distanceTo(this.position) < TRIBUTE_RANGE)) state = 'homeward';
      }
      if (this.state === state) return;
      this.state = state;
      this.stateTimer = 0;

      if (state === 'carryScrap') {
        // Scrap belongs to the king - but only if the king is near enough to
        // carry it to.
        //
        // Without the distance test this one line emptied the shelf. Scrap is
        // everywhere, every stalker that picks a piece up became a courier,
        // and the basin is 800 m out: two minutes into a world, 88 of 126
        // stalkers were on a tribute run, 85 of them were more than 150 m from
        // the water they live in, nineteen were strung out across the abyssal
        // plain, and the kelp forest had lost half its population and did not
        // get it back. A stalker now hauls to the hoard if the hoard is a
        // reasonable swim away, and otherwise stashes the piece near home,
        // which is what it did before there was a king at all.
        const king = this.game.kings.find((k) => !k.dead);
        this.tribute = !!king && king.hoard.distanceTo(this.position) < TRIBUTE_RANGE;

        if (this.tribute) {
          this.carryDestination.copy(king.hoard);
          this.carryDestination.y += 2;
        } else {
          // No king, or one too far to be worth the swim: stash it at home.
          const angle = Math.random() * Math.PI * 2;
          const dist = SL.randRange(this.territoryRadius * 0.4, this.territoryRadius);
          const x = this.territory.x + Math.cos(angle) * dist;
          const z = this.territory.z + Math.sin(angle) * dist;
          this.carryDestination.set(x, SL.Biomes.floorHeightAt(x, z) + 2.6, z);
        }
      }
    }

    /** Makes this stalker treat something as a threat worth attacking. */
    provoke(threat) {
      if (this.dead || !threat) return;
      this.threat = threat;
      this.aggro = Math.max(this.aggro, 12);
      // Dropping what it was chewing is what sells the switch to aggression.
      if (this.carriedScrap) this.releaseScrap(new THREE.Vector3(0, -0.4, 0));
      this.enterState('attack');
    }

    onHurt(damage, source) {
      if (SL.Hollows && !this.elite && this.species.id === 'stalker') SL.Hollows.wounded(this, source);
      if (this.species.onlyIfHit && source === this.game.player && !(this.threat === source && this.aggro > 0)) {
        this.game.hud.toast('You hit the ' + this.species.name + ' - and now it is coming for you');
      }
      // An Ash Mouth Eel, hurt, blows a cloud of ash out of its mouth and slips away inside it.
      if (this.species.ashCloud && SL.Poison && this.game.time - (this.lastAsh || -99) > 8) {
        this.lastAsh = this.game.time;
        SL.Poison.spawn(this.game, this.position, 'ash');
        this.threat = source;
        this.enterState('retreat');
        return;
      }
      // Badly hurt stalkers break off; otherwise they turn on whoever hit them.
      if (this.health < this.species.maxHealth * 0.25) {
        this.threat = source;
        this.enterState('retreat');
      } else if (source) {
        this.provoke(source);
      }
    }

    onDeath() {
      if (this.carriedScrap) this.releaseScrap(new THREE.Vector3());
      // A species with its own spoils (the Black Eyes) drops those instead.
      const drops = this.species.drops;
      if (drops) {
        for (const type of Object.keys(drops)) {
          SL.Pickup.burst(this.game, type, this.position, SL.randInt(drops[type][0], drops[type][1]));
        }
        return;
      }
      SL.Pickup.burst(this.game, 'tooth', this.position, SL.randInt(3, 5));
      SL.Pickup.burst(this.game, 'titanium', this.position, 1);
    }

    grabScrap(scrap) {
      if (!scrap || scrap.isHeld) return;
      this.carriedScrap = scrap;
      scrap.carriedBy(this, this.carryPoint, new THREE.Vector3(0, 0, 0));
      this.jawOpen = 0.45;
    }

    releaseScrap(toss) {
      if (this.carriedScrap) this.carriedScrap.drop(toss);
      this.carriedScrap = null;
      this.targetScrap = null;
      this.scrapBites = 0;
      this.jawOpen = 0;
    }

    /** The priority ladder, re-run a few times a second. */
    sense() {
      const p = this.position;
      const sense = this.species.senseRadius;

      // 0. Marching to war (see war.js): it goes where the army goes, and only
      //    stops to fight whatever it is already fighting.
      if (this.march && !(this.aggro > 0 && this.threat && !this.threat.dead)) {
        if (this.state !== 'retreat' && this.state !== 'veerOff') this.enterState('march');
        return;
      }

      // 1. An active threat outranks everything.
      if (this.aggro > 0 && this.threat && !this.threat.dead) {
        if (this.threat.position.distanceTo(p) < sense * 1.5) {
          if (this.state !== 'retreat' && this.state !== 'veerOff') this.enterState('attack');
          return;
        }
        this.aggro = 0;
        this.threat = null;
      }

      // 2. Busy states run to completion.
      if (this.state === 'homeward') return;
      if (this.state === 'chewScrap' || this.state === 'carryScrap'
        || this.state === 'feed' || this.state === 'retreat'
        || this.state === 'veerOff') return;

      // A leviathan that only fights back (the Lavaback) starts nothing at all.
      if (this.species.onlyIfHit) { this.enterState('patrol'); return; }

      // 3. The player, if close. In the caves, only once they are in too - and
      //    the Elite only when the others have called it.
      const player = this.game.player;
      if (this.caveDweller) {
        const near = player && !player.dead && player.position.distanceTo(p) < sense * 0.45
          && SL.Hollows.inside(player.position, -1);
        if (near && !this.elite) {
          this.threat = player;
          this.aggro = 8;
          this.enterState('attack');
          return;
        }
        this.enterState('patrol');
        return;
      }
      if (player && !player.dead && player.position.distanceTo(p) < sense * 0.45) {
        this.threat = player;
        this.aggro = 8;
        this.enterState('attack');
        return;
      }

      // 4. Scrap metal: the obsession - a stalker's, not every eel's.
      const scrap = this.species.ignoresScrap ? null : SL.Scrap.findNearest(this.game, p, sense * 1.6);
      if (scrap) { this.targetScrap = scrap; this.enterState('seekScrap'); return; }

      // 5. Prey - for a rustjaw from the tunnels, only on a hunting trip, and
      //    then the little bright fish it comes up for.
      if (this.burrow && !this.huntingTrip) { this.enterState('patrol'); return; }
      const preyId = this.burrow && SL.Planet ? SL.Planet.prey : null;
      let closest = null, closestDist = sense * sense;
      // Only worth searching the sea where someone could see the hunt: far
      // off in the fog it just patrols, and that saves going through every
      // fish in the sea, several times a second, for every stalker.
      if (this.game.distanceToPlayer(p) > 90) { this.enterState('patrol'); return; }
      for (const fish of this.game.nearFish()) {
        if (fish.dead) continue;
        if (preyId && fish.species.id !== preyId && !fish.species.stalkerFood) continue;
        // Not worth the teeth.
        if (fish.species.stalkerProof) continue;
        const d = fish.position.distanceToSquared(p);
        if (d < closestDist) { closestDist = d; closest = fish; }
      }
      if (closest) { this.targetFish = closest; this.enterState('huntFish'); return; }

      this.enterState('patrol');
    }

    steerTo(target, speed) {
      return _tmp.subVectors(target, this.position).normalize().multiplyScalar(speed);
    }

    newPatrolTarget() {
      const angle = Math.random() * Math.PI * 2;
      const dist = SL.randRange(this.territoryRadius * 0.3, this.territoryRadius);
      const x = this.territory.x + Math.cos(angle) * dist;
      const z = this.territory.z + Math.sin(angle) * dist;
      this.patrolTarget.set(x, SL.Biomes.floorHeightAt(x, z) + SL.randRange(2, 7), z);
    }

    desiredVelocity(dt) {
      const p = this.position;
      const S = this.species;

      this.senseTimer -= dt;
      if (this.senseTimer <= 0) { this.senseTimer = 0.35; this.sense(); }

      this.stateTimer += dt;
      this.aggro = Math.max(0, this.aggro - dt);
      this.biteCooldown = Math.max(0, this.biteCooldown - dt);
      if (this.snap > 0) { this.snap -= dt; this.jawOpen = Math.max(0, this.jawOpen - dt * 6); }

      switch (this.state) {
        case 'patrol': {
          if (this.patrolTarget.distanceToSquared(p) < 16 || this.stateTimer > 14) {
            this.stateTimer = 0;
            this.newPatrolTarget();
          }
          return this.steerTo(this.patrolTarget, S.cruiseSpeed);
        }

        case 'march': {
          if (!this.march) { this.enterState('patrol'); return this.steerTo(this.patrolTarget, S.cruiseSpeed); }
          this.jawOpen = SL.damp(this.jawOpen, 0.2, 3, dt);
          return this.steerTo(this.march, Math.min(S.sprintSpeed, S.cruiseSpeed * 1.7));
        }

        case 'seekScrap': {
          const scrap = this.targetScrap;
          if (!scrap || scrap.dead || scrap.isHeld) {
            this.targetScrap = null;
            this.enterState('patrol');
            return this.steerTo(this.patrolTarget, S.cruiseSpeed);
          }

          const distance = scrap.position.distanceTo(p);
          // Jaws start opening on the approach.
          this.jawOpen = SL.damp(this.jawOpen, distance < 5 ? 0.7 : 0.15, 4, dt);

          if (distance < this.biteReach) { this.enterState('chewScrap'); return _tmp.set(0, 0, 0); }

          // Approach from slightly above, the way a real ambusher would.
          _look.copy(scrap.position); _look.y += this.bodyLength * 0.25;
          return this.steerTo(_look, SL.lerp(S.cruiseSpeed, S.sprintSpeed, 0.5));
        }

        case 'chewScrap': {
          const scrap = this.targetScrap;
          if (!scrap || scrap.dead) { this.scrapBites = 0; this.enterState('patrol'); return _tmp.set(0, 0, 0); }

          const distance = scrap.position.distanceTo(p);
          if (distance > this.biteReach * 1.6) {
            this.enterState('seekScrap');
            return this.steerTo(scrap.position, S.cruiseSpeed);
          }

          // Worry at the metal: bite, shake, bite again.
          this.jawOpen = 0.5 + 0.5 * Math.sin(this.game.time * 9);

          if (this.biteCooldown <= 0) {
            this.biteCooldown = 0.85;
            this.snap = 0.3;
            this.scrapBites++;
            this.game.audio.metalBite(this.game.distanceToPlayer(p));

            // Stalkers shed teeth on metal. This is the reliable way to farm
            // them: bait one onto a plate and let it work.
            if (Math.random() < 0.4) {
              SL.Pickup.burst(this.game, 'tooth', scrap.position, 1);
            }

            _look.subVectors(scrap.position, p).normalize();
            if (scrap.bite(SCRAP_BITE_DAMAGE, _look)) {
              this.targetScrap = null;
              this.scrapBites = 0;
              this.enterState('patrol');
              return _tmp.set(0, 0, 0);
            }
            if (this.scrapBites >= BITES_BEFORE_CARRY) {
              this.grabScrap(scrap);
              this.enterState('carryScrap');
            }
          }

          return this.steerTo(scrap.position, S.cruiseSpeed * 0.4);
        }

        case 'homeward': {
          // Back to the nearest hole of its warren, and down it.
          const h = SL.Burrows.nearestHole(p, this.burrow);
          if (!h) { this.enterState('patrol'); return this.steerTo(this.patrolTarget, S.cruiseSpeed); }
          _look.set(h.x, h.y + 0.5, h.z);
          if (_look.distanceTo(p) < 2.2) {
            this.goUnder(SL.randRange(40, 120));
            return _tmp.set(0, 0, 0);
          }
          this.jawOpen = this.carriedScrap ? 0.35 : 0.1;
          return this.steerTo(_look, S.cruiseSpeed * 1.3);
        }

        case 'carryScrap': {
          if (!this.carriedScrap || this.carriedScrap.dead) {
            this.carriedScrap = null;
            this.enterState('patrol');
            return this.steerTo(this.patrolTarget, S.cruiseSpeed);
          }

          this.jawOpen = 0.35;

          // A tribute run crosses most of the map, so it is given the time.
          const arrived = this.carryDestination.distanceToSquared(p) < (this.tribute ? 64 : 25);
          if (arrived || this.stateTimer > (this.tribute ? 150 : 22)) {
            // Drop it and lose interest for a while.
            _look.copy(this.velocity).normalize().multiplyScalar(1.2).add(_tmp.set(0, -0.6, 0));
            const delivered = this.tribute && arrived;
            this.releaseScrap(_look.clone());
            this.tribute = false;

            if (delivered && this.game.distanceToPlayer(p) < 60) {
              this.game.hud.toast('A stalker adds to the hoard');
            }
            this.enterState('patrol');
            return this.steerTo(this.patrolTarget, S.cruiseSpeed);
          }
          return this.steerTo(this.carryDestination, S.cruiseSpeed * (this.tribute ? 1.35 : 1.1));
        }

        case 'huntFish': {
          const fish = this.targetFish;
          if (!fish || fish.dead) {
            this.targetFish = null;
            this.enterState('patrol');
            return this.steerTo(this.patrolTarget, S.cruiseSpeed);
          }

          const distance = fish.position.distanceTo(p);
          if (distance > S.senseRadius * 1.6 || this.stateTimer > 18) {
            this.targetFish = null;
            this.enterState('patrol');
            return this.steerTo(this.patrolTarget, S.cruiseSpeed);
          }

          this.jawOpen = SL.damp(this.jawOpen, distance < 4 ? 1 : 0.2, 5, dt);

          // A fish that dodges sees the lunge coming.
          if (fish.species.dodges && distance < this.biteReach * 1.8 && fish.dodge(this)) {
            this.targetFish = null;
            this.enterState('patrol');
            return this.steerTo(this.patrolTarget, S.cruiseSpeed);
          }

          if (distance < this.biteReach) {
            // A stalker's bite kills a fish outright.
            this.snap = 0.4;
            this.game.audio.bite(this.game.distanceToPlayer(p));
            fish.hurt(9999, this);
            this.targetFish = null;
            this.enterState('feed');
            return _tmp.set(0, 0, 0);
          }

          // Intercept: aim where the fish is going, not where it is.
          _look.copy(fish.velocity).multiplyScalar(Math.min(distance / S.sprintSpeed, 1.2)).add(fish.position);
          return this.steerTo(_look, S.sprintSpeed);
        }

        case 'feed': {
          // Thrash in place for a moment after a kill.
          this.jawOpen = 0.5 + 0.5 * Math.sin(this.game.time * 12);
          if (this.stateTimer > 2.5) this.enterState('patrol');
          return _tmp.copy(this.velocity).normalize().multiplyScalar(S.cruiseSpeed * 0.25);
        }

        case 'attack': {
          const threat = this.threat;
          if (!threat || threat.dead) {
            this.threat = null;
            this.enterState('patrol');
            return this.steerTo(this.patrolTarget, S.cruiseSpeed);
          }

          const distance = threat.position.distanceTo(p);
          if (distance > S.senseRadius * 1.6) {
            this.threat = null; this.aggro = 0;
            this.enterState('patrol');
            return this.steerTo(this.patrolTarget, S.cruiseSpeed);
          }

          this.jawOpen = SL.damp(this.jawOpen, distance < 5 ? 1 : 0.3, 5, dt);

          if (distance < this.biteReach && this.biteCooldown <= 0) {
            this.biteCooldown = S.biteInterval;
            this.snap = 0.35;
            this.game.audio.bite(0);
            threat.hurt(S.biteDamage, this);
            this.velocity.addScaledVector(_tmp.subVectors(threat.position, p).normalize(), 2);

            // Break off and circle back rather than chewing continuously. This
            // is what gives the player room to fight back or swim for it.
            this.enterState('veerOff');
            return this.steerTo(p.clone().addScaledVector(
              _tmp.subVectors(p, threat.position).normalize(), 10), S.sprintSpeed);
          }

          return this.steerTo(threat.position, S.sprintSpeed);
        }

        case 'veerOff': {
          // Swim clear for a few seconds, then decide again.
          this.jawOpen = SL.damp(this.jawOpen, 0.15, 3, dt);
          if (this.stateTimer > 4) {
            this.enterState(this.threat && !this.threat.dead ? 'attack' : 'patrol');
          }
          const away = this.threat ? this.threat.position : this.patrolTarget;
          return _tmp.subVectors(p, away).normalize().multiplyScalar(S.cruiseSpeed * 1.3);
        }

        case 'retreat':
        default: {
          this.jawOpen = SL.damp(this.jawOpen, 0, 3, dt);
          if (this.stateTimer > 10) { this.aggro = 0; this.threat = null; this.enterState('patrol'); }
          const from = this.threat ? this.threat.position : this.patrolTarget;
          return _tmp.subVectors(p, from).normalize().multiplyScalar(S.sprintSpeed * 0.9);
        }
      }
    }
  }

  /**
   * How a species actually hurts a diver, for the game and the databank alike:
   * { amount, kind, perSecond, retaliates }. Anything with no attack of its
   * own fights back when cut, by size: 1 for a small fish up to 25 for a giant.
   */
  SL.harmOf = function (s) {
    const bite = s.biteDamage || 0;
    if (s.swallowsWhole) return { amount: 'All', kind: 'slime bubble - one touch kills' };
    if (bite > 0) return { amount: Math.round(bite), kind: s.stings ? 'sting' : s.pinches ? 'pinch' : 'bite' };
    if (s.shock) return { amount: s.shockDamage || 10, kind: 'zap if hit' };
    if (s.heats) return { amount: 14, kind: 'burn', perSecond: true };
    if (s.poisonCloud) return { amount: 6, kind: 'poison cloud if hit', perSecond: true };
    const len = s.shape && s.shape.length || 0.3;
    const amount = Math.max(1, Math.min(25, Math.round(len < 1 ? 1 + len * 3 : 2 + len * 2.2)));
    return { amount, kind: len >= 3 ? 'tail slam if hit' : len >= 1 ? 'ram if hit' : 'nip if hit', retaliates: true };
  };

  SL.Creature = Creature;
  SL.Fish = Fish;
  SL.Stalker = Stalker;
})(window.SL);
