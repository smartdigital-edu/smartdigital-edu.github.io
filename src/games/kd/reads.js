/**
 * Kiddy Reads – ported from the original Kiddora site (kiddyreads/reader-autoread-v3.html), which the old
 * site opened in a frame; here it runs natively. 50 storybooks × 15 pages: each page has a picture,
 * the original narration with word-by-word highlighting, and every word can be tapped to hear it.
 * Pages, narration and word sounds live in public/images|audio/kiddora/…/reads/ and load as they are needed.
 *
 * EN / BM: the BM button switches to the Malay text (readsBooksMs.json, made by scripts/reads-ms/build.py)
 * with its own narration (…/reads/ms/) and word sounds (…/reads/ms-words/). Books not yet translated
 * open in English. The choice is remembered on this device.
 */
import booksEn from './readsBooks.json';
import booksMs from './readsBooksMs.json';
import { stopSpeaking } from '../../core/audio.js';
import { store } from '../../core/storage.js';
import { onOfflineProgress } from '../../core/install.js';
import './reads.css';

const MS = new Map(booksMs.map((b) => [b.id, b]));
const TEXT = {
  en: {
    tagline: 'Little stories. Big adventures.', find: 'Find a story…', total: (n) => `${n} storybooks · 15 pages each`,
    book: (id) => `Book ${id} · Read & listen`, englishOnly: '', books: '‹ Books', prev: '← Back', listen: '▶ Listen', again: '↻ Listen again',
    next: 'Next →', finish: 'Finish ★', page: (t, n) => `${t} — page ${n}`, prevLabel: 'Previous page',
    hint: 'Listen to the story. Tap Listen to hear it again.', reading: 'Reading… Tap Listen to restart this page.',
    noAudio: 'Audio could not play. Please tap Listen to retry.', blocked: 'Playback was blocked or the audio could not load. Tap Listen to start reading.',
    wordHint: 'Tap Listen to hear this word in the sentence.', wordLoading: 'Loading word audio…', wordMore: 'Tap another word to listen.',
    saving: (p) => `📥 Saving books for offline… ${p}%`, saved: '✅ All books saved: they work without internet',
    doneTitle: '🌟 All done!', doneText: 'You finished the story. Well done!', doneBtn: 'Back to books', doneLabel: 'All done',
  },
  ms: {
    tagline: 'Cerita kecil. Pengembaraan besar.', find: 'Cari cerita…', total: (n) => `${n} buku cerita · 15 muka surat setiap satu`,
    book: (id) => `Buku ${id} · Baca & dengar`, englishOnly: 'Bahasa Inggeris', books: '‹ Buku', prev: '← Kembali', listen: '▶ Dengar', again: '↻ Dengar lagi',
    next: 'Seterusnya →', finish: 'Tamat ★', page: (t, n) => `${t} — muka surat ${n}`, prevLabel: 'Muka surat sebelum',
    hint: 'Dengar cerita ini. Tekan Dengar untuk mendengarnya lagi.', reading: 'Sedang membaca… Tekan Dengar untuk mula semula.',
    noAudio: 'Audio tidak dapat dimainkan. Tekan Dengar untuk cuba lagi.', blocked: 'Audio disekat atau tidak dapat dimuatkan. Tekan Dengar untuk mula membaca.',
    wordHint: 'Tekan Dengar untuk mendengar perkataan ini dalam ayat.', wordLoading: 'Memuatkan bunyi perkataan…', wordMore: 'Tekan perkataan lain untuk mendengar.',
    saving: (p) => `📥 Menyimpan buku untuk luar talian… ${p}%`, saved: '✅ Semua buku disimpan: boleh dibaca tanpa internet',
    doneTitle: '🌟 Syabas!', doneText: 'Kamu sudah habis membaca cerita ini. Bagus!', doneBtn: 'Kembali ke buku', doneLabel: 'Selesai',
  },
};

const IMG = 'images/kiddora/kd/reads/';
const AUD = 'audio/kiddora/reads/';
const pad = (n) => String(n).padStart(2, '0');
const pageImg = (b, p) => `${IMG}${pad(b.id)}-${pad(p + 1)}.webp`;
const pageAudio = (b, p) => `${AUD}${b.ms ? 'ms/' : ''}${pad(b.id)}-${pad(p + 1)}.mp3`;

