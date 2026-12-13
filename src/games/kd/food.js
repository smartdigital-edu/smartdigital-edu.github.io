/**
 * Fruit & Vegetable module – ported from the original Kiddora site (Learn Fruit, Learn Vegetable,
 * Fruit or Vegetable?). Same pictures, names, voice, timings and layout (it shares Sort the Transport's design).
 * config.mode: 'fruit' | 'vegetable' | 'sort'.
 */
import { el } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { backBtn, finishGame } from './n123kit.js';
import './n123.css';
import './transport.css';

const foods = [
  ['fruit', 'Apple', 'Epal'], ['fruit', 'Banana', 'Pisang'], ['fruit', 'Guava', 'Jambu Batu'], ['fruit', 'Kiwi', 'Kiwi'],
  ['fruit', 'Orange', 'Oren'], ['fruit', 'Mango', 'Mangga'], ['fruit', 'Watermelon', 'Tembikai'], ['fruit', 'Grapes', 'Anggur'],
  ['fruit', 'Pineapple', 'Nanas'], ['fruit', 'Strawberry', 'Strawberi'], ['fruit', 'Papaya', 'Betik'], ['fruit', 'Dragon Fruit', 'Buah Naga'],
  ['vegetable', 'Carrot', 'Lobak Merah'], ['vegetable', 'Broccoli', 'Brokoli'], ['vegetable', 'Cabbage', 'Kubis'], ['vegetable', 'Spinach', 'Bayam'],
  ['vegetable', 'Cucumber', 'Timun'], ['vegetable', 'Eggplant', 'Terung'], ['vegetable', 'Cauliflower', 'Kubis Bunga'], ['vegetable', 'Pumpkin', 'Labu'],
  ['vegetable', 'Corn', 'Jagung'], ['vegetable', 'Okra', 'Bendi'], ['vegetable', 'Tomato', 'Tomato'], ['vegetable', 'Potato', 'Kentang'],
  ['vegetable', 'Onion', 'Bawang'], ['vegetable', 'Green Beans', 'Kacang Buncis'], ['vegetable', 'Bell Pepper', 'Lada Benggala'],
].map(([cat, en, bm]) => {
  const id = en.toLowerCase().replace(/ /g, '-');
  return { id, cat, en, bm, img: `images/kiddora/kd/food/${id}.webp` };
});

