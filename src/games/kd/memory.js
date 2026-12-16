/**
 * Memory Game (Cari Pasangan) – flip two cards at a time to find the matching pictures.
 * Setup: pick a theme (animals, fruit, transport) and a size (4, 6 or 8 pairs).
 * A match says the picture's name aloud; a miss flips both cards back after a moment.
 * Score: pairs found over (pairs + misses beyond one free miss per pair), so a child who
 * needs a normal amount of guessing still gets full marks.
 */
import { el } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { backBtn } from './n123kit.js';
import './kit.css';
import './memory.css';

const A = (id, en, bm) => ({ id, en, bm, img: `images/kiddora/kd/animals/${id}.webp` });
const F = (id, en, bm) => ({ id, en, bm, img: `images/kiddora/kd/food/${id}.webp` });
const T = (id, en, bm) => ({ id, en, bm, img: `images/kiddora/kd/transport/${id}.webp` });

const THEMES = [
  {
    id: 'animals', en: 'Animals', bm: 'Haiwan', cover: 'images/kiddora/kd/animals/lion.webp', items: [
      A('lion', 'Lion', 'Singa'), A('elephant', 'Elephant', 'Gajah'), A('cat', 'Cat', 'Kucing'), A('rabbit', 'Rabbit', 'Arnab'),
      A('cow', 'Cow', 'Lembu'), A('duck', 'Duck', 'Itik'), A('giraffe', 'Giraffe', 'Zirafah'), A('panda', 'Panda', 'Panda'),
      A('tiger', 'Tiger', 'Harimau'), A('zebra', 'Zebra', 'Kuda belang'), A('chicken', 'Chicken', 'Ayam'), A('goat', 'Goat', 'Kambing'),
      A('horse', 'Horse', 'Kuda'), A('crocodile', 'Crocodile', 'Buaya'), A('sheep', 'Sheep', 'Biri-biri'), A('kangaroo', 'Kangaroo', 'Kanggaru'),
    ],
  },
  {
    id: 'fruit', en: 'Fruit & Vegetable', bm: 'Buah & Sayur', cover: 'images/kiddora/kd/food/apple.webp', items: [
      F('apple', 'Apple', 'Epal'), F('banana', 'Banana', 'Pisang'), F('orange', 'Orange', 'Oren'), F('mango', 'Mango', 'Mangga'),
      F('watermelon', 'Watermelon', 'Tembikai'), F('grapes', 'Grapes', 'Anggur'), F('pineapple', 'Pineapple', 'Nanas'), F('strawberry', 'Strawberry', 'Strawberi'),
      F('papaya', 'Papaya', 'Betik'), F('dragon-fruit', 'Dragon Fruit', 'Buah Naga'), F('carrot', 'Carrot', 'Lobak Merah'), F('broccoli', 'Broccoli', 'Brokoli'),
      F('corn', 'Corn', 'Jagung'), F('pumpkin', 'Pumpkin', 'Labu'), F('tomato', 'Tomato', 'Tomato'), F('eggplant', 'Eggplant', 'Terung'),
    ],
  },
  {
    id: 'transport', en: 'Transport', bm: 'Pengangkutan', cover: 'images/kiddora/kd/transport/bus.webp', items: [
      T('car', 'Car', 'Kereta'), T('bus', 'Bus', 'Bas'), T('train', 'Train', 'Kereta Api'), T('truck', 'Truck', 'Lori'),
      T('bicycle', 'Bicycle', 'Basikal'), T('motorcycle', 'Motorcycle', 'Motosikal'), T('taxi', 'Taxi', 'Teksi'), T('tractor', 'Tractor', 'Traktor'),
      T('aeroplane', 'Aeroplane', 'Kapal Terbang'), T('helicopter', 'Helicopter', 'Helikopter'), T('balloon', 'Hot Air Balloon', 'Belon Udara Panas'), T('rocket', 'Rocket', 'Roket'),
      T('boat', 'Boat', 'Bot'), T('ship', 'Ship', 'Kapal'), T('submarine', 'Submarine', 'Kapal Selam'), T('sailboat', 'Sailboat', 'Bot Layar'),
    ],
  },
];
const LEVELS = [
  { pairs: 4, en: 'Easy', bm: 'Mudah', stars: '⭐' },
  { pairs: 6, en: 'Medium', bm: 'Sederhana', stars: '⭐⭐' },
  { pairs: 8, en: 'Hard', bm: 'Sukar', stars: '⭐⭐⭐' },
];

