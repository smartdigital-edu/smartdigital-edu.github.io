/**
 * Shapes module – ported from the original Kiddora site (Learn the Shape, Match the Shape, Draw the Shape,
 * Match Me). Same 15 shapes, colours, SVG drawings, texts, voice, timings and layout.
 * config.mode: 'learn' | 'match' | 'draw' | 'matchme'.
 */
import { el, cssUrl } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { backBtn, finishGame } from './n123kit.js';
import { ropeMatch, audioButton } from './matchRope.js';
import './n123.css';
import './colourMatch.css';
import './animals.css';
import './shapes.css';

const PLANK = 'images/kiddora/kd/plank.webp';

const shapes = [
  ['square', 'Square', 'Segi Empat Sama', '#0099FF'], ['circle', 'Circle', 'Bulatan', '#00B894'],
  ['rectangle', 'Rectangle', 'Segi Empat Tepat', '#FFD000'], ['triangle', 'Triangle', 'Segi Tiga', '#FF6B57'],
  ['star', 'Star', 'Bintang', '#FFB800'], ['heart', 'Heart', 'Hati', '#FF3366'],
  ['rhombus', 'Rhombus', 'Belah Ketupat', '#7C4DFF'], ['oval', 'Oval', 'Bujur', '#20C77A'],
  ['pentagon', 'Pentagon', 'Pentagon', '#C92DB4'], ['hexagon', 'Hexagon', 'Heksagon', '#24B85F'],
  ['heptagon', 'Heptagon', 'Heptagon', '#F06A18'], ['octagon', 'Octagon', 'Oktagon', '#E83E45'],
  ['nonagon', 'Nonagon', 'Nonagon', '#247FDB'], ['parallelogram', 'Parallelogram', 'Segi Empat Selari', '#8A45D1'],
  ['trapezium', 'Trapezium', 'Trapezium', '#159E91'],
].map(([id, en, ms, color]) => ({ id, en, ms, color }));

// Corner points in a 100 x 100 box, as the original draws them.
const POINTS = {
  square: [[20, 20], [80, 20], [80, 80], [20, 80]],
  rectangle: [[10, 28], [90, 28], [90, 72], [10, 72]],
  triangle: [[50, 10], [90, 85], [10, 85]],
  rhombus: [[50, 8], [88, 50], [50, 92], [12, 50]],
  pentagon: [[50, 7], [92, 38], [76, 88], [24, 88], [8, 38]],
  hexagon: [[25, 10], [75, 10], [95, 50], [75, 90], [25, 90], [5, 50]],
  heptagon: [[50, 5], [85, 22], [96, 58], [72, 91], [28, 91], [4, 58], [15, 22]],
  octagon: [[30, 6], [70, 6], [94, 30], [94, 70], [70, 94], [30, 94], [6, 70], [6, 30]],
  nonagon: [[50, 4], [79, 15], [96, 40], [90, 70], [67, 91], [35, 94], [10, 76], [3, 45], [20, 18]],
  parallelogram: [[27, 22], [92, 22], [73, 78], [8, 78]],
  trapezium: [[28, 22], [72, 22], [92, 80], [8, 80]],
  star: [[50, 5], [61, 36], [95, 36], [68, 56], [78, 90], [50, 70], [22, 90], [32, 56], [5, 36], [39, 36]],
};
const HEART = 'M50 88 C42 78 12 61 12 34 C12 16 34 8 50 27 C66 8 88 16 88 34 C88 61 58 78 50 88 Z';
const NS = 'http://www.w3.org/2000/svg';

/** The original's shapeSvg(): a filled shape, coloured or grey (Match Me's black-and-white side). */
function shapeSvg(item, bw = false, shadow = true) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `shape-svg${bw ? ' bw' : ''}${shadow ? '' : ' no-shadow'}`);
  let node;
  if (item.id === 'circle') { node = document.createElementNS(NS, 'circle'); node.setAttribute('cx', 50); node.setAttribute('cy', 50); node.setAttribute('r', 38); }
  else if (item.id === 'oval') { node = document.createElementNS(NS, 'ellipse'); node.setAttribute('cx', 50); node.setAttribute('cy', 50); node.setAttribute('rx', 43); node.setAttribute('ry', 29); }
  else if (item.id === 'heart') { node = document.createElementNS(NS, 'path'); node.setAttribute('d', HEART); }
  else { node = document.createElementNS(NS, 'polygon'); node.setAttribute('points', POINTS[item.id].map((p) => p.join(',')).join(' ')); }
  node.setAttribute('class', 'shape-fill');
  node.setAttribute('fill', bw ? '#4A4A4A' : item.color);
  svg.append(node);
  return svg;
}

