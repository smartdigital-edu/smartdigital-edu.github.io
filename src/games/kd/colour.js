import { el } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { say, header, backBtn, finishGame } from './n123kit.js';
import './n123.css';
import './colour.css';

export const colours = [
  ['Red', 'Merah', '#F44336'], ['Blue', 'Biru', '#2196F3'],
  ['Yellow', 'Kuning', '#FFEB3B'], ['Green', 'Hijau', '#4CAF50'],
  ['Orange', 'Oren', '#FF9800'], ['Purple', 'Ungu', '#9C27B0'],
  ['Pink', 'Merah Jambu', '#FF69B4'], ['Brown', 'Coklat', '#795548'],
  ['Black', 'Hitam', '#212121'], ['White', 'Putih', '#FFFFFF'],
].map(([en, ms, hex]) => ({ en, ms, hex }));

export default function colour(root, { mode }, api) {
  const ms = api.lang === 'ms';
  const local = (english, malay) => ms ? malay : english;
  const name = (item) => local(item.en, item.ms);
  const speak = (line) => say(api, line, 0.75);
  const listen = (action) => el('button.kd-sound', { type: 'button', onclick: action }, local('🔊 Listen', '🔊 Dengar'));
  const back = backBtn(api, () => api.navigate(api.back));

  if (mode === 'learn') {
    let index = 0;
    const progress = el('div.kd-pill', { 'aria-live': 'polite' });
    const swatch = el('div.learn-colour-swatch');
    const word = el('div.learn-colour-name');
    const repeat = () => speak(name(colours[index]));
    const go = (step) => () => {
      api.sfx.matchGrab();
      index = (index + step + colours.length) % colours.length;
      render();
    };
    root.append(el('div.kd.kd-colour', {},
      el('h2.kd-title.purple', { 'aria-hidden': 'true' }, local('Learn Colour 🎨', 'Belajar Warna 🎨')),
      progress, el('div.colour-board', {}, swatch, word, listen(repeat)),
      el('div.kd-nav', {},
        el('button.kd-btn.red', { type: 'button', onclick: go(-1) }, '⬅ Prev'), back,
        el('button.kd-btn.green', { type: 'button', onclick: go(1) }, 'Next ➡'))));
    function render() {
      progress.textContent = `${local('Colour', 'Warna')} ${index + 1} / ${colours.length}`;
      swatch.style.background = colours[index].hex;
      word.textContent = name(colours[index]);
      repeat();
    }
    render();
    return;
  }

  const pop = mode === 'balloon';
  const order = shuffle(colours);
  const attempts = [];
  let index = 0;
  let score = 0;
  let locked = false;
  const h = header(pop ? local('Pop the Balloon 🎈', 'Pecahkan Belon 🎈') : local('Find the Colour 🔎', 'Cari Warna 🔎'));
  const question = el('div.colour-question', { 'aria-live': 'polite' });
  const options = el(pop ? 'div.balloon-field' : 'div.find-colour-options');
  const board = el('div.colour-board', {}, question, listen(() => speak(question.textContent)), options);
  const game = el(pop ? 'div.kd.kd-colour.colour-pop' : 'div.kd.kd-colour.colour-find', {}, h.title, h.pill, board, back);
  root.append(game);

  function render() {
    const target = order[index];
    const other = shuffle(colours.filter((item) => item !== target));
    let remaining = pop ? 3 + Math.floor(Math.random() * 2) : 1;
    let missed = false;
    const choices = pop
      ? [...Array(remaining).fill(target), ...Array.from({ length: 20 - remaining }, () => other[Math.floor(Math.random() * other.length)])]
      : [target, ...other.slice(0, 3)];

    locked = false;
    h.progress.textContent = `${local('Question', 'Soalan')} ${index + 1} / ${order.length}`;
    question.textContent = pop
      ? local(`Pop the ${target.en.toLowerCase()} balloon!`, `Pecahkan belon berwarna ${target.ms}!`)
      : local(`Which one is ${target.en.toLowerCase()}?`, `Yang mana satu warna ${target.ms}?`);

    options.replaceChildren(...shuffle(choices).map((item) => {
      const button = el(pop ? 'button.colour-balloon' : 'button.find-colour-option', {
        type: 'button', 'aria-label': name(item),
      });
      if (pop) {
        button.style.background = item.hex;
        button.style.color = item.hex;
      } else {
        const chip = el('div.find-colour-chip');
        chip.style.background = item.hex;
        button.append(chip);
      }
      button.onclick = () => {
        if (locked || button.disabled) return;
        if (item !== target) {
          missed = true;
          api.sfx.matchWrong();
          if (pop) {
            if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
              button.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 220 });
            }
          } else {
            button.classList.add('wrong');
            setTimeout(() => button.classList.remove('wrong'), 450);
          }
          return;
        }
        button.classList.add(pop ? 'popped' : 'correct');
        button.disabled = true;
        api.sfx.matchRight();
        score += 10;
        h.score.textContent = score;
        remaining -= 1;
        if (remaining) return;
        locked = true;
        attempts.push({ q: question.textContent, a: name(target), ok: !missed });
        setTimeout(() => {
          if (!game.isConnected) return;
          index += 1;
          if (index < order.length) {
            render();
            speak(question.textContent);
            return;
          }
          const message = pop
            ? local('Great job! You popped all the correct balloons! 🎉', 'Tahniah! Semua belon berjaya dipecahkan! 🎉')
            : local('Great job! You found all the colours! 🎉', 'Tahniah! Semua warna dijawab dengan betul! 🎉');
          finishGame(api, message, { correct: attempts.filter((attempt) => attempt.ok).length, total: attempts.length, items: attempts });
        }, pop ? 500 : 650);
      };
      return button;
    }));
  }
  render();
  setTimeout(() => { if (game.isConnected) speak(question.textContent); }, 180);
}
