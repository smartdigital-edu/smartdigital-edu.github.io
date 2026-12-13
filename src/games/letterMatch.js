/**
 * letterMatch – "Match the Letters": first pick how many pages (5 / 10 / 15 / 20), then on each
 * page draw a line from a bee (lowercase letter) to the flower with the same uppercase letter.
 * Lines can be drawn either way (bee → flower or flower → bee), or tap one then the other.
 *
 * Config: { letters: ['A', …, 'Z'], pages: [5, 10, 15, 20], per: 5 }
 * Result: correct = pairs matched right first time, total = pages × per.
 */
import { el } from '../core/ui.js';
import { shuffle } from '../core/scoring.js';
import './letterMatch.css';

const NS = 'http://www.w3.org/2000/svg';
const TEXT = {
  en: {
    title: 'Match the Letters', pick: 'Select how many pages/sets you want to play:', back: 'Back', home: 'Home',
    bar: 'Match Letters', page: (n, of) => `Page: ${n}/${of}`, score: (s) => `Score: ${s}`,
    how: 'Drag a line to match the lowercase letter on the left with the uppercase letter on the right!',
    pages: (n) => `${n} pages`, great: 'Great job!',
  },
  ms: {
    title: 'Padankan Huruf', pick: 'Pilih berapa halaman/set yang anda mahu main:', back: 'Kembali', home: 'Utama',
    bar: 'Padankan Huruf', page: (n, of) => `Halaman: ${n}/${of}`, score: (s) => `Markah: ${s}`,
    how: 'Tarik garisan untuk padankan huruf kecil di kiri dengan huruf besar di kanan!',
    pages: (n) => `${n} halaman`, great: 'Bagus!',
  },
};

/** A bee holding a lowercase letter (inline SVG, no image files). */
function beeSvg(letter) {
  return `<svg viewBox="0 0 170 125" aria-hidden="true">
    <circle cx="58" cy="34" r="25" fill="#a9dcf6" stroke="#7cc3e8" stroke-width="3"/>
    <circle cx="86" cy="30" r="25" fill="#bfe6fa" stroke="#7cc3e8" stroke-width="3"/>
    <clipPath id="bb-${letter}"><ellipse cx="68" cy="80" rx="62" ry="38"/></clipPath>
    <ellipse cx="68" cy="80" rx="62" ry="38" fill="#ffd23f"/>
    <g clip-path="url(#bb-${letter})" fill="#3a2810"><rect x="22" y="30" width="12" height="100"/><rect x="44" y="30" width="12" height="100"/></g>
    <ellipse cx="68" cy="80" rx="62" ry="38" fill="none" stroke="#6b4a12" stroke-width="4.5"/>
    <circle cx="140" cy="66" r="26" fill="#ffd23f" stroke="#b07a10" stroke-width="4"/>
    <circle cx="132" cy="64" r="2.6" fill="#5a3d0a"/><circle cx="148" cy="64" r="2.6" fill="#5a3d0a"/>
    <circle cx="86" cy="88" r="34" fill="#fffdf6" stroke="#e7dfc9" stroke-width="3"/>
    <text x="86" y="89" text-anchor="middle" dominant-baseline="central" class="lm-ch">${letter}</text>
  </svg>`;
}

/** A pink flower with an uppercase letter in its yellow middle. */
function flowerSvg(letter) {
  const petals = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    return `<circle cx="${(65 + Math.cos(a) * 36).toFixed(1)}" cy="${(62 + Math.sin(a) * 36).toFixed(1)}" r="27"/>`;
  }).join('');
  return `<svg viewBox="0 0 130 130" aria-hidden="true">
    <path d="M38 104 C28 112 26 122 30 126 C38 120 44 112 46 104 Z" fill="#43a047"/>
    <g fill="#f2588f">${petals}<circle cx="65" cy="62" r="44"/></g>
    <circle cx="65" cy="62" r="35" fill="#ffe36b" stroke="#e7a82e" stroke-width="4.5"/>
    <text x="65" y="63" text-anchor="middle" dominant-baseline="central" class="lm-ch">${letter}</text>
  </svg>`;
}

