/**
 * beePath – "Complete the ABC": A→Z laid out as a winding bee trail (6 per row, snaking
 * left→right then right→left). Some circles are empty ("?"); the child drags letter tiles from
 * the tray into them. The next empty circle in ABC order glows blue as a hint; placed letters turn
 * green. When the trail is complete the bee flies along it to the honey pot and stars pop.
 *
 * Config: { letters: ['A', …, 'Z'], rounds: 5, missing: 12 }
 * Result: correct = letters placed right first time, total = all empty circles over all rounds.
 */
import { el } from '../core/ui.js';
import { shuffle } from '../core/scoring.js';
import { createDnD } from './dnd.js';
import './beePath.css';

const COLS = 6;
const TEXT = {
  en: {
    title: 'Complete the ABC', sub: 'Help the bee reach the hive by completing the letters from A to Z.',
    question: (n, of) => `Question ${n} / ${of}`, bubble: 'Help the bee reach the hive!',
    drag: 'Drag the letters into the empty circles', back: 'Back', yay: 'Yay! The bee reached the hive!',
    empty: 'Empty circle', tray: 'Letter tiles',
  },
  ms: {
    title: 'Lengkapkan ABC', sub: 'Bantu lebah sampai ke sarang dengan melengkapkan huruf A hingga Z.',
    question: (n, of) => `Soalan ${n} / ${of}`, bubble: 'Bantu lebah sampai ke sarang!',
    drag: 'Seret huruf ke dalam bulatan kosong', back: 'Kembali', yay: 'Yeay! Lebah sudah sampai ke sarang!',
    empty: 'Bulatan kosong', tray: 'Jubin huruf',
  },
};

/** Grid position of the i-th letter on the snaking trail. */
export function trailCell(i) {
  const row = Math.floor(i / COLS);
  const k = i % COLS;
  return { row, col: row % 2 === 0 ? k : COLS - 1 - k };
}

/** Pick which letters are hidden this round (never A – the bee starts there). */
export function pickMissing(letters, n) {
  return new Set(shuffle(letters.slice(1)).slice(0, Math.min(n, letters.length - 1)));
}

