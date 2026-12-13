/**
 * letterTrace – ABC tracing on lined paper, one stroke at a time (A→Z, or a→z).
 *
 * The letter is drawn as thick grey strokes. The current stroke turns yellow with a green
 * numbered start dot and a dashed arrow line; the child drags from the dot along the arrows.
 * The colour fills in as far as they have traced (they may lift and carry on; going far off the
 * stroke just stops the ink). When every stroke is done the letter celebrates and moves on.
 *
 * Board: ‹ (exit), "LETTER n/26" progress, ? (help), sound; letter card, "Write uppercase A",
 * 🔊 and "Show me"; Uppercase / Lowercase tabs; Back · Next · Redo.
 *
 * Config: { letters: ['A', …, 'Z'] }   (lowercase is derived)
 * Result: correct = letters traced in the current case, total = letters in the set.
 */
import { el } from '../core/ui.js';
import { isSoundOn, setSound, onSoundChange } from '../core/audio.js';
import { strokesFor } from './letterStrokes.js';
import './letterTrace.css';

const NS = 'http://www.w3.org/2000/svg';
const VIEW = { x: -50, y: -20, w: 100, h: 160 }; // paper; writing lines at y = 0, 50, 100, 130
const svg = (tag, attrs = {}) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

const TEXT = {
  en: {
    number: 'Number', writeNum: (n) => `Write number ${n}`, shape: 'Shape', traceShape: (n) => `Trace the ${n}`,
    letter: 'Letter', upper: 'ABC • Uppercase', lower: 'abc • Lowercase', show: 'Show me', back: 'Back', next: 'Next', redo: 'Redo',
    write: (c, l) => `Write ${c === 'upper' ? 'uppercase' : 'lowercase'} ${l}`,
    help: 'Put your finger on the green dot and follow the arrows.', start: 'Start at the green dot!', stay: 'Stay on the yellow path!',
    great: (l) => `Great job! ${l}!`, exit: 'Back to activities', listen: 'Listen', help1: 'Help', sound: 'Sound',
  },
  ms: {
    number: 'Nombor', writeNum: (n) => `Tulis nombor ${n}`, shape: 'Bentuk', traceShape: (n) => `Surih ${n}`,
    letter: 'Huruf', upper: 'ABC • Huruf Besar', lower: 'abc • Huruf Kecil', show: 'Tunjuk', back: 'Undur', next: 'Seterusnya', redo: 'Ulang',
    write: (c, l) => `Tulis huruf ${c === 'upper' ? 'besar' : 'kecil'} ${l}`,
    help: 'Letak jari pada titik hijau dan ikut anak panah.', start: 'Mula di titik hijau!', stay: 'Ikut laluan kuning!',
    great: (l) => `Bagus! ${l}!`, exit: 'Kembali ke aktiviti', listen: 'Dengar', help1: 'Bantuan', sound: 'Bunyi',
  },
};

/** Sample a path every ~1 unit: [{ x, y, d }] (d = distance from the start). */
function sample(path) {
  const len = path.getTotalLength();
  const n = Math.max(2, Math.ceil(len));
  const pts = [];
  for (let i = 0; i <= n; i += 1) {
    const d = (len * i) / n;
    const p = path.getPointAtLength(d);
    pts.push({ x: p.x, y: p.y, d });
  }
  return { len, pts };
}

