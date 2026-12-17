/**
 * Bijak Math: "Cara kira" (working steps) for the 1,655 original questions.
 * Source: scripts/bm-how/how-*.txt, one line per question:
 *   <index> <step> ; <step> ; …
 * A step is one of
 *   ms text || en text        words in both languages
 *   plain text                the same in both (sums like "3 + 5 = 8")
 *   @+ a b [c…]   @- a b   @x a b   @/ a b      worked sums (column steps, times tables, …)
 *   @rm+ / @rm- / @rmx / @rm/                     the same with RM in front
 *   @? 273 + _ = 538                              find the missing number
 * Lines under "## <topicId>" belong to that topic. Run: node scripts/bm-how/build.mjs
 * It writes howMs / howEn into src/games/bm/data.json and checks each one ends with the answer.
 */
import fs from 'fs';
import path from 'path';

const dir = path.dirname(new URL(import.meta.url).pathname);
const dataFile = path.join(dir, '../../src/games/bm/data.json');
const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));

/* ---------- numbers ---------- */
const dpOf = (s) => (String(s).split('.')[1] || '').length;
const num = (s) => Number(String(s).replace(/[^\d.]/g, ''));
const fmt = (n, dp = 0) => {
  const [i, d] = Number(n).toFixed(dp).split('.');
  const s = i.length > 3 ? i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : i;
  return d ? `${s}.${d}` : s;
};
const PLACE_MS = ['sa', 'puluh', 'ratus', 'ribu', 'puluh ribu', 'ratus ribu'];
const PLACE_EN = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const both = (ms, en) => ({ ms, en });

function addSteps(args, rm) {
  const dp = Math.max(...args.map(dpOf));
  const nums = args.map(num); const total = nums.reduce((a, b) => a + b, 0);
  const show = (n) => (rm ? 'RM' : '') + fmt(n, dp);
  const out = [];
  if (!rm && !dp && nums.length === 2 && nums[1] <= 10 && total <= 30 && nums[0] <= 20) {
    const seq = Array.from({ length: nums[1] }, (_, i) => nums[0] + i + 1).join(', ');
    out.push(both(`Mula dari ${nums[0]}, kira ${nums[1]} lagi: ${seq}`, `Start at ${nums[0]}, count on ${nums[1]}: ${seq}`));
  } else if (!dp && nums.length === 2 && total < 10000 && nums.every((n) => n >= 10)) {
    let carry = 0; const len = String(Math.max(...nums)).length;
    for (let p = 0; p < len; p++) {
      const d = nums.map((n) => Math.floor(n / 10 ** p) % 10); const s = d[0] + d[1] + carry;
      const parts = `${d[0]} + ${d[1]}${carry ? ' + 1' : ''} = ${s}`;
      const last = p === len - 1;
      out.push(both(`${cap(PLACE_MS[p])}: ${parts}${s >= 10 && !last ? `, tulis ${s % 10}, bawa 1` : ''}`, `${cap(PLACE_EN[p])}: ${parts}${s >= 10 && !last ? `, write ${s % 10}, carry 1` : ''}`));
      carry = s >= 10 ? 1 : 0;
    }
  } else if (!dp && nums.length === 2 && total >= 10000) {
    const th = nums.map((n) => Math.floor(n / 1000) * 1000); const rest = nums.map((n) => n % 1000);
    out.push(both(`Tambah ribu dahulu: ${fmt(th[0])} + ${fmt(th[1])} = ${fmt(th[0] + th[1])}`, `Add the thousands first: ${fmt(th[0])} + ${fmt(th[1])} = ${fmt(th[0] + th[1])}`));
    out.push(both(`Kemudian selebihnya: ${fmt(rest[0])} + ${fmt(rest[1])} = ${fmt(rest[0] + rest[1])}`, `Then the rest: ${fmt(rest[0])} + ${fmt(rest[1])} = ${fmt(rest[0] + rest[1])}`));
    out.push(`${fmt(th[0] + th[1])} + ${fmt(rest[0] + rest[1])} = ${rm ? 'RM' : ''}${fmt(total)}`);
    return out;
  } else if (nums.length > 2) {
    let run = nums[0];
    for (let i = 1; i < nums.length; i++) { out.push(`${show(run)} + ${show(nums[i])} = ${show(run + nums[i])}`); run += nums[i]; }
    return out;
  } else if (rm && dp === 2 && nums.length === 2) {
    const sen = nums.map((n) => Math.round(n * 100));
    out.push(both(`Tukar ke sen: ${show(nums[0])} = ${fmt(sen[0])} sen, ${show(nums[1])} = ${fmt(sen[1])} sen`, `Change to sen: ${show(nums[0])} = ${fmt(sen[0])} sen, ${show(nums[1])} = ${fmt(sen[1])} sen`));
    out.push(`${fmt(sen[0])} + ${fmt(sen[1])} = ${fmt(sen[0] + sen[1])} sen`);
  } else if (dp && nums.length === 2) {
    const k = 10 ** dp; const w = nums.map((n) => Math.round(n * k)); const unit = dp === 1 ? ['persepuluh', 'tenths'] : ['perseratus', 'hundredths'];
    out.push(both(`Kira dalam ${unit[0]}: ${w[0]} + ${w[1]} = ${w[0] + w[1]} ${unit[0]}`, `Work in ${unit[1]}: ${w[0]} + ${w[1]} = ${w[0] + w[1]} ${unit[1]}`));
  } else if (dp) out.push(both('Susun titik perpuluhan dalam satu lajur, kemudian tambah.', 'Line up the decimal points, then add.'));
  else out.push(both('Tambah ikut nilai tempat, mula dari sa.', 'Add by place value, starting from the ones.'));
  out.push(`${nums.map(show).join(' + ')} = ${show(total)}`);
  return out;
}

