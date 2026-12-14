/**
 * Little Money Explorer – ported from the original Kiddora site (#lme, "little-money-logic").
 * 10 questions in a grocery shop: 5 "Which one is …?" (tap the right coin or note) and
 * 5 "Pay exactly RM…" (drag or tap money into the blue payment box, then Done).
 * Uses the original pictures and recorded voices (public/images|audio/kiddora/…/money/).
 * The BM/EN button switches the game's language only, so the child keeps their place.
 */
import { cssUrl } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { stopSpeaking, isSoundOn } from '../../core/audio.js';
import './money.css';

const IMG = 'images/kiddora/kd/money/';
const SEN = [[5, 'lima sen', 'five sen'], [10, 'sepuluh sen', 'ten sen'], [20, 'dua puluh sen', 'twenty sen'], [50, 'lima puluh sen', 'fifty sen']];
// Currencies the child can pick. Malaysia uses the original recorded voice; Brunei uses the device
// voice, saying "dollar" in English and "ringgit" in Malay as Bruneians do.
// Brunei pictures: owner-supplied (public/…/money/bnd/).
const CURRENCIES = {
  myr: { symbol: 'RM', flag: '🇲🇾', ms: 'Ringgit Malaysia', en: 'Malaysian Ringgit', unit: ['ringgit', 'ringgit', 'ringgit'], recorded: true, dir: IMG,
    notes: [[100, 'satu ringgit', 'one ringgit'], [500, 'lima ringgit', 'five ringgit'], [1000, 'sepuluh ringgit', 'ten ringgit'], [2000, 'dua puluh ringgit', 'twenty ringgit']] },
  bnd: { symbol: 'B$', flag: '🇧🇳', ms: 'Ringgit Brunei', en: 'Brunei Dollar', unit: ['ringgit', 'dollar', 'dollars'], recorded: false, dir: `${IMG}bnd/`,
    notes: [[100, 'satu ringgit', 'one dollar'], [500, 'lima ringgit', 'five dollars'], [1000, 'sepuluh ringgit', 'ten dollars']] },
};
const CURRENCY_KEY = 'kiddora:moneyCurrency';
const moneyFor = (c) => [...SEN, ...CURRENCIES[c].notes].map(([value, ms, en]) => ({ value, ms, en, image: `${CURRENCIES[c].dir}${value}.webp` }));
const PRODUCTS = [
  ['banana', '🍌', 'Pisang', 'Bananas', 350], ['milk', '🥛', 'Susu', 'Milk', 300], ['apple', '🍎', 'Epal', 'Apple', 120], ['bread', '🍞', 'Roti', 'Bread', 250],
  ['carrot', '🥕', 'Lobak merah', 'Carrots', 180], ['eggs', '🥚', 'Telur', 'Eggs', 500], ['rice', '🍚', 'Beras', 'Rice', 850], ['water', '💧', 'Air mineral', 'Water', 100],
  ['biscuits', '🍪', 'Biskut', 'Biscuits', 450], ['orange', '🍊', 'Oren', 'Oranges', 300], ['corn', '🌽', 'Jagung', 'Corn', 200], ['watermelon', '🍉', 'Tembikai', 'Watermelon', 650],
  ['grapes', '🍇', 'Anggur', 'Grapes', 720], ['strawberry', '🍓', 'Strawberi', 'Strawberries', 550], ['potato', '🥔', 'Kentang', 'Potatoes', 320], ['onion', '🧅', 'Bawang', 'Onions', 280],
  ['tomato', '🍅', 'Tomato', 'Tomatoes', 150], ['cucumber', '🥒', 'Timun', 'Cucumber', 210], ['peanuts', '🥜', 'Kacang', 'Peanuts', 105], ['sweet', '🍬', 'Gula-gula', 'Sweets', 55],
];
const SCHOOLBOY_RATIO = 0.8433382137628112;
const MARKUP = `<div id="lme-frame">
  <div id="lme-scene"><div id="lme-customer" role="img"></div><div id="lme-bubble"><p id="lme-question"></p></div><div id="lme-caption"></div></div>
  <div id="lme-counter"><div id="lme-item"><span id="lme-item-emoji" role="img"></span><div id="lme-item-label"><span id="lme-product"></span><strong id="lme-price"></strong></div></div><div id="lme-tray" tabindex="0"><span id="lme-tray-title"></span><strong id="lme-total"></strong><div id="lme-tray-money"></div></div></div>
  <div id="lme-bank"></div><div id="lme-message" aria-live="polite"></div><div id="lme-actions"><button id="lme-clear" type="button"></button><button id="lme-submit" type="button"></button></div>
  <footer id="lme-top"><button id="lme-home" type="button">⌂</button><div id="lme-meter"><div id="lme-progress-line"><span id="lme-question-label"></span><b id="lme-progress"></b></div><div id="lme-dots"></div></div><button id="lme-cur" type="button">RM</button><button id="lme-lang" type="button">BM</button><button id="lme-listen" type="button"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-5v16l-5-5H4z" fill="currentColor"/><path d="M16 8q5 4 0 8m3-11q8 7 0 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><button id="lme-mute" type="button">♫</button><button id="lme-pause" type="button">Ⅱ</button></footer>
  <div id="lme-modal" hidden><div id="lme-modal-card"><div id="lme-stars">🌟</div><h2 id="lme-modal-title"></h2><p id="lme-modal-copy"></p><div id="lme-currencies" hidden></div><button id="lme-modal-main" type="button"></button><button id="lme-modal-home" class="secondary" type="button"></button></div></div>
 </div>`;

