/** Home, module menu, play, results, scores, install and help screens. */
import { el, button, screen, loader, stars, confetti, confirmDialog, toast, clear, preloadImages, animate, avatarNode, avatarText } from '../ui.js';
import { t, tx, getLang } from '../i18n/index.js';
import { speak, sfx, isSoundOn } from '../audio.js';
import { session, setActiveProfile } from '../session.js';
import { navigate } from '../router.js';
import { show } from '../shell.js';
import { percent, starsFor, buildAttempt, formatDuration } from '../scoring.js';
import { loadEngine } from '../../games/index.js';
import { canPrompt, promptInstall, isIOS, isStandalone, onInstallAvailable } from '../install.js';
import { whatsappLink } from '../config.js';
import { historyScreen } from './history.js';

const findModule = (id) => session.app.modules.find((m) => m.id === id);

/* ---------------- home ---------------- */
export function homeScreen() {
  const p = session.profile;
  const app = session.app;
  if (app.home) return designedHome(app, p);
  if (app.classic) return classicHome(app, p);
  show(el('section.screen.home', {},
    el('div.home-hello', {},
      el('span.avatar.big', { 'aria-hidden': 'true' }, avatarNode(p.avatar)),
      el('div', {},
        el('h1', { tabindex: '-1' }, t('home.hello', { name: p.name })),
        el('p.muted', t('home.pick'))),
      el('a.btn.secondary.small', { href: '#/profiles' }, el('span.btn-icon', { 'aria-hidden': 'true' }, '🔄'), t('profiles.switch'))),
    el('ul.module-grid', {}, app.modules.map((m) => el('li', {}, moduleTile(m, app)))),
    (app.decor || []).map(decoration)));
}

/** Home with its own design (Kiddora): logo badge, big greeting, picture tiles, corner monsters. */
function designedHome(app, p) {
  const h = app.home;
  show(el('section.screen.home.home-designed', {},
    (h.peek || h.monsters).map((mo) => el(`img.home-monster.${mo.cls || mo.corner}`, { src: mo.src, alt: '', 'aria-hidden': 'true', draggable: 'false' })),
    el('div.home-head', {},
      el('img.home-logo', { src: h.logo, alt: app.name, width: 78, height: 78, draggable: 'false' }),
      el('h1.home-hi', { tabindex: '-1' }, tx(h.hello).replace('{name}', p.name), ' ', el('span.wave', { 'aria-hidden': 'true' }, '👋')),
      el('p.home-pick', tx(h.pick))),
    el('ul.module-grid', {}, app.modules.map((m) => el('li', {}, moduleTile(m, app))))));
}

/** The original Grammar Hub home: logo, greeting, profile badge with Switch, colourful topic buttons. */
function classicHome(app, p) {
  show(el('section.screen.home.gh-home', {},
    el('div.home-header', {},
      el('img.home-app-logo', { src: app.classic.logo, alt: `${app.name} Logo` }),
      el('h1.home-intro-title', { tabindex: '-1' }, `Hi ${p.name}! 👋`),
      el('div.active-profile-badge', {},
        el('span', {}, 'Profile: ', el('strong', { style: { color: '#5E17EB' } }, p.name)),
        el('a.switch-profile-btn', { href: '#/profiles' }, 'Switch 🔄')),
      el('p.home-intro-subtitle', 'Pick a topic below to start learning.')),
    el('div.topic-grid', {}, app.modules.map((m) => el('a.topic-btn', { href: `#/play/${m.id}/${m.direct}` }, tx(m.title))))));
}

let greetedProfile = null;

/** Ignore every click on the page for `ms` (stops a late iPad "ghost" click from opening a tile). */
function swallowClicks(ms) {
  const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
  document.addEventListener('click', stop, true);
  setTimeout(() => document.removeEventListener('click', stop, true), ms);
}

