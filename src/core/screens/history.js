/**
 * Kiddora scores: "Quiz Attempt History" – one simple table of every finished quiz,
 * newest first, with a comparison against the learner's previous try of the same activity.
 * #/scores?p=<profileId>
 */
import { el, clear, loader, confirmDialog, toast } from '../ui.js';
import { tx, getLang } from '../i18n/index.js';
import { session } from '../session.js';
import { navigate } from '../router.js';
import { show } from '../shell.js';

const T = {
  en: {
    title: 'Quiz Attempt History', sub: 'Records of every quiz session completed!',
    no: 'No.', module: 'Module', score: 'Score (%)', compare: 'Compare', date: 'Date & Time',
    empty: 'No quiz sessions recorded yet! Start a quiz to see your history.',
    home: 'Back to Home', clear: 'Clear History', learner: 'Learner',
    confirm: (n) => `Clear all quiz history for ${n}? This cannot be undone.`, cleared: 'History cleared.',
    first: 'First try', same: 'Same', up: (d) => `+${d}%`, down: (d) => `−${d}%`,
    vs: (p) => `vs last time ${p}%`,
    sumUp: 'Better', sumSame: 'Same', sumDown: 'Lower', sumTitle: 'Compared with the last try',
    pending: 'waiting to sync',
  },
  ms: {
    title: 'Sejarah Percubaan Kuiz', sub: 'Rekod setiap sesi kuiz yang telah selesai!',
    no: 'No.', module: 'Modul', score: 'Markah (%)', compare: 'Banding', date: 'Tarikh & Masa',
    empty: 'Belum ada sesi kuiz direkodkan! Mulakan kuiz untuk melihat sejarah anda.',
    home: 'Kembali ke Laman Utama', clear: 'Padam Sejarah', learner: 'Pelajar',
    confirm: (n) => `Padam semua sejarah kuiz ${n}? Tindakan ini tidak boleh dibatalkan.`, cleared: 'Sejarah dipadam.',
    first: 'Kali pertama', same: 'Sama', up: (d) => `+${d}%`, down: (d) => `−${d}%`,
    vs: (p) => `berbanding ${p}% sebelum ini`,
    sumUp: 'Lebih baik', sumSame: 'Sama', sumDown: 'Menurun', sumTitle: 'Berbanding percubaan sebelumnya',
    pending: 'menunggu disegerakkan',
  },
};

/** Each attempt (newest first) with the previous try of the same activity, if any. */
export function withComparison(rows) {
  const sorted = [...rows].sort((a, b) => b.timestamp - a.timestamp);
  return sorted.map((r, i) => {
    const key = `${r.module}/${r.activity}`;
    const prev = sorted.slice(i + 1).find((o) => `${o.module}/${o.activity}` === key);
    return { ...r, prev: prev ? prev.score : null, diff: prev ? r.score - prev.score : null };
  });
}

