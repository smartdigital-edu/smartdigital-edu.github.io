/**
 * Puzzle – ported from the original Kiddora site (scripts/app-09.js).
 * 10 rounds; each picture is cut into 6 jigsaw pieces with curved tabs. Drag a piece into place,
 * or tap a piece and then its space. "Excellent!" after each picture, "All Done!" at the end.
 */
import { el } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { backBtn } from './n123kit.js';
import './puzzle.css';

const PICTURES = Array.from({ length: 19 }, (_, i) => `images/kiddora/kd/puzzle/${String(i + 1).padStart(2, '0')}.webp`);
const NS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs = {}) { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; }

// Shared curved edges are reversed for neighbouring pieces, so every tab fits its neighbour.
function edge(a, b, amp) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  const p = (t, k = 0) => [a[0] + t * dx + nx * amp * k, a[1] + t * dy + ny * amp * k];
  return [{ a, b: p(0.32), line: true }, { a: p(0.32), c: p(0.46), d: p(0.38, 1), b: p(0.44, 1) }, { a: p(0.44, 1), c: p(0.48, 1.4), d: p(0.56, 1.4), b: p(0.60, 1) },
    { a: p(0.60, 1), c: p(0.67, 1), d: p(0.55), b: p(0.68) }, { a: p(0.68), b, line: true }];
}
function commands(e, reverse) {
  return (reverse ? e.slice().reverse() : e).map((q) => (q.line ? `L ${(reverse ? q.a : q.b).join(' ')}`
    : `C ${(reverse ? [q.d, q.c, q.a] : [q.c, q.d, q.b]).map((pt) => pt.join(' ')).join(' ')}`)).join(' ');
}
let uid = 0;

