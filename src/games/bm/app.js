/**
 * Bijak Math engine: the whole original app (bijakdigital21-lang.github.io/bijakmath), screen by screen:
 * Who is Learning? -> Tahun 1–6 -> topics -> how many questions -> quiz -> result, plus the
 * account page and the score records. Same 67 topics, 1,655 questions (BM + English), sounds and look.
 *
 * Differences from the original, all on the owner's request: login is our own (email + password,
 * admin-approved emails; see the app config), and learners and scores are kept in our database
 * (users/{uid}/profiles, …/attempts), so they follow the account to any device.
 */
import { data, questionsFor } from './questions.js';
import { el, clear, cssUrl } from '../../core/ui.js';
import { session, loadProfiles, saveProfile, setActiveProfile } from '../../core/session.js';
import { store } from '../../core/storage.js';
import { buildAttempt } from '../../core/scoring.js';
import { navigate } from '../../core/router.js';
import { T, lang, setLang, frame, LOGO, playClickSound, playCorrectSound, playWrongSound } from './common.js';
import { visual } from './visuals.js';
import { answerArea, answerText } from './answers.js';

const COUNTS = [5, 10, 15, 20];

const topicName = (year, id, l = lang()) => {
  const tp = data.years[year]?.topics.find((x) => x.id === id);
  return tp ? (l === 'ms' ? tp.nameMs : tp.nameEn) : id;
};

// Where the learner is. The shared app redraws the page when the language changes, so this lives
// outside start(): the redraw comes back to the same screen (even mid-quiz) instead of the topics.
let saved = null;

