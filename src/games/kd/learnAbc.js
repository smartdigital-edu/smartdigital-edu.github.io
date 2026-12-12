/**
 * Learn ABC – ported from the original Kiddora site (startABC / renderABCFlashcard).
 * Same words, layout, buttons and voice lines. The original photos came from Google Images
 * and Unsplash; at the owner's request those photos are now copied into the app (emoji is the fallback).
 */
import { el } from '../../core/ui.js';
import './kit.css';

// Original word lists (English and BM differ, as on the old site).
const EN = [['A', 'Apple', '🍎'], ['B', 'Ball', '⚽'], ['C', 'Cat', '🐱'], ['D', 'Dog', '🐶'], ['E', 'Elephant', '🐘'], ['F', 'Fish', '🐟'],
  ['G', 'Giraffe', '🦒'], ['H', 'Horse', '🐴'], ['I', 'Ice Cream', '🍦'], ['J', 'Jacket', '🧥'], ['K', 'Kite', '🪁'], ['L', 'Lion', '🦁'],
  ['M', 'Monkey', '🐒'], ['N', 'Nest', '🪺'], ['O', 'Orange', '🍊'], ['P', 'Pen', '🖊️'], ['Q', 'Queen', '👸'], ['R', 'Rabbit', '🐰'],
  ['S', 'Sun', '☀️'], ['T', 'Tree', '🌳'], ['U', 'Umbrella', '☂️'], ['V', 'Violin', '🎻'], ['W', 'Watch', '⌚'], ['X', 'Xylophone', '🎶'],
  ['Y', 'Yacht', '⛵'], ['Z', 'Zebra', '🦓']];
const MS = [['A', 'Ayam', '🐔'], ['B', 'Bola', '⚽'], ['C', 'Cicak', '🦎'], ['D', 'Daun', '🍃'], ['E', 'Epal', '🍎'], ['F', 'Feri', '⛴️'],
  ['G', 'Gajah', '🐘'], ['H', 'Harimau', '🐯'], ['I', 'Ikan', '🐟'], ['J', 'Jam', '⏰'], ['K', 'Kucing', '🐱'], ['L', 'Lembu', '🐄'],
  ['M', 'Monyet', '🐒'], ['N', 'Nenas', '🍍'], ['O', 'Oren', '🍊'], ['P', 'Paku', '🔩'], ['Q', 'Quran', '📖'], ['R', 'Rusa', '🦌'],
  ['S', 'Susu', '🥛'], ['T', 'Topi', '🧢'], ['U', 'Ular', '🐍'], ['V', 'Van', '🚐'], ['W', 'Wisel', '📣'], ['X', 'X-ray', '🩻'],
  ['Y', 'Yoyo', '🪀'], ['Z', 'Zirafah', '🦒']];

const slug = (w) => w.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function learnAbc(root, _config, api) {
  const ms = api.lang === 'ms';
  const list = ms ? MS : EN;
  let i = 0;

  const title = el('h2.kd-title', { 'aria-hidden': 'true' }, ms ? 'Belajar ABC' : 'Learn ABC');
  const progress = el('p.kd-sub', { 'aria-live': 'polite' });
  const letter = el('div.kd-letter');
  const pic = el('span.kd-emoji', { role: 'img' });
  const photo = el('img', { alt: '', draggable: 'false' });
  const box = el('div.kd-img', {}, photo);
  const caption = el('div.kd-caption');
  const listen = el('button.kd-sound', { type: 'button', onclick: () => say() }, ms ? '🔊 Dengar' : '🔊 Listen');
  const prev = el('button.kd-btn.red', { type: 'button', onclick: () => { api.sfx.matchGrab(); go(-1); } }, '⬅ Prev');
  const back = el('button.kd-btn.home', { type: 'button', onclick: () => { api.sfx.matchGrab(); api.navigate(api.back); } }, 'Back ↩️');
  const next = el('button.kd-btn.green', { type: 'button', onclick: () => { api.sfx.matchGrab(); go(1); } });

  root.append(el('div.kd', {},
    title, progress,
    el('div.kd-flashcard', {}, letter, box, caption, listen),
    el('div.kd-nav', {}, prev, back, next)));

  const text = () => { const [l, w] = list[i]; return ms ? `${l} untuk ${w}` : `${l} is for ${w}`; };
  function say() { api.speak(text(), { rate: 0.72, pitch: 1 }); }
  function render() {
    const [l, w, e] = list[i];
    progress.textContent = `${ms ? 'Huruf' : 'Letter'} ${l} of Z (${i + 1} / ${list.length})`;
    letter.textContent = l;
    pic.textContent = e;
    pic.setAttribute('aria-label', w);
    photo.alt = w;
    photo.onerror = () => box.replaceChildren(pic);
    box.replaceChildren(photo);
    photo.src = `images/kiddora/kd/abc/${ms ? 'learn-ms' : 'learn-en'}/${slug(w)}.webp`;
    caption.textContent = text();
    prev.hidden = i === 0;
    next.textContent = i === list.length - 1 ? (ms ? 'Tamat 🏁' : 'Finish 🏁') : 'Next ➡';
  }
  function go(step) {
    if (step > 0 && i === list.length - 1) {
      // As on the old site: a well-done message, then back to the menu (Learn ABC has no score).
      const msg = ms ? 'Tahniah! Anda telah tamat Belajar ABC! 🎉' : 'Great job completing Learn ABC! 🎉';
      api.speak(msg);
      window.alert(msg);
      api.navigate(api.back);
      return;
    }
    i = Math.max(0, Math.min(list.length - 1, i + step));
    render();
    say();
  }
  render();
  say();
}
