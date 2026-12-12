/**
 * appleFind – "Find the Letter": an apple tree with 17 lettered apples. The child finds every apple
 * with the asked letter and drags it into the basket (tapping it works too). 3–5 apples per round
 * have the letter; 5 rounds. Same tree picture, apple positions, scoring (+10 per apple) and
 * sounds as the original Kiddora site.
 *
 * Config: { letters: ['A', …, 'Z'], rounds: 5, tree, apple }
 * Result: correct = right apples, total = right apples + wrong picks.
 */
import { el, cssUrl } from '../core/ui.js';
import { shuffle } from '../core/scoring.js';
import './appleFind.css';

// Centres of the 17 apples on the tree picture, in % of its width / height (from the original site).
const SPOTS = [
  [24, 16.5], [46.7, 14.3], [81.5, 18.5],
  [36.1, 26.3], [60.8, 23.9], [16.5, 30.5], [88.7, 31.5],
  [49, 35.2], [71.3, 37.7], [22.5, 40],
  [13.4, 48.8], [41.2, 47.1], [90.4, 47.4], [59.5, 52.1],
  [27.3, 58.3], [76.9, 58.5], [47.6, 63],
];
// The basket in the picture (same box as the original site).
const BASKET = { left: 0.12, right: 0.46, top: 0.77, bottom: 0.96 };

const TEXT = {
  en: {
    bar: 'Find the Letter', round: (n, of) => `Round: ${n}/${of}`, score: (s) => `Score: ${s}`,
    ask: (l) => `Find and put letter ${l} into the basket`, great: 'Great job!', back: 'Back', listen: 'Listen again',
  },
  ms: {
    bar: 'Cari Huruf', round: (n, of) => `Pusingan: ${n}/${of}`, score: (s) => `Markah: ${s}`,
    ask: (l) => `Tolong masukkan huruf ${l} ke dalam bakul`, great: 'Hebat!', back: 'Kembali', listen: 'Dengar lagi',
  },
};

/** Letters for one round: `n` copies of the target among 17 apples, the rest other letters. */
export function roundLetters(letters, target, n, total = SPOTS.length) {
  const others = letters.filter((l) => l !== target);
  const out = Array.from({ length: n }, () => target);
  while (out.length < total) out.push(others[Math.floor(Math.random() * others.length)]);
  return shuffle(out);
}