export default function start(root) {
  document.body.style.setProperty('--bm-bg', cssUrl('images/bijakmath/background.webp'));
  setLang(lang());

  // Remembered on this device: the active learner (core) and their Tahun.
  const yearKey = () => `bm-year:${session.user?.uid}`;
  let activeYear = Number(store.get(yearKey())) || 0;
  const resume = saved?.uid === session.user?.uid ? saved : null;
  let current = 'profiles';
  let quiz = resume?.quiz || null; // { topicId, list, idx, score, answered, startedAt, lang }
  let lastResult = resume?.lastResult || null;

  const menuItems = () => [
    { key: 'nav_home', onClick: () => go('home'), active: current === 'home' },
    { key: 'nav_profile', onClick: () => go('account'), active: current === 'account' },
    { key: 'nav_scores', onClick: () => go('scores'), active: current === 'scores' },
    { label: `🌐 ${T('lang_other')}`, cls: 'lang-btn', onClick: () => { setLang(lang() === 'ms' ? 'en' : 'ms'); go(current === 'quiz' ? 'quiz' : current, true); } },
    { key: 'nav_logout', cls: 'logout-btn', onClick: logout },
  ];

  function render(...content) {
    const f = frame({ menu: menuItems() }, el('div.bm-card', {}, ...content));
    clear(root).append(f.root);
    window.scrollTo(0, 0);
  }

  async function logout() {
    saved = null;
    try {
      await session.backend.signOut();
      alert(T('logged_out'));
    } catch (e) { alert(String(e.message || e)); }
    navigate('/login');
  }

  /** Show a screen. `keep` re-renders the same screen (e.g. after a language change). */
  function go(name, keep = false) {
    if (name === 'home' && !session.profile) name = 'profiles';
    if (name === 'home' && !activeYear) name = 'year';
    current = name;
    saved = { uid: session.user?.uid, current, quiz, lastResult };
    ({ profiles: renderProfiles, year: renderYear, home: renderHome, count: renderCount, account: renderAccount, scores: renderScores, quiz: renderQuiz, result: renderResult })[name]();
  }

  /* ---------- Who is Learning? ---------- */
  function renderProfiles() {
    const list = el('div.bm-profile-list-box');
    const fill = () => {
      clear(list);
      const profiles = session.profiles || [];
      if (!profiles.length) list.append(el('p', { style: { color: '#777' } }, T('no_profiles')));
      profiles.forEach((p) => list.append(el('button.bm-action-btn', { type: 'button', onclick: () => { playClickSound(); pick(p); } }, `👤 ${p.name}`)));
    };
    const input = el('input.form-input', { type: 'text', placeholder: T('prof_placeholder'), maxlength: 20, 'aria-label': T('prof_placeholder') });
    const add = async () => {
      const name = input.value.trim();
      if (!name) { alert(T('prof_need_name')); return; }
      try {
        const p = await saveProfile({ name, avatar: '👤', level: activeYear || 1 });
        input.value = '';
        pick(p);
      } catch (e) { alert(String(e.message || e)); }
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
    fill();
    render(
      el('h2', {}, T('prof_title')),
      el('p', { style: { color: '#666', marginTop: '5px' } }, T('prof_desc')),
      list,
      el('div', { style: { marginTop: '20px', borderTop: '2px dashed #DDD', paddingTop: '15px' } },
        el('h3', {}, T('prof_add_title')),
        el('div.input-group', {}, input),
        el('button.bm-action-btn', { type: 'button', onclick: () => { playClickSound(); add(); } }, T('prof_add_btn'))),
    );
    // Learners added on another device show up once the list is refreshed.
    loadProfiles().then(() => { if (current === 'profiles' && list.isConnected) fill(); }).catch(() => {});
  }

  function pick(p) {
    setActiveProfile(p);
    activeYear = 0;
    go('year');
  }

  /** A tile's inside: the emoji at the end of a label becomes a big icon on top. */
  function tile(label, num) {
    const m = label.match(/^(.*?)\s*(\p{Extended_Pictographic}\uFE0F?)\s*$/u);
    const text = m ? m[1] : label; const icon = m ? m[2] : '';
    return [
      num ? el('span.bm-tile-num', {}, String(num)) : el('span.bm-tile-icon', { 'aria-hidden': 'true' }, icon),
      el('span.bm-tile-label', {}, num ? `${text.replace(/\s*\d+$/, '')}` : text),
      num && icon ? el('span.bm-tile-badge', { 'aria-hidden': 'true' }, icon) : null,
    ];
  }

  /* ---------- Tahun 1–6 ---------- */
  function renderYear() {
    render(
      el('h2', {}, T('year_title')),
      el('p', { style: { color: '#666', marginTop: '5px' } }, T('year_desc')),
      el('div.bm-year-grid', {}, [1, 2, 3, 4, 5, 6].map((y) => el('button.bm-year-btn', {
        type: 'button',
        onclick: () => {
          playClickSound();
          activeYear = y;
          store.set(yearKey(), y);
          go('home');
        },
      }, tile(T(`year_${y}`), y)))),
      el('br'),
      el('button.bm-action-btn.home-btn', { type: 'button', onclick: () => { playClickSound(); go('profiles'); } }, T('switch_prof_btn')),
    );
  }

  /* ---------- Home: topics for the chosen Tahun ---------- */
  function renderHome() {
    const yearLabel = `${T('year')} ${activeYear}`;
    render(
      el('div.bm-home-header', {},
        el('img.bm-home-app-logo', { src: LOGO, alt: 'Logo' }),
        el('h2.bm-home-intro-title', {}, `${T('hi')} ${session.profile?.name || T('pupil')}! 👋`),
        el('div.bm-active-profile-badge', {},
          el('span', {}, `${T('badge_profile')}: `, el('strong', { style: { color: 'var(--primary-blue)' } }, session.profile?.name || '-')),
          el('span', {}, '|'),
          el('span', {}, `${T('badge_level')}: `, el('strong', { style: { color: 'var(--primary-red)' } }, yearLabel)),
          el('button.bm-switch-profile-btn', { type: 'button', onclick: () => { playClickSound(); go('year'); } }, T('switch_year_btn'))),
        el('p.bm-home-intro-subtitle', {}, T('home_subtitle'))),
      el('div.bm-topic-grid', {}, data.years[activeYear].topics.map((tp) => el('button.bm-topic-btn', {
        type: 'button',
        onclick: () => {
          playClickSound();
          quiz = { topicId: tp.id };
          go('count');
        },
      }, tile(lang() === 'ms' ? tp.nameMs : tp.nameEn)))),
    );
  }

  /* ---------- How many questions? ---------- */
  function renderCount() {
    render(
      el('h2', { style: { color: 'var(--primary-red)', fontFamily: "'Fredoka One', cursive", fontWeight: 400 } }, T('count_title')),
      el('p', { style: { color: '#666', marginTop: '5px' } }, T('count_desc')),
      el('div.bm-question-count-grid', {}, COUNTS.map((n) => el('button.bm-count-btn', {
        type: 'button',
        onclick: () => {
          playClickSound();
          const list = questionsFor(quiz.topicId, n, lang());
          quiz = { topicId: quiz.topicId, list, idx: 0, score: 0, answered: null, startedAt: Date.now(), lang: lang() };
          go('quiz');
        },
      }, `${n} `, el('span', {}, T('questions_lbl'))))),
      el('br'),
      el('button.bm-action-btn.home-btn', { type: 'button', onclick: () => { playClickSound(); go('home'); } }, T('back_home_btn')),
    );
  }

  /* ---------- Quiz ---------- */
  function renderQuiz() {
    const q = quiz.list[quiz.idx];
    const next = el('button.bm-action-btn', {
      type: 'button',
      style: { display: quiz.answered == null ? 'none' : 'inline-block' },
      onclick: () => {
        playClickSound();
        quiz.idx++;
        quiz.answered = null;
        if (quiz.idx < quiz.list.length) renderQuiz(); else finishQuiz();
      },
    }, el('span', {}, T('next_q_btn')), ' ➔');
    const scoreNode = el('span', {}, String(quiz.score));
    const feedback = el('div.bm-feedback', { role: 'status' });
    const howBox = el('div.bm-how', { hidden: true });
    const showFeedback = () => {
      const { ok } = quiz.answered;
      feedback.className = `bm-feedback ${ok ? 'ok' : 'no'}`;
      clear(feedback).append(ok ? T('correct_msg') : el('span', {}, `❌ ${T('wrong_msg')} `, el('strong', {}, answerText(q))));
      next.style.display = 'inline-block';
    };
    /** After answering (right or wrong): the working steps, and the card drops the keypad etc. */
    const showHow = () => {
      card()?.classList.add('bm-answered');
      if (!q.how?.length) return;
      // The right / wrong line sits on top of the steps, in one box.
      if (feedback.textContent) { howBox.classList.add(quiz.answered.ok ? 'ok' : 'no'); howBox.append(feedback); }
      howBox.append(el('div.bm-how-title', {}, T('how_title')), el('ol', {}, q.how.map((step) => el('li', {}, step))));
      howBox.hidden = false;
      requestAnimationFrame(() => next.scrollIntoView?.({ block: 'nearest' }));
    };
    const card = () => howBox.closest('.bm-card');
    /** Every answer type ends here once: right or wrong, sound, score. */
    const done = (ok, extra = {}) => {
      if (quiz.answered != null) return;
      quiz.answered = { ok, ...extra };
      if (ok) { quiz.score++; scoreNode.textContent = String(quiz.score); playCorrectSound(); } else playWrongSound();
      area.lock?.();
      if (q.type !== 'mc') showFeedback();
      else next.style.display = 'inline-block';
      showHow();
    };
    const area = answerArea(q, done);
    render(
      el('div.bm-quiz-header', {},
        el('span', {}, topicName(activeYear, quiz.topicId)),
        el('span', {}, el('span', {}, T('quiz_q_label')), `: ${quiz.idx + 1}/${quiz.list.length}`),
        el('span', {}, el('span', {}, T('quiz_score_label')), ': ', scoreNode)),
      el('div.bm-question-box', { 'aria-live': 'polite' }, q.text ?? q.q),
      q.visual ? visual(q.visual) : null,
      area.node,
      feedback,
      howBox,
      el('div.bm-quiz-action-container', {},
        next,
        el('button.bm-action-btn.home-btn', {
          type: 'button',
          onclick: () => { playClickSound(); if (confirm(T('quit_confirm'))) go('home'); },
        }, T('menu_btn'))),
    );
    if (quiz.answered != null) { area.lock?.(quiz.answered); if (q.type !== 'mc') showFeedback(); else next.style.display = 'inline-block'; showHow(); }
  }

  async function finishQuiz() {
    const total = quiz.list.length;
    const percentage = Math.round((quiz.score / total) * 100);
    const now = new Date();
    lastResult = { percentage, timeStr: `${now.toLocaleDateString()} ${now.toLocaleTimeString()}` };
    const p = session.profile;
    if (p && session.user) {
      const attempt = {
        ...buildAttempt({
          profileId: p.id, app: 'bijakmath', module: quiz.topicId, activity: 'quiz',
          title: `[${T('year')} ${activeYear}] ${topicName(activeYear, quiz.topicId)}`,
          correct: quiz.score, total, startedAt: quiz.startedAt, endedAt: now.getTime(), lang: quiz.lang,
        }),
        year: activeYear,
      };
      try { await session.backend.addAttempt(session.user.uid, p.id, attempt); } catch (e) { console.warn(e); }
    }
    go('result');
  }

  /* ---------- Result ---------- */
  function renderResult() {
    const { percentage, timeStr } = lastResult;
    const fb = percentage === 100 ? 'fb_100' : percentage >= 80 ? 'fb_80' : percentage >= 50 ? 'fb_50' : 'fb_0';
    render(
      el('h2', {}, T('res_title')),
      el('p', {}, T('res_desc')),
      el('div.bm-result-score', {}, `${percentage}%`),
      el('div.bm-completion-time', {}, `📅 ${T('res_date')}: ${timeStr}`),
      el('p', { style: { fontWeight: 700, color: '#555' } }, T(fb)),
      el('br'),
      el('button.bm-action-btn.home-btn', { type: 'button', onclick: () => { playClickSound(); go('home'); } }, T('res_menu_btn')),
    );
  }

  /* ---------- Account & learner ---------- */
  function renderAccount() {
    render(
      el('h2', {}, T('acc_title')),
      el('div.bm-profile-card-details', {},
        el('p', {}, el('strong', {}, T('acc_email')), ' ', el('span', { style: { color: 'var(--primary-blue)' } }, session.user?.email || '-')),
        el('p', {}, el('strong', {}, T('acc_active_prof')), ' ', el('span', { style: { color: 'var(--primary-red)', fontWeight: 'bold' } }, session.profile?.name || '-')),
        el('p', {}, el('strong', {}, T('acc_active_year')), ' ', el('span', { style: { color: '#2E7D32', fontWeight: 'bold' } }, activeYear ? `${T('year')} ${activeYear}` : '-'))),
      el('button.bm-action-btn', {
        type: 'button', style: { width: '100%', margin: '0 0 15px' },
        onclick: () => { playClickSound(); go('profiles'); },
      }, T('acc_switch_btn')),
      el('button.bm-action-btn.home-btn', { type: 'button', style: { width: '100%', margin: '0' }, onclick: () => { playClickSound(); go('home'); } }, T('back_home_btn')),
    );
  }

  /* ---------- Score records ---------- */
  function renderScores() {
    const tbody = el('tbody', {}, el('tr', {}, el('td', { colspan: 4 }, T('scores_loading'))));
    const p = session.profile;
    const row = (text, color = '#777') => el('tr', {}, el('td', { colspan: 4, style: { color, padding: '20px' } }, text));
    const load = async () => {
      if (!p || !session.user) { clear(tbody).append(row(T('scores_none'))); return; }
      try {
        const rows = (await session.backend.listAttempts(session.user.uid, p.id)).filter((r) => r.app === 'bijakmath');
        clear(tbody);
        if (!rows.length) { tbody.append(row(T('scores_none'))); return; }
        rows.forEach((r, i) => {
          const d = new Date(r.timestamp);
          const name = r.year ? `[${T('year')} ${r.year}] ${topicName(r.year, r.module)}` : r.title;
          tbody.append(el('tr', {},
            el('td', { style: { fontWeight: 700 } }, `#${rows.length - i}`),
            el('td', { style: { fontWeight: 700 } }, name),
            el('td', { style: { fontWeight: 700, color: 'var(--primary-blue)' } }, `${r.score}%`),
            el('td', { style: { fontSize: '0.8rem', color: '#555' } }, `${d.toLocaleDateString()} ${d.toLocaleTimeString()}`)));
        });
      } catch (e) {
        console.warn(e);
        clear(tbody).append(row(T('scores_error'), 'red'));
      }
    };
    render(
      el('h2', { style: { color: '#333' } }, T('scores_title')),
      el('p', { style: { color: '#666', marginTop: '5px' } }, T('scores_desc')),
      el('div.bm-table-container', {}, el('table.bm-record-table', {},
        el('thead', {}, el('tr', {}, ['th_no', 'th_topic', 'th_score', 'th_date'].map((k) => el('th', {}, T(k))))),
        tbody)),
      el('br'),
      el('button.bm-action-btn.home-btn', { type: 'button', onclick: () => { playClickSound(); go('home'); } }, T('back_home_btn')),
      el('button.bm-action-btn.clear-btn', {
        type: 'button',
        onclick: async () => {
          playClickSound();
          if (!p || !confirm(T('clear_confirm', { name: p.name }))) return;
          try { await session.backend.clearAttempts(session.user.uid, p.id); } catch (e) { alert(String(e.message || e)); }
          clear(tbody).append(row(T('scores_none')));
        },
      }, T('clear_history_btn')),
    );
    load();
  }

  // Start: straight to the topics when this device remembers the learner and Tahun.
  if (resume?.current && (resume.current !== 'quiz' || quiz?.list) && (resume.current !== 'result' || lastResult)) { current = resume.current; go(resume.current, true); return; }
  go(session.profile ? (activeYear ? 'home' : 'year') : 'profiles');
}
