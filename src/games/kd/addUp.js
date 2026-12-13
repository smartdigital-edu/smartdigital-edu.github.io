/**
 * Add Them Up – ported from the original Kiddora site (startAddThemUp / renderAddUpSet).
 * 5 sets × 4 sums (totals up to 10, all different in a set): tap fruit to count, drag the answer tiles into the boxes.
 */
import { el, clear } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { WORDS, say, header, backBtn, makeDraggable, finishGame } from './n123kit.js';

const PAIRS = [];
for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) if (a + b <= 10) PAIRS.push([a, b]);
const FRUITS = ['🍎', '🍊', '🍓', '🍐', '🍇', '🍒', '🥝', '🍋', '🍑', '🫐'];

function buildSets() {
  const pool = shuffle(PAIRS); const used = new Set(); const sets = [];
  for (let s = 0; s < 5; s++) {
    const set = []; const totals = new Set();
    for (const src of [pool, shuffle(PAIRS)]) {
      for (const pair of src) {
        const key = pair.join('+'); const total = pair[0] + pair[1];
        if (used.has(key) || totals.has(total)) continue;
        set.push(pair); used.add(key); totals.add(total);
        if (set.length === 4) break;
      }
      if (set.length === 4) break;
    }
    sets.push(shuffle(set));
  }
  return sets;
}

export default function addUp(root, _config, api) {
  const ms = api.lang === 'ms';
  const words = WORDS[ms ? 'ms' : 'en'];
  const t = ms ? {
    title: 'Tambah Semuanya! ➕', ins: 'Kira semua objek. Tarik nombor yang betul ke dalam setiap kotak jawapan.', correct: 'Betul!', wrong: 'Cuba lagi.',
    fill: 'Isi semua 4 kotak jawapan.', done: (s) => `Hebat! Skor anda ${s}/100 🎉`,
  } : {
    title: 'Add Them Up! ➕', ins: 'Count all the objects. Drag the correct number into each answer box.', correct: 'Correct!', wrong: 'Try again.',
    fill: 'Fill all 4 answer boxes.', done: (s) => `Great job! Your score is ${s}/100 🎉`,
  };
  const sets = buildSets();
  let setIndex = 0, score = 0, answered = {}, advancing = false, alive = true;
  const missed = new Set();
  const items = [];
  const cleaners = [];

  const h = header(t.title);
  const questions = el('div.addup-questions');
  const bank = el('div.addup-answer-bank');
  const status = el('div.addup-status', { role: 'status', 'aria-live': 'polite' });
  root.append(el('div.kd.kd-addup', {}, h.title, h.pill,
    el('div.addup-board', {}, el('p.addup-instruction', t.ins), questions, bank, status),
    backBtn(api, () => { alive = false; cleaners.forEach((c) => c()); api.navigate(api.back); })));

  function render() {
    answered = {}; advancing = false; missed.clear();
    const set = sets[setIndex];
    h.progress.textContent = `Set ${setIndex + 1} / 5`;
    h.score.textContent = score;
    status.textContent = t.fill;
    cleaners.splice(0).forEach((c) => c());
    clear(questions).append(...set.map(([a, b], i) => {
      const fruit = FRUITS[(setIndex * 4 + i) % FRUITS.length];
      let counted = 0;
      const obj = () => {
        const o = el('span.addup-object', { role: 'img', 'aria-label': fruit }, fruit);
        o.onclick = () => {
          if (o.classList.contains('counted')) return;
          o.classList.add('counted');
          counted = (counted % (a + b)) + 1;
          say(api, words[counted] || String(counted), 0.55);
          setTimeout(() => o.classList.remove('counted'), 260);
        };
        return o;
      };
      return el('div.addup-row', { 'data-q': i },
        el('div.addup-object-box', {}, ...Array.from({ length: a }, obj)),
        el('div.addup-symbol', { 'aria-hidden': 'true' }, '+'),
        el('div.addup-object-box', {}, ...Array.from({ length: b }, obj)),
        el('div.addup-symbol', { 'aria-hidden': 'true' }, '='),
        el('div.addup-answer-zone', { 'data-q': i, 'data-answer': a + b, 'aria-label': `${a} + ${b}` }));
    }));
    clear(bank).append(...shuffle(set.map(([a, b]) => a + b)).map((n) => {
      const tile = el('div.addup-answer-tile', { 'data-value': n, role: 'button', 'aria-label': String(n) }, String(n));
      cleaners.push(makeDraggable(tile, {
        selector: '.addup-answer-zone', floatClass: 'n123-floating tile', floatText: String(n),
        canStart: () => !tile.classList.contains('used') && !advancing,
        onDrop: (zone) => drop(tile, zone),
      }));
      return tile;
    }));
  }
  function drop(tile, zone) {
    if (zone.classList.contains('correct') || tile.classList.contains('used')) return;
    const val = +tile.dataset.value, ans = +zone.dataset.answer, q = +zone.dataset.q;
    if (val !== ans) {
      missed.add(q);
      zone.classList.add('wrong');
      status.textContent = t.wrong;
      say(api, t.wrong, 0.7);
      setTimeout(() => zone.classList.remove('wrong'), 500);
      return;
    }
    zone.textContent = val;
    zone.classList.remove('wrong'); zone.classList.add('correct');
    tile.classList.add('used');
    answered[q] = val;
    score += 5;
    h.score.textContent = score;
    items.push({ q: zone.getAttribute('aria-label'), a: String(val), ok: !missed.has(q) });
    say(api, `${val}. ${t.correct}`, 0.62);
    if (Object.keys(answered).length === 4) {
      advancing = true;
      status.textContent = t.correct;
      setTimeout(() => {
        if (!alive || !root.isConnected) return;
        if (setIndex < 4) { setIndex++; render(); }
        else { cleaners.forEach((c) => c()); finishGame(api, t.done(score), { correct: items.filter((x) => x.ok).length, total: items.length, items }); }
      }, 900);
    }
  }
  render();
}
