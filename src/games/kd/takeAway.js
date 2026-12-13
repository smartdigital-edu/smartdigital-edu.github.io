/**
 * Taking Away – ported from the original Kiddora site (openTakingAwayCountScreen / startTakingAway).
 * Choose 5/10/15/20 questions; drag the right number of fruit into the basket, count what's left,
 * then drag (or tap) the answer into the box.
 */
import { el, clear } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { WORDS, say, header, backBtn, makeDraggable, finishGame } from './n123kit.js';

const PAIRS = [];
for (let whole = 2; whole <= 10; whole++) for (let remove = 1; remove < whole; remove++) PAIRS.push([whole, remove]);
const OBJECTS = ['🍎', '🍊', '🍓', '🍐', '🍇', '🍒', '🥝', '🍋', '🍑', '🫐'];

export default function takeAway(root, _config, api) {
  const ms = api.lang === 'ms';
  const words = WORDS[ms ? 'ms' : 'en'];
  const t = ms ? {
    question: 'Soalan', choose: 'Pilih bilangan soalan', ins: 'Seret objek ke dalam bakul mengikut soalan. Kira objek yang tinggal, kemudian pilih jawapan yang betul.',
    remove: (n) => `Masukkan ${n} objek ke dalam bakul.`, ready: 'Bagus! Tekan objek yang tinggal untuk mengira, kemudian pilih jawapan.',
    full: 'Objek yang perlu dikeluarkan sudah cukup.', first: 'Keluarkan objek ke dalam bakul dahulu.', correct: 'Betul!', wrong: 'Cuba lagi.',
    fill: 'Masukkan objek ke dalam bakul dahulu.', done: (s) => `Hebat! Skor anda ${s}/100 🎉`,
  } : {
    question: 'Question', choose: 'Choose the number of questions', ins: 'Drag the objects into the basket. Count what remains, then choose the correct answer.',
    remove: (n) => `Put ${n} object${n > 1 ? 's' : ''} into the basket.`, ready: 'Great! Tap the remaining objects to count, then choose the answer.',
    full: 'You have removed enough objects.', first: 'Move the objects into the basket first.', correct: 'Correct!', wrong: 'Try again.',
    fill: 'Move the objects into the basket first.', done: (s) => `Great job! Your score is ${s}/100 🎉`,
  };
  const wrap = el('div.kd');
  root.append(wrap);
  let alive = true;
  const cleaners = [];
  const leave = () => { alive = false; cleaners.forEach((c) => c()); api.navigate(api.back); };

  // ---- count picker ----
  function picker() {
    wrap.className = 'kd kd-n123-pick';
    clear(wrap).append(
      el('h2.kd-title.purple', { 'aria-hidden': 'true' }, 'Taking Away ➖'),
      el('p.kd-pick-lead', t.choose),
      el('div.n123-count-grid', {}, ...[5, 10, 15, 20].map((n) =>
        el('button.n123-count-btn', { type: 'button', onclick: () => { api.sfx.matchGrab(); start(n); } }, String(n)))),
      backBtn(api, leave));
  }

  // ---- game ----
  let session = [], total = 5, index = 0, score = 0, removed = 0, counted = 0, advancing = false, missed = false;
  const items = [];
  const h = header('Taking Away ➖');
  const questions = el('div.takeaway-questions');
  const bank = el('div.takeaway-answer-bank');
  const status = el('div.takeaway-status', { role: 'status', 'aria-live': 'polite' });
  function start(n) {
    total = n; session = shuffle(PAIRS).slice(0, total); index = 0; score = 0;
    wrap.className = 'kd kd-takeaway';
    clear(wrap).append(h.title, h.pill,
      el('div.takeaway-board', {}, el('p.takeaway-instruction', t.ins), questions, bank, status),
      backBtn(api, leave));
    render();
  }
  function render() {
    removed = 0; counted = 0; advancing = false; missed = false;
    const [whole, remove] = session[index];
    const object = OBJECTS[index % OBJECTS.length];
    h.progress.textContent = `${t.question} ${index + 1} / ${total}`;
    h.score.textContent = Math.round(score);
    status.textContent = t.fill;
    cleaners.splice(0).forEach((c) => c());
    const badge = el('span.takeaway-basket-count', `0/${remove}`);
    const basket = el('div.takeaway-basket', { title: t.remove(remove), 'aria-label': t.remove(remove) }, '🧺', badge);
    const zone = el('div.takeaway-answer-zone', { 'aria-label': `${whole} − ${remove}` }, '?');
    const box = el('div.takeaway-object-box', {}, ...Array.from({ length: whole }, () => {
      const o = el('span.takeaway-object', { role: 'img', 'aria-label': object, tabindex: '0' }, object);
      o.onclick = () => {
        if (o.classList.contains('removed')) return;
        o.classList.add('counted');
        counted++;
        say(api, words[counted] || String(counted), 0.55);
        setTimeout(() => o.classList.remove('counted'), 260);
      };
      cleaners.push(makeDraggable(o, {
        selector: '.takeaway-basket', floatText: object,
        canStart: () => !o.classList.contains('removed') && !advancing,
        onDrop: () => dropObject(o, basket, badge, remove),
      }));
      o.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); dropObject(o, basket, badge, remove); } };
      return o;
    }));
    clear(questions).append(el('div.takeaway-row', {},
      el('div.takeaway-equation', `${whole} − ${remove} = ?`), box, basket, zone));
    const correct = whole - remove; const choices = new Set([correct]);
    for (const n of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) { if (choices.size === 4) break; choices.add(n); }
    clear(bank).append(...shuffle([...choices]).map((n) => {
      const tile = el('div.takeaway-answer-tile', { 'data-value': n, role: 'button', tabindex: '0', 'aria-label': String(n) }, String(n));
      let dragged = false;
      cleaners.push(makeDraggable(tile, {
        selector: '.takeaway-answer-zone', floatClass: 'n123-floating tile', floatText: String(n),
        canStart: () => !tile.classList.contains('used') && !advancing,
        onStart: () => { dragged = false; },
        onDrop: (z) => { dragged = true; dropAnswer(tile, z); },
      }));
      tile.onclick = () => { if (!dragged) dropAnswer(tile, zone); dragged = false; };
      tile.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dropAnswer(tile, zone); } };
      return tile;
    }));
  }
  function dropObject(o, basket, badge, limit) {
    if (o.classList.contains('removed') || advancing) return;
    if (removed >= limit) { say(api, t.full, 0.7); return; }
    o.classList.add('removed');
    removed++; counted = 0;
    badge.textContent = `${removed}/${limit}`;
    status.textContent = limit - removed ? '' : t.ready;
    api.sfx.matchGrab();
    say(api, words[removed] || String(removed), 0.58);
  }
  function dropAnswer(tile, zone) {
    if (zone.classList.contains('correct') || tile.classList.contains('used') || advancing) return;
    const [whole, remove] = session[index];
    if (removed !== remove) { status.textContent = t.first; say(api, t.first, 0.7); return; }
    const val = +tile.dataset.value;
    if (val !== whole - remove) {
      missed = true;
      zone.classList.add('wrong');
      status.textContent = t.wrong;
      say(api, t.wrong, 0.7);
      setTimeout(() => zone.classList.remove('wrong'), 500);
      return;
    }
    zone.textContent = val;
    zone.classList.remove('wrong'); zone.classList.add('correct');
    tile.classList.add('used');
    score += 100 / total;
    h.score.textContent = Math.round(score);
    items.push({ q: `${whole} − ${remove}`, a: String(val), ok: !missed });
    say(api, `${val}. ${t.correct}`, 0.62);
    advancing = true;
    status.textContent = t.correct;
    setTimeout(() => {
      if (!alive || !root.isConnected) return;
      if (index < total - 1) { index++; render(); }
      else { cleaners.forEach((c) => c()); finishGame(api, t.done(Math.round(score)), { correct: items.filter((x) => x.ok).length, total: items.length, items }); }
    }, 900);
  }
  picker();
}