/** Five sets of four, using every shape before any repeats (buildFiveShapeSets). */
function fiveSets() {
  const result = [];
  let pool = shuffle(shapes);
  for (let i = 0; i < 5; i += 1) {
    if (pool.length < 4) pool = shuffle(shapes);
    result.push(pool.splice(0, 4));
  }
  return result;
}

export default function shapesGame(root, config, api) {
  const ms = api.lang === 'ms';
  const local = (en, bm) => (ms ? bm : en);
  const name = (s) => local(s.en, s.ms);
  const speak = (s) => api.speak(name(s), { rate: 0.55, pitch: 1 }); // the original's speakShapeItem
  const click = () => api.sfx.matchGrab();
  const toMenu = () => api.navigate(api.back);
  let alive = true;
  const later = (fn, t) => setTimeout(() => { if (alive && root.isConnected) fn(); }, t);
  const show = (...nodes) => root.replaceChildren(...nodes);
  const title = (text, yellow = true) => el(`h2.kd-title.${yellow ? 'shape-yellow' : 'purple'}`, { 'aria-hidden': 'true' }, text);

  // ---------------------------------------------------------------- Learn (loops round, no score)
  function learn() {
    let i = 0;
    const progress = el('div.shape-progress-pill', { 'aria-live': 'polite' });
    const visual = el('div.shape-learn-visual');
    const nm = el('div.shape-learn-name');
    const go = (step) => { click(); i = (i + step + shapes.length) % shapes.length; render(); speak(shapes[i]); };
    show(el('div.kd.kd-shapes', {},
      title(local('Learn the Shape 🔷', 'Belajar Bentuk 🔷'), false), progress,
      el('div.shape-learn-card', {}, visual, nm, el('button.kd-sound', { type: 'button', onclick: () => speak(shapes[i]) }, local('🔊 Listen', '🔊 Dengar'))),
      el('div.kd-nav', {},
        el('button.kd-btn', { type: 'button', onclick: () => go(-1) }, '⬅ Prev'),
        backBtn(api, toMenu),
        el('button.kd-btn.green', { type: 'button', onclick: () => go(1) }, 'Next ➡'))));
    function render() {
      progress.textContent = `${local('Shape', 'Bentuk')} ${i + 1} / ${shapes.length}`;
      visual.replaceChildren(shapeSvg(shapes[i]));
      nm.textContent = name(shapes[i]);
    }
    render();
    later(() => speak(shapes[0]), 150);
  }

  // ---------------------------------------------------------------- Match the Shape / Match Me (5 sets of 4)
  function match(me) {
    const sets = fiveSets();
    let set = 0, score = 0, done = 0;
    const missed = new Set();
    const attempts = [];
    const roundEl = el('span'); const scoreEl = el('span', '0');
    const left = el('div.colour-match-col.left');
    const right = el('div.colour-match-col.right');
    const canvas = el('canvas.match-canvas', { 'aria-hidden': 'true' });
    const wrapper = el('div.colour-match-wrapper', {}, canvas, el('div.colour-match-container', {}, left, right));
    show(el(`div.kd.kd-colour-match.kd-shape-match${me ? '.kd-match-me' : ''}`, { style: { '--kd-plank': cssUrl(PLANK) } },
      title(me ? local('Match Me 🎨', 'Suaikan Saya 🎨') : local('Match the Shape 🔷', 'Suaikan Bentuk 🔷')),
      el('p.kd-sub.shape-ins', me
        ? local('Match the coloured shape with the same black-and-white shape.', 'Suaikan bentuk berwarna dengan bentuk hitam putih yang sama.')
        : local('Match each shape name with the correct shape.', 'Suaikan nama bentuk dengan bentuk yang betul.')),
      el('div.shape-status', {}, el('span', 'Set: ', roundEl, '/5'), el('span', local('Score', 'Skor'), ': ', scoreEl)),
      wrapper, backBtn(api, toMenu)));

    const rope = ropeMatch({
      wrapper, canvas, plain: me, visual: me ? '.shape-box' : '.shape-mini', onGrab: click,
      onTry(from, to) {
        const key = from.dataset.key;
        if (key !== to.dataset.key) { api.sfx.matchWrong(); missed.add(key); return false; }
        api.sfx.matchRight();
        score += 10; scoreEl.textContent = score; done += 1;
        attempts.push({ q: key, a: key, ok: !missed.has(key) });
        if (done === 4) {
          missed.clear();
          // All 4 pairs right: on to the next set by itself, as the original does.
          later(() => {
            if (set < 4) { set += 1; render(); return; }
            finishGame(api, me
              ? local('Congratulations! You completed all sets! 🎉', 'Tahniah! Anda telah lengkapkan semua set! 🎉')
              : local('Congratulations! You completed all sets! 🎉', 'Tahniah! Anda telah lengkapkan semua set! 🎉'),
            { correct: attempts.filter((a) => a.ok).length, total: attempts.length, items: attempts });
          }, 650);
        }
        return true;
      },
    });
    function render() {
      done = 0;
      roundEl.textContent = set + 1;
      const items = sets[set];
      left.replaceChildren(...shuffle(items).map((s) => (me
        ? el('div.rope-item.shape-box-item', { 'data-key': s.id, 'data-side': 'left', 'aria-label': name(s) }, el('div.shape-box', {}, shapeSvg(s, false, false)))
        : el('div.rope-item.colour-word-item', { 'data-key': s.id, 'data-side': 'left' },
          el('span.match-colour-name', name(s)), audioButton(() => speak(s), `${local('Listen', 'Dengar')} ${name(s)}`)))));
      right.replaceChildren(...shuffle(items).map((s) => (me
        ? el('div.rope-item.shape-box-item', { 'data-key': s.id, 'data-side': 'right', 'aria-label': name(s) }, el('div.shape-box.bw', {}, shapeSvg(s, true, false)))
        : el('div.rope-item.colour-swatch-item', { 'data-key': s.id, 'data-side': 'right', 'aria-label': name(s) }, el('div.shape-mini', {}, shapeSvg(s, false, false))))));
      rope.reset();
    }
    render();
  }

  // ---------------------------------------------------------------- Draw the Shape (free tracing over a dotted guide)
  function draw() {
    let i = 0, drawing = false, last = null;
    const nm = el('div.shape-trace-name');
    const progress = el('div.trace-progress');
    const guide = el('canvas', { 'aria-hidden': 'true' });
    const ink = el('canvas', { 'aria-label': local('Drawing area', 'Ruang melukis') });
    const wrap = el('div.shape-trace-canvas-wrap', {}, guide, ink);
    const step = (d) => { click(); i = (i + d + shapes.length) % shapes.length; clear(); render(); };
    show(el('div.kd.kd-shapes.kd-shape-draw', {},
      title(local('Draw the Shape ✏️', 'Lukis Bentuk ✏️')),
      el('p.kd-sub', local('Trace the dotted shape with your finger or mouse.', 'Trace garisan bertitik menggunakan jari atau tetikus.')),
      el('div.shape-tracing-board', {}, nm, wrap,
        el('div.shape-trace-row', {},
          el('button.kd-btn.home', { type: 'button', onclick: () => step(-1) }, local('⬅ Previous', '⬅ Prev')),
          progress,
          el('button.kd-btn', { type: 'button', onclick: () => step(1) }, 'Next ➡'),
          el('button.kd-btn.shape-clear', { type: 'button', onclick: () => { click(); clear(); } }, local('🧽 Clear', '🧽 Padam')))),
      backBtn(api, toMenu, 'Back to Shape 🔷')));

    function size() {
      const r = wrap.getBoundingClientRect(), dpr = Math.max(1, devicePixelRatio || 1);
      [guide, ink].forEach((c) => {
        c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
        c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
      });
    }
    function path(ctx, id, w, h) {
      const side = Math.min(w, h) * 0.82, ox = (w - side) / 2, oy = (h - side) / 2;
      const X = (v) => ox + (v / 100) * side, Y = (v) => oy + (v / 100) * side;
      ctx.beginPath();
      if (id === 'circle') ctx.arc(X(50), Y(50), side * 0.38, 0, Math.PI * 2);
      else if (id === 'oval') ctx.ellipse(X(50), Y(50), side * 0.43, side * 0.29, 0, 0, Math.PI * 2);
      else if (id === 'heart') {
        ctx.moveTo(X(50), Y(88));
        ctx.bezierCurveTo(X(42), Y(78), X(12), Y(61), X(12), Y(34));
        ctx.bezierCurveTo(X(12), Y(16), X(34), Y(8), X(50), Y(27));
        ctx.bezierCurveTo(X(66), Y(8), X(88), Y(16), X(88), Y(34));
        ctx.bezierCurveTo(X(88), Y(61), X(58), Y(78), X(50), Y(88));
      } else {
        const pts = POINTS[id];
        ctx.moveTo(X(pts[0][0]), Y(pts[0][1]));
        pts.slice(1).forEach(([x, y]) => ctx.lineTo(X(x), Y(y)));
        ctx.closePath();
      }
      ctx.stroke();
    }
    function render() {
      const s = shapes[i], w = wrap.clientWidth, h = wrap.clientHeight, ctx = guide.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.strokeStyle = '#111'; ctx.lineWidth = Math.max(5, Math.min(w, h) * 0.014);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([1, Math.max(10, Math.min(w, h) * 0.035)]);
      path(ctx, s.id, w, h);
      ctx.restore();
      nm.textContent = name(s);
      progress.textContent = `${i + 1} / ${shapes.length}`;
    }
    function clear() { ink.getContext('2d').clearRect(0, 0, wrap.clientWidth, wrap.clientHeight); drawing = false; last = null; }
    const at = (e) => { const r = ink.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    ink.addEventListener('pointerdown', (e) => {
      e.preventDefault(); drawing = true; last = at(e);
      try { ink.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
    });
    ink.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      e.preventDefault();
      const p = at(e), ctx = ink.getContext('2d');
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = '#5E17EB'; ctx.lineWidth = Math.max(10, ink.getBoundingClientRect().width * 0.025);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      last = p;
    });
    const end = () => { drawing = false; last = null; };
    ink.addEventListener('pointerup', end);
    ink.addEventListener('pointercancel', end);
    let timer = 0;
    const onResize = () => {
      if (!root.isConnected) { window.removeEventListener('resize', onResize); return; }
      clearTimeout(timer);
      timer = setTimeout(() => { size(); clear(); render(); }, 100);
    };
    window.addEventListener('resize', onResize);
    requestAnimationFrame(() => { size(); render(); });
  }

  const mode = config.mode || 'learn';
  if (mode === 'match') match(false);
  else if (mode === 'matchme') match(true);
  else if (mode === 'draw') draw();
  else learn();
  return () => { alive = false; };
}

