/**
 * Bijak Math: new picture and interactive questions, made fresh every time (so they never run out).
 * Mixed into every quiz with the original site's questions (see questions.js).
 *
 * A question is a plain object:
 *   { type, text, visual?, ... }
 *   type 'mc'       options[], answer (index)                   tap one of 4 answers
 *   type 'input'    answer (number), unit?                       type the answer (number pad)
 *   type 'order'    items[] (numbers or strings), sorted[]       tap the numbers in order
 *   type 'coins'    target (sen), coins[] (sen values to tap)    tap coins/notes to make the amount
 *   type 'shade'    shape ('pie'|'bar'|'grid'), parts, need      tap parts to colour them
 *   type 'setclock' h, m, step                                   set the clock with + / − buttons
 * `visual` is a picture description drawn by visuals.js (clock, coins, pizza, ruler, scale, jug, …).
 * Every text is made in the quiz language (l = 'ms' | 'en').
 */

/* ---------- helpers ---------- */
export const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** KSSR style: 1 250, 23 400 (space between thousands). */
export const fmt = (n) => {
  const [i, d] = String(n).split('.');
  const s = i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return d ? `${s}.${d}` : s;
};
export const rm = (sen) => `RM${(sen / 100).toFixed(2)}`;
const round2 = (x) => Math.round(x * 100) / 100;

/** 4 answer choices: the right one plus 3 different, believable wrong ones. */
export function mcFrom(right, wrongs, show = String) {
  const seen = new Set([show(right)]);
  const opts = [right];
  for (const w of wrongs) {
    if (opts.length === 4) break;
    const k = show(w);
    if (w == null || Number.isNaN(w) || seen.has(k) || (typeof w === 'number' && w < 0)) continue;
    seen.add(k); opts.push(w);
  }
  let extra = 1;
  while (opts.length < 4 && typeof right === 'number') { // top up if the wrong ones collided
    const w = right + extra * (extra % 2 ? 1 : -1) * Math.max(1, Math.round(Math.abs(right) * 0.1));
    extra++;
    if (w >= 0 && !seen.has(show(w))) { seen.add(show(w)); opts.push(w); }
    if (extra > 40) break;
  }
  shuffle(opts);
  return { options: opts.map(show), answer: opts.findIndex((o) => show(o) === show(right)) };
}
const near = (n, ...steps) => steps.flatMap((s) => [n + s, n - s]);

const OBJ = ['🍎', '🍌', '⭐', '🎈', '🐟', '🚗', '🍬', '🧁', '🌸', '🐥', '⚽', '🍓'];
const NAMES = ['Ali', 'Aina', 'Mei Ling', 'Ravi', 'Siti', 'Amir', 'Farah', 'Kumar', 'Hana', 'Daniel'];
const L = (l, ms, en) => (l === 'ms' ? ms : en);
const maxFor = (y) => [0, 100, 1000, 10000, 100000, 1000000, 1000000][y];

/* ---------- Nombor bulat ---------- */
function wholeNumbers(y, l) {
  const max = maxFor(y);
  const kinds = [];
  if (y <= 2) kinds.push(() => { // count the pictures (T1) / base-ten blocks
    if (y === 1 && Math.random() < 0.5) {
      const n = rnd(5, 20); const e = pick(OBJ);
      return { type: 'input', text: L(l, `Kira. Berapakah bilangan ${e}?`, `Count. How many ${e} are there?`), visual: { v: 'emoji', groups: [{ e, n }] }, answer: n };
    }
    const h = y === 1 ? 0 : rnd(1, 9); const t = rnd(1, 9); const o = rnd(0, 9);
    const n = h * 100 + t * 10 + o;
    return { type: 'mc', text: L(l, 'Nombor apakah yang ditunjukkan oleh blok ini?', 'What number do these blocks show?'), visual: { v: 'blocks', h, t, o }, ...mcFrom(n, [h * 100 + o * 10 + t, n + 10, n - 10, n + 1, n + 100]) };
  });
  kinds.push(() => { // number line
    const step = y === 1 ? pick([1, 2, 5]) : y === 2 ? pick([10, 5, 2]) : pick([10, 100, 1000].slice(0, Math.min(3, y - 1)).concat(y >= 5 ? [10000] : []));
    const start = Math.floor(rnd(0, Math.max(0, max - step * 8)) / step) * step;
    const at = rnd(1, 5);
    const n = start + step * at;
    return { type: 'mc', text: L(l, 'Apakah nombor yang ditunjukkan oleh anak panah?', 'What number is the arrow pointing to?'), visual: { v: 'numline', start, step, ticks: 7, arrowAt: at }, ...mcFrom(n, near(n, step, 2 * step, Math.max(1, step / 2)), fmt) };
  });
  kinds.push(() => { // order the numbers
    const lo = Math.floor(max / 20); const set = new Set();
    while (set.size < 4) set.add(rnd(lo, max - 1));
    const items = [...set]; const asc = Math.random() < 0.6;
    return { type: 'order', text: L(l, asc ? 'Susun nombor dari yang terkecil ke terbesar.' : 'Susun nombor dari yang terbesar ke terkecil.', asc ? 'Put the numbers in order from smallest to largest.' : 'Put the numbers in order from largest to smallest.'), items: items.map(fmt), sorted: [...items].sort((a, b) => (asc ? a - b : b - a)).map(fmt) };
  });
  kinds.push(() => { // place value
    const n = rnd(Math.floor(max / 10), max - 1); const s = String(n);
    const i = rnd(0, s.length - 1); const digit = Number(s[i]) || 1;
    const fixed = s.slice(0, i) + digit + s.slice(i + 1);
    const value = digit * 10 ** (s.length - 1 - i);
    return { type: 'input', text: L(l, `Apakah nilai digit ${digit} dalam nombor ${fmt(Number(fixed))}?`, `What is the value of the digit ${digit} in ${fmt(Number(fixed))}?`), answer: value };
  });
  if (y >= 3) kinds.push(() => { // rounding
    const places = [[10, 'puluh', 'ten'], [100, 'ratus', 'hundred'], [1000, 'ribu', 'thousand'], [10000, 'puluh ribu', 'ten thousand']].filter(([p]) => p < max / 10);
    const [p, ms, en] = pick(places); const n = rnd(p * 2, max - 1);
    return { type: 'input', text: L(l, `Bundarkan ${fmt(n)} kepada ${ms} yang terdekat.`, `Round ${fmt(n)} to the nearest ${en}.`), answer: Math.round(n / p) * p };
  });
  return pick(kinds)();
}

