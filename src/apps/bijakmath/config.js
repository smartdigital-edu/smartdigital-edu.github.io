/**
 * Bijak Math app: KSSR maths practice for Tahun 1–6, a copy of the original site
 * (bijakdigital21-lang.github.io/bijakmath). Same Firebase project and allowlist as Kiddora,
 * Grammar Hub and Kiddy Reads, so the same account logs in. After login the app opens its
 * own screens (learners, Tahun, topics, quiz, scores): see src/games/bm/app.js.
 */
import '@fontsource/quicksand/500.css';
import '@fontsource/quicksand/700.css';
import '@fontsource/fredoka-one/400.css';
import '../../games/bm/bm.css';
import { el, cssUrl } from '../../core/ui.js';
import { session, authErrorKey } from '../../core/session.js';
import { whatsappLink } from '../../core/config.js';
import { t } from '../../core/i18n/index.js';
import { T, lang, setLang, frame, playClickSound, LOGO } from '../../games/bm/common.js';

/** The original login card, with email + password instead of the Google button. */
function loginScreen({ email, pass, msg, setMsg, onsubmit }) {
  document.body.style.setProperty('--bm-bg', cssUrl('images/bijakmath/background.webp'));
  setLang(lang());
  email.className = 'form-input'; email.placeholder = 'example@email.com';
  pass.className = 'form-input'; pass.placeholder = '••••••••';
  msg.className = 'bm-form-msg';
  // Keep the shared login's messages but in this card's style.
  const keepStyle = new MutationObserver(() => { if (!msg.className.startsWith('bm-form-msg')) msg.className = `bm-form-msg ${msg.className.includes('success') ? 'success' : ''}`; });
  keepStyle.observe(msg, { attributes: true, attributeFilter: ['class'] });
  const forgot = el('button.bm-link-btn', {
    type: 'button',
    onclick: async () => {
      playClickSound();
      if (!email.value.includes('@')) { setMsg(t('login.needEmail')); email.focus(); return; }
      try {
        await session.backend.resetPassword(email.value);
        setMsg(t('login.resetSent', { email: email.value }), 'success');
      } catch (err) { setMsg(t(authErrorKey(err))); }
    },
  }, T('login_forgot'));
  const card = el('form.bm-card', { novalidate: true, onsubmit: (e) => { playClickSound(); onsubmit(e); } },
    el('img.bm-login-logo', { src: LOGO, alt: '' }),
    el('h1.bm-login-title', { tabindex: '-1' }, 'Minda Math'),
    el('h2', {}, T('login_welcome')),
    el('p', { style: { marginTop: '5px', color: '#666', marginBottom: '10px' } }, T('login_desc')),
    el('div.input-group', {}, el('label', { for: 'email' }, T('login_email')), email),
    el('div.input-group', {}, el('label', { for: 'password' }, T('login_pass')), pass),
    msg,
    el('button.bm-action-btn.login-btn', { type: 'submit' }, T('login_btn')),
    forgot,
    el('div.bm-login-contact', {},
      el('a.bm-action-btn.whatsapp-btn', { href: whatsappLink('Hi Minda Math, I need access.'), target: '_blank', rel: 'noopener' }, `💬 ${T('login_contact')}`)));
  return el('section.screen.auth.bm-login', {}, frame({}, card).root);
}

export default {
  id: 'bijakmath',
  name: 'Minda Math',
  heroEmoji: '🦁',
  logo: 'images/bijakmath/logo.webp',
  loginScreen,
  start: '/play/bm/app',
  levels: [],
  avatars: [],
  modules: [
    {
      id: 'bm', title: 'Minda Math', emoji: '🤖', color: '#FFC107', direct: 'app',
      activities: [{ id: 'app', title: 'Minda Math', emoji: '🤖', engine: 'bijakmath', build: () => ({}) }],
    },
  ],
};