/** A side decoration; one with `greet` says it in a bubble on arrival, and says `tap` (or `greet`) when tapped. */
function decoration(d) {
  const img = el(`img.home-deco.${d.side}`, { src: d.src, alt: '', 'aria-hidden': 'true', draggable: 'false' });
  if (!d.greet) return img;
  const bubble = el(`div.deco-bubble.${d.side}`, { role: 'status', 'aria-live': 'polite' });
  let hideTimer;
  let greetRun = null;
  let revealTimer;
  let revealTimers = [];
  let cancelWait = null;
  let lastGreet = 0;
  const greet = (line = d.greet) => {
    cancelWait?.(); cancelWait = null;
    lastGreet = Date.now();
    if (!img.isConnected || getComputedStyle(img).display === 'none') return; // hidden on small screens
    const text = tx(line.text);
    // Words start blurred and turn sharp as Cici says them.
    const words = text.split(' ').map((w) => el('span.w', w));
    bubble.replaceChildren(...words.flatMap((w, i) => (i ? [' ', w] : [w])));
    bubble.setAttribute('aria-label', text);
    const revealAll = () => words.forEach((w) => w.classList.add('said'));
    const timers = [];
    const follow = (kind) => {
      const times = line.times?.[getLang()];
      // Recorded voice: exact word times. Device voice: an even pace.
      const at = kind === 'audio' && times?.length === words.length ? times : words.map((_, i) => i * 330);
      words.forEach((w, i) => timers.push(setTimeout(() => w.classList.add('said'), Math.max(0, at[i] - 60))));
    };
    if (!isSoundOn()) revealAll();
    bubble.classList.remove('gone');
    bubble.classList.add('on');
    animate(img, 'cici-hop', 300);
    sfx.hello();
    clearTimeout(hideTimer);
    const run = (greetRun = {});
    clearTimeout(revealTimer);
    revealTimers.forEach(clearTimeout);
    revealTimers = timers;
    setTimeout(() => speak(text, { rate: 0.95, pitch: 1.5, audioSrc: line.audio && tx(line.audio), onStart: follow })
      .then((result) => {
        if (run !== greetRun) return;
        if (result === 'blocked') {
          // The browser allows sound only after a tap: show a big "Let's play!" start card;
          // one tap anywhere and Cici speaks straight away.
          bubble.classList.remove('on');
          const card = el('div.tap-start', { role: 'dialog', 'aria-label': t('home.tapStart') },
            el('img.tap-start-cici', { src: d.src, alt: '', draggable: 'false' }),
            el('button.btn.tap-start-btn', { type: 'button' }, el('span.btn-icon', { 'aria-hidden': 'true' }, '▶'), t('home.tapStart')));
          // Close on the finished tap (click), not on touch-down: on iPad the click that follows a
          // touch would otherwise land on the tile underneath and open an activity.
          card.addEventListener('click', (e) => {
            e.preventDefault(); e.stopPropagation();
            card.remove();
            swallowClicks(500); // and ignore any late, stray click
            if (img.isConnected) greet();
          });
          document.body.append(card);
          card.querySelector('button').focus();
          cancelWait = () => card.remove();
          return;
        }
        revealTimer = setTimeout(revealAll, 400);
        hideTimer = setTimeout(() => bubble.classList.add('gone'), 3000);
      }), 550);
  };
  img.addEventListener('click', () => { if (Date.now() - lastGreet > 600) greet(d.tap || d.greet); });
  const who = session.profile?.id ?? session.profile?.name;
  // Greet when a learner was just picked, or on the first home visit of the session
  // (not every time the child comes back from an activity).
  if (session.greetOnHome || greetedProfile !== who) {
    session.greetOnHome = false;
    greetedProfile = who;
    setTimeout(() => greet(), 900); // after the slide-in
  }
  return el('div.deco-wrap', {}, img, bubble);
}

