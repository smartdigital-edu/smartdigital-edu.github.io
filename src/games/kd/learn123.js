/**
 * Learn 123 – ported from the original Kiddora site (startLearn123 / renderLearn123).
 * Numbers 1–20: big number, word, green counting dots, Listen, Prev / Back / Next. No score (as the original).
 */
import { el } from '../../core/ui.js';
import { WORDS, say, backBtn } from './n123kit.js';

export default function learn123(root, _config, api) {
  const ms = api.lang === 'ms';
  const words = WORDS[ms ? 'ms' : 'en'];
  let n = 1;

  const progress = el('div.kd-pill', { 'aria-live': 'polite' });
  const number = el('button.learn123-number', { type: 'button', onclick: () => speakIt() });
  const word = el('div.learn123-word');
  const dots = el('div.learn123-dots', { 'aria-hidden': 'true' });
  const prev = el('button.kd-btn.red', { type: 'button', onclick: () => { api.sfx.matchGrab(); go(-1); } }, '⬅ Prev');
  const next = el('button.kd-btn.green', { type: 'button', onclick: () => { api.sfx.matchGrab(); go(1); } });

  root.append(el('div.kd', {},
    el('h2.kd-title.purple', { 'aria-hidden': 'true' }, ms ? 'Belajar 123 🔢' : 'Learn 123 🔢'),
    progress,
    el('div.learn123-board', {}, number, word, dots,
      el('button.kd-sound', { type: 'button', onclick: () => speakIt() }, ms ? '🔊 Dengar' : '🔊 Listen')),
    el('div.kd-nav', {}, prev, backBtn(api, () => api.navigate(api.back)), next)));

  const speakIt = () => say(api, `${n}. ${words[n]}`, 0.55);
  function render() {
    progress.textContent = `${ms ? 'Nombor' : 'Number'} ${n} / 20`;
    number.textContent = n;
    number.setAttribute('aria-label', `${n}, ${words[n]}`);
    word.textContent = words[n];
    dots.replaceChildren(...Array.from({ length: n }, () => el('span.learn123-dot')));
    prev.classList.toggle('invisible', n === 1);
    next.textContent = n === 20 ? (ms ? 'Selesai 🏁' : 'Finish 🏁') : 'Next ➡';
  }
  function go(step) {
    if (step > 0 && n === 20) {
      window.alert(ms ? 'Syabas! Anda sudah belajar nombor 1 hingga 20! 🎉' : 'Great job! You learned numbers 1 to 20! 🎉');
      api.navigate(api.back);
      return;
    }
    if (n + step < 1) return;
    n += step;
    render();
    speakIt();
  }
  render();
  speakIt();
}
