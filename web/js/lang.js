/*
 * Portuguese and Spanish.
 *
 * The game itself stays in English. This sits between it and the screen: every
 * bit of text that lands on the page, or is painted on a sign, is looked up in
 * lang-words.js / lang-fish.js and swapped on the way past. Text that is not in
 * the lists is left alone, so a missing line shows in English, never breaks.
 */
(function (SL) {
  'use strict';

  const KEY = 'rustjaw.lang';
  const LANGS = [['en', 'English'], ['pt', 'Português'], ['es', 'Español']];
  const col = { pt: 1, es: 2 };

  function pick() {
    const asked = /[?&]lang=(en|pt|es)\b/.exec(location.search);
    if (asked) return asked[1];
    try { const kept = localStorage.getItem(KEY); if (kept === 'en' || col[kept]) return kept; } catch (e) { /* private window */ }
    for (const l of navigator.languages || [navigator.language || 'en']) {
      const two = String(l).slice(0, 2).toLowerCase();
      if (two === 'en' || col[two]) return two;
    }
    return 'en';
  }

  const exact = new Map(), lower = new Map();
  let templates = [], notes = new Map(), cache = new Map();
  const squash = (s) => s.replace(/[\s\u00a0]+/g, ' ').trim();
  /** Descriptions are long, so they are filed under a number made from them. */
  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };

  function load() {
    const rows = (SL.LangWords + '\n' + SL.LangNames).split('\n').map((l) => l.split('|')).filter((r) => r.length === 3);
    // A line that starts with a picture is also known without it.
    const pic = /^[^\p{L}\p{N}\p{P}$+<>=]+/u;
    for (const r of rows.slice()) if (pic.test(r[0])) rows.push(r.map((t) => t.replace(pic, '')));
    for (const row of rows) {
      if (row[0].indexOf('{}') < 0) {
        if (!exact.has(row[0])) exact.set(row[0], row);
        const l = row[0].toLowerCase();
        if (!lower.has(l)) lower.set(l, row);
      } else {
        const bits = row[0].split('{}');
        templates.push({
          row, size: bits.join('').length,
          hint: bits.slice().sort((a, b) => b.length - a.length)[0],
          re: new RegExp('^' + bits.map((b) => b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)') + '$')
        });
      }
    }
    templates.sort((a, b) => b.size - a.size);
    for (const line of SL.LangNotes.split('\n')) {
      const row = line.split('|');
      if (row.length === 3) notes.set(row[0], row);
    }
  }

  const letters = /\p{L}{2}/u;
  const matchCase = (from, to) => {
    if (from.length > 1 && from === from.toUpperCase() && from !== from.toLowerCase()) return to.toUpperCase();
    if (/^[a-z]/.test(from)) return to.charAt(0).toLowerCase() + to.slice(1);
    return /^[A-Z]/.test(from) ? to.charAt(0).toUpperCase() + to.slice(1) : to;
  };

  /** One trimmed string in, its translation out - or null if it is not known. */
  function look(s, deep) {
    if (!letters.test(s)) return s;
    const c = col[Lang.now];
    let hit = exact.get(s);
    if (hit) return hit[c];
    if (s.length > 40 && (hit = notes.get(hash(s)))) return hit[c];
    if ((hit = lower.get(s.toLowerCase()))) return matchCase(s, hit[c]);
    if (deep > 5) return null;

    // A whole-line template must own every " · " in the line and any picture at
    // its front; otherwise it would swallow its neighbours untranslated.
    const dots = s.indexOf(' · ') >= 0;
    const lead = /^[^\p{L}\p{N}\p{P}$+<>=]+/u.exec(s);
    for (const t of templates) {
      if (s.length <= t.size || s.indexOf(t.hint) < 0) continue;
      if (dots && t.row[0].indexOf(' · ') < 0) continue;
      if (lead && !t.row[0].startsWith(lead[0].trim())) continue;
      const m = t.re.exec(s);
      if (!m) continue;
      let n = 0;
      return t.row[c].replace(/\{(\d?)\}/g, (_, which) => {
        const part = m[which ? +which : ++n] || '';
        if (which) n = Math.max(n, +which);
        const done = look(part, deep + 1);
        return done === null ? part : done;
      });
    }

    if (lead && !dots) {
      const done = look(s.slice(lead[0].length), deep + 1);
      return done === null ? null : lead[0] + done;
    }

    // A phone says "tap" and has buttons where a computer says "click" and [E].
    if (/\b[Tt]ap\b|‹/.test(s)) {
      const back = look(s.replace(/‹USE›/g, '[E]').replace(/‹ROPE›/g, '[T]').replace(/\bTap\b/g, 'Click').replace(/\btap\b/g, 'click'), deep + 1);
      if (back !== null) {
        return back.replace(/\[E\]/g, '‹USE›').replace(/\[T\]/g, '‹ROPE›')
          .replace(/Clique/g, 'Toque').replace(/clique/g, 'toque').replace(/Haz clic( en)?/g, 'Toca').replace(/haz clic( en)?/g, 'toca');
      }
    }

    // Lists and joined-up lines: each part on its own.
    for (const gap of [' · ', '\n', ' — ', ' - ', ': ', '. ', ', ', ' + ', ' and ', ' (', ' / ']) {
      if (s.indexOf(gap) < 0) continue;
      let any = false;
      const out = s.split(gap).map((part) => {
        const done = part && look(part, deep + 1);
        if (done && done !== part) any = true;
        return done || part;
      });
      if (any) return out.join(gap === ' and ' ? (Lang.now === 'pt' ? ' e ' : ' y ') : gap);
    }

    // "🐟 Fish", "12 titanium", "Reef Tank 3", "Food!" - the word in the middle.
    const m = /^([^\p{L}]*)(.*?)([^\p{L}]*)$/su.exec(s);
    if (m && (m[1] || m[3]) && m[2]) {
      if (m[1] && m[3]) {
        const tail = look(m[2] + m[3], deep + 1);
        if (tail !== null) return m[1] + tail;
      }
      const done = look(m[2], deep + 1);
      if (done !== null) return m[1] + done + m[3];
    }
    // "A Glimmerfin", "the Kraken", "Glimmerfins"
    const art = /^(?:an?|the) (.+)$/i.exec(s);
    if (art) { const done = look(art[1], deep + 1); if (done !== null) return done; }
    return null;
  }

  function tr(text) {
    if (Lang.now === 'en' || !text) return text;
    const s = String(text);
    const kept = cache.get(s);
    if (kept !== undefined) return kept;
    let out = s;
    const core = squash(s);
    if (letters.test(core)) {
      const done = look(core, 0);
      if (done !== null && done !== core) out = /^[\s\u00a0]*/.exec(s)[0] + done + /[\s\u00a0]*$/.exec(s)[0];
      else if (done === null && Lang.missed) Lang.missed.add(core);
    }
    if (out !== s && SL.Phone && SL.Phone.on) {
      out = out.replace(/Clique/g, 'Toque').replace(/clique/g, 'toque').replace(/Haz clic( en)?/g, 'Toca').replace(/haz clic( en)?/g, 'toca');
    }
    if (cache.size > 6000) cache.clear();
    cache.set(s, out);
    return out;
  }

  // --- The page ---------------------------------------------------------------
  const ATTRS = ['placeholder', 'title', 'aria-label', 'data-note'];
  const was = new WeakMap();
  // Names the player typed stay as typed.
  const own = '#worldName, .world__name, [data-lang-skip], script, style, textarea';

  function text(node) {
    const now = node.data, mem = was.get(node);
    if (mem && mem.out === now) return;
    if (!letters.test(now) || (node.parentElement && node.parentElement.closest(own))) return;
    const out = tr(now);
    was.set(node, { en: now, out });
    if (out !== now) node.data = out;
  }
  function attrs(el) {
    let mem = was.get(el);
    for (const a of ATTRS) {
      const now = el.getAttribute(a);
      if (!now || (mem && mem[a] && mem[a].out === now)) continue;
      const out = tr(now);
      if (!mem) was.set(el, mem = {});
      mem[a] = { en: now, out };
      if (out !== now) el.setAttribute(a, out);
    }
  }
  function sweep(root) {
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1) return;
    attrs(root);
    for (const el of root.querySelectorAll('[placeholder],[title],[aria-label],[data-note]')) attrs(el);
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) text(walk.currentNode);
  }
  /** Puts the English back, ready for another language. */
  function undo() {
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const n = walk.currentNode, mem = was.get(n);
      if (mem && mem.out === n.data) n.data = mem.en;
      was.delete(n);
    }
    for (const el of document.querySelectorAll('[placeholder],[title],[aria-label],[data-note]')) {
      const mem = was.get(el);
      for (const a of ATTRS) if (mem && mem[a] && mem[a].out === el.getAttribute(a)) el.setAttribute(a, mem[a].en);
      was.delete(el);
    }
  }

  const seen = new MutationObserver((list) => {
    if (Lang.now === 'en') return;
    for (const m of list) {
      if (m.type === 'characterData') text(m.target);
      else if (m.type === 'attributes') attrs(m.target);
      else m.addedNodes.forEach(sweep);
    }
  });

  const Lang = {
    now: pick(),
    missed: null,
    tr,
    /** What an element said before it was translated. */
    english(el) {
      let out = '';
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        const n = walk.currentNode, mem = was.get(n);
        out += mem && mem.out === n.data ? mem.en : n.data;
      }
      return out;
    },
    set(to) {
      if (to === this.now || (to !== 'en' && !col[to])) return;
      undo();
      cache.clear();
      this.now = to;
      try { localStorage.setItem(KEY, to); } catch (e) { /* private window */ }
      document.documentElement.lang = to === 'pt' ? 'pt-BR' : to;
      if (to !== 'en') sweep(document.body);
      this.mark();
    },
    mark() {
      document.querySelectorAll('.lang button').forEach((b) => {
        b.classList.toggle('is-on', b.dataset.lang === this.now);
        b.setAttribute('aria-pressed', b.dataset.lang === this.now);
      });
    },
    /** The three buttons, for any menu that wants them. */
    buttons() {
      const box = document.createElement('div');
      box.className = 'lang';
      box.setAttribute('data-lang-skip', '');
      box.innerHTML = LANGS.map((l) => '<button type="button" data-lang="' + l[0] + '" lang="' + l[0] + '">' + l[1] + '</button>').join('');
      box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { e.stopPropagation(); this.set(b.dataset.lang); } });
      return box;
    }
  };
  SL.Lang = Lang;
  SL.tr = tr;
  load();

  // Signs in the world are painted, not written on the page.
  const paint = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (s, x, y, wide) {
    const out = tr(s);
    if (wide !== undefined) return paint.call(this, out, x, y, wide);
    // A longer word is squeezed to the width of its sign.
    const room = out === s ? 0 : this.canvas.width * (this.textAlign === 'center' ? 0.94 : 1) - (this.textAlign === 'center' ? 0 : x);
    return room > 0 ? paint.call(this, out, x, y, room) : paint.call(this, out, x, y);
  };
  for (const ask of ['confirm', 'alert', 'prompt']) {
    const real = window[ask];
    if (real) window[ask] = function (s, d) { return real.call(window, tr(s), d); };
  }

  document.documentElement.lang = Lang.now === 'pt' ? 'pt-BR' : Lang.now;
  seen.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  for (const at of document.querySelectorAll('[data-lang-here]')) at.appendChild(Lang.buttons());
  Lang.mark();
  if (Lang.now !== 'en') sweep(document.body);
})(window.SL);