/** Home tile: a picture tile when the module has an image, else the emoji card. */
function moduleTile(m, app) {
  const sub = m.comingSoon ? t('home.comingSoon')
    : m.subtitle ? tx(m.subtitle) : (m.activities.length > 1 ? t('home.activities', { n: m.activities.length }) : '');
  if (m.image) {
    const body = [
      el('img.module-img', { src: m.image, alt: '', decoding: 'async', draggable: 'false' }),
      m.comingSoon ? el('span.soon-ribbon', { 'aria-hidden': 'true' }, t('home.comingSoon')) : null,
      // The picture already shows the English name; show the title in other languages.
      el('span.module-caption', {}, el(`span.module-title${getLang() === 'en' ? '.sr-only' : ''}`, tx(m.title)), sub ? el('span.module-sub', sub) : null),
    ];
    if (m.comingSoon) {
      return el('button.module-card.pic.soon', {
        type: 'button', style: { '--tint': m.tint || m.color }, 'aria-label': `${tx(m.title)}, ${t('home.comingSoon')}`,
        onclick: (e) => { sfx.pop(); animate(e.currentTarget, 'shake', 500); speak(`${tx(m.title)}. ${t('home.comingSoon')}!`); },
      }, ...body);
    }
    return el('a.module-card.pic', {
      style: { '--tint': m.tint || m.color },
      href: m.link || (m.direct ? `#/play/${m.id}/${m.direct}` : `#/m/${m.id}`),
      'aria-label': sub ? `${tx(m.title)}, ${sub}` : tx(m.title),
      onclick: () => { sfx.tap(); if (app.bilingual) speak(tx(m.title)); },
    }, ...body);
  }
  return el('a.module-card', {
    href: m.direct ? `#/play/${m.id}/${m.direct}` : `#/m/${m.id}`,
    style: { '--card': m.color },
    onclick: () => { sfx.tap(); if (app.bilingual) speak(tx(m.title)); },
  },
  el('span.module-emoji', { 'aria-hidden': 'true' }, m.emoji),
  el('span.module-title', tx(m.title)),
  sub ? el('span.module-sub', sub) : null);
}

/* ---------------- module (activity list) ---------------- */
export function moduleScreen({ params }) {
  const m = findModule(params.module);
  if (!m || m.comingSoon) return navigate('/home', { replace: true });
  if (m.page) return designedModule(m);
  show(screen(tx(m.title), { back: '#/home', cls: 'module' },
    el(`ul.activity-grid${m.activities.every((a) => a.image) ? '.pics' : ''}`, {}, m.activities.map((a) => el('li', {},
      el(`a.activity-card${a.image ? '.pic' : ''}`, {
        href: `#/play/${m.id}/${a.id}`,
        style: { '--card': m.color, '--tint': a.tint || m.tint || m.color },
        onclick: () => { sfx.tap(); speak(tx(a.title)); },
      },
      // Picture cards already show the English title; the text stays for screen readers (and shows in BM).
      a.image ? el('img.activity-img', { src: a.image, alt: '', decoding: 'async', draggable: 'false' })
        : el('span.activity-emoji', { 'aria-hidden': 'true' }, a.emoji || m.emoji),
      el(`span.activity-title${a.image && getLang() === 'en' ? '.sr-only' : ''}`, tx(a.title)))))),
    backdrop()));
}

/** Activity page with its own design (e.g. Kiddora ABC): title, subtitle, white picture cards, "Back to Home". */
function designedModule(m) {
  show(el('section.screen.module.module-designed', {},
    (session.app.home?.monsters || []).map((mo) => el(`img.home-monster.${mo.corner}`, { src: mo.src, alt: '', 'aria-hidden': 'true', draggable: 'false' })),
    el('div.md-head', {},
      el('h1.md-title', { tabindex: '-1' }, tx(m.page.title), ' ', el('span.md-emoji', { 'aria-hidden': 'true' }, m.emoji)),
      el('p.md-sub', tx(m.page.sub))),
    el('ul.md-grid', {}, m.activities.map((a) => el('li', {},
      el('a.md-card', {
        href: `#/play/${m.id}/${a.id}`,
        onclick: () => { sfx.tap(); speak(tx(a.title)); },
      },
      el('img.md-img', { src: a.image, alt: '', decoding: 'async', draggable: 'false' }),
      el('span.sr-only', tx(a.title)))))),
    el('div.md-foot', {},
      el('a.md-back', { href: '#/home' }, t('nav.backHome'), ' ', el('span', { 'aria-hidden': 'true' }, '🏠')))));
}