export default function readsGame(root, config, api) {
  stopSpeaking();
  let book = null, page = 0, frame = 0, token = 0, alive = true, touch = null;
  const player = new Audio(); player.preload = 'auto'; player.setAttribute('playsinline', '');
  let audio = null;
  let lang = store.get('readsLang', api.lang === 'ms' ? 'ms' : 'en');
  const T = () => TEXT[lang];
  // In BM, a translated book uses its Malay text and voice; the rest stay English.
  const versionOf = (id) => (lang === 'ms' && MS.has(id) ? { ...MS.get(id), ms: true } : booksEn.find((b) => b.id === id));
  const wrap = document.createElement('div');
  wrap.className = 'kd-reads';
  wrap.innerHTML = `<header><img src="images/kiddora/activities/kiddy-reads.webp" alt="KiddyReads"><div><h1>KiddyReads</h1><p class="kr-tagline"></p></div>
<div class="kr-lang" role="group" aria-label="Language / Bahasa"><button type="button" data-lang="en" lang="en">EN</button><button type="button" data-lang="ms" lang="ms">BM</button></div></header>
<main><section class="kr-library"><input class="kr-search" type="search"><p class="kr-total"></p><p class="kr-offline" hidden></p><div class="kr-grid"></div></section>
<section class="kr-reader" hidden><div class="kr-toolbar"><button class="kr-back"></button><h2 class="kr-title"></h2><span class="kr-count"></span></div><article class="kr-page"><img class="kr-scene" alt=""><p class="kr-text"></p></article><nav><button class="kr-prev"></button><button class="kr-listen"></button><button class="kr-next"></button></nav><p class="kr-status" role="status" aria-live="polite"></p></section>
</main><div class="kr-finish" hidden role="dialog" aria-modal="true"><div><h2 class="kr-done-title"></h2><p class="kr-done-text"></p><button class="kr-done"></button></div></div>`;
  root.replaceChildren(wrap);
  const $ = (c) => wrap.querySelector(`.kr-${c}`);

  /** Words on the screen in the chosen language. */
  function labels() {
    const t = T();
    wrap.lang = lang;
    $('tagline').textContent = t.tagline;
    $('search').placeholder = t.find; $('search').setAttribute('aria-label', t.find);
    $('back').textContent = t.books;
    $('prev').textContent = t.prev; $('prev').setAttribute('aria-label', t.prevLabel);
    $('listen').textContent = t.listen;
    $('done-title').textContent = t.doneTitle; $('done-text').textContent = t.doneText; $('done').textContent = t.doneBtn;
    $('finish').setAttribute('aria-label', t.doneLabel);
    wrap.querySelectorAll('.kr-lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    showOffline();
  }

  // Background save of all books for offline use (see public/sw.js).
  let offline = null;
  function showOffline() {
    const el = $('offline');
    if (!el) return;
    if (!offline || !offline.total) { el.hidden = true; return; }
    el.hidden = false;
    el.textContent = offline.done >= offline.total ? T().saved : T().saving(Math.floor((offline.done / offline.total) * 100));
  }
  const stopOffline = onOfflineProgress((p) => { offline = p; showOffline(); });
  function setLang(next) {
    if (next === lang) return;
    lang = next; store.set('readsLang', lang); labels(); renderGrid();
    // In the middle of a book: carry on from the same page in the other language.
    if (book) { const p = page; book = versionOf(book.id); $('title').textContent = book.title; page = Math.min(p, book.pages.length - 1); render(); listen(); }
  }

  function stop() {
    token++; cancelAnimationFrame(frame);
    if (audio) { audio.onended = null; audio.onerror = null; audio.pause(); audio = null; }
    $('listen').textContent = T().listen;
    wrap.querySelectorAll('.kr-text .active').forEach((e) => e.classList.remove('active'));
  }
  function renderGrid() {
    const q = $('search').value.toLowerCase();
    $('grid').replaceChildren();
    const list = booksEn.map((b) => versionOf(b.id))
      .filter((b) => b.title.toLowerCase().includes(q) || booksEn.find((e) => e.id === b.id).title.toLowerCase().includes(q));
    $('total').textContent = T().total(list.length);
    for (const b of list) {
      const btn = document.createElement('button'); btn.className = 'kr-book';
      const img = new Image(); img.src = pageImg(b, 0); img.alt = ''; img.loading = 'lazy';
      const title = document.createElement('strong'); title.textContent = b.title;
      const small = document.createElement('small'); small.textContent = T().book(b.id);
      btn.append(img, title, small);
      if (lang === 'ms' && !b.ms) { const tag = document.createElement('span'); tag.className = 'kr-en-tag'; tag.lang = 'en'; tag.textContent = T().englishOnly; btn.append(tag); }
      btn.lang = b.ms ? 'ms' : 'en';
      btn.onclick = () => open(b);
      $('grid').append(btn);
    }
  }
  function open(b) {
    stop(); book = b; page = 0;
    $('library').hidden = true; $('reader').hidden = false; $('title').textContent = b.title;
    render(); listen(); window.scrollTo(0, 0);
  }
  function render() {
    stop();
    $('status').textContent = T().hint;
    $('page').lang = book.ms ? 'ms' : 'en';
    $('count').textContent = `${page + 1} / ${book.pages.length}`;
    $('prev').disabled = page === 0;
    $('next').textContent = page === book.pages.length - 1 ? T().finish : T().next;
    $('scene').src = pageImg(book, page); $('scene').alt = T().page(book.title, page + 1);
    $('text').replaceChildren();
    for (const [segment, key] of book.pages[page]) {
      for (const part of segment.split(/(\s+)/).filter(Boolean)) {
        if (/^\s+$/.test(part)) { $('text').append(document.createTextNode(part)); continue; }
        const w = document.createElement('button');
        w.className = `kr-word${key ? ' key' : ''}`; w.textContent = part; w.onclick = () => sayWord(part, w);
        $('text').append(w);
      }
    }
    // Load the next page's picture in the background, as the original preloaded the whole book.
    if (page + 1 < book.pages.length) { const next = new Image(); next.src = pageImg(book, page + 1); }
    $('page').classList.remove('turn'); void $('page').offsetWidth; $('page').classList.add('turn');
  }
  function play(src, onEnd) {
    audio = player; audio.muted = false; audio.volume = 1; audio.src = src;
    audio.onended = () => { stop(); onEnd?.(); };
    audio.onerror = () => { stop(); $('status').textContent = T().noAudio; };
    return audio.play();
  }
  // The original narration; each word lights up at its recorded time.
  async function listen() {
    const b = book, p = page; stop(); const t = token;
    try {
      await play(pageAudio(b, p));
      if (t !== token || !alive) return;
      $('listen').textContent = T().again;
      $('status').textContent = T().reading;
      const els = [...$('text').querySelectorAll('.kr-word')], timings = b.timings[p];
      const tick = () => {
        if (!audio) return;
        const ms = audio.currentTime * 1000; let at = -1;
        for (let i = 0; i < timings.length; i++) if (ms >= timings[i]) at = i;
        els.forEach((w, i) => w.classList.toggle('active', i === at));
        frame = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      if (t === token) { stop(); $('status').textContent = T().blocked; }
    }
  }
  async function sayWord(text, el) {
    stop(); const t = token;
    // Curly apostrophes count as straight ones (Leo’s → leo's), so those words have a sound too.
    const clean = text.toLowerCase().replace(/[\u2018\u2019]/g, "'");
    // Malay word files keep digits and drop hyphens/apostrophes at the ends (see scripts/reads-ms/build.py).
    const key = book.ms ? clean.replace(/[^a-z0-9'-]/g, '').replace(/^['-]+|['-]+$/g, '') : clean.replace(/[^a-z'-]/g, '');
    if (!key) { $('status').textContent = T().wordHint; return; }
    $('status').textContent = T().wordLoading;
    try {
      await play(`${AUD}${book.ms ? 'ms-words' : 'words'}/${key.replace(/'/g, '_')}.mp3`);
      if (t !== token) return;
      el.classList.add('active'); $('status').textContent = T().wordMore;
    } catch {
      if (t === token) $('status').textContent = T().wordHint;
    }
  }
  function move(delta) {
    stop();
    if (page + delta < 0) return;
    if (page + delta >= book.pages.length) { $('finish').hidden = false; $('done').focus(); api.sfx.applause?.(); return; }
    page += delta; render(); listen();
  }
  function library() {
    stop(); book = null; $('finish').hidden = true; $('reader').hidden = true; $('library').hidden = false;
    window.scrollTo(0, 0);
  }
  wrap.querySelectorAll('.kr-lang button').forEach((b) => { b.onclick = () => setLang(b.dataset.lang); });
  $('search').oninput = renderGrid;
  $('listen').onclick = listen;
  $('back').onclick = library;
  $('done').onclick = library;
  $('prev').onclick = () => move(-1);
  $('next').onclick = () => move(1);
  $('page').addEventListener('touchstart', (e) => { touch = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY }; }, { passive: true });
  $('page').addEventListener('touchend', (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y; touch = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
  }, { passive: true });
  const onKey = (e) => {
    if (!book || !$('finish').hidden || e.target.matches('input')) return;
    if (e.key === 'ArrowRight') move(1);
    if (e.key === 'ArrowLeft') move(-1);
  };
  const onVis = () => { if (document.hidden) stop(); };
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVis);
  labels();
  renderGrid();
  return () => { alive = false; stopOffline(); stop(); player.removeAttribute('src'); document.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onVis); };
}
