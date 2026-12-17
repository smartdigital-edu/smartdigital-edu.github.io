/**
 * Bijak Math answer areas, one per question type (see gen.js):
 *   mc        tap one answer (the original site's buttons)
 *   input     type a number on the keypad, then Semak
 *   order     tap the numbers in order
 *   coins     tap RM coins and notes to make an amount
 *   shade     tap parts of a pizza or strip to colour a fraction / percentage
 *   setclock  move the clock hands with + / − buttons
 * answerArea(q, done) returns { node, lock(answered) }; `done(ok, extra)` is called once.
 */
import { el, clear } from '../../core/ui.js';
import { T, playClickSound } from './common.js';
import { fmt, rm, checkInput, timeText } from './gen.js';
import { clockFace, pie, bar, MONEY_IMG } from './visuals.js';

/** The right answer in words, shown after a wrong try. */
export function answerText(q) {
  switch (q.type) {
    case 'mc': return q.options[q.answer];
    case 'input': return `${fmt(q.answer)}${q.unit ? (q.unit === '%' ? '%' : ` ${q.unit}`) : ''}`;
    case 'order': return q.sorted.join(', ');
    case 'coins': return rm(q.target);
    case 'shade': return q.frac;
    case 'setclock': return timeText(q.h, q.m);
    default: return '';
  }
}

const checkBtn = (onclick) => el('button.bm-action-btn.bm-check-btn', { type: 'button', onclick: () => { playClickSound(); onclick(); } }, T('check_btn'));

export function answerArea(q, done) {
  return ({ mc, input, order, coins, shade, setclock })[q.type](q, done);
}

/* ---------- tap one answer ---------- */
function mc(q, done) {
  let picked = null;
  const buttons = q.options.map((text, i) => el('button.bm-option-btn', {
    type: 'button',
    onclick: () => { if (picked != null) return; picked = i; done(i === q.answer, { picked: i }); },
  }, text));
  return {
    node: el(`div.bm-options-grid${q.options.length === 2 ? '.two' : ''}`, {}, buttons),
    lock(ans) {
      const p = ans?.picked ?? picked;
      buttons.forEach((b) => { b.disabled = true; });
      if (p == null) return;
      if (p === q.answer) buttons[p].classList.add('correct');
      else { buttons[p].classList.add('wrong'); buttons[q.answer].classList.add('correct'); }
      buttons.forEach((b, i) => { if (i !== p && i !== q.answer) b.classList.add('bm-unused'); });
    },
  };
}

/* ---------- type a number ---------- */
function input(q, done) {
  const field = el('input.form-input.bm-answer-input', {
    type: 'text', inputmode: q.decimals ? 'decimal' : 'numeric', autocomplete: 'off', placeholder: T('type_here'), 'aria-label': T('type_here'),
    onkeydown: (e) => { if (e.key === 'Enter') check(); },
  });
  const check = () => {
    if (!field.value.trim()) { field.focus(); return; }
    done(checkInput(q, field.value), { typed: field.value });
  };
  const btn = checkBtn(check);
  // Big on-screen number pad, so small children don't need the phone keyboard.
  const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', q.decimals ? '.' : '', '0', '⌫'];
  const pad = el('div.bm-keypad', {}, keys.map((k) => (k ? el('button.bm-key', {
    type: 'button', 'aria-label': k === '⌫' ? 'Padam' : k,
    onclick: () => { playClickSound(); field.value = k === '⌫' ? field.value.slice(0, -1) : field.value + k; },
  }, k) : el('span'))));
  setTimeout(() => { if (matchMedia('(pointer: fine)').matches) field.focus(); }, 50);
  return {
    node: el('div.bm-input-area', {}, el('div.bm-input-row', {}, field, q.unit ? el('span.bm-unit', {}, q.unit) : null, btn), pad),
    lock(ans) {
      if (ans?.typed != null) field.value = ans.typed;
      field.disabled = true; btn.disabled = true;
      pad.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    },
  };
}

/* ---------- put in order ---------- */
function order(q, done) {
  const picked = [];
  const slots = el('div.bm-order-slots');
  const pool = el('div.bm-order-pool');
  let locked = false;
  const draw = () => {
    clear(slots).append(...q.items.map((_, i) => (picked[i] != null
      ? el('button.bm-order-tile.placed', { type: 'button', onclick: () => { if (locked) return; playClickSound(); picked.splice(i, 1); draw(); } }, q.items[picked[i]])
      : el('span.bm-order-slot', {}, i + 1))));
    clear(pool).append(...q.items.map((txt, i) => el('button.bm-order-tile', {
      type: 'button', disabled: locked || picked.includes(i),
      onclick: () => { playClickSound(); picked.push(i); draw(); if (picked.length === q.items.length) btn.disabled = false; },
    }, txt)));
    btn.disabled = locked || picked.length !== q.items.length;
  };
  const btn = checkBtn(() => done(picked.every((p, i) => q.items[p] === q.sorted[i]), { order: [...picked] }));
  draw();
  return {
    node: el('div.bm-order', {}, el('p.bm-hint', {}, T('order_hint')), slots, pool, btn),
    lock(ans) {
      locked = true;
      if (ans?.order) { picked.length = 0; picked.push(...ans.order); }
      draw();
      slots.classList.add(quizOk(q, picked) ? 'ok' : 'no');
    },
  };
}
const quizOk = (q, picked) => picked.length === q.sorted.length && picked.every((p, i) => q.items[p] === q.sorted[i]);