export default function appleFind(root, config, api) {
  const T = TEXT[api.lang] || TEXT.en;
  const rounds = config.rounds || 5;
  const targets = shuffle(config.letters).slice(0, rounds);
  let round = 0;
  let score = 0;
  let right = 0;
  let wrong = 0;
  const items = [];
  let timer = null;

  const roundEl = el('span');
  const scoreEl = el('span');
  const ask = el('p.af-ask-text', { 'aria-live': 'polite' });
  const tree = el('div.af-tree', { style: { backgroundImage: `url("${config.tree}")`, '--apple': cssUrl(config.apple) } });
  const basket = el('div.af-basket', { 'aria-hidden': 'true' });
  root.append(el('div.af-game', {},
    el('div.af-bar', { role: 'status' }, el('span', {}, T.bar, ' ', el('span', { 'aria-hidden': 'true' }, '🍎')), roundEl, scoreEl),
    el('div.af-ask', {}, ask, el('button.af-say', { type: 'button', 'aria-label': T.listen, onclick: () => api.speak(ask.textContent) }, '🔊')),
    tree,
    el('div.af-foot', {}, el('button.af-back', { type: 'button', onclick: () => { clearTimeout(timer); api.navigate(api.back || '/home'); } }, `${T.back} `, el('span', { 'aria-hidden': 'true' }, '↩️')))));

  const paint = () => { roundEl.textContent = T.round(round + 1, rounds); scoreEl.textContent = T.score(score); };

  function play() {
    clearTimeout(timer);
    const target = targets[round];
    const count = 3 + Math.floor(Math.random() * 3); // 3–5 apples have the letter
    let left = count;
    let done = false;
    let wrongThisRound = 0;
    paint();
    ask.textContent = T.ask(target);
    basket.replaceChildren();
    tree.replaceChildren(basket);
    api.speak(ask.textContent);

    roundLetters(config.letters, target, count).forEach((letter, i) => {
      const apple = el('button.af-apple', {
        type: 'button', 'aria-label': letter,
        style: { left: `${SPOTS[i][0]}%`, top: `${SPOTS[i][1]}%` },
      }, letter);
      apple.addEventListener('pointerdown', (e) => grab(e, apple, letter));
      apple.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(apple, letter); } });
      tree.append(apple);
    });

    /** An apple was dropped in the basket (or tapped). */
    function pick(apple, letter) {
      if (done || apple.classList.contains('collected')) return;
      if (letter !== target) {
        wrong += 1;
        wrongThisRound += 1;
        api.sfx.matchWrong();
        apple.classList.remove('af-no'); void apple.offsetWidth; apple.classList.add('af-no');
        return;
      }
      api.sfx.matchRight();
      score += 10;
      right += 1;
      paint();
      apple.classList.add('collected');
      apple.disabled = true;
      basket.append(el('span.af-in-basket'));
      left -= 1;
      if (left === 0) finishRound();
    }

    /** Drag an apple: a copy follows the finger / mouse; let go over the basket to drop it in. */
    function grab(e, apple, letter) {
      if (done || apple.classList.contains('collected') || e.button > 0) return;
      e.preventDefault();
      try { apple.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
      api.sfx.matchGrab();
      const r = apple.getBoundingClientRect();
      const start = { x: e.clientX, y: e.clientY };
      let ghost = null;
      const overBasket = (x, y) => {
        const t = tree.getBoundingClientRect();
        const rx = (x - t.left) / t.width;
        const ry = (y - t.top) / t.height;
        return rx >= BASKET.left && rx <= BASKET.right && ry >= BASKET.top && ry <= BASKET.bottom;
      };
      const move = (ev) => {
        if (!ghost && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 6) {
          ghost = apple.cloneNode(true);
          ghost.className = 'af-apple af-drag';
          ghost.style.cssText = `width:${r.width}px;height:${r.height}px;font-size:${getComputedStyle(apple).fontSize};--apple:${getComputedStyle(tree).getPropertyValue('--apple')}`;
          document.body.append(ghost);
          apple.classList.add('af-lifted');
        }
        if (!ghost) return;
        ghost.style.left = `${ev.clientX - r.width / 2}px`;
        ghost.style.top = `${ev.clientY - r.height / 2}px`;
        tree.classList.toggle('af-drop-ready', overBasket(ev.clientX, ev.clientY));
      };
      const end = (ev) => {
        apple.removeEventListener('pointermove', move);
        apple.removeEventListener('pointerup', end);
        apple.removeEventListener('pointercancel', end);
        tree.classList.remove('af-drop-ready');
        apple.classList.remove('af-lifted');
        const dragged = !!ghost;
        ghost?.remove();
        if (ev.type === 'pointercancel') return;
        if (!dragged) { pick(apple, letter); return; } // a tap also picks the apple
        if (overBasket(ev.clientX, ev.clientY)) pick(apple, letter);
      };
      apple.addEventListener('pointermove', move);
      apple.addEventListener('pointerup', end);
      apple.addEventListener('pointercancel', end);
    }

    function finishRound() {
      done = true;
      items.push({ label: target, result: wrongThisRound ? 'retry' : 'first' });
      api.sfx.win();
      api.speak(T.great);
      tree.append(el('div.af-done', { role: 'status' }, `🌟 ${T.great} 🍎`));
      starBurst(tree);
      timer = setTimeout(() => {
        round += 1;
        if (round >= rounds) api.finish({ correct: right, total: right + wrong, items });
        else play();
      }, 2000);
    }
  }

  function starBurst(host) {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const burst = el('div.af-stars', { 'aria-hidden': 'true' });
    const colours = ['#a8e06e', '#c7a4ff', '#ff9fb6', '#f28b78', '#ffd36b', '#9fd0ff'];
    for (let i = 0; i < 22; i += 1) {
      const ang = (Math.PI * 2 * i) / 22 + Math.random() * 0.4;
      const rad = 110 + Math.random() * 140;
      burst.append(el('span.af-star', {
        style: {
          '--x': `${Math.cos(ang) * rad}px`, '--y': `${Math.sin(ang) * rad * 0.8 - 40}px`, '--fall': `${160 + Math.random() * 160}px`,
          '--rot': `${Math.random() * 720 - 360}deg`, '--size': `${18 + Math.random() * 24}px`,
          '--c': colours[i % colours.length], '--o': (0.5 + Math.random() * 0.35).toFixed(2), '--delay': `${Math.random() * 0.15}s`,
        },
      }));
    }
    host.append(burst);
    setTimeout(() => burst.remove(), 2200);
  }

  play();
}