/* ---------- Tambah / Tolak ---------- */
function addSub(y, l, sub) {
  const max = Math.min(maxFor(y), 100000);
  const kinds = [];
  if (y <= 2) kinds.push(() => { // pictures
    const e = pick(OBJ);
    if (!sub) { const a = rnd(2, 9); const b = rnd(1, 9); return { type: 'input', text: L(l, `${a} + ${b} = ?`, `${a} + ${b} = ?`), visual: { v: 'emoji', groups: [{ e, n: a }, { e, n: b }], op: '+' }, answer: a + b }; }
    const a = rnd(5, 15); const b = rnd(1, a - 1);
    return { type: 'input', text: L(l, `Ada ${a} ${e}. ${b} diambil. Berapa yang tinggal?`, `There are ${a} ${e}. ${b} are taken away. How many are left?`), visual: { v: 'emoji', groups: [{ e, n: a, crossed: b }] }, answer: a - b };
  });
  kinds.push(() => { // column sum
    const top = y === 1 ? 99 : max - 1;
    let a = rnd(Math.floor(top / 10), top); let b = rnd(Math.floor(top / 20), top);
    if (sub && b > a) [a, b] = [b, a];
    if (!sub && a + b >= maxFor(y) * (y >= 5 ? 10 : 1)) b = Math.floor(b / 2);
    return { type: 'input', text: L(l, 'Selesaikan dalam bentuk lazim.', 'Work it out in columns.'), visual: { v: 'column', a, b, op: sub ? '−' : '+' }, answer: sub ? a - b : a + b };
  });
  kinds.push(() => { // missing number
    const top = Math.min(max, y === 1 ? 20 : 1000);
    const a = rnd(1, top); const b = rnd(1, top); const c = a + b;
    const t = sub ? `${fmt(c)} − ___ = ${fmt(a)}` : `${fmt(a)} + ___ = ${fmt(c)}`;
    return { type: 'mc', text: L(l, `Cari nombor yang hilang: ${t}`, `Find the missing number: ${t}`), ...mcFrom(b, near(b, 1, 10, 2), fmt) };
  });
  kinds.push(() => { // story
    const who = pick(NAMES); const e = pick(['guli', 'pelekat', 'buku', 'manik']); const eEn = { guli: 'marbles', pelekat: 'stickers', buku: 'books', manik: 'beads' }[e];
    const top = Math.min(max, y <= 2 ? 100 : 5000);
    let a = rnd(Math.floor(top / 4), top); const b = rnd(1, Math.floor(top / 2));
    if (sub && b >= a) a = b + rnd(1, 50);
    return sub
      ? { type: 'input', text: L(l, `${who} ada ${fmt(a)} ${e}. Dia memberi ${fmt(b)} ${e} kepada adiknya. Berapakah ${e} yang tinggal?`, `${who} has ${fmt(a)} ${eEn}. ${who} gives ${fmt(b)} ${eEn} away. How many are left?`), answer: a - b }
      : { type: 'input', text: L(l, `${who} ada ${fmt(a)} ${e}. Ibunya beri lagi ${fmt(b)} ${e}. Berapakah jumlah ${e} sekarang?`, `${who} has ${fmt(a)} ${eEn} and gets ${fmt(b)} more. How many ${eEn} now?`), answer: a + b };
  });
  return pick(kinds)();
}