/* ---------- make an amount with RM coins and notes ---------- */
function coins(q, done) {
  const tray = [];
  let locked = false;
  const trayNode = el('div.bm-tray');
  const total = el('strong');
  const draw = () => {
    clear(trayNode).append(...tray.map((v, i) => el(`button.bm-money-btn.in-tray${v < 100 ? '.coin' : ''}`, {
      type: 'button', 'aria-label': v < 100 ? `${v} sen` : `RM${v / 100}`,
      onclick: () => { if (locked) return; playClickSound(); tray.splice(i, 1); draw(); },
    }, el('img', { src: MONEY_IMG(v), alt: '' }))));
    total.textContent = rm(tray.reduce((s, v) => s + v, 0));
  };
  const bank = el('div.bm-bank', {}, q.coins.map((v) => el(`button.bm-money-btn${v < 100 ? '.coin' : ''}`, {
    type: 'button', 'aria-label': v < 100 ? `${v} sen` : `RM${v / 100}`,
    onclick: () => { if (locked) return; playClickSound(); tray.push(v); draw(); },
  }, el('img', { src: MONEY_IMG(v), alt: '' }), el('small', {}, v < 100 ? `${v} sen` : `RM${v / 100}`))));
  const clearBtn = el('button.bm-action-btn.home-btn', { type: 'button', onclick: () => { if (locked) return; playClickSound(); tray.length = 0; draw(); } }, T('clear_btn'));
  const btn = checkBtn(() => { if (!tray.length) return; done(tray.reduce((s, v) => s + v, 0) === q.target, { tray: [...tray] }); });
  draw();
  return {
    node: el('div.bm-coins', {},
      el('p.bm-hint', {}, T('coins_hint')),
      el('div.bm-tray-box', {}, el('div.bm-tray-total', {}, `${T('total_lbl')}: `, total), trayNode),
      bank, el('div', {}, clearBtn, btn)),
    lock(ans) {
      locked = true;
      if (ans?.tray) { tray.length = 0; tray.push(...ans.tray); draw(); }
      [btn, clearBtn, ...bank.querySelectorAll('button')].forEach((b) => { b.disabled = true; });
    },
  };
}

/* ---------- colour a fraction ---------- */
function shade(q, done) {
  const on = new Set();
  let locked = false;
  const count = el('strong', {}, `0/${q.parts}`);
  const holder = el('div.bm-shade-shape');
  const draw = () => {
    const opts = { shaded: on, onTap: (i) => { if (locked) return; playClickSound(); if (on.has(i)) on.delete(i); else on.add(i); draw(); } };
    clear(holder).append(q.shape === 'pie' ? pie(q.parts, 0, { ...opts, size: 170 }) : bar(q.parts, 0, { ...opts, width: 320 }));
    count.textContent = `${on.size}/${q.parts}`;
  };
  const btn = checkBtn(() => done(on.size === q.need, { shaded: [...on] }));
  draw();
  return {
    node: el('div.bm-shade', {}, el('p.bm-hint', {}, T('shade_hint')), holder, el('p.bm-shade-count', {}, `${T('shaded_lbl')}: `, count), btn),
    lock(ans) {
      locked = true;
      if (ans?.shaded) { on.clear(); ans.shaded.forEach((i) => on.add(i)); draw(); }
      btn.disabled = true;
    },
  };
}

/* ---------- set the clock ---------- */
function setclock(q, done) {
  let h = 12; let m = 0; let locked = false;
  const holder = el('div.bm-setclock-face');
  const readout = el('strong.bm-clock-readout');
  const draw = () => { clear(holder).append(clockFace(h, m, { size: 160 })); readout.textContent = timeText(h, m); };
  const step = (dh, dm) => {
    if (locked) return;
    playClickSound();
    if (dh) h = ((h - 1 + dh + 12) % 12) + 1;
    if (dm) { m += dm; if (m >= 60) { m -= 60; h = (h % 12) + 1; } if (m < 0) { m += 60; h = ((h + 10) % 12) + 1; } }
    draw();
  };
  const ctl = (label, minus, plus) => el('div.bm-clock-ctl', {},
    el('button.bm-key', { type: 'button', 'aria-label': `${label} −`, onclick: minus }, '−'),
    el('span', {}, label),
    el('button.bm-key', { type: 'button', 'aria-label': `${label} +`, onclick: plus }, '+'));
  const btn = checkBtn(() => done(h === q.h && m === q.m, { h, m }));
  draw();
  const controls = el('div.bm-clock-ctls', {},
    ctl(T('hour_lbl'), () => step(-1, 0), () => step(1, 0)),
    ctl(T('minute_lbl'), () => step(0, -q.step), () => step(0, q.step)));
  return {
    node: el('div.bm-setclock', {}, holder, readout, controls, btn),
    lock(ans) {
      locked = true;
      if (ans?.h) { h = ans.h; m = ans.m; draw(); }
      [btn, ...controls.querySelectorAll('button')].forEach((b) => { b.disabled = true; });
    },
  };
}