function subSteps([a0, b0], rm) {
  const dp = Math.max(dpOf(a0), dpOf(b0));
  const a = num(a0); const b = num(b0); const r = Math.round((a - b) * 10 ** dp) / 10 ** dp;
  const show = (n) => (rm ? 'RM' : '') + fmt(n, dp);
  const out = [];
  if (!rm && !dp && b <= 10 && a <= 20) {
    const seq = Array.from({ length: b }, (_, i) => a - i - 1).join(', ');
    out.push(both(`Mula dari ${a}, kira undur ${b}: ${seq}`, `Start at ${a}, count back ${b}: ${seq}`));
  } else if (!dp && a >= 100000 && b >= 1000) {
    const bt = Math.floor(b / 1000) * 1000; const br = b % 1000;
    out.push(both(`Tolak ribu dahulu: ${fmt(a)} − ${fmt(bt)} = ${fmt(a - bt)}`, `Take away the thousands first: ${fmt(a)} − ${fmt(bt)} = ${fmt(a - bt)}`));
    if (br) out.push(both(`Kemudian tolak ${br}: ${fmt(a - bt)} − ${br} = ${fmt(r)}`, `Then take away ${br}: ${fmt(a - bt)} − ${br} = ${fmt(r)}`));
  } else if (!dp && a < 100000 && b >= 10) {
    const len = String(a).length; let borrow = 0;
    for (let p = 0; p < len; p++) {
      let top = (Math.floor(a / 10 ** p) % 10) - borrow; const bot = Math.floor(b / 10 ** p) % 10;
      if (p === len - 1 && top === 0 && bot === 0) break;
      if (top < 0) { // this digit was 0 and lent 1 to the right, so it borrows too
        out.push(both(`${cap(PLACE_MS[p])}: 0 sudah dipinjam, pinjam 1 ${PLACE_MS[p + 1]}: 10 − 1 = 9, 9 − ${bot} = ${9 - bot}`, `${cap(PLACE_EN[p])}: the 0 was lent, so borrow 1 from the ${PLACE_EN[p + 1]}: 10 − 1 = 9, 9 − ${bot} = ${9 - bot}`));
        borrow = 1;
      } else if (top < bot) {
        out.push(both(`${cap(PLACE_MS[p])}: ${top} − ${bot} tidak cukup, pinjam 1 ${PLACE_MS[p + 1]}: ${top + 10} − ${bot} = ${top + 10 - bot}`, `${cap(PLACE_EN[p])}: ${top} − ${bot} is not enough, borrow 1 from the ${PLACE_EN[p + 1]}: ${top + 10} − ${bot} = ${top + 10 - bot}`));
        borrow = 1;
      } else {
        out.push(both(`${cap(PLACE_MS[p])}: ${top} − ${bot} = ${top - bot}`, `${cap(PLACE_EN[p])}: ${top} − ${bot} = ${top - bot}`));
        borrow = 0;
      }
    }
  } else if (rm && dp === 2) {
    const sa = Math.round(a * 100); const sb = Math.round(b * 100);
    out.push(both(`Tukar ke sen: ${show(a)} = ${fmt(sa)} sen, ${show(b)} = ${fmt(sb)} sen`, `Change to sen: ${show(a)} = ${fmt(sa)} sen, ${show(b)} = ${fmt(sb)} sen`));
    out.push(`${fmt(sa)} − ${fmt(sb)} = ${fmt(sa - sb)} sen`);
  } else if (dp) {
    const k = 10 ** dp; const wa = Math.round(a * k); const wb = Math.round(b * k); const unit = dp === 1 ? ['persepuluh', 'tenths'] : ['perseratus', 'hundredths'];
    out.push(both(`Kira dalam ${unit[0]}: ${wa} − ${wb} = ${wa - wb} ${unit[0]}`, `Work in ${unit[1]}: ${wa} − ${wb} = ${wa - wb} ${unit[1]}`));
  }
  else out.push(both('Tolak ikut nilai tempat, mula dari sa.', 'Subtract by place value, starting from the ones.'));
  out.push(`${show(a)} − ${show(b)} = ${show(r)}`);
  return out;
}

