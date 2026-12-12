/**
 * Transport module – ported from the original Kiddora site (Let's Learn Transport, Sort the Transport,
 * Guess the Transport, Match the Transport). Same pictures (the owner's), texts, voice, timings and layout.
 * config.mode: 'learn' | 'sort' | 'guess' | 'match'.
 */
import { el } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { backBtn, finishGame } from './n123kit.js';
import './n123.css';
import './transport.css';

const IMG = (id) => `images/kiddora/kd/transport/${id}.webp`;
const transports = [
  ['car', 'land', 'Car', 'Kereta'], ['bus', 'land', 'Bus', 'Bas'], ['train', 'land', 'Train', 'Kereta Api'],
  ['truck', 'land', 'Truck', 'Lori'], ['bicycle', 'land', 'Bicycle', 'Basikal'], ['motorcycle', 'land', 'Motorcycle', 'Motosikal'],
  ['taxi', 'land', 'Taxi', 'Teksi'], ['tractor', 'land', 'Tractor', 'Traktor'], ['van', 'land', 'Van', 'Van'],
  ['aeroplane', 'air', 'Aeroplane', 'Kapal Terbang'], ['helicopter', 'air', 'Helicopter', 'Helikopter'],
  ['balloon', 'air', 'Hot Air Balloon', 'Belon Udara Panas'], ['jet', 'air', 'Jet', 'Jet'], ['seaplane', 'air', 'Seaplane', 'Pesawat Laut'],
  ['rocket', 'air', 'Rocket', 'Roket'], ['airship', 'air', 'Airship', 'Kapal Udara'],
  ['boat', 'water', 'Boat', 'Bot'], ['ship', 'water', 'Ship', 'Kapal'], ['sailboat', 'water', 'Sailboat', 'Bot Layar'],
  ['ferry', 'water', 'Ferry', 'Feri'], ['submarine', 'water', 'Submarine', 'Kapal Selam'], ['kayak', 'water', 'Kayak', 'Kayak'],
  ['yacht', 'water', 'Yacht', 'Kapal Layar Mewah'], ['speedboat', 'water', 'Speedboat', 'Bot Laju'],
].map(([id, cat, en, bm]) => ({ id, cat, en, bm, img: IMG(id) }));
const categories = [
  { id: 'land', icon: '🚗', en: 'Land Transport', bm: 'Pengangkutan Darat', zoneEn: 'Land', zoneBm: 'Darat' },
  { id: 'air', icon: '✈️', en: 'Air Transport', bm: 'Pengangkutan Udara', zoneEn: 'Air', zoneBm: 'Udara' },
  { id: 'water', icon: '🚢', en: 'Water Transport', bm: 'Pengangkutan Air', zoneEn: 'Water', zoneBm: 'Air' },
];
// Match the Transport: each vehicle and the worker who uses it (the original's own pictures).
const pairs = [
  ['police', 'Police car', 'Kereta polis', 'Police officer', 'Polis'], ['fire', 'Fire engine', 'Jentera bomba', 'Firefighter', 'Ahli bomba'],
  ['ambulance', 'Ambulance', 'Ambulans', 'Paramedic', 'Paramedik'], ['bus', 'Bus', 'Bas', 'Bus driver', 'Pemandu bas'],
  ['taxi', 'Taxi', 'Teksi', 'Taxi driver', 'Pemandu teksi'], ['plane', 'Aeroplane', 'Kapal terbang', 'Pilot', 'Juruterbang'],
  ['ship', 'Ship', 'Kapal', 'Sailor', 'Kelasi'], ['tractor', 'Tractor', 'Traktor', 'Farmer', 'Petani'],
  ['garbage', 'Garbage truck', 'Lori sampah', 'Sanitation worker', 'Pekerja pembersihan'],
  ['post', 'Postal motorcycle', 'Motosikal pos', 'Postal worker', 'Posmen'],
].map(([id, vEn, vBm, jEn, jBm]) => ({ id, vehicle: { en: vEn, bm: vBm }, job: { en: jEn, bm: jBm } }));