/* ---------- Darab / Bahagi ---------- */
function mulDiv(y, l, div) {
  const kinds = [];
  kinds.push(() => { // arrays and sharing pictures
    const r = rnd(2, 5); const c = rnd(2, y <= 2 ? 5 : 9); const e = pick(OBJ);
    if (!div) return { type: 'input', text: L(l, `${r} baris, setiap baris ada ${c} ${e}. ${r} × ${c} = ?`, `${r} rows of ${c} ${e}. ${r} × ${c} = ?`), visual: { v: 'array', rows: r, cols: c, e }, answer: r * c };
    return { type: 'input', text: L(l, `Kongsi ${r * c} ${e} sama banyak kepada ${r} orang. Berapa seorang dapat?`, `Share ${r * c} ${e} equally between ${r} people. How many each?`), visual: { v: 'share', total: r * c, groups: r, e }, answer: c };
  });
  kinds.push(() => { // times table
    const a = rnd(2, y <= 2 ? 5 : 10); const b = rnd(2, 10);
    return div
      ? { type: 'mc', text: `${a * b} ÷ ${a} = ?`, ...mcFrom(b, near(b, 1, 2, 3)) }
      : { type: 'mc', text: `${a} × ${b} = ?`, ...mcFrom(a * b, [a * b + a, a * b - a, a * b + b, a + b, a * (b + 2)]) };
  });
  if (y >= 3) kinds.push(() => { // bigger numbers
    const big = Math.min(maxFor(y) / 100, 5000);
    const a = rnd(Math.floor(big / 10), big); const b = rnd(2, y >= 5 ? 99 : 9);
    return div
      ? { type: 'input', text: L(l, `${fmt(a * b)} ÷ ${b} = ?`, `${fmt(a * b)} ÷ ${b} = ?`), answer: a }
      : { type: 'input', text: `${fmt(a)} × ${b} = ?`, answer: a * b };
  });
  kinds.push(() => { // story
    const n = rnd(2, 9); const each = rnd(2, y <= 2 ? 10 : 25);
    return div
      ? { type: 'input', text: L(l, `${n * each} biji gula-gula dimasukkan sama banyak ke dalam ${n} bekas. Berapa biji dalam setiap bekas?`, `${n * each} sweets are put equally into ${n} jars. How many in each jar?`), visual: { v: 'emoji', groups: [{ e: '🫙', n }] }, answer: each }
      : { type: 'input', text: L(l, `Setiap kotak ada ${each} biji pensel. Berapakah jumlah pensel dalam ${n} kotak?`, `Each box has ${each} pencils. How many pencils in ${n} boxes?`), visual: { v: 'emoji', groups: [{ e: '📦', n }] }, answer: n * each };
  });
  return pick(kinds)();
}

/* ---------- Pecahan ---------- */
function fractions(y, l) {
  const dens = y <= 2 ? [2, 3, 4] : y <= 4 ? [2, 3, 4, 5, 6, 8] : [2, 3, 4, 5, 6, 8, 10, 12];
  const kinds = [];
  kinds.push(() => { // which fraction is shaded
    const d = pick(dens); const n = rnd(1, d - 1); const shape = pick(['pie', 'bar']);
    return { type: 'mc', text: L(l, 'Apakah pecahan bagi bahagian yang berwarna?', 'What fraction is coloured?'), visual: { v: shape, d, n }, ...mcFrom(`${n}/${d}`, [`${d - n}/${d}`, `${n}/${d + 1}`, `${d}/${n}`, `${n + 1}/${d}`, `1/${d}`]) };
  });
  kinds.push(() => { // colour the fraction
    const d = pick(dens); const n = rnd(1, d - 1);
    return { type: 'shade', text: L(l, `Warnakan ${n}/${d} daripada rajah ini.`, `Colour ${n}/${d} of the shape.`), shape: pick(['pie', 'bar']), parts: d, need: n, frac: `${n}/${d}` };
  });
  kinds.push(() => { // compare
    const d = pick(dens.filter((x) => x > 2)); let a = rnd(1, d - 1); let b = rnd(1, d - 1);
    while (b === a) b = rnd(1, d - 1);
    const big = Math.max(a, b);
    return { type: 'mc', text: L(l, 'Pecahan manakah yang lebih besar?', 'Which fraction is bigger?'), visual: { v: 'bars', fracs: [[a, d], [b, d]] }, options: [`${a}/${d}`, `${b}/${d}`], answer: a === big ? 0 : 1 };
  });
  if (y >= 3) kinds.push(() => { // equivalent
    const d = pick([2, 3, 4, 5]); const n = rnd(1, d - 1); const k = rnd(2, 4);
    return { type: 'mc', text: L(l, `Pecahan manakah yang sama nilai dengan ${n}/${d}?`, `Which fraction is equal to ${n}/${d}?`), visual: { v: 'bars', fracs: [[n, d]] }, ...mcFrom(`${n * k}/${d * k}`, [`${n + k}/${d + k}`, `${n * k}/${d}`, `${n}/${d * k}`, `${n * k + 1}/${d * k}`]) };
  });
  if (y >= 4) kinds.push(() => { // fraction of a quantity
    const d = pick([2, 3, 4, 5, 10]); const n = rnd(1, d - 1); const each = rnd(2, 12) * (y >= 5 ? 5 : 1);
    return { type: 'input', text: L(l, `Berapakah ${n}/${d} daripada ${d * each}?`, `What is ${n}/${d} of ${d * each}?`), answer: n * each };
  });
  return pick(kinds)();
}

