/**
 * Bijak Suku Kata – ported from the original Kiddora site (openBijakSukuKataMenu / startBijakSukuKata2).
 * Same menu ("Aktiviti 1"), 40 words, 5 sets of 4 pictures, drag (or tap) the right second syllable
 * onto the wooden plank, same wording, sounds, applause and "ALL DONE!" popup. The original photos
 * (Google Images) are copied into the app at the owner's request; emoji is the fallback. Score saves at the end.
 */
import { el, clear, cssUrl } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import './kit.css';
import './sukuKata.css';

const PLANK = 'images/kiddora/kd/plank.webp';

// word, first syllable, second syllable, picture
const WORDS = [
  ['baju', 'BA', 'JU', '👕'], ['batu', 'BA', 'TU', '🪨'], ['buku', 'BU', 'KU', '📘'], ['bola', 'BO', 'LA', '⚽'], ['biru', 'BI', 'RU', '🔵'],
  ['bayi', 'BA', 'YI', '👶'], ['dada', 'DA', 'DA', '🫁'], ['dadu', 'DA', 'DU', '🎲'], ['gigi', 'GI', 'GI', '🦷'], ['gula', 'GU', 'LA', '🍬'],
  ['guru', 'GU', 'RU', '🧑‍🏫'], ['jari', 'JA', 'RI', '☝️'], ['kaki', 'KA', 'KI', '🦶'], ['kayu', 'KA', 'YU', '🪵'], ['kuda', 'KU', 'DA', '🐴'],
  ['kuku', 'KU', 'KU', '💅'], ['labu', 'LA', 'BU', '🎃'], ['lima', 'LI', 'MA', '5️⃣'], ['mata', 'MA', 'TA', '👁️'], ['meja', 'ME', 'JA', '🪑'],
  ['muka', 'MU', 'KA', '🙂'], ['nasi', 'NA', 'SI', '🍚'], ['nota', 'NO', 'TA', '📝'], ['padi', 'PA', 'DI', '🌾'], ['pasu', 'PA', 'SU', '🏺'],
  ['paku', 'PA', 'KU', '🔩'], ['pipi', 'PI', 'PI', '😊'], ['roda', 'RO', 'DA', '🛞'], ['roti', 'RO', 'TI', '🍞'], ['satu', 'SA', 'TU', '1️⃣'],
  ['siku', 'SI', 'KU', '💪'], ['susu', 'SU', 'SU', '🥛'], ['tali', 'TA', 'LI', '🪢'], ['topi', 'TO', 'PI', '🧢'], ['ubi', 'U', 'BI', '🍠'],
  ['sawi', 'SA', 'WI', '🥬'], ['sate', 'SA', 'TE', '🍢'], ['rusa', 'RU', 'SA', '🦌'], ['singa', 'SI', 'NGA', '🦁'], ['naga', 'NA', 'GA', '🐉'],
].map(([word, first, second, pic]) => ({ word, first, second, pic }));

/** 5 sets of 4 words; inside a set no two words share a second syllable (as the original). */
function buildSets() {
  const remaining = shuffle(WORDS);
  const sets = [];
  for (let n = 0; n < 5; n++) {
    const set = [], used = new Set();
    for (let i = 0; i < remaining.length && set.length < 4;) {
      if (!used.has(remaining[i].second)) { set.push(remaining[i]); used.add(remaining[i].second); remaining.splice(i, 1); } else i++;
    }
    while (set.length < 4 && remaining.length) set.push(remaining.shift());
    sets.push(set);
  }
  return sets;
}