export default function puzzleGame(root, config, api) {
  const ms = api.lang === 'ms';
  const tr = (en, bm) => (ms ? bm : en);
  let session = 0, round = 0, timer = 0, loadingTimer = 0, pieces = [], selected = null, drag = null, done = 0, busy = true, W = 900, H = 600, imageURL = '';
  let alive = true;
  const order = shuffle(PICTURES).slice(0, 10);
  const missed = new Set();
  const attempts = [];

  const progress = el('span.pz-progress');
  const board = el('div.pz-board');
  const tray = el('div.pz-tray');
  const statusEl = el('p.pz-status', { role: 'status', 'aria-live': 'polite' });
  const retry = el('button.kd-btn.green.pz-retry', { type: 'button', hidden: true, onclick: () => loadRound() }, tr('Try again', 'Cuba lagi'));
  const popTitle = el('div.pz-pop-title');
  const pop = el('div.pz-pop', { role: 'dialog', 'aria-modal': 'true', hidden: true }, el('div.pz-pop-card', {}, el('div.pz-stars', '🌟 🎉 🌟'), popTitle));
  document.body.append(pop);
  root.replaceChildren(el('div.kd.kd-puzzle', {},
    el('div.pz-top', {}, el('h2', '🧩 Puzzle'), progress),
    el('p.pz-instruction', tr('Drag each piece into place, or tap a piece then its matching space.', 'Seret kepingan ke tempatnya, atau tekan kepingan kemudian tekan ruang yang sepadan.')),
    // Picture on the left, pieces on the right (stacked on narrow screens).
    // The pieces sit in a side panel with the progress on top (below the picture on phones).
    el('div.pz-play', {}, board, el('div.pz-side', {}, statusEl, tray)),
    el('div.pz-controls', {}, retry, backBtn(api, () => { stop(); api.navigate(api.back); }, tr('Back to Home 🏠', 'Kembali ke Utama 🏠')))));
  // A click sound on every tap, as in the original (captured before dragging takes over).
  root.addEventListener('pointerdown', (e) => { if (e.isPrimary !== false && e.button === 0) api.sfx.matchGrab(); }, true);

  const status = () => { statusEl.textContent = `${done} / 6 ${tr('pieces placed', 'kepingan siap')}`; };
  function cancelDrag() { if (drag) { drag.ghost.remove(); drag = null; } }
  function stop() { session++; clearTimeout(timer); clearTimeout(loadingTimer); cancelDrag(); selected = null; busy = true; pop.hidden = true; }

  function loadRound() {
    clearTimeout(timer); clearTimeout(loadingTimer); cancelDrag(); selected = null; busy = true; done = 0; pieces = [];
    pop.hidden = true; retry.hidden = true; board.replaceChildren(); tray.replaceChildren();
    progress.textContent = `${round + 1} / 10`;
    statusEl.textContent = tr('Loading picture…', 'Gambar sedang dimuat…');
    const token = ++session; let settled = false; const img = new Image();
    const fail = () => {
      if (token !== session || settled) return; settled = true; clearTimeout(loadingTimer);
      statusEl.textContent = tr('Picture could not load. Check your connection and try again.', 'Gambar gagal dimuat. Semak internet dan tekan Cuba lagi.');
      retry.hidden = false;
    };
    img.onload = () => {
      if (token !== session || settled || !alive) return;
      if (!img.naturalWidth) { fail(); return; }
      settled = true; clearTimeout(loadingTimer);
      W = 900; H = 900 * img.naturalHeight / img.naturalWidth; imageURL = order[round];
      build(); busy = false; status();
      if (round < 9) { const next = new Image(); next.src = order[round + 1]; }
    };
    img.onerror = fail; loadingTimer = setTimeout(fail, 20000); img.src = order[round];
  }

  function build() {
    const amp = Math.min(W / 3, H / 2) * 0.21;
    const v = Array.from({ length: 3 }, (_, r) => Array.from({ length: 4 }, (_, c) => [
      c === 0 ? 0 : c === 3 ? W : W * (c / 3 + (Math.random() - 0.5) * 0.09),
      r === 0 ? 0 : r === 2 ? H : H * (0.5 + (Math.random() - 0.5) * 0.14)]));
    const he = Array.from({ length: 3 }, (_, r) => Array.from({ length: 3 }, (_, c) => edge(v[r][c], v[r][c + 1], r === 1 ? amp * (c % 2 ? 1 : -1) : 0)));
    const ve = Array.from({ length: 2 }, (_, r) => Array.from({ length: 4 }, (_, c) => edge(v[r][c], v[r + 1][c], c > 0 && c < 3 ? amp * ((r + c) % 2 ? 1 : -1) : 0)));
    const boardSvg = svg('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-label': tr('Puzzle board', 'Papan puzzle') }), defs = svg('defs');
    boardSvg.append(defs);
    boardSvg.append(svg('image', { href: imageURL, width: W, height: H, opacity: 0.16, preserveAspectRatio: 'none' }));
    const prefix = `pz-${++uid}`;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      const id = r * 3 + c, vertices = [v[r][c], v[r][c + 1], v[r + 1][c + 1], v[r + 1][c]];
      const d = `M ${v[r][c].join(' ')} ${commands(he[r][c], false)} ${commands(ve[r][c + 1], false)} ${commands(he[r + 1][c], true)} ${commands(ve[r][c], true)} Z`;
      const clipId = `${prefix}-${id}`, clip = svg('clipPath', { id: clipId }); clip.append(svg('path', { d })); defs.append(clip);
      const placed = svg('image', { href: imageURL, width: W, height: H, 'clip-path': `url(#${clipId})`, preserveAspectRatio: 'none', visibility: 'hidden', 'pointer-events': 'none' });
      boardSvg.append(placed);
      const target = svg('path', { d, class: 'pz-target', role: 'button', tabindex: 0, 'aria-label': `${tr('Space ', 'Ruang ')}${id + 1}` });
      boardSvg.append(target);
      const pad = amp * 1.6;
      const minX = Math.max(0, Math.min(...vertices.map((q) => q[0])) - pad), minY = Math.max(0, Math.min(...vertices.map((q) => q[1])) - pad);
      const maxX = Math.min(W, Math.max(...vertices.map((q) => q[0])) + pad), maxY = Math.min(H, Math.max(...vertices.map((q) => q[1])) + pad);
      pieces.push({ id, d, clipId, placed, target, x: minX, y: minY, w: maxX - minX, h: maxY - minY, placedOK: false });
      target.onclick = () => { if (selected !== null) attempt(selected, id); };
      target.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); target.onclick(); } };
    }
    board.append(boardSvg);
    shuffle(pieces).forEach((p) => {
      const b = el('button', { type: 'button', 'aria-label': `${tr('Piece ', 'Kepingan ')}${p.id + 1}`, 'aria-pressed': 'false' });
      const preview = svg('svg', { viewBox: `${p.x} ${p.y} ${p.w} ${p.h}`, 'aria-hidden': 'true' });
      const localDefs = svg('defs'), cl = svg('clipPath', { id: `${p.clipId}-tray` }); cl.append(svg('path', { d: p.d })); localDefs.append(cl); preview.append(localDefs);
      preview.append(svg('image', { href: imageURL, width: W, height: H, 'clip-path': `url(#${p.clipId}-tray)`, preserveAspectRatio: 'none' }));
      preview.append(svg('path', { d: p.d, fill: 'none', stroke: '#62439b', 'stroke-width': 2 }));
      b.append(preview); p.button = b;
      b.onclick = () => { if (!busy && !p.placedOK) select(p.id); };
      b.onpointerdown = (e) => startDrag(e, p); b.onpointermove = moveDrag; b.onpointerup = endDrag; b.onpointercancel = cancelDrag; b.onlostpointercapture = cancelDrag;
      tray.append(b);
    });
  }
  function select(id) {
    selected = id;
    pieces.forEach((p) => { p.button.classList.toggle('pz-selected', p.id === id); p.button.setAttribute('aria-pressed', String(p.id === id)); });
  }
  function startDrag(e, p) {
    if (busy || p.placedOK || (e.pointerType === 'mouse' && e.button !== 0) || drag) return;
    e.preventDefault(); select(p.id);
    const rect = board.querySelector('svg').getBoundingClientRect(), scale = rect.width / W;
    const ghost = p.button.querySelector('svg').cloneNode(true);
    const clip = ghost.querySelector('clipPath'), gid = `${p.clipId}-drag`; clip.id = gid; ghost.querySelector('image').setAttribute('clip-path', `url(#${gid})`);
    ghost.classList.add('pz-drag'); ghost.style.width = `${p.w * scale}px`; ghost.style.height = `${p.h * scale}px`;
    document.body.append(ghost);
    drag = { id: p.id, pointer: e.pointerId, ghost, w: p.w * scale, h: p.h * scale, startX: e.clientX, startY: e.clientY, moved: false };
    try { p.button.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
    positionGhost(e);
  }
  function positionGhost(e) { if (!drag) return; drag.ghost.style.left = `${e.clientX - drag.w / 2}px`; drag.ghost.style.top = `${e.clientY - drag.h / 2}px`; }
  function moveDrag(e) {
    if (!drag || e.pointerId !== drag.pointer) return; e.preventDefault();
    if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 7) drag.moved = true;
    positionGhost(e);
  }
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.pointer) return;
    const st = drag; cancelDrag(); if (!st.moved) return;
    const rect = board.querySelector('svg').getBoundingClientRect(), p = pieces.find((q) => q.id === st.id);
    const x = (e.clientX - rect.left) * W / rect.width, y = (e.clientY - rect.top) * H / rect.height;
    const tolerance = Math.min(W / 3, H / 2) * 0.43;
    if (Math.hypot(x - (p.x + p.w / 2), y - (p.y + p.h / 2)) < tolerance) attempt(p.id, p.id);
    else { missed.add(`${round}-${p.id}`); statusEl.textContent = tr('Try another space. You can do it!', 'Cuba ruang lain. Kamu boleh!'); }
  }
  function attempt(pieceId, spaceId) {
    if (busy || selected === null) return;
    const p = pieces.find((q) => q.id === pieceId); if (p.placedOK) return;
    if (pieceId !== spaceId) {
      missed.add(`${round}-${pieceId}`);
      api.sfx.matchWrong();
      statusEl.textContent = tr('Try another space. You can do it!', 'Cuba ruang lain. Kamu boleh!');
      return;
    }
    p.placedOK = true; p.placed.setAttribute('visibility', 'visible'); p.target.style.display = 'none';
    p.button.disabled = true; p.button.classList.remove('pz-selected'); p.button.setAttribute('aria-pressed', 'false');
    selected = null; done++; status();
    attempts.push({ q: `picture ${round + 1} piece ${pieceId + 1}`, a: 'placed', ok: !missed.has(`${round}-${pieceId}`) });
    api.sfx.matchRight();
    if (done === 6) complete();
  }
  function popup(text) { popTitle.textContent = text; pop.hidden = false; }
  function complete() {
    busy = true; const token = session;
    popup('Excellent!'); api.speak('Excellent!', { lang: 'en' });
    timer = setTimeout(() => {
      if (token !== session || !alive) return;
      pop.hidden = true;
      if (round < 9) { round++; loadRound(); return; }
      popup('All Done!'); api.sfx.applause?.(); api.speak('All Done!', { lang: 'en' });
      timer = setTimeout(() => {
        if (token !== session || !alive) return;
        stop();
        api.finish({ correct: attempts.filter((a) => a.ok).length, total: attempts.length, items: attempts });
      }, 2000);
    }, 2000);
  }
  const onResize = () => cancelDrag();
  window.addEventListener('resize', onResize);
  loadRound();
  return () => { alive = false; stop(); pop.remove(); window.removeEventListener('resize', onResize); };
}