/* ---------- Perpuluhan / Peratus ---------- */
function decimals(y, l) {
  const kinds = [];
  kinds.push(() => { // tenths / hundredths grid
    const hund = y >= 3 && Math.random() < 0.5;
    const n = hund ? rnd(1, 99) : rnd(1, 9);
    const val = hund ? n / 100 : n / 10;
    const s = (x) => (hund ? x.toFixed(2) : x.toFixed(1));
    return { type: 'mc', text: L(l, 'Apakah nombor perpuluhan bagi bahagian yang berwarna?', 'What decimal is coloured?'), visual: { v: hund ? 'grid' : 'bar', d: hund ? 100 : 10, n }, ...mcFrom(val, [val + (hund ? 0.1 : 0.2), round2(1 - val), round2(val + (hund ? 0.01 : 0.1)), round2(val - (hund ? 0.01 : 0.1)), round2(val + 0.3)].map(round2).filter((x) => x > 0 && x < 1), s) };
  });
  kinds.push(() => { // decimal number line
    const step = y >= 4 ? pick([0.1, 0.01]) : 0.1;
    const start = round2(rnd(0, y >= 4 ? 50 : 9) * (step === 0.01 ? 0.1 : 1));
    const at = rnd(1, 5); const val = round2(start + step * at);
    const s = (x) => x.toFixed(step === 0.01 ? 2 : 1);
    return { type: 'mc', text: L(l, 'Apakah nombor yang ditunjukkan oleh anak panah?', 'What number is the arrow pointing to?'), visual: { v: 'numline', start, step, ticks: 7, arrowAt: at, dp: step === 0.01 ? 2 : 1 }, ...mcFrom(val, [round2(val + step), round2(val - step), round2(val + step * 10), round2(val * 10)], s) };
  });
  kinds.push(() => { // add / subtract decimals
    const dp = y >= 4 ? 2 : 1; const k = 10 ** dp;
    const a = rnd(k, 50 * k) / k; const b = rnd(1, 20 * k) / k; const sub = Math.random() < 0.5 && a > b;
    return { type: 'input', text: `${a.toFixed(dp)} ${sub ? '−' : '+'} ${b.toFixed(dp)} = ?`, answer: round2(sub ? a - b : a + b), decimals: true };
  });
  if (y >= 4) kinds.push(() => { // order decimals
    const set = new Set(); while (set.size < 4) set.add(rnd(1, 999) / 100);
    const items = [...set];
    return { type: 'order', text: L(l, 'Susun nombor perpuluhan dari yang terkecil ke terbesar.', 'Put the decimals in order from smallest to largest.'), items: items.map((x) => x.toFixed(2)), sorted: [...items].sort((a, b) => a - b).map((x) => x.toFixed(2)) };
  });
  return pick(kinds)();
}

function percent(y, l) {
  const kinds = [];
  kinds.push(() => { // grid of 100
    const n = rnd(1, 99);
    return { type: 'input', text: L(l, 'Berapa peratus petak yang berwarna?', 'What percentage of the squares is coloured?'), visual: { v: 'grid', d: 100, n }, answer: n, unit: '%' };
  });
  kinds.push(() => { // colour a percentage on 10 parts
    const n = rnd(1, 9);
    return { type: 'shade', text: L(l, `Warnakan ${n * 10}% daripada jalur ini.`, `Colour ${n * 10}% of the strip.`), shape: 'bar', parts: 10, need: n, frac: `${n * 10}%` };
  });
  kinds.push(() => { // percentage of a quantity
    const p = pick([10, 20, 25, 50, 75, 5, 15, 40, 60]); const base = pick([20, 40, 60, 80, 100, 200, 400, 500, 1000].filter((b) => (b * p) % 100 === 0));
    return { type: 'input', text: L(l, `Berapakah ${p}% daripada ${fmt(base)}?`, `What is ${p}% of ${fmt(base)}?`), answer: (base * p) / 100 };
  });
  kinds.push(() => { // fraction / decimal to percent
    const [f, p] = pick([['1/2', 50], ['1/4', 25], ['3/4', 75], ['1/5', 20], ['2/5', 40], ['1/10', 10], ['3/10', 30], ['0.6', 60], ['0.35', 35], ['0.08', 8]]);
    return { type: 'mc', text: L(l, `Tukarkan ${f} kepada peratus.`, `Change ${f} into a percentage.`), ...mcFrom(p, [p / 10, p * 10, 100 - p, p + 5], (x) => `${x}%`) };
  });
  return pick(kinds)();
}