export default function transportGame(root, config, api) {
  const ms = api.lang === 'ms';
  const local = (en, bm) => (ms ? bm : en);
  const name = (t) => local(t.en, t.bm);
  const click = () => api.sfx.matchGrab();
  const toMenu = () => api.navigate(api.back);
  let alive = true;
  const later = (fn, t) => setTimeout(() => { if (alive && root.isConnected) fn(); }, t);
  const show = (...nodes) => root.replaceChildren(...nodes);
  const yellow = (text) => el('h2.kd-title.transport-yellow', { 'aria-hidden': 'true' }, text);
  const sub = (text) => el('p.kd-sub.transport-sub', text);
  const photo = (t) => el('img', { src: t.img, alt: name(t), draggable: 'false' });

  // ---------------------------------------------------------------- Let's Learn Transport
  function learnCategories() {
    show(el('div.kd.kd-transport', {},
      el('h2.kd-title.purple', { 'aria-hidden': 'true' }, local("Let's Learn Transport 🚗✈️🚢", 'Mari Belajar Pengangkutan 🚗✈️🚢')),
      sub(local('Choose a transport category.', 'Pilih kategori pengangkutan.')),
      el('div.transport-cat-grid', {}, ...categories.map((c) =>
        el('button.transport-cat-btn', { type: 'button', onclick: () => { click(); learn(c); } }, `${c.icon} ${local(c.en, c.bm)}`))),
      backBtn(api, toMenu)));
  }
  function learn(cat) {
    const list = transports.filter((t) => t.cat === cat.id);
    let i = 0;
    const progress = el('p.kd-sub.transport-progress');
    const img = el('img', { alt: '' });
    const bm = el('div.kd-caption.transport-name-bm');
    const en = el('div.transport-name-en');
    const prev = el('button.kd-btn.red', { type: 'button', onclick: () => { click(); if (i > 0) { i -= 1; render(true); } } }, '⬅ Prev');
    const next = el('button.kd-btn.green', { type: 'button', onclick: () => {
      click();
      if (i < list.length - 1) { i += 1; render(true); return; }
      window.alert(local('Great job! You completed this category! 🎉', 'Syabas! Anda telah habiskan kategori ini! 🎉'));
      learnCategories();
    } });
    const say = () => api.speak(name(list[i]), { rate: 0.72, pitch: 1 });
    show(el('div.kd.kd-transport', {},
      el('h2.kd-title', { 'aria-hidden': 'true' }, `${cat.icon} ${local(cat.en, cat.bm)}`), progress,
      el('div.kd-flashcard', {}, el('div.kd-img.transport-flash-img', {}, img), bm, en,
        el('button.kd-sound', { type: 'button', onclick: say }, '🔊 Listen / Dengar')),
      el('div.kd-nav', {}, prev, backBtn(api, () => { click(); learnCategories(); }), next)));
    function render(speak) {
      const t = list[i];
      progress.textContent = local(`Transport ${i + 1} of ${list.length}`, `Kenderaan ${i + 1} daripada ${list.length}`);
      img.src = t.img; img.alt = name(t);
      bm.textContent = t.bm; en.textContent = t.en;
      prev.style.visibility = i === 0 ? 'hidden' : 'visible';
      next.textContent = i === list.length - 1 ? local('Finish 🏁', 'Tamat 🏁') : 'Next ➡';
      if (speak) later(say, 120);
    }
    render(true);
  }

  // ---------------------------------------------------------------- Sort the Transport (5 sets of 6)
  function sort() {
    // Each set has two pictures from every category; a category's pool refills only when fewer than two remain.
    const pools = Object.fromEntries(categories.map((c) => [c.id, shuffle(transports.filter((t) => t.cat === c.id))]));
    const sets = Array.from({ length: 5 }, () => shuffle(categories.flatMap((c) => {
      if (pools[c.id].length < 2) pools[c.id] = shuffle(transports.filter((t) => t.cat === c.id));
      return pools[c.id].splice(0, 2);
    })));
    let set = 0, selected = null, drag = null;
    const missed = new Set();
    const attempts = [];
    const setEl = el('span'); const leftEl = el('span');
    const bank = el('div.transport-sort-bank');
    const feedback = el('div.transport-feedback', { 'aria-live': 'polite' });
    const zones = categories.map((c) => el(`div.transport-sort-zone.zone-${c.id}`, { 'data-cat': c.id, 'data-icon': c.icon },
      el('div.transport-zone-title', `${c.icon} ${local(c.zoneEn, c.zoneBm)}`), el('div.transport-zone-items')));
    zones.forEach((z) => z.addEventListener('click', () => { if (selected) drop(selected, z.dataset.cat); }));
    show(el('div.kd.kd-transport.kd-transport-sort', {},
      yellow(local('Sort the Transport 🚗✈️🚢', 'Asingkan Pengangkutan 🚗✈️🚢')),
      sub(local('Drag all 6 transport pictures into the correct box.', 'Seret semua 6 gambar kenderaan ke dalam kotak yang betul.')),
      el('div.transport-status', {}, el('span', 'Set: ', setEl, '/5'), el('span', local('Left', 'Baki'), ': ', leftEl)),
      bank, el('div.transport-sort-zones', {}, ...zones), feedback, backBtn(api, () => { cleanup(); toMenu(); })));

    const zoneAt = (x, y) => document.elementFromPoint(x, y)?.closest('.transport-sort-zone');
    const highlight = (x, y) => { zones.forEach((z) => z.classList.remove('drag-over')); zoneAt(x, y)?.classList.add('drag-over'); };
    function cleanup() {
      zones.forEach((z) => z.classList.remove('drag-over'));
      if (drag) { drag.node.classList.remove('dragging'); drag.float.remove(); drag = null; }
    }
    function item(t) {
      const node = el('div.transport-sort-item', { 'data-id': t.id, title: name(t) }, photo(t));
      node.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        selected = t;
        bank.querySelectorAll('.transport-sort-item').forEach((x) => x.classList.remove('selected'));
        node.classList.add('selected', 'dragging');
        try { node.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
        const r = node.getBoundingClientRect();
        const float = el('div.transport-sort-floating', { 'aria-hidden': 'true' }, photo(t));
        Object.assign(float.style, { width: `${r.width}px`, height: `${r.height}px`, left: `${e.clientX}px`, top: `${e.clientY}px` });
        document.body.append(float);
        drag = { node, float, moved: false, x: e.clientX, y: e.clientY };
        highlight(e.clientX, e.clientY);
      });
      node.addEventListener('pointermove', (e) => {
        if (drag?.node !== node) return;
        e.preventDefault();
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) drag.moved = true;
        drag.float.style.left = `${e.clientX}px`; drag.float.style.top = `${e.clientY}px`;
        highlight(e.clientX, e.clientY);
      });
      node.addEventListener('pointerup', (e) => {
        if (drag?.node !== node) return;
        const zone = zoneAt(e.clientX, e.clientY);
        cleanup();
        if (zone) drop(t, zone.dataset.cat);
      });
      node.addEventListener('pointercancel', () => { if (drag?.node === node) cleanup(); });
      return node;
    }
    function drop(t, cat) {
      const node = bank.querySelector(`[data-id="${t.id}"]`);
      if (!node) return;
      if (t.cat !== cat) {
        missed.add(t.id);
        feedback.textContent = local('Try again 😊 Choose the correct box.', 'Cuba lagi 😊 Pilih kotak yang betul.');
        feedback.style.color = '#E53935';
        api.sfx.matchWrong();
        return;
      }
      attempts.push({ q: t.en, a: cat, ok: !missed.has(t.id) });
      zones.find((z) => z.dataset.cat === cat).querySelector('.transport-zone-items').append(el('div.transport-zone-thumb', {}, photo(t)));
      node.remove(); selected = null;
      feedback.textContent = local('Correct! 🌟', 'Betul! 🌟'); feedback.style.color = '#2E7D32';
      api.sfx.matchRight();
      const left = bank.children.length;
      leftEl.textContent = left;
      if (left > 0) return;
      feedback.textContent = local('Great! All transport pictures are sorted. 🎉', 'Hebat! Semua kenderaan sudah diasingkan. 🎉');
      // On to the next set by itself, as the original does.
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
      bank.replaceChildren(...shuffle(sets[set]).map(item));
    }
    render();
  }

  // ---------------------------------------------------------------- Guess the Transport (5 sets of 4 pictures)
  function guess() {
    const targets = shuffle(transports).slice(0, 20);
    const sets = Array.from({ length: 5 }, (_, i) => targets.slice(i * 4, i * 4 + 4));
    let set = 0, score = 0, answered = 0;
    const attempts = [];
    const setEl = el('span'); const scoreEl = el('span', '0');
    const grid = el('div.transport-guess-grid');
    const feedback = el('div.transport-feedback', { 'aria-live': 'polite' });
    show(el('div.kd.kd-transport.kd-transport-guess', {},
      yellow(local('Guess the Transport ✅', 'Teka Pengangkutan ✅')),
      sub(local('Look at each picture and tick the correct transport name.', 'Lihat setiap gambar dan tandakan nama kenderaan yang betul.')),
      el('div.transport-status', {}, el('span', 'Set: ', setEl, '/5'), el('span', local('Score', 'Skor'), ': ', scoreEl, '/20')),
      grid, feedback, backBtn(api, toMenu)));

    const phone = () => window.innerWidth <= 768;
    function card(target) {
      const c = el('div.transport-guess-card', {}, el('img.transport-guess-img', { src: target.img, alt: 'Transport', draggable: 'false' }));
      const choices = shuffle([target, ...shuffle(transports.filter((t) => t !== target)).slice(0, 2)]);
      const buttons = choices.map((choice) => el('button.transport-guess-option', { type: 'button', onclick: () => answer(c, target, choice, buttons) }, `☐ ${name(choice)}`));
      c.append(el('div.transport-guess-options', {}, ...buttons));
      c.choices = choices;
      return c;
    }
    function answer(c, target, choice, buttons) {
      if (c.classList.contains('answered')) return;
      c.classList.add('answered'); answered += 1;
      buttons.forEach((b, i) => {
        b.disabled = true;
        const t = c.choices[i];
        b.textContent = `${t === target ? '✓' : '☐'} ${name(t)}`;
        if (t === target) b.classList.add('correct');
      });
      const ok = choice === target;
      attempts.push({ q: target.en, a: choice.en, ok });
      if (ok) { score += 1; api.sfx.matchRight(); }
      else {
        const b = buttons[c.choices.indexOf(choice)];
        b.classList.add('wrong'); b.textContent = `✕ ${name(choice)}`;
        api.sfx.matchWrong();
      }
      scoreEl.textContent = score;
      // Phone: right answer → scroll on to the next picture; wrong → keep the right answer showing for 2 seconds first.
      if (answered < 4) {
        if (phone()) later(() => c.nextElementSibling?.scrollIntoView({ behavior: 'smooth', block: 'center' }), ok ? 350 : 2000);
        return;
      }
      feedback.textContent = local('Set complete! 🌟', 'Set selesai! 🌟'); feedback.style.color = '#2E7D32';
      later(() => {
        if (set < 4) {
          set += 1; render();
          if (phone()) grid.firstElementChild?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
        const pct = Math.round((score / 20) * 100);
        finishGame(api, local(`🎉 Finished! Your score: ${score}/20 (${pct}%)`, `🎉 Selesai! Skor anda: ${score}/20 (${pct}%)`),
          { correct: score, total: 20, items: attempts });
      }, ok ? 700 : 2000);
    }
    function render() {
      answered = 0;
      setEl.textContent = set + 1;
      feedback.textContent = '';
      grid.replaceChildren(...sets[set].map(card));
    }
    render();
  }

  // ---------------------------------------------------------------- Match the Transport (vehicle ↔ worker, 2 sets of 5)
  function match() {
    const all = shuffle(pairs);
    const sets = [all.slice(0, 5), all.slice(5)];
    let set = 0, matched = new Set(), selected = null, drag = null, complete = false;
    const missed = new Set();
    const attempts = [];
    const setEl = el('span'); const matchedEl = el('span');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'mt-lines'); svg.setAttribute('aria-hidden', 'true');
    const left = el('div.mt-column'); const right = el('div.mt-column');
    const board = el('div.mt-board', {}, svg, left, right);
    const feedback = el('p.mt-feedback', { role: 'status', 'aria-live': 'polite' });
    show(el('div.kd.kd-transport.kd-transport-match', {},
      el('h2.kd-title.purple', { 'aria-hidden': 'true' }, local('Match the Transport 🚗', 'Padankan Kenderaan 🚗')),
      el('div.mt-status', {}, setEl, matchedEl), board, feedback,
      backBtn(api, () => { click(); alive = false; toMenu(); }, local('Back ↩️', 'Kembali ↩️'))));

    const choose = (b) => { selected?.classList.remove('selected'); selected = b; b?.classList.add('selected'); };
    const anchor = (b) => {
      const r = b.querySelector('.mt-port').getBoundingClientRect(), o = board.getBoundingClientRect();
      return { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top };
    };
    function line(a, b, colour, dashed) {
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      Object.entries({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: colour, 'stroke-width': 4, 'stroke-linecap': 'round' }).forEach(([k, v]) => l.setAttribute(k, v));
      if (dashed) l.setAttribute('stroke-dasharray', '7 6');
      svg.append(l);
    }
    function draw() {
      if (!board.isConnected) return;
      const r = board.getBoundingClientRect();
      svg.replaceChildren(); svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
      matched.forEach((id) => line(anchor(left.querySelector(`[data-id="${id}"]`)), anchor(right.querySelector(`[data-id="${id}"]`)), '#269855'));
      if (drag?.moved) line(anchor(drag.b), { x: drag.x - r.left, y: drag.y - r.top }, '#8454e8', true);
    }
    // Accept the whole touch area round a connection point, including the gap outside the picture.
    function targetAt(x, y, source) {
      let nearest = null, distance = Infinity;
      board.querySelectorAll('.mt-choice').forEach((b) => {
        if (b.dataset.side === source.dataset.side || matched.has(b.dataset.id)) return;
        const r = b.querySelector('.mt-port').getBoundingClientRect();
        const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
        if (d <= 30 && d < distance) { nearest = b; distance = d; }
      });
      return nearest || document.elementFromPoint(x, y)?.closest('.mt-choice');
    }
    function status() {
      setEl.textContent = `Set ${set + 1} / 2`;
      matchedEl.textContent = `${local('Matched', 'Padanan')}: ${matched.size} / 5`;
    }
    function pair(a, b) {
      if (!a || !b || a.dataset.side === b.dataset.side || matched.has(a.dataset.id) || matched.has(b.dataset.id)) return;
      if (a.dataset.id !== b.dataset.id) {
        missed.add(a.dataset.id); // the picture the child started from
        feedback.textContent = local('Try again!', 'Cuba lagi!');
        api.sfx.matchWrong();
        choose(null); return;
      }
      const id = a.dataset.id;
      matched.add(id); a.classList.add('matched'); b.classList.add('matched');
      attempts.push({ q: id, a: id, ok: !missed.has(id) });
      choose(null); status();
      feedback.textContent = local('Correct! 🌟', 'Betul! 🌟');
      api.sfx.matchRight();
      api.speak(local('Correct!', 'Betul!'), { lang: ms ? 'ms' : 'en' });
      draw();
      if (matched.size < 5) return;
      feedback.textContent = set === 0 ? local('Excellent! Next set…', 'Hebat! Set seterusnya…') : local('Excellent! All matches correct!', 'Hebat! Semua padanan betul!');
      complete = true;
      later(() => {
        if (set === 0) { set = 1; render(); return; }
        const pop = el('div.mt-complete', { role: 'dialog', 'aria-modal': 'true' }, el('div', local('🎉 All Done!', '🎉 Semua Selesai!')));
        document.body.append(pop);
        api.sfx.applause?.();
        api.speak(local('All Done!', 'Semua selesai!'), { lang: ms ? 'ms' : 'en' });
        setTimeout(() => {
          pop.remove();
          if (!alive || !root.isConnected) return;
          api.finish({ correct: attempts.filter((x) => x.ok).length, total: attempts.length, items: attempts });
        }, 2000);
      }, 1200);
    }
    function select(b) {
      if (matched.has(b.dataset.id) || complete) return;
      if (!selected || selected.dataset.side === b.dataset.side) { choose(selected === b ? null : b); return; }
      pair(selected, b);
    }
    function choice(p, side) {
      const word = p[side === 'left' ? 'vehicle' : 'job'];
      const b = el('button.mt-choice', { type: 'button', 'data-id': p.id, 'data-side': side, 'aria-label': local(word.en, word.bm) },
        el('img', { src: `images/kiddora/kd/transport/match/${p.id}-${side === 'left' ? 'vehicle' : 'job'}.webp`, alt: local(word.en, word.bm), draggable: 'false' }),
        el('span.mt-label', local(word.en, word.bm)), el('span.mt-port', { 'aria-hidden': 'true' }));
      b.addEventListener('pointerdown', (e) => {
        if (e.button > 0) return;
        click();
        if (matched.has(p.id) || complete) return;
        e.preventDefault();
        drag = { b, pointer: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
        window.addEventListener('pointermove', move, { passive: false });
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', cancel);
      });
      b.addEventListener('click', (e) => { if (e.detail === 0) { click(); select(b); } }); // keyboard
      return b;
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.pointer) return;
      e.preventDefault();
      drag.x = e.clientX; drag.y = e.clientY;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 5) drag.moved = true;
      draw();
    }
    function stop() {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    }
    function cancel() { stop(); drag = null; draw(); }
    function up(e) {
      if (!drag || e.pointerId !== drag.pointer) return;
      const d = drag; drag = null; stop();
      if (d.moved) {
        const target = targetAt(e.clientX, e.clientY, d.b);
        if (target && target !== d.b) { click(); pair(d.b, target); }
        choose(null);
      } else select(d.b);
      draw();
    }
    function render() {
      matched = new Set(); complete = false; drag = null; choose(null);
      feedback.textContent = '';
      left.replaceChildren(...shuffle(sets[set]).map((p) => choice(p, 'left')));
      right.replaceChildren(...shuffle(sets[set]).map((p) => choice(p, 'right')));
      status();
      requestAnimationFrame(draw);
    }
    new ResizeObserver(() => draw()).observe(board);
    render();
  }

  const mode = config.mode || 'learn';
  if (mode === 'sort') sort();
  else if (mode === 'guess') guess();
  else if (mode === 'match') match();
  else learnCategories();
  return () => { alive = false; };
}
