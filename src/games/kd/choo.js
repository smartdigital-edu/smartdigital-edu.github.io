/**
 * Choo-Choo ABC – ported from the original Kiddora site (startChooABC / renderChooABC / dropChooABCAnswer).
 * Same train and meadow pictures, 5 trains of 5 carriages with 3 empty, drag letters in, the
 * train drives off and the next one arrives, +20 a train, same messages and sounds.
 * Score saved to the learner's account at the end.
 */
import { el, clear } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import './kit.css';
import './choo.css';

const TRAIN = 'images/kiddora/kd/choo-train.webp';
const SCENE = 'images/kiddora/kd/choo-scene.jpg';

const TEXT = {
  en: { question: 'Question', instruction: 'Drag the letters into the empty carriages in order.', correct: 'Correct!', wrong: 'try again', done: 'Amazing! You completed all 5 ABC trains! 🎉' },
  ms: { question: 'Soalan', instruction: 'Seret huruf ke gerabak kosong mengikut turutan.', correct: 'Betul!', wrong: 'cuba lagi', done: 'Hebat! Semua 5 kereta api ABC berjaya dilengkapkan! 🎉' },
};
// Choo Choo 123 (startChoo123): the same train with numbers 1–20.
const TEXT_NUM = {
  en: { question: 'Question', instruction: 'Drag the numbers into the empty carriages in order.', correct: 'Correct!', wrong: 'try again', done: 'Amazing! You completed all 5 trains! 🎉' },
  ms: { question: 'Soalan', instruction: 'Seret nombor ke gerabak kosong mengikut turutan.', correct: 'Betul!', wrong: 'cuba lagi', done: 'Hebat! Semua 5 kereta api berjaya dilengkapkan! 🎉' },
};