function mulSteps([a0, b0], rm) {
  const dp = dpOf(a0) + dpOf(b0); const a = num(a0); const b = num(b0);
  const r = Math.round(a * b * 10 ** dp) / 10 ** dp;
  const showA = (rm ? 'RM' : '') + fmt(a, dpOf(a0)); const showR = (rm ? 'RM' : '') + fmt(r, rm ? Math.max(dpOf(a0), dpOf(b0)) : dp);
  const out = [];
  if (!dp && a <= 12 && b <= 12) {
    out.push(both(`Sifir ${a}: ${a} × ${b} = ${r}`, `${a} times table: ${a} × ${b} = ${r}`));
    if (b <= 5) out.push(both(`Atau tambah berulang: ${Array(b).fill(a).join(' + ')} = ${r}`, `Or repeated adding: ${Array(b).fill(a).join(' + ')} = ${r}`));
    return out;
  }
  if (rm && dp) {
    const sen = Math.round(a * 100);
    out.push(both(`Tukar ke sen: ${showA} = ${fmt(sen)} sen`, `Change to sen: ${showA} = ${fmt(sen)} sen`));
    out.push(`${fmt(sen)} × ${fmt(b)} = ${fmt(sen * b)} sen = ${showR}`);
    return out;
  }
  if (!dp && b >= 100 && b < 1000 && b % 10 !== 0 && a >= 10) {
    const parts = String(b).split('').map((d, i) => Number(d) * 10 ** (2 - i)).filter((x) => x);
    out.push(both(`Pecahkan ${b} = ${parts.join(' + ')}`, `Split ${b} = ${parts.join(' + ')}`));
    out.push(parts.map((x) => `${fmt(a)} × ${x} = ${fmt(a * x)}`).join(', '));
    out.push(`${parts.map((x) => fmt(a * x)).join(' + ')} = ${rm ? 'RM' : ''}${fmt(r)}`);
    return out;
  }
  if (!dp && b >= 10 && b % 10 !== 0 && b < 100) {
    const t = b - (b % 10); const o = b % 10;
    out.push(both(`Pecahkan ${b} = ${t} + ${o}`, `Split ${b} = ${t} + ${o}`), `${fmt(a)} × ${t} = ${fmt(a * t)}`, `${fmt(a)} × ${o} = ${fmt(a * o)}`, `${fmt(a * t)} + ${fmt(a * o)} = ${rm ? 'RM' : ''}${fmt(r)}`);
    return out;
  }
  if (dp && !rm) {
    const ai = Math.round(a * 10 ** dpOf(a0)); const bi = Math.round(b * 10 ** dpOf(b0));
    out.push(both(`Darab tanpa titik: ${fmt(ai)} × ${fmt(bi)} = ${fmt(ai * bi)}`, `Multiply without the point: ${fmt(ai)} × ${fmt(bi)} = ${fmt(ai * bi)}`));
    out.push(both(`Letak semula ${dp} tempat perpuluhan: ${fmt(r, dp)}`, `Put back ${dp} decimal place${dp > 1 ? 's' : ''}: ${fmt(r, dp)}`));
    return out;
  }
  if (!dp && b >= 20 && b % 10 === 0 && b < 1000 && a >= 10) {
    const z = b % 100 === 0 ? 100 : 10; const bb = b / z;
    out.push(both(`${fmt(b)} = ${bb} × ${z}`, `${fmt(b)} = ${bb} × ${z}`), `${fmt(a)} × ${bb} = ${fmt(a * bb)}`);
    out.push(both(`Kemudian × ${z}: tambah ${String(z).length - 1} sifar → ${rm ? showR : fmt(r)}`, `Then × ${z}: add ${String(z).length - 1} zero${z > 10 ? 's' : ''} → ${rm ? showR : fmt(r)}`));
    return out;
  }
  if (!dp && Math.min(a, b) < 10 && Math.max(a, b) < 10000) { // split the big number by place value
    const [big, small] = a >= b ? [a, b] : [b, a];
    const parts = String(big).split('').map((d, i, arr) => Number(d) * 10 ** (arr.length - 1 - i)).filter((x) => x);
    if (parts.length > 1) {
      out.push(both(`Pecahkan ${fmt(big)} = ${parts.map((x) => fmt(x)).join(' + ')}`, `Split ${fmt(big)} = ${parts.map((x) => fmt(x)).join(' + ')}`));
      out.push(parts.map((x) => `${fmt(x)} × ${small} = ${fmt(x * small)}`).join(', '));
      out.push(`${parts.map((x) => fmt(x * small)).join(' + ')} = ${rm ? showR : fmt(r)}`);
      return out;
    }
  }
  if (!dp && (b === 10 || b === 100 || b === 1000)) out.push(both(`Darab dengan ${b}: tambah ${String(b).length - 1} sifar di belakang.`, `Times ${b}: add ${String(b).length - 1} zero${b > 10 ? 's' : ''} at the end.`));
  else out.push(both(`Darab setiap digit dengan ${fmt(b, dpOf(b0))}, mula dari sa. Bawa jika 10 atau lebih.`, `Multiply each digit by ${fmt(b, dpOf(b0))}, starting from the ones. Carry when 10 or more.`));
  out.push(`${showA} × ${fmt(b, dpOf(b0))} = ${showR}`);
  return out;
}