export async function historyScreen({ query }) {
  const app = session.app;
  const L = T[getLang()] || T.en;
  const pid = query.p || session.profile?.id || session.profiles[0]?.id;
  const profile = session.profiles.find((p) => p.id === pid);
  const body = el('div.qh-body', {}, loader('…'));
  const summary = el('div.qh-summary', { hidden: true });

  const clearBtn = el('button.qh-btn.red', {
    type: 'button',
    onclick: async () => {
      if (!profile || !(await confirmDialog(L.confirm(profile.name)))) return;
      await session.backend.clearAttempts(session.user.uid, profile.id);
      toast(L.cleared);
      historyScreen({ query });
    },
  }, L.clear, ' ', el('span', { 'aria-hidden': 'true' }, '🗑️'));

  const learner = session.profiles.length > 1
    ? el('label.qh-learner', {}, el('span', L.learner),
      el('select', { onchange: (e) => navigate(`/scores?p=${e.target.value}`, { replace: true }) },
        session.profiles.map((p) => el('option', { value: p.id, selected: p.id === pid }, `${p.avatar} ${p.name}`))))
    : null;

  show(el('section.screen.qh-screen', {},
    (app.home?.monsters || []).map((mo) => el(`img.home-monster.${mo.corner}`, { src: mo.src, alt: '', 'aria-hidden': 'true', draggable: 'false' })),
    el('div.qh-wrap', {},
      el('h1.qh-title', { tabindex: '-1' }, el('span', { 'aria-hidden': 'true' }, '🏆 '), L.title),
      el('p.qh-sub', L.sub),
      learner,
      summary,
      body,
      el('div.qh-actions', {},
        el('a.qh-btn.blue', { href: '#/home' }, L.home, ' ', el('span', { 'aria-hidden': 'true' }, '🏠')),
        clearBtn))));

  const table = (rowsEl) => el('div.qh-table-wrap', {}, el('table.qh-table', {},
    el('thead', el('tr', {}, [L.no, L.module, L.score, L.compare, L.date].map((h) => el('th', { scope: 'col' }, h)))),
    el('tbody', {}, rowsEl)));
  const emptyRow = () => el('tr', el('td.qh-empty', { colspan: 5 }, L.empty));

  if (!profile) { clear(body).append(table(emptyRow())); clearBtn.disabled = true; return; }
  let rows = [];
  try { rows = await session.backend.listAttempts(session.user.uid, profile.id); } catch (e) { console.warn(e); }
  rows = rows.filter((r) => (!r.app || r.app === app.id) && Number.isFinite(r.timestamp) && Number.isFinite(r.score));
  clearBtn.disabled = !rows.length;
  if (!rows.length) { clear(body).append(table(emptyRow())); return; }

  const fmt = new Intl.DateTimeFormat(getLang() === 'ms' ? 'ms-MY' : 'en-MY', { dateStyle: 'medium', timeStyle: 'short' });
  const nameOf = (r) => {
    const m = app.modules.find((x) => x.id === r.module);
    const a = m?.activities?.find((x) => x.id === r.activity);
    if (!m) return r.title || '';
    return m.direct || !a ? tx(m.title) : `${tx(m.title)} – ${tx(a.title)}`;
  };
  const list = withComparison(rows);
  const compareCell = (r) => {
    if (r.diff === null) return el('span.qh-cmp.first', {}, '⭐ ', L.first);
    const title = L.vs(r.prev);
    if (r.diff > 0) return el('span.qh-cmp.up', { title }, '▲ ', L.up(r.diff));
    if (r.diff < 0) return el('span.qh-cmp.down', { title }, '▼ ', L.down(-r.diff));
    return el('span.qh-cmp.same', { title }, '= ', L.same);
  };
  clear(body).append(table(list.map((r, i) => el('tr', {},
    el('td', String(i + 1)),
    el('td.qh-name', nameOf(r)),
    el('td', el(`span.qh-score.${r.score >= 80 ? 'hi' : r.score >= 50 ? 'mid' : 'lo'}`, `${r.score}%`)),
    el('td', compareCell(r)),
    el('td.qh-date', fmt.format(new Date(r.timestamp)), r.pending ? el('small', ` (${L.pending})`) : null)))));

  // Comparison at a glance: how many quizzes went better / same / lower than the try before.
  const c = { up: 0, same: 0, down: 0 };
  list.forEach((r) => { if (r.diff !== null) c[r.diff > 0 ? 'up' : r.diff < 0 ? 'down' : 'same'] += 1; });
  if (c.up + c.same + c.down) {
    summary.hidden = false;
    summary.append(el('span.qh-sum-title', L.sumTitle),
      el('span.qh-pill.up', `📈 ${L.sumUp}: ${c.up}`),
      el('span.qh-pill.same', `➖ ${L.sumSame}: ${c.same}`),
      el('span.qh-pill.down', `📉 ${L.sumDown}: ${c.down}`));
  }
}
