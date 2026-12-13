/*
 * Rope matching, ported from the original Kiddora site (shared by every "Match" activity):
 * drag from a card on one side to its partner on the other; a thin twisted cotton rope is
 * drawn between them, ending in metal eyelets on each card.
 */

/** The part of a card the rope attaches to (a picture on the right, else the card itself). */
function visualOf(item, visualSelector) {
  return item.dataset.side === 'right' && visualSelector ? item.querySelector(visualSelector) || item : item;
}
/** Paint cans start further in than the edge of their SVG. */
function edgeX(item, visual, direction, inset) {
  if (item.dataset.side === 'right' && inset) {
    return direction > 0 ? visual.left + visual.width * inset : visual.right - visual.width * inset;
  }
  return direction > 0 ? visual.left - 1 : visual.right + 1;
}

/** Draws one rope from `start` to `end` (wrapper coordinates). */
function drawRope(ctx, start, end, startItem, endItem, vis, inset, k = 1) {
  // k converts on-screen pixels to the game's own pixels (they differ when the game is scaled to fit the screen).
  const a = { ...start }, b = { ...end };
  const direction = b.x >= a.x ? 1 : -1;
  if (startItem) {
    const item = startItem.getBoundingClientRect(), visual = vis(startItem).getBoundingClientRect();
    a.x += ((direction > 0 ? visual.right : visual.left) - item.left - item.width / 2) * k + direction;
    a.y += (visual.top + visual.height / 2 - item.top - item.height / 2) * k;
  }
  if (endItem) {
    const item = endItem.getBoundingClientRect(), visual = vis(endItem).getBoundingClientRect();
    b.x += (edgeX(endItem, visual, direction, inset) - item.left - item.width / 2) * k;
    b.y += (visual.top + visual.height / 2 - item.top - item.height / 2) * k;
  }
  const distance = Math.hypot(b.x - a.x, b.y - a.y);
  if (distance < 2) return;
  const sag = Math.min(13, distance * 0.055);
  const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2 + sag;
  const at = (t) => { const u = 1 - t; return { x: u * u * a.x + 2 * u * t * cx + t * t * b.x, y: u * u * a.y + 2 * u * t * cy + t * t * b.y }; };
  const tangent = (t) => {
    const x = 2 * ((1 - t) * (cx - a.x) + t * (b.x - cx)), y = 2 * ((1 - t) * (cy - a.y) + t * (b.y - cy));
    const d = Math.hypot(x, y) || 1;
    return { x: x / d, y: y / d, nx: -y / d, ny: x / d };
  };
  const path = () => { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(cx, cy, b.x, b.y); };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // soft shadow, dark sides and a thinner cotton-coloured core
  ctx.shadowColor = 'rgba(62,37,17,.35)'; ctx.shadowBlur = 2.4; ctx.shadowOffsetY = 1.5;
  path(); ctx.strokeStyle = '#684b32'; ctx.lineWidth = 7.5; ctx.stroke();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  path(); ctx.strokeStyle = '#a67a4e'; ctx.lineWidth = 6.3; ctx.stroke();
  path(); ctx.strokeStyle = '#d1a66b'; ctx.lineWidth = 4.8; ctx.stroke();
  // tight cross-hatching that follows the rope's curve
  const coils = Math.max(1, Math.floor(distance / 5.5));
  for (let i = 1; i < coils; i++) {
    const t = i / coils, p = at(t), v = tangent(t);
    ctx.beginPath();
    ctx.moveTo(p.x - v.nx * 2.55 - v.x * 1.35, p.y - v.ny * 2.55 - v.y * 1.35);
    ctx.lineTo(p.x + v.nx * 2.55 + v.x * 1.35, p.y + v.ny * 2.55 + v.y * 1.35);
    ctx.strokeStyle = i % 2 ? 'rgba(104,66,36,.79)' : 'rgba(130,83,45,.72)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x - v.nx * 2 + v.x * 0.2, p.y - v.ny * 2 + v.y * 0.2);
    ctx.lineTo(p.x + v.nx * 1.5 + v.x * 1.35, p.y + v.ny * 1.5 + v.y * 1.35);
    ctx.strokeStyle = 'rgba(255,229,183,.83)'; ctx.lineWidth = 0.72; ctx.stroke();
  }
  // fine threads weaving between the coils
  for (let strand = 0; strand < 2; strand++) {
    ctx.beginPath();
    const steps = Math.min(120, Math.max(8, Math.ceil(distance / 3)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, p = at(t), v = tangent(t);
      const offset = Math.sin(t * coils * Math.PI * 2 + strand * Math.PI) * 0.92;
      const x = p.x + v.nx * offset, y = p.y + v.ny * offset;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = strand ? 'rgba(98,65,37,.32)' : 'rgba(255,240,211,.56)';
    ctx.lineWidth = 0.56; ctx.stroke();
  }
  ctx.restore();
}

/**
 * Wires up rope matching inside `wrapper` (which holds a `canvas` and the cards).
 * Cards are `[data-side="left|right"][data-key]`. Calls `onTry(from, to)` when a rope is dropped
 * on a card of the other side; return true to keep the rope (a correct match).
 */
// plain: straight lines instead of the rope (the original's Match Me) – pink while dragging, purple once matched.
export function ropeMatch({ wrapper, canvas, selector = '.rope-item[data-side]', visual, inset = 0, onGrab, onTry, plain = false }) {
  const vis = (item) => visualOf(item, visual);
  const lines = [];
  let active = null, dragX = 0, dragY = 0, eyeletSize = '';

  // On-screen pixels -> the wrapper's own pixels (not 1 when the game is scaled down to fit the screen).
  const k = () => wrapper.offsetWidth / (wrapper.getBoundingClientRect().width || 1);
  const centre = (el) => {
    const w = wrapper.getBoundingClientRect(), r = el.getBoundingClientRect(), s = k();
    return { x: (r.left + r.width / 2 - w.left) * s, y: (r.top + r.height / 2 - w.top) * s };
  };
  function line(ctx, a, b, colour) {
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = colour; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
  }
  function syncEyelets() {
    if (plain) return;
    const items = wrapper.querySelectorAll(selector);
    const size = `${wrapper.clientWidth}x${wrapper.clientHeight}`;
    if (items.length && eyeletSize === size && items[0].querySelector(':scope > .matching-eyelet')) return;
    items.forEach((item) => {
      let eyelet = item.querySelector(':scope > .matching-eyelet');
      if (!eyelet) {
        eyelet = document.createElement('span');
        eyelet.className = 'matching-eyelet';
        eyelet.setAttribute('aria-hidden', 'true');
        item.appendChild(eyelet);
      }
      const v = vis(item).getBoundingClientRect(), box = item.getBoundingClientRect();
      const s = k();
      const x = (item.dataset.side === 'left' ? v.right - box.left : edgeX(item, v, 1, inset) - box.left) * s + (item.dataset.side === 'left' ? 1 : 0);
      eyelet.style.left = `${x - 10.5}px`;
      eyelet.style.top = `${(v.top - box.top + v.height / 2) * s}px`;
    });
    eyeletSize = size;
  }
  function redraw() {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    syncEyelets();
    if (plain) {
      lines.forEach(([from, to]) => line(ctx, centre(from), centre(to), '#5E17EB'));
      if (active) line(ctx, centre(active), { x: dragX, y: dragY }, '#FF66C4');
      return;
    }
    const s = k();
    lines.forEach(([from, to]) => drawRope(ctx, centre(from), centre(to), from, to, vis, inset, s));
    if (active) drawRope(ctx, centre(active), { x: dragX, y: dragY }, active, null, vis, inset, s);
  }
  function resize() {
    if (!wrapper.isConnected) { window.removeEventListener('resize', resize); return; }
    canvas.width = wrapper.clientWidth;
    canvas.height = wrapper.clientHeight;
    eyeletSize = '';
    redraw();
  }
  // Accept touches on the whole card and a little outside its edges.
  function itemAt(e, useHit) {
    const hit = useHit ? document.elementFromPoint(e.clientX, e.clientY) : e.target;
    const direct = hit?.closest?.(selector);
    if (direct && wrapper.contains(direct)) return direct;
    let nearest = null, best = Infinity;
    wrapper.querySelectorAll(selector).forEach((item) => {
      const r = item.getBoundingClientRect(), v = vis(item).getBoundingClientRect();
      const left = Math.min(r.left, v.left) - 16, right = Math.max(r.right, v.right) + 16;
      const top = Math.min(r.top, v.top) - 12, bottom = Math.max(r.bottom, v.bottom) + 12;
      if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) return;
      const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
      const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
      if (dx * dx + dy * dy < best) { nearest = item; best = dx * dx + dy * dy; }
    });
    return nearest;
  }
  const point = (e) => { const r = wrapper.getBoundingClientRect(), s = k(); dragX = (e.clientX - r.left) * s; dragY = (e.clientY - r.top) * s; };

  wrapper.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.match-audio')) return;
    const target = itemAt(e);
    if (!target || target.classList.contains('matched')) return;
    if (e.cancelable) e.preventDefault();
    try { wrapper.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
    onGrab?.();
    active = target;
    target.classList.add('selected');
    point(e);
    redraw();
  }, { passive: false });
  wrapper.addEventListener('pointermove', (e) => {
    if (!active) return;
    e.preventDefault();
    point(e);
    redraw();
  });
  const up = (e) => {
    if (!active) return;
    const target = e.type === 'pointerup' ? itemAt(e, true) : null;
    const from = active;
    from.classList.remove('selected');
    active = null;
    if (target && target.dataset.side !== from.dataset.side && !target.classList.contains('matched')) {
      if (onTry(from, target)) {
        from.classList.add('matched');
        target.classList.add('matched');
        lines.push(from.dataset.side === 'left' ? [from, target] : [target, from]);
      } else if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        target.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 220 });
      }
    }
    redraw();
  };
  wrapper.addEventListener('pointerup', up);
  wrapper.addEventListener('pointercancel', up);
  window.addEventListener('resize', resize);

  return {
    /** Call after the cards are (re)built. */
    reset() { lines.length = 0; active = null; setTimeout(resize, 60); },
    redraw,
  };
}

/** A speaker button inside a card that doesn't start a rope. */
export function audioButton(speak, label = 'Listen') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'match-audio';
  button.setAttribute('aria-label', label);
  button.textContent = '🔊';
  for (const type of ['pointerdown', 'pointerup', 'pointercancel']) button.addEventListener(type, (e) => e.stopPropagation());
  button.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); speak(); });
  return button;
}
