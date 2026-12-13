/**
 * Space Adventure – ported from the original Kiddora site (scripts/app-10.js).
 * Solar System with moving planets, a page per planet where Astro the astronaut reads the facts,
 * the size comparison with the Sun, and the 5-question quiz drawn in turn from 40 questions.
 */
import { stopSpeaking, setSound, isSoundOn } from '../../core/audio.js';
import { setLang } from '../../core/i18n/index.js';
import data from './spaceData.js';
import './space.css';

const { planets, questions } = data;
const qmap = Object.fromEntries(questions.map((q) => [q.id, q]));
const QKEY = 'kiddora-space-quiz-v1';
const IMG = 'images/kiddora/kd/space/';
const store = {
  read(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } },
  write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// The quiz goes through all 40 questions in a shuffled order, 5 at a time, and remembers where it was.
function loadQuiz() {
  let s = store.read(QKEY, { order: [], cursor: 0, last: [], session: null });
  if (!Array.isArray(s.order) || s.order.some((id) => !qmap[id]) || s.order.length !== 40 || new Set(s.order).size !== 40
    || !Number.isInteger(s.cursor) || s.cursor < 0 || s.cursor > 40) s = { order: [], cursor: 0, last: [], session: null };
  const ss = s.session;
  if (ss && (!Array.isArray(ss.ids) || ss.ids.length !== 5 || ss.ids.some((id) => !qmap[id]) || !Number.isInteger(ss.index) || ss.index < 0 || ss.index > 4
    || !ss.options || ss.ids.some((id) => !Array.isArray(ss.options[id]) || ss.options[id].length !== 4))) s.session = null;
  if (s.session && s.session.phase !== 'question') s.session = null; // a finished set is not resumed
  return s;
}