function divSteps([a0, b0], rm) {
  const a = num(a0); const b = num(b0); const dp = dpOf(a0);
  const q = Math.floor(Math.round(a * 10 ** dp) / Math.round(b * 10 ** dp) * 1e9) / 1e9;
  const exact = Math.abs(q * b - a) < 1e-9;
  const rem = exact ? 0 : Math.round((a - Math.floor(a / b) * b) * 1e6) / 1e6;
  const show = (n, d = dp) => (rm ? 'RM' : '') + fmt(n, d);
  const out = [];
  if (exact && a <= 144 && b <= 12 && q <= 12 && Number.isInteger(q)) {
    out.push(both(`Fikir sifir ${b}: ${b} × ? = ${a}`, `Think of the ${b} times table: ${b} × ? = ${a}`));
    out.push(both(`${b} × ${q} = ${a}, jadi ${a} ÷ ${b} = ${q}`, `${b} × ${q} = ${a}, so ${a} ÷ ${b} = ${q}`));
    return out;
  }
  if (exact && dp && !rm && Number.isInteger(b)) {
    const ai = Math.round(a * 10 ** dp);
    out.push(both(`Bahagi tanpa titik: ${ai} ÷ ${b} = ${ai / b}`, `Divide without the point: ${ai} ÷ ${b} = ${ai / b}`));
    out.push(both(`Letak semula titik: ${fmt(q, dp)}`, `Put the point back: ${fmt(q, dp)}`));
    return out;
  }
  if (exact && !dp && b >= 20 && b % 10 === 0 && a % 10 === 0 && Number.isInteger(q)) {
    out.push(both(`Buang satu sifar daripada kedua-dua nombor: ${fmt(a / 10)} ÷ ${b / 10}`, `Drop one zero from both numbers: ${fmt(a / 10)} ÷ ${b / 10}`));
    out.push(`${fmt(a / 10)} ÷ ${b / 10} = ${rm ? show(q, dp) : fmt(q)}`);
    return out;
  }
  if (exact && !dp && Number.isInteger(q) && a < 100000 && b < 100) { // long division, digit by digit
    let cur = 0; let started = false;
    const msL = []; const enL = [];
    for (const ch of String(a)) {
      cur = cur * 10 + Number(ch);
      if (!started && cur < b) continue;
      started = true;
      const qq = Math.floor(cur / b); const rr = cur - qq * b;
      msL.push(`${cur} ÷ ${b} = ${qq}${rr ? ` baki ${rr}` : ''}`); enL.push(`${cur} ÷ ${b} = ${qq}${rr ? ` r ${rr}` : ''}`);
      cur = rr;
    }
    out.push(both('Bahagi panjang, dari digit kiri:', 'Long division, from the left digit:'));
    out.push(both(msL.join(' → '), enL.join(' → ')));
    out.push(`${rm ? 'RM' : ''}${fmt(a)} ÷ ${b} = ${rm ? 'RM' : ''}${fmt(q)}`);
    return out;
  }
  if (exact) {
    const qd = rm ? Math.max(dp, dpOf(String(q))) : dpOf(String(q));
    out.push(both('Bahagi panjang: bahagi dari digit paling kiri.', 'Long division: divide from the left-most digit.'));
    out.push(`${show(a)} ÷ ${fmt(b, dpOf(b0))} = ${show(q, qd)}`);
    out.push(both(`Semak: ${show(q, qd)} × ${fmt(b)} = ${show(a)}`, `Check: ${show(q, qd)} × ${fmt(b)} = ${show(a)}`));
    return out;
  }
  const whole = Math.floor(a / b);
  out.push(both(`${b} × ${whole} = ${fmt(b * whole)}, ${fmt(a)} − ${fmt(b * whole)} = ${rem}`, `${b} × ${whole} = ${fmt(b * whole)}, ${fmt(a)} − ${fmt(b * whole)} = ${rem}`));
  out.push(both(`${fmt(a)} ÷ ${b} = ${fmt(whole)} baki ${rem}`, `${fmt(a)} ÷ ${b} = ${fmt(whole)} remainder ${rem}`));
  return out;
}