export default function letterMatch(root, config, api) {
  const T = TEXT[api.lang] || TEXT.en;
  const per = config.per || 5;
  const exit = () => api.navigate(api.back || '/home');

  /* ---------- step 1: how many pages ---------- */
  function picker() {
    root.replaceChildren(el('div.lm-pick', {},
      el('h2.lm-title', { 'aria-hidden': 'true' }, T.title, ' ', el('span', '🔠')),
      el('p.lm-sub', T.pick),
      el('div.lm-options', {}, (config.pages || [5, 10, 15, 20]).map((n) => el('button.lm-opt', {
        type: 'button', 'aria-label': T.pages(n), onclick: () => { api.sfx.tap(); play(n); },
      }, String(n)))),
      el('button.lm-blue', { type: 'button', onclick: exit }, `${T.back} `, el('span', { 'aria-hidden': 'true' }, '↩️'))));
    api.speak(T.pick);
    root.querySelector('.lm-opt')?.focus({ preventScroll: true });
  }

  /* ---------- step 2: the matching pages ---------- */
  function play(pages) {
    // Enough letters for every page: go through the alphabet in random order, reshuffling as needed.
    let pool = [];
    const take = () => { if (pool.length < per) pool = pool.concat(shuffle(config.letters)); return pool.splice(0, per); };
    let page = 0;
    let score = 0;
    let firstTryTotal = 0;
    const items = [];

    const pageEl = el('span');
    const scoreEl = el('span');
    const how = el('p.lm-how', T.how);
    const area = el('div.lm-area');
    const lines = document.createElementNS(NS, 'svg');
    lines.setAttribute('class', 'lm-lines');
    lines.setAttribute('aria-hidden', 'true');
    root.replaceChildren(el('div.lm-game', {},
      el('div.lm-bar', { role: 'status' }, el('span', T.bar), pageEl, scoreEl),
      how, area,
      el('div.lm-foot', {}, el('button.lm-blue', { type: 'button', onclick: exit }, `${T.home} `, el('span', { 'aria-hidden': 'true' }, '🏠')))));

    function paintBar() {
      pageEl.textContent = T.page(page + 1, pages);
      scoreEl.textContent = T.score(score);
    }

    function nextPage() {
      const set = take();
      const wrongOnce = new Set();
      let matched = 0;
      paintBar();
      lines.replaceChildren();
      const bees = el('div.lm-col.left');
      const flowers = el('div.lm-col.right');
      shuffle(set).forEach((L) => {
        const b = el('button.lm-bee', { type: 'button', 'aria-label': L.toLowerCase(), 'data-key': L });
        b.innerHTML = beeSvg(L.toLowerCase());
        bees.append(b);
      });
      let order = shuffle(set);
      if (order.every((L, i) => bees.children[i].dataset.key === L)) order = [...order.slice(1), order[0]]; // never straight across
      order.forEach((L) => {
        const f = el('button.lm-flower', { type: 'button', 'aria-label': L, 'data-key': L });
        f.innerHTML = flowerSvg(L);
        flowers.append(f);
      });
      area.replaceChildren(lines, bees, flowers);
      if (page === 0) api.speak(T.how);

      /* line drawing */
      const anchor = (node) => {
        const a = area.getBoundingClientRect();
        const r = node.getBoundingClientRect();
        // bees: the line leaves from the right side; flowers: arrives at the left of the yellow middle
        const x = node.classList.contains('lm-bee') ? r.right - r.width * 0.06 : r.left + r.width * 0.2;
        const k = area.offsetWidth / (a.width || 1); // screen px -> area px (differs when scaled to fit)
        return { x: (x - a.left) * k, y: (r.top + r.height * 0.5 - a.top) * k };
      };
      const mkLine = (cls) => {
        const ln = document.createElementNS(NS, 'line');
        ln.setAttribute('class', cls);
        lines.append(ln);
        return ln;
      };
      const setLine = (ln, p, q) => { ln.setAttribute('x1', p.x); ln.setAttribute('y1', p.y); ln.setAttribute('x2', q.x); ln.setAttribute('y2', q.y); };

      let from = null; // the bee or flower the line starts at
      let live = null;
      let picked = null; // tap-tap fallback
      const other = (n) => (n.classList.contains('lm-bee') ? 'lm-flower' : 'lm-bee');

      function tryPair(a, b) {
        if (!a || !b || a === b || !b.classList.contains(other(a))) return false;
        const bee = a.classList.contains('lm-bee') ? a : b;
        const flower = bee === a ? b : a;
        if (bee.dataset.key !== flower.dataset.key) {
          wrongOnce.add(bee.dataset.key);
          api.sfx.matchWrong();
          [bee, flower].forEach((n) => { n.classList.remove('lm-shake'); void n.offsetWidth; n.classList.add('lm-shake'); });
          return false;
        }
        const key = bee.dataset.key;
        bee.classList.add('done'); flower.classList.add('done');
        bee.disabled = true; flower.disabled = true;
        const ln = mkLine('lm-line done');
        setLine(ln, anchor(bee), anchor(flower));
        ln._ends = [bee, flower];
        score += 1;
        matched += 1;
        const first = !wrongOnce.has(key);
        if (first) firstTryTotal += 1;
        items.push({ label: `${key.toLowerCase()}–${key}`, result: first ? 'first' : 'retry' });
        paintBar();
        api.sfx.matchRight();
        setTimeout(() => api.speak(key), 320); // say the letter just after the ding
        if (matched === set.length) pageDone();
        return true;
      }

      area.onpointerdown = (e) => {
        const n = e.target.closest('.lm-bee, .lm-flower');
        if (!n || n.disabled) return;
        e.preventDefault();
        api.sfx.matchGrab();
        from = n;
        n.classList.add('active');
        live = mkLine('lm-line live');
        const p = anchor(n);
        setLine(live, p, p);
        try { area.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
      };
      area.onpointermove = (e) => {
        if (!from || !live) return;
        const a = area.getBoundingClientRect();
        const k = area.offsetWidth / (a.width || 1);
        setLine(live, anchor(from), { x: (e.clientX - a.left) * k, y: (e.clientY - a.top) * k });
        area.querySelectorAll('.hover').forEach((x) => x.classList.remove('hover'));
        const over = document.elementFromPoint(e.clientX, e.clientY)?.closest(`.${other(from)}:not(.done)`);
        over?.classList.add('hover');
      };
      area.onpointerup = (e) => {
        if (!from) return;
        const start = from;
        from = null;
        live?.remove(); live = null;
        start.classList.remove('active');
        area.querySelectorAll('.hover').forEach((x) => x.classList.remove('hover'));
        const end = document.elementFromPoint(e.clientX, e.clientY)?.closest('.lm-bee, .lm-flower');
        if (end && end !== start && !end.disabled) { picked?.classList.remove('picked'); picked = null; tryPair(start, end); return; }
        if (end === start) { // a tap: pick it, then tap its partner
          if (picked && picked !== start && tryPair(picked, start)) { picked.classList.remove('picked'); picked = null; return; }
          if (picked && picked !== start && picked.classList.contains(other(start))) { picked.classList.remove('picked'); picked = null; return; }
          picked?.classList.remove('picked');
          picked = picked === start ? null : start;
          picked?.classList.add('picked');
        }
      };
      area.onpointercancel = () => { live?.remove(); live = null; from?.classList.remove('active'); from = null; };
      // keep finished lines attached if the window is resized
      area._relayout = () => lines.querySelectorAll('.lm-line.done').forEach((ln) => setLine(ln, anchor(ln._ends[0]), anchor(ln._ends[1])));
    }

    function pageDone() {
      api.sfx.win();
      starBurst(area);
      setTimeout(() => {
        page += 1;
        if (page >= pages) api.finish({ correct: firstTryTotal, total: pages * per, items });
        else nextPage();
      }, 1500);
    }

    nextPage();
  }

  const onResize = () => root.querySelector('.lm-area')?._relayout?.();
  window.addEventListener('resize', onResize);
  new MutationObserver((_, obs) => { if (!root.isConnected) { window.removeEventListener('resize', onResize); obs.disconnect(); } })
    .observe(document.body, { childList: true, subtree: true });

  function starBurst(host) {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const burst = el('div.lm-stars', { 'aria-hidden': 'true' });
    const colours = ['#a8e06e', '#c7a4ff', '#ff9fb6', '#f28b78', '#ffd36b', '#9fd0ff'];
    for (let i = 0; i < 22; i += 1) {
      const ang = (Math.PI * 2 * i) / 22 + Math.random() * 0.4;
      const r = 110 + Math.random() * 140;
      burst.append(el('span.lm-star', {
        style: {
          '--x': `${Math.cos(ang) * r}px`, '--y': `${Math.sin(ang) * r * 0.8 - 40}px`, '--fall': `${160 + Math.random() * 160}px`,
          '--rot': `${Math.random() * 720 - 360}deg`, '--size': `${18 + Math.random() * 24}px`,
          '--c': colours[i % colours.length], '--o': (0.5 + Math.random() * 0.35).toFixed(2), '--delay': `${Math.random() * 0.15}s`,
        },
      }));
    }
    host.append(burst);
    setTimeout(() => burst.remove(), 2200);
  }

  picker();
}
