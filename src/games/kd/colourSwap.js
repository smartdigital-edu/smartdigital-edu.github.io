import { el } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { backBtn, finishGame, makeDraggable } from './n123kit.js';
import { colours } from './colour.js';
import { paintTubeSvg, paintSplashSvg } from './colourArt.js';
import './colourArrange.css';

const socks = [
  ['Red', 'Merah', 'bcb0efe89b848b88', 46],
  ['Blue', 'Biru', '2f3fabc415004dd1', 41.3],
  ['Green', 'Hijau', 'a597981da89ca08b', 36.8],
  ['Purple', 'Ungu', '9c08592969c0ae2d', 46.8],
  ['Orange', 'Oren', '412d1188fbf6eda1', 41.8],
  ['Yellow', 'Kuning', '1e231e326e2f6223', 36.6],
  ['Pink', 'Merah Jambu', '7fa93eca8600d112', 46.8],
  ['Brown', 'Coklat', '4f28bd5c4fb8cb8f', 42.1],
  ['Teal', 'Biru Hijau', '2b3dc0c0be9d765a', 37.9],
];

function sockArt([, , photo, cuff]) {
  return `<span class="sock-visual" style="--cuff-x:${cuff}%"><svg class="sock-art" viewBox="0 0 361 440" aria-hidden="true"><image href="images/kiddora/kd/colour/asset-${photo}.webp" x="0" y="30" width="361" height="410"/></svg><span class="sock-peg" aria-hidden="true"></span></span>`;
}

export function distinctSets(count, size) {
  const sets = new Map();
  while (sets.size < count) {
    const sample = shuffle(colours).slice(0, size);
    sets.set(sample.map((item) => item.en).sort().join('|'), sample);
  }
  return [...sets.values()];
}

