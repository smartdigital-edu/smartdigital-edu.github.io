/**
 * Animals module – ported from the original Kiddora site (Learn Animal, Match the Animal,
 * Find the Animal, Complete the Animal). Same lists, texts, voice rates, timings and layout.
 * config.mode: 'learn' | 'match' | 'find' | 'complete'.
 */
import { el, cssUrl } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { header, backBtn, finishGame } from './n123kit.js';
import { animals, categories, completePool, distinctPics } from './animalData.js';
import { ropeMatch, audioButton } from './matchRope.js';
import './n123.css';
import './colourMatch.css';
import './animals.css';

const PLANK = 'images/kiddora/kd/plank.webp';

export default function animalsGame(root, config, api) {
  const ms = api.lang === 'ms';
  const local = (en, bm) => (ms ? bm : en);
  const name = (a) => local(a.en, a.bm);
  // The original speaks every animal line at rate 0.4.
  const speak = (text, rate = 0.4) => api.speak(text, { rate, pitch: 1 });
  const click = () => api.sfx.matchGrab();
  const toMenu = () => api.navigate(api.back);
  const mode = config.mode || 'learn';
  let alive = true;
  const later = (fn, ms2) => setTimeout(() => { if (alive && root.isConnected) fn(); }, ms2);
  const show = (...nodes) => root.replaceChildren(...nodes);

  /** The original's count screen: title, prompt, 5 / 10 / 15 / 20, Back. */
  function countScreen(title, prompt, start) {
    show(el('div.kd.kd-animal', {},
      el('h2.kd-title.purple', { 'aria-hidden': 'true' }, title),
      el('p.kd-sub.animal-lead', prompt),
      el('div.kd-count-grid.animal-count', {}, ...[5, 10, 15, 20].map((n) =>
        el('button.kd-count-btn', { type: 'button', onclick: () => { click(); start(n); } }, String(n)))),
      backBtn(api, toMenu)));
  }

  // The original photo when there is one, else the emoji.
  const pic = (a, cls = 'animal-pic') => (a.img
    ? el(`span.${cls}.has-photo`, {}, el('img', { src: a.img, alt: name(a), draggable: 'false' }))
    : el(`span.${cls}`, { role: 'img', 'aria-label': name(a) }, a.emoji));

  // ---------------------------------------------------------------- Learn
  function learnCategories() {
    show(el('div.kd.kd-animal', {},
      el('h2.kd-title.purple', { 'aria-hidden': 'true' }, local('Learn Animal Categories 🐾', 'Kategori Haiwan 🐾')),
      el('p.kd-sub.animal-lead', local('Select a category to learn animal names!', 'Pilih kategori untuk belajar nama haiwan!')),
      el('div.animal-cat-grid', {}, ...categories.map((c) =>
        el('button.animal-cat-btn', { type: 'button', onclick: () => { click(); learnCards(c); } }, local(c.en, c.ms)))),
      backBtn(api, toMenu)));
  }

  function learnCards(cat) {
    const list = animals.filter((a) => a.cat === cat.id);
    let i = 0;
    const progress = el('p.kd-sub');
    const picture = el('div.kd-img.animal-flash-img');
    const bm = el('div.animal-flash-bm');
    const en = el('div.animal-flash-en');
    const prev = el('button.kd-btn.red', { type: 'button', onclick: () => { click(); go(-1); } }, '⬅ Prev');
    const next = el('button.kd-btn.green', { type: 'button', onclick: () => { click(); go(1); } });
    const say = () => speak(name(list[i]));
    show(el('div.kd.kd-animal', {},
      el('h2.kd-title', { 'aria-hidden': 'true' }, local(cat.en, cat.ms)), progress,
      el('div.kd-flashcard', {}, picture, bm, en,
        el('button.kd-sound', { type: 'button', onclick: say }, '🔊 Listen / Dengar')),
      el('div.kd-nav', {}, prev, backBtn(api, learnCategories), next)));
    function render() {
      const a = list[i];
      progress.textContent = `Animal ${i + 1} of ${list.length}`;
      picture.replaceChildren(pic(a, 'kd-emoji'));
      picture.classList.toggle('no-pic', !a.pic);
      bm.textContent = a.bm;
      en.textContent = a.en;
      prev.hidden = i === 0;
      next.textContent = i === list.length - 1 ? local('Finish 🏁', 'Tamat 🏁') : 'Next ➡';
      say();
    }
    function go(step) {
      if (step > 0 && i === list.length - 1) {
        window.alert(local('Great job completing this category! 🎉', 'Syabas! Anda telah melengkapkan kategori ini! 🎉'));
        learnCategories();
        return;
      }
      i = Math.max(0, Math.min(list.length - 1, i + step));
      render();
    }
    render();
  }

  // ---------------------------------------------------------------- Match
  function match(pages) {
    // Four animals a page, all different across the game, no two alike on one page.
    const pool = shuffle(animals.filter((a) => a.pic));
    const sets = [];
    let rest = pool;
    for (let p = 0; p < pages; p++) {
      const set = distinctPics(rest, 4);
      sets.push(set);
      rest = rest.filter((a) => !set.includes(a));
    }
    let page = 0, score = 0, done = 0;
    const missed = new Set();
    const attempts = [];
    const pageEl = el('span'); const scoreEl = el('span', '0');
    const left = el('div.colour-match-col.left');
    const right = el('div.colour-match-col.right');
    const canvas = el('canvas.match-canvas', { 'aria-hidden': 'true' });
    const wrapper = el('div.colour-match-wrapper', {}, canvas, el('div.colour-match-container', {}, left, right));
    const game = el('div.kd.kd-colour-match.kd-animal-match', { style: { '--kd-plank': cssUrl(PLANK) } },
      el('div.kd-topbar.animal-bar', {}, el('span', local('Match Animal', 'Padan Haiwan')),
        el('span', local('Page: ', 'Halaman: '), pageEl), el('span', local('Score: ', 'Markah: '), scoreEl)),
      el('p.animal-match-ins', local('Drag a line from the animal name to the correct animal picture!',
        'Tarik garis (drag) dari Nama Haiwan ke Gambar Haiwan yang betul!')),
      wrapper, backBtn(api, toMenu));
    show(game);

    const rope = ropeMatch({
      wrapper, canvas, visual: '.animal-match-pic',
      onGrab: click,
      onTry(from, to) {
        const key = from.dataset.key;
        if (key !== to.dataset.key) {
          api.sfx.matchWrong();
          missed.add(key);
          to.classList.add('wrong-flash');
          later(() => to.classList.remove('wrong-flash'), 400);
          return false;
        }
        api.sfx.matchRight();
        score += 10; scoreEl.textContent = score; done += 1;
        attempts.push({ q: key, a: key, ok: !missed.has(key) });
        if (done === 4) {
          if (page < pages - 1) later(() => { page += 1; render(); }, 700);
          else later(() => finishGame(api, local('🌟 Amazing! You completed all animal match sets!', '🌟 Hebat! Anda telah melengkapkan semua set padanan haiwan!'),
            { correct: attempts.filter((a) => a.ok).length, total: attempts.length, items: attempts }), 500);
        }
        return true;
      },
    });

    function render() {
      done = 0;
      pageEl.textContent = `${page + 1}/${pages}`;
      const set = sets[page];
      left.replaceChildren(...shuffle(set).map((a) => el('div.rope-item.colour-word-item', { 'data-key': a.bm, 'data-side': 'left' },
        el('span.match-colour-name', name(a)),
        audioButton(() => speak(name(a)), `Listen to ${name(a)}`))));
      right.replaceChildren(...shuffle(set).map((a) => el('div.rope-item.colour-swatch-item', { 'data-key': a.bm, 'data-side': 'right' },
        pic(a, 'animal-match-pic'))));
      rope.reset();
    }
    render();
  }

  // ---------------------------------------------------------------- Find
  function find(count) {
    const targets = distinctPics(shuffle(animals), count);
    const questions = targets.map((t) => ({ target: t, options: shuffle([t, ...distinctPics(shuffle(animals.filter((a) => a !== t)), 3, [t])]) }));
    let idx = 0, score = 0;
    const attempts = [];
    const qNum = el('span'); const scoreEl = el('span', '0');
    const question = el('div.animal-question', { 'aria-live': 'polite' });
    const grid = el('div.animal-find-grid');
    show(el('div.kd.kd-animal.kd-animal-find', {},
      el('div.kd-topbar.animal-bar', {}, el('span', local('Find the Animal', 'Cari Haiwan')),
        el('span', local('Question: ', 'Soalan: '), qNum), el('span', local('Score: ', 'Markah: '), scoreEl)),
      el('div.animal-question-row', {}, question,
        el('button.kd-sound.animal-q-sound', { type: 'button', 'aria-label': local('Listen', 'Dengar'), onclick: () => speak(question.textContent) }, '🔊')),
      grid, backBtn(api, toMenu)));

    function advance(delay) {
      later(() => {
        if (idx < count - 1) { idx += 1; render(); return; }
        const pct = Math.round((score / (count * 10)) * 100);
        finishGame(api, local(`🎉 Quiz finished! Score: ${pct}%`, `🎉 Kuiz tamat! Skor anda: ${pct}%`),
          { correct: attempts.filter((a) => a.ok).length, total: attempts.length, items: attempts });
      }, delay);
    }
    function popup(t) {
      const pop = el('div.animal-correct-popup', {},
        el('div.animal-popup-card', {},
          el('div.animal-popup-title', local('Correct answer', 'Jawapan betul')),
          pic(t, 'animal-popup-pic'),
          el('div.animal-popup-name', name(t))));
      document.body.append(pop);
      requestAnimationFrame(() => pop.classList.add('show'));
      setTimeout(() => { pop.classList.remove('show'); setTimeout(() => pop.remove(), 220); }, 2800);
    }
    function render() {
      const { target, options } = questions[idx];
      qNum.textContent = `${idx + 1}/${count}`;
      question.textContent = local(`Which one is the ${target.en}?`, `Yang mana satu ${target.bm}?`);
      speak(question.textContent);
      const cards = options.map((a) => {
        const card = el('button.animal-card', { type: 'button', 'aria-label': name(a) }, pic(a));
        card.onclick = () => {
          cards.forEach((c) => { c.disabled = true; });
          const ok = a === target;
          attempts.push({ q: question.textContent, a: name(a), ok });
          if (ok) {
            api.sfx.matchRight();
            card.classList.add('right');
            score += 10; scoreEl.textContent = score;
            advance(650);
          } else {
            api.sfx.matchWrong();
            card.classList.add('wrong');
            cards[options.indexOf(target)].classList.add('right');
            popup(target);
            advance(3000);
          }
        };
        return card;
      });
      grid.replaceChildren(...cards);
    }
    render();
  }

  // ---------------------------------------------------------------- Complete the Animal
  function complete() {
    const questions = shuffle(completePool);
    const setCount = Math.ceil(questions.length / 5);
    let set = 0, matched = new Set(), drag = null;
    const missed = new Set();
    const attempts = [];
    const setEl = el('span'); const matchedEl = el('span'); const sizeEl = el('span');
    const leftCol = el('div.complete-animal-column');
    const rightCol = el('div.complete-animal-column');
    show(el('div.kd.kd-animal.kd-complete-animal', {},
      el('h2.kd-title.purple', { 'aria-hidden': 'true' }, local('Complete the Animal 🐾', 'Lengkapkan Haiwan 🐾')),
      el('p.complete-animal-ins', local('Drag the right half to complete the animal on the left.', 'Seret bahagian kanan untuk melengkapkan haiwan di sebelah kiri.')),
      el('p.complete-animal-count', 'Set ', setEl, `/${setCount} · `, matchedEl, '/', sizeEl),
      el('div.complete-animal-board', {}, leftCol, rightCol),
      backBtn(api, () => { alive = false; if (drag) detach(drag); drag = null; toMenu(); })));

    const half = (a, i, side) => el(`div.complete-animal-half.${side}`, { 'data-animal': String(i), 'data-side': side,
      'aria-label': local(side === 'left' ? 'Left half' : 'Right half', side === 'left' ? 'Bahagian kiri' : 'Bahagian kanan') },
    el('img.complete-animal-art', { src: a.src, alt: '', draggable: 'false' }));

    function render() {
      matched = new Set();
      const group = questions.slice(set * 5, set * 5 + 5);
      setEl.textContent = set + 1; matchedEl.textContent = '0'; sizeEl.textContent = group.length;
      leftCol.replaceChildren(...group.map((a, i) => el('div.complete-animal-row.left', {}, half(a, set * 5 + i, 'left'))));
      rightCol.replaceChildren(...shuffle(group.map((_, i) => set * 5 + i)).map((i) => {
        const h = half(questions[i], i, 'right');
        h.addEventListener('pointerdown', down);
        return el('div.complete-animal-row.right', {}, h);
      }));
    }
    function down(e) {
      const source = e.currentTarget;
      if (drag || matched.has(source.dataset.animal)) return;
      e.preventDefault(); click();
      const ghost = source.cloneNode(true);
      ghost.classList.add('complete-animal-ghost');
      ghost.style.width = `${source.offsetWidth}px`; ghost.style.height = `${source.offsetHeight}px`;
      document.body.append(ghost);
      source.classList.add('dragging');
      drag = { source, ghost, id: e.pointerId };
      move(e);
      // Like the original, follow the finger on the whole page until it lifts.
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
      document.addEventListener('pointercancel', cancel);
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag.ghost.style.left = `${e.clientX}px`; drag.ghost.style.top = `${e.clientY}px`;
    }
    function detach(d) {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', cancel);
      d.ghost.remove(); d.source.classList.remove('dragging');
    }
    function cancel(e) { if (drag && e.pointerId === drag.id) { detach(drag); drag = null; } }
    function up(e) {
      const d = drag;
      if (!d || e.pointerId !== d.id) return;
      detach(d); drag = null;
      // Accept a drop on a left half, or just beside its cut edge, as the original does.
      const lefts = [...leftCol.querySelectorAll('.complete-animal-half.left:not(.matched)')];
      const target = lefts.find((h) => {
        const r = h.getBoundingClientRect();
        return e.clientX >= r.left && e.clientX <= r.right + r.width && e.clientY >= r.top && e.clientY <= r.bottom;
      });
      if (!target || !alive) return;
      const key = d.source.dataset.animal;
      if (target.dataset.animal !== key) {
        api.sfx.matchWrong();
        missed.add(key);
        target.classList.add('wrong');
        later(() => target.classList.remove('wrong'), 450);
        return;
      }
      const animal = questions[Number(key)];
      matched.add(key);
      attempts.push({ q: animal.en, a: animal.en, ok: !missed.has(key) });
      target.classList.add('matched'); d.source.classList.add('matched');
      d.source.removeEventListener('pointerdown', down);
      target.parentElement.classList.add('combined');
      target.parentElement.append(d.source);
      d.source.style.pointerEvents = 'none';
      matchedEl.textContent = matched.size;
      api.sfx.matchRight();
      celebrate(animal);
    }
    function celebrate(animal) {
      const label = local(animal.en, animal.bm);
      const sayName = () => speak(label, 0.82);
      const pop = el('div.complete-animal-pop', {},
        el('div.complete-animal-pop-card', {},
          el('div.complete-animal-pop-art', {}, el('img', { src: animal.src, alt: label })),
          el('div.complete-animal-pop-name', label),
          el('button.kd-sound', { type: 'button', 'aria-label': local('Say the animal name', 'Sebut nama haiwan'),
            onclick: (e) => { e.stopPropagation(); sayName(); } }, local('🔊 Listen again', '🔊 Dengar lagi'))));
      document.body.append(pop);
      sayName();
      // The original keeps the picture up until the name has been said (at least 1.85 s).
      setTimeout(() => {
        pop.remove();
        if (!alive || !root.isConnected) return;
        if (matched.size !== Math.min(5, questions.length - set * 5)) return;
        set += 1;
        if (set < setCount) { render(); return; }
        finishGame(api, local('Great job! You completed all the animals! 🎉', 'Tahniah! Semua haiwan berjaya dilengkapkan! 🎉'),
          { correct: attempts.filter((a) => a.ok).length, total: attempts.length, items: attempts });
      }, 2400);
    }
    render();
  }

  if (mode === 'match') countScreen(local('Match the Animal 🖼️', 'Padankan Haiwan 🖼️'), local('Select how many pages/sets you want to play:', 'Pilih berapa halaman/set yang anda mahu main:'), match);
  else if (mode === 'find') countScreen(local('Find the Animal 🔍', 'Cari Haiwan 🔍'), local('Select how many questions you want to play:', 'Pilih berapa soalan yang anda mahu main:'), find);
  else if (mode === 'complete') complete();
  else learnCategories();
}
