/**
 * Emergency Hero – ported from the original Kiddora site (the #emergency-hero dialog).
 * 10 of 12 emergencies per play: look at the picture, hear the question, pick Police, Fire & Rescue or Ambulance.
 * The BM/EN button switches the game's language only, so the child keeps their place.
 * Uses the original recorded voices (public/audio/kiddora/emergency/) and artwork.
 */
import { el, cssUrl } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { stopSpeaking, isSoundOn } from '../../core/audio.js';
import './emergency.css';

const QUESTIONS = [{"id": "tree", "answer": "fire", "ms": "Pokok tumbang dan menghalang jalan.", "en": "A fallen tree is blocking the road.", "image": "images/kiddora/kd/emergency/tree.webp"}, {"id": "house", "answer": "fire", "ms": "Sebuah rumah terbakar.", "en": "A house is on fire.", "image": "images/kiddora/kd/emergency/house.webp"}, {"id": "bike", "answer": "ambulance", "ms": "Seorang budak cedera teruk selepas jatuh dari basikal.", "en": "A child is badly hurt after falling off a bicycle.", "image": "images/kiddora/kd/emergency/bike.webp"}, {"id": "gas", "answer": "fire", "ms": "Gas memasak bocor di dapur.", "en": "Cooking gas is leaking in the kitchen.", "image": "images/kiddora/kd/emergency/gas.webp"}, {"id": "burglary", "answer": "police", "ms": "Seorang pencuri masuk ke dalam rumah.", "en": "A burglar has broken into a house.", "image": "images/kiddora/kd/emergency/burglary.webp"}, {"id": "breathing", "answer": "ambulance", "ms": "Atuk susah bernafas.", "en": "Grandpa is struggling to breathe.", "image": "images/kiddora/kd/emergency/breathing.webp"}, {"id": "snake", "answer": "fire", "ms": "Seekor ular masuk ke dalam rumah.", "en": "A snake has got inside the house.", "image": "images/kiddora/kd/emergency/snake.webp"}, {"id": "pool", "answer": "fire", "ms": "Seorang budak sedang lemas di dalam kolam.", "en": "A child is drowning in the pool.", "image": "images/kiddora/kd/emergency/pool.webp"}, {"id": "snatch", "answer": "police", "ms": "Seorang peragut merampas beg tangan.", "en": "A thief has snatched a handbag.", "image": "images/kiddora/kd/emergency/snatch.webp"}, {"id": "crash", "answer": "police", "ms": "Kereta berlanggar dan lalu lintas perlu dikawal.", "en": "Cars have crashed, and traffic needs to be controlled.", "image": "images/kiddora/kd/emergency/crash.webp"}, {"id": "wasp", "answer": "ambulance", "ms": "Seorang budak disengat banyak tebuan dan perlukan rawatan segera.", "en": "A child has been stung by several wasps and needs urgent medical care.", "image": "images/kiddora/kd/emergency/wasp.webp"}, {"id": "shock", "answer": "ambulance", "ms": "Seorang budak terkena renjatan elektrik dan perlukan rawatan segera.", "en": "A child has had an electric shock and needs urgent medical care.", "image": "images/kiddora/kd/emergency/shock.webp"}];
const SIZE = 10;
const LABELS = {
  ms: {
    question: 'SOALAN', stars: 'Bintang', prompt: 'Siapakah yang perlu kita hubungi?',
    choices: ['Polis', 'Bomba', 'Ambulans'], back: 'Kembali ke menu utama', help: 'Cara bermain',
    sound: 'Dengar semula soalan', language: 'EN', switchTo: 'Tukar ke English',
    retry: 'Cuba lagi!', correct: 'Syabas!', done: 'Semua selesai!',
    helpCopy: 'Lihat gambar, dengar soalan dan pilih satu jawapan. Dalam kecemasan sebenar di Malaysia, telefon 999 untuk mendapatkan bantuan.',
    continue: 'Sambung', replay: 'Main lagi', home: 'Menu utama',
  },
  en: {
    question: 'QUESTION', stars: 'Stars', prompt: 'Who should we call?',
    choices: ['Police', 'Fire & Rescue', 'Ambulance'], back: 'Back to the main menu', help: 'How to play',
    sound: 'Replay the question', language: 'BM', switchTo: 'Switch to Bahasa Melayu',
    retry: 'Try again!', correct: 'Great!', done: 'All done!',
    helpCopy: 'Look at the picture, listen to the question and pick one answer. In a real emergency in Malaysia, call 999 for help.',
    continue: 'Continue', replay: 'Play again', home: 'Main menu',
  },
};
const ANSWERS = ['police', 'fire', 'ambulance'];

