/**
 * Addition / Subtraction – ported from the original Kiddora site (openColumnMath / startColumnMath).
 * Choose 5/10/15/20 questions; two-digit sums in columns (no carrying / borrowing): answer the ones,
 * then the tens, on the number board, then Check. config.mode = 'addition' | 'subtraction'.
 */
import { el, clear } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { say, header, backBtn } from './n123kit.js';

const COPY = {
  en: { addition: 'Addition ➕', subtraction: 'Subtraction ➖', choose: 'Choose the number of questions', back: 'Back ↩️', question: 'Question',
    instruction: 'Start with the ones on the right, then answer the tens on the left.', ones: 'Enter the ones result first.', tens: 'Now enter the tens digit.',
    check: 'Check ✅', fill: 'Complete both answer boxes first.', well: 'Correct! ✅', wrong: 'The correct answer is', correct: 'Make a correction 🔄', next: 'Next ➡',
    done: 'All done! 🎉', score: 'Score', backNumber: 'Back to Number 🔢', allDone: 'All done' },
  ms: { addition: 'Tambah ➕', subtraction: 'Tolak ➖', choose: 'Pilih bilangan soalan', back: 'Kembali ↩️', question: 'Soalan',
    instruction: 'Jawab nilai sa di sebelah kanan dahulu, kemudian nilai puluh di sebelah kiri.', ones: 'Isi hasil nilai sa dahulu.', tens: 'Sekarang isi digit nilai puluh.',
    check: 'Semak ✅', fill: 'Lengkapkan kedua-dua kotak jawapan dahulu.', well: 'Correct! ✅', wrong: 'Jawapan yang betul ialah', correct: 'Buat pembetulan 🔄', next: 'Seterusnya ➡',
    done: 'Selesai! 🎉', score: 'Skor', backNumber: 'Kembali ke Number 🔢', allDone: 'Semua selesai!' },
};