export default function choo(root, config, api) {
  const ms = api.lang === 'ms';
  const isNum = config?.mode === 'num';
  const t = (isNum ? TEXT_NUM : TEXT)[ms ? 'ms' : 'en'];
  const label = isNum ? (n) => String(n) : (n) => String.fromCharCode(65 + n);
  // 5 trains: a run of 5 letters starting anywhere from A to V (or numbers starting 1–16), 3 random carriages empty.
  const starts = isNum ? Array.from({ length: 16 }, (_, i) => i + 1) : Array.from({ length: 22 }, (_, i) => i);
  const questions = shuffle(starts).slice(0, 5)
    .map((start) => ({ start, empty: shuffle([0, 1, 2, 3, 4]).slice(0, 3) }));
  let index = 0, score = 0, filled = new Set(), advancing = false, alive = true, drag = null, float = null;
  let right = 0, total = 0;

  const progress = el('span'); const scoreEl = el('span');
  const scene = el('img.choo-scene', { src: SCENE, alt: '', draggable: 'false' });
  const train = el('div.choo-train', {}, scene);
  const bank = el('div.choo-bank');
  const status = el('div.choo-status', { role: 'status', 'aria-live': 'polite' });
  const back = el('button.kd-btn.home', { type: 'button', onclick: () => { api.sfx.matchGrab(); leave(); } }, 'Back ↩️');
  root.append(el('div.kd.kd-choo', {},
    el('h2.kd-head.purple', { 'aria-hidden': 'true' }, isNum ? '🚂 Choo Choo 123' : '🚂 Choo-Choo ABC'),
    el('div.kd-pill', {}, progress, ' · ⭐ ', scoreEl),
    el('div.choo-board', {}, el('p.choo-instruction', t.instruction), train),
    bank, status, back));

  const leave = () => { alive = false; cleanup(); api.navigate(api.back); };
  const gone = () => !alive || !root.isConnected;

  function render(arriving = false) {
    cleanup(); filled = new Set(); advancing = false;
    const q = questions[index];
    train.classList.remove('choo-depart', 'choo-arrive');
    train.querySelector('.choo-train-set')?.remove();
    const set = el('div.choo-train-set', {}, el('img.choo-train-art', { src: TRAIN, alt: 'Toy train with five carriages', draggable: 'false' }));
    for (let i = 0; i < 5; i++) {
      const p = el('div.choo-panel');
      if (q.empty.includes(i)) {
        p.classList.add('choo-drop');
        p.dataset.answer = label(q.start + i);
        p.setAttribute('aria-label', ms ? `Gerabak ${i + 1}, kosong` : `Carriage ${i + 1}, empty`);
      } else p.textContent = label(q.start + i);
      set.append(p);
    }
    train.append(set);
    clear(bank).append(...shuffle(q.empty.map((i) => label(q.start + i))).map(tile));
    scoreEl.textContent = score;
    progress.textContent = `${t.question} ${index + 1} / 5`;
    status.textContent = '';
    bank.classList.toggle('choo-waiting', arriving);
    if (arriving) {
      advancing = true; train.classList.add('choo-arrive');
      setTimeout(() => { train.classList.remove('choo-arrive'); bank.classList.remove('choo-waiting'); advancing = false; }, 1000);
    }
  }

  function tile(value) {
    const b = el('div.choo-tile', { role: 'button', tabindex: '0', 'aria-label': value, 'data-value': value }, value);
    b.onpointerdown = (e) => {
      if (advancing || b.classList.contains('used')) return;
      e.preventDefault();
      api.sfx.matchGrab();
      drag = { tile: b, id: e.pointerId };
      try { b.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
      b.classList.add('dragging');
      float = el('div.choo-tile.choo-float', value);
      document.body.append(float);
      move(e);
    };
    b.onpointermove = (e) => {
      if (drag?.tile !== b || drag.id !== e.pointerId) return;
      e.preventDefault(); move(e);
      train.querySelectorAll('.choo-drop').forEach((z) => z.classList.remove('hovered'));
      const zone = document.elementFromPoint(e.clientX, e.clientY)?.closest('.choo-drop');
      if (zone && train.contains(zone) && !zone.classList.contains('correct')) zone.classList.add('hovered');
    };
    b.onpointerup = (e) => {
      if (drag?.tile !== b || drag.id !== e.pointerId) return;
      e.preventDefault();
      const zone = document.elementFromPoint(e.clientX, e.clientY)?.closest('.choo-drop');
      cleanup();
      if (zone && train.contains(zone)) drop(b, zone);
    };
    b.onpointercancel = () => { if (drag?.tile === b) cleanup(); };
    // Keyboard: Enter/Space puts the tile into the first empty carriage it fits.
    b.onkeydown = (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      const zone = [...train.querySelectorAll('.choo-drop:not(.correct)')].find((z) => z.dataset.answer === value)
        || train.querySelector('.choo-drop:not(.correct)');
      if (zone) drop(b, zone);
    };
    return b;
  }
  function move(e) { if (float) { float.style.left = `${e.clientX}px`; float.style.top = `${e.clientY}px`; } }
  function cleanup() {
    drag?.tile?.classList.remove('dragging'); drag = null; float?.remove(); float = null;
    train.querySelectorAll('.choo-drop.hovered').forEach((z) => z.classList.remove('hovered'));
  }

  function drop(b, zone) {
    if (advancing || b.classList.contains('used')) return;
    const value = b.dataset.value;
    total++;
    if (zone.classList.contains('correct') || value !== zone.dataset.answer) {
      zone.classList.add('wrong'); status.textContent = t.wrong;
      api.sfx.matchWrong();
      api.speak(t.wrong, { rate: 0.78, pitch: 1 });
      setTimeout(() => zone.classList.remove('wrong'), 500);
      return;
    }
    right++;
    api.sfx.matchRight();
    zone.textContent = value; zone.classList.add('correct'); b.classList.add('used'); filled.add(value);
    status.textContent = t.correct;
    api.speak(value, { rate: 0.72, pitch: 1 });
    if (filled.size < 3) return;
    advancing = true; score += 20; scoreEl.textContent = score;
    setTimeout(() => {
      if (gone()) return;
      train.classList.add('choo-depart'); train.classList.remove('choo-arrive');
      bank.classList.add('choo-waiting');
      setTimeout(() => {
        if (gone()) return;
        if (index < 4) { index++; render(true); return; }
        window.alert(t.done);
        // Saved like the old site's 0–100 score; first-try accuracy kept in the details.
        api.finish({ correct: right, total, items: [] });
      }, 1150);
    }, 450);
  }

  render();
}
