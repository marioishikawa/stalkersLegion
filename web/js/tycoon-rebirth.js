/**
 * Aquarium Simulator: Rebirth.
 *
 * It takes a long time: earn a lot of money in one life and reach a high
 * level. Then you can start over from an empty hall, but stronger for ever:
 *  - every rebirth makes all your income 50% bigger (x1.5, x2, x2.5 ...);
 *  - you get Rebirth Stars to spend on perks that never go away;
 *  - you keep your name, colours, Fishdex, trophies, rebirths and perks.
 * Each rebirth asks for more than the one before.
 */
(function (SL) {
  'use strict';

  const T = SL.Tycoon;
  if (!T || !T._lib) return;
  const { money } = T._lib;

  const PERKS = [
    { id: 'rich', icon: '💰', name: 'Rich start', max: 5, cost: 1, text: (n) => 'Start every new life with ' + money(10000 * n) + ' more.' },
    { id: 'fame', icon: '🎟️', name: 'Famous', max: 10, cost: 1, text: (n) => 'All income +' + (10 * n) + '% more, on top of rebirths.' },
    { id: 'rockets', icon: '🚀', name: 'Fast rockets', max: 3, cost: 1, text: (n) => 'NASA deliveries ' + (25 * n) + '% faster.' },
    { id: 'lucky', icon: '✨', name: 'Lucky eggs', max: 3, cost: 2, text: (n) => 'Golden babies +' + (3 * n) + '% more likely.' },
    { id: 'wise', icon: '🧠', name: 'Quick learner', max: 4, cost: 1, text: (n) => '+' + (25 * n) + '% XP.' },
    { id: 'builder', icon: '📐', name: 'Big start', max: 3, cost: 2, text: (n) => 'Start every life with a hall ' + n + ' size' + (n > 1 ? 's' : '') + ' bigger.' }
  ];

  const need = (n) => ({ earned: 250000 * Math.pow(2.5, n), level: 12 + n * 4 });

  const base = { start: T.start, simulate: T.simulate, addXP: T.addXP, refreshTools: T.refreshTools, refreshLevel: T.refreshLevel };

  Object.assign(T, {
    start(game, world) {
      base.start.call(this, game, world);
      const st = this.state;
      st.rebirth = st.rebirth || { n: 0, stars: 0, perks: {} };
      st.rebirth.perks = st.rebirth.perks || {};
      this.refreshLevel();
    },

    perk(id) { return (this.state && this.state.rebirth && this.state.rebirth.perks[id]) || 0; },

    /** Everything you earn is multiplied by this. */
    incomeBoost() {
      const r = this.state.rebirth || { n: 0 };
      return (1 + 0.5 * r.n) * (1 + 0.1 * this.perk('fame'));
    },

    simulate(dt) {
      const st = this.state;
      const had = st.money;
      base.simulate.call(this, dt);
      const got = st.money - had;
      const boost = this.incomeBoost();
      if (got > 0 && boost > 1 && !st.infinite) {
        const extra = got * (boost - 1);
        st.money += extra;
        st.stats.earned += extra;
      }
      const fast = this.perk('rockets');
      if (fast) for (const o of st.orders) o.eta -= dt * 0.25 * fast;
    },

    addXP(n, pos) {
      const w = this.perk('wise');
      base.addXP.call(this, w ? Math.round(n * (1 + 0.25 * w)) : n, pos);
    },

    refreshLevel() {
      base.refreshLevel.call(this);
      if (!this.el || !this.el.level || !this.state.rebirth) return;
      const r = this.state.rebirth;
      if (!r.n) return;
      const b = this.el.level.querySelector('b');
      b.innerHTML = 'Lv ' + this.state.level + ' <span class="ty-rb">🔁' + r.n + '</span>';
      this.el.level.title += ' · Rebirth ' + r.n + ': income x' + this.incomeBoost().toFixed(1);
    },

    rebirthReady() {
      const st = this.state, q = need(st.rebirth.n);
      return { q, earned: st.stats.earned, level: st.level, ok: st.stats.earned >= q.earned && st.level >= q.level };
    },

    refreshTools() {
      base.refreshTools.call(this);
      if (!this.el || !this.el.tools || !this.state.rebirth) return;
      const box = this.el.tools;
      const ok = this.rebirthReady().ok;
      const b = document.createElement('button');
      b.className = 'ty-tool' + (ok ? ' ty-tool--glow' : '');
      b.innerHTML = '<span>🔁</span>Rebirth' + (ok ? ' <em class="ty-dot">!</em>' : '') + (this.state.rebirth.stars ? ' <em class="ty-star">⭐' + this.state.rebirth.stars + '</em>' : '');
      b.addEventListener('click', () => { this.game.audio.click(); this.openRebirth(); });
      box.insertBefore(b, box.lastElementChild);
    },

    openRebirth() {
      const st = this.state, r = st.rebirth, R = this.rebirthReady();
      const bar = (v, max) => '<div class="ty-bar"><i style="width:' + Math.min(100, Math.round(100 * v / max)) + '%"></i></div>';
      const nextBoost = (1 + 0.5 * (r.n + 1)) * (1 + 0.1 * this.perk('fame'));
      const stars = 1 + Math.floor(Math.max(0, st.stats.earned - R.q.earned) / R.q.earned);
      let html = '<h2>🔁 Rebirth</h2>'
        + '<p class="ty-sub">Start again from an empty hall - but stronger, for ever. It takes a long time, so it is worth a lot.</p>'
        + '<div class="ty-rbinfo"><div><b>Rebirths:</b> ' + r.n + ' · <b>Income:</b> x' + this.incomeBoost().toFixed(1) + ' · <b>Rebirth Stars:</b> ⭐' + r.stars + '</div></div>'
        + '<h4>To be reborn (rebirth ' + (r.n + 1) + ')</h4>'
        + '<div class="ty-rbneed"><span>💵 Earn ' + money(R.q.earned) + ' in this life</span><small>' + money(R.earned) + '</small>' + bar(R.earned, R.q.earned) + '</div>'
        + '<div class="ty-rbneed"><span>⭐ Reach level ' + R.q.level + '</span><small>level ' + R.level + '</small>' + bar(R.level, R.q.level) + '</div>'
        + '<div class="ty-rbgrid"><div><h4>You get</h4><ul><li>Income x' + nextBoost.toFixed(1) + ' for ever</li><li>⭐' + stars + ' Rebirth Star' + (stars > 1 ? 's' : '') + ' (more if you earn extra)</li><li>A fresh start with your perks</li></ul></div>'
        + '<div><h4>You keep</h4><ul><li>Name and colours</li><li>📖 Fishdex</li><li>🏆 Trophies</li><li>Rebirths and perks</li></ul></div>'
        + '<div><h4>You lose</h4><ul><li>Money, tanks and fish</li><li>Floors, expansions, buildings</li><li>Staff, goals, level</li></ul></div></div>'
        + '<div class="ty-buttons"><button class="ty-btn' + (R.ok ? ' ty-btn--buy' : '') + '" id="tyRebirth"' + (R.ok ? '' : ' disabled') + '>' + (R.ok ? '🔁 Rebirth now!' : '🔒 Not yet') + '</button></div>'
        + '<h4>Perks <small>(spend Rebirth Stars - they last for ever)</small></h4><div class="ty-perks">'
        + PERKS.map((p) => {
          const n = this.perk(p.id), full = n >= p.max;
          return '<div class="ty-perk"><b>' + p.icon + ' ' + p.name + ' <small>' + n + ' / ' + p.max + '</small></b><span>' + p.text(Math.max(1, n + (full ? 0 : 1))) + '</span>'
            + '<button class="ty-btn' + (!full && r.stars >= p.cost ? ' ty-btn--buy' : '') + '" data-perk="' + p.id + '"' + (full || r.stars < p.cost ? ' disabled' : '') + '>' + (full ? 'Max' : '⭐' + p.cost) + '</button></div>';
        }).join('') + '</div>';
      const box = this.openModal(html);
      for (const b of box.querySelectorAll('[data-perk]')) b.onclick = () => this.buyPerk(b.dataset.perk);
      const go = box.querySelector('#tyRebirth');
      if (R.ok) go.onclick = () => {
        if (!go.dataset.sure) { go.dataset.sure = 1; go.textContent = '⚠️ Sure? Click again to rebirth'; return; }
        this.rebirth(stars);
      };
    },

    buyPerk(id) {
      const p = PERKS.find((x) => x.id === id), r = this.state.rebirth;
      if (!p || this.perk(id) >= p.max || r.stars < p.cost) return;
      r.stars -= p.cost;
      r.perks[id] = this.perk(id) + 1;
      this.toast(p.icon + ' ' + p.name + ' is now ' + r.perks[id] + ' / ' + p.max + '!');
      if (this.coin) this.coin(true);
      this.refreshLevel();
      this.refreshTools();
      this.openRebirth();
    },

    rebirth(stars) {
      const old = this.state, game = this.game, world = this.world;
      const r = { n: old.rebirth.n + 1, stars: old.rebirth.stars + stars, perks: Object.assign({}, old.rebirth.perks) };
      const st = this.fresh(world);
      Object.assign(st, {
        name: old.name, colors: old.colors, roof: old.roof, dex: old.dex, dexPaid: old.dexPaid, trophies: old.trophies,
        rebirth: r, infinite: old.infinite
      });
      st.money += 10000 * (r.perks.rich || 0);
      const grow = r.perks.builder || 0;
      st.cols += grow; st.rows += grow;
      st.stats.rebirthAt = Date.now();
      // Nothing from the old life is left flying about.
      this.rockets = []; this.holding = [];
      this.state = st;
      this.stop();
      world.tycoon = JSON.parse(JSON.stringify(st));
      this.start(game, world);
      this.toast('🔁 REBORN! Rebirth ' + r.n + ': all income is now x' + this.incomeBoost().toFixed(1) + '. You have ⭐' + r.stars + ' to spend on perks.');
      if (this.confetti) this.confetti();
      if (this.fanfare) this.fanfare();
      this.save();
    }
  });
})(window.SL);