/* ---------- Wang ---------- */
const COINS = [5, 10, 20, 50];
const NOTES = [100, 500, 1000, 2000];
function money(y, l) {
  const kinds = [];
  kinds.push(() => { // count the money in the picture
    const pool = y === 1 ? [...COINS, 100] : [...COINS, ...NOTES];
    const items = Array.from({ length: rnd(2, y === 1 ? 4 : 6) }, () => pick(pool)).sort((a, b) => b - a);
    const total = items.reduce((s, v) => s + v, 0);
    return { type: 'mc', text: L(l, 'Berapakah jumlah wang ini?', 'How much money is this?'), visual: { v: 'coins', items }, ...mcFrom(total, near(total, 10, 50, 100, 5), rm) };
  });
  kinds.push(() => { // make the amount by tapping coins
    const coins = y === 1 ? [...COINS, 100] : [...COINS, ...NOTES];
    const target = y === 1 ? rnd(2, 30) * 5 : y === 2 ? rnd(4, 100) * 5 : rnd(20, 900) * 5;
    return { type: 'coins', text: L(l, `Tekan syiling dan wang kertas untuk membuat ${rm(target)}.`, `Tap coins and notes to make ${rm(target)}.`), target, coins };
  });
  if (y >= 2) kinds.push(() => { // change (baki)
    const who = pick(NAMES); const item = pick([['sebatang pen', 'a pen'], ['sebuah buku', 'a book'], ['sekotak susu', 'a box of milk'], ['sebiji bola', 'a ball'], ['sebuah beg', 'a bag']]);
    const pay = pick(y <= 3 ? [500, 1000, 2000] : [2000, 5000, 10000]);
    const price = rnd(Math.floor(pay / 10 / 5), Math.floor((pay - 5) / 5)) * 5;
    return { type: 'mc', text: L(l, `${who} membeli ${item[0]} berharga ${rm(price)} dan membayar ${rm(pay)}. Berapakah bakinya?`, `${who} buys ${item[1]} for ${rm(price)} and pays ${rm(pay)}. How much change?`), ...(pay <= 2000 ? { visual: { v: 'coins', items: [pay] } } : {}), ...mcFrom(pay - price, near(pay - price, 10, 100, 50), rm) };
  });
  if (y >= 4) kinds.push(() => { // multiply prices
    const price = rnd(20, 400) * 5; const n = rnd(2, 9);
    return { type: 'mc', text: L(l, `Harga sebuah buku ialah ${rm(price)}. Berapakah harga ${n} buah buku?`, `A book costs ${rm(price)}. How much do ${n} books cost?`), ...mcFrom(price * n, [price * (n + 1), price * (n - 1), price * n + 100, price * n - 50], rm) };
  });
  return pick(kinds)();
}

