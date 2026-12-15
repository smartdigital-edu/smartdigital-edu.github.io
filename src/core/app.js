/**
 * Boot sequence: mount shell -> init backend -> listen for auth ->
 * guard routes (login / allowlist / profile) -> render.
 */
import { mountShell, renderHeader, show } from './shell.js';
import { route, setGuard, setNotFound, startRouter, navigate, currentPath, resolve } from './router.js';
import { session, initBackend, establish } from './session.js';
import { t } from './i18n/index.js';
import { el, screen } from './ui.js';
import { registerSW } from './install.js';
import { useGirlEnglishVoice } from './audio.js';
import { loginScreen, passwordScreen, adminScreen, setLoginMessage } from './screens/auth.js';
import { profilesScreen } from './screens/profiles.js';
import { homeScreen, moduleScreen, playScreen, resultsScreen, scoresScreen, installScreen, helpScreen } from './screens/main.js';

const PUBLIC = new Set(['/login', '/help', '/install']);

export async function boot(appConfig) {
  session.app = appConfig;
  document.body.dataset.app = appConfig.id;
  // Kiddora speaks English in the girl voice of Little Money Explorer.
  useGirlEnglishVoice(appConfig.id === 'kiddora');
  mountShell(document.getElementById('app'));
  registerSW();
  await initBackend();

  route('/login', loginScreen);
  route('/help', helpScreen);
  route('/profiles', profilesScreen);
  // Apps with `start` (Kiddy Reads) have no home grid or learner profiles: home opens that page.
  route('/home', appConfig.start ? () => navigate(appConfig.start, { replace: true }) : homeScreen);
  route('/m/:module', moduleScreen);
  route('/play/:module/:activity', playScreen);
  route('/results', resultsScreen);
  route('/scores', scoresScreen);
  route('/install', installScreen);
  route('/password', passwordScreen);
  route('/admin', adminScreen);
  route('/', () => navigate('/home', { replace: true }));
  setNotFound(() => show(screen(t('error.notFound'), {}, el('p', el('a', { href: '#/home' }, t('nav.home'))))));

  setGuard(({ path }) => {
    if (!session.ready) return false;
    if (!session.user) return PUBLIC.has(path) ? true : '/login';
    if (path === '/login') return appConfig.start ? '/home' : '/profiles';
    const needsProfile = !['/profiles', '/help', '/install', '/password', '/admin', '/scores'].includes(path);
    if (needsProfile && !session.profile && !appConfig.start) return '/profiles';
    return true;
  });

  // Until sign-in is known: the logo and "Loading…", never a blank page.
  show(el('section.screen.boot-loading', { 'aria-busy': 'true' },
    el('img.boot-logo', { src: appConfig.home?.logo || `./icons/${appConfig.id}-192.png`, alt: '' }),
    el('p', t('app.loading'))));
  // After a fast start the background check may find the active learner was removed elsewhere.
  session.recheckDone = ({ lostProfile }) => { if (lostProfile && !appConfig.start) navigate('/profiles', { replace: true }); };

  // Ask the browser to keep this app's saved data (the login among it) instead of clearing it
  // when the phone runs low on space. Quietly ignored where not supported.
  navigator.storage?.persist?.().catch(() => {});

  let started = false;
  const onUser = async (user) => {
    let status;
    try { status = await establish(user); } catch (e) {
      console.error(e);
      if (user) {
        // Still logged in, only the internet is slow or off: never ask for the password again,
        // show "try again" (and retry by itself when the connection comes back).
        const retry = () => { window.removeEventListener('online', retry); onUser(user); };
        window.addEventListener('online', retry);
        show(el('section.screen.boot-loading', { role: 'alert' },
          el('img.boot-logo', { src: appConfig.home?.logo || `./icons/${appConfig.id}-192.png`, alt: '' }),
          el('p', t('app.noConnection')),
          el('button.btn.primary', { type: 'button', onclick: retry }, t('app.retry'))));
        return;
      }
      status = 'signed-out';
      setLoginMessage(t('login.network'));
    }
    if (status === 'denied') setLoginMessage(t('login.notAllowed', { email: user.email }));
    if (status === 'signed-out' && session.revoked) { setLoginMessage(t('login.notAllowed', { email: session.revoked })); session.revoked = null; }
    session.ready = true;
    renderHeader();
    if (!started) { started = true; startRouter(); return; }
    if (status === 'ok' && currentPath() === '/login') navigate(appConfig.start ? '/home' : '/profiles');
    else if (status !== 'ok') navigate('/login', { replace: true });
    else resolve();
  };
  session.backend.onAuth(onUser);
}
