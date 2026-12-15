/**
 * App shell: header (logo, menu, sound, language, help), slide-in menu,
 * offline banner, and the <main> outlet screens render into.
 */
import { el, clear, cssUrl } from './ui.js';
import { t, getLang, setLang, onLangChange } from './i18n/index.js';
import { isSoundOn, setSound, onSoundChange, stopSpeaking } from './audio.js';
import { session } from './session.js';
import { whatsappLink, DEMO_MODE, STAGE } from './config.js';
import { navigate, resolve } from './router.js';
import { syncMusic, isMusicOn, setMusic, onMusicChange } from './music.js';

let outlet;
let header;
let menu;
/** Set by the menu's language buttons: the page re-renders in the new language but the menu stays open. */
let keepMenuFor = null;

export function getOutlet() { return outlet; }

export function mountShell(root) {
  clear(root);
  header = el('header.app-header');
  menu = el('nav#app-menu.app-menu', { 'aria-label': t('nav.menu'), hidden: true });
  outlet = el('main#main.app-main', { tabindex: '-1' });
  const banner = el('div.net-banner', { role: 'status', hidden: navigator.onLine });
  banner.textContent = t('app.offline');
  window.addEventListener('offline', () => { banner.hidden = false; banner.textContent = t('app.offline'); });
  window.addEventListener('online', () => {
    banner.textContent = t('app.backOnline');
    setTimeout(() => { banner.hidden = true; }, 2500);
  });
  const stage = STAGE ? el('div.stage-banner', { role: 'note' }, t('app.stageBanner')) : null;
  if (session.app.classic) {
    // Original Grammar Hub look: photo background, always-open side menu on wide screens.
    document.body.classList.add('gh-classic');
    document.body.style.setProperty('--gh-bg', cssUrl(session.app.classic.background));
  }
  // Grammar Hub on wide screens: a button beside the side menu closes and opens it (remembered).
  let collapseBtn = null;
  if (session.app.classic) {
    const KEY = `${session.app.id}:menuCollapsed`;
    const setCollapsed = (on) => {
      document.body.classList.toggle('gh-collapsed', on);
      collapseBtn.setAttribute('aria-expanded', String(!on));
      collapseBtn.setAttribute('aria-label', on ? 'Open menu' : 'Close menu');
      collapseBtn.textContent = on ? '☰' : '◀';
      try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* private mode */ }
    };
    collapseBtn = el('button.gh-collapse', { type: 'button', 'aria-controls': 'app-menu',
      onclick: () => setCollapsed(!document.body.classList.contains('gh-collapsed')) });
    let saved = false; try { saved = localStorage.getItem(KEY) === '1'; } catch { /* private mode */ }
    setCollapsed(saved);
  }
  root.append(...[header, banner, stage, DEMO_MODE ? el('div.demo-banner', { role: 'note' }, t('app.demoBanner')) : null, menu, collapseBtn, outlet].filter(Boolean));
  renderHeader();
  onLangChange(() => { renderHeader(); resolve(); });
  onSoundChange(renderHeader);
  onMusicChange(renderHeader);
}