/* ---------- Masa dan Waktu ---------- */
const pad = (n) => String(n).padStart(2, '0');
export const timeText = (h, m) => `${h}:${pad(m)}`;
function time(y, l) {
  const step = y === 1 ? 30 : y === 2 ? 5 : 1;
  const kinds = [];
  kinds.push(() => { // read the clock
    const h = rnd(1, 12); const m = rnd(0, 59 / step | 0) * step % 60;
    return { type: 'mc', text: L(l, 'Pukul berapakah yang ditunjukkan oleh jam ini?', 'What time does the clock show?'), visual: { v: 'clock', h, m }, ...mcFrom(timeText(h, m), [timeText(h % 12 + 1, m), ...(step <= 5 ? [timeText(Math.round(m / 5) || 12, h * 5 % 60)] : []), timeText(h, (m + 30) % 60), timeText((h + 10) % 12 + 1, m), timeText(h % 12 + 1, (m + 30) % 60)]) };
  });
  kinds.push(() => { // set the clock
    const s = Math.max(5, step); const h = rnd(1, 12); const m = rnd(0, 59 / s | 0) * s % 60;
    return { type: 'setclock', text: L(l, `Laraskan jam kepada pukul ${timeText(h, m)}.`, `Set the clock to ${timeText(h, m)}.`), h, m, step: s };
  });
  kinds.push(() => { // duration
    const h1 = rnd(7, 15); const m1 = pick(y <= 2 ? [0, 30] : [0, 15, 30, 45]); const dur = pick(y <= 2 ? [30, 60, 90, 120] : [45, 75, 90, 105, 135, 150]);
    const end = h1 * 60 + m1 + dur; const h2 = Math.floor(end / 60); const m2 = end % 60;
    const ap = (h) => (h % 12 || 12);
    const show = (mins) => L(l, `${Math.floor(mins / 60) ? `${Math.floor(mins / 60)} jam ` : ''}${mins % 60 ? `${mins % 60} minit` : ''}`.trim(), `${Math.floor(mins / 60) ? `${Math.floor(mins / 60)} h ` : ''}${mins % 60 ? `${mins % 60} min` : ''}`.trim());
    return { type: 'mc', text: L(l, `Kelas bermula pukul ${timeText(ap(h1), m1)} dan tamat pukul ${timeText(ap(h2), m2)}. Berapa lamakah kelas itu?`, `A class starts at ${timeText(ap(h1), m1)} and ends at ${timeText(ap(h2), m2)}. How long is the class?`), visual: { v: 'clocks', times: [[ap(h1), m1], [ap(h2), m2]] }, ...mcFrom(dur, [dur + 15, dur - 15, dur + 30, dur + 60].filter((x) => x > 0), show) };
  });
  if (y >= 2) kinds.push(() => { // conversions
    const [q, a, ms, en] = pick([
      [rnd(2, 6), (n) => n * 60, (n) => `${n} jam = ___ minit`, (n) => `${n} hours = ___ minutes`],
      [rnd(2, 5), (n) => n * 7, (n) => `${n} minggu = ___ hari`, (n) => `${n} weeks = ___ days`],
      [rnd(2, 4), (n) => n * 12, (n) => `${n} tahun = ___ bulan`, (n) => `${n} years = ___ months`],
      [rnd(2, 5), (n) => n * 24, (n) => `${n} hari = ___ jam`, (n) => `${n} days = ___ hours`],
    ]);
    return { type: 'input', text: L(l, ms(q), en(q)), answer: a(q) };
  });
  return pick(kinds)();
}

/* ---------- Ukuran, Jisim, Isi padu ---------- */
function length(y, l) {
  const kinds = [];
  kinds.push(() => { // read the ruler
    const half = y >= 3 && Math.random() < 0.5;
    const len = half ? rnd(20, 140) / 10 : rnd(2, 14);
    const obj = pick([['pensel', 'pencil', '✏️'], ['pemadam', 'eraser', '🧽'], ['kunci', 'key', '🔑'], ['berus', 'brush', '🖌️']]);
    return { type: 'input', text: L(l, `Berapakah panjang ${obj[0]} ini? (cm)`, `How long is the ${obj[1]}? (cm)`), visual: { v: 'ruler', len, e: obj[2] }, answer: len, unit: 'cm', decimals: half };
  });
  if (y >= 2) kinds.push(() => {
    const [n, ans, ms, en] = pick([
      [rnd(2, 9), (x) => x * 100, (x) => `${x} m = ___ cm`, (x) => `${x} m = ___ cm`],
      [rnd(2, 9), (x) => x * 10, (x) => `${x} cm = ___ mm`, (x) => `${x} cm = ___ mm`],
      [rnd(2, 9), (x) => x * 1000, (x) => `${x} km = ___ m`, (x) => `${x} km = ___ m`],
      [rnd(2, 9) * 100, (x) => x / 100, (x) => `${fmt(x)} cm = ___ m`, (x) => `${fmt(x)} cm = ___ m`],
    ].slice(0, y >= 4 ? 4 : 2));
    return { type: 'input', text: L(l, `Tukarkan: ${ms(n)}`, `Convert: ${en(n)}`), answer: ans(n) };
  });
  kinds.push(() => { // order lengths
    const set = new Set(); while (set.size < 4) set.add(rnd(2, 30));
    const items = [...set];
    return { type: 'order', text: L(l, 'Susun panjang dari yang terpendek ke terpanjang.', 'Order the lengths from shortest to longest.'), items: items.map((x) => `${x} cm`), sorted: [...items].sort((a, b) => a - b).map((x) => `${x} cm`) };
  });
  if (y >= 3) kinds.push(() => {
    const a = rnd(20, 300); const b = rnd(10, 200);
    return { type: 'input', text: L(l, `Seutas tali ${a} cm dipotong ${b > a ? a - 5 : b} cm. Berapa panjang tali yang tinggal? (cm)`, `A ${a} cm rope has ${b > a ? a - 5 : b} cm cut off. How much is left? (cm)`), answer: a - (b > a ? a - 5 : b), unit: 'cm' };
  });
  return pick(kinds)();
}

