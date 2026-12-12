/**
 * Find the Number – ported from the original Kiddora site (startFindNumber / renderFind123).
 * 20 questions (1–20 in random order), "Which one is number five?", tap the right one of 4 numbers.
 */
import { el, clear } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { WORDS, say, header, backBtn, finishGame } from './n123kit.js';

export default function find123(root, _config, api) {
  const ms = api.lang === 'ms';
  const words = WORDS[ms ? 'ms' : 'en'];
  const t = {
    question: ms ? 'Soalan' : 'Question',
    ask: (n) => (ms ? `Yang mana satu nombor ${words[n].toLowerCase()}?` : `Which one is number ${words[n].toLowerCase()}?`),
    done: (s) => (ms ? `Hebat! Anda sudah tamat Cari Nombor! Skor: ${s}/20 🎉` : `Amazing! You completed Find the Number! Score: ${s}/20 🎉`),
  };
  const all = Array.from({ length: 20 }, (_, i) => i + 1);
  const questions = shuffle(all);
  let index = 0, score = 0, locked = false, alive = true, missed = false;
  const items = [];

  const h = header(ms ? 'Cari Nombor 🔎' : 'Find the Number 🔎');
  const question = el('div.find123-question', { 'aria-live': 'polite' });
  const options = el('div.find123-options');
  root.append(el('div.kd', {}, h.title, h.pill,
    el('div.find123-board', {}, question,
      el('button.kd-sound', { type: 'button', onclick: () => ask() }, ms ? '🔊 Dengar' : '🔊 Listen'),
      options),
    backBtn(api, () => { alive = false; api.navigate(api.back); })));

  const ask = () => say(api, t.ask(questions[index]), 0.58);
  function render() {
    locked = false; missed = false;
    const answer = questions[index];
    h.progress.textContent = `${t.question} ${index + 1} / ${questions.length}`;
    h.score.textContent = score;
    question.textContent = t.ask(answer);
    const opts = shuffle([answer, ...shuffle(all.filter((n) => n !== answer)).slice(0, 3)]);
    clear(options).append(...opts.map((n) => {
      const b = el('button.find123-option', { type: 'button' }, String(n));
      b.onclick = () => check(b, n);
      return b;
    }));
  }
  function check(b, n) {
    if (locked) return;
    const answer = questions[index];
    if (n !== answer) {
      missed = true;
      b.classList.add('wrong');
      say(api, ms ? 'Cuba lagi' : 'Try again', 0.62);
      setTimeout(() => b.classList.remove('wrong'), 520);
      return;
    }
    locked = true;
    b.classList.add('correct');
    score++;
    h.score.textContent = score;
    items.push({ q: t.ask(answer), a: String(n), ok: !missed });
    say(api, ms ? 'Betul!' : 'Correct!', 0.62);
    setTimeout(() => {
      if (!alive || !root.isConnected) return;
      if (index < questions.length - 1) { index++; render(); setTimeout(ask, 180); }
      else finishGame(api, t.done(score), { correct: items.filter((x) => x.ok).length, total: items.length, items });
    }, 700);
  }
  render();
  setTimeout(ask, 220);
}