function missingSteps(expr) {
  // forms: "a + _ = c", "_ + b = c", "a − _ = c", "_ − b = c", "a × _ = c", "_ × b = c", "a ÷ _ = c", "_ ÷ b = c"
  const m = expr.replace(/-/g, '−').replace(/x/g, '×').match(/^(\S+) ([+−×÷]) (\S+) = (\S+)$/);
  if (!m) throw new Error(`bad @? ${expr}`);
  const [, A, op, B, C] = m; const c = num(C); const known = A === '_' ? num(B) : num(A);
  const dp = Math.max(dpOf(A === '_' ? B : A), dpOf(C));
  const f = (n) => fmt(n, dp); let rule; let calc; let ans;
  const round = (n) => Math.round(n * 10 ** dp) / 10 ** dp;
  if (op === '+') { ans = round(c - known); rule = both('Nombor hilang = jumlah − nombor yang diberi', 'Missing number = total − the number given'); calc = `${f(c)} − ${f(known)} = ${f(ans)}`; }
  else if (op === '−' && A !== '_') { ans = round(known - c); rule = both('Nombor hilang = nombor besar − jawapan', 'Missing number = big number − the answer'); calc = `${f(known)} − ${f(c)} = ${f(ans)}`; }
  else if (op === '−') { ans = round(c + known); rule = both('Songsangkan: tambah semula yang ditolak', 'Undo it: add back what was taken away'); calc = `${f(c)} + ${f(known)} = ${f(ans)}`; }
  else if (op === '×') { ans = round(c / known); rule = both('Nombor hilang = hasil darab ÷ nombor yang diberi', 'Missing number = product ÷ the number given'); calc = `${f(c)} ÷ ${f(known)} = ${f(ans)}`; }
  else if (op === '÷' && A !== '_') { ans = round(known / c); rule = both('Nombor hilang = nombor dibahagi ÷ jawapan', 'Missing number = the number divided ÷ the answer'); calc = `${f(known)} ÷ ${f(c)} = ${f(ans)}`; }
  else { ans = round(c * known); rule = both('Songsangkan: darab semula', 'Undo it: multiply back'); calc = `${f(c)} × ${f(known)} = ${f(ans)}`; }
  return [rule, calc];
}