export function renderHeader() {
  const app = session.app;
  syncMusic(); // header redraws on sign-in/out and sound changes – the music follows them
  const signedIn = !!session.user;
  if (app.classic) {
    // Only the ☰ button (shown on phones); the side menu holds everything else.
    clear(header).append(el('button.icon-btn.menu-toggle.gh-toggle', { 'aria-label': t('nav.menu'), 'aria-controls': 'app-menu', 'aria-expanded': 'false', onclick: toggleMenu }, '☰'));
    renderMenu();
    return;
  }
  clear(header).append(
    signedIn
      ? el('button.icon-btn.menu-toggle', { 'aria-label': t('nav.menu'), 'aria-controls': 'app-menu', 'aria-expanded': 'false', onclick: toggleMenu }, '☰')
      : el('span.icon-spacer'),
    el('a.logo', { href: signedIn ? '#/home' : '#/login', 'aria-label': app.name },
      el('img', { src: `./icons/${app.id}-192.png`, alt: '', width: 36, height: 36 }),
      el('span.logo-text', app.name)),
    el('div.header-actions', {},
      // Kiddora (has music): the button is for the song only. Other apps: all sound.
      app.kids
        ? el('button.icon-btn', {
          'aria-label': isMusicOn() ? t('nav.musicOff') : t('nav.musicOn'),
          'aria-pressed': String(isMusicOn()),
          title: isMusicOn() ? t('nav.musicOff') : t('nav.musicOn'),
          onclick: () => setMusic(!isMusicOn()),
        }, isMusicOn() ? '🔊' : '🔇')
        : el('button.icon-btn', {
          'aria-label': isSoundOn() ? t('nav.soundOff') : t('nav.soundOn'),
          'aria-pressed': String(isSoundOn()),
          title: isSoundOn() ? t('nav.soundOff') : t('nav.soundOn'),
          onclick: () => setSound(!isSoundOn()),
        }, isSoundOn() ? '🔊' : '🔇'),
      app.bilingual
        ? el('button.icon-btn.lang-btn', {
          'aria-label': `${getLang() === 'en' ? 'BM' : 'EN'} – ${t('nav.language')}`,
          title: t('nav.language'),
          onclick: () => setLang(getLang() === 'en' ? 'ms' : 'en'),
        }, getLang() === 'en' ? 'BM' : 'EN')
        : null,
      el('a.icon-btn', { href: '#/help', 'aria-label': t('nav.help'), title: t('nav.help') }, '?')),
  );
  renderMenu();
}

function renderMenu() {
  if (session.app.classic) { renderClassicMenu(); return; }
  if (session.app.mascotFly) { renderArtMenu(); return; }
  const items = [
    ['🏠', 'nav.home', '#/home'],
    session.app.start ? null : ['👧', 'nav.profiles', '#/profiles'],
    session.app.start ? null : ['🏆', 'nav.scores', '#/scores'],
    ['📲', 'nav.install', '#/install'],
    ['🔑', 'nav.password', '#/password'],
    session.role === 'admin' ? ['🛡️', 'nav.admin', '#/admin'] : null,
  ].filter(Boolean);
  clear(menu).append(
    el('div.menu-head', {},
      el('strong', session.user?.email || ''),
      el('button.icon-btn', { 'aria-label': t('nav.close'), onclick: closeMenu }, '✕')),
    el('ul', {}, items.map(([icon, key, href]) => el('li', el('a.menu-item', { href, onclick: closeMenu },
      el('span', { 'aria-hidden': 'true' }, icon), t(key))))),
    el('ul', {},
      el('li', el('a.menu-item', { href: whatsappLink(`Hi ${session.app.name}`), target: '_blank', rel: 'noopener' },
        el('span', { 'aria-hidden': 'true' }, '💬'), t('nav.whatsapp'))),
      el('li', el('button.menu-item', { onclick: logout }, el('span', { 'aria-hidden': 'true' }, '🚪'), t('nav.logout')))),
  );
}

/** Kids menu (apps with `mascotFly`): round logo, name, language switch, big coloured buttons; WhatsApp + Logout at the bottom. */
function renderArtMenu() {
  const app = session.app;
  const ic = (ch) => el('span.km-icon', { 'aria-hidden': 'true' }, ch);
  const link = (ch, key, href) => el('li', el('a.km-item', { href, onclick: closeMenu, 'data-route': href }, ic(ch), el('span', t(key))));
  const pill = (code, label) => el(`button.km-pill${getLang() === code ? '.on' : ''}`, {
    type: 'button', lang: code, 'aria-pressed': String(getLang() === code),
    onclick: () => {
      keepMenuFor = code;
      setTimeout(() => { keepMenuFor = null; }, 1500);
      setLang(code);
      menu.querySelector(`.km-pill[lang="${code}"]`)?.focus();
    },
  }, label);
  clear(menu).append(
    el('button.km-close', { type: 'button', 'aria-label': t('nav.close'), onclick: closeMenu }, '✕'),
    el('div.km-brand', {},
      el('img.km-logo', { src: app.home?.logo || `./icons/${app.id}-192.png`, alt: '', width: 128, height: 128, draggable: 'false' }),
      el('strong.km-name', app.name),
      el('span.km-sub', t('nav.kidsApp'))),
    app.bilingual ? el('div.km-lang', { role: 'group', 'aria-label': 'Language / Bahasa' },
      el('span.km-lang-label', el('span', { 'aria-hidden': 'true' }, '🌐 '), 'Language / Bahasa'),
      el('div.km-pills', {}, pill('en', 'English'), pill('ms', 'Melayu'))) : null,
    el('ul.km-list', {},
      link('📚', 'nav.home', '#/home'),
      link('👤', 'nav.profiles', '#/profiles'),
      link('🏆', 'nav.scores', '#/scores'),
      link('📲', 'nav.installLong', '#/install'),
      link('🔑', 'nav.password', '#/password'),
      session.role === 'admin' ? link('🛡️', 'nav.admin', '#/admin') : null),
    el('ul.km-list.km-bottom', {},
      el('li', el('a.km-item.wa', { href: whatsappLink(`Hi ${app.name}`), target: '_blank', rel: 'noopener' }, ic('💬'), el('span', 'WhatsApp'))),
      el('li', el('button.km-item.out', { type: 'button', onclick: logout }, ic('🚪'), el('span', t('nav.logoutShort'))))),
  );
  if (!menu.hidden) markActive();
}

