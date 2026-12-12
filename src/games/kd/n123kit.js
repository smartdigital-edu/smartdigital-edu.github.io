/**
 * Shared pieces for the 123 module ports (the original Kiddora site's number games):
 * number words, its voice settings, the pill/title, and its press-and-drag behaviour.
 */
import { el } from '../../core/ui.js';
import './kit.css';
import './n123.css';

export const WORDS = {
  en: ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'],
  ms: ['Sifar', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Lapan', 'Sembilan', 'Sepuluh', 'Sebelas', 'Dua belas', 'Tiga belas', 'Empat belas', 'Lima belas', 'Enam belas', 'Tujuh belas', 'Lapan belas', 'Sembilan belas', 'Dua puluh'],
};

/** The original's speakText123: the site clamps every speech rate to 0.72–0.92. */
export const say = (api, text, rate = 0.65) => api.speak(text, { rate: Math.min(0.92, Math.max(0.72, rate)), pitch: 1 });

/** Purple game title + "Question 1 / 5 · ⭐ 0" pill. Returns { title, pill, progress, score }. */
export function header(text, cls = 'purple') {
  const progress = el('span');
  const score = el('span', '0');
  return {
    progress, score,
    title: el(`h2.kd-title.${cls}`, { 'aria-hidden': 'true' }, text),
    pill: el('div.kd-pill', { 'aria-live': 'polite' }, progress, ' · ⭐ ', score),
  };
}

/** Back button (blue) that plays the original click sound. */
export const backBtn = (api, onclick, label = 'Back ↩️') =>
  el('button.kd-btn.home', { type: 'button', onclick: () => { api.sfx.matchGrab(); onclick(); } }, label);

/**
 * The original's drag: press on `item`, a floating copy follows the finger, targets matching
 * `selector` light up (class `hovered`), and on release `onDrop(target)` runs for the target under
 * the finger. `canStart()` can veto; `onStart()` runs when the drag begins.
 */
export function makeDraggable(item, { selector, floatClass = 'n123-floating', floatText, canStart = () => true, onStart, onDrop, onEnd, skip }) {
  let drag = null;
  const clean = () => {
    drag?.float.remove();
    item.classList.remove('dragging');
    document.querySelectorAll(`${selector}.hovered`).forEach((z) => z.classList.remove('hovered'));
    drag = null;
  };
  const move = (e) => { drag.float.style.left = `${e.clientX}px`; drag.float.style.top = `${e.clientY}px`; };
  item.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || (skip && skip(e)) || !canStart()) return;
    e.preventDefault();
    try { item.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
    item.classList.add('dragging');
    const float = el(`div.${floatClass.split(' ').join('.')}`, { 'aria-hidden': 'true' }, typeof floatText === 'function' ? floatText() : floatText);
    document.body.append(float);
    drag = { float, id: e.pointerId };
    move(e);
    onStart?.(e);
  });
  item.addEventListener('pointermove', (e) => {
    if (!drag) return;
    e.preventDefault();
    move(e);
    document.querySelectorAll(`${selector}.hovered`).forEach((z) => z.classList.remove('hovered'));
    document.elementFromPoint(e.clientX, e.clientY)?.closest(selector)?.classList.add('hovered');
  });
  const end = (e, drop) => {
    if (!drag) return;
    e.preventDefault();
    const target = drop ? document.elementFromPoint(e.clientX, e.clientY)?.closest(selector) : null;
    clean();
    if (target) onDrop(target);
    onEnd?.(target, e);
  };
  item.addEventListener('pointerup', (e) => end(e, true));
  item.addEventListener('pointercancel', (e) => end(e, false));
  return clean;
}

/** Ends a game the way the old site did (a message), then saves the score and shows results. */
export function finishGame(api, message, result) {
  window.alert(message);
  api.finish(result);
}
