/**
 * Grammar Hub topic – a 1:1 port of the original Grammar Hub site
 * (bijakdigital21-lang.github.io/Grammarhub.): Lesson Time → Select Question Count →
 * quiz (multiple choice) / spelling (letters into boxes) / build the sentence → results.
 * Same lessons, questions, pictures, sounds (Web Audio, same notes), messages and layout.
 * The score is saved to the learner's account when the results show.
 */
import data from './data.json';
import { shuffle } from '../../core/scoring.js';
import { stopSpeaking, isSoundOn } from '../../core/audio.js';
import './gh.css';

/* ---- sounds: the original site's Web Audio notes ---- */
let ctx = null;
const ac = () => {
  if (!isSoundOn()) return null;
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
};
function tone(type, f0, f1, t0, len, vol, ramp = 'exp') {
  const a = ac(); if (!a) return;
  const now = a.currentTime + t0;
  const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, now);
  if (f1) o.frequency[ramp === 'exp' ? 'exponentialRampToValueAtTime' : 'linearRampToValueAtTime'](f1, now + len);
  g.gain.setValueAtTime(vol, now); g.gain.linearRampToValueAtTime(0.01, now + len);
  o.connect(g); g.connect(a.destination); o.start(now); o.stop(now + len);
}
export const playClick = () => tone('sine', 600, 300, 0, 0.08, 0.2);
const playCorrect = () => { tone('triangle', 523.25, 0, 0, 0.15, 0.3); tone('triangle', 659.25, 0, 0.1, 0.2, 0.3); };
const playWrong = () => tone('sawtooth', 220, 130, 0, 0.25, 0.3, 'lin');
function speakWord(word) {
  if (!isSoundOn() || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(word);
  u.lang = 'en-US'; u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

/* ---- tiny DOM helper ---- */
function h(tag, attrs = {}, ...kids) {
  const [name, ...cls] = tag.split('.');
  const n = document.createElement(name);
  if (cls.length) n.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on')) n[k.toLowerCase()] = v;
    else if (k === 'style') Object.assign(n.style, v);
    else n.setAttribute(k, v);
  }
  n.append(...kids.flat().filter((k) => k != null && k !== false));
  return n;
}
const btn = (cls, label, onClick, style) => h(`button.${cls}`, { type: 'button', style, onClick: () => { playClick(); onClick(); } }, label);

function formattedDateTime() {
  const now = new Date();
  return `${now.toLocaleDateString('en-GB')}, ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}
/** The original repeats the shuffled bank until there are enough questions. */
function extend(bank, count) {
  let out = [];
  while (out.length < count) out = out.concat(shuffle([...bank]));
  return out.slice(0, count);
}

export default function ghTopic(host, config, api) {
  const topic = config.topic;
  const card = h('div.gh-card');
  host.append(h('div.gh-classic-game', {}, card));
  const show = (...nodes) => { card.replaceChildren(...nodes); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const goHome = () => { stopSpeaking(); api.navigate('/home'); };
  const homeBtn = (label = 'Home 🏠') => btn('action-btn.home-btn', label, goHome);
  const quitBtn = () => btn('action-btn.home-btn', 'Home 🏠', () => {
    if (window.confirm('Are you sure you want to exit the quiz and return to Home? Your current score for this quiz will not be saved.')) goHome();
  });
  let count = 10;

  /* ---- lesson ---- */
  function lesson() {
    const l = data.lessons[topic];
    show(
      h('h2', { style: { color: '#333' }, tabindex: '-1' }, 'Lesson Time! 📖'),
      h('div.lesson-box', {},
        h('div.lesson-title', {}, l.title),
        h('div.lesson-desc', { html: l.desc }),
        h('div.lesson-example', {}, h('strong', {}, 'Examples:'), h('div', { html: l.examples }))),
      btn('action-btn', 'Choose Questions 🚀', countPick, { display: 'inline-block', backgroundColor: 'var(--primary-green)', boxShadow: '0 4px 0 #5aa33d' }),
      h('br'),
      homeBtn(),
    );
  }

  /* ---- question count ---- */
  function countPick() {
    show(
      h('h2', { style: { color: '#5E17EB', fontFamily: "'Fredoka One', cursive" }, tabindex: '-1' }, 'Select Question Count 📝'),
      h('p', { style: { color: '#666', marginTop: '5px' } }, 'How many questions would you like to answer?'),
      h('div.question-count-grid', {}, [5, 10, 20, 40].map((n) => btn('count-btn', `${n} Questions`, () => {
        count = n;
        if (topic === 'spelling') spellingQuiz();
        else if (topic === 'buildSentence') sentenceQuiz();
        else quiz();
      }))),
      h('br'),
      homeBtn('Back to Home 🏠'),
    );
  }

  const header = (label, numEl, totalEl, scoreEl) => h('div.quiz-header', {},
    h('span', {}, label),
    h('span', {}, 'Question: ', numEl, '/', totalEl),
    h('span', {}, 'Score: ', scoreEl));

  /* ---- multiple choice ---- */
  function quiz() {
    const qs = extend(data.questions[topic], count);
    let i = 0; let score = 0; let canAnswer = true;
    const num = h('span'); const total = h('span', {}, String(count)); const sc = h('span', {}, '0');
    const qText = h('div.question-box');
    const opts = h('div.options-grid');
    const explain = h('div.explain-box', { role: 'status', 'aria-live': 'polite' });
    const next = btn('action-btn', 'Next Question ➔', () => { i++; if (i < qs.length) load(); else results(score); }, { display: 'none' });
    show(header(topic.toUpperCase(), num, total, sc), qText, opts, explain, h('div.quiz-action-container', {}, next, quitBtn()));
    function load() {
      canAnswer = true;
      next.style.display = 'none';
      explain.style.display = 'none';
      const q = qs[i];
      num.textContent = i + 1;
      qText.textContent = q.q;
      opts.replaceChildren(...q.options.map((o, idx) => {
        const b = h('button.option-btn', { type: 'button' }, o);
        b.onclick = () => {
          if (!canAnswer) return;
          canAnswer = false;
          if (idx === q.answer) { b.classList.add('correct'); playCorrect(); score++; sc.textContent = score; } else {
            b.classList.add('wrong'); playWrong(); opts.children[q.answer].classList.add('correct');
          }
          // Explanation (added to the original questions): why the answer is right.
          explain.replaceChildren(h('strong', {}, idx === q.answer ? '✅ Correct! ' : `❌ The answer is "${q.options[q.answer]}". `), q.explain || '');
          explain.style.display = 'block';
          next.style.display = 'block';
        };
        return b;
      }));
    }
    load();
  }

  /* ---- spelling ---- */
  function spellingQuiz() {
    const qs = extend(data.spelling, count);
    let i = 0; let score = 0; let filled = []; let bank = [];
    const num = h('span'); const total = h('span', {}, String(count)); const sc = h('span', {}, '0');
    const img = h('img', { alt: 'Spelling Object' });
    const slots = h('div.slots-container'); const letters = h('div.bank-container');
    const next = btn('action-btn', 'Next Word ➔', () => { i++; if (i < qs.length) load(); else results(score); }, { display: 'none' });
    show(
      header('SPELLING', num, total, sc),
      h('div.spelling-img-container', {}, img),
      h('button.audio-btn', { type: 'button', onClick: () => speakWord(qs[i].word) }, '🔊 Hear Word'),
      h('p', { style: { fontWeight: 700, color: '#555', marginBottom: '5px' } }, 'Drag or tap letters into the boxes below:'),
      slots, letters,
      h('div.quiz-action-container', { style: { marginTop: '20px' } }, next, quitBtn()),
    );
    function load() {
      next.style.display = 'none';
      const w = qs[i].word;
      num.textContent = i + 1;
      img.src = qs[i].img;
      speakWord(w);
      filled = new Array(w.length).fill(null);
      const arr = w.split('');
      const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      while (arr.length < w.length + 3) arr.push(abc[Math.floor(Math.random() * abc.length)]);
      bank = shuffle(arr).map((letter, id) => ({ id, letter, used: false }));
      render();
    }
    const place = (slotIdx, bankIdx) => {
      if (filled[slotIdx] !== null || bank[bankIdx].used) return;
      filled[slotIdx] = { letter: bank[bankIdx].letter, bankIndex: bankIdx };
      bank[bankIdx].used = true;
      render(); check();
    };
    function render() {
      slots.replaceChildren(...filled.map((v, idx) => {
        const s = h(`div.letter-slot${v ? '.filled' : ''}`, {}, v ? v.letter : '_');
        s.dataset.slot = idx;
        s.onclick = () => { if (v !== null) { bank[v.bankIndex].used = false; filled[idx] = null; render(); } };
        return s;
      }));
      letters.replaceChildren(...bank.map((item, bi) => {
        const l = h(`div.draggable-letter${item.used ? '.used' : ''}`, {}, item.letter);
        l.onclick = () => { if (!item.used) { const e = filled.indexOf(null); if (e !== -1) place(e, bi); } };
        if (!item.used) dragTo(l, slots, '.letter-slot', (el) => place(Number(el.dataset.slot), bi));
        return l;
      }));
    }
    function check() {
      if (filled.includes(null)) return;
      const w = qs[i].word;
      if (filled.map((x) => x.letter).join('') === w) {
        playCorrect(); score++; sc.textContent = score;
        speakWord('Great job! Correct!');
        next.style.display = 'block';
      } else { playWrong(); speakWord('Try again!'); }
    }
    load();
  }

  /* ---- build the sentence ---- */
  function sentenceQuiz() {
    const qs = extend(data.sentences, count);
    let i = 0; let score = 0; let canAnswer = true; let arranged = []; let words = [];
    const num = h('span'); const total = h('span', {}, String(count)); const sc = h('span', {}, '0');
    const drop = h('div.sentence-drop-area'); const wordBank = h('div.bank-container');
    const correctBox = h('div.correct-answer-box');
    const checkBtn = btn('action-btn', 'Check Answer ✔️', checkAnswer, { backgroundColor: 'var(--primary-green)', boxShadow: '0 4px 0 #5aa33d' });
    const next = btn('action-btn', 'Next Question ➔', () => { i++; if (i < qs.length) load(); else results(score); }, { display: 'none' });
    show(
      header('BUILD THE SENTENCE', num, total, sc),
      h('p', { style: { fontWeight: 700, color: '#555', marginBottom: '5px' } }, 'Drag or tap words below to arrange the correct sentence:'),
      drop, wordBank, correctBox,
      h('div.quiz-action-container', { style: { marginTop: '15px' } }, checkBtn, next, quitBtn()),
    );
    function load() {
      canAnswer = true;
      checkBtn.style.display = 'inline-block'; next.style.display = 'none';
      correctBox.style.display = 'none'; correctBox.innerHTML = '';
      num.textContent = i + 1;
      arranged = [];
      words = shuffle(qs[i].split(' ')).map((word, id) => ({ id, word, used: false }));
      render();
    }
    const add = (bi) => {
      if (!canAnswer || words[bi].used) return;
      arranged.push({ word: words[bi].word, bankIndex: bi });
      words[bi].used = true;
      render();
    };
    function render() {
      drop.replaceChildren(...arranged.map((item, ai) => {
        const c = h('div.word-chip', {}, item.word);
        c.onclick = () => { if (!canAnswer) return; words[item.bankIndex].used = false; arranged.splice(ai, 1); render(); };
        return c;
      }));
      wordBank.replaceChildren(...words.map((item, bi) => {
        const c = h(`div.word-chip${item.used ? '.used' : ''}`, {}, item.word);
        c.onclick = () => add(bi);
        if (!item.used && canAnswer) dragTo(c, drop, null, () => add(bi));
        return c;
      }));
    }
    function checkAnswer() {
      if (!canAnswer) return;
      canAnswer = false;
      checkBtn.style.display = 'none';
      if (arranged.map((x) => x.word).join(' ') === qs[i]) { playCorrect(); score++; sc.textContent = score; } else {
        playWrong();
        correctBox.innerHTML = '<strong>Correct Sentence:</strong><br>';
        correctBox.append(qs[i]);
        correctBox.style.display = 'block';
      }
      render();
      next.style.display = 'inline-block';
    }
    load();
  }

  /* ---- results ---- */
  function results(score) {
    const when = formattedDateTime();
    const pct = Math.round((score / count) * 100);
    api.finish({ correct: score, total: count, showResults: false });
    show(
      h('h2', { tabindex: '-1' }, 'Awesome Job! 🎉'),
      h('p', {}, 'You have completed the quiz!'),
      h('div.result-score', {}, `${pct}%`),
      h('div.completion-time', {}, `📅 Completed on: ${when}`),
      h('p', { style: { fontWeight: 700, color: '#555' } },
        pct === 100 ? "🌟 Outstanding! Perfect Score! You're a Grammar Champion! 🌟"
          : pct >= 70 ? '👍 Great Job! Keep up the brilliant work!'
            : pct >= 50 ? '😊 Good try! Practice makes perfect!'
              : "💪 Don't give up! You can do better next time!"),
      h('br'),
      btn('action-btn.home-btn', 'Back to Menu 🏠', goHome, { display: 'inline-block' }),
    );
  }

  lesson();
}

/**
 * Drag with a finger or mouse (the original used HTML drag-and-drop, which does not work on phones).
 * Dropping on `zone` (or on one of its `targetSel` children) calls onDrop(target).
 */
function dragTo(node, zone, targetSel, onDrop) {
  node.style.touchAction = 'none';
  node.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const sx = e.clientX; const sy = e.clientY;
    let ghost = null; let holder = null; let over = null;
    const highlight = (ev) => {
      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      const t = targetSel ? under?.closest(targetSel) : under?.closest('.sentence-drop-area');
      const next = t && zone.contains(t) ? t : null;
      if (next !== over) { over?.classList.remove('drag-over'); next?.classList.add('drag-over'); over = next; }
    };
    const move = (ev) => {
      if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8) return;
      if (!ghost) {
        const r = node.getBoundingClientRect();
        // The tile itself travels with the finger: a styled copy (inside a
        // .gh-classic-game holder so it keeps its yellow look), while the
        // original fades in place.
        holder = document.createElement('div');
        holder.className = 'gh-classic-game gh-drag-holder';
        ghost = node.cloneNode(true);
        ghost.classList.add('dragging');
        Object.assign(ghost.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: 0 });
        ghost.dataset.dx = sx - r.left; ghost.dataset.dy = sy - r.top;
        holder.append(ghost);
        document.body.append(holder);
        node.classList.add('drag-source');
      }
      ghost.style.left = `${ev.clientX - ghost.dataset.dx}px`;
      ghost.style.top = `${ev.clientY - ghost.dataset.dy}px`;
      highlight(ev);
    };
    const up = (ev) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (!ghost) return; // a plain tap: the click handler runs
      holder.remove();
      node.classList.remove('drag-source');
      over?.classList.remove('drag-over');
      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      const target = targetSel ? under?.closest(targetSel) : under?.closest('.sentence-drop-area');
      if (target && zone.contains(target)) onDrop(target);
      // swallow the click that follows a drag
      const stop = (ce) => { ce.stopPropagation(); ce.preventDefault(); };
      node.addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => node.removeEventListener('click', stop, { capture: true }), 50);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  });
}