function mass(y, l) {
  const kinds = [];
  kinds.push(() => { // read the scale
    const kg = y >= 5 && Math.random() < 0.5;
    const max = kg ? 5 : 1000; const step = kg ? 0.5 : pick([50, 100]);
    const val = round2(rnd(1, Math.floor(max / step) - 1) * step);
    return { type: 'input', text: L(l, `Berapakah jisim buah-buahan ini? (${kg ? 'kg' : 'g'})`, `What is the mass of the fruit? (${kg ? 'kg' : 'g'})`), visual: { v: 'scale', value: val, max, unit: kg ? 'kg' : 'g', e: pick(['🍎', '🍊', '🍉', '🥭']) }, answer: val, unit: kg ? 'kg' : 'g', decimals: kg };
  });
  kinds.push(() => {
    const k = rnd(1, 9); const g = rnd(1, 19) * 50;
    return pick([
      { type: 'input', text: L(l, `Tukarkan: ${k} kg = ___ g`, `Convert: ${k} kg = ___ g`), answer: k * 1000 },
      { type: 'input', text: L(l, `Tukarkan: ${k} kg ${g} g = ___ g`, `Convert: ${k} kg ${g} g = ___ g`), answer: k * 1000 + g },
      { type: 'mc', text: L(l, `Tukarkan ${fmt(k * 1000 + g)} g kepada kg.`, `Change ${fmt(k * 1000 + g)} g to kg.`), ...mcFrom(round2(k + g / 1000), [round2(k + g / 100), k * 10 + g, round2((k * 1000 + g) / 100), round2(k + g / 10000)], (x) => `${x} kg`) },
    ]);
  });
  kinds.push(() => { // heavier / lighter
    const set = new Set(); while (set.size < 4) set.add(rnd(1, 40) * 50);
    const items = [...set];
    return { type: 'order', text: L(l, 'Susun jisim dari yang paling ringan ke paling berat.', 'Order the masses from lightest to heaviest.'), items: items.map((x) => `${fmt(x)} g`), sorted: [...items].sort((a, b) => a - b).map((x) => `${fmt(x)} g`) };
  });
  return pick(kinds)();
}

function volume(y, l) {
  const kinds = [];
  kinds.push(() => { // read the jug
    const max = pick([500, 1000]); const step = max === 500 ? 50 : 100;
    const val = rnd(1, max / step - 1) * step;
    return { type: 'input', text: L(l, 'Berapakah isi padu air dalam bikar ini? (mℓ)', 'How much water is in the beaker? (mℓ)'), visual: { v: 'beaker', value: val, max, step }, answer: val, unit: 'mℓ' };
  });
  kinds.push(() => {
    const n = rnd(1, 9); const ml = rnd(1, 19) * 50;
    return pick([
      { type: 'input', text: L(l, `Tukarkan: ${n} ℓ = ___ mℓ`, `Convert: ${n} ℓ = ___ mℓ`), answer: n * 1000 },
      { type: 'input', text: L(l, `Tukarkan: ${n} ℓ ${ml} mℓ = ___ mℓ`, `Convert: ${n} ℓ ${ml} mℓ = ___ mℓ`), answer: n * 1000 + ml },
      { type: 'mc', text: L(l, `Tukarkan ${fmt(n * 1000 + ml)} mℓ kepada liter.`, `Change ${fmt(n * 1000 + ml)} mℓ to litres.`), ...mcFrom(round2(n + ml / 1000), [round2(n + ml / 100), round2((n * 1000 + ml) / 100), n * 10 + ml], (x) => `${x} ℓ`) },
    ]);
  });
  kinds.push(() => { // pour out
    const total = rnd(2, 5) * 1000; const used = rnd(2, 18) * 100;
    return { type: 'input', text: L(l, `Sebuah botol berisi ${fmt(total)} mℓ air. ${fmt(used)} mℓ dituang keluar. Berapakah baki air? (mℓ)`, `A bottle holds ${fmt(total)} mℓ of water. ${fmt(used)} mℓ is poured out. How much is left? (mℓ)`), ...(total - used <= 1000 ? { visual: { v: 'beaker', value: total - used, max: 1000, step: 100 } } : {}), answer: total - used, unit: 'mℓ' };
  });
  return pick(kinds)();
}

/* ---------- Nisbah, Operasi bergabung, Purata ---------- */
function ratio(y, l) {
  const kinds = [];
  kinds.push(() => {
    const a = rnd(1, 7); const b = rnd(1, 7); const [e1, e2] = shuffle(['🔴', '🔵', '🟢', '🟡']).slice(0, 2);
    const names = { '🔴': ['merah', 'red'], '🔵': ['biru', 'blue'], '🟢': ['hijau', 'green'], '🟡': ['kuning', 'yellow'] };
    return { type: 'mc', text: L(l, `Apakah nisbah guli ${names[e1][0]} kepada guli ${names[e2][0]}?`, `What is the ratio of ${names[e1][1]} marbles to ${names[e2][1]} marbles?`), visual: { v: 'emoji', groups: [{ e: e1, n: a }, { e: e2, n: b }] }, ...mcFrom(`${a} : ${b}`, [`${b} : ${a}`, `${a} : ${a + b}`, `${a + b} : ${b}`, `${a + 1} : ${b}`]) };
  });
  kinds.push(() => {
    const a = rnd(1, 5); const b = rnd(1, 5); const k = rnd(2, 6);
    return { type: 'input', text: L(l, `Nisbah budak lelaki kepada budak perempuan ialah ${a} : ${b}. Jika ada ${a * k} budak lelaki, berapakah budak perempuan?`, `The ratio of boys to girls is ${a} : ${b}. If there are ${a * k} boys, how many girls are there?`), visual: { v: 'emoji', groups: [{ e: '👦', n: a }, { e: '👧', n: b }] }, answer: b * k };
  });
  return pick(kinds)();
}