/**
 * Draw the Shape uses the ABC tracer (green start dot, arrows, yellow path, ink, star shower).
 * Each shape becomes one tracing stroke in the tracer's coordinates: the 100 x 100 box is
 * centred on x = 0 and scaled to 90% (x −45…45, y 5…95).
 */
const tx = (x) => +((x - 50) * 0.9).toFixed(2);
const ty = (y) => +((y - 50) * 0.9 + 50).toFixed(2);
function traceStroke(id) {
  if (id === 'circle') return 'M0 15.8 A34.2 34.2 0 0 0 0 84.2 A34.2 34.2 0 0 0 0 15.8'; // r 38 → 34.2, anticlockwise from the top
  if (id === 'oval') return 'M0 23.9 A38.7 26.1 0 0 0 0 76.1 A38.7 26.1 0 0 0 0 23.9';
  if (id === 'heart') {
    // the heart path (M/C/Z, absolute pairs), moved into tracer coordinates; starts at the bottom tip
    let i = 0;
    return HEART.replace(/-?\d+(\.\d+)?/g, (n) => String((i++ % 2 === 0 ? tx : ty)(+n))).replace(' Z', '');
  }
  const pts = POINTS[id];
  return `M${pts.map(([x, y]) => `${tx(x)} ${ty(y)}`).join(' L')} L${tx(pts[0][0])} ${ty(pts[0][1])}`;
}
export function traceConfig(lang) {
  return {
    mode: 'shape',
    letters: shapes.map((s) => s.id),
    shapes: shapes.map((s) => ({
      key: s.id,
      label: lang === 'ms' ? s.ms : s.en,
      strokes: [traceStroke(s.id)],
      icon: () => shapeSvg(s, false, false),
    })),
  };
}
