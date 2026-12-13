/**
 * Spell it Right – ported from the original Kiddora site (startSpellItRight / beginSpellSession).
 * Same 25 words, 5/10/15/20 choice, spelled-out letters, tap-the-letters game and messages.
 * Each word shows the original site's photo (copied at the owner's request); emoji is the fallback.
 * The score is now saved to the learner's account at the end.
 */
import { el, clear } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import './kit.css';
import './spellItRight.css';

const WORDS = [['SUN', '☀️'], ['CAT', '🐱'], ['DOG', '🐶'], ['BUS', '🚌'], ['HAT', '🎩'], ['PEN', '🖊️'], ['CUP', '☕'], ['FISH', '🐟'],
  ['BIRD', '🐦'], ['STAR', '⭐'], ['MOON', '🌙'], ['BOOK', '📖'], ['CAKE', '🎂'], ['BALL', '⚽'], ['DUCK', '🦆'], ['APPLE', '🍎'],
  ['CAR', '🚗'], ['TREE', '🌳'], ['SHOE', '👟'], ['MILK', '🥛'], ['RED', '🔴'], ['EGG', '🥚'], ['COW', '🐄'], ['ANT', '🐜'], ['EYE', '👁️']];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function spellItRight(root, _config, api) {
  let session = [], index = 0, score = 0, selected = [], order = [], busy = false, alive = true, token = 0;
  const items = [];

  const back = el('button.kd-btn.home', { type: 'button', onclick: () => { api.sfx.matchGrab(); alive = false; api.navigate(api.back); } }, 'Back to ABC 🔤');
  const body = el('div');
  root.append(el('div.kd', {},
    el('h2.kd-head', { 'aria-hidden': 'true' }, 'Spell it Right ✏️'),
    el('p.kd-lead', 'Listen carefully, then spell the word.'),
    body, back));

  // ---- choose number of questions ----
  body.append(el('div.kd-card', {},
    el('h3', 'Choose Number of Questions'),
    el('p', 'How many words do you want to spell?'),
    el('div.kd-count-grid', {}, ...[5, 10, 15, 20].map((n) => el('button.kd-count-btn', { type: 'button', onclick: () => begin(n) }, String(n))))));

  // ---- game area ----
  const progress = el('span'); const scoreEl = el('span');
  const pic = el('span.kd-emoji', { role: 'img' });
  const photo = el('img.kd-spell-photo', { alt: '', draggable: 'false' });
  const word = el('div.kd-spell-word');
  const ins = el('div.kd-spell-ins', { 'aria-live': 'polite' });
  const slots = el('div.kd-spell-slots');
  const bank = el('div.kd-spell-bank');
  const feedback = el('div.kd-spell-feedback', { 'aria-live': 'polite' });
  const next = el('button.kd-btn', { type: 'button', hidden: true, onclick: () => nextWord() }, 'Next ➡');
  const retry = el('button.kd-btn.retry', { type: 'button', hidden: true, onclick: () => { retry.hidden = true; attempt(); } }, 'Try Again 🔄');
  const game = el('div', {},
    el('div.kd-topbar', {}, el('span', 'Word ', progress), el('span', '⭐ ', scoreEl)),
    el('div.kd-card', {},
      el('div.kd-spell-pic', {}, photo), word, ins,
      el('button.kd-sound', { type: 'button', onclick: () => spellOut(current()[0]) }, '🔊 Hear again'),
      slots, bank, feedback, next, retry));

  const current = () => session[index];

  function begin(n) {
    api.sfx.matchGrab();
    session = shuffle(WORDS).slice(0, Math.min(n, WORDS.length)); // shuffled once: no repeats in a session
    index = 0; score = 0;
    clear(body).append(game);
    load();
  }

  // Letters one by one in lowercase (so the voice never says "capital C"), slow, with pauses – as the original.
  async function spellOut(w) {
    const my = ++token;
    for (const ch of w.split('')) {
      if (!alive || my !== token) return false;
      await api.speak(ch.toLowerCase(), { lang: 'en', rate: 0.72, pitch: 1 });
      await wait(600);
    }
    await wait(650);
    return alive && my === token;
  }

  async function load() {
    const [w, e] = current();
    selected = []; busy = true;
    progress.textContent = `${index + 1} / ${session.length}`;
    scoreEl.textContent = score;
    pic.textContent = e; pic.setAttribute('aria-label', w.toLowerCase());
    photo.alt = w.toLowerCase();
    photo.onerror = () => photo.replaceWith(pic);
    if (!photo.isConnected) pic.replaceWith(photo);
    photo.src = `images/kiddora/kd/abc/spell/${w.toLowerCase()}.webp`;
    word.textContent = w.split('').join('   ');
    ins.textContent = `Listen: ${w.split('').join(' - ')}`;
    feedback.textContent = ''; next.hidden = true; retry.hidden = true;
    clear(slots); clear(bank);
    if (await spellOut(w)) attempt();
  }

  function attempt() {
    const [w] = current();
    busy = false; selected = [];
    // Shuffle the letters, never leaving the word already spelled (unless it's tiny).
    const original = w.split('').map((letter, i) => ({ letter, i }));
    let tries = 0;
    do { order = shuffle(original); tries++; } while (w.length > 2 && order.map((x) => x.letter).join('') === w && tries < 12);
    word.textContent = '';
    ins.textContent = 'Tap the letters in the correct order.';
    feedback.textContent = '';
    renderSlots();
    clear(bank).append(...order.map((o) => {
      const b = el('button.kd-spell-letter', { type: 'button', 'aria-label': o.letter }, o.letter);
      b.onclick = () => choose(o, b);
      return b;
    }));
  }

  function renderSlots() {
    const [w] = current();
    clear(slots).append(...w.split('').map((_, i) => el('div.kd-spell-slot', selected[i] ? selected[i].letter : '')));
  }

  function choose(o, b) {
    if (busy || b.classList.contains('used')) return;
    api.sfx.matchGrab();
    b.classList.add('used');
    selected.push(o);
    renderSlots();
    if (selected.length === current()[0].length) check();
  }

  function check() {
    busy = true;
    const [w] = current();
    const ok = selected.map((x) => x.letter).join('') === w;
    items.push({ q: w, a: selected.map((x) => x.letter).join(''), ok });
    if (ok) {
      score++;
      scoreEl.textContent = score;
      feedback.textContent = `✅ Great job! ${w}`;
      feedback.style.color = '#2e9c43';
      api.sfx.matchRight();
      api.speak(w.toLowerCase(), { lang: 'en', rate: 0.72, pitch: 1 });
      next.hidden = false;
    } else {
      feedback.textContent = '❌ Try again!';
      feedback.style.color = '#e53935';
      api.sfx.matchWrong();
      retry.hidden = false;
    }
  }

  function nextWord() {
    api.sfx.matchGrab();
    if (index < session.length - 1) { index++; load(); return; }
    feedback.style.color = '#5E17EB';
    feedback.textContent = `🎉 Finished! Score: ${score} / ${session.length}`;
    next.hidden = true;
    word.textContent = 'ALL DONE!';
    ins.textContent = 'You completed Spell it Right!';
    clear(bank); clear(slots);
    setTimeout(() => {
      window.alert('Completed Spell it Right! 🎉');
      api.finish({ correct: score, total: session.length, items }); // saved to the learner's scores
    }, 50);
  }
}
