/**
 * Bijak Math pictures for the new questions, drawn in SVG (no image files needed except the RM
 * coins and notes from the original Kiddora money game). `visual(spec)` returns a DOM node.
 */
import { el } from '../../core/ui.js';
import { fmt } from './gen.js';

const NS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs = {}, ...kids) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
  kids.flat().forEach((c) => c != null && n.append(c instanceof Node ? c : document.createTextNode(String(c))));
  return n;
}
// Drawn at their natural size (shrinks on small screens via max-width).
const svg = (w, h, label, ...kids) => s('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, class: 'bm-svg', role: 'img', 'aria-label': label }, ...kids);

export const MONEY_IMG = (v) => `images/bijakmath/money/${v}.webp`;
const moneyLabel = (v) => (v < 100 ? `${v} sen` : `RM${v / 100}`);

/* ---------- clock ---------- */
export function clockFace(h, m, { size = 200 } = {}) {
  const c = 100;
  const ticks = [];
  for (let i = 0; i < 60; i++) {
    const a = (i * 6 * Math.PI) / 180; const big = i % 5 === 0;
    ticks.push(s('line', { x1: c + Math.sin(a) * (big ? 78 : 84), y1: c - Math.cos(a) * (big ? 78 : 84), x2: c + Math.sin(a) * 90, y2: c - Math.cos(a) * 90, stroke: '#2C3E50', 'stroke-width': big ? 3 : 1 }));
  }
  const nums = Array.from({ length: 12 }, (_, i) => {
    const a = ((i + 1) * 30 * Math.PI) / 180;
    return s('text', { x: c + Math.sin(a) * 64, y: c - Math.cos(a) * 64 + 7, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: '#1A237E' }, i + 1);
  });
  const hourA = ((h % 12) * 30 + m * 0.5); const minA = m * 6;
  const hand = (deg, len, w, color, cls) => s('line', { class: cls, x1: c, y1: c, x2: c, y2: c - len, stroke: color, 'stroke-width': w, 'stroke-linecap': 'round', transform: `rotate(${deg} ${c} ${c})` });
  return s('svg', { viewBox: '0 0 200 200', class: 'bm-svg bm-clock', width: size, height: size, role: 'img', 'aria-label': `${h}:${String(m).padStart(2, '0')}` },
    s('circle', { cx: c, cy: c, r: 96, fill: '#FFF9C4', stroke: '#FF7043', 'stroke-width': 8 }),
    ticks, nums,
    hand(hourA, 45, 8, '#1A237E', 'bm-hour'),
    hand(minA, 72, 5, '#E53935', 'bm-minute'),
    s('circle', { cx: c, cy: c, r: 7, fill: '#2C3E50' }));
}

/* ---------- fractions ---------- */
export function pie(d, n, { size = 170, onTap, shaded } = {}) {
  const c = 85; const r = 78; const parts = [];
  for (let i = 0; i < d; i++) {
    const a1 = (i / d) * 2 * Math.PI - Math.PI / 2; const a2 = ((i + 1) / d) * 2 * Math.PI - Math.PI / 2;
    const on = shaded ? shaded.has(i) : i < n;
    const p = d === 1
      ? s('circle', { cx: c, cy: c, r })
      : s('path', { d: `M${c},${c} L${c + r * Math.cos(a1)},${c + r * Math.sin(a1)} A${r},${r} 0 ${a2 - a1 > Math.PI ? 1 : 0} 1 ${c + r * Math.cos(a2)},${c + r * Math.sin(a2)} Z` });
    p.setAttribute('fill', on ? '#FFC107' : '#FFFFFF');
    p.setAttribute('stroke', '#D84315'); p.setAttribute('stroke-width', 3);
    if (onTap) { p.style.cursor = 'pointer'; p.addEventListener('click', () => onTap(i, p)); p.dataset.part = i; }
    parts.push(p);
  }
  return s('svg', { viewBox: '0 0 170 170', class: 'bm-svg', width: size, height: size, role: 'img', 'aria-label': `${n}/${d}` }, parts);
}
export function bar(d, n, { width = 300, onTap, shaded } = {}) {
  const w = 300 / d; const parts = [];
  for (let i = 0; i < d; i++) {
    const on = shaded ? shaded.has(i) : i < n;
    const p = s('rect', { x: i * w + 2, y: 4, width: w - 2, height: 52, rx: 4, fill: on ? '#29B6F6' : '#FFFFFF', stroke: '#1565C0', 'stroke-width': 3 });
    if (onTap) { p.style.cursor = 'pointer'; p.addEventListener('click', () => onTap(i, p)); p.dataset.part = i; }
    parts.push(p);
  }
  return s('svg', { viewBox: '0 0 304 60', class: 'bm-svg', width, role: 'img', 'aria-label': `${n}/${d}` }, parts);
}
function grid100(d, n) {
  const cells = []; const per = d === 100 ? 10 : d;
  for (let i = 0; i < d; i++) {
    const x = (i % per) * 20; const y = Math.floor(i / per) * 20;
    cells.push(s('rect', { x: x + 1, y: y + 1, width: 18, height: 18, fill: i < n ? '#66BB6A' : '#FFFFFF', stroke: '#2E7D32', 'stroke-width': 1 }));
  }
  return svg(per * 20 + 2, Math.ceil(d / per) * 20 + 2, `${n}/${d}`, cells);
}

/* ---------- numbers ---------- */
function numline({ start, step, ticks, arrowAt, dp }) {
  const W = 340; const gap = (W - 40) / (ticks - 1); const items = [];
  items.push(s('line', { x1: 10, y1: 60, x2: W - 10, y2: 60, stroke: '#2C3E50', 'stroke-width': 3 }));
  for (let i = 0; i < ticks; i++) {
    const x = 20 + i * gap; const val = start + step * i;
    items.push(s('line', { x1: x, y1: 50, x2: x, y2: 70, stroke: '#2C3E50', 'stroke-width': 3 }));
    if (i !== arrowAt && (i === 0 || i === ticks - 1 || i % 2 === 0)) {
      items.push(s('text', { x, y: 95, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: '#1A237E' }, dp ? val.toFixed(dp) : fmt(Math.round(val))));
    }
  }
  const ax = 20 + arrowAt * gap;
  items.push(s('path', { d: `M${ax},44 L${ax - 10},20 L${ax - 4},20 L${ax - 4},4 L${ax + 4},4 L${ax + 4},20 L${ax + 10},20 Z`, fill: '#E53935' }));
  items.push(s('text', { x: ax, y: 95, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 700, fill: '#E53935' }, '?'));
  return svg(W, 104, 'number line', items);
}
function blocks({ h, t, o }) {
  const items = []; let x = 4;
  for (let i = 0; i < h; i++) { // hundreds flats
    for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) items.push(s('rect', { x: x + c * 6, y: 4 + r * 6, width: 6, height: 6, fill: '#FF7043', stroke: '#BF360C', 'stroke-width': 0.6 }));
    x += 66;
  }
  for (let i = 0; i < t; i++) { // tens rods
    for (let r = 0; r < 10; r++) items.push(s('rect', { x, y: 4 + r * 6, width: 6, height: 6, fill: '#29B6F6', stroke: '#01579B', 'stroke-width': 0.6 }));
    x += 10;
  }
  x += 6;
  for (let i = 0; i < o; i++) items.push(s('rect', { x: x + (i % 3) * 8, y: 46 - Math.floor(i / 3) * 8, width: 6, height: 6, fill: '#66BB6A', stroke: '#1B5E20', 'stroke-width': 0.6 }));
  x += 28;
  return svg(Math.max(x, 60), 68, 'blocks', items);
}
function column({ a, b, op }) {
  const A = fmt(a); const B = fmt(b); const w = Math.max(A.length, B.length) + 2;
  const row = (txt, cls) => el(`div.bm-col-row${cls ? `.${cls}` : ''}`, {}, txt.padStart(w, ' '));
  return el('div.bm-column', { 'aria-label': `${A} ${op} ${B}` }, row(A), row(`${op} ${B}`, 'op'), el('div.bm-col-line'), row('?', 'ans'));
}

