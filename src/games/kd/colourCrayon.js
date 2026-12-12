/* Match the Crayon – ported from the original Kiddora site: drag each crayon into the box slot
 * above its matching colour. Five sets of five colours; the one photographed crayon is recoloured. */
import { el } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { backBtn } from './n123kit.js';
import { colours } from './colour.js';
import './n123.css';
import './colourArrange.css';
import './colourCrayon.css';

const PHOTO = 'images/kiddora/kd/colour/crayon.png';
const BOX = 'images/kiddora/kd/colour/crayon-box.webp';
const SCATTER = [
  { x: '19%', y: '18%', tilt: '-24deg', layer: 2 },
  { x: '35%', y: '5%', tilt: '17deg', layer: 4 },
  { x: '50%', y: '23%', tilt: '-9deg', layer: 3 },
  { x: '65%', y: '6%', tilt: '23deg', layer: 5 },
  { x: '81%', y: '19%', tilt: '-17deg', layer: 1 },
];

const photo = new Image();
let photoReady = false;
const photoLoaded = new Promise((resolve) => {
  photo.onload = () => { photoReady = true; resolve(); };
  photo.onerror = () => resolve();
});
photo.src = PHOTO;
const tinted = new Map();
/** The crayon photo recoloured to `hex` (same maths as the original). */
function crayonFor(hex) {
  if (tinted.has(hex)) return tinted.get(hex);
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 400;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(photo, 280, 20, 465, 1480, 0, 0, 128, 400);
  const frame = ctx.getImageData(0, 0, 128, 400), data = frame.data;
  const target = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3];
    if (alpha < 55) { data[i + 3] = 0; continue; }
    const shade = ((data[i] + data[i + 1] + data[i + 2]) / 3 - 142) * 0.43;
    for (let c = 0; c < 3; c++) data[i + c] = Math.max(0, Math.min(255, target[c] + shade));
    data[i + 3] = Math.min(255, Math.round((alpha - 55) * 255 / 200));
  }
  ctx.putImageData(frame, 0, 0);
  const url = canvas.toDataURL('image/png');
  tinted.set(hex, url);
  return url;
}