/** The home decorations again, softly blurred behind activity lists and games. */
// Apps with the designed home (Kiddora) show its corner monsters, softly blurred.
const backdrop = () => (session.app.home?.monsters
  ? session.app.home.monsters.map((mo) => el(`img.home-monster.bg.${mo.corner}`, { src: mo.src, alt: '', 'aria-hidden': 'true', draggable: 'false' }))
  : (session.app.decor || []).map((d) => el(`img.home-deco.bg.${d.side}`, { src: d.src, alt: '', 'aria-hidden': 'true', draggable: 'false' })));

/* ---------------- play ---------------- */
let lastResult = null;

export async function playScreen({ params, query }) {
  const m = findModule(params.module);
  const a = m?.comingSoon ? null : m?.activities.find((x) => x.id === params.activity);
  if (!a) return navigate('/home', { replace: true });
  const back = m.direct ? '#/home' : `#/m/${m.id}`;
  const stage = el('div.play-stage');
  const title = tx(a.title);
  show(screen(title, { back, cls: `play.engine-${a.engine}` }, stage, backdrop()));
  stage.append(loader());

  let config;
  let start;
  try {
    const ctx = { lang: getLang(), profile: session.profile, query, module: m, activity: a };
    [config, start] = await Promise.all([a.build(ctx), loadEngine(a.engine)]);
    const imgs = collectImages(config);
    if (imgs.length) await preloadImages(imgs);
  } catch (e) {
    console.error(e);
    clear(stage).append(el('div.card.error-card', {}, el('p', t('error.load')),
      button(t('error.retry'), { onClick: () => playScreen({ params, query }) })));
    return;
  }

  if (session.app.kids) fitToScreen(stage);
  const begin = (cfg) => {
    clear(stage);
    const startedAt = Date.now();
    start(stage, cfg, {
      t, tx, speak, sfx, lang: getLang(), app: session.app,
      title,
      back: back.replace(/^#/, ''),
      kids: !!session.app.kids,
      navigate,
      // showResults: false = save the score but stay on the game's own results screen (Grammar Hub).
      finish: async ({ correct, total, items, save = true, showResults = true }) => {
        const attempt = buildAttempt({
          profileId: session.profile.id, app: session.app.id, module: m.id, activity: a.id,
          title: m.direct ? tx(a.title, 'en') : `${tx(m.title, 'en')} – ${tx(a.title, 'en')}`, correct, total, startedAt,
          engine: a.engine, lang: getLang(), items,
        });
        if (save) {
          try { await session.backend.addAttempt(session.user.uid, session.profile.id, attempt); } catch (e) { console.warn(e); }
        }
        if (!showResults) return;
        lastResult = { ...attempt, displayTitle: title, retry: location.hash, back };
        navigate('/results');
      },
    });
  };

  // Optional "How many questions?" step (Grammar Hub quizzes, spelling).
  if (config.countOptions && !query.n) {
    const available = config.questions?.length ?? Infinity;
    clear(stage).append(el('div.card.count-pick', {},
      el('h2', t('game.howMany')),
      el('div.count-options', {}, config.countOptions.filter((n, i) => i === 0 || n <= available).map((n) => button(String(Math.min(n, available)), {
        variant: 'choice', onClick: () => begin({ ...config, count: n }),
      })))));
    if (session.app.kids) speak(t('game.howMany'));
    return;
  }
  begin({ ...config, count: Number(query.n) || config.count });
}

/**
 * Kiddora on tablets and computers: when a game is taller than the screen, scale it down so it
 * fits without scrolling (never below 60%). Phones keep their normal scrolling layout.
 * Games that convert screen positions into their own drawing positions allow for this scale.
 */
function fitToScreen(stage) {
  let frame = 0;
  const fit = () => {
    frame = 0;
    if (!stage.isConnected) { ro.disconnect(); window.removeEventListener('resize', schedule); return; }
    stage.style.transform = ''; stage.style.marginBottom = '';
    if (innerWidth < 700 || innerHeight < 420) return;
    const h = stage.offsetHeight;
    if (document.scrollingElement.scrollHeight <= innerHeight + 1) return; // already fits
    const box = stage.getBoundingClientRect();
    const top = box.top + scrollY;
    // Space the page keeps below the game (padding, buttons, margins), measured rather than guessed.
    const below = Math.max(0, document.scrollingElement.scrollHeight - (box.bottom + scrollY));
    const room = innerHeight - top - below - 4;
    if (h <= room || room <= 0) return;
    const k = Math.max(0.6, room / h);
    stage.style.transformOrigin = 'top center';
    stage.style.transform = `scale(${k})`;
    stage.style.marginBottom = `${-Math.ceil(h * (1 - k))}px`;
    // Keep that negative margin inside the screen (otherwise it collapses through and the page stays tall).
    if (getComputedStyle(stage.parentElement).display === 'block') stage.parentElement.style.display = 'flow-root';
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(fit); };
  const ro = new ResizeObserver(schedule);
  ro.observe(stage);
  window.addEventListener('resize', schedule);
}

function collectImages(config) {
  const out = new Set();
  JSON.stringify(config, (k, v) => { if (k === 'img' && typeof v === 'string') out.add(v); return v; });
  return [...out];
}

/* ---------------- results ---------------- */
export function resultsScreen() {
  const r = lastResult;
  if (!r) return navigate('/home', { replace: true });
  const pct = percent(r.correct, r.total);
  const n = starsFor(pct);
  const good = pct >= 50;
  show(el('section.screen.results', {},
    el('div.card.results-card', {},
      el('h1', { tabindex: '-1' }, good ? t('results.title') : t('results.titleTry')),
      el('p.results-topic', r.displayTitle),
      stars(n),
      el('p.results-pct', { 'aria-label': `${pct}%` }, `${pct}%`),
      el('p', t('results.correct', { correct: r.correct, total: r.total })),
      el('p.muted', `${new Date(r.timestamp).toLocaleString(getLang() === 'ms' ? 'ms-MY' : 'en-MY')} · ${t('results.time', { time: formatDuration(r.duration) })}`),
      el('div.results-actions', {},
        button(t('results.retry'), { icon: '🔁', variant: 'secondary', onClick: () => { location.hash = r.retry; } }),
        el('a.btn.primary', { href: r.back }, el('span.btn-icon', { 'aria-hidden': 'true' }, '📚'), t('results.back'))))));
  sfx.win();
  confetti({ count: n * 60 });
  if (session.app.kids) speak(good ? t('results.title') : t('results.titleTry'));
}

/* ---------------- scores ---------------- */
export async function scoresScreen({ query }) {
  if (session.app.kids) return historyScreen({ query }); // Kiddora: Quiz Attempt History with comparison
  const pid = query.p || session.profile?.id || session.profiles[0]?.id;
  const profile = session.profiles.find((p) => p.id === pid);
  const select = el('select#score-profile', {
    onchange: (e) => navigate(`/scores?p=${e.target.value}`, { replace: true }),
  }, session.profiles.map((p) => el('option', { value: p.id, selected: p.id === pid }, `${avatarText(p.avatar)} ${p.name}`)));
  const body = el('div.card.scores-card', {}, loader(t('app.loading')));
  const clearBtn = button(t('scores.clear'), {
    variant: 'danger small', icon: '🗑️',
    onClick: async () => {
      if (!profile || !(await confirmDialog(t('scores.confirmClear', { name: profile.name })))) return;
      await session.backend.clearAttempts(session.user.uid, profile.id);
      toast(t('scores.cleared'));
      scoresScreen({ query });
    },
  });
  show(screen(t('scores.title'), { actions: [clearBtn] },
    el('div.row.score-filter', {}, el('label', { for: 'score-profile' }, t('scores.profile')), select),
    body));
  if (!profile) { clear(body).append(el('p.empty', t('profiles.empty'))); return; }
  let rows = [];
  try { rows = await session.backend.listAttempts(session.user.uid, profile.id); } catch (e) { console.warn(e); }
  rows = rows.filter((r) => !r.app || r.app === session.app.id);
  clearBtn.disabled = !rows.length;
  if (!rows.length) { clear(body).append(el('p.empty', t('scores.empty'))); return; }
  const fmt = new Intl.DateTimeFormat(getLang() === 'ms' ? 'ms-MY' : 'en-MY', { dateStyle: 'medium', timeStyle: 'short' });
  clear(body).append(el('div.table-wrap', el('table.scores-table', {},
    el('thead', el('tr', {}, ['scores.no', 'scores.topic', 'scores.score', 'scores.date'].map((k) => el('th', { scope: 'col' }, t(k))))),
    el('tbody', {}, rows.map((r, i) => el('tr', {},
      el('td', String(i + 1)),
      el('td', r.title),
      el('td', el(`span.score-pill.${r.score >= 80 ? 'hi' : r.score >= 50 ? 'mid' : 'lo'}`, `${r.score}%`)),
      el('td', fmt.format(new Date(r.timestamp)), r.pending ? el('small.pending', ` (${t('scores.pending')})`) : null)))))));
}

/* ---------------- install ---------------- */
export function installScreen() {
  const btnWrap = el('div');
  const renderBtn = () => {
    clear(btnWrap);
    if (isStandalone()) btnWrap.append(el('p.form-msg.success', t('install.installed')));
    else if (canPrompt()) btnWrap.append(button(t('install.button'), { icon: '📲', onClick: () => promptInstall().then(renderBtn) }));
  };
  renderBtn();
  onInstallAvailable(renderBtn);
  const step = (n, icon, text) => el('li.install-step', {}, el('span.step-num', { 'aria-hidden': 'true' }, String(n)), el('span.step-icon', { 'aria-hidden': 'true' }, icon), el('span', text));
  const ios = el('div.card', { id: 'ios' },
    el('h2', '🍎 ', t('install.ios')),
    el('ol.install-steps', {},
      step(1, '🧭', t('install.ios1')),
      step(2, el('svg', { html: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="4" y="11" width="16" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/></svg>' }), t('install.ios2')),
      step(3, '➕', t('install.ios3')),
      step(4, '✅', t('install.ios4'))));
  const android = el('div.card', {},
    el('h2', '🤖 ', t('install.android')),
    el('p', t('install.androidSteps')));
  show(screen(t('install.title'), {}, el('p', t('install.intro')), btnWrap, isIOS() ? [ios, android] : [android, ios]));
}

/* ---------------- help ---------------- */
export function helpScreen() {
  show(screen(t('help.title'), { back: session.user ? '#/home' : '#/login' }, el('div.card', {},
    ['help.body1', 'help.body2', 'help.body3', 'help.body4'].map((k) => el('p', t(k))),
    el('a.btn.whatsapp', { href: whatsappLink(`Hi ${session.app.name}`), target: '_blank', rel: 'noopener' },
      el('span.btn-icon', { 'aria-hidden': 'true' }, '💬'), t('nav.whatsapp')))));
}

export { setActiveProfile };