export default function letterTrace(root, config, api) {
  const T = TEXT[api.lang] || TEXT.en;
  const UP = config.letters;
  const isShape = config.mode === 'shape'; // Draw the Shape: config.shapes = [{ key, label, strokes, icon() }]
  const isNum = config.mode === 'num' || isShape; // 123 Tracing: numbers 1–10, no case tabs
  const shapeOf = (k) => (config.shapes || []).find((x) => x.key === k);
  const nameOf = (k) => (isShape ? shapeOf(k).label : k);
  const sets = isNum ? { upper: UP, lower: UP } : { upper: UP, lower: UP.map((l) => l.toLowerCase()) };
  let kase = 'upper';
  let index = 0;
  const done = { upper: new Set(), lower: new Set() };
  const retried = new Set();
  let finished = false;
  let advanceTimer = null;
  let showAnim = null;

  /* ---------- board ---------- */
  const soundBtn = el('button.lt-icon', { type: 'button', onclick: () => setSound(!isSoundOn()) });
  const paintSound = () => {
    soundBtn.textContent = isSoundOn() ? '🔊' : '🔇';
    soundBtn.setAttribute('aria-label', T.sound);
    soundBtn.setAttribute('aria-pressed', String(isSoundOn()));
  };
  paintSound();
  const offSound = onSoundChange(paintSound);

  const count = el('span.lt-count');
  const fill = el('span.lt-fill');
  const letterCard = el('span.lt-card', { 'aria-hidden': 'true' });
  const say = el('h2.lt-say', { tabindex: '-1' });
  const hint = el('p.lt-hint', { role: 'status', 'aria-live': 'polite' });
  const tabUpper = el('button.lt-tab', { type: 'button', onclick: () => setCase('upper') }, T.upper);
  const tabLower = el('button.lt-tab', { type: 'button', onclick: () => setCase('lower') }, T.lower);
  const paper = svg('svg', { viewBox: isShape ? '-50 -30 100 160' : `${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`, class: 'lt-svg', role: 'img' });
  const nextBtn = el('button.lt-btn.next', { type: 'button', onclick: () => go(1) }, `${T.next} ➡`);

  const speakPrompt = () => api.speak(say.textContent);
  root.append(el('div.lt-board', {},
    el('div.lt-top', {},
      el('button.lt-icon', { type: 'button', 'aria-label': T.exit, onclick: () => { stop(); api.navigate(api.back || '/home'); } }, '‹'),
      el('div.lt-progress', { role: 'progressbar', 'aria-valuemin': 1, 'aria-valuemax': UP.length },
        el('span.lt-label', isShape ? T.shape : isNum ? T.number : T.letter), count, el('span.lt-bar', {}, fill)),
      el('button.lt-icon', { type: 'button', 'aria-label': T.help1, onclick: () => { hint.textContent = T.help; api.speak(T.help); } }, '?'),
      soundBtn),
    el('div.lt-head', {},
      letterCard,
      el('div.lt-head-text', {},
        say,
        el('div.lt-head-btns', {},
          el('button.lt-icon.small', { type: 'button', 'aria-label': T.listen, onclick: speakPrompt }, '🔊'),
          el('button.lt-show', { type: 'button', onclick: () => showMe() }, el('span', { 'aria-hidden': 'true' }, '✋'), ` ${T.show}`)))),
    isNum ? null : el('div.lt-tabs', { role: 'tablist' }, tabUpper, tabLower),
    el('div.lt-paper', {}, paper, hint),
    el('div.lt-bottom', {},
      el('button.lt-btn', { type: 'button', onclick: () => go(-1) }, `⬅ ${T.back}`),
      nextBtn,
      el('button.lt-btn', { type: 'button', onclick: () => draw() }, el('span', { 'aria-hidden': 'true' }, '🧽'), ` ${T.redo}`))));

  /* ---------- one letter ---------- */
  let strokes = []; // { pts, len, done: 0..len, el: { base, ink } }
  let current = 0;
  let layer = null; // <g> with everything that changes per letter

  function stop() {
    clearTimeout(advanceTimer);
    if (showAnim) { cancelAnimationFrame(showAnim); showAnim = null; }
  }

  function setCase(c) {
    if (c === kase) return;
    kase = c;
    draw();
  }

  function go(step) {
    stop();
    const n = index + step;
    if (n < 0) return;
    if (n >= sets[kase].length) { finish(); return; }
    index = n;
    draw();
  }

  function finish() {
    if (finished) return;
    finished = true;
    stop();
    offSound();
    const list = sets[kase];
    const items = list.map((l) => ({ label: nameOf(l), result: done[kase].has(l) ? (retried.has(`${kase}:${l}`) ? 'retry' : 'first') : 'wrong' }));
    api.finish({ correct: done[kase].size, total: list.length, items });
  }

  function lines() {
    const g = svg('g', { class: 'lt-lines', 'aria-hidden': 'true' });
    const line = (y, cls) => g.append(svg('line', { x1: VIEW.x, x2: VIEW.x + VIEW.w, y1: y, y2: y, class: cls }));
    line(0, 'top'); line(50, 'mid'); line(100, 'base'); line(130, 'desc');
    return g;
  }

  function draw() {
    stop();
    const letter = sets[kase][index];
    const width = isShape ? 15 : isNum ? (letter === '10' ? 15 : 20) : kase === 'upper' ? 20 : 17;
    tabUpper.classList.toggle('on', kase === 'upper');
    tabLower.classList.toggle('on', kase === 'lower');
    tabUpper.setAttribute('aria-selected', String(kase === 'upper'));
    tabLower.setAttribute('aria-selected', String(kase === 'lower'));
    count.textContent = `${index + 1}/${sets[kase].length}`;
    fill.style.width = `${((index + 1) / sets[kase].length) * 100}%`;
    count.parentElement.setAttribute('aria-valuenow', index + 1);
    if (isShape) letterCard.replaceChildren(shapeOf(letter).icon()); else letterCard.textContent = letter;
    say.textContent = isShape ? T.traceShape(nameOf(letter)) : isNum ? T.writeNum(letter) : T.write(kase, letter);
    hint.textContent = '';
    paper.setAttribute('aria-label', say.textContent);

    paper.replaceChildren(...(isShape ? [] : [lines()])); // shapes: no writing lines
    layer = svg('g', { class: 'lt-letter' });
    paper.append(layer);
    strokes = ((isShape ? shapeOf(letter).strokes : strokesFor(letter)) || []).map((d) => {
      const base = svg('path', { d, class: 'lt-stroke', 'stroke-width': width });
      layer.append(base);
      const { len, pts } = sample(base);
      return { d, len, pts, done: 0, tap: len < 6, width, base };
    });
    // Ink layers on top of all grey strokes (so a later stroke never hides earlier ink).
    strokes.forEach((s) => {
      s.ink = svg('path', { d: s.d, class: 'lt-ink', 'stroke-width': s.width, 'stroke-dasharray': `${s.len + 1} ${s.len + 1}`, 'stroke-dashoffset': s.len + 1 });
      layer.append(s.ink);
    });
    current = 0;
    guide();
    speakPrompt();
    say.focus({ preventScroll: true });
  }

  /** Highlight the current stroke: yellow band, dashed arrow line, numbered start dot. */
  let guideEls = [];
  function guide() {
    guideEls.forEach((n) => n.remove());
    guideEls = [];
    strokes.forEach((s, i) => s.base.classList.toggle('now', i === current));
    const s = strokes[current];
    if (!s) return;
    const g = svg('g', { class: 'lt-guide', 'aria-hidden': 'true' });
    s.arrows = [];
    if (!s.tap) {
      // The dotted line disappears behind the ink as the child traces: a mask hides the traced part.
      const id = `lt-mask-${Math.random().toString(36).slice(2, 8)}`;
      const mask = svg('mask', { id, maskUnits: 'userSpaceOnUse', x: VIEW.x, y: VIEW.y, width: VIEW.w, height: VIEW.h });
      s.maskPath = svg('path', { d: s.d, fill: 'none', stroke: '#000', 'stroke-width': s.width + 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': `${s.len + 1} ${s.len + 1}`, 'stroke-dashoffset': s.len + 1 - s.done });
      mask.append(svg('rect', { x: VIEW.x, y: VIEW.y, width: VIEW.w, height: VIEW.h, fill: '#fff' }), s.maskPath);
      g.append(mask, svg('path', { d: s.d, class: 'lt-dash', mask: `url(#${id})` }));
      // arrowheads along the stroke, pointing the way to go
      [0.28, 0.58, 0.88].forEach((f) => {
        const i = Math.min(s.pts.length - 2, Math.round(f * (s.pts.length - 1)));
        const a = s.pts[i]; const b = s.pts[Math.min(s.pts.length - 1, i + 2)];
        const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
        const arrow = svg('path', { d: 'M3 0 L-3 -3 L-3 3 Z', class: 'lt-arrow', transform: `translate(${a.x} ${a.y}) rotate(${ang}) scale(1.15)` });
        s.arrows.push({ at: a.d, el: arrow });
        g.append(arrow);
      });
    }
    const p = s.pts[0];
    const dot = svg('g', { class: 'lt-dot', transform: `translate(${p.x} ${p.y})` });
    dot.append(svg('circle', { r: 11.5, class: 'ring' }), svg('circle', { r: 8.5, class: 'disc' }));
    const num = svg('text', { class: 'num', 'text-anchor': 'middle', 'dominant-baseline': 'central', y: 0.6 });
    num.textContent = String(current + 1);
    dot.append(num);
    g.append(dot);
    layer.append(g);
    guideEls = [g];
    s.dotEl = dot;
  }

  function setDone(s, d) {
    s.done = d;
    s.ink.setAttribute('stroke-dashoffset', String(Math.max(0, s.len + 1 - d)));
    s.maskPath?.setAttribute('stroke-dashoffset', String(Math.max(0, s.len + 1 - d)));
    s.arrows?.forEach((ar) => ar.el.classList.toggle('gone', ar.at <= d)); // arrows vanish once passed
    if (s.dotEl && !s.tap) {
      const p = s.pts[Math.min(s.pts.length - 1, Math.round((d / s.len) * (s.pts.length - 1)))];
      s.dotEl.setAttribute('transform', `translate(${p.x} ${p.y})`);
    }
  }

  function strokeComplete() {
    const s = strokes[current];
    setDone(s, s.len + 1);
    s.base.classList.remove('now');
    s.base.classList.add('done');
    current += 1;
    if (current < strokes.length) {
      api.sfx.pop();
      guide();
      return;
    }
    guideEls.forEach((n) => n.remove());
    const letter = sets[kase][index];
    done[kase].add(letter);
    api.sfx.win();
    starShower();
    layer.classList.add('lt-cheer');
    hint.textContent = `⭐ ${T.great(nameOf(letter))}`;
    api.speak(T.great(nameOf(letter)));
    nextBtn.classList.add('pulse');
    advanceTimer = setTimeout(() => { nextBtn.classList.remove('pulse'); go(1); }, 2200);
  }

  /** Letter finished: stars pop out of the middle of the paper and shower down. */
  function starShower() {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const box = paper.parentElement;
    const burst = el('div.lt-stars', { 'aria-hidden': 'true' });
    // flat, soft-coloured stars (pastel green, purple, pink, coral, brown, yellow)
    const colours = ['#a8e06e', '#c7a4ff', '#ff9fb6', '#f28b78', '#8d6e63', '#ffd36b', '#9fd0ff'];
    for (let i = 0; i < 22; i += 1) {
      const ang = (Math.PI * 2 * i) / 22 + Math.random() * 0.4;
      const r = 100 + Math.random() * 110; // how far it pops out (px)
      const star = el('span.lt-star', {
        style: {
          '--x': `${Math.cos(ang) * r}px`, '--y': `${Math.sin(ang) * r * 0.8 - 40}px`,
          '--fall': `${180 + Math.random() * 160}px`, '--rot': `${Math.random() * 720 - 360}deg`,
          '--size': `${18 + Math.random() * 22}px`, '--delay': `${Math.random() * 0.15}s`,
          '--c': colours[i % colours.length], '--o': (0.45 + Math.random() * 0.35).toFixed(2),
        },
      });
      burst.append(star);
    }
    box.append(burst);
    [120, 260, 420].forEach((ms) => setTimeout(() => api.sfx.pop(), ms));
    setTimeout(() => burst.remove(), 2100);
  }

  /* ---------- tracing ---------- */
  const toPaper = (e) => {
    const pt = paper.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const m = paper.getScreenCTM();
    return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
  };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  let tracing = false;
  let down = false; // finger / pen / mouse is on the paper (it may be between strokes)
  const pointAt = (st) => st.pts[Math.min(st.pts.length - 1, Math.round((st.done / st.len) * (st.pts.length - 1)))];
  // A pen (Apple Pencil, stylus) or finger is less exact than a mouse: catch it from further away.
  const reach = (e) => (e.pointerType === 'mouse' ? 15 : 22);

  /** Start (or pick up again) the current stroke if the pointer is near where the ink stopped. */
  function tryStart(e, p, { quiet = false } = {}) {
    const s = strokes[current];
    if (!s || showAnim) return false;
    if (dist(p, pointAt(s)) > reach(e)) {
      if (!quiet) {
        hint.textContent = T.start;
        s.dotEl?.classList.remove('lt-wiggle'); void s.dotEl?.getBBox(); s.dotEl?.classList.add('lt-wiggle');
      }
      return false;
    }
    if (s.tap) { strokeComplete(); return true; }
    tracing = true;
    hint.textContent = '';
    return true;
  }

  /** Move the ink along the stroke to follow the pointer. */
  function follow(e, p) {
    const s = strokes[current];
    // look ahead of what is already traced (further for quick pen strokes); never jump far
    const from = Math.round((s.done / s.len) * (s.pts.length - 1));
    const to = Math.min(s.pts.length - 1, from + 40);
    let best = -1; let bestD = Infinity;
    for (let i = from; i <= to; i += 1) {
      const d = dist(p, s.pts[i]);
      if (d < bestD) { bestD = d; best = i; }
    }
    if (bestD > s.width * (e.pointerType === 'mouse' ? 1.25 : 1.5)) { // wandered off: stop the ink, keep what is done
      tracing = false;
      if (!down) return; // mouse hovering away (e.g. to a button): just pause, no telling-off
      retried.add(`${kase}:${sets[kase][index]}`);
      hint.textContent = T.stay;
      api.sfx.tap();
      return;
    }
    if (s.pts[best].d > s.done) setDone(s, s.pts[best].d);
    // done: the next stroke lights up, and the pen can slide straight onto it without lifting
    if (s.done >= s.len - 2) { tracing = false; strokeComplete(); }
  }

  paper.addEventListener('pointerdown', (e) => {
    if (!strokes[current] || showAnim) return;
    e.preventDefault();
    down = true;
    try { paper.setPointerCapture(e.pointerId); } catch { /* synthetic or already released pointer */ }
    tryStart(e, toPaper(e));
  });
  // Mouse: no need to click – just move over the ink and it follows (like a pen that is always down).
  const hovering = (e) => e.pointerType === 'mouse' && !down;
  paper.addEventListener('pointermove', (e) => {
    if ((!down && !hovering(e)) || !strokes[current]) return;
    const list = e.getCoalescedEvents?.();
    const events = list && list.length ? list : [e];
    for (const ev of events) {
      if (!strokes[current]) return;
      const p = toPaper(ev);
      // pen still down but not tracing (between strokes, or slipped off): pick up again when it is back on the ink
      if (!tracing && !tryStart(e, p, { quiet: true })) continue;
      if (tracing) follow(e, p);
    }
  });
  const up = () => { tracing = false; down = false; };
  paper.addEventListener('pointerup', up);
  paper.addEventListener('pointercancel', up);
  paper.addEventListener('lostpointercapture', up);
  paper.addEventListener('pointerleave', (e) => { if (hovering(e)) tracing = false; });
  // iPad / iPhone: stop the page scrolling, the magnifier or text selection while writing
  const noScroll = (e) => { if (e.cancelable) e.preventDefault(); };
  paper.addEventListener('touchstart', noScroll, { passive: false });
  paper.addEventListener('touchmove', noScroll, { passive: false });

  /* ---------- show me: a hand traces the remaining strokes ---------- */
  function showMe() {
    if (showAnim || current >= strokes.length) return;
    const hand = svg('text', { class: 'lt-hand', 'text-anchor': 'middle', 'dominant-baseline': 'central' });
    hand.textContent = '👆';
    const demo = svg('g', { class: 'lt-demo', 'aria-hidden': 'true' });
    layer.append(demo, hand);
    const todo = strokes.slice(current);
    let k = 0; let t0 = null;
    const speed = 0.09; // units per ms
    const frame = (ts) => {
      const s = todo[k];
      if (t0 == null) t0 = ts;
      const d = Math.min(s.len, (ts - t0) * speed);
      const p = s.pts[Math.round((d / s.len) * (s.pts.length - 1))];
      hand.setAttribute('x', p.x + 3); hand.setAttribute('y', p.y + 7);
      if (!s.demo) {
        s.demo = svg('path', { d: s.d, class: 'lt-demo-ink', 'stroke-width': s.width * 0.45, 'stroke-dasharray': `${s.len + 1} ${s.len + 1}` });
        demo.append(s.demo);
      }
      s.demo.setAttribute('stroke-dashoffset', String(s.len + 1 - d));
      if (d >= s.len) { k += 1; t0 = null; }
      if (k < todo.length) { showAnim = requestAnimationFrame(frame); return; }
      showAnim = null;
      setTimeout(() => { demo.remove(); hand.remove(); todo.forEach((x) => { delete x.demo; }); }, 500);
    };
    api.speak(T.help);
    showAnim = requestAnimationFrame(frame);
  }

  draw();
}
