/**
 * Match the Number – ported from the original Kiddora site (startMatchNumber / renderMatch123).
 * 5 questions: a box of 1–10 animals/things; tap them to hear counting, drag the box (or tap) onto the right number.
 */
import { el, clear } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { WORDS, say, header, backBtn, makeDraggable, finishGame } from './n123kit.js';

const OBJECTS = ['🐱', '🐶', '🐰', '🐥', '🐸', '🐼', '🦋', '🐟', '🍓', '⭐', '🚗', '🎈'];

export default function match123(root, _config, api) {
  const ms = api.lang === 'ms';
  const words = WORDS[ms ? 'ms' : 'en'];
  const t = {
    question: ms ? 'Soalan' : 'Question',
    tip: ms ? 'Tekan objek untuk dengar kiraan, kemudian seret kotak objek ke nombor yang betul.' : 'Tap the objects to hear counting, then drag the object box to the correct number.',
    correct: ms ? 'Betul!' : 'Correct!', tryAgain: ms ? 'Cuba lagi' : 'Try again',
    done: ms ? 'Hebat! Anda sudah melengkapkan 5 soalan suaian nombor! 🎉' : 'Excellent! You completed 5 matching questions! 🎉',
  };
  const counts = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 5);
  const objs = shuffle(OBJECTS).slice(0, 5);
  const questions = counts.map((count, i) => ({ count, emoji: objs[i] }));
  let index = 0, score = 0, locked = false, alive = true, missed = false;
  const items = [];

  const h = header(ms ? 'Suaikan Nombor 🔢' : 'Match the Number 🔢');
  const box = el('div.match123-object-box', { role: 'group' });
  const list = el('div.match123-number-list');
  root.append(el('div.kd', {}, h.title, h.pill, el('p.kd-n123-tip', t.tip),
    el('div.match123-stage', {}, box, list),
    backBtn(api, () => { alive = false; cleanDrag(); api.navigate(api.back); })));

  const cleanDrag = makeDraggable(box, {
    selector: '.match123-number-target',
    floatText: () => questions[index].emoji,
    skip: (e) => e.target.classList.contains('match123-emoji'),
    canStart: () => !locked,
    onStart: () => say(api, Array.from({ length: questions[index].count }, (_, i) => words[i + 1]).join(', '), 0.48),
    onDrop: (target) => check(target),
  });

  function render() {
    locked = false; missed = false;
    const q = questions[index];
    h.progress.textContent = `${t.question} ${index + 1} / 5`;
    h.score.textContent = score;
    box.setAttribute('aria-label', `${q.count} ${q.emoji}`);
    clear(box).append(...Array.from({ length: q.count }, (_, i) => {
      const e = el('span.match123-emoji', { title: String(i + 1) }, q.emoji);
      e.onclick = (ev) => {
        ev.stopPropagation();
        e.classList.remove('counting-move'); void e.offsetWidth; e.classList.add('counting-move');
        e.addEventListener('animationend', () => e.classList.remove('counting-move'), { once: true });
        say(api, words[i + 1], 0.5);
      };
      return e;
    }));
    const opts = shuffle([q.count, ...shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => n !== q.count)).slice(0, 3)]);
    clear(list).append(...opts.map((n) => {
      const b = el('button.match123-number-target', { type: 'button', 'data-number': n }, String(n));
      b.onclick = () => check(b);
      return b;
    }));
  }
  function check(target) {
    if (locked) return;
    const q = questions[index];
    if (+target.dataset.number !== q.count) {
      missed = true;
      target.classList.add('wrong');
      say(api, t.tryAgain, 0.7);
      setTimeout(() => target.classList.remove('wrong'), 550);
      return;
    }
    locked = true;
    target.classList.add('correct');
    score += 10;
    h.score.textContent = score;
    items.push({ q: `${q.count} ${q.emoji}`, a: String(q.count), ok: !missed });
    say(api, `${q.count}. ${t.correct}`, 0.6);
    setTimeout(() => {
      if (!alive || !root.isConnected) return;
      if (index < 4) { index++; render(); }
      else finishGame(api, t.done, { correct: items.filter((x) => x.ok).length, total: items.length, items });
    }, 850);
  }
  render();
}
