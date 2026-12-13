/**
 * Body Parts module – ported from the original Kiddora site (Learn the Body Part, Choose the Body Part,
 * Match the Body Part, Label the Body Part). Same pictures (the owner's), texts, voice, timings and layout.
 * config.mode: 'learn' | 'choose' | 'match' | 'label'.
 */
import { el, cssUrl } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { header, backBtn, finishGame } from './n123kit.js';
import { ropeMatch, audioButton } from './matchRope.js';
import './n123.css';
import './colourMatch.css';
import './animals.css';
import './body.css';

const PLANK = 'images/kiddora/kd/plank.webp';
const IMG = (id) => `images/kiddora/kd/body/${id}.webp`;

const parts = [
  ['head', 'Head', 'Kepala', 'Our head is at the top of our body.', 'Kepala berada di bahagian atas badan kita.'],
  ['hair', 'Hair', 'Rambut', 'Hair grows on our head.', 'Rambut tumbuh di atas kepala kita.'],
  ['eyebrow', 'Eyebrows', 'Kening', 'Our eyebrows are above our eyes.', 'Kening berada di atas mata kita.'],
  ['eye', 'Eyes', 'Mata', 'We use our eyes to see.', 'Kita menggunakan mata untuk melihat.'],
  ['ear', 'Ears', 'Telinga', 'We use our ears to hear.', 'Kita menggunakan telinga untuk mendengar.'],
  ['nose', 'Nose', 'Hidung', 'We use our nose to smell.', 'Kita menggunakan hidung untuk menghidu.'],
  ['mouth', 'Mouth', 'Mulut', 'We use our mouth to eat and speak.', 'Kita menggunakan mulut untuk makan dan bercakap.'],
  ['tongue', 'Tongue', 'Lidah', 'Our tongue helps us taste and speak.', 'Lidah membantu kita merasa dan bercakap.'],
  ['teeth', 'Teeth', 'Gigi', 'Our teeth help us bite and chew food.', 'Gigi membantu kita menggigit dan mengunyah makanan.'],
  ['neck', 'Neck', 'Leher', 'Our neck connects our head to our body.', 'Leher menghubungkan kepala dengan badan.'],
  ['arm', 'Arm', 'Lengan', 'We use our arms to reach and carry.', 'Kita menggunakan lengan untuk mencapai dan membawa.'],
  ['hand', 'Hand', 'Tangan', 'We use our hands to hold and touch.', 'Kita menggunakan tangan untuk memegang dan menyentuh.'],
  ['finger', 'Fingers', 'Jari', 'Fingers help us pick up small things.', 'Jari membantu kita mengambil benda kecil.'],
  ['stomach', 'Stomach', 'Perut', 'Our stomach is in the middle part of our body.', 'Perut berada di bahagian tengah badan kita.'],
  ['knee', 'Knee', 'Lutut', 'Our knees help our legs bend.', 'Lutut membantu kaki kita membengkok.'],
  ['leg', 'Leg', 'Kaki', 'Our legs help us stand and walk.', 'Kaki membantu kita berdiri dan berjalan.'],
].map(([id, en, ms, descEn, descMs]) => ({ id, en, ms, descEn, descMs, img: IMG(id) }));

// Label the Body Part: 14 answer boxes on the original picture (x, y, w, h in its 573 x 849 panel).
const labels = [
  ['head', 'Kepala', 'Head', 50, 12, 134, 46], ['eye', 'Mata', 'Eyes', 40, 91, 130, 47],
  ['cheek', 'Pipi', 'Cheek', 45, 150, 137, 47], ['chin', 'Dagu', 'Chin', 71, 203, 133, 49],
  ['nose', 'Hidung', 'Nose', 412, 70, 138, 49], ['ear', 'Telinga', 'Ear', 433, 129, 124, 45],
  ['mouth', 'Mulut', 'Mouth', 363, 181, 140, 45], ['shoulder', 'Bahu', 'Shoulder', 432, 244, 130, 49],
  ['arm', 'Lengan', 'Arm', 15, 331, 122, 49], ['elbow', 'Siku', 'Elbow', 450, 374, 113, 50],
  ['hand', 'Tangan', 'Hand', 9, 480, 86, 48], ['thigh', 'Peha', 'Thigh', 21, 586, 147, 49],
  ['calf', 'Betis', 'Calf', 415, 660, 143, 49], ['foot', 'Kaki', 'Foot', 16, 758, 144, 54],
];

