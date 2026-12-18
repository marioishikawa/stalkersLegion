/**
 * The Eye War, on Frostmere.
 *
 * The White Eyes and the Black Eyes hate each other. Most of the time each
 * side hunts its own part of the sea. Every few minutes the White Eyes gather
 * into an army at a rally point near a Black Eye camp, then charge it. The
 * Black Eyes there fight back, and any Elite Black Eye nearby comes to defend
 * them. The White Eyes have no elites - but about half the time their
 * leviathan leads the charge.
 *
 * Sometimes a few White Fur Rustjaws get caught up in it, on one side or the
 * other; very rarely a stalker or two comes out of the stalkers' caves to
 * join in. Neither side ever dies out: the cave nests hatch new rustjaws, and
 * this tops the White Eyes and Black Eyes back up slowly between wars.
 */
(function (SL) {
  'use strict';

  const V = () => new THREE.Vector3();
  const alive = (s) => s && !s.dead && !s.underground;
  const id = (s) => s.species.id;
  const isWhite = (s) => id(s) === 'whiteeye' || id(s) === 'whiteeyelev';
  const isBlack = (s) => id(s) === 'blackeye' || id(s) === 'eliteblackeye';

  /** Where each kind lives, for topping them up. */
  const HOMES = {
    whiteeye: ['plateau', 'shallows', 'coldreef', 'meadow', 'coral', 'crystal'],
    blackeye: ['boulders', 'kings', 'abyss', 'trench', 'kelp', 'farkelp'],
    eliteblackeye: ['kings', 'trench', 'boulders']
  };

  const War = {
    game: null,
    state: 'peace',
    timer: 0,
    attackers: [],
    defenders: [],
    camp: null,
    rally: null,
    start: {},

    reset(game) {
      this.game = game;
      this.state = 'peace';
      this.endArmies();
      this.timer = SL.randRange(120, 240);   // the first war comes fairly soon
      this.refill = 45;
      this.assignTimer = 0;
      this.start = {};
      for (const s of game.stalkers) {
        if (HOMES[id(s)]) this.start[id(s)] = (this.start[id(s)] || 0) + 1;
      }
    },

    get active() { return this.state !== 'peace'; },

    near(point, r) {
      const p = this.game.player;
      return p && !p.dead && p.position.distanceTo(point) < r;
    },

    toast(text, point, r) {
      if (!point || this.near(point, r || 320)) this.game.hud.toast(text);
    },

    update(dt) {
      const game = this.game;
      if (!game || !SL.Planet || !SL.Planet.onFrost) return;
      this.timer -= dt;

      if (this.state === 'peace') {
        this.topUp(dt);
        if (this.timer <= 0) this.declare();
        return;
      }

      // Every so often, everyone picks somebody to fight.
      this.assignTimer -= dt;
      if (this.assignTimer <= 0) {
        this.assignTimer = 1;
        this.tick();
      }
    },

    // --- Starting a war ------------------------------------------------------

    declare() {
      const game = this.game;
      const blacks = game.stalkers.filter((s) => alive(s) && id(s) === 'blackeye');
      const whites = game.stalkers.filter((s) => alive(s) && id(s) === 'whiteeye');
      if (blacks.length < 2 || whites.length < 4) { this.timer = 60; return; }

      // A camp the diver has a chance of seeing, if there is one.
      const p = game.player.position;
      const close = blacks.filter((b) => b.position.distanceTo(p) < 350);
      const target = (close.length ? close : blacks)[Math.floor(Math.random() * (close.length || blacks.length))];
      this.camp = target.position.clone();

      // The rally point: sixty metres off the camp, towards the White Eyes.
      let nearest = whites[0], nd = Infinity;
      for (const w of whites) {
        const d = w.position.distanceToSquared(this.camp);
        if (d < nd) { nd = d; nearest = w; }
      }
      const dir = V().subVectors(nearest.position, this.camp).setY(0);
      if (dir.lengthSq() < 1) dir.set(1, 0, 0);
      dir.normalize();
      this.rally = this.waterPoint(this.camp.x + dir.x * 60, this.camp.z + dir.z * 60, 6);
      this.campPoint = this.waterPoint(this.camp.x, this.camp.z, 4);

      // The army: the White Eyes nearest the rally point.
      whites.sort((a, b) => a.position.distanceToSquared(this.rally) - b.position.distanceToSquared(this.rally));
      const size = Math.min(whites.length, 6 + Math.floor(Math.random() * 7));
      this.attackers = whites.slice(0, size);

      // Half the time, their leviathan leads them.
      const lev = game.stalkers.find((s) => alive(s) && id(s) === 'whiteeyelev');
      this.withLeviathan = !!(lev && Math.random() < 0.5);
      if (this.withLeviathan) this.attackers.push(lev);

      // The camp's defenders: Black Eyes live spread out, so the camp calls
      // its nearest neighbours in, and any Elite Black Eye within reach.
      blacks.sort((a, b) => a.position.distanceToSquared(this.camp) - b.position.distanceToSquared(this.camp));
      this.defenders = blacks.slice(0, 5 + Math.floor(Math.random() * 5)).filter((b) => b.position.distanceTo(this.camp) < 700);
      for (const e of game.stalkers) {
        if (alive(e) && id(e) === 'eliteblackeye' && e.position.distanceTo(this.camp) < 500) this.defenders.push(e);
      }

      // Sometimes the White Fur Rustjaws get caught up in it, on either side.
      this.rustjaws = [];
      const rust = game.stalkers.filter((s) => alive(s) && id(s) === 'stalker' && !s.caveDweller);
      const rustAll = game.stalkers.filter((s) => !s.dead && id(s) === 'stalker').length;
      if (Math.random() < 0.4 && rustAll > 30 && rust.length) {
        rust.sort((a, b) => a.position.distanceToSquared(this.camp) - b.position.distanceToSquared(this.camp));
        const side = Math.random() < 0.5 ? this.attackers : this.defenders;
        for (const r of rust.slice(0, 2 + Math.floor(Math.random() * 3))) { side.push(r); this.rustjaws.push(r); }
        this.rustSide = side === this.attackers ? 'the White Eyes' : 'the Black Eyes';
      }

      // And very rarely, a stalker or two comes out of the caves for it.
      this.caveStalkers = [];
      const H = SL.Hollows;
      if (H && H.placed && Math.random() < 0.12) {
        const dwellers = H.dwellers.filter((d) => alive(d) && !d.elite);
        if (dwellers.length > 3) {
          const side = Math.random() < 0.5 ? this.attackers : this.defenders;
          for (const d of dwellers.slice(0, 1 + Math.floor(Math.random() * 2))) {
            this.leaveCaves(d);
            side.push(d);
            this.caveStalkers.push(d);
          }
          this.caveSide = side === this.attackers ? 'the White Eyes' : 'the Black Eyes';
        }
      }

      for (const a of this.attackers) { a.march = this.rally; a.warSide = 'white'; }
      for (const d of this.defenders) {
        d.warSide = 'black';
        // The Elites, and anyone who came from elsewhere, go to the camp.
        if (d.position.distanceTo(this.camp) > 40) d.march = this.campPoint;
      }

      this.state = 'gather';
      this.timer = 100;
      this.toast(this.withLeviathan
        ? 'The White Eyes are gathering for war - and their leviathan is with them'
        : 'The White Eyes are gathering for war', this.camp, 380);
      if (this.rustjaws.length) this.toast('Some White Fur Rustjaws are joining ' + this.rustSide, this.camp, 380);
      if (this.caveStalkers.length) this.toast('Stalkers are coming out of their caves to fight for ' + this.caveSide, this.camp, 380);
    },

    /** A cave stalker leaves through the tunnel mouth, for the war. */
    leaveCaves(s) {
      const H = SL.Hollows;
      const m = H.layout && H.layout.mouth;
      s.caveDweller = false;
      delete s.newPatrolTarget;          // back to the ordinary patrol
      const i = H.dwellers.indexOf(s);
      if (i >= 0) H.dwellers.splice(i, 1);
      if (m) {
        const x = m.x + Math.cos(m.angle) * 9, z = m.z + Math.sin(m.angle) * 9;
        const y = Math.min(SL.Biomes.floorHeightAt(x, z) + 4, SL.WATER_LEVEL - 2);
        s.position.set(x, y, z);
        s.velocity.set(0, 0, 0);
      }
      s.territory.copy(this.camp);
    },

    /** A point in open water over (x, z), so high off the floor. */
    waterPoint(x, z, up) {
      const floor = SL.Biomes.floorHeightAt(x, z);
      return new THREE.Vector3(x, Math.min(floor + up, SL.WATER_LEVEL - 3), z);
    },

    // --- The war itself ------------------------------------------------------

    tick() {
      this.attackers = this.attackers.filter(alive);
      this.defenders = this.defenders.filter(alive);
      const fighting = (list) => list.filter((s) => s.state !== 'retreat');

      if (this.state === 'gather') {
        const there = this.attackers.filter((a) => a.position.distanceTo(this.rally) < 28).length;
        if (there >= this.attackers.length * 0.6 || this.timer <= 0) {
          this.state = 'battle';
          this.timer = 200;
          for (const a of this.attackers) a.march = this.campPoint;
          this.toast(this.withLeviathan
            ? 'The White Eye Leviathan leads the charge on the Black Eyes!'
            : 'The White Eyes charge the Black Eyes!', this.camp, 260);
        }
        return;
      }

      // Battle: everybody near an enemy goes for the nearest one.
      const whites = fighting(this.attackers), blacks = fighting(this.defenders);
      this.pickFights(whites, this.defenders, 60);
      this.pickFights(blacks, this.attackers, 80);

      if (!whites.length || !blacks.length || this.timer <= 0) {
        const winner = !blacks.length && whites.length ? 'The White Eyes took the camp'
          : !whites.length && blacks.length ? 'The Black Eyes held their camp'
          : 'The war dies down';
        this.toast(winner, this.camp, 320);
        this.endArmies();
        this.state = 'peace';
        this.timer = SL.randRange(240, 480);
      }
    },

    pickFights(side, enemies, reach) {
      for (const s of side) {
        if (s.threat && !s.threat.dead && s.aggro > 0) continue;
        let best = null, bd = reach * reach;
        for (const e of enemies) {
          if (!alive(e)) continue;
          const d = e.position.distanceToSquared(s.position);
          if (d < bd) { bd = d; best = e; }
        }
        if (best) {
          s.provoke(best);
          s.aggro = Math.max(s.aggro, 20);
        }
      }
    },

    endArmies() {
      for (const list of [this.attackers || [], this.defenders || []]) {
        for (const s of list) {
          s.march = null;
          s.warSide = null;
          if (s.state === 'march') s.enterState('patrol');
        }
      }
      // The ones who came from elsewhere make a home where they ended up.
      for (const s of (this.caveStalkers || []).concat(this.rustjaws || [])) {
        if (alive(s)) s.territory.copy(s.position);
      }
      this.attackers = [];
      this.defenders = [];
      this.rustjaws = [];
      this.caveStalkers = [];
    },

    // --- Never dying out -----------------------------------------------------

    topUp(dt) {
      this.refill -= dt;
      if (this.refill > 0) return;
      this.refill = 45;
      const game = this.game;
      for (const key of Object.keys(HOMES)) {
        const want = this.start[key] || 0;
        const have = game.stalkers.filter((s) => !s.dead && id(s) === key).length;
        if (have >= want) continue;
        const S = SL.Species.byId[key];
        const homes = HOMES[key];
        for (let i = 0; i < 12; i++) {
          const biome = SL.Biomes.byId[homes[Math.floor(Math.random() * homes.length)]];
          const pt = biome && SL.Biomes.randomPointIn(biome);
          if (!pt) continue;
          const y = SL.Biomes.floorHeightAt(pt.x, pt.z) + 4;
          if (y > SL.WATER_LEVEL - 3) continue;
          // Out of sight, so nobody sees one appear.
          if (game.player.position.distanceTo(V().set(pt.x, y, pt.z)) < 120) continue;
          const s = new SL.Stalker(game, S, pt.x, y, pt.z);
          s.territory.set(pt.x, y, pt.z);
          game.stalkers.push(s);
          break;
        }
      }
    }
  };

  SL.War = War;
})(window.SL);
