/**
 * Jobs & Profession module – ported from the original Kiddora site (Jobs, Choose the Correct Job, Who Am I?).
 * Same pictures (the owner's), names, voice, timings and layout.
 * config.mode: 'learn' | 'choose' | 'who'.
 */
import { el } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { backBtn, finishGame } from './n123kit.js';
import './n123.css';
import './transport.css';
import './jobs.css';

const jobs = [
  ['doctor', 'Doktor', 'Doctor'], ['police', 'Polis', 'Police Officer'], ['teacher', 'Guru', 'Teacher'],
  ['chef', 'Chef', 'Chef'], ['soldier', 'Tentera', 'Soldier'], ['architect', 'Arkitek', 'Architect'],
  ['pilot', 'Juruterbang', 'Pilot'], ['firefighter', 'Ahli Bomba', 'Firefighter'], ['artist', 'Pelukis', 'Artist'],
  ['reporter', 'Wartawan', 'Reporter'], ['farmer', 'Petani', 'Farmer'], ['lawyer', 'Peguam', 'Lawyer'],
  ['barber', 'Tukang Gunting Rambut', 'Barber'], ['cashier', 'Juruwang', 'Cashier'], ['nurse', 'Jururawat', 'Nurse'],
  ['postman', 'Posmen', 'Postman'], ['waiter', 'Pelayan', 'Waiter'], ['plumber', 'Tukang Paip', 'Plumber'],
  ['flight_attendant', 'Pramugari', 'Flight Attendant'], ['tailor', 'Tukang Jahit', 'Tailor'], ['gardener', 'Tukang Kebun', 'Gardener'],
].map(([id, bm, en]) => ({ id, bm, en, img: `images/kiddora/kd/jobs/${id}.webp` }));