export default function colourSwap(root, { mode }, api) {
  const paint = mode === 'paint';
  const ms = api.lang === 'ms';
  const local = (en, bm) => ms ? bm : en;
  const sets = paint ? distinctSets(5, 6) : Array.from({ length: 3 }, () => shuffle(socks));
  const selector = paint ? '.paint-tube' : '.sock-place';
  let index = 0;
  let selected = null;
  let locked = false;
  let targets;
  let arrangement;
  let tiles;
  let splashes;
  const progress = el('div.kd-pill', { 'aria-live': 'polite' });
  const board = el(paint ? 'div.paint-board' : 'div.socks-board');
  const feedback = el('p.colour-arrange-feedback', { 'aria-live': 'polite' });
  const title = paint ? local('Match the Paint 🎨', 'Suaikan Cat 🎨') : local('Pair the Socks 🧦', 'Padankan Stokin 🧦');
  const game = el(paint ? 'div.kd.kd-colour.colour-paint' : 'div.kd.kd-colour.colour-socks', {},
    el('h2.kd-title', { 'aria-hidden': 'true' }, title), progress);
  if (paint) {
    game.append(el('p', local('Drag a paint tube onto another tube to swap their places and match the colours below.',
      'Seret satu tiub cat ke tiub lain untuk bertukar tempat dan susun mengikut warna di bawah.')));
  }
  game.append(board, feedback, backBtn(api, () => api.navigate(api.back)));
  root.append(game);

  function tile(i) {
    const button = el(paint ? 'button.paint-tube' : 'button.sock-place', { type: 'button', 'data-position': i });
    let tapped = false;
    let start;
    button.onclick = (event) => { if (event.detail === 0) select(i); };
    makeDraggable(button, {
      selector,
      floatClass: 'colour-arrange-ghost',
      floatText: () => {
        const visual = el('span');
        visual.innerHTML = button.innerHTML;
        return visual;
      },
      canStart: () => !locked,
      onStart: (event) => {
        tapped = true;
        start = [event.clientX, event.clientY];
      },
      onDrop: (target) => {
        const to = Number(target.dataset.position);
        if (to !== i) {
          tapped = false;
          swap(i, to);
        }
      },
      onEnd: (target, event) => {
        if (tapped && target === button && Math.hypot(event.clientX - start[0], event.clientY - start[1]) < 12) select(i);
      },
    });
    tiles[i] = button;
    return button;
  }

  function render() {
    targets = sets[index];
    let loose;
    do { loose = shuffle(targets); } while (loose.some((item, i) => item === targets[i]));
    arrangement = paint ? loose : targets.flatMap((item, i) => [item, loose[i]]);
    selected = null;
    locked = false;
    feedback.textContent = '';
    tiles = [];
    splashes = [];
    if (paint) {
      board.replaceChildren(...targets.map((item, i) => {
        const splash = el('div.paint-target', { 'data-colour': item.en, 'aria-label': local(item.en, item.ms) });
        splash.innerHTML = paintSplashSvg(item.hex);
        splashes.push(splash);
        return el('div.paint-pair', {}, tile(i), splash);
      }));
    } else {
      board.replaceChildren(...Array.from({ length: 3 }, (_, row) => el('div.socks-line', {},
        ...Array.from({ length: 3 }, (_, col) => {
          const i = 2 * (row * 3 + col);
          return el('div.sock-pair', {}, tile(i), tile(i + 1));
        }))));
    }
    update();
  }

  function select(i) {
    if (locked) return;
    if (selected !== null && selected !== i) {
      swap(selected, i);
      return;
    }
    selected = selected === i ? null : i;
    update();
  }

  function swap(from, to) {
    if (locked) return;
    [arrangement[from], arrangement[to]] = [arrangement[to], arrangement[from]];
    selected = null;
    api.sfx.matchGrab();
    update();
  }

  function update() {
    let matched = 0;
    tiles.forEach((button, i) => {
      const item = arrangement[i];
      const paired = paint ? item === targets[i] : item === arrangement[i ^ 1];
      if (paired) matched += 1;
      button.innerHTML = paint ? paintTubeSvg(item.hex) : sockArt(item);
      button.dataset.colour = paint ? item.en : item[0];
      button.setAttribute('aria-label', paint
        ? `${local(item.en, item.ms)} ${local('paint tube', 'tiub cat')}`
        : `${local(item[0], item[1])} ${local('sock', 'stokin')}, ${i + 1}`);
      button.classList.toggle(paint ? 'matched' : 'paired', paired);
      button.classList.toggle('selected', i === selected);
      splashes[i]?.classList.toggle('matched', paired);
    });
    const score = Math.round((index * 6 + matched) * 100 / 30);
    progress.textContent = `Set ${index + 1} / ${sets.length}${paint ? ` · ⭐ ${score}` : ''}`;
    if (matched !== arrangement.length) return;
    locked = true;
    api.sfx.matchRight();
    if (paint) feedback.textContent = local('Great! All colours match! 🌟', 'Bagus! Semua warna betul! 🌟');
    const pop = popup('Correct! 🌟');
    api.speak('Correct', { lang: 'en', rate: 0.8, pitch: 1 }); // the original speaks English here
    setTimeout(() => {
      if (!game.isConnected) return;
      pop.remove();
      index += 1;
      if (index < sets.length) {
        render();
        return;
      }
      const result = { correct: sets.length * targets.length, total: sets.length * targets.length };
      if (paint) {
        finishGame(api, local('Great job! All paint tubes are in order! 🎉', 'Tahniah! Semua cat berjaya disusun! 🎉'), result);
      } else {
        popup('All Done! 🎉');
        api.speak('All Done', { lang: 'en', rate: 0.82, pitch: 1 });
        setTimeout(() => { if (game.isConnected) api.finish(result); }, 2000);
      }
    }, paint ? 1000 : 2000);
  }

  function popup(text) {
    const pop = el('div.paint-success-pop', { role: 'status' }, el('span', text));
    document.body.append(pop); // on the page, so it covers the screen even when the game is scaled to fit
    return pop;
  }

  render();
}