export default function foodGame(root, config, api) {
  const ms = api.lang === 'ms';
  const local = (en, bm) => (ms ? bm : en);
  const name = (f) => local(f.en, f.bm);
  const click = () => api.sfx.matchGrab();
  const toMenu = () => api.navigate(api.back);
  let alive = true;
  const later = (fn, t) => setTimeout(() => { if (alive && root.isConnected) fn(); }, t);
  const show = (...nodes) => root.replaceChildren(...nodes);
  const photo = (f) => el('img', { src: f.img, alt: name(f), draggable: 'false' });

  // ---------------------------------------------------------------- Learn Fruit / Learn Vegetable
  function learn(cat) {
    const fruit = cat === 'fruit';
    const list = foods.filter((f) => f.cat === cat);
    let i = 0;
    const progress = el('p.kd-sub.transport-progress');
    const img = el('img', { alt: '' });
    const bm = el('div.kd-caption.transport-name-bm');
    const en = el('div.transport-name-en');
    const say = () => api.speak(name(list[i]), { rate: 0.72, pitch: 1 });
    const prev = el('button.kd-btn.red', { type: 'button', onclick: () => { click(); if (i > 0) { i -= 1; render(true); } } }, '⬅ Prev');
    const next = el('button.kd-btn.green', { type: 'button', onclick: () => {
      click();
      if (i < list.length - 1) { i += 1; render(true); return; }
      window.alert(local('Great job! You completed this topic! 🎉', 'Syabas! Anda telah tamat belajar topik ini! 🎉'));
      toMenu();
    } });
    show(el('div.kd.kd-transport', {},
      el('h2.kd-title', { 'aria-hidden': 'true' }, fruit ? local('Learn Fruit 🍎', 'Belajar Buah 🍎') : local('Learn Vegetable 🥕', 'Belajar Sayur 🥕')),
      progress,
      el('div.kd-flashcard', {}, el('div.kd-img.transport-flash-img', {}, img), bm, en,
        el('button.kd-sound', { type: 'button', onclick: say }, local('🔊 Listen', '🔊 Dengar'))),
      el('div.kd-nav', {}, prev, backBtn(api, toMenu), next)));
    function render(speak) {
      const f = list[i];
      progress.textContent = `${fruit ? local('Fruit', 'Buah') : local('Vegetable', 'Sayur')} ${i + 1} ${local('of', 'daripada')} ${list.length}`;
      img.src = f.img; img.alt = name(f);
      bm.textContent = f.bm; en.textContent = f.en;
      prev.style.visibility = i === 0 ? 'hidden' : 'visible';
      next.textContent = i === list.length - 1 ? local('Finish 🏁', 'Tamat 🏁') : 'Next ➡';
      if (speak) later(say, 120);
    }
    render(true);
  }

  // ---------------------------------------------------------------- Fruit or Vegetable? (5 sets: 3 fruits + 3 vegetables)
  function sort() {
    const cats = ['fruit', 'vegetable'];
    const pools = Object.fromEntries(cats.map((c) => [c, shuffle(foods.filter((f) => f.cat === c))]));
    const sets = Array.from({ length: 5 }, () => shuffle(cats.flatMap((c) => {
      if (pools[c].length < 3) pools[c] = shuffle(foods.filter((f) => f.cat === c));
      return pools[c].splice(0, 3);
    })));
    let set = 0, selected = null, drag = null;
    const missed = new Set();
    const attempts = [];
    const setEl = el('span'); const leftEl = el('span');
    const bank = el('div.transport-sort-bank');
    const feedback = el('div.transport-feedback', { 'aria-live': 'polite' });
    const zones = [['fruit', '🍎', 'Fruit', 'Buah'], ['vegetable', '🥕', 'Vegetable', 'Sayur']].map(([c, icon, en, bm]) =>
      el('div.transport-sort-zone.food-zone', { 'data-cat': c }, el('div.transport-zone-title', `${icon} ${local(en, bm)}`), el('div.transport-zone-items')));
    zones.forEach((z) => z.addEventListener('click', () => { if (selected) drop(selected, z.dataset.cat); }));
    show(el('div.kd.kd-transport.kd-transport-sort.kd-food-sort', {},
      el('h2.kd-title.transport-yellow', { 'aria-hidden': 'true' }, local('Fruit or Vegetable? 🍎🥕', 'Buah atau Sayur? 🍎🥕')),
      el('p.kd-sub.transport-sub', local('Drag all 4 real pictures into the correct box.', 'Seret semua 4 gambar sebenar ke dalam kotak yang betul.')),
      el('div.transport-status', {}, el('span', 'Set: ', setEl, '/5'), el('span', local('Left', 'Baki'), ': ', leftEl)),
      bank, el('div.transport-sort-zones.food-zones', {}, ...zones), feedback, backBtn(api, () => { cleanup(); toMenu(); })));

    const zoneAt = (x, y) => document.elementFromPoint(x, y)?.closest('.transport-sort-zone');
    const highlight = (x, y) => { zones.forEach((z) => z.classList.remove('drag-over')); zoneAt(x, y)?.classList.add('drag-over'); };
    function cleanup() {
      zones.forEach((z) => z.classList.remove('drag-over'));
      if (drag) { drag.node.classList.remove('dragging'); drag.float.remove(); drag = null; }
    }
    function item(f) {
      const node = el('div.transport-sort-item', { 'data-id': f.id, title: name(f) }, photo(f));
      node.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        selected = f;
        bank.querySelectorAll('.transport-sort-item').forEach((x) => x.classList.remove('selected'));
        node.classList.add('selected', 'dragging');
        try { node.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
        const r = node.getBoundingClientRect();
        const float = el('div.transport-sort-floating', { 'aria-hidden': 'true' }, photo(f));
        Object.assign(float.style, { width: `${r.width}px`, height: `${r.height}px`, left: `${e.clientX}px`, top: `${e.clientY}px` });
        document.body.append(float);
        drag = { node, float };
      });
      node.addEventListener('pointermove', (e) => {
        if (drag?.node !== node) return;
        e.preventDefault();
        drag.float.style.left = `${e.clientX}px`; drag.float.style.top = `${e.clientY}px`;
        highlight(e.clientX, e.clientY);
      });
      node.addEventListener('pointerup', (e) => {
        if (drag?.node !== node) return;
        const zone = zoneAt(e.clientX, e.clientY);
        cleanup();
        if (zone) drop(f, zone.dataset.cat);
      });
      node.addEventListener('pointercancel', () => { if (drag?.node === node) cleanup(); });
      return node;
    }
    function drop(f, cat) {
      const node = bank.querySelector(`[data-id="${f.id}"]`);
      if (!node) return;
      if (f.cat !== cat) {
        missed.add(f.id);
        feedback.textContent = local('Try again 😊 Choose the correct box.', 'Cuba lagi 😊 Pilih kotak yang betul.');
        feedback.style.color = '#E53935';
        api.sfx.matchWrong();
        return;
      }
      attempts.push({ q: f.en, a: cat, ok: !missed.has(f.id) });
      zones.find((z) => z.dataset.cat === cat).querySelector('.transport-zone-items').append(el('div.transport-zone-thumb', {}, photo(f)));
      node.remove(); selected = null;
      api.sfx.matchRight();
      feedback.textContent = local('Correct! 🌟', 'Betul! 🌟'); feedback.style.color = '#2E7D32';
      const left = bank.children.length;
      leftEl.textContent = left;
      if (left > 0) return;
      feedback.textContent = local('Great! All pictures are sorted. 🎉', 'Hebat! Semua gambar sudah diasingkan. 🎉');
      later(() => {
        if (set < 4) { set += 1; render(); return; }
        finishGame(api, local('Congratulations! You completed all 5 sets! 🎉', 'Tahniah! Anda telah lengkapkan semua 5 set! 🎉'),
          { correct: attempts.filter((a) => a.ok).length, total: attempts.length, items: attempts });
      }, 700);
    }
    function render() {
      selected = null;
      setEl.textContent = set + 1;
      leftEl.textContent = sets[set].length;
      feedback.textContent = '';
      zones.forEach((z) => z.querySelector('.transport-zone-items').replaceChildren());
      bank.replaceChildren(...sets[set].map(item)); // the original keeps each set's shuffled order here
    }
    render();
  }

  const mode = config.mode || 'fruit';
  if (mode === 'sort') sort();
  else learn(mode === 'vegetable' ? 'vegetable' : 'fruit');
  return () => { alive = false; };
}