/* ---------- groups of things ---------- */
function emoji({ groups, op }) {
  const parts = [];
  groups.forEach((g, gi) => {
    if (gi && op) parts.push(el('span.bm-emoji-op', {}, op));
    parts.push(el('div.bm-emoji-group', {}, Array.from({ length: g.n }, (_, i) => el(`span.bm-emoji${g.crossed && i >= g.n - g.crossed ? '.crossed' : ''}`, {}, g.e))));
  });
  return el('div.bm-emoji-row', {}, parts);
}
function array({ rows, cols, e }) {
  return el('div.bm-array', { style: { gridTemplateColumns: `repeat(${cols}, auto)` } }, Array.from({ length: rows * cols }, () => el('span.bm-emoji', {}, e)));
}
function share({ total, groups, e }) {
  return el('div.bm-share', {},
    el('div.bm-emoji-group', {}, Array.from({ length: total }, () => el('span.bm-emoji.small', {}, e))),
    el('div.bm-plates', {}, Array.from({ length: groups }, () => el('span.bm-plate', {}, '🧒'))));
}
function coins({ items }) {
  return el('div.bm-money', {}, items.map((v) => el(`img.bm-money-img${v < 100 ? '.coin' : ''}`, { src: MONEY_IMG(v), alt: moneyLabel(v) })));
}