export default function colourCrayon(root, _config, api) {
  const ms = api.lang === 'ms';
  const local = (en, bm) => (ms ? bm : en);
  const name = (c) => local(c.en, c.ms);
  const used = new Set();
  let sets = [];
  while (sets.length < 5) {
    const pick = shuffle(colours).slice(0, 5), key = pick.map((c) => c.en).sort().join('|');
    if (!used.has(key)) { used.add(key); sets.push(shuffle(pick)); }
  }
  sets = shuffle(sets);
  let setIndex = 0, matched = new Set(), selected = null, locked = false, misses = 0, firstTry = 0;

  const progress = el('div.kd-pill.crayon-progress', { 'aria-live': 'polite' });
  const slots = el('div.crayon-slot-row');
  const front = el('div.crayon-front-colours');
  const bank = el('div.crayon-bank');
  const feedback = el('p.crayon-feedback', { 'aria-live': 'polite' });
  const game = el('div.kd.kd-crayon', {},
    el('h2.kd-title.purple', { 'aria-hidden': 'true' }, local('Match the Crayon 🖍️', 'Padankan Krayon 🖍️')),
    progress,
    el('p.crayon-instruction', local('Drag each crayon into the box above its matching colour.', 'Seret setiap krayon ke dalam kotak di atas warna yang sepadan.')),
    el('div.crayon-stage', {},
      el('div.crayon-box', { style: { backgroundImage: `url("${BOX}")` } }, slots, el('div.crayon-box-cover'), el('div.crayon-box-front', {}, front)),
      bank),
    feedback,
    backBtn(api, () => api.navigate(api.back)));
  root.append(game);

  function stick(colour) {
    const img = el('img', { alt: '', draggable: 'false' });
    if (photoReady) img.src = crayonFor(colour.hex);
    else { img.src = PHOTO; img.style.background = colour.hex; }
    return el('span.crayon-stick', {}, img);
  }
  function select(s) {
    if (locked || !s.isConnected) return;
    bank.querySelectorAll('.crayon-stick').forEach((x) => x.classList.remove('selected'));
    selected = s.dataset.colour;
    s.classList.add('selected');
  }
  function beginDrag(e, s) {
    if (locked || e.button !== 0) return;
    e.preventDefault();
    const startX = e.clientX, startY = e.clientY, colour = s.dataset.colour;
    const ghost = s.cloneNode(true);
    ghost.className = 'crayon-stick crayon-ghost';
    ghost.style.width = `${s.offsetWidth}px`;
    ghost.style.height = `${s.offsetHeight}px`;
    document.body.appendChild(ghost);
    s.style.opacity = '.3';
    const slotAt = (ev) => document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.crayon-slot');
    const move = (ev) => {
      ghost.style.left = `${ev.clientX}px`;
      ghost.style.top = `${ev.clientY}px`;
      const target = slotAt(ev);
      slots.querySelectorAll('.crayon-slot').forEach((x) => x.classList.toggle('over', x === target));
    };
    const clean = () => {
      s.removeEventListener('pointermove', move);
      s.removeEventListener('pointerup', end);
      s.removeEventListener('pointercancel', clean);
      s.style.opacity = '';
      ghost.remove();
      slots.querySelectorAll('.crayon-slot').forEach((x) => x.classList.remove('over'));
    };
    const end = (ev) => {
      const slot = slotAt(ev);
      clean();
      if (slot && slots.contains(slot)) drop(colour, slot);
      else if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 12) select(s);
    };
    try { s.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
    s.addEventListener('pointermove', move);
    s.addEventListener('pointerup', end);
    s.addEventListener('pointercancel', clean);
    move(e);
  }
  function drop(colour, slot) {
    if (locked || !colour || matched.has(colour) || !slot?.isConnected) return;
    if (slot.dataset.colour !== colour) {
      slot.classList.remove('wrong'); void slot.offsetWidth; slot.classList.add('wrong');
      api.sfx.matchWrong();
      misses += 1;
      feedback.textContent = local('Try again!', 'Cuba lagi!');
      return; // the crayon stays outside the box
    }
    matched.add(colour);
    selected = null;
    bank.querySelectorAll('.crayon-stick').forEach((x) => { if (x.dataset.colour === colour) x.remove(); });
    slot.appendChild(stick(sets[setIndex].find((c) => c.en === colour)));
    api.sfx.matchRight();
    feedback.textContent = '';
    if (matched.size < 5) return;
    locked = true;
    if (!misses) firstTry += 1;
    const pop = el('div.paint-success-pop', { role: 'status' }, el('span', local('Correct!', 'Betul!')));
    document.body.appendChild(pop);
    api.speak('Correct', { lang: 'en', rate: 0.8, pitch: 1 });
    setTimeout(() => {
      pop.remove();
      if (!game.isConnected) return;
      setIndex += 1;
      if (setIndex < 5) { render(); return; }
      // The original goes straight back to the colour menu (no message).
      api.finish({ correct: firstTry, total: 5 });
    }, 2000);
  }

  function render() {
    matched = new Set(); selected = null; locked = false; misses = 0;
    feedback.textContent = '';
    progress.textContent = `${local('Question', 'Soalan')} ${setIndex + 1} / 5`;
    const set = sets[setIndex];
    slots.replaceChildren(...set.map((c) => {
      const slot = el('div.crayon-slot', { 'data-colour': c.en, role: 'button', tabindex: '0', 'aria-label': name(c) });
      slot.addEventListener('click', () => { if (selected) drop(selected, slot); });
      slot.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && selected) { e.preventDefault(); drop(selected, slot); } });
      return slot;
    }));
    front.replaceChildren(...set.map((c) => el('span', { style: { background: c.hex } })));
    bank.replaceChildren(...shuffle(set).map((c, i) => {
      const s = stick(c);
      const place = SCATTER[i];
      s.dataset.colour = c.en;
      s.style.setProperty('--x', place.x); s.style.setProperty('--y', place.y);
      s.style.setProperty('--tilt', place.tilt); s.style.setProperty('--layer', place.layer);
      s.setAttribute('role', 'button'); s.tabIndex = 0;
      s.setAttribute('aria-label', `${name(c)} ${local('crayon', 'krayon')}`);
      s.addEventListener('pointerdown', (e) => beginDrag(e, s));
      s.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(s); } });
      return s;
    }));
  }
  // Wait briefly for the crayon photo so the first set shows recoloured crayons.
  Promise.race([photoLoaded, new Promise((r) => setTimeout(r, 1500))]).then(() => { if (game.isConnected) render(); });
}