export default function beePath(root, config, api) {
  const T = TEXT[api.lang] || TEXT.en;
  const L = config.letters;
  const rounds = config.rounds || 5;
  const missingCount = config.missing || 12;
  let round = 0;
  let correct = 0;
  let total = 0;
  const items = [];
  let timer = null;

  const count = el('p.bp-count', { tabindex: '-1', 'aria-live': 'polite' });
  const head = el('div.bp-head', {},
    el('h2.bp-title', { 'aria-hidden': 'true' }, T.title, ' ', el('span', { 'aria-hidden': 'true' }, '🔤')),
    el('p.bp-sub', T.sub), count);
  const board = el('div.bp-board');
  root.append(head, board,
    el('div.bp-foot', {}, el('button.bp-back', { type: 'button', onclick: () => { clearTimeout(timer); api.navigate(api.back || '/home'); } }, `⬅ ${T.back}`)));

  function playRound() {
    clearTimeout(timer);
    const missing = pickMissing(L, missingCount);
    const firstTry = new Map([...missing].map((l) => [l, true]));
    const filled = new Set();
    count.textContent = T.question(round + 1, rounds);

    const bee = el('span.bp-bee', { 'aria-hidden': 'true' }, '🐝');
    const grid = el('div.bp-grid', { style: { '--rows': Math.ceil(L.length / COLS) } });
    const slots = new Map();
    const dnd = createDnD({
      onDrop(tile, target) {
        const want = target._data;
        const got = tile._data;
        if (filled.has(want)) return false;
        if (got !== want) {
          firstTry.set(want, false);
          api.sfx.wrong();
          target.classList.remove('bp-shake'); void target.offsetWidth; target.classList.add('bp-shake');
          return false;
        }
        filled.add(want);
        tile.classList.add('used', 'placed');
        tile.disabled = true;
        tile.setAttribute('aria-disabled', 'true');
        target.classList.remove('bp-empty', 'bp-next');
        target.classList.add('bp-done');
        target.textContent = want;
        target.setAttribute('aria-label', want);
        dnd.removeTarget(target);
        api.sfx.correct();
        api.speak(want);
        markNext();
        if (filled.size === missing.size) finishRound();
        return true;
      },
    });

    L.forEach((letter, i) => {
      const { row, col } = trailCell(i);
      const next = i + 1 < L.length ? trailCell(i + 1) : null;
      const link = !next ? '' : next.row === row ? (next.col > col ? '.link-r' : '') : '.link-d';
      const linkL = next && next.row === row && next.col < col ? el('i.bp-link.h.l') : null; // bar to the left neighbour
      const isMissing = missing.has(letter);
      const circle = el(`div.bp-circle${isMissing ? '.bp-empty' : ''}`, {
        role: isMissing ? 'button' : 'img',
        'aria-label': isMissing ? `${T.empty} (${L[i - 1]} → ?)` : letter,
        style: { '--wob': `${((i * 37) % 9) - 4}px` },
      }, isMissing ? el('span.bp-q', { 'aria-hidden': 'true' }, '?') : letter);
      if (isMissing) { dnd.target(circle, letter); slots.set(letter, circle); }
      const cell = el(`div.bp-cell${link}`, { style: { gridRow: row + 1, gridColumn: col + 1 } },
        link === '.link-r' ? el('i.bp-link.h') : null,
        linkL,
        link === '.link-d' ? el('i.bp-link.v') : null,
        circle);
      grid.append(cell);
    });

    const tray = el('div.bp-tray', { role: 'group', 'aria-label': T.tray });
    shuffle([...missing]).forEach((letter) => {
      const tile = el('button.tile.bp-tile', { type: 'button', 'aria-label': letter }, letter);
      dnd.tile(tile, letter);
      tray.append(tile);
    });

    function markNext() {
      slots.forEach((c) => c.classList.remove('bp-next'));
      const nextLetter = L.find((l) => missing.has(l) && !filled.has(l));
      if (nextLetter) slots.get(nextLetter).classList.add('bp-next');
    }

    function finishRound() {
      missing.forEach((l) => {
        total += 1;
        const ok = firstTry.get(l);
        if (ok) correct += 1;
        items.push({ label: l, result: ok ? 'first' : 'retry' });
      });
      api.sfx.win();
      api.speak(T.yay);
      flyBee(bee, grid, pot, () => {
        starBurst(board);
        timer = setTimeout(() => {
          round += 1;
          if (round >= rounds) api.finish({ correct, total, items });
          else playRound();
        }, 1600);
      });
    }

    const pot = el('span.bp-pot', { 'aria-hidden': 'true' }, '🍯');
    board.replaceChildren(
      el('div.bp-top', {}, bee, el('span.bp-bubble', T.bubble)),
      grid,
      el('p.bp-drag', T.drag),
      el('div.bp-tray-wrap', {}, tray, pot));
    markNext();
    if (round === 0) api.speak(T.bubble);
    count.focus?.({ preventScroll: true });
  }

  /** The bee flies along every circle in ABC order, then into the honey pot. */
  function flyBee(bee, grid, pot, done) {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !bee.animate) { done(); return; }
    const base = bee.getBoundingClientRect();
    const centre = (n) => { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2 - (base.left + base.width / 2), y: r.top + r.height / 2 - (base.top + base.height / 2) }; };
    const pts = [{ x: 0, y: 0 }, ...[...grid.querySelectorAll('.bp-circle')].map(centre), centre(pot)];
    const frames = pts.map((p, i) => {
      const prev = pts[Math.max(0, i - 1)];
      const flip = p.x < prev.x ? -1 : 1; // face the way it flies
      return { transform: `translate(${p.x}px, ${p.y}px) scaleX(${flip})` };
    });
    bee.classList.add('flying');
    let landed = false;
    const land = () => { if (landed) return; landed = true; pot.classList.add('bp-pop'); done(); };
    const anim = bee.animate(frames, { duration: 3200, easing: 'ease-in-out', fill: 'forwards' });
    anim.onfinish = land;
    setTimeout(land, 3700); // safety: never get stuck if the animation is paused (hidden tab, low-power mode)
  }

  /** Soft pastel stars pop out over the board. */
  function starBurst(host) {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const burst = el('div.bp-stars', { 'aria-hidden': 'true' });
    const colours = ['#a8e06e', '#c7a4ff', '#ff9fb6', '#f28b78', '#ffd36b', '#9fd0ff'];
    for (let i = 0; i < 26; i += 1) {
      const ang = (Math.PI * 2 * i) / 26 + Math.random() * 0.4;
      const r = 120 + Math.random() * 160;
      burst.append(el('span.bp-star', {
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

  playRound();
}