function expandStep(step) {
  const t = step.trim();
  const mac = t.match(/^@(rm)?([+\-x/])\s+(.+)$/);
  if (mac) {
    const args = mac[3].trim().split(/\s+/); const rm = !!mac[1];
    return { '+': addSteps, '-': subSteps, x: mulSteps, '/': divSteps }[mac[2]](args, rm);
  }
  if (t.startsWith('@?')) return missingSteps(t.slice(2).trim());
  if (t.includes('||')) { const [ms, en] = t.split('||').map((x) => x.trim()); return [both(ms, en)]; }
  return [t];
}

/* ---------- read the source files ---------- */
const how = {};
let topic = null;
for (const f of fs.readdirSync(dir).filter((x) => /^how-.*\.txt$/.test(x)).sort()) {
  for (const raw of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('//')) continue;
    if (line.startsWith('## ')) { topic = line.slice(3).trim(); how[topic] = how[topic] || {}; continue; }
    const m = line.match(/^(\d+)\s+(.+)$/);
    if (!m || !topic) throw new Error(`${f}: cannot read "${line}"`);
    how[topic][Number(m[1])] = m[2].split(/\s;\s/).flatMap(expandStep);
  }
}

/* ---------- mistakes in the old site's answers (found by the working) ---------- */
const FIXES = [
  // 235 468 + 124 375 = 359 843 (the old site marked 359 743)
  { id: 't4_tambah', i: 14, set: (q) => { q.optionsMs[1] = q.optionsEn[1] = '359 843'; q.answer = 1; } },
  // 685 420 − 243 175 = 442 245 (the old site marked 441 245)
  { id: 't4_tolak', i: 12, set: (q) => { q.answer = 1; } },
  // RM2 850 + RM650 = RM3 500 (marked RM3 400)
  { id: 't5_wang', i: 8, set: (q) => { q.answer = 3; } },
  // RM1 200.00 − RM685.80 = RM514.20 (marked RM534.20)
  { id: 't5_wang', i: 12, set: (q) => { q.answer = 3; } },
  // RM245.60 + RM178.40 = RM424.00 (marked RM414.00)
  { id: 't5_wang', i: 13, set: (q) => { q.answer = 0; } },
  // 1 3/5 − 4/5 = 8/5 − 4/5 = 4/5 (marked 5/5)
  { id: 't6_pecahan', i: 8, set: (q) => { q.answer = 2; } },
  // (78 + 82 + 90 + 86) ÷ 4 = 336 ÷ 4 = 84 (marked 83)
  { id: 't6_purata', i: 5, set: (q) => { q.answer = 2; } },
  // (88 + 92 + 84 + 90 + 86) ÷ 5 = 440 ÷ 5 = 88 (marked 87)
  { id: 't6_purata', i: 19, set: (q) => { q.answer = 2; } },
  // RM85.40 + RM24.60 = RM110.00 (marked RM100.00)
  { id: 't6_wang', i: 14, set: (q) => { q.answer = 1; } },
];
for (const f of FIXES) f.set(data.questions[f.id][f.i]);

/* ---------- write into data.json + check ---------- */
const norm = (s) => String(s).toLowerCase().replace(/<br\s*\/?>/g, ' ').replace(/[\s,<>]/g, '').replace(/rm/g, '').replace(/(\d)\.0+(?!\d)/g, '$1').replace(/(\d\.\d*?)0+(?!\d)/g, '$1');
let done = 0; let missing = 0; const warn = [];
for (const [id, qs] of Object.entries(data.questions)) {
  qs.forEach((q, i) => {
    const steps = how[id]?.[i];
    if (!steps) { missing++; delete q.howMs; delete q.howEn; return; }
    q.howMs = steps.map((s) => (typeof s === 'string' ? s : s.ms));
    q.howEn = steps.map((s) => (typeof s === 'string' ? s : s.en));
    done++;
    // The answer should appear in the working (numbers only; word answers are checked by eye).
    const ans = q.optionsMs[q.answer]; const a = norm(ans.split('/')[0]);
    const all = norm(q.howMs.join(' '));
    if (/\d/.test(a) && a.length && !all.includes(a.replace(/[a-zℓ%]+$/, ''))) warn.push(`${id} #${i}: answer "${ans}" not in: ${q.howMs.join(' | ')}`);
  });
}
fs.writeFileSync(dataFile, JSON.stringify(data));
console.log(`working written for ${done} questions, ${missing} still without`);
if (warn.length) { console.log(`${warn.length} to check:`); warn.slice(0, 60).forEach((w) => console.log('  ' + w)); }
