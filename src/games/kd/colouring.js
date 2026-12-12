/**
 * Colouring module – ported from the original Kiddora site (7 themes × 5 line-art pages).
 * Brush stays inside the area it starts in, Tap-Fill fills one area, Eraser, 3 sizes, 24 colours, Undo, Clear.
 * The child's colouring is kept while they switch pictures (8 most recent), as in the original.
 */
import { el } from '../../core/ui.js';
import { backBtn } from './n123kit.js';
import './colouring.css';

const THEMES = [
  { id: 'animal', en: 'Animal', ms: 'Haiwan', emoji: '🐾', col: '#F59E0B' },
  { id: 'fantasy', en: 'Fantasy', ms: 'Fantasi', emoji: '🦄', col: '#A855F7' },
  { id: 'dino', en: 'Dino', ms: 'Dino', emoji: '🦖', col: '#16A34A' },
  { id: 'vehicle', en: 'Vehicle', ms: 'Kenderaan', emoji: '🚗', col: '#2563EB' },
  { id: 'princess', en: 'Princess', ms: 'Puteri', emoji: '👑', col: '#EC4899' },
  { id: 'fruits', en: 'Fruits', ms: 'Buah-buahan', emoji: '🍓', col: '#EF4444' },
  { id: 'nature', en: 'Nature & Sea', ms: 'Alam & Laut', emoji: '🌊', col: '#0EA5E9' },
];
const COLOURS = ['#EF4444', '#FF6B6B', '#F97316', '#FDBA74', '#FACC15', '#FDE68A',
  '#84CC16', '#16A34A', '#14B8A6', '#7DD3FC', '#38BDF8', '#2563EB',
  '#1E3A8A', '#A855F7', '#C4B5FD', '#EC4899', '#F9A8D4', '#BE185D',
  '#8B4513', '#D2A679', '#FFD7B5', '#9CA3AF', '#111827', '#FFFFFF'];
const N = 1000, SCALE = N / 400, BRUSH = [11, 22, 38], ERASER = [18, 34, 56], SIZE_DOT = [8, 14, 22];

// Kept for the whole visit, like the original: the child can leave a picture and come back to it.
const saved = new Map();
const thumbCache = new Map();
const lineCache = new Map();

/* ---------- renderer (the pages are SVG paths in a 400 × 400 space) ---------- */
function drawArt(ctx, shapes, scale) {
  ctx.save(); ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = '#222';
  shapes.forEach((s) => {
    if (!s || s[0] !== 'p') return;
    const path = new Path2D(s[1]); const f = s[2] || 'w';
    const mode = f[0], sw = parseFloat(f.slice(1)) || 4.5;
    if (mode !== 'n') { ctx.fillStyle = mode === 'd' ? '#222' : '#fff'; ctx.fill(path); }
    if (mode !== 'h') { ctx.lineWidth = sw; ctx.stroke(path); }
  });
  ctx.restore();
}
function thumb(shapes) {
  if (!thumbCache.has(shapes)) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 320;
    const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 320, 320);
    drawArt(ctx, shapes, 320 / 400); thumbCache.set(shapes, cv);
  }
  const cv = document.createElement('canvas'); cv.width = cv.height = 320;
  cv.getContext('2d').drawImage(thumbCache.get(shapes), 0, 0); return cv;
}
// Transparent outline layer plus the brightness map used to find the areas.
function lineLayer(shapes) {
  if (lineCache.has(shapes)) return lineCache.get(shapes);
  const cv = document.createElement('canvas'); cv.width = cv.height = N;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, N, N); drawArt(ctx, shapes, SCALE);
  const src = ctx.getImageData(0, 0, N, N).data, lum = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) { const o = i * 4; lum[i] = (src[o] * 0.299 + src[o + 1] * 0.587 + src[o + 2] * 0.114) | 0; }
  const out = ctx.createImageData(N, N), od = out.data;
  for (let i = 0; i < N * N; i++) { const o = i * 4, a = Math.min(255, (255 - lum[i]) * 1.25) | 0; od[o] = od[o + 1] = od[o + 2] = 30; od[o + 3] = a; }
  ctx.clearRect(0, 0, N, N); ctx.putImageData(out, 0, 0);
  const entry = { canvas: cv, lum };
  lineCache.set(shapes, entry);
  while (lineCache.size > 6) lineCache.delete(lineCache.keys().next().value);
  return entry;
}
function buildRegions(lum) {
  const NN = N * N, L = new Int32Array(NN).fill(-1), T = 165, stack = new Int32Array(NN); let next = 0;
  for (let s = 0; s < NN; s++) {
    if (L[s] !== -1 || lum[s] < T) continue;
    let sp = 0; stack[sp++] = s; L[s] = next;
    while (sp) {
      const i = stack[--sp], x = i % N;
      if (x > 0 && L[i - 1] === -1 && lum[i - 1] >= T) { L[i - 1] = next; stack[sp++] = i - 1; }
      if (x < N - 1 && L[i + 1] === -1 && lum[i + 1] >= T) { L[i + 1] = next; stack[sp++] = i + 1; }
      if (i >= N && L[i - N] === -1 && lum[i - N] >= T) { L[i - N] = next; stack[sp++] = i - N; }
      if (i < NN - N && L[i + N] === -1 && lum[i + N] >= T) { L[i + N] = next; stack[sp++] = i + N; }
    }
    next++;
  }
  // Grow each area a few pixels under the outline so colour meets the line without white gaps.
  for (let pass = 0; pass < 4; pass++) {
    const prev = L.slice();
    for (let i = 0; i < NN; i++) {
      if (prev[i] !== -1) continue; const x = i % N;
      if (x > 0 && prev[i - 1] !== -1) L[i] = prev[i - 1];
      else if (x < N - 1 && prev[i + 1] !== -1) L[i] = prev[i + 1];
      else if (i >= N && prev[i - N] !== -1) L[i] = prev[i - N];
      else if (i < NN - N && prev[i + N] !== -1) L[i] = prev[i + N];
    }
  }
  const count = new Int32Array(next + 1);
  for (let i = 0; i < NN; i++) if (L[i] >= 0) count[L[i] + 1]++;
  for (let k = 1; k <= next; k++) count[k] += count[k - 1];
  const order = new Int32Array(count[next]), pos = count.slice();
  for (let i = 0; i < NN; i++) if (L[i] >= 0) order[pos[L[i]]++] = i;
  return { labels: L, order, offsets: count };
}
const hexRGB = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