export default function emergencyGame(root, config, api) {
  let lang = api.lang === 'ms' ? 'ms' : 'en';
  let session = [], index = 0, score = 0, timer = 0, playback = 0, popup = '', alive = true;
  const missed = new Set();
  const voice = new Audio(); voice.preload = 'none'; voice.setAttribute('playsinline', '');
  const words = () => LABELS[lang];
  const question = () => session[index];
  const situation = () => question()[lang];

  const steps = Array.from({ length: SIZE }, () => el('i'));
  const n = {};
  const id = (k) => n[k];
  const mk = (k, sel, attrs = {}, ...kids) => (n[k] = el(sel, attrs, ...kids));
  const choices = ANSWERS.map((a) => el('button', { type: 'button', 'data-answer': a }, el(`span.eh-vehicle.eh-${a}`, { 'aria-hidden': 'true' }), el('b')));
  const board = el('div.eh-board', {},
    mk('play', 'div.eh-play', {},
      el('header.eh-header', {},
        mk('back', 'button.eh-round.eh-back', { type: 'button' }, '←'),
        el('div.eh-logo', { role: 'img', 'aria-label': 'Emergency Hero' }),
        el('div.eh-tools', {}, mk('sound', 'button.eh-round.eh-sound', { type: 'button' }, '🔊'), mk('help', 'button.eh-round.eh-help', { type: 'button' }, '?'))),
      el('div.eh-meter', {},
        el('div.eh-progress', {}, el('div.eh-progress-line', {}, mk('qlabel', 'span.eh-question-label'), mk('count', 'b.eh-count')), el('div.eh-steps', { 'aria-hidden': 'true' }, ...steps)),
        el('div.eh-score', {}, el('span', { 'aria-hidden': 'true' }, '★'), ' ', mk('score', 'output'))),
      el('h2.eh-prompt', {}, el('span', { 'aria-hidden': 'true' }, '📣'), mk('prompt', 'span')),
      el('figure.eh-scene', {}, mk('image', 'img.eh-image', { alt: '' }), mk('situation', 'figcaption.eh-situation')),
      mk('answers', 'div.eh-answers', { role: 'group' }, ...choices),
      el('div.eh-footer', {}, mk('message', 'p.eh-message', { role: 'status' }), mk('language', 'button.eh-language', { type: 'button' }))),
    mk('popup', 'div.eh-popup', { hidden: true },
      el('div.eh-popup-card', {},
        mk('picon', 'span.eh-popup-icon', { 'aria-hidden': 'true' }),
        mk('ptitle', 'h2.eh-popup-title', { tabindex: '-1' }),
        mk('pcopy', 'p.eh-popup-copy'),
        mk('pmain', 'button.eh-popup-main', { type: 'button' }),
        mk('pback', 'button.eh-popup-back', { type: 'button' }))));
  const wrap = el('div.kd-emergency', {}, board);
  wrap.style.setProperty('--eh-art', cssUrl('images/kiddora/kd/emergency/art.webp'));
  root.replaceChildren(wrap);

  function stopAudio() { playback++; voice.pause(); stopSpeaking(); }
  // The original's recorded voice; if it can't play, the device voice reads the text.
  function speak(key, text) {
    stopAudio();
    if (!isSoundOn()) return;
    const ticket = playback;
    voice.src = `audio/kiddora/emergency/${lang}-${key}.mp3`;
    voice.play().catch(() => { if (ticket === playback && alive) api.speak(text, { lang }); });
  }
  const listen = () => speak(question().id, `${situation()} ${words().prompt}`);
  function sayRetry() { stopAudio(); if (isSoundOn()) api.speak(lang === 'ms' ? 'Cuba lagi' : 'Try again', { lang }); }
  function updateScore() { id('score').textContent = score; id('score').setAttribute('aria-label', `${words().stars}: ${score}`); }
  function translate() {
    const copy = words();
    wrap.lang = lang;
    id('back').setAttribute('aria-label', copy.back);
    id('sound').setAttribute('aria-label', copy.sound);
    id('help').setAttribute('aria-label', copy.help);
    id('language').setAttribute('aria-label', copy.switchTo);
    id('language').textContent = copy.language;
    id('qlabel').textContent = copy.question;
    id('prompt').textContent = copy.prompt;
    id('situation').textContent = situation();
    id('answers').setAttribute('aria-label', copy.prompt);
    choices.forEach((b, i) => { b.querySelector('b').textContent = copy.choices[i]; });
    updateScore();
  }
  function render() {
    id('image').src = question().image;
    id('count').textContent = `${index + 1}/${SIZE}`;
    id('message').textContent = '';
    steps.forEach((s, i) => { s.className = i < index ? 'eh-passed' : i === index ? 'eh-current' : ''; });
    choices.forEach((b) => { delete b.dataset.wrong; });
    translate();
    listen();
  }
  function setPopup(kind = '') {
    popup = kind;
    id('popup').hidden = !kind;
    id('play').inert = Boolean(kind);
    if (!kind) return;
    const copy = words(), correct = kind === 'correct', help = kind === 'help';
    id('picon').textContent = correct ? '🌟' : help ? '🚨' : '🏆';
    id('ptitle').textContent = copy[kind];
    id('pcopy').textContent = help ? copy.helpCopy : correct ? '' : `★ ${score}/${SIZE}`;
    id('pmain').hidden = correct;
    id('pmain').textContent = help ? copy.continue : copy.replay;
    id('pback').hidden = correct || help;
    id('pback').textContent = copy.home;
    id(correct ? 'ptitle' : 'pmain').focus();
  }
  function start() {
    session = shuffle(QUESTIONS).slice(0, SIZE); index = 0; score = 0; missed.clear();
    setPopup(); render();
  }
  // The score is saved when the "All done!" card shows (right first time counts).
  function save() {
    const items = session.map((q) => ({ q: q.en, a: LABELS.en.choices[ANSWERS.indexOf(q.answer)], ok: !missed.has(q.id) }));
    api.finish({ correct: items.filter((i) => i.ok).length, total: SIZE, items });
  }
  function answer(button) {
    if (popup) return;
    if (button.dataset.answer !== question().answer) {
      missed.add(question().id);
      choices.forEach((c) => { delete c.dataset.wrong; });
      button.dataset.wrong = 'true';
      id('message').textContent = words().retry;
      sayRetry();
      return;
    }
    score++; updateScore(); setPopup('correct'); speak('correct', words().correct);
    timer = setTimeout(() => {
      if (!alive) return;
      if (score === SIZE) {
        // "All done!" with the stars, then the results screen (its Retry / Back to Menu replace the card's buttons).
        setPopup('done'); id('pmain').hidden = true; id('pback').hidden = true; speak('done', words().done);
        timer = setTimeout(() => { if (alive) { stopAudio(); save(); } }, 2200);
        return;
      }
      index++; setPopup(); render();
      choices[0].focus({ preventScroll: true });
    }, 1250);
  }
  const leave = () => { clearTimeout(timer); stopAudio(); api.navigate(api.back); };
  id('back').onclick = leave;
  id('pback').onclick = () => { clearTimeout(timer); stopAudio(); api.navigate('/home'); };
  id('sound').onclick = listen;
  id('help').onclick = () => { stopAudio(); setPopup('help'); };
  id('pmain').onclick = () => { if (popup === 'done') { start(); return; } setPopup(); id('help').focus(); listen(); };
  id('language').onclick = () => {
    lang = lang === 'ms' ? 'en' : 'ms';
    id('message').textContent = '';
    translate(); listen();
  };
  choices.forEach((b) => { b.onclick = () => answer(b); });
  board.addEventListener('click', (e) => { if (e.target.closest('button')) api.sfx.matchGrab(); }, true);
  start();
  return () => { alive = false; clearTimeout(timer); stopAudio(); voice.removeAttribute('src'); };
}
