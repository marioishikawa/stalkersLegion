/**
 * Aquarium Simulator, the long game: things to chase once the hall is built.
 *  - 📋 Requests: three jobs at a time (other aquariums want your fish, breed
 *    babies, theme tanks, busy days, shows...), new ones every day.
 *  - 📖 Fishdex: every kind you ever kept, planet by planet, with prizes at
 *    25, 50, 75 and 100 percent of a planet.
 *  - 🐣 Babies grow up over two days, and a few are born ✨ golden: worth five
 *    times as much, and visitors love them.
 *  - 🏅 Galactic Aquarium Awards every 7 days: you against four rival
 *    aquariums that get better every week. Trophies go on your shelf.
 */
(function (SL) {
  'use strict';

  const T = SL.Tycoon;
  if (!T || !T._lib) return;
  const { facts, money, PLANETS, DAY, catalogue } = T._lib;
  const find = (id) => SL.Species.list.find((x) => x.id === id);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const RIVALS = [
    { name: 'Coral Crown Aquarium', start: 55, grow: 11 },
    { name: 'The Deep Blue Dome', start: 80, grow: 14 },
    { name: 'Starlight Sea World', start: 110, grow: 17 },
    { name: 'Abyss Palace', start: 150, grow: 21 }
  ];
  const BUYERS = ['Coral Crown Aquarium', 'The Deep Blue Dome', 'Starlight Sea World', 'Abyss Palace', 'Professor Finn\'s lab', 'A rich collector', 'The Moon Base school', 'The Royal Zoo'];
  const TIERS = [0.25, 0.5, 0.75, 1];

  let goldMat = null;
  const golden = () => goldMat || (goldMat = new THREE.MeshStandardMaterial({ color: 0xffc93c, metalness: 0.75, roughness: 0.28, emissive: 0x8a5a00, emissiveIntensity: 0.7 }));

  const base = {
    start: T.start, simulate: T.simulate, breed: T.breed, addFishView: T.addFishView, updateFish: T.updateFish,
    appeal: T.appeal, sellFish: T.sellFish, refreshTools: T.refreshTools, refreshPanel: T.refreshPanel
  };

  Object.assign(T, {
    start(game, world) {
      base.start.call(this, game, world);
      const st = this.state;
      st.dex = st.dex || {};
      st.dexPaid = st.dexPaid || {};
      st.requests = st.requests || [];
      st.trophies = st.trophies || [];
      st.week = st.week || { babies: 0, showsFrom: st.stats.shows || 0, start: st.day };
      this._lateDay = st.day;
      this._lateT = 0;
      this.fillRequests();
    },

    // --- Babies: born small, grow up, a few golden ----------------------------

    breed() {
      const before = new Set();
      for (const t of this.state.tanks) for (const f of t.fish) before.add(f);
      base.breed.call(this);
      const lucky = (this.has('lab') ? 0.1 : 0.06) + (this.perk ? this.perk('lucky') * 0.03 : 0);
      for (const t of this.state.tanks) {
        for (const f of t.fish) {
          if (before.has(f)) continue;
          f.grow = 0.4;
          this.state.week.babies++;
          if (Math.random() < lucky) {
            f.gold = true;
            f.name = 'Golden ' + f.name.replace(/^Baby /, 'baby ');
            this.toast('✨ A GOLDEN baby was born in ' + t.name + '! It is worth five times as much, and visitors love it.');
            this.removeFishView(t, f);
            this.addFishView(t, f);
            if (this.confetti) this.confetti();
          }
        }
      }
    },

    addFishView(t, f) {
      base.addFishView.call(this, t, f);
      const view = this.tankViews.get(t);
      const v = view && view.fish.get(f);
      if (!v) return;
      if (f.gold) v.mesh.root.traverse((o) => { if (o.isMesh) o.material = golden(); });
      if (f.grow < 1) v.mesh.root.scale.setScalar(v.scale * f.grow);
    },

    updateFish(dt) {
      base.updateFish.call(this, dt);
      for (const [, view] of this.tankViews) {
        for (const [f, v] of view.fish) {
          if (f.grow !== undefined && f.grow < 1) v.mesh.root.scale.setScalar(v.scale * f.grow);
          else if (f.grow !== undefined && !v.grown) { v.grown = true; v.mesh.root.scale.setScalar(v.scale); }
          if (f.gold) {
            // A twinkle now and then.
            v.twinkle = (v.twinkle || Math.random() * 2) - dt;
            if (v.twinkle <= 0 && this.sparkle) { v.twinkle = 1.5 + Math.random() * 2; this.sparkle(v.mesh.root.getWorldPosition(new THREE.Vector3()), 0xffe27a, 6); }
          }
        }
      }
    },

    appeal() {
      const a = base.appeal.call(this);
      let gold = 0;
      for (const t of this.state.tanks) for (const f of t.fish) if (f.gold) gold++;
      if (gold) { a.appeal += gold * 30; a.rating = Math.min(5, a.rating + Math.min(0.5, gold * 0.1)); }
      a.gold = gold;
      return a;
    },

    sellFish(t, f) {
      const had = this.state.money;
      base.sellFish.call(this, t, f);
      if (f.gold && this.state.money > had) {
        const extra = (this.state.money - had) * 9;   // half price back, times ten: five times the full price
        this.state.money += extra;
        this.toast('✨ ' + f.name + ' sold for ' + money(this.state.money - had) + '!');
      }
    },

    // --- The day ---------------------------------------------------------------

    simulate(dt) {
      base.simulate.call(this, dt);
      const st = this.state;
      // Babies grow up over two days.
      for (const t of st.tanks) for (const f of t.fish) {
        if (f.grow === undefined || f.grow >= 1) continue;
        f.grow = Math.min(1, f.grow + dt * 0.6 / (DAY * 2));
        if (f.grow >= 1) {
          f.name = f.name.replace(/^Baby /, '').replace(/^Golden baby /, 'Golden ');
          this.toast('🐟 ' + f.name + ' in ' + t.name + ' is all grown up!');
          if (this.addXP) this.addXP(10);
        }
      }
      this._lateT -= dt;
      if (this._lateT <= 0) {
        this._lateT = 1;
        this.noteDex();
        this.checkRequests();
      }
      if (st.day !== this._lateDay) {
        this._lateDay = st.day;
        for (const r of st.requests) r.days--;
        const gone = st.requests.filter((r) => r.days <= 0);
        st.requests = st.requests.filter((r) => r.days > 0);
        if (gone.length) this.toast('📋 ' + gone.length + ' request' + (gone.length > 1 ? 's' : '') + ' ran out of time. New ones are on the board.');
        this.fillRequests();
        if (st.day - st.week.start >= 7) this.awards();
        this.refreshTools();
      }
    },

    // --- Fishdex ------------------------------------------------------------------

    dexPlanets() {
      const all = catalogue();
      return PLANETS.map((p) => {
        const list = all.filter((s) => facts(s).home.n === p.n);
        return { p, list, have: list.filter((s) => this.state.dex[s.id]).length };
      }).filter((x) => x.list.length);
    },

    noteDex() {
      const st = this.state;
      let fresh = 0;
      for (const t of st.tanks) for (const f of t.fish) if (!st.dex[f.s]) { st.dex[f.s] = st.day; fresh++; }
      if (!fresh) return;
      for (const d of this.dexPlanets()) {
        const paid = st.dexPaid[d.p.n] || 0;
        for (let i = paid; i < TIERS.length; i++) {
          if (d.have < Math.ceil(d.list.length * TIERS[i])) break;
          st.dexPaid[d.p.n] = i + 1;
          const prize = Math.round(d.list.length * 150 * (i + 1) * d.p.mark / 50) * 50;
          st.money += prize;
          this.toast('📖 Fishdex: ' + Math.round(TIERS[i] * 100) + '% of ' + d.p.name + ' collected! +' + money(prize));
          if (this.addXP) this.addXP(50 * (i + 1));
          if (i === 3 && this.confetti) this.confetti();
        }
      }
    },

    openDex() {
      this.noteDex();
      const st = this.state;
      const rows = this.dexPlanets();
      const total = rows.reduce((a, d) => a + d.list.length, 0), have = rows.reduce((a, d) => a + d.have, 0);
      let html = '<h2>📖 Fishdex</h2><p class="ty-sub">Every kind of animal you have ever kept: ' + have + ' of ' + total + '. Collect 25%, 50%, 75% and all of a planet for a prize.</p>';
      for (const d of rows) {
        const pct = d.have / d.list.length;
        const next = TIERS.find((k, i) => i >= (st.dexPaid[d.p.n] || 0));
        html += '<div class="ty-dexplanet"><h4>' + esc(d.p.name) + ' <small>' + d.have + ' / ' + d.list.length + (next ? ' · next prize at ' + Math.round(next * 100) + '%' : ' · ✅ complete!') + '</small></h4>'
          + '<div class="ty-bar"><i style="width:' + Math.round(pct * 100) + '%"></i></div><div class="ty-dexgrid">'
          + d.list.slice().sort((a, b) => facts(a).price - facts(b).price).map((s) => st.dex[s.id]
            ? '<span class="is-have" title="' + esc(s.name) + '">' + esc(s.name) + '</span>'
            : '<span title="Not found yet - ' + money(facts(s).price) + ' from NASA">???</span>').join('')
          + '</div></div>';
      }
      this.openModal(html);
    },

    // --- Requests ----------------------------------------------------------------

    makeRequest() {
      const st = this.state;
      const owned = [];
      for (const t of st.tanks) for (const f of t.fish) if (!owned.includes(f.s)) owned.push(f.s);
      const lv = st.level || 1;
      const scale = 1 + lv * 0.15 + st.day * 0.02;
      const kinds = ['sell', 'sell', 'babies', 'theme', 'visitors', 'shows', 'rating', 'species'];
      if (this.appeal().gold) kinds.push('gold');
      const kind = pick(kinds);
      const r = { id: st.nextId++, kind, days: 3, xp: 40 };
      if (kind === 'sell') {
        const cheap = catalogue().filter((s) => !s.leviathan && facts(s).price < 800 + lv * 400);
        const sp = (owned.length && Math.random() < 0.6) ? find(pick(owned)) : pick(cheap);
        if (!sp) return null;
        r.s = sp.id; r.n = facts(sp).price > 600 ? 1 : 1 + Math.floor(Math.random() * 3);
        r.buyer = pick(BUYERS);
        r.reward = Math.round(facts(sp).price * r.n * 2.5 / 10) * 10 + 100;
        r.text = r.buyer + ' wants ' + (r.n > 1 ? r.n + ' ' : 'a ') + sp.name + (r.n > 1 ? 's' : '') + '. They pay well: more than twice the NASA price!';
      } else if (kind === 'babies') {
        r.n = 1 + Math.floor(Math.random() * 2 + lv / 4);
        r.from = st.stats.babies || 0;
        r.reward = Math.round(400 * r.n * scale / 10) * 10;
        r.days = 4;
        r.text = 'Professor Finn wants to study babies: have ' + r.n + ' new bab' + (r.n > 1 ? 'ies' : 'y') + ' born. (Two healthy, fed fish of a kind in one tank have babies overnight.)';
      } else if (kind === 'theme') {
        const p = pick(PLANETS.filter((x) => catalogue().some((s) => facts(s).home.n === x.n)));
        r.planet = p.n; r.n = 3 + Math.floor(Math.random() * 2 + lv / 5);
        r.reward = Math.round(700 * r.n * p.mark * scale / 10) * 10;
        r.text = 'Make a ' + p.name + ' tank: one tank with ' + r.n + ' different kinds of animal from ' + p.name + '.';
      } else if (kind === 'visitors') {
        r.n = Math.round((20 + lv * 6 + st.day * 1.5) / 5) * 5;
        r.reward = Math.round(r.n * 30 * scale / 10) * 10;
        r.text = 'Busy day! Get ' + r.n + ' visitors in one day.';
      } else if (kind === 'shows') {
        r.n = 1 + Math.floor(Math.random() * 2);
        r.from = st.stats.shows || 0;
        r.reward = Math.round(600 * r.n * scale / 10) * 10;
        r.text = 'The local TV wants to film ' + r.n + ' feeding show' + (r.n > 1 ? 's' : '') + '. (Click a tank, then 🎤 Feeding show.)';
      } else if (kind === 'rating') {
        const now = this.appeal().rating;
        r.n = Math.min(5, Math.round((now + 0.5) * 2) / 2);
        r.reward = Math.round(1500 * r.n * scale / 10) * 10;
        r.text = 'The Aquarium Guide is visiting: reach a ' + r.n + ' star rating.';
      } else if (kind === 'species') {
        r.n = this.appeal().species + 2 + Math.floor(lv / 4);
        r.reward = Math.round(500 * r.n * scale / 10) * 10;
        r.text = 'A nature magazine wants variety: have ' + r.n + ' different kinds of animal at once.';
      } else if (kind === 'gold') {
        const gold = [];
        for (const t of st.tanks) for (const f of t.fish) if (f.gold) gold.push(f);
        const f = pick(gold);
        r.s = f.s; r.n = 1; r.gold = true; r.buyer = 'A rich collector';
        r.reward = Math.round(facts(find(f.s)).price * 12 / 10) * 10 + 2000;
        r.text = 'A rich collector would pay a fortune for a ✨ golden ' + find(f.s).name + '.';
      }
      return r;
    },

    fillRequests() {
      const st = this.state;
      let tries = 0;
      while (st.requests.length < 3 && tries++ < 20) {
        const r = this.makeRequest();
        if (r && !st.requests.some((x) => x.kind === r.kind && x.s === r.s)) st.requests.push(r);
      }
    },

    /** Animals you could send for a sell request. */
    forSale(r) {
      const out = [];
      for (const t of this.state.tanks) for (const f of t.fish) if (f.s === r.s && !!f.gold === !!r.gold) out.push([t, f]);
      // Keep golden ones unless asked for, and grown-ups go first.
      return out.sort((a, b) => (a[1].grow || 1) - (b[1].grow || 1));
    },

    requestDone(r) {
      const st = this.state;
      if (r.kind === 'babies') return (st.stats.babies || 0) - r.from >= r.n;
      if (r.kind === 'shows') return (st.stats.shows || 0) - r.from >= r.n;
      if (r.kind === 'visitors') return st.stats.today >= r.n;
      if (r.kind === 'rating') return this.rating && this.rating.rating >= r.n - 0.001;
      if (r.kind === 'species') return this.rating && this.rating.species >= r.n;
      if (r.kind === 'theme') return st.tanks.some((t) => new Set(t.fish.map((f) => f.s).filter((id) => { const s = find(id); return s && facts(s).home.n === r.planet; })).size >= r.n);
      return false;
    },

    payRequest(r) {
      const st = this.state;
      st.requests = st.requests.filter((x) => x !== r);
      st.money += r.reward;
      st.stats.requests = (st.stats.requests || 0) + 1;
      this.toast('📋 Request done: ' + r.text.split(':')[0].split('.')[0] + '!  +' + money(r.reward));
      if (this.addXP) this.addXP(r.xp);
      if (this.coin) this.coin();
      if (this.pop && this.walk) this.pop(this.walk.pos.clone().setY(this.walk.pos.y + 2.2), '+' + money(r.reward), 'is-big');
      this.fillRequests();
      this.refreshTools();
    },

    checkRequests() {
      for (const r of this.state.requests.slice()) if (r.kind !== 'sell' && r.kind !== 'gold' && this.requestDone(r)) this.payRequest(r);
    },

    sendRequest(r) {
      const have = this.forSale(r);
      if (have.length < r.n) { this.toast('You need ' + r.n + ' ' + find(r.s).name + (r.gold ? ' (golden)' : '') + ' - you have ' + have.length + '. Order from NASA or breed them.'); return; }
      for (const [t, f] of have.slice(0, r.n)) { t.fish = t.fish.filter((x) => x !== f); this.removeFishView(t, f); }
      this.payRequest(r);
      this.refreshPanel();
      this.openRequests();
    },

    openRequests() {
      const st = this.state;
      this.fillRequests();
      let html = '<h2>📋 Requests</h2><p class="ty-sub">Jobs from other aquariums, scientists and TV. New ones come every day. Done: ' + (st.stats.requests || 0) + '.</p><div class="ty-reqs">';
      for (const r of st.requests) {
        let extra = '';
        if (r.kind === 'sell' || r.kind === 'gold') {
          const have = this.forSale(r).length;
          extra = '<button class="ty-btn' + (have >= r.n ? ' ty-btn--buy' : '') + '" data-send="' + r.id + '"' + (have >= r.n ? '' : ' disabled') + '>📦 Send (' + have + ' / ' + r.n + ')</button>'
            + (have < r.n && r.kind === 'sell' ? '<button class="ty-btn" data-shop="' + r.id + '">🚀 Order from NASA</button>' : '');
        } else {
          let prog = '';
          if (r.kind === 'babies') prog = ((st.stats.babies || 0) - r.from) + ' / ' + r.n;
          if (r.kind === 'shows') prog = ((st.stats.shows || 0) - r.from) + ' / ' + r.n;
          if (r.kind === 'visitors') prog = st.stats.today + ' / ' + r.n + ' today';
          if (r.kind === 'species' && this.rating) prog = this.rating.species + ' / ' + r.n;
          if (r.kind === 'rating' && this.rating) prog = this.rating.rating.toFixed(1) + ' / ' + r.n + ' ★';
          if (prog) extra = '<span class="ty-reqprog">' + prog + '</span>';
        }
        html += '<div class="ty-req"><div><b>' + esc(r.text) + '</b><small>⏳ ' + r.days + ' day' + (r.days > 1 ? 's' : '') + ' left · reward ' + money(r.reward) + ' + ' + r.xp + ' XP</small></div><div class="ty-buttons">' + extra + '</div></div>';
      }
      html += '</div><div class="ty-buttons"><button class="ty-btn" id="tyReroll">🔄 New requests ($500)</button></div>';
      const box = this.openModal(html);
      for (const b of box.querySelectorAll('[data-send]')) b.onclick = () => { const r = st.requests.find((x) => x.id === +b.dataset.send); if (r) this.sendRequest(r); };
      for (const b of box.querySelectorAll('[data-shop]')) b.onclick = () => {
        const r = st.requests.find((x) => x.id === +b.dataset.shop);
        this.openShop();
        if (r && this.shop) { this.shop.q = find(r.s).name.toLowerCase(); const q = this.el.modalbox.querySelector('input[type=search], #tyShopQ, .ty-search'); if (q) q.value = find(r.s).name; this.renderShop(); }
      };
      box.querySelector('#tyReroll').onclick = () => {
        if (!this.spend(500)) return;
        st.requests = [];
        this.fillRequests();
        this.openRequests();
      };
    },

    // --- Galactic Aquarium Awards ----------------------------------------------

    myScore() {
      const st = this.state;
      const ap = this.appeal();
      const planets = this.planetsShown ? this.planetsShown() : 1;
      return Math.round(ap.rating * 25 + ap.species * 3 + planets * 10 + ap.gold * 15 + st.week.babies * 3 + ((st.stats.shows || 0) - (st.week.showsFrom || 0)) * 6 + (st.level || 1) * 2 + Object.keys(st.dex).length);
    },

    standings() {
      const wk = this.state.trophies.length;
      const list = RIVALS.map((r) => ({ name: r.name, score: r.start + r.grow * wk }));
      list.push({ name: this.state.name, score: this.myScore(), me: true });
      return list.sort((a, b) => b.score - a.score);
    },

    awards() {
      const st = this.state;
      const table = this.standings();
      const place = table.findIndex((x) => x.me) + 1;
      const wk = st.trophies.length + 1;
      const prize = [0, 15000 + wk * 3000, 7000 + wk * 1500, 3000 + wk * 700, 1000, 500][place];
      const cup = ['', '🥇', '🥈', '🥉', '🎗️', '🎗️'][place];
      st.trophies.push({ week: wk, place, day: st.day });
      st.money += prize;
      st.week = { babies: 0, showsFrom: st.stats.shows || 0, start: st.day };
      if (this.addXP) this.addXP([0, 200, 120, 80, 40, 20][place]);
      if (place === 1 && this.confetti) this.confetti();
      if (this.fanfare) this.fanfare();
      this.openAwards('<div class="ty-award"><div class="ty-award__cup">' + cup + '</div><b>Galactic Aquarium Awards, week ' + wk + '</b><span>You came ' + ['', '1st', '2nd', '3rd', '4th', '5th'][place] + '! Prize: ' + money(prize) + '</span></div>', table);
    },

    openAwards(head, table) {
      const st = this.state;
      table = table || this.standings();
      const next = 7 - (st.day - st.week.start);
      const cups = st.trophies.map((t) => ['', '🥇', '🥈', '🥉', '🎗️', '🎗️'][t.place]).join(' ');
      let html = '<h2>🏅 Galactic Aquarium Awards</h2>' + (head || '')
        + '<p class="ty-sub">Every 7 days the judges score every aquarium in the galaxy. The rivals get better every week, so keep growing! Next awards in ' + Math.max(1, next) + ' day' + (next === 1 ? '' : 's') + '.</p>'
        + '<table class="ty-table">' + table.map((x, i) => '<tr class="' + (x.me ? 'is-done' : '') + '"><td>' + (i + 1) + '. ' + esc(x.name) + (x.me ? ' (you)' : '') + '</td><td>' + x.score + ' pts</td></tr>').join('') + '</table>'
        + '<p class="ty-sub">Points come from your star rating, how many kinds and planets you show, golden fish, babies and feeding shows this week, your level and your Fishdex.</p>'
        + '<h4>Your trophies</h4><div class="ty-trophies">' + (cups || '<span class="ty-sub">None yet - win one!</span>') + '</div>';
      this.openModal(html);
    },

    // --- Buttons -----------------------------------------------------------------

    refreshTools() {
      base.refreshTools.call(this);
      if (!this.ui || !this.el || !this.el.tools) return;
      const box = this.el.tools;
      const st = this.state;
      const ready = (st.requests || []).filter((r) => (r.kind === 'sell' || r.kind === 'gold') && this.forSale(r).length >= r.n).length;
      const add = (icon, label, fn, before) => {
        const b = document.createElement('button');
        b.className = 'ty-tool';
        b.innerHTML = '<span>' + icon + '</span>' + label;
        b.addEventListener('click', () => { this.game.audio.click(); fn(); });
        box.insertBefore(b, before || null);
      };
      const last = box.lastElementChild;      // "Whole hall" stays at the bottom
      add('📋', 'Requests' + (ready ? ' <em class="ty-dot">' + ready + '</em>' : ''), () => this.openRequests(), last);
      add('📖', 'Fishdex', () => this.openDex(), last);
      add('🏅', 'Awards', () => this.openAwards(), last);
    },

    refreshPanel() {
      base.refreshPanel.call(this);
      const t = this.selected;
      if (!t || !this.el || !this.el.panel) return;
      // Growing babies and golden fish say so under their name.
      for (const f of t.fish) {
        if (!(f.gold || (f.grow !== undefined && f.grow < 1))) continue;
        const row = this.el.panel.querySelector('[data-fish="' + f.id + '"] small');
        if (!row || row.dataset.late) continue;
        row.dataset.late = 1;
        row.innerHTML += (f.gold ? ' · ✨ golden' : '') + (f.grow < 1 ? ' · growing: ' + Math.round(f.grow * 100) + '%' : '');
      }
    }
  });

  // --- Weekly themes ------------------------------------------------------------
  //
  // Every week has a theme that changes what pays: it gives you a reason to
  // rearrange, breed, or go shopping on another planet.

  const THEMES = [
    { id: 'shark', icon: '🦈', name: 'Shark Week', blurb: 'Hunters draw huge crowds this week: every hunter counts triple for your rating.' },
    { id: 'glow', icon: '🌟', name: 'Glow Week', blurb: 'Everyone wants to see glowing animals: glowing fish count triple.' },
    { id: 'babies', icon: '🐣', name: 'Baby Boom', blurb: 'Fish have babies twice as often, and golden babies are twice as likely.' },
    { id: 'sale', icon: '🏷️', name: 'NASA Sale', blurb: 'Every fish from NASA is 30% off this week.' },
    { id: 'planet', icon: '🪐', name: 'Planet Week', blurb: '' },
    { id: 'holiday', icon: '🎉', name: 'School Holidays', blurb: 'Families everywhere: 40% more visitors come.' },
    { id: 'giants', icon: '🐋', name: 'Giants Week', blurb: 'Big animals are the star: every animal over 3 m long counts double.' }
  ];

  const base2 = { start: T.start, appeal: T.appeal, breed: T.breed, order: T.order, awards: T.awards, openAwards: T.openAwards, refreshTop: T.refreshTop, rebuildHall: T.rebuildHall };

  Object.assign(T, {
    start(game, world) {
      base2.start.call(this, game, world);
      if (!this.state.theme) this.newTheme(true);
      this.themeBanner();
    },

    newTheme(quiet) {
      const st = this.state;
      const choices = THEMES.filter((x) => !st.theme || x.id !== st.theme.id);
      const th = pick(choices);
      st.theme = { id: th.id };
      if (th.id === 'planet') {
        const p = pick(PLANETS.filter((x) => x.n !== 3 && catalogue().some((s) => facts(s).home.n === x.n)));
        st.theme.planet = p.n;
      }
      if (!quiet) this.toast('📅 New week! ' + this.themeText());
      this.themeBanner();
    },

    theme() { const th = this.state && this.state.theme; return th ? Object.assign({}, THEMES.find((x) => x.id === th.id), th) : null; },

    themeText() {
      const th = this.theme();
      if (!th) return '';
      if (th.id === 'planet') {
        const p = PLANETS.find((x) => x.n === th.planet) || PLANETS[0];
        return th.icon + ' ' + p.name + ' Week: animals from ' + p.name + ' count double, and their rockets are 30% off.';
      }
      return th.icon + ' ' + th.name + ': ' + th.blurb;
    },

    themeBanner() {
      if (!this.ui) return;
      let b = this.ui.querySelector('.ty-theme');
      if (!b) { b = document.createElement('div'); b.className = 'ty-theme'; this.ui.appendChild(b); b.onclick = () => this.openAwards(); }
      b.textContent = this.themeText();
    },

    appeal() {
      const a = base2.appeal.call(this);
      const th = this.theme();
      if (!th) return a;
      let extra = 0;
      for (const t of this.state.tanks) for (const f of t.fish) {
        const s = find(f.s);
        if (!s) continue;
        const fa = facts(s);
        const worth = 4 + Math.sqrt(fa.price) * 0.7;
        if (th.id === 'shark' && fa.fierce) extra += worth * 2;
        if (th.id === 'glow' && s.glow > 0.35) extra += worth * 2;
        if (th.id === 'giants' && fa.L > 3) extra += worth;
        if (th.id === 'planet' && fa.home.n === th.planet) extra += worth + 6;
      }
      if (th.id === 'holiday') extra += a.appeal * 0.4;
      if (extra) {
        const before = a.appeal;
        a.appeal += extra;
        a.rating = Math.min(5, a.rating + Math.log10(a.appeal / Math.max(1, before)) * 2.2);
      }
      return a;
    },

    breed() {
      base2.breed.call(this);
      const th = this.theme();
      if (th && th.id === 'babies') base2.breed.call(this);
    },

    order(s, t) {
      const had = this.state.money, n = this.state.orders.length;
      base2.order.call(this, s, t);
      const th = this.theme();
      if (!th || this.state.orders.length === n || this.state.infinite) return;
      if (th.id === 'sale' || (th.id === 'planet' && facts(s).home.n === th.planet)) {
        const back = Math.round((had - this.state.money) * 0.3);
        this.state.money += back;
        this.toast('🏷️ ' + th.name.replace('Planet Week', 'Planet Week sale') + ': you saved ' + money(back) + '!');
        this.refresh();
      }
    },

    awards() {
      base2.awards.call(this);
      this.newTheme();
      this.rebuildHall();
    },

    openAwards(head, table) {
      base2.openAwards.call(this, head, table);
      const box = this.el && this.el.modalbox;
      if (box && this.state.theme) {
        const p = document.createElement('p');
        p.className = 'ty-themebox';
        p.textContent = 'This week: ' + this.themeText();
        box.insertBefore(p, box.children[1] || null);
      }
    },

    // --- The trophy case, outside by the entrance ---------------------------------

    rebuildHall() {
      base2.rebuildHall.call(this);
      const half = this.halfSize();
      const g = new THREE.Group();
      const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.5 }, o || {}));
      const wood = M(0x5a3a22), glass = new THREE.MeshStandardMaterial({ color: 0xd8f2ff, transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false });
      const W = 4.2, D = 1.1;
      const baseBox = new THREE.Mesh(new THREE.BoxGeometry(W, 1, D), wood); baseBox.position.y = 0.5; g.add(baseBox);
      const top = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, D), wood); top.position.y = 2.66; g.add(top);
      const shell = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 1.6, D - 0.1), glass); shell.position.y = 1.8; g.add(shell);
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(W - 0.2, 0.05, D - 0.2), M(0xeeeeee)); shelf.position.y = 1.85; g.add(shelf);
      const colors = [0, 0xffc93c, 0xd7dde4, 0xcd7f32, 0x3a9ad9, 0x3a9ad9];
      const cups = (this.state.trophies || []).slice(-12);
      cups.forEach((tr, i) => {
        const c = new THREE.Group();
        const mat = M(colors[tr.place] || 0x3a9ad9, { metalness: 0.8, roughness: 0.25, emissive: colors[tr.place] || 0, emissiveIntensity: 0.15 });
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.06, 12), mat); c.add(foot);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 8), mat); stem.position.y = 0.1; c.add(stem);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.05, 0.18, 14, 1, true), mat); bowl.position.y = 0.26; c.add(bowl);
        for (const side of [1, -1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12), mat); h.position.set(side * 0.14, 0.27, 0); h.rotation.y = Math.PI / 2; c.add(h); }
        const s = tr.place === 1 ? 1.5 : tr.place <= 3 ? 1.15 : 0.85;
        c.scale.setScalar(s);
        const row = i < 6 ? 0 : 1;
        c.position.set(-W / 2 + 0.4 + (i % 6) * 0.68, row ? 1.9 : 1.03, 0);
        g.add(c);
      });
      // A sign on top.
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 48;
      const x = cv.getContext('2d'); x.fillStyle = '#1b2a3a'; x.fillRect(0, 0, 256, 48); x.fillStyle = '#ffd34d'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('🏆 Trophies: ' + cups.length, 128, 25);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.45), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
      sign.position.set(0, 3.0, 0);
      g.add(sign);
      const back = sign.clone(); back.rotation.y = Math.PI; g.add(back);
      g.position.set(5.5, 0, half.z + 4);
      g.rotation.y = -0.35;
      this.hall.add(g);
      this.trophyCase = g;
    }
  });
})(window.SL);