export default function colouringGame(root, config, api) {
  const ms = api.lang === 'ms';
  const nm = (o) => (ms ? o.ms : o.en);
  const click = () => api.sfx.matchGrab();
  const show = (...nodes) => root.replaceChildren(...nodes);
  let ART = null, theme = null, alive = true;
  let cleanupDraw = null;

  function card(colour, canvas, label, emoji, onclick) {
    const b = el('button.clr-card', { type: 'button', 'aria-label': label, onclick: () => { click(); onclick(); } }, canvas);
    b.style.setProperty('--clr', colour);
    if (emoji) b.append(el('span.clr-emoji', emoji));
    b.append(el('b', label));
    return b;
  }
  function themes() {
    cleanupDraw?.();
    show(el('div.kd.kd-colouring', {},
      el('h2.clr-heading', { 'aria-hidden': 'true' }, ms ? 'Mewarna 🖍️' : 'Colouring 🖍️'),
      el('p.clr-sub', ms ? 'Pilih tema untuk diwarnakan!' : 'Choose a theme to colour!'),
      el('div.clr-grid', {}, ...THEMES.map((t) => card(t.col, thumb(ART[t.id][0].s), nm(t), t.emoji, () => pictures(t.id)))),
      backBtn(api, () => api.navigate(api.back), ms ? 'Kembali ke Utama 🏠' : 'Back to Home 🏠')));
  }
  function pictures(id) {
    cleanupDraw?.();
    theme = id;
    const t = THEMES.find((x) => x.id === id);
    show(el('div.kd.kd-colouring', {},
      el('h2.clr-heading', { 'aria-hidden': 'true' }, `${t.emoji} ${nm(t)}`),
      el('p.clr-sub', ms ? 'Pilih gambar!' : 'Choose a picture!'),
      el('div.clr-grid.clr-pic-grid', {}, ...ART[id].map((pic, i) => {
        const key = `${id}-${i}`;
        let cv;
        if (saved.has(key)) { // show the child's colouring on the thumbnail
          cv = document.createElement('canvas'); cv.width = cv.height = 320; const cx = cv.getContext('2d');
          const tmp = document.createElement('canvas'); tmp.width = tmp.height = N; tmp.getContext('2d').putImageData(saved.get(key), 0, 0);
          cx.drawImage(tmp, 0, 0, 320, 320); cx.drawImage(lineLayer(pic.s).canvas, 0, 0, 320, 320);
        } else cv = thumb(pic.s);
        return card(t.col, cv, nm(pic), '', () => draw(i));
      })),
      backBtn(api, themes, ms ? 'Kembali ↩️' : 'Back ↩️')));
  }

  let tool = 'brush', size = 1, colour = COLOURS[0];
  function draw(i) {
    const pic = ART[theme][i], key = `${theme}-${i}`;
    const paintCv = el('canvas.clr-paint', { width: N, height: N });
    const linesCv = el('canvas.clr-lines', { width: N, height: N });
    const stage = el('div.clr-stage', {}, paintCv, linesCv);
    const wrap = el('div.clr-stage-wrap', {}, stage);
    const pctx = paintCv.getContext('2d', { willReadFrequently: true });
    const lines = lineLayer(pic.s);
    linesCv.getContext('2d').drawImage(lines.canvas, 0, 0);
    const { labels, order, offsets } = buildRegions(lines.lum);
    let paint = saved.get(key);
    if (!paint) { paint = pctx.createImageData(N, N); paint.data.fill(255); }
    pctx.putImageData(paint, 0, 0);
    let undo = [], drawing = null, dirty = null, raf = 0;

    const sizeDot = el('i.clr-size-dot'), cur = el('i.clr-cur');
    cur.style.background = colour;
    const ibtn = (cls, icon, label, onclick, extra = {}) => el(`button.clr-ibtn${cls}`, { type: 'button', onclick, ...extra }, el('span', {}, icon), el('b', label));
    const toolBtn = (t, icon, label) => ibtn('.clr-tool', icon, label, () => { click(); setTool(t); }, { 'data-tool': t });
    const sizeBtn = ibtn('', sizeDot, ms ? 'Saiz' : 'Size', () => { click(); setSize((size + 1) % 3); if (tool === 'fill') setTool('brush'); });
    const bar = el('div.clr-bar', { role: 'toolbar', 'aria-label': 'Colouring tools' },
      ibtn('', '↩️', 'Back', () => { click(); closePalette(); leave(); pictures(theme); }),
      toolBtn('brush', '🖌️', ms ? 'Berus' : 'Brush'), toolBtn('fill', '🪣', ms ? 'Isi Warna' : 'Tap-Fill'), toolBtn('eraser', '🧽', ms ? 'Pemadam' : 'Eraser'),
      sizeBtn,
      ibtn('.clr-colour-btn', cur, ms ? 'Warna' : 'Colour', () => { click(); palette.hidden = false; }),
      ibtn('', '↶', ms ? 'Buat Asal' : 'Undo', () => { click(); const u = undo.pop(); if (u) { paint.data.set(u); pctx.putImageData(paint, 0, 0); } }),
      ibtn('', '🗑️', ms ? 'Padam' : 'Clear', () => { click(); pushUndo(); paint.data.fill(255); pctx.putImageData(paint, 0, 0); }));
    const swatches = COLOURS.map((col) => {
      const b = el('button.clr-swatch', { type: 'button', 'aria-label': `Colour ${col}` });
      b.style.background = col;
      b.classList.toggle('active', col === colour);
      b.onclick = () => {
        click(); colour = col; cur.style.background = col;
        swatches.forEach((s) => s.classList.toggle('active', s === b));
        if (tool === 'eraser') setTool('brush');
        closePalette();
      };
      return b;
    });
    const palette = el('div.clr-pop', { hidden: true },
      el('div.clr-pop-box', { role: 'dialog', 'aria-modal': 'true' },
        el('div.clr-pop-title', ms ? 'Pilih warna 🎨' : 'Pick a colour 🎨'),
        el('div.clr-palette', {}, ...swatches),
        el('button.kd-btn.clr-ok', { type: 'button', onclick: () => { click(); closePalette(); } }, 'OK ✔️')));
    palette.addEventListener('click', (e) => { if (e.target === palette) closePalette(); });
    function closePalette() { palette.hidden = true; }

    show(el('div.kd-colouring-draw', {}, el('div.clr-draw', {}, bar, wrap), palette));
    function setTool(t) {
      tool = t;
      bar.querySelectorAll('.clr-tool').forEach((b) => b.classList.toggle('active', b.dataset.tool === t));
      sizeBtn.classList.toggle('dim', t === 'fill');
    }
    function setSize(s) { size = s; sizeDot.style.width = sizeDot.style.height = `${SIZE_DOT[s]}px`; }
    setTool(tool); setSize(size);

    const fit = () => {
      if (!wrap.isConnected) return;
      const s = Math.max(200, Math.floor(Math.min(wrap.clientWidth, wrap.clientHeight)));
      stage.style.width = stage.style.height = `${s}px`;
    };
    requestAnimationFrame(fit);
    const ro = new ResizeObserver(fit); ro.observe(wrap);

    const pt = (ev) => { const b = stage.getBoundingClientRect(); return { x: (ev.clientX - b.left) / b.width * N, y: (ev.clientY - b.top) / b.height * N }; };
    function regionAt(q) {
      const x0 = Math.round(q.x), y0 = Math.round(q.y);
      for (let rad = 0; rad <= 16; rad++) {
        for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== rad) continue;
          const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= N || y >= N) continue;
          const l = labels[y * N + x]; if (l >= 0) return l;
        }
      }
      return -1;
    }
    function flush() { raf = 0; if (!dirty) return; const [x0, y0, x1, y1] = dirty; dirty = null; pctx.putImageData(paint, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1); }
    function markDirty(x0, y0, x1, y1) {
      if (!dirty) dirty = [x0, y0, x1, y1];
      else { dirty[0] = Math.min(dirty[0], x0); dirty[1] = Math.min(dirty[1], y0); dirty[2] = Math.max(dirty[2], x1); dirty[3] = Math.max(dirty[3], y1); }
      if (!raf) raf = requestAnimationFrame(flush);
    }
    function stamp(q, rad, rgb, region) {
      const d = paint.data, r2 = rad * rad;
      const x0 = Math.max(0, Math.floor(q.x - rad)), x1 = Math.min(N - 1, Math.ceil(q.x + rad));
      const y0 = Math.max(0, Math.floor(q.y - rad)), y1 = Math.min(N - 1, Math.ceil(q.y + rad));
      for (let y = y0; y <= y1; y++) {
        const dy = y - q.y;
        for (let x = x0; x <= x1; x++) {
          const dx = x - q.x; if (dx * dx + dy * dy > r2) continue;
          const i = y * N + x; if (region !== null && labels[i] !== region) continue;
          const o = i * 4; d[o] = rgb[0]; d[o + 1] = rgb[1]; d[o + 2] = rgb[2]; d[o + 3] = 255;
        }
      }
      markDirty(x0, y0, x1, y1);
    }
    function strokeTo(q) {
      const a = drawing.last, dist = Math.hypot(q.x - a.x, q.y - a.y), step = Math.max(1, drawing.rad * 0.35), n = Math.ceil(dist / step);
      for (let k = 1; k <= n; k++) stamp({ x: a.x + (q.x - a.x) * k / n, y: a.y + (q.y - a.y) * k / n }, drawing.rad, drawing.rgb, drawing.region);
      drawing.last = q;
    }
    function fillAt(q) {
      const reg = regionAt(q); if (reg < 0) return false;
      pushUndo();
      const rgb = hexRGB(colour), d = paint.data;
      for (let k = offsets[reg]; k < offsets[reg + 1]; k++) { const o = order[k] * 4; d[o] = rgb[0]; d[o + 1] = rgb[1]; d[o + 2] = rgb[2]; d[o + 3] = 255; }
      pctx.putImageData(paint, 0, 0); return true;
    }
    function pushUndo() { undo.push(new Uint8ClampedArray(paint.data)); if (undo.length > 8) undo.shift(); }
    function onDown(ev) {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      ev.preventDefault(); const q = pt(ev);
      if (tool === 'fill') { if (fillAt(q)) click(); return; }
      const region = tool === 'brush' ? regionAt(q) : null;
      if (tool === 'brush' && region < 0) return;
      try { stage.setPointerCapture(ev.pointerId); } catch { /* synthetic events */ }
      pushUndo();
      drawing = { id: ev.pointerId, last: q, region, rad: (tool === 'eraser' ? ERASER : BRUSH)[size], rgb: tool === 'eraser' ? [255, 255, 255] : hexRGB(colour) };
      stamp(q, drawing.rad, drawing.rgb, drawing.region);
    }
    function onMove(ev) {
      if (!drawing || ev.pointerId !== drawing.id) return; ev.preventDefault();
      const evs = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [];
      (evs.length ? evs : [ev]).forEach((x) => strokeTo(pt(x)));
    }
    function onUp(ev) { if (drawing && ev.pointerId === drawing.id) { drawing = null; flush(); } }
    stage.addEventListener('pointerdown', onDown); stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp); stage.addEventListener('pointercancel', onUp); stage.addEventListener('lostpointercapture', onUp);

    // Keep this picture's colouring when the child leaves it.
    function leave() {
      drawing = null; if (raf) cancelAnimationFrame(raf); flush(); ro.disconnect();
      saved.delete(key); saved.set(key, paint);
      while (saved.size > 8) saved.delete(saved.keys().next().value);
      cleanupDraw = null;
    }
    cleanupDraw = leave;
  }

  show(el('div.kd.kd-colouring', {}, el('p.clr-sub', ms ? 'Menyediakan buku mewarna…' : 'Getting the colouring book ready…')));
  import('./colouringArt.js').then((m) => { if (!alive || !root.isConnected) return; ART = m.default; themes(); });
  return () => { alive = false; cleanupDraw?.(); };
}
