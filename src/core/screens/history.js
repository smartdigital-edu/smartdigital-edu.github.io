/**
 * Kiddora scores: "Quiz Attempt History" – one simple table of every finished quiz,
 * newest first, with a comparison against the learner's previous try of the same activity.
 * #/scores?p=<profileId>
 */
import { el, clear, loader, confirmDialog, toast, avatarText } from '../ui.js';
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
    activity: 'Activity', all: 'All activities', prev: 'Previous', next: 'Next', page: (p, n) => `Page ${p} / ${n}`,
    noneHere: 'No quiz sessions for this activity yet.',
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
    activity: 'Aktiviti', all: 'Semua aktiviti', prev: 'Sebelum', next: 'Seterusnya', page: (p, n) => `Halaman ${p} / ${n}`,
    noneHere: 'Belum ada sesi kuiz untuk aktiviti ini.',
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

  const go = (changes) => {
    const q = new URLSearchParams({ p: pid || '', ...(query.a ? { a: query.a } : {}), ...changes });
    for (const [k, v] of [...q]) if (!v) q.delete(k);
    navigate(`/scores?${q}`, { replace: true });
  };
  const learner = session.profiles.length > 1
    ? el('label.qh-filter', {}, el('span', L.learner),
      el('select', { onchange: (e) => go({ p: e.target.value, a: '' }) },
        session.profiles.map((p) => el('option', { value: p.id, selected: p.id === pid }, `${avatarText(p.avatar)} ${p.name}`))))
    : null;
  const activitySel = el('select', { onchange: (e) => go({ a: e.target.value }) }, el('option', { value: '' }, L.all));
  const filters = el('div.qh-filters', {}, learner, el('label.qh-filter', {}, el('span', L.activity), activitySel));
  const pager = el('div.qh-pager', { hidden: true });

  show(el('section.screen.qh-screen', {},
    (app.home?.monsters || []).map((mo) => el(`img.home-monster.${mo.corner}`, { src: mo.src, alt: '', 'aria-hidden': 'true', draggable: 'false' })),
    el('div.qh-wrap', {},
      el('h1.qh-title', { tabindex: '-1' }, el('span', { 'aria-hidden': 'true' }, '🏆 '), L.title),
      el('p.qh-sub', L.sub),
      filters,
      summary,
      body,
      pager,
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
  // Activity filter: every activity this learner has played, A–Z.
  const keyOf = (r) => `${r.module}/${r.activity}`;
  const names = new Map(); list.forEach((r) => names.set(keyOf(r), nameOf(r)));
  [...names].sort((x, y) => x[1].localeCompare(y[1])).forEach(([k, n]) => activitySel.append(el('option', { value: k, selected: k === query.a }, n)));
  const shown = query.a && names.has(query.a) ? list.filter((r) => keyOf(r) === query.a) : list;

  const compareCell = (r) => {
    if (r.diff === null) return el('span.qh-cmp.first', {}, '⭐ ', L.first);
    const title = L.vs(r.prev);
    if (r.diff > 0) return el('span.qh-cmp.up', { title }, '▲ ', L.up(r.diff));
    if (r.diff < 0) return el('span.qh-cmp.down', { title }, '▼ ', L.down(-r.diff));
    return el('span.qh-cmp.same', { title }, '= ', L.same);
  };
  const rowEl = (r, i) => el('tr', {},
    el('td', String(i + 1)),
    el('td.qh-name', nameOf(r)),
    el('td', el(`span.qh-score.${r.score >= 80 ? 'hi' : r.score >= 50 ? 'mid' : 'lo'}`, `${r.score}%`)),
    el('td', compareCell(r)),
    el('td.qh-date', fmt.format(new Date(r.timestamp)), r.pending ? el('small', ` (${L.pending})`) : null));

  // Comparison at a glance: how many quizzes went better / same / lower than the try before.
  const c = { up: 0, same: 0, down: 0 };
  shown.forEach((r) => { if (r.diff !== null) c[r.diff > 0 ? 'up' : r.diff < 0 ? 'down' : 'same'] += 1; });
  if (c.up + c.same + c.down) {
    summary.hidden = false;
    summary.append(el('span.qh-sum-title', L.sumTitle),
      el('span.qh-pill.up', `📈 ${L.sumUp}: ${c.up}`),
      el('span.qh-pill.same', `➖ ${L.sumSame}: ${c.same}`),
      el('span.qh-pill.down', `📉 ${L.sumDown}: ${c.down}`));
  }
  if (!shown.length) { clear(body).append(table(el('tr', el('td.qh-empty', { colspan: 5 }, L.noneHere)))); return; }

  /* Pages: as many rows as fit the screen without scrolling; the rest go to the next pages. */
  let perPage = shown.length;
  let first = 0; // index of the first row on the current page (kept when the screen is resized)
  const draw = () => {
    const pages = Math.max(1, Math.ceil(shown.length / perPage));
    const page = Math.min(pages - 1, Math.floor(first / perPage));
    const start = page * perPage;
    clear(body).append(table(shown.slice(start, start + perPage).map((r, i) => rowEl(r, start + i))));
    pager.hidden = pages < 2;
    clear(pager).append(
      el('button.qh-page-btn', { type: 'button', disabled: page === 0, 'aria-label': L.prev, onclick: () => { first = (page - 1) * perPage; draw(); } }, '◀ ', L.prev),
      el('span.qh-page-no', { 'aria-live': 'polite' }, L.page(page + 1, pages)),
      el('button.qh-page-btn', { type: 'button', disabled: page >= pages - 1, 'aria-label': L.next, onclick: () => { first = (page + 1) * perPage; draw(); } }, L.next, ' ▶'));
  };
  // How far the page content (down to the buttons, plus a little breathing room) runs past the screen bottom.
  const wrap = body.parentElement;
  const overflow = () => Math.ceil(wrap.getBoundingClientRect().bottom + 12 - window.innerHeight);
  const fit = () => {
    if (!body.isConnected) { window.removeEventListener('resize', onResize); return; }
    // Start from everything, then take rows away until the page no longer scrolls (at least 3 rows).
    perPage = shown.length; draw();
    if (overflow() <= 0) return;
    pager.hidden = false; // the page buttons take room too
    const rowH = Math.max(28, ...[...body.querySelectorAll('tbody tr')].slice(0, 5).map((tr) => tr.getBoundingClientRect().height));
    perPage = Math.max(2, shown.length - Math.ceil(overflow() / rowH) - 1);
    draw();
    const least = window.innerWidth < 560 ? 2 : 3;
    while (overflow() > 0 && perPage > least) { perPage -= 1; draw(); }
    // and add rows back while one more still fits
    while (perPage < shown.length) { perPage += 1; draw(); if (overflow() > 0) { perPage -= 1; draw(); break; } }
  };
  let timer = null;
  const onResize = () => { clearTimeout(timer); timer = setTimeout(fit, 150); };
  window.addEventListener('resize', onResize);
  fit();
  // Measure again once the fonts have loaded (row heights change slightly).
  document.fonts?.ready.then(() => requestAnimationFrame(fit));
  setTimeout(fit, 400);
}