export default function bodyGame(root, config, api) {
  const ms = api.lang === 'ms';
  const local = (en, bm) => (ms ? bm : en);
  const name = (p) => local(p.en, p.ms);
  const speak = (text) => api.speak(text, { rate: 0.72, pitch: 1 }); // the original's speakBody
  const click = () => api.sfx.matchGrab();
  const toMenu = () => api.navigate(api.back);
  let alive = true;
  const later = (fn, t) => setTimeout(() => { if (alive && root.isConnected) fn(); }, t);
  const show = (...nodes) => root.replaceChildren(...nodes);
  const photo = (p, cls) => el(`span.${cls}.has-photo`, {}, el('img', { src: p.img, alt: name(p), draggable: 'false' }));

  // ---------------------------------------------------------------- Learn (loops round, no score)
  function learn() {
    let i = 0;
    const progress = el('div.body-progress', { 'aria-live': 'polite' });
    const visual = el('div.body-learn-visual');
    const nm = el('div.body-learn-name');
    const desc = el('div.body-learn-desc');
    const say = () => { const p = parts[i]; speak(`${name(p)}. ${local(p.descEn, p.descMs)}`); };
    const go = (step) => { click(); i = (i + step + parts.length) % parts.length; render(); say(); };
    show(el('div.kd.kd-body', {},
      el('h2.kd-title.purple', { 'aria-hidden': 'true' }, local('Learn the Body Part 🧒', 'Belajar Anggota Badan 🧒')),
      progress,
      el('div.body-learn-card', {}, visual, nm, desc, el('button.kd-sound', { type: 'button', onclick: say }, local('🔊 Listen', '🔊 Dengar'))),
      el('div.kd-nav', {},
        el('button.kd-btn', { type: 'button', onclick: () => go(-1) }, '⬅ Prev'),
        backBtn(api, toMenu),
        el('button.kd-btn.green', { type: 'button', onclick: () => go(1) }, 'Next ➡'))));
    function render() {
      const p = parts[i];
      progress.textContent = `${local('Body Part', 'Anggota Badan')} ${i + 1} / ${parts.length}`;
      visual.replaceChildren(el('img', { src: p.img, alt: name(p) }));
      nm.textContent = name(p);
      desc.textContent = local(p.descEn, p.descMs);
    }
    render();
    later(say, 180);
  }

  // ---------------------------------------------------------------- Choose (10 questions)
  function choose() {
    const order = shuffle(parts).slice(0, 10);
    let idx = 0, score = 0;
    const attempts = [];
    const h = header(local('Choose the Body Part 🔎', 'Pilih Anggota Badan 🔎'));
    const question = el('div.body-question', { 'aria-live': 'polite' });
    const grid = el('div.animal-find-grid');
    show(el('div.kd.kd-body.kd-body-choose', {},
      h.title, el('div.body-progress', {}, h.progress, ' · ⭐ ', h.score), question,
      el('button.kd-sound', { type: 'button', onclick: () => speak(question.textContent) }, local('🔊 Listen', '🔊 Dengar')),
      grid, backBtn(api, toMenu)));

    function advance(delay) {
      later(() => {
        if (idx < order.length - 1) { idx += 1; render(); speak(question.textContent); return; }
        const pct = Math.round((score / (order.length * 10)) * 100);
        finishGame(api, local(`🎉 Quiz finished! Score: ${pct}%`, `🎉 Kuiz tamat! Skor anda: ${pct}%`),
          { correct: attempts.filter((a) => a.ok).length, total: attempts.length, items: attempts });
      }, delay);
    }
    function popup(t) {
      const pop = el('div.animal-correct-popup', {},
        el('div.animal-popup-card', {},
          el('div.animal-popup-title', local('Correct answer', 'Jawapan betul')),
          photo(t, 'animal-popup-pic'),
          el('div.animal-popup-name', name(t))));
      document.body.append(pop);
      requestAnimationFrame(() => pop.classList.add('show'));
      setTimeout(() => { pop.classList.remove('show'); setTimeout(() => pop.remove(), 220); }, 2800);
    }
    function render() {
      const target = order[idx];
      h.progress.textContent = `${local('Question', 'Soalan')} ${idx + 1} / ${order.length}`;
      question.textContent = local(`Which one is the ${target.en.toLowerCase()}?`, `Yang mana satu ${target.ms.toLowerCase()}?`);
      const options = shuffle([target, ...shuffle(parts.filter((p) => p !== target)).slice(0, 3)]);
      const cards = options.map((p) => {
        const card = el('button.animal-card', { type: 'button', 'aria-label': name(p) }, photo(p, 'animal-pic'));
        card.onclick = () => {
          cards.forEach((c) => { c.disabled = true; });
          const ok = p === target;
          attempts.push({ q: question.textContent, a: name(p), ok });
          if (ok) {
            api.sfx.matchRight(); card.classList.add('right');
            score += 10; h.score.textContent = score;
            advance(650);
          } else {
            api.sfx.matchWrong(); card.classList.add('wrong');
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
    later(() => speak(question.textContent), 180);
  }

  // ---------------------------------------------------------------- Match (rope, 4 a page)
  function matchCount() {
    show(el('div.kd.kd-body', {},
      el('h2.kd-title.purple', { 'aria-hidden': 'true' }, local('Match the Body Part 🧩', 'Padankan Anggota Badan 🧩')),
      el('p.kd-sub.animal-lead', local('Select how many pages/sets you want to play:', 'Pilih berapa halaman/set yang mahu dimainkan:')),
      el('div.kd-count-grid.animal-count', {}, ...[5, 10, 15, 20].map((n) =>
        el('button.kd-count-btn', { type: 'button', onclick: () => { click(); match(n); } }, String(n)))),
      backBtn(api, toMenu)));
  }
  function match(pages) {
    const sets = Array.from({ length: pages }, () => shuffle(parts).slice(0, 4)); // as the original: a fresh 4 each page
    let page = 0, score = 0, done = 0;
    const missed = new Set();
    const attempts = [];
    const pageEl = el('span'); const scoreEl = el('span', '0');
    const left = el('div.colour-match-col.left');
    const right = el('div.colour-match-col.right');
    const canvas = el('canvas.match-canvas', { 'aria-hidden': 'true' });
    const wrapper = el('div.colour-match-wrapper', {}, canvas, el('div.colour-match-container', {}, left, right));
    show(el('div.kd.kd-colour-match.kd-animal-match', { style: { '--kd-plank': cssUrl(PLANK) } },
      el('div.kd-topbar.animal-bar', {}, el('span', local('Match Body Part', 'Padankan Anggota Badan')),
        el('span', local('Page', 'Halaman'), ': ', pageEl), el('span', local('Score', 'Skor'), ': ', scoreEl)),
      el('p.animal-match-ins', local('Drag a line from the body part name to the correct picture!', 'Tarik garis dari nama anggota badan ke gambar yang betul!')),
      wrapper, backBtn(api, toMenu)));

    const rope = ropeMatch({
      wrapper, canvas, visual: '.animal-match-pic', onGrab: click,
      onTry(from, to) {
        const key = from.dataset.key;
        if (key !== to.dataset.key) {
          api.sfx.matchWrong(); missed.add(key);
          to.classList.add('wrong-flash'); later(() => to.classList.remove('wrong-flash'), 400);
          return false;
        }
        api.sfx.matchRight();
        score += 10; scoreEl.textContent = score; done += 1;
        attempts.push({ q: key, a: key, ok: !missed.has(key) });
        if (done === 4) {
          missed.clear(); // a part can come back on a later page
          if (page < pages - 1) later(() => { page += 1; render(); }, 700);
          else later(() => finishGame(api, local('🌟 Amazing! You completed all body part match sets!', '🌟 Hebat! Anda telah melengkapkan semua set padanan anggota badan!'),
            { correct: attempts.filter((a) => a.ok).length, total: attempts.length, items: attempts }), 500);
        }
        return true;
      },
    });
    function render() {
      done = 0;
      pageEl.textContent = `${page + 1}/${pages}`;
      const set = sets[page];
      left.replaceChildren(...shuffle(set).map((p) => el('div.rope-item.colour-word-item', { 'data-key': p.id, 'data-side': 'left' },
        el('span.match-colour-name', name(p)), audioButton(() => speak(name(p)), `Listen to ${name(p)}`))));
      right.replaceChildren(...shuffle(set).map((p) => el('div.rope-item.colour-swatch-item', { 'data-key': p.id, 'data-side': 'right' },
        photo(p, 'animal-match-pic'))));
      rope.reset();
    }
    render();
  }

  // ---------------------------------------------------------------- Label (drag 14 answers onto the picture)
  function label() {
    const done = new Set();
    const missed = new Set();
    let drag = null, finished = false;
    const word = (p) => local(p[2], p[1]);
    const progress = el('div.body-progress', { 'aria-live': 'polite' }, `0 / ${labels.length}`);
    const message = el('p.lb-message', { role: 'status', 'aria-live': 'polite' }, local('Drag an answer into a box.', 'Seret jawapan ke kotak.'));
    const board = el('div.lb-picture', {}, el('img', { src: IMG('label-child'), alt: local('Child with arrows pointing to 14 body parts', 'Kanak-kanak dengan anak panah menunjukkan 14 anggota badan'), draggable: 'false' }));
    const targets = labels.map((p, i) => {
      const t = el('div.lb-target', { 'data-part': p[0], 'aria-label': local('Answer box ', 'Kotak jawapan ') + (i + 1) });
      Object.assign(t.style, { left: `${(p[3] / 573) * 100}%`, top: `${(p[4] / 849) * 100}%`, width: `${(p[5] / 573) * 100}%`, height: `${(p[6] / 849) * 100}%` });
      board.append(t);
      return t;
    });
    const bank = el('div.lb-bank', { 'aria-label': local('Answer choices', 'Pilihan jawapan') });
    show(el('div.kd.kd-body.kd-body-label', {},
      el('h2.kd-title.purple', { 'aria-hidden': 'true' }, local('Label the Body Part 🏷️', 'Label Anggota Badan 🏷️')),
      el('p.lb-instruction', local('Drag each answer below into the correct body part box.', 'Seret jawapan dari bawah ke kotak anggota badan yang betul.')),
      // Picture on the left, answers on the right on wide screens (stacked on phones), so it fits one screen.
      el('div.lb-play', {}, board,
        el('div.lb-side', {}, progress, message, bank,
          el('div.lb-actions', {},
            el('button.kd-btn.lb-reset', { type: 'button', onclick: () => { click(); label(); } }, local('Reset 🔄', 'Ulang 🔄')),
            backBtn(api, () => { alive = false; cancel(); toMenu(); }, local('Back ↩️', 'Kembali ↩️')))))));

    shuffle(labels).forEach((p) => {
      const b = el('button.lb-choice', { type: 'button', 'data-answer': p[0] }, word(p));
      b.addEventListener('pointerdown', (e) => {
        if ((e.button !== 0 && e.pointerType !== 'touch') || b.disabled || finished) return;
        e.preventDefault(); click(); cancel();
        drag = { id: p[0], pointer: e.pointerId, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, button: b, active: false };
        window.addEventListener('pointermove', move, true);
        window.addEventListener('pointerup', up, true);
        window.addEventListener('pointercancel', cancel, true);
      });
      bank.append(b);
    });

    function targetAt(x, y) {
      let best = null, distance = Infinity;
      targets.forEach((t) => {
        if (done.has(t.dataset.part)) return;
        const r = t.getBoundingClientRect(), pad = 10;
        if (x < r.left - pad || x > r.right + pad || y < r.top - pad || y > r.bottom + pad) return;
        const d = Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2);
        if (d < distance) { distance = d; best = t; }
      });
      return best;
    }
    function hover() {
      targets.forEach((t) => t.classList.remove('lb-over'));
      if (drag?.active) targetAt(drag.x, drag.y)?.classList.add('lb-over');
    }
    function move(e) {
      if (!drag || drag.pointer !== e.pointerId) return;
      e.preventDefault();
      drag.x = e.clientX; drag.y = e.clientY;
      if (!drag.active && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 4) {
        drag.active = true;
        drag.button.classList.add('lb-dragging');
        drag.ghost = drag.button.cloneNode(true);
        drag.ghost.classList.remove('lb-dragging'); drag.ghost.classList.add('lb-ghost');
        drag.ghost.setAttribute('aria-hidden', 'true');
        document.body.append(drag.ghost);
      }
      if (!drag.active) return;
      drag.ghost.style.left = `${e.clientX}px`; drag.ghost.style.top = `${e.clientY}px`;
      // Scroll the page when the finger nears the top or bottom edge, as the original does.
      const edge = 100, dy = e.clientY < edge ? -14 : e.clientY > innerHeight - edge ? 14 : 0;
      if (dy) window.scrollBy(0, dy);
      hover();
    }
    function cancel() {
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', cancel, true);
      if (drag) { drag.ghost?.remove(); drag.button.classList.remove('lb-dragging'); drag = null; }
      targets.forEach((t) => t.classList.remove('lb-over'));
    }
    function up(e) {
      if (!drag || drag.pointer !== e.pointerId) return;
      const d = drag, target = d.active ? targetAt(e.clientX, e.clientY) : null;
      cancel();
      if (!d.active) return;
      if (target) place(target, d.id);
      else message.textContent = local('Release the answer inside a box.', 'Lepaskan jawapan di dalam kotak.');
    }
    function place(target, id) {
      if (finished || done.has(id) || done.has(target.dataset.part)) return;
      if (target.dataset.part !== id) {
        missed.add(id);
        target.classList.add('lb-wrong'); later(() => target.classList.remove('lb-wrong'), 600);
        api.sfx.matchWrong();
        message.textContent = local('Try again!', 'Cuba lagi!');
        return;
      }
      const p = labels.find((x) => x[0] === id);
      done.add(id);
      target.textContent = word(p);
      target.classList.add('lb-filled');
      target.setAttribute('aria-label', word(p) + local(', correct', ', betul'));
      bank.querySelector(`[data-answer="${id}"]`).disabled = true;
      api.sfx.matchRight();
      progress.textContent = `${done.size} / ${labels.length}`;
      message.textContent = local('✅ Correct!', '✅ Betul!');
      if (done.size === labels.length) complete();
    }
    function complete() {
      finished = true;
      const pop = el('div.lb-done', { role: 'dialog', 'aria-modal': 'true' },
        el('div.lb-done-card', {}, el('div.lb-stars', '🌟 🎉 🌟'), el('div.lb-done-title', local('All Done!', 'Semua Selesai!'))));
      document.body.append(pop);
      api.sfx.applause?.();
      api.speak(local('All Done!', 'Semua selesai!'), { lang: ms ? 'ms' : 'en' });
      setTimeout(() => {
        pop.remove();
        if (!alive || !root.isConnected) return;
        api.finish({ correct: labels.length - missed.size, total: labels.length,
          items: labels.map((p) => ({ q: p[2], a: word(p), ok: !missed.has(p[0]) })) });
      }, 2000);
    }
  }

  const mode = config.mode || 'learn';
  if (mode === 'choose') choose();
  else if (mode === 'match') matchCount();
  else if (mode === 'label') label();
  else learn();
}