export default function memoryGame(root, config, api) {
  const ms = api.lang === 'ms';
  const tr = (en, bm) => (ms ? bm : en);
  const name = (it) => (ms ? it.bm : it.en);
  const timers = new Set();
  const later = (fn, ms2) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms2); timers.add(t); };
  const stop = () => { timers.forEach(clearTimeout); timers.clear(); };
  // Default size by the learner's age: 3 → Easy, 4–5 → Medium, 6 → Hard.
  const age = Number(config?.age) || 4;
  let theme = THEMES[0];
  let level = LEVELS[age <= 3 ? 0 : age >= 6 ? 2 : 1];

  // ---- Setup screen ----------------------------------------------------------------------------
  function setup() {
    stop();
    const themeBtns = THEMES.map((t) => el('button.mg-theme', {
      type: 'button', 'aria-pressed': String(t === theme),
      onclick: () => { api.sfx.matchGrab(); theme = t; themeBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(THEMES[i] === t))); },
    }, el('img', { src: t.cover, alt: '', draggable: 'false' }), el('span', tr(t.en, t.bm))));
    const levelBtns = LEVELS.map((l) => el('button.mg-level', {
      type: 'button', 'aria-pressed': String(l === level),
      onclick: () => { api.sfx.matchGrab(); level = l; levelBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(LEVELS[i] === l))); },
    }, el('b', tr(l.en, l.bm)), el('small', `${l.stars} · ${l.pairs * 2} ${tr('cards', 'kad')}`)));
    root.replaceChildren(el('div.kd.kd-memory', {},
      el('h2.kd-title.mg-head', `🃏 ${tr('Memory Game', 'Cari Pasangan')}`),
      el('p.kd-sub', tr('Flip the cards and find the matching pictures!', 'Terbalikkan kad dan cari gambar yang sama!')),
      el('h3.mg-label', tr('Choose a theme', 'Pilih tema')),
      el('div.mg-themes', {}, ...themeBtns),
      el('h3.mg-label', tr('Choose a level', 'Pilih tahap')),
      el('div.mg-levels', {}, ...levelBtns),
      el('div.mg-actions', {},
        backBtn(api, () => { stop(); api.navigate(api.back); }, tr('Back ↩️', 'Kembali ↩️')),
        el('button.kd-btn.green.mg-start', { type: 'button', onclick: () => { api.sfx.matchGrab(); play(); } }, tr('Play ▶', 'Main ▶')))));
  }

  // ---- Game ------------------------------------------------------------------------------------
  function play() {
    stop();
    const pairs = level.pairs;
    const picks = shuffle(theme.items).slice(0, pairs);
    const deck = shuffle(picks.flatMap((it) => [it, it]));
    let open = [], found = 0, tries = 0, misses = 0, busy = false, started = Date.now();
    const pill = el('div.kd-pill.mg-pill', { 'aria-live': 'polite' });
    const update = () => { pill.textContent = `${tr('Pairs', 'Pasangan')} ${found} / ${pairs} · ${tr('Tries', 'Cubaan')} ${tries}`; };
    const cols = pairs === 4 ? 4 : 4;
    const rows = (pairs * 2) / cols;
    const grid = el('div.mg-grid', { style: `--cols:${cols};--rows:${rows}` });
    const cards = deck.map((it, i) => {
      const card = el('button.mg-card', { type: 'button', 'aria-label': tr(`Card ${i + 1}`, `Kad ${i + 1}`) },
        el('span.mg-inner', {},
          el('span.mg-back', { 'aria-hidden': 'true' }, '?'),
          el('span.mg-front', {}, el('img', { src: it.img, alt: '', draggable: 'false' }))));
      card.item = it;
      card.addEventListener('click', () => flip(card));
      return card;
    });
    grid.append(...cards);
    update();
    root.replaceChildren(el('div.kd.kd-memory.mg-playing', {},
      el('div.mg-top', {}, el('h2.kd-title.mg-head', `🃏 ${tr(theme.en, theme.bm)}`), pill),
      grid,
      el('div.mg-actions', {},
        backBtn(api, () => setup(), tr('Change game ↩️', 'Tukar permainan ↩️')))));
    api.speak(tr('Find the matching pictures!', 'Cari gambar yang sama!'), { rate: 0.85, pitch: 1 });

    function flip(card) {
      if (busy || card.classList.contains('open') || card.classList.contains('matched')) return;
      api.sfx.pop();
      card.classList.add('open');
      card.setAttribute('aria-label', name(card.item));
      open.push(card);
      if (open.length < 2) return;
      tries++;
      const [a, b] = open;
      open = [];
      if (a.item === b.item) {
        found++;
        update();
        later(() => {
          api.sfx.matchRight();
          a.classList.add('matched'); b.classList.add('matched');
          api.speak(name(a.item), { rate: 0.8, pitch: 1 });
          if (found === pairs) later(finish, 900);
        }, 250);
      } else {
        misses++;
        update();
        busy = true;
        later(() => { api.sfx.matchWrong(); a.classList.add('miss'); b.classList.add('miss'); }, 600);
        later(() => {
          for (const c of [a, b]) { c.classList.remove('open', 'miss'); c.setAttribute('aria-label', tr('Card', 'Kad')); }
          busy = false;
        }, 1300);
      }
    }

    function finish() {
      api.sfx.win();
      const extra = Math.max(0, misses - pairs);
      const pop = el('div.mg-pop', { role: 'dialog', 'aria-modal': 'true' }, el('div.mg-pop-card', {},
        el('div.mg-pop-stars', '🌟 🎉 🌟'),
        el('h3', tr('Well done!', 'Syabas!')),
        el('p', tr(`You found all ${pairs} pairs in ${tries} tries!`, `Kamu jumpa semua ${pairs} pasangan dalam ${tries} cubaan!`))));
      root.querySelector('.kd-memory').append(pop);
      api.speak(tr('Well done! You found all the pairs!', 'Syabas! Kamu jumpa semua pasangan!'), { rate: 0.85, pitch: 1 });
      later(() => api.finish({
        correct: pairs,
        total: pairs + extra,
        items: [{ theme: theme.id, pairs, tries, seconds: Math.round((Date.now() - started) / 1000) }],
      }), 2600);
    }
  }

  setup();
  return () => stop();
}