/** Original Grammar Hub side menu: bouncing round logo, name, subtitle, then the pages (once signed in). */
function renderClassicMenu() {
  const app = session.app;
  const c = app.classic;
  const item = (icon, label, href, extra = {}) => el('li', el(`a.nav-item${extra.cls || ''}`, {
    href, 'data-route': extra.external ? null : href, onclick: closeMenu,
    ...(extra.external ? { target: '_blank', rel: 'noopener' } : {}),
    style: extra.bg ? { backgroundColor: extra.bg, color: 'white' } : {},
  }, el('span', { 'aria-hidden': 'true' }, icon), label));
  clear(menu).append(
    el('div.sidebar-logo', {}, el('img', { src: c.logo, alt: `${app.name} Logo` })),
    el('div.sidebar-title', app.name),
    el('div.sidebar-subtitle', c.subtitle),
    session.user ? el('ul.nav-menu', {},
      item('📚', 'Home', '#/home'),
      item('👤', 'Profiles', '#/profiles'),
      item('🏆', 'Scores', '#/scores'),
      (c.links || []).map(([icon, label, href, bg]) => item(icon, label, href, { external: true, bg })),
      item('📱', 'Add this app to home screen', '#/install', { bg: '#191970' }),
      item('🔑', t('nav.password'), '#/password'),
      session.role === 'admin' ? item('🛡️', t('nav.admin'), '#/admin') : null,
      item('💬', 'WhatsApp', whatsappLink(`Hi ${app.name}`), { external: true, cls: '.whatsapp-btn' }),
      el('li', el('button.nav-item.logout-btn', { type: 'button', onclick: logout }, el('span', { 'aria-hidden': 'true' }, '🚪'), 'Logout')))  : [],
  );
  markActive();
}

/** Mark the menu item for the current page. */
function markActive() {
  const here = location.hash.split('?')[0] || '#/home';
  menu.querySelectorAll('[data-route]').forEach((a) => {
    const on = here === a.dataset.route || (a.dataset.route === '#/home' && /^#\/(m|play)\//.test(here));
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

function toggleMenu() { if (menu.hidden) openMenu(); else closeMenu(); }
function openMenu() {
  menu.hidden = false;
  markActive();
  header.querySelector('.menu-toggle')?.setAttribute('aria-expanded', 'true');
  menu.querySelector('a, button')?.focus();
  document.addEventListener('keydown', escClose);
}
export function closeMenu() {
  if (!menu || menu.hidden) return;
  menu.hidden = true;
  header.querySelector('.menu-toggle')?.setAttribute('aria-expanded', 'false');
  document.removeEventListener('keydown', escClose);
}
function escClose(e) { if (e.key === 'Escape') { closeMenu(); header.querySelector('.menu-toggle')?.focus(); } }

async function logout() {
  closeMenu();
  stopSpeaking();
  await session.backend.signOut();
  navigate('/login');
}

/** Render a screen node into the outlet and move focus to its heading. */
export function show(node) {
  stopSpeaking();
  const keep = keepMenuFor;
  keepMenuFor = null;
  if (!keep) closeMenu();
  clear(outlet).append(node);
  if (session.app.classic) markActive(); // the side menu stays open on wide screens
  window.scrollTo(0, 0);
  if (keep && !menu.hidden) menu.querySelector(`.km-pill[lang="${keep}"]`)?.focus();
  else (outlet.querySelector('h1') || outlet).focus({ preventScroll: true });
}