function combined(y, l) {
  const a = rnd(2, 20); const b = rnd(2, 12); const c = rnd(2, 9); const d = rnd(1, 30);
  return pick([
    { type: 'input', text: `${a} + ${b} × ${c} = ?`, answer: a + b * c },
    { type: 'input', text: `(${a} + ${b}) × ${c} = ?`, answer: (a + b) * c },
    { type: 'input', text: `${b * c} ÷ ${c} + ${d} = ?`, answer: b + d },
    { type: 'input', text: `${a * c + d} − ${a} × ${c} = ?`, answer: d },
    { type: 'mc', text: L(l, `Nilai bagi ${a} + ${b} × ${c} ialah…`, `The value of ${a} + ${b} × ${c} is…`), ...mcFrom(a + b * c, [(a + b) * c, a * b + c, a + b + c]) },
  ]);
}

function average(y, l) {
  const kinds = [];
  kinds.push(() => { // bar chart
    const n = rnd(3, 5); const avg = rnd(3, 12);
    const vals = Array.from({ length: n }, () => avg);
    for (let i = 0; i < n * 2; i++) { const a = rnd(0, n - 1); const b = rnd(0, n - 1); const k = rnd(1, 3); if (vals[b] - k >= 1) { vals[a] += k; vals[b] -= k; } }
    const days = L(l, ['Isn', 'Sel', 'Rab', 'Kha', 'Jum'], ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    return { type: 'input', text: L(l, 'Carta menunjukkan bilangan buku yang dibaca setiap hari. Berapakah purata buku sehari?', 'The chart shows books read each day. What is the average per day?'), visual: { v: 'chart', labels: days.slice(0, n), values: vals }, answer: avg };
  });
  kinds.push(() => {
    const n = rnd(3, 5); const avg = rnd(10, 90); const vals = Array.from({ length: n }, () => avg);
    for (let i = 0; i < n; i++) { const a = rnd(0, n - 1); const b = rnd(0, n - 1); const k = rnd(1, 9); if (vals[b] - k >= 1) { vals[a] += k; vals[b] -= k; } }
    return { type: 'input', text: L(l, `Cari purata bagi ${vals.join(', ')}.`, `Find the average of ${vals.join(', ')}.`), answer: avg };
  });
  return pick(kinds)();
}

/** Topic id (e.g. "t3_wang") -> a fresh question. */
const MAKERS = {
  nombor_bulat: wholeNumbers,
  tambah: (y, l) => addSub(y, l, false),
  tolak: (y, l) => addSub(y, l, true),
  darab: (y, l) => mulDiv(y, l, false),
  bahagi: (y, l) => mulDiv(y, l, true),
  pecahan: fractions,
  perpuluhan: decimals,
  peratus: percent,
  wang: money,
  masa_waktu: time,
  ukuran_sukatan: length,
  jisim: mass,
  isi_padu_cecair: volume,
  nisbah: ratio,
  operasi_bergabung: combined,
  purata: average,
};

export function makeQuestion(topicId, l = 'ms') {
  const m = topicId.match(/^t(\d)_(.+)$/);
  const maker = m && MAKERS[m[2]];
  if (!maker) return null;
  return maker(Number(m[1]), l);
}

/** `count` fresh questions with no two the same text. */
export function makeQuestions(topicId, count, l = 'ms') {
  const out = []; const seen = new Set();
  for (let tries = 0; out.length < count && tries < count * 20; tries++) {
    const q = makeQuestion(topicId, l);
    if (!q) break;
    const key = `${q.text}|${JSON.stringify(q.visual || '')}|${q.items || ''}|${q.target || ''}|${q.h || ''}:${q.m ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key); out.push(q);
  }
  return out;
}

/** Is a typed answer right? Accepts "1 250", "1,250", "12.5", "RM12.50"… */
export function checkInput(q, raw) {
  const v = Number(String(raw).replace(/rm|[^\d.\-]/gi, ''));
  if (String(raw).trim() === '' || Number.isNaN(v)) return false;
  return Math.abs(v - q.answer) < 1e-6;
}