export default function sukuKata(root, _config, api) {
  const ms = api.lang === 'ms';
  const T = {
    desc: ms ? 'Pilih aktiviti yang ingin dimainkan.' : 'Choose an activity to play.',
    act: ms ? 'Aktiviti 1' : 'Activity 1',
    menuBack: ms ? 'Kembali ke ABC 🔤' : 'Back to ABC 🔤',
    ins: ms ? 'Tarik suku kata kedua yang betul untuk melengkapkan perkataan!' : 'Drag the correct second syllable to complete each word!',
    back: ms ? 'Kembali ↩️' : 'Back ↩️',
    tryAgain: ms ? 'Cuba lagi 😊' : 'Try again 😊',
    correct: (w) => `${w.toUpperCase()} — ${ms ? 'Betul!' : 'Correct!'} 🌟`,
    done: ms ? '🎉 DAH SELESAI! 🎉' : '🎉 ALL DONE! 🎉',
    score: ms ? 'Skor' : 'Score',
    allDone: ms ? 'Semua selesai!' : 'All done',
  };
  const wrap = el('div.kd.kd-suku', { style: { '--kd-plank': cssUrl(PLANK) } });
  root.append(wrap);
  let sets = [], setIndex = 0, score = 0, matched = 0, selected = null, alive = true, drag = null, ghost = null, suppress = false;
  const items = [];

  // ---- menu ----
  function menu() {
    clear(wrap).classList.add('kd-suku-menu');
    wrap.append(
      el('h2.kd-head', { 'aria-hidden': 'true' }, 'Bijak Suku Kata 📖'),
      el('p.kd-lead', T.desc),
      el('div.suku-activity-grid', {}, el('button.suku-activity-btn', { type: 'button', onclick: () => { api.sfx.matchGrab(); start(); } }, T.act)),
      el('button.kd-btn.home', { type: 'button', onclick: () => { api.sfx.matchGrab(); alive = false; api.navigate(api.back); } }, T.menuBack));
  }

  // ---- activity 1 ----
  const progress = el('span'); const scoreEl = el('span');
  const board = el('div.suku2-board');
  const message = el('div.suku2-message', { role: 'status', 'aria-live': 'polite' });
  function start() {
    sets = buildSets(); setIndex = 0; score = 0;
    clear(wrap).classList.remove('kd-suku-menu');
    wrap.append(
      el('div.suku2-topbar', {}, el('span.suku2-title', T.act), el('span', 'Set ', progress), el('span', '⭐ ', scoreEl)),
      el('p.suku2-instruction', T.ins),
      board, message,
      el('button.kd-btn.home', { type: 'button', onclick: () => { api.sfx.matchGrab(); menu(); } }, T.back));
    renderSet();
  }

  function renderSet() {
    const set = sets[setIndex];
    matched = 0; selected = null;
    progress.textContent = `${setIndex + 1} / ${sets.length}`;
    scoreEl.textContent = score;
    message.textContent = '';
    const pairs = shuffle(set.map((item, key) => ({ second: item.second, key })));
    clear(board).append(...set.map((item, index) => {
      const first = el('span.suku2-first', item.first);
      const drop = el('div.suku2-drop', { tabindex: '0', role: 'button', 'aria-label': ms ? `Jawapan untuk ${item.first}` : `Answer for ${item.first}` });
      drop.onclick = () => { if (selected) tryMatch(drop, selected); };
      drop.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && selected) { e.preventDefault(); tryMatch(drop, selected); } };
      const correct = pairs.find((p) => p.key === index);
      const decoy = pairs.find((p) => p.key !== index && p.second !== correct.second) || pairs.find((p) => p.key !== index);
      const options = el('div.suku2-options', {}, ...shuffle([correct, decoy]).map((p) => choice(p.second)));
      const row = el('div.suku2-row', { 'data-second': item.second, 'data-word': item.word },
        el('div.suku2-pic', {}, el('img.suku2-photo', { src: `images/kiddora/kd/abc/suku/${item.word}.webp`, alt: item.word, draggable: 'false',
          onerror: (e) => e.currentTarget.replaceWith(el('span.kd-emoji', { role: 'img', 'aria-label': item.word }, item.pic)) })),
        el('div.suku2-plank', {}, first, drop), options);
      return row;
    }));
  }

  function choice(second) {
    const b = el('button.suku2-choice', { type: 'button', 'data-second': second, draggable: 'false' }, second);
    b.onclick = () => {
      if (suppress) return;
      board.querySelectorAll('.suku2-choice.selected').forEach((x) => x.classList.remove('selected'));
      b.classList.add('selected'); selected = b;
    };
    b.onpointerdown = (e) => {
      if (b.classList.contains('matched') || e.button > 0) return;
      e.preventDefault();
      drag = { b, x: e.clientX, y: e.clientY };
      try { b.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
    };
    b.onpointermove = (e) => {
      if (drag?.b !== b) return;
      e.preventDefault();
      if (!ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) {
        suppress = true; b.classList.add('dragging');
        ghost = el('div.suku2-drag-ghost', { style: { '--kd-plank': cssUrl(PLANK) } }, b.textContent);
        document.body.append(ghost);
      }
      if (ghost) {
        ghost.style.left = `${e.clientX}px`; ghost.style.top = `${e.clientY}px`;
        board.querySelectorAll('.suku2-drop').forEach((d) => d.classList.remove('hover'));
        document.elementFromPoint(e.clientX, e.clientY)?.closest('.suku2-drop')?.classList.add('hover');
      }
    };
    b.onpointerup = (e) => {
      if (drag?.b !== b) return;
      const dragging = !!ghost;
      const drop = dragging ? document.elementFromPoint(e.clientX, e.clientY)?.closest('.suku2-drop') : null;
      cancelDrag();
      if (drop && board.contains(drop)) tryMatch(drop, b);
      if (dragging) { suppress = true; setTimeout(() => { suppress = false; }, 80); }
    };
    b.onpointercancel = cancelDrag;
    return b;
  }
  function cancelDrag() {
    drag?.b.classList.remove('dragging'); drag = null; ghost?.remove(); ghost = null;
    board.querySelectorAll('.suku2-drop.hover').forEach((d) => d.classList.remove('hover'));
  }

  function tryMatch(drop, b) {
    if (!drop || !b || b.classList.contains('matched') || !drop.isConnected) return;
    const row = drop.closest('.suku2-row');
    const ok = row.dataset.second === b.dataset.second;
    items.push({ q: row.dataset.word, a: b.dataset.second, ok });
    if (!ok) {
      api.sfx.matchWrong();
      drop.classList.add('wrong'); b.classList.add('wrong');
      message.textContent = T.tryAgain;
      setTimeout(() => { drop.classList.remove('wrong'); b.classList.remove('wrong'); }, 450);
      return;
    }
    api.sfx.matchRight();
    row.querySelector('.suku2-first').textContent += b.textContent;
    drop.remove();
    row.classList.add('matched');
    row.querySelectorAll('.suku2-choice').forEach((x) => { x.classList.add('matched'); x.disabled = true; });
    selected = null; matched++; score++;
    scoreEl.textContent = score;
    message.textContent = T.correct(row.dataset.word);
    if (matched === 4) setTimeout(() => { if (!alive || !root.isConnected) return; if (setIndex < sets.length - 1) { setIndex++; renderSet(); } else finish(); }, 750);
  }

  function finish() {
    const close = el('button.kd-btn.home', { type: 'button' }, 'Close ✖️');
    const pop = el('div.suku-pop', { role: 'dialog', 'aria-modal': 'true', 'aria-label': T.done },
      el('div.suku-pop-inner', {},
        el('div', { style: { fontSize: 'clamp(2rem,7vw,3.6rem)', marginBottom: '12px' } }, T.done),
        el('div', { style: { fontFamily: 'Quicksand, sans-serif', fontSize: '1.05rem', color: '#2C3E50', marginBottom: '18px', fontWeight: '800' } }, `${T.score}: ${score} / 20`),
        close));
    document.body.append(pop);
    window.addEventListener('hashchange', () => pop.remove(), { once: true }); // leaving via the menu
    api.sfx.applause();
    api.speak(T.allDone, { rate: 0.8, pitch: 1.05 });
    close.focus();
    close.onclick = () => {
      pop.remove();
      // Saved to the learner's scores (first-try accuracy), then the results screen.
      api.finish({ correct: items.filter((x) => x.ok).length, total: items.length, items });
    };
  }

  menu();
}