export default function jobsGame(root, config, api) {
  const ms = api.lang === 'ms';
  const local = (en, bm) => (ms ? bm : en);
  const name = (j) => local(j.en, j.bm);
  const click = () => api.sfx.matchGrab();
  const toMenu = () => api.navigate(api.back);
  const say = (j, rate = 0.75) => api.speak(name(j), { rate, pitch: 1 });
  // The question, said aloud: "Which one is the waiter?" / "Yang mana satu pelayan?"
  const ask = (j) => api.speak(local(`Which one is the ${j.en.toLowerCase()}?`, `Yang mana satu ${j.bm.toLowerCase()}?`), { rate: 0.8, pitch: 1 });
  let alive = true;
  let pop = null;
  const later = (fn, t) => setTimeout(() => { if (alive && root.isConnected) fn(); }, t);
  const show = (...nodes) => root.replaceChildren(...nodes);
  const heading = (text) => el('h2.kd-title.transport-yellow', { 'aria-hidden': 'true' }, text);

  // ---------------------------------------------------------------- Jobs (learn cards)
  function learn() {
    let i = 0;
    const progress = el('p.kd-sub.jobs-progress');
    const img = el('img', { alt: '' });
    const caption = el('div.kd-caption');
    const prev = el('button.kd-btn.red', { type: 'button', onclick: () => { click(); if (i > 0) { i -= 1; render(); } } }, local('⬅ Prev', '⬅ Sebelum'));
    const next = el('button.kd-btn.green', { type: 'button', onclick: () => {
      click();
      if (i === jobs.length - 1) { toMenu(); return; }
      i += 1; render();
    } });
    show(el('div.kd.kd-jobs', {},
      heading(local('Jobs', 'Kenali Pekerjaan')), progress,
      el('div.kd-flashcard', {}, el('div.kd-img', {}, img), caption,
        el('button.kd-sound', { type: 'button', onclick: () => say(jobs[i]) }, local('🔊 Listen', '🔊 Dengar'))),
      el('div.kd-nav', {}, prev, backBtn(api, toMenu, local('Back ↩️', 'Kembali ↩️')), next)));
    function render() {
      const j = jobs[i];
      progress.textContent = `${i + 1} / ${jobs.length}`;
      img.src = j.img; img.alt = name(j);
      caption.textContent = name(j);
      prev.style.visibility = i ? 'visible' : 'hidden';
      next.textContent = i === jobs.length - 1 ? local('Finish 🏁', 'Tamat 🏁') : 'Next ➡';
      say(j);
    }
    render();
  }

  // ---------------------------------------------------------------- Choose the Correct Job (10 × 1) / Who Am I? (3 sets × 4)
  function quiz(mode) {
    const choose = mode === 'choose';
    const perSet = choose ? 1 : 4;
    const totalSets = choose ? 10 : 3;
    const order = shuffle(jobs).slice(0, choose ? 10 : 12);
    let set = 0, answered = 0;
    const attempts = [];
    const status = el('p.kd-sub.jobs-status');
    const grid = el('div.transport-guess-grid.jobs-grid');
    show(el(`div.kd.kd-jobs${choose ? '.jobs-choose-mode' : ''}`, {},
      heading(choose ? local('Choose the Correct Job', 'Pilih Pekerjaan Yang Betul') : local('Who Am I?', 'Siapakah Saya?')),
      status, grid, backBtn(api, () => { click(); hidePop(); toMenu(); }, local('Back ↩️', 'Kembali ↩️'))));

    function card(target) {
      const c = el(`div.transport-guess-card.${choose ? 'jobs-choose-card' : 'jobs-who-card'}`, { 'data-job-id': target.id });
      c.wrong = false;
      const options = shuffle([target, ...shuffle(jobs.filter((x) => x !== target)).slice(0, choose ? 3 : 2)]);
      if (choose) {
        c.append(el('div.jobs-prompt', {}, el('span', name(target)),
          el('button.jobs-audio-btn', { type: 'button', title: 'Listen / Dengar', 'aria-label': `${local('Listen to ', 'Dengar ')}${name(target)}`, onclick: () => ask(target) }, '🔊')));
        options.forEach((choice) => {
          const b = el('button.jobs-pick', { type: 'button', 'aria-label': name(choice) }, el('img', { src: choice.img, alt: name(choice), draggable: 'false' }));
          b.onclick = () => answer(c, target, choice, b);
          c.append(b);
        });
      } else {
        c.append(el('img.transport-guess-img', { src: target.img, alt: local('What job is this?', 'Pekerjaan apakah ini?'), draggable: 'false' }));
        const opts = el('div.transport-guess-options');
        options.forEach((choice) => {
          const b = el('button.transport-guess-option', { type: 'button' }, `☐ ${name(choice)}`);
          b.onclick = () => answer(c, target, choice, b);
          opts.append(b);
        });
        c.append(opts);
      }
      return c;
    }
    // A wrong pick turns red and the child keeps trying; only the right one moves on (as the original).
    function answer(c, target, choice, b) {
      if (c.classList.contains('answered')) return;
      if (choice !== target) {
        api.sfx.matchWrong(); b.classList.add('wrong'); c.wrong = true;
        return;
      }
      c.classList.add('answered'); b.classList.add('correct'); api.sfx.matchRight(); answered += 1;
      attempts.push({ q: target.en, a: target.en, ok: !c.wrong });
      showPop(target);
      say(target);
      later(() => {
        hidePop();
        if (answered === perSet) {
          if (set === totalSets - 1) {
            finishGame(api, local('🎉 Well done!', '🎉 Syabas! Selesai!'),
              { correct: attempts.filter((a) => a.ok).length, total: attempts.length, items: attempts });
          } else { set += 1; render(); window.scrollTo({ top: 0, behavior: 'instant' }); }
        } else if (!choose || window.innerWidth <= 768) {
          [...grid.querySelectorAll('.transport-guess-card')].find((x) => !x.classList.contains('answered'))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 2300);
    }
    function render() {
      answered = 0;
      status.textContent = choose ? `${local('Question ', 'Soalan ')}${set + 1}/10` : `Set ${set + 1}/${totalSets} · ${perSet} ${local('questions', 'soalan')}`;
      grid.replaceChildren(...order.slice(set * perSet, (set + 1) * perSet).map(card));
      if (choose) ask(order[set]);
    }
    render();
  }
  function showPop(j) {
    hidePop();
    pop = el('div.jobs-pop', { role: 'status', 'aria-live': 'polite' },
      el('div.jobs-pop-inner', {}, el('img', { src: j.img, alt: '' }), el('strong', name(j))));
    document.body.append(pop);
  }
  function hidePop() { pop?.remove(); pop = null; }

  const mode = config.mode || 'learn';
  if (mode === 'learn') learn(); else quiz(mode === 'who' ? 'who' : 'choose');
  return () => { alive = false; hidePop(); };
}