export default function column(root, config, api) {
  const ms = api.lang === 'ms';
  const t = COPY[ms ? 'ms' : 'en'];
  const add = config?.mode !== 'subtraction';
  const title = add ? t.addition : t.subtraction;
  const sign = add ? '+' : '−';
  const wrap = el('div.kd');
  root.append(wrap);
  let alive = true, timer = null, modal = null;
  const leave = () => { alive = false; clearTimeout(timer); modal?.remove(); api.navigate(api.back); };

  function picker() {
    wrap.className = 'kd kd-col-pick';
    clear(wrap).append(
      el('h2.kd-title.plain', { 'aria-hidden': 'true' }, title),
      el('p.kd-pick-lead', t.choose),
      el('div.n123-count-grid', {}, ...[5, 10, 15, 20].map((n) =>
        el('button.n123-count-btn', { type: 'button', onclick: () => start(n) }, String(n)))),
      backBtn(api, leave, t.back));
  }

  // ---- game ----
  let questions = [], index = 0, score = 0, locked = false, active = 'ones', tries = 0;
  const items = [];
  const h = header(title, 'plain');
  const cell = () => el('span');
  const topTen = cell(), topOne = cell(), signEl = cell(), botTen = cell(), botOne = cell();
  const tens = el('button.column-digit', { type: 'button', 'aria-label': ms ? 'Puluh' : 'Tens', onclick: () => select('tens') });
  const ones = el('button.column-digit', { type: 'button', 'aria-label': ms ? 'Sa' : 'Ones', onclick: () => select('ones') });
  const hint = el('p.column-hint', { role: 'status', 'aria-live': 'polite' });
  const checkBtn = el('button.kd-btn', { type: 'button', onclick: () => check() }, t.check);
  const board = el('div.column-number-board', { role: 'group', 'aria-label': ms ? 'Papan nombor' : 'Number board' },
    ...Array.from({ length: 10 }, (_, n) => el('button', { type: 'button', onclick: () => { api.sfx.matchGrab(); enter(n); } }, String(n))));

  function start(count) {
    const bank = [];
    if (add) { for (let a = 10; a <= 99; a++) for (let b = 10; b <= 99; b++) if (a % 10 + b % 10 <= 9 && Math.floor(a / 10) + Math.floor(b / 10) <= 9) bank.push({ a, b }); }
    else { for (let a = 10; a <= 99; a++) for (let b = 1; b <= 9; b++) if (a % 10 >= b) bank.push({ a, b }); }
    questions = shuffle(bank).slice(0, count); index = 0; score = 0;
    wrap.className = 'kd kd-col';
    clear(wrap).append(h.title, h.pill, el('p.column-instruction', t.instruction),
      el('div.column-board', {},
        el('div.column-row', {}, cell(), topTen, topOne),
        el('div.column-row.column-bottom', {}, signEl, botTen, botOne),
        el('div.column-row.column-answer', {}, el('span', ' '), tens, ones)),
      hint, board, checkBtn, backBtn(api, leave, t.back));
    render();
  }
  function render() {
    locked = false; tries = 0;
    modal?.remove(); modal = null;
    const { a, b } = questions[index];
    h.progress.textContent = `${t.question} ${index + 1} / ${questions.length}`;
    h.score.textContent = score;
    topTen.textContent = Math.floor(a / 10); topOne.textContent = a % 10;
    signEl.textContent = sign;
    botTen.textContent = b >= 10 ? Math.floor(b / 10) : ''; botOne.textContent = b % 10;
    redo();
  }
  function redo() {
    locked = false;
    modal?.remove(); modal = null;
    ones.textContent = ''; tens.textContent = '';
    ones.disabled = false; tens.disabled = true;
    checkBtn.disabled = false;
    select('ones');
  }
  function select(which) {
    if (locked || (which === 'tens' && tens.disabled)) return;
    active = which;
    ones.classList.toggle('active', which === 'ones');
    tens.classList.toggle('active', which === 'tens');
    hint.textContent = which === 'ones' ? t.ones : t.tens;
  }
  function enter(n) {
    if (locked) return;
    (active === 'ones' ? ones : tens).textContent = String(n);
    if (active === 'ones') { tens.disabled = false; select('tens'); }
  }
  function check() {
    if (locked) return;
    if (!/^\d$/.test(ones.textContent) || !/^\d$/.test(tens.textContent)) { hint.textContent = t.fill; return; }
    const { a, b } = questions[index];
    const expected = add ? a + b : a - b;
    const ok = Number(tens.textContent) * 10 + Number(ones.textContent) === expected;
    locked = true; checkBtn.disabled = true; tries++;
    if (ok) {
      score++;
      items.push({ q: `${a} ${sign} ${b}`, a: String(expected), ok: tries === 1 });
      showModal(t.well, '', []);
      timer = setTimeout(next, 1200);
    } else {
      showModal(`❌ ${t.wrong}`, `${a} ${sign} ${b} = ${expected}`, [[t.correct, redo], [t.next, () => { items.push({ q: `${a} ${sign} ${b}`, a: String(expected), ok: false }); next(); }]]);
    }
  }
  function showModal(heading, answer, actions) {
    modal?.remove();
    modal = el('div.column-overlay', { role: 'dialog', 'aria-modal': 'true', 'aria-label': heading },
      el('div.column-dialog', {}, el('h2', heading), el('p', answer),
        el('div', {}, ...actions.map(([label, fn]) => el('button.kd-btn', { type: 'button', onclick: fn }, label)))));
    document.body.append(modal);
    window.addEventListener('hashchange', () => modal?.remove(), { once: true });
    modal.querySelector('button')?.focus();
    if (heading === t.done) { api.sfx.applause(); api.speak(t.allDone, { rate: 0.8, pitch: 1.05 }); }
    else say(api, answer ? `${heading.replace(/[❌🎉]/gu, '')}. ${answer}` : heading.replace(/[🎉✅]/gu, ''), 0.8);
  }
  function next() {
    clearTimeout(timer);
    if (!alive || !root.isConnected) return;
    modal?.remove(); modal = null;
    if (++index < questions.length) { render(); return; }
    showModal(t.done, `${t.score}: ${score}/${questions.length}`, [[t.backNumber, () => {
      modal?.remove(); modal = null;
      api.finish({ correct: items.filter((x) => x.ok).length, total: questions.length, items });
    }]]);
  }
  picker();
}
