/**
 * Let's Count – ported from the original Kiddora site (startLetsCount / renderCount123).
 * 10 sums up to 10: drag exactly a and b apples into the two boxes, then choose a + b.
 */
import { el, clear } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { WORDS, say, header, backBtn, makeDraggable, finishGame } from './n123kit.js';

const BANK = [[1, 1], [1, 2], [2, 1], [2, 2], [2, 3], [3, 1], [3, 2], [3, 3], [4, 1], [4, 2], [4, 3], [4, 4], [5, 1], [5, 2], [5, 3], [5, 4], [5, 5],
  [6, 1], [6, 2], [6, 3], [6, 4], [7, 1], [7, 2], [7, 3], [8, 1], [8, 2], [9, 1]].filter((x) => x[0] + x[1] <= 10);

export default function count123(root, _config, api) {
  const ms = api.lang === 'ms';
  const words = WORDS[ms ? 'ms' : 'en'];
  const t = ms ? {
    question: 'Soalan', ins: 'Seret epal ke dalam setiap kotak. Kemudian pilih jawapan!', drag: (n) => `Seret ${n} biji epal ke sini`,
    fill: 'Isi kedua-dua kotak dahulu.', reset: '↻ Susun Semula Epal', ready: 'Bagus! Sekarang pilih jawapan di bawah. ✅',
    status: (x, a, y, b) => `Kotak pertama: ${x}/${a}   •   Kotak kedua: ${y}/${b}`, exact: (a, b) => `Seret tepat ${a} biji epal dan ${b} biji epal dahulu. 🍎`,
    full: 'Kotak ini sudah penuh', choose: 'Bagus. Sekarang pilih jawapan.', dragFirst: 'Seret epal dahulu', tryAgain: 'Cuba lagi', correct: 'Betul!',
    sum: (a, b, s) => `${a} tambah ${b} sama dengan ${s}.`, done: (s) => `Syabas! Skor anda ialah ${s}/100 🎉`,
  } : {
    question: 'Question', ins: 'Drag the apples into each box. Then choose the answer!', drag: (n) => `Drag ${n} apple${n > 1 ? 's' : ''} here`,
    fill: 'Fill both boxes first.', reset: '↻ Reset Apples', ready: 'Great! Now choose the answer below. ✅',
    status: (x, a, y, b) => `First box: ${x}/${a}   •   Second box: ${y}/${b}`, exact: (a, b) => `Drag exactly ${a} apple${a > 1 ? 's' : ''} and ${b} apple${b > 1 ? 's' : ''} first. 🍎`,
    full: 'This box is full', choose: 'Great. Now choose the answer.', dragFirst: 'Drag the apples first', tryAgain: 'Try again', correct: 'Correct!',
    sum: (a, b, s) => `${a} plus ${b} equals ${s}.`, done: (s) => `Great job! Your score is ${s}/100 🎉`,
  };
  const questions = shuffle(BANK).slice(0, 10);
  let index = 0, score = 0, placed = { a: 0, b: 0 }, answered = false, alive = true, missed = false;
  const items = [];
  const cleaners = [];

  const h = header(ms ? 'Mari Mengira 🍎' : "Let's Count 🍎");
  const equation = el('div.count123-equation', { 'aria-live': 'polite' });
  const bank = el('div.count123-bank');
  const labelA = el('div.count123-drop-label'); const labelB = el('div.count123-drop-label');
  const zoneA = el('div.count123-dropzone', { 'data-zone': 'a' }, labelA);
  const zoneB = el('div.count123-dropzone', { 'data-zone': 'b' }, labelB);
  const status = el('div.count123-status', { role: 'status', 'aria-live': 'polite' });
  const answers = el('div.count123-answers');
  root.append(el('div.kd', {}, h.title, h.pill, equation, el('p.kd-n123-ins', t.ins),
    el('div.count123-workspace', {}, bank, el('div.count123-groups', {}, zoneA, zoneB), status,
      el('button.count123-reset', { type: 'button', onclick: () => reset() }, t.reset), answers),
    backBtn(api, () => { alive = false; cleaners.forEach((c) => c()); api.navigate(api.back); })));

  const zones = { a: zoneA, b: zoneB };
  function render() {
    placed = { a: 0, b: 0 }; answered = false; missed = false;
    const [a, b] = questions[index];
    h.progress.textContent = `${t.question} ${index + 1} / 10`;
    h.score.textContent = score;
    equation.textContent = `${a} + ${b} = ?`;
    labelA.textContent = t.drag(a); labelB.textContent = t.drag(b);
    status.textContent = t.fill;
    [zoneA, zoneB].forEach((z) => z.querySelectorAll('.count123-placed').forEach((x) => x.remove()));
    cleaners.splice(0).forEach((c) => c());
    clear(bank).append(...Array.from({ length: 10 }, () => {
      const ap = el('span.count123-apple', { role: 'img', 'aria-label': 'apple', tabindex: '0' }, '🍎');
      cleaners.push(makeDraggable(ap, {
        selector: '.count123-dropzone', floatText: '🍎',
        canStart: () => !ap.classList.contains('used') && !answered,
        onDrop: (zone) => drop(ap, zone.dataset.zone),
      }));
      // Keyboard: Enter puts the apple in the first box that still needs apples.
      ap.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!ap.classList.contains('used') && !answered) drop(ap, placed.a < questions[index][0] ? 'a' : 'b'); } };
      return ap;
    }));
    const sum = a + b;
    const opts = shuffle([sum, ...shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => n !== sum)).slice(0, 3)]);
    clear(answers).append(...opts.map((n) => {
      const btn = el('button.count123-answer', { type: 'button' }, String(n));
      btn.onclick = () => answer(btn, n);
      return btn;
    }));
  }
  function drop(ap, key) {
    const [a, b] = questions[index];
    const limit = key === 'a' ? a : b;
    if (placed[key] >= limit) { say(api, t.full, 0.7); return; }
    placed[key]++;
    ap.classList.add('used');
    zones[key].append(el('span.count123-placed', { 'aria-hidden': 'true' }, '🍎'));
    say(api, words[placed[key]], 0.52);
    const ready = placed.a === a && placed.b === b;
    status.textContent = ready ? t.ready : t.status(placed.a, a, placed.b, b);
    if (ready) say(api, t.choose, 0.72);
  }
  function reset() {
    if (answered) return;
    placed = { a: 0, b: 0 };
    bank.querySelectorAll('.count123-apple').forEach((x) => x.classList.remove('used'));
    [zoneA, zoneB].forEach((z) => z.querySelectorAll('.count123-placed').forEach((x) => x.remove()));
    status.textContent = t.fill;
  }
  function answer(btn, n) {
    if (answered) return;
    const [a, b] = questions[index];
    if (placed.a !== a || placed.b !== b) { status.textContent = t.exact(a, b); say(api, t.dragFirst, 0.7); return; }
    const sum = a + b;
    if (n !== sum) {
      missed = true;
      btn.classList.add('wrong');
      say(api, t.tryAgain, 0.7);
      setTimeout(() => btn.classList.remove('wrong'), 550);
      return;
    }
    answered = true;
    btn.classList.add('correct');
    score += 10;
    h.score.textContent = score;
    items.push({ q: `${a} + ${b}`, a: String(n), ok: !missed });
    say(api, `${t.sum(a, b, sum)} ${t.correct}`, 0.58);
    setTimeout(() => {
      if (!alive || !root.isConnected) return;
      if (index < questions.length - 1) { index++; render(); }
      else { cleaners.forEach((c) => c()); finishGame(api, t.done(score), { correct: items.filter((x) => x.ok).length, total: items.length, items }); }
    }, 950);
  }
  render();
}