/* ---------- measuring ---------- */
function ruler({ len, e }) {
  const max = Math.max(15, Math.ceil(len) + 1); const px = 300 / max; const items = [];
  items.push(s('rect', { x: 10, y: 50, width: max * px + 10, height: 40, rx: 4, fill: '#FFE082', stroke: '#FFA000', 'stroke-width': 2 }));
  for (let i = 0; i <= max * 10; i++) {
    const x = 15 + (i / 10) * px; const big = i % 10 === 0; const mid = i % 5 === 0;
    items.push(s('line', { x1: x, y1: 50, x2: x, y2: 50 + (big ? 16 : mid ? 11 : 6), stroke: '#5D4037', 'stroke-width': big ? 1.6 : 0.8 }));
    if (big) items.push(s('text', { x, y: 82, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 700, fill: '#5D4037' }, i / 10));
  }
  items.push(s('rect', { x: 15, y: 22, width: len * px, height: 20, rx: 10, fill: '#FF7043', stroke: '#BF360C', 'stroke-width': 2 }));
  items.push(s('text', { x: 15 + len * px + 4, y: 38, 'font-size': 18 }, e));
  return svg(340, 96, 'ruler', items);
}
function scale({ value, max, unit, e }) {
  const c = 100; const items = [];
  items.push(s('rect', { x: 20, y: 40, width: 160, height: 150, rx: 22, fill: '#1E88E5' }));
  items.push(s('rect', { x: 50, y: 10, width: 100, height: 22, rx: 6, fill: '#90A4AE' }));
  items.push(s('text', { x: c, y: 28, 'text-anchor': 'middle', 'font-size': 22 }, e));
  items.push(s('circle', { cx: c, cy: 120, r: 62, fill: '#FFFFFF', stroke: '#0D47A1', 'stroke-width': 4 }));
  const steps = 10;
  for (let i = 0; i <= steps * 2; i++) {
    const a = (-135 + (270 * i) / (steps * 2)) * (Math.PI / 180); const big = i % 2 === 0;
    items.push(s('line', { x1: c + Math.sin(a) * (big ? 46 : 51), y1: 120 - Math.cos(a) * (big ? 46 : 51), x2: c + Math.sin(a) * 57, y2: 120 - Math.cos(a) * 57, stroke: '#263238', 'stroke-width': big ? 2.4 : 1.2 }));
    if (big && i % 4 === 0) items.push(s('text', { x: c + Math.sin(a) * 36, y: 120 - Math.cos(a) * 36 + 4, 'text-anchor': 'middle', 'font-size': 9, 'font-weight': 700, fill: '#263238' }, fmt((max * i) / (steps * 2))));
  }
  const deg = -135 + (270 * value) / max;
  items.push(s('line', { x1: c, y1: 120, x2: c, y2: 72, stroke: '#E53935', 'stroke-width': 4, 'stroke-linecap': 'round', transform: `rotate(${deg} ${c} 120)` }));
  items.push(s('circle', { cx: c, cy: 120, r: 5, fill: '#263238' }));
  items.push(s('text', { x: c, y: 165, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#0D47A1' }, unit));
  const out = svg(200, 196, 'scale', items); out.setAttribute('width', 160); out.setAttribute('height', 157); return out;
}
function beaker({ value, max, step }) {
  const top = 20; const bottom = 190; const h = bottom - top; const items = [];
  const level = bottom - (value / max) * h;
  items.push(s('rect', { x: 60, y: level, width: 100, height: bottom - level, fill: '#4FC3F7', opacity: 0.85 }));
  items.push(s('path', { d: `M60,${top - 10} L60,${bottom} Q60,198 70,198 L150,198 Q160,198 160,${bottom} L160,${top - 10}`, fill: 'none', stroke: '#546E7A', 'stroke-width': 4 }));
  for (let v = step; v <= max; v += step) {
    const y = bottom - (v / max) * h; const big = (v / step) % 2 === 0 || max / step <= 5;
    items.push(s('line', { x1: 60, y1: y, x2: big ? 90 : 78, y2: y, stroke: '#263238', 'stroke-width': 2 }));
    if (big) items.push(s('text', { x: 166, y: y + 4, 'font-size': 11, 'font-weight': 700, fill: '#263238' }, `${v}`));
  }
  items.push(s('text', { x: 166, y: top - 4, 'font-size': 11, 'font-weight': 700, fill: '#546E7A' }, 'mℓ'));
  const out = svg(220, 205, 'beaker', items); out.setAttribute('width', 172); out.setAttribute('height', 160); return out;
}
function chart({ labels, values }) {
  const max = Math.max(...values) + 1; const W = 300; const H = 180; const bw = (W - 40) / values.length; const items = [];
  for (let v = 0; v <= max; v += max > 10 ? 2 : 1) {
    const y = H - 20 - (v / max) * (H - 40);
    items.push(s('line', { x1: 30, y1: y, x2: W, y2: y, stroke: '#E0E0E0' }));
    items.push(s('text', { x: 24, y: y + 4, 'text-anchor': 'end', 'font-size': 10, fill: '#455A64' }, v));
  }
  values.forEach((v, i) => {
    const x = 36 + i * bw; const hgt = (v / max) * (H - 40);
    items.push(s('rect', { x, y: H - 20 - hgt, width: bw - 12, height: hgt, rx: 4, fill: ['#1E88E5', '#FF7043', '#FFC107', '#E53935', '#66BB6A'][i % 5] }));
    items.push(s('text', { x: x + (bw - 12) / 2, y: H - 24 - hgt, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#263238' }, v));
    items.push(s('text', { x: x + (bw - 12) / 2, y: H - 4, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#263238' }, labels[i]));
  });
  const out = svg(W, H, 'chart', items); out.setAttribute('height', 150); out.setAttribute('width', 250); return out;
}
function bars({ fracs }) {
  return el('div.bm-bars', {}, fracs.map(([n, d]) => el('div.bm-bar-row', {}, bar(d, n, { width: 280 }), el('span', {}, `${n}/${d}`))));
}

const DRAW = {
  emoji, array, share, coins, blocks, column, numline, ruler, scale, beaker, chart, bars,
  clock: ({ h, m }) => clockFace(h, m, { size: 170 }),
  clocks: ({ times }) => el('div.bm-clocks', {}, times.map(([h, m]) => clockFace(h, m, { size: 120 }))),
  pie: ({ d, n }) => pie(d, n),
  bar: ({ d, n }) => bar(d, n),
  grid: ({ d, n }) => grid100(d, n),
};

export function visual(spec) {
  const draw = spec && DRAW[spec.v];
  return draw ? el('div.bm-visual', {}, draw(spec)) : null;
}