export default function moneyGame(host, config, api) {
  let lang = api.lang === 'ms' ? 'ms' : 'en';
  let questions = [], index = 0, paid = [], locked = false, paused = false, muted = false, timer = 0, due = 0, remaining = 0, nextAction = null;
  let drag = null, modalKind = '', sessionDone = false, alive = true;
  const missed = new Set();
  let currency = 'myr';
  try { currency = CURRENCIES[localStorage.getItem(CURRENCY_KEY)] ? localStorage.getItem(CURRENCY_KEY) : ''; } catch { currency = ''; }
  let MONEY = moneyFor(currency || 'myr'), VALUES = MONEY.map((m) => m.value);
  const cur = () => CURRENCIES[currency || 'myr'];
  const root = document.createElement('div');
  root.id = 'lme'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Little Money Explorer');
  root.innerHTML = MARKUP;
  host.replaceChildren(root);
  const $ = (id) => root.querySelector(`#lme-${id}`);
  const ms = () => lang === 'ms';
  const t = (a, b) => (ms() ? a : b);
  const amount = (n) => `${cur().symbol}${(n / 100).toFixed(2)}`;
  // Spoken form for the device voice: "5 dollars 50 sen" rather than "B$5.50".
  const spoken = (n) => { const d = Math.floor(n / 100), c = n % 100, u = cur().unit; const word = ms() ? u[0] : d === 1 ? u[1] : u[2];
    return [d ? `${d} ${word}` : '', c ? `${c} sen` : ''].filter(Boolean).join(' ') || `0 ${word}`; };
  const total = () => paid.reduce((s, v) => s + v, 0);
  const current = () => questions[index];
  root.style.setProperty('--lme-bg', cssUrl(`${IMG}background.webp`));
  root.style.setProperty('--lme-people', cssUrl(`${IMG}people.webp`));
  root.style.setProperty('--lme-person-ratio', 0.6);
  const audio = new Audio(); audio.preload = 'auto'; audio.setAttribute('playsinline', '');

  function cancelVoice() { try { audio.pause(); audio.removeAttribute('src'); } catch { /* ignore */ } stopSpeaking(); }
  // The original's recorded voice; if a clip can't play, the device voice reads the text.
  function say(key, text) {
    cancelVoice();
    if (muted || paused || !alive || !isSoundOn()) return;
    if (!cur().recorded && /^(find|pay)-/.test(key)) { api.speak(spokenText(), { lang, rate: 0.88 }); return; }
    audio.src = `audio/kiddora/money/${lang}-${key}.mp3`;
    audio.play().catch(() => { if (alive && !muted && !paused) api.speak(text, { lang, rate: 0.88 }); });
  }
  const click = () => { if (!muted) api.sfx.matchGrab(); };
  function questionText() {
    const q = current(); if (!q) return '';
    if (q.type === 'find') {
      const m = MONEY.find((x) => x.value === q.value);
      return t(`Yang mana satu ${q.value < 100 ? `${q.value} sen` : `${cur().symbol}${q.value / 100}`}?`, `Which one is ${m.en}?`);
    }
    return t(`Saya nak beli ${q.product[2].toLowerCase()}. Tolong bayar tepat ${amount(q.value)}.`, `I would like ${q.product[3].toLowerCase()}. Pay exactly ${amount(q.value)}, please!`);
  }
  function spokenText() {
    const q = current(); if (!q) return '';
    if (q.type === 'find') { const m = MONEY.find((x) => x.value === q.value); return t(`Yang mana satu ${m.ms}?`, `Which one is ${m.en}?`); }
    return t(`Saya nak beli ${q.product[2].toLowerCase()}. Tolong bayar tepat ${spoken(q.value)}.`, `I would like ${q.product[3].toLowerCase()}. Pay exactly ${spoken(q.value)}, please!`);
  }
  const listen = () => { const q = current(); if (q && !sessionDone) say(q.id, questionText()); };
  function stopTimer() { clearTimeout(timer); timer = 0; nextAction = null; }
  function schedule(fn, delay) {
    stopTimer(); nextAction = fn; remaining = delay; due = Date.now() + delay;
    timer = setTimeout(() => { timer = 0; nextAction = null; if (alive) fn(); }, delay);
  }
  function clearDrag() {
    if (drag) { try { drag.button.releasePointerCapture(drag.pointer); } catch { /* ignore */ } drag.ghost?.remove(); drag = null; }
    $('tray').classList.remove('over');
  }
  function labels() {
    root.lang = lang;
    $('question-label').textContent = t('SOALAN', 'QUESTION');
    $('lang').textContent = ms() ? 'EN' : 'BM';
    $('cur').textContent = cur().symbol;
    $('cur').setAttribute('aria-label', t('Tukar mata wang', 'Change currency'));
    $('lang').setAttribute('aria-label', t('Tukar ke English', 'Switch to Bahasa Melayu'));
    $('listen').setAttribute('aria-label', t('Dengar soalan', 'Listen to the question'));
    $('home').setAttribute('aria-label', t('Kembali ke menu utama', 'Back to Home'));
    $('pause').setAttribute('aria-label', t('Jeda', 'Pause'));
    $('mute').setAttribute('aria-label', muted ? t('Hidupkan bunyi', 'Turn sound on') : t('Senyapkan bunyi', 'Mute sound'));
    $('mute').textContent = muted ? '🔇' : '♫';
    $('mute').setAttribute('aria-pressed', String(muted));
    $('clear').textContent = t('↺ Kosongkan', '↺ Clear');
    $('submit').textContent = t('✓ Siap', '✓ Done');
    $('caption').innerHTML = `<b>Little Money Explorer</b><span>${t('Kedai Runcit', 'Grocery Shop')}</span>`;
    $('bank').dataset.head = t('Pilih wang anda', 'Choose your money');
    $('tray').dataset.head = current()?.type === 'pay' ? t('Bayaran anda', 'Your payment') : '';
    if (!current()) return;
    $('question').textContent = questionText();
    $('progress').textContent = `${index + 1}/10`;
    $('tray-title').textContent = current().type === 'pay' ? t('Seret atau tekan wang', 'Drag or tap the money') : t('Tekan wang yang betul', 'Tap the correct money');
    $('tray').setAttribute('aria-label', t('Kotak bayaran', 'Payment box'));
    $('customer').setAttribute('aria-label', t('Pelanggan di depan kaunter', 'Customer at the counter'));
    if (current().type === 'pay') {
      const name = current().product[ms() ? 2 : 3];
      $('product').textContent = name; $('item-emoji').setAttribute('aria-label', name);
      const picture = $('item-emoji').querySelector('img'); if (picture) picture.alt = name;
    }
    $('bank').querySelectorAll('button').forEach((b) => { const m = MONEY.find((x) => x.value === Number(b.dataset.value)); b.setAttribute('aria-label', ms() ? m.ms : m.en); });
    updatePaid();
    if (modalKind) modal(modalKind, false);
  }
  function updatePaid() {
    const pay = current()?.type === 'pay';
    $('total').textContent = pay ? amount(total()) : '✓';
    $('tray-money').replaceChildren();
    if (!pay) return;
    paid.forEach((v, i) => {
      const m = MONEY.find((x) => x.value === v), b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', t('Buang ', 'Remove ') + (ms() ? m.ms : m.en));
      b.innerHTML = `<img src="${m.image}" class="${v < 100 ? 'coin' : ''}" alt="">${v < 100 ? `${v} sen` : amount(v)} ×`;
      b.onclick = () => { if (locked || paused) return; paid.splice(i, 1); click(); updatePaid(); };
      $('tray-money').append(b);
    });
  }
  function message(kind) {
    const text = kind === 'over' ? t('Terlalu banyak. Buang wang atau kosongkan kotak.', 'Too much. Remove money or clear the box.')
      : kind === 'under' ? t('Belum cukup. Tambah wang lagi.', 'Not enough yet. Add more money.')
        : t('Cuba lagi. Dengar soalan sekali lagi.', 'Try again. Listen to the question again.');
    $('message').textContent = text; say(kind, text);
  }
  function add(v) {
    if (locked || paused || !alive || current()?.type !== 'pay') return;
    if (paid.length >= 200) { $('message').textContent = t('Kosongkan kotak dan cuba nilai wang lebih besar.', 'Clear the box and try larger money values.'); return; }
    paid.push(v); click(); updatePaid();
    $('message').textContent = t('Tekan wang dalam kotak untuk buang.', 'Tap money in the box to remove it.');
  }
  function correct() {
    if (locked || paused) return;
    locked = true;
    $('bank').querySelectorAll('button').forEach((b) => { b.disabled = true; });
    $('submit').disabled = true;
    modal('correct'); say('good', t('Hebat!', 'Good job!'));
    schedule(() => { modalKind = ''; $('modal').hidden = true; if (index === 9) finish(); else { index++; render(); listen(); } }, 1800);
  }
  function choose(v) {
    if (locked || paused || current()?.type !== 'find') return;
    click();
    if (v === current().value) { correct(); return; }
    missed.add(current().id); message('retry');
    const b = $('bank').querySelector(`[data-value="${v}"]`);
    b.classList.add('lme-wrong'); b.addEventListener('animationend', () => b.classList.remove('lme-wrong'), { once: true });
  }
  function render() {
    clearDrag(); locked = false; paid = []; $('submit').disabled = false;
    const q = current(), pay = q.type === 'pay';
    $('item').hidden = !pay; $('actions').hidden = !pay; $('tray-money').hidden = !pay;
    $('bank').className = pay ? 'pay' : 'recognise';
    $('bank').replaceChildren();
    $('message').textContent = pay ? t('Bayar jumlah yang tepat.', 'Pay the exact amount.') : t('Pilih satu jawapan.', 'Choose one answer.');
    $('dots').innerHTML = questions.map((_, i) => `<i class="${i < index ? 'passed' : i === index ? 'current' : ''}"></i>`).join('');
    // Five customers share one picture; customer 0 is the schoolboy picture.
    const c = $('customer');
    if (q.person === 0) {
      c.style.backgroundImage = `url("${IMG}schoolboy.webp")`; c.style.backgroundSize = 'contain'; c.style.backgroundPosition = 'center bottom'; c.style.aspectRatio = SCHOOLBOY_RATIO;
    } else {
      const bounds = [[0, 400], [400, 865], [865, 1305], [1305, 1740], [1740, 2172]][q.person], width = bounds[1] - bounds[0];
      c.style.backgroundImage = 'var(--lme-people)';
      c.style.backgroundSize = `${2172 / width * 100}% ${724 / 650 * 100}%`;
      c.style.backgroundPosition = `${bounds[0] / (2172 - width) * 100}% 0%`;
      c.style.aspectRatio = width / 650;
    }
    if (pay) {
      $('item-emoji').replaceChildren();
      const productImage = document.createElement('img');
      productImage.src = `${IMG}items/${q.product[0]}.webp`; productImage.alt = q.product[ms() ? 2 : 3];
      $('item-emoji').append(productImage);
      $('price').textContent = amount(q.value);
    }
    const choices = pay ? MONEY.filter((m) => m.value <= 1000) : q.options.map((v) => MONEY.find((m) => m.value === v));
    choices.forEach((m) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'lme-money'; b.dataset.value = m.value;
      const img = document.createElement('img'); img.src = m.image; img.alt = ''; img.draggable = false; img.className = m.value < 100 ? 'coin' : '';
      b.append(img);
      if (pay) {
        const label = document.createElement('small'); label.textContent = m.value < 100 ? `${m.value} sen` : amount(m.value); b.append(label);
        b.onpointerdown = (e) => {
          if (locked || paused || e.isPrimary === false || e.button > 0) return;
          e.preventDefault(); clearDrag();
          drag = { pointer: e.pointerId, value: m.value, button: b, x: e.clientX, y: e.clientY, moved: false, ghost: null };
          try { b.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
        };
        b.onclick = (e) => { if (e.detail === 0) add(m.value); }; // keyboard
      } else b.onclick = () => choose(m.value);
      $('bank').append(b);
    });
    labels();
  }
  function modal(kind, focus = true) {
    modalKind = kind;
    $('modal').hidden = false;
    $('currencies').hidden = kind !== 'currency';
    if (kind === 'currency') {
      $('stars').textContent = '💰';
      $('modal-title').textContent = t('Pilih mata wang', 'Choose your money');
      $('modal-copy').textContent = t('Wang negara mana kita guna hari ini?', 'Which country\'s money shall we use today?');
      $('modal-main').hidden = true; $('modal-home').hidden = true;
      $('currencies').replaceChildren(...Object.entries(CURRENCIES).map(([code, c]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = `lme-cur-opt${code === currency ? ' on' : ''}`;
        b.innerHTML = `<img src="${c.dir}100.webp" alt=""><b>${c.flag} ${c.symbol}</b><span>${ms() ? c.ms : c.en}</span>`;
        b.onclick = () => pickCurrency(code);
        return b;
      }));
      if (focus) $('currencies').querySelector('button')?.focus();
      return;
    }
    $('modal-main').hidden = kind === 'correct' || kind === 'done';
    $('modal-home').hidden = true;
    $('stars').textContent = kind === 'correct' ? '🌟' : kind === 'done' ? '🏆' : '⏸';
    $('modal-title').textContent = kind === 'correct' ? t('Hebat!', 'Good job!') : kind === 'done' ? t('Semua selesai!', 'All done!') : t('Rehat sekejap', 'Take a break');
    $('modal-copy').textContent = kind === 'correct' ? t('Jawapan kamu betul.', 'That is correct.') : kind === 'done' ? t('10 daripada 10 soalan selesai!', '10 out of 10 questions completed!') : t('Tekan Sambung untuk teruskan.', 'Tap Resume to continue.');
    $('modal-main').textContent = t('Sambung ▶', 'Resume ▶');
    if (focus && kind === 'pause') $('modal-main').focus();
  }
  // "All done!", then the score is saved and the results screen opens (its Retry / Back to Menu
  // take the place of the old card's "Play again" / "Back to Home").
  function finish() {
    sessionDone = true; locked = true; modal('done'); say('done', t('Semua selesai!', 'All done!'));
    const items = questions.map((q) => ({ q: q.type === 'find' ? `Which one is ${MONEY.find((m) => m.value === q.value).en}?` : `Pay ${amount(q.value)} for ${q.product[3].toLowerCase()}`, a: amount(q.value), ok: !missed.has(q.id) }));
    schedule(() => { cancelVoice(); api.finish({ correct: items.filter((i) => i.ok).length, total: 10, items }); }, 2200);
  }
  function pickCurrency(code) {
    click(); currency = code;
    try { localStorage.setItem(CURRENCY_KEY, code); } catch { /* private mode */ }
    MONEY = moneyFor(code); VALUES = MONEY.map((m) => m.value);
    paused = false; modalKind = ''; $('modal').hidden = true; start();
  }
  function chooseCurrency() {
    if (!alive || (sessionDone && modalKind === 'done')) return;
    stopTimer(); clearDrag(); cancelVoice(); paused = true; labels(); modal('currency');
  }
  function pause() {
    if (!alive || sessionDone || paused) return;
    clearDrag(); paused = true;
    if (timer) { remaining = Math.max(0, due - Date.now()); clearTimeout(timer); timer = 0; }
    cancelVoice(); modal('pause');
  }
  function resume() {
    paused = false; $('modal').hidden = true; modalKind = '';
    if (nextAction) { const fn = nextAction; schedule(fn, remaining); modal('correct', false); } else listen();
  }
  function start() {
    if (!currency) { chooseCurrency(); return; }
    stopTimer(); cancelVoice(); clearDrag(); missed.clear();
    questions = shuffle([
      ...shuffle(VALUES).slice(0, 5).map((v) => ({ id: `find-${v}`, type: 'find', value: v, options: shuffle([v, ...shuffle(VALUES.filter((n) => n !== v)).slice(0, 2)]) })),
      ...shuffle(PRODUCTS).slice(0, 5).map((p) => ({ id: `pay-${p[0]}`, type: 'pay', value: p[4], product: p })),
    ]);
    const people = [...shuffle([0, 1, 2, 3, 4]), ...shuffle([0, 1, 2, 3, 4])];
    questions.forEach((q, i) => { q.person = people[i]; });
    index = 0; sessionDone = false; paused = false; modalKind = ''; $('modal').hidden = true;
    render(); listen();
  }
  const leave = () => { alive = false; stopTimer(); clearDrag(); cancelVoice(); api.navigate(api.back); };
  $('home').onclick = leave;
  $('listen').onclick = listen;
  $('pause').onclick = pause;
  $('cur').onclick = chooseCurrency;
  $('mute').onclick = () => { muted = !muted; if (muted) cancelVoice(); labels(); if (!muted) listen(); };
  $('modal-main').onclick = resume;
  $('lang').onclick = () => { lang = ms() ? 'en' : 'ms'; cancelVoice(); labels(); if (modalKind === 'currency') modal('currency', false); else if (!paused && !locked) listen(); };
  $('clear').onclick = () => { if (locked || paused) return; paid = []; click(); updatePaid(); $('message').textContent = t('Kotak dikosongkan.', 'Payment box cleared.'); };
  $('submit').onclick = () => {
    if (locked || paused || current()?.type !== 'pay') return;
    click();
    if (total() === current().value) correct();
    else { missed.add(current().id); message(total() > current().value ? 'over' : 'under'); }
  };
  root.addEventListener('pointermove', (e) => {
    if (!drag || drag.pointer !== e.pointerId) return;
    e.preventDefault();
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) {
      drag.moved = true; drag.ghost = document.createElement('img'); drag.ghost.className = 'lme-ghost';
      drag.ghost.src = MONEY.find((m) => m.value === drag.value).image; document.body.append(drag.ghost);
    }
    if (drag.ghost) { drag.ghost.style.left = `${e.clientX}px`; drag.ghost.style.top = `${e.clientY}px`; }
    const r = $('tray').getBoundingClientRect();
    $('tray').classList.toggle('over', e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom);
  }, { passive: false });
  root.addEventListener('pointerup', (e) => {
    if (!drag || drag.pointer !== e.pointerId) return;
    const d = drag, r = $('tray').getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    clearDrag(); if (!d.moved || inside) add(d.value);
  });
  root.addEventListener('pointercancel', clearDrag);
  const onBlur = () => { if (alive && !paused && !sessionDone) pause(); };
  const onVis = () => { if (document.hidden) onBlur(); };
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVis);
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); if (modalKind === 'currency') return; if (paused) resume(); else pause(); } });
  start();
  return () => { alive = false; stopTimer(); clearDrag(); cancelVoice(); window.removeEventListener('blur', onBlur); document.removeEventListener('visibilitychange', onVis); };
}