export default function spaceGame(root, config, api) {
  let lang = api.lang;
  const tr = (ms, en) => (lang === 'ms' ? ms : en);
  const lv = (o) => o[lang];
  let state = loadQuiz();
  const save = () => store.write(QKEY, state);
  const screen = document.createElement('section');
  screen.className = 'kd-space';
  screen.setAttribute('aria-label', 'Space Adventure');
  root.replaceChildren(screen);
  const pop = document.createElement('div');
  pop.className = 'sa-pop'; pop.hidden = true; pop.setAttribute('role', 'status'); pop.setAttribute('aria-live', 'assertive');
  pop.innerHTML = '<div class="sa-pop-card"><div class="sa-celebrate">🌟 🚀 🌟</div><strong></strong></div>';
  document.body.append(pop);

  let view = 'solar', planet = null, orbitPaused = false, orbitTime = 0, lastFrame = 0, frame = 0, timer = 0, token = 0;
  let audioToken = 0, speaking = false, paused = false, active = true, script = [], part = 0, highlightOn = false;
  const $ = (id) => screen.querySelector(`#${id}`);
  const astro = () => `<div class="sa-astro" aria-hidden="true"><svg class="sa-realistic-astro" viewBox="0 0 1024 1536"><defs><image id="sa-astro-photo" width="1024" height="1536" href="${IMG}astro.webp"/><clipPath id="sa-astro-body"><path d="M0 0H750V315H680V500H1024V1536H0Z"/></clipPath><clipPath id="sa-astro-arm"><path d="M750 0H1024V500H680V315H750Z"/></clipPath></defs><use href="#sa-astro-photo" clip-path="url(#sa-astro-body)"/><g class="sa-wave"><use href="#sa-astro-photo" clip-path="url(#sa-astro-arm)"/></g></svg></div>`;
  const sunArt = () => `<svg viewBox="0 0 200 200" aria-hidden="true"><image href="${IMG}sun.webp" x="0" y="0" width="200" height="200" preserveAspectRatio="xMidYMid meet"/></svg>`;
  const planetArt = (p) => `<img class="sa-planet-image" src="${p.illustration}" alt="${esc(lv(p))}" width="640" height="640" draggable="false">`;
  const sound = (kind) => (kind === 'good' ? api.sfx.matchRight() : kind === 'wrong' ? api.sfx.matchWrong() : api.sfx.matchGrab());

  /* ---------- Astro's voice: one sentence at a time, with the caption ---------- */
  function audioStatus(t) { const n = $('sa-audio-status'); if (n) n.textContent = t; }
  function setTalking(v) {
    speaking = v; screen.classList.toggle('sa-speaking', v && !paused);
    if (!v && view === 'planet') { const c = $('sa-caption'); if (c) c.hidden = true; }
  }
  function stopAudio() {
    screen.classList.remove('sa-narrating'); audioToken++; stopSpeaking(); paused = false; setTalking(false);
    screen.querySelectorAll('.sa-highlight').forEach((n) => n.classList.remove('sa-highlight'));
  }
  function speak(parts, highlight = false, from = 0) {
    stopAudio();
    script = parts; highlightOn = highlight; part = from;
    if (!isSoundOn()) return;
    const ai = audioToken;
    if (view === 'planet') screen.classList.add('sa-narrating');
    audioStatus(tr('Tekan Dengar jika audio tidak bermula.', 'Tap Listen if audio does not start.'));
    const next = () => {
      if (ai !== audioToken || !active) return;
      if (part >= parts.length) {
        screen.classList.remove('sa-narrating'); setTalking(false);
        audioStatus(tr('Narasi selesai. Tekan Ulang untuk dengar lagi.', 'Narration finished. Tap Replay to listen again.'));
        return;
      }
      const idx = part, text = parts[idx];
      api.speak(text, { lang, rate: lang === 'ms' ? 0.92 : 0.95, pitch: 1.55, onStart: () => {
        if (ai !== audioToken) return;
        const c = $('sa-caption'); if (c) { c.textContent = text; c.hidden = false; }
        if (highlight && idx === 0) screen.querySelector('.sa-narrator')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTalking(true);
        audioStatus(tr('Astro sedang bercakap…', 'Astro is speaking…'));
      } }).then(() => { if (ai !== audioToken || paused) return; part = idx + 1; next(); });
    };
    next();
  }

  function stop() { token++; clearTimeout(timer); cancelAnimationFrame(frame); frame = 0; stopAudio(); pop.hidden = true; lastFrame = 0; }

  /* ---------- screens ---------- */
  function header() {
    return `<div class="sa-top"><div><span class="sa-eyebrow">KIDDORA · EXPLORE & LEARN</span><h2>Space Adventure</h2></div><div class="sa-tools"><button data-action="language" aria-label="${tr('Tukar ke English', 'Switch to Bahasa Melayu')}">${lang === 'ms' ? 'BM ● / EN' : 'BM / ● EN'}</button><div class="sa-audio-home"><button data-action="audio" aria-pressed="${isSoundOn()}">${isSoundOn() ? '🔊' : '🔇'} ${tr('Suara', 'Sound')}</button><button data-action="home">⌂ ${tr('Utama', 'Home')}</button></div></div></div>${view === 'quiz' ? `<div class="sa-tools"><button data-action="solar">↩ ${tr('Tukar Planet', 'Switch Planet')}</button></div>` : ''}<nav class="sa-topic-nav" aria-label="${tr('Topik angkasa', 'Space topics')}"><button data-action="solar" ${view === 'solar' ? 'aria-current="page"' : ''}>🪐 ${tr('Sistem Suria', 'Solar System')}</button><button data-action="comparison" ${view === 'comparison' ? 'aria-current="page"' : ''}>☀ ${tr('Perbandingan dengan Matahari', 'Comparison to Sun')}</button></nav>`;
  }
  const controls = () => `<div class="sa-tools"><button data-action="listen">▶ ${tr('Dengar', 'Listen')}</button><button data-action="pause">Ⅱ ${tr('Jeda', 'Pause')}</button><button data-action="resume">▷ ${tr('Sambung', 'Resume')}</button><button data-action="replay">↻ ${tr('Ulang', 'Replay')}</button></div><p id="sa-audio-status" class="sa-note" role="status"></p>`;
  function render() {
    clearTimeout(timer); cancelAnimationFrame(frame); frame = 0;
    screen.lang = lang;
    screen.classList.toggle('sa-solar-view', view === 'solar');
    screen.innerHTML = header() + (view === 'solar' ? solarMarkup() : view === 'planet' ? planetMarkup() : view === 'comparison' ? comparisonMarkup() : quizMarkup());
    if (view === 'solar') { buildSolar(); frame = requestAnimationFrame(animate); }
  }
  const solarMarkup = () => `<h3>${tr('Jom teroka Sistem Suria!', 'Let’s explore the Solar System!')}</h3><p>${tr('Tekan planet untuk mengembara bersama Astro.', 'Tap a planet to explore with Astro.')}</p><div class="sa-solar" id="sa-solar"><div class="sa-starmap"></div><div class="sa-sun" role="img" aria-label="${tr('Matahari', 'Sun')}">${sunArt()}<span class="sa-sun-title">${tr('Matahari', 'Sun')}</span></div></div><div class="sa-tools"><button data-action="orbit">${orbitPaused ? '▶' : 'Ⅱ'} ${orbitPaused ? tr('Sambung Orbit', 'Resume Orbits') : tr('Jeda Orbit', 'Pause Orbits')}</button><button class="sa-primary" data-action="quiz">✦ ${state.session ? tr('Sambung Kuiz', 'Resume Quiz') : tr('Uji Pengetahuan Anda', 'Test Your Knowledge')}</button></div><div class="sa-shortcuts">${planets.map((p) => `<button data-planet="${p.id}">${esc(lv(p))}</button>`).join('')}</div>`;
  function buildSolar() {
    const board = $('sa-solar'), colours = ['#ffdca0', '#ffdb39', '#37cbff', '#ff7349', '#ffa844', '#e8df6b', '#55ebef', '#6878ff'], sizes = [10, 13, 15, 12, 22, 26, 14, 12];
    planets.forEach((p, i) => {
      const r = 16 + i * 4, ring = document.createElement('div');
      ring.className = 'sa-orbit'; ring.style.width = `${r * 2}%`; ring.style.height = `${r * 1.84}%`; ring.style.setProperty('--orbit', colours[i]);
      board.append(ring);
      const b = document.createElement('button');
      b.className = 'sa-orbit-planet'; b.style.setProperty('--size', `${sizes[i]}%`); b.dataset.planet = p.id; b.setAttribute('aria-label', lv(p)); b.title = lv(p);
      b.innerHTML = `${planetArt(p)}<span class="sa-orbit-name">${esc(lv(p))}</span>`;
      board.append(b);
    });
    positionPlanets();
  }
  function positionPlanets() {
    const angles = [-2.85, -0.85, 2.65, 1.05, -2.05, 0.05, -0.85, 2.05];
    screen.querySelectorAll('.sa-orbit-planet').forEach((b, i) => {
      const angle = angles[i] + orbitTime / 180, r = 16 + i * 4;
      b.style.left = `${50 + Math.cos(angle) * r}%`; b.style.top = `${50 + Math.sin(angle) * r * 0.92}%`;
    });
  }
  function animate(t) {
    if (!active || view !== 'solar' || !screen.isConnected) return;
    if (lastFrame && !orbitPaused && !document.hidden) orbitTime += Math.min((t - lastFrame) / 1000, 0.1);
    lastFrame = t; positionPlanets(); frame = requestAnimationFrame(animate);
  }
  const planetMarkup = () => `<h3>${esc(lv(planet))}</h3><div class="sa-panel"><div class="sa-closeup">${planetArt(planet)}</div></div><div class="sa-panel sa-narrator"><h3>${tr('Tekan untuk dengar fakta menarik', 'Tap to hear interesting facts')}</h3><div class="sa-astro-row">${astro()}<div class="sa-caption" id="sa-caption" aria-live="polite" hidden></div></div>${controls()}</div><div class="sa-tools sa-bottom-nav"><button class="sa-primary" data-action="solar">↩ ${tr('Tukar Planet', 'Switch Planet')}</button></div>`;
  function comparisonMarkup() {
    const p = planet || planets[2], ratio = 1391400 / p.diameter, size = 352 / ratio;
    return `<h3>${tr('Perbandingan dengan Matahari', 'Comparison to Sun')}</h3><p>${tr('Tekan planet di bawah untuk melihat beza saiz sebenar dengan Matahari.', 'Tap a planet below to see its actual size compared with the Sun.')}</p><div class="sa-lab"><div class="sa-size-stage"><svg class="sa-size-diagram" viewBox="0 0 760 450" role="img" aria-label="${esc(tr(`Perbandingan saiz: diameter Matahari ${Math.round(ratio)} kali diameter ${p.ms}.`, `Size comparison: the Sun’s diameter is ${Math.round(ratio)} times ${p.en}’s diameter.`))}"><text x="240" y="28" class="sa-size-title">${tr('Matahari', 'Sun')}</text><svg x="40" y="20" width="400" height="400">${sunArt()}</svg><text x="590" y="130" class="sa-size-title" id="sa-selected-name">${esc(lv(p))}</text><path d="M590 150V${220 - size / 2 - 6}" fill="none" stroke="#a2dbff" stroke-width="1.5" stroke-dasharray="4 5"/><image href="${p.bodyIllustration}" x="${590 - size / 2}" y="${220 - size / 2}" width="${size}" height="${size}"/><text x="240" y="430" class="sa-size-km">1,391,400 km</text><text x="590" y="320" class="sa-size-km">${p.diameter.toLocaleString('en-US')} km</text><path d="M${590 - size / 2} 285H${590 + size / 2}M${590 - size / 2} 280V290M${590 + size / 2} 280V290" fill="none" stroke="#a2dbff" stroke-width="1"/></svg></div><div aria-live="polite" aria-atomic="true"><div class="sa-ratio">${tr('Diameter Matahari ≈', 'Sun diameter ≈')} ${Math.round(ratio)} × ${esc(lv(p))}</div><p class="sa-scale-text">${tr('Kedua-dua objek menggunakan skala diameter yang sama. Planet kecil kelihatan seperti titik kerana Matahari jauh lebih besar.', 'Both objects use the same diameter scale. Small planets appear as dots because the Sun is much larger.')}</p><p class="sa-scale-text">${tr('Nisbah diameter', 'Diameter ratio')}: ${ratio.toFixed(2)} : 1 ${p.id === 'saturn' ? tr('· tanpa cincin', '· excluding rings') : ''}</p></div><div class="sa-planet-picker" aria-label="${tr('Pilih planet', 'Choose a planet')}">${planets.map((x) => `<button data-compare="${x.id}" aria-pressed="${x.id === p.id}" aria-label="${esc(lv(x))}">${planetArt(x)}<span>${esc(lv(x))}</span></button>`).join('')}</div></div>`;
  }

  /* ---------- quiz ---------- */
  function makeSession() {
    if (state.session) return;
    if (state.cursor >= 40 || state.order.length !== 40) {
      const shuffled = shuffle(questions.map((q) => q.id)), previous = state.last || [];
      const first = shuffled.filter((id) => !previous.includes(id)).slice(0, 5);
      state.order = [...first, ...shuffled.filter((id) => !first.includes(id))]; state.cursor = 0;
    }
    const ids = state.order.slice(state.cursor, state.cursor + 5);
    state.cursor += 5; state.last = ids.slice();
    state.session = { ids, index: 0, phase: 'question', options: Object.fromEntries(ids.map((id) => [id, shuffle(qmap[id].options.map((o) => o.id))])), wrong: {} };
    save();
  }
  function quizMarkup() {
    const s = state.session; if (!s) return '';
    const q = qmap[s.ids[s.index]], opts = s.options[q.id], done = s.phase !== 'question' ? 1 : 0;
    return `<div class="sa-top"><h3>${tr('Uji Pengetahuan Anda', 'Test Your Knowledge')}</h3><span>${tr('Soalan', 'Question')} ${s.index + 1} ${tr('daripada', 'of')} 5</span></div><div class="sa-progress" role="progressbar" aria-label="${tr('Kemajuan kuiz', 'Quiz progress')}" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${s.index + done}"><span style="width:${(s.index + done) * 20}%"></span></div><div class="sa-question" id="sa-question">${esc(lv(q))}</div><div class="sa-answers">${opts.map((id) => { const o = q.options.find((x) => x.id === id); const wrong = (s.wrong[q.id] || []).includes(id); return `<button data-option="${id}" class="${wrong ? 'sa-wrong' : ''}" ${s.phase !== 'question' || wrong ? 'disabled' : ''}>${esc(lv(o))}</button>`; }).join('')}</div><p class="sa-feedback" id="sa-feedback" role="status"></p><div class="sa-panel"><div class="sa-astro-row">${astro()}<div id="sa-caption" class="sa-caption">${tr('Ambil masa kamu. Astro tahu kamu boleh!', 'Take your time. Astro knows you can do it!')}</div></div>${controls()}</div>`;
  }
  function questionScript() {
    const s = state.session, q = qmap[s.ids[s.index]];
    return [lv(q), ...s.options[q.id].map((id, i) => `${i + 1}. ${lv(q.options.find((o) => o.id === id))}`)];
  }
  function showPop(done) { pop.querySelector('strong').textContent = done ? tr('Semua Selesai!', 'All Done!') : tr('Betul!', 'Correct!'); pop.hidden = false; }
  function answer(id) {
    const s = state.session; if (!s || s.phase !== 'question') return;
    const q = qmap[s.ids[s.index]];
    if (id !== q.correctOptionId) {
      s.wrong[q.id] = [...new Set([...(s.wrong[q.id] || []), id])]; save(); sound('wrong'); render();
      $('sa-feedback').textContent = tr('Cuba lagi! Kamu boleh!', 'Try again! You can do it!');
      speak([tr('Cuba lagi!', 'Try again!')]);
      return;
    }
    s.phase = 'correct'; save(); sound('good'); render(); speak([tr('Betul!', 'Correct!')]);
    showPop(false);
    const local = token;
    timer = setTimeout(() => {
      if (local !== token || !active) return;
      pop.hidden = true; stopAudio();
      if (s.index < 4) {
        s.index++; s.phase = 'question'; save(); render();
        $('sa-question')?.setAttribute('tabindex', '-1'); $('sa-question')?.focus({ preventScroll: true });
        return;
      }
      // All five answered: "All Done!", then the score is saved (right first time counts).
      showPop(true); speak([tr('Semua selesai!', 'All done!')]);
      const right = s.ids.filter((qid) => !(s.wrong[qid] || []).length).length;
      const items = s.ids.map((qid) => ({ q: qmap[qid].en, a: qmap[qid].options.find((o) => o.id === qmap[qid].correctOptionId).en, ok: !(s.wrong[qid] || []).length }));
      state.session = null; save();
      timer = setTimeout(() => {
        if (local !== token || !active) return;
        pop.hidden = true; stop();
        api.finish({ correct: right, total: 5, items });
      }, 2000);
    }, 2000);
  }

  function navigate(v, p = null) {
    token++; clearTimeout(timer); stopAudio(); pop.hidden = true; view = v; planet = p; lastFrame = 0; render();
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (v === 'planet') audioStatus(tr('Tekan Dengar untuk mendengar Astro.', 'Tap Listen to hear Astro.'));
  }
  screen.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    sound('click');
    if (b.dataset.compare) { planet = planets.find((p) => p.id === b.dataset.compare); render(); screen.querySelector(`[data-compare="${planet.id}"]`)?.focus({ preventScroll: true }); return; }
    if (b.dataset.planet) { navigate('planet', planets.find((p) => p.id === b.dataset.planet)); return; }
    if (b.dataset.option) { answer(b.dataset.option); return; }
    switch (b.dataset.action) {
      case 'home': stop(); active = false; api.navigate('/home'); break;
      case 'solar': navigate('solar'); break;
      case 'comparison': navigate('comparison', planet || planets[2]); break;
      case 'language': stopAudio(); lang = lang === 'ms' ? 'en' : 'ms'; setLang(lang); if (screen.isConnected) render(); break;
      case 'audio': stopAudio(); setSound(!isSoundOn()); render(); break;
      case 'orbit': orbitPaused = !orbitPaused; render(); break;
      case 'quiz': makeSession(); navigate('quiz'); break;
      case 'listen': case 'replay': speak(view === 'planet' ? planet.narration[lang] : questionScript(), view === 'planet'); break;
      case 'pause':
        if (speaking) { paused = true; audioToken++; stopSpeaking(); screen.classList.remove('sa-speaking'); audioStatus(tr('Dijeda. Tekan Sambung.', 'Paused. Tap Resume.')); }
        break;
      case 'resume': if (paused) speak(script, highlightOn, part); break; // carries on from the sentence that was paused
      default:
    }
  });
  const onVis = () => { if (document.hidden && active) stopAudio(); };
  document.addEventListener('visibilitychange', onVis);
  render();
  return () => { active = false; stop(); pop.remove(); document.removeEventListener('visibilitychange', onVis); };
}
