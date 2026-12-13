/**
 * Kiddy Reads – ported from the original Kiddora site (kiddyreads/reader-autoread-v3.html), which the old
 * site opened in a frame; here it runs natively. 50 storybooks × 15 pages: each page has a picture,
 * the original narration with word-by-word highlighting, and every word can be tapped to hear it.
 * Pages, narration and word sounds live in public/images|audio/kiddora/…/reads/ and load as they are needed.
 */
import books from './readsBooks.json';
import { stopSpeaking } from '../../core/audio.js';
import './reads.css';

const IMG = 'images/kiddora/kd/reads/';
const AUD = 'audio/kiddora/reads/';
const pad = (n) => String(n).padStart(2, '0');
const pageImg = (b, p) => `${IMG}${pad(b.id)}-${pad(p + 1)}.webp`;
const pageAudio = (b, p) => `${AUD}${pad(b.id)}-${pad(p + 1)}.mp3`;

export default function readsGame(root, config, api) {
  stopSpeaking();
  let book = null, page = 0, frame = 0, token = 0, alive = true, touch = null;
  const player = new Audio(); player.preload = 'auto'; player.setAttribute('playsinline', '');
  let audio = null;
  const wrap = document.createElement('div');
  wrap.className = 'kd-reads'; wrap.lang = 'en';
  wrap.innerHTML = `<header><img src="images/kiddora/activities/kiddy-reads.webp" alt="KiddyReads"><div><h1>KiddyReads</h1><p>Little stories. Big adventures.</p></div></header>
<main><section class="kr-library"><input class="kr-search" type="search" placeholder="Find a story…" aria-label="Find a story"><p class="kr-total"></p><div class="kr-grid"></div></section>
<section class="kr-reader" hidden><div class="kr-toolbar"><button class="kr-back">‹ Books</button><h2 class="kr-title"></h2><span class="kr-count"></span></div><article class="kr-page"><img class="kr-scene" alt=""><p class="kr-text"></p></article><nav><button class="kr-prev" aria-label="Previous page">← Back</button><button class="kr-listen">▶ Listen</button><button class="kr-next">Next →</button></nav><p class="kr-status" role="status" aria-live="polite"></p></section>
</main><div class="kr-finish" hidden role="dialog" aria-modal="true" aria-label="All done"><div><h2>🌟 All done!</h2><p>You finished the story. Well done!</p><button class="kr-done">Back to books</button></div></div>`;
  root.replaceChildren(wrap);
  const $ = (c) => wrap.querySelector(`.kr-${c}`);

  function stop() {
    token++; cancelAnimationFrame(frame);
    if (audio) { audio.onended = null; audio.onerror = null; audio.pause(); audio = null; }
    $('listen').textContent = '▶ Listen';
    wrap.querySelectorAll('.active').forEach((e) => e.classList.remove('active'));
  }
  function renderGrid() {
    const q = $('search').value.toLowerCase();
    $('grid').replaceChildren();
    const list = books.filter((b) => b.title.toLowerCase().includes(q));
    $('total').textContent = `${list.length} storybooks · 15 pages each`;
    for (const b of list) {
      const btn = document.createElement('button'); btn.className = 'kr-book';
      const img = new Image(); img.src = pageImg(b, 0); img.alt = ''; img.loading = 'lazy';
      const title = document.createElement('strong'); title.textContent = b.title;
      const small = document.createElement('small'); small.textContent = `Book ${b.id} · Read & listen`;
      btn.append(img, title, small); btn.onclick = () => open(b);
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
    $('status').textContent = 'Listen to the story. Tap Listen to hear it again.';
    $('count').textContent = `${page + 1} / ${book.pages.length}`;
    $('prev').disabled = page === 0;
    $('next').textContent = page === book.pages.length - 1 ? 'Finish ★' : 'Next →';
    $('scene').src = pageImg(book, page); $('scene').alt = `${book.title} — page ${page + 1}`;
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
    audio.onerror = () => { stop(); $('status').textContent = 'Audio could not play. Please tap Listen to retry.'; };
    return audio.play();
  }
  // The original narration; each word lights up at its recorded time.
  async function listen() {
    const b = book, p = page; stop(); const t = token;
    try {
      await play(pageAudio(b, p));
      if (t !== token || !alive) return;
      $('listen').textContent = '↻ Listen again';
      $('status').textContent = 'Reading… Tap Listen to restart this page.';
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
      if (t === token) { stop(); $('status').textContent = 'Playback was blocked or the audio could not load. Tap Listen to start reading.'; }
    }
  }
  async function sayWord(text, el) {
    stop(); const t = token;
    // Curly apostrophes count as straight ones (Leo’s → leo's), so those words have a sound too.
    const key = text.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[^a-z'-]/g, '');
    if (!key) { $('status').textContent = 'Tap Listen to hear this word in the sentence.'; return; }
    $('status').textContent = 'Loading word audio…';
    try {
      await play(`${AUD}words/${key.replace(/'/g, '_')}.mp3`);
      if (t !== token) return;
      el.classList.add('active'); $('status').textContent = 'Tap another word to listen.';
    } catch {
      if (t === token) $('status').textContent = 'Tap Listen to hear this word in the sentence.';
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
  renderGrid();
  return () => { alive = false; stop(); player.removeAttribute('src'); document.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onVis); };
}
