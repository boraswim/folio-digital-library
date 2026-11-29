// "My books" panel: every book on the year's shelf as a searchable list, and reading stats.
import { t, label, getLang } from './i18n.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STATUSES = ['To read', 'Reading', 'Finished'];
const SORTS = ['shelf', 'title', 'author', 'rating', 'finished'];
const SORT_LABEL = { shelf: 'sortShelf', title: 'sortTitle', author: 'sortAuthor', rating: 'sortRating', finished: 'sortFinished' };

// Remembered while the page is open, so reopening the panel keeps the reader's view.
const view = { tab: 'list', q: '', status: '', sort: 'shelf' };

/**
 * @param {HTMLElement} root
 * @param {{ year: string, goalN: number, books: Record<string, object>, isCurrentYear: boolean,
 *           onPick: (slot: number) => void, onClose: () => void }} ctx
 */
export function openPanel(root, ctx) {
  root.innerHTML = `
  <div class="backdrop" data-act="backdrop">
    <div class="card-c panel-c" role="dialog" aria-modal="true" aria-label="${esc(t('myBooks'))}">
      <div class="card-head">
        <span class="card-no">${esc(ctx.year)}</span>
        <div class="tabs" role="tablist">
          <button type="button" role="tab" data-tab="list">${t('tabList')}</button>
          <button type="button" role="tab" data-tab="stats">${t('tabStats')}</button>
        </div>
        <button class="btn btn-icon" data-act="close" style="width:28px;height:28px;" aria-label="${esc(t('close'))}"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
      </div>
      <div class="panel-body" id="panelBody"></div>
      <div class="card-hole"></div>
    </div>
  </div>`;
  const body = root.querySelector('#panelBody');
  const draw = () => {
    root.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === view.tab)));
    body.innerHTML = view.tab === 'list' ? listHtml(ctx) : statsHtml(ctx);
    if (view.tab === 'list') {
      const s = body.querySelector('#listSearch');
      s.addEventListener('input', () => { view.q = s.value; body.querySelector('#listItems').innerHTML = itemsHtml(ctx); });
      body.querySelector('#listSort').addEventListener('change', (e) => { view.sort = e.target.value; body.querySelector('#listItems').innerHTML = itemsHtml(ctx); });
    }
  };
  root.querySelector('.backdrop').addEventListener('click', (e) => {
    if (e.target.dataset.act === 'backdrop') return ctx.onClose();
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.act === 'close') return ctx.onClose();
    if (b.dataset.tab) { view.tab = b.dataset.tab; return draw(); }
    if (b.dataset.filter != null) {
      view.status = b.dataset.filter;
      body.querySelectorAll('[data-filter]').forEach(x => x.classList.toggle('on', x.dataset.filter === view.status));
      body.querySelector('#listItems').innerHTML = itemsHtml(ctx);
      return;
    }
    if (b.dataset.slot != null) return ctx.onPick(+b.dataset.slot);
  });
  draw();
  root.querySelector(`[data-tab="${view.tab}"]`).focus();
}

// ───────────────────────────── list
const entries = (ctx) => Object.keys(ctx.books).map(Number).filter(i => i < ctx.goalN).map(i => ({ i, b: ctx.books[i] }));

function listHtml(ctx) {
  const chips = [['', t('all')], ...STATUSES.map(s => [s, label(s)])]
    .map(([v, l]) => `<button type="button" class="${view.status === v ? 'on' : ''}" data-filter="${esc(v)}">${esc(l)}</button>`).join('');
  return `
    <div class="list-tools">
      <input class="f-in list-search" id="listSearch" type="search" value="${esc(view.q)}" placeholder="${esc(t('listSearch'))}" aria-label="${esc(t('listSearch'))}" autocomplete="off">
      <label class="list-sort"><span>${t('sortLabel')}</span>
        <select id="listSort">${SORTS.map(s => `<option value="${s}" ${view.sort === s ? 'selected' : ''}>${esc(t(SORT_LABEL[s]))}</option>`).join('')}</select>
      </label>
    </div>
    <div class="list-filters genres">${chips}</div>
    <ul class="book-list" id="listItems">${itemsHtml(ctx)}</ul>`;
}

function itemsHtml(ctx) {
  const all = entries(ctx);
  if (!all.length) return `<li class="list-empty">${esc(t('listEmpty'))}</li>`;
  const lang = getLang(), low = (s) => String(s || '').toLocaleLowerCase(lang), q = low(view.q.trim());
  const cmp = (a, b) => String(a || '').localeCompare(String(b || ''), lang, { sensitivity: 'base' });
  const rows = all.filter(({ b }) => (!view.status || b.status === view.status) && (!q || low(b.title).includes(q) || low(b.author).includes(q)));
  rows.sort((x, y) => {
    const a = x.b, b = y.b;
    switch (view.sort) {
      case 'title': return cmp(a.title, b.title) || x.i - y.i;
      case 'author': return cmp(a.author, b.author) || cmp(a.title, b.title);
      case 'rating': return (b.rating || 0) - (a.rating || 0) || x.i - y.i;
      case 'finished': return (b.end || '').localeCompare(a.end || '') || x.i - y.i;
      default: return x.i - y.i;
    }
  });
  if (!rows.length) return `<li class="list-empty">${esc(t('listNoMatch'))}</li>`;
  return rows.map(({ i, b }) => {
    const pages = parseFloat(b.pages) || 0, cur = parseFloat(b.current) || 0;
    const prog = b.status === 'Reading' && pages > 0 ? ` · ${Math.min(100, Math.round(cur / pages * 100))}%` : '';
    const stars = b.rating ? `<span class="li-stars" aria-label="${esc(t('stars', b.rating))}">${'★'.repeat(b.rating)}${'☆'.repeat(5 - b.rating)}</span>` : '';
    const date = b.status === 'Finished' && b.end ? fmtDate(b.end) : '';
    return `<li><button type="button" data-slot="${i}">
      <span class="li-no">${String(i + 1).padStart(2, '0')}</span>
      <span class="li-cover" style="background:${esc(b.color || '#6b2a22')}">${b.cover ? `<img src="${esc(b.cover)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>
      <span class="li-main"><span class="li-t">${esc(b.title || t('untitled'))}</span><span class="li-a">${esc(b.author || '')}</span></span>
      <span class="li-meta"><span class="li-s">${esc(label(b.status || 'Reading'))}${prog}</span>${stars}${date ? `<span class="li-d">${esc(date)}</span>` : ''}</span>
    </button></li>`;
  }).join('');
}

const fmtDate = (iso) => {
  const d = new Date(iso + 'T12:00:00');
  return isNaN(d) ? iso : d.toLocaleDateString(getLang(), { day: 'numeric', month: 'short', year: 'numeric' });
};
const num = (n, digits = 0) => Number(n).toLocaleString(getLang(), { maximumFractionDigits: digits, minimumFractionDigits: digits });

// ───────────────────────────── stats
function statsHtml(ctx) {
  const all = entries(ctx).map(e => e.b);
  if (!all.length) return `<p class="list-empty">${esc(t('statsEmpty'))}</p>`;
  const finished = all.filter(b => b.status === 'Finished');
  const pagesRead = all.reduce((s, b) => {
    const p = parseFloat(b.pages) || 0, c = parseFloat(b.current) || 0;
    return s + (b.status === 'Finished' ? (p || c) : b.status === 'Reading' ? c : 0);
  }, 0);
  const rated = all.filter(b => b.rating > 0);
  const avg = rated.length ? rated.reduce((s, b) => s + b.rating, 0) / rated.length : 0;

  const tiles = [
    [t('statFiled'), num(all.length), t('ofGoal', ctx.goalN)],
    [t('statFinished'), num(finished.length), t('ofGoal', ctx.goalN)],
    [t('statPages'), num(pagesRead), ''],
    [t('statRating'), rated.length ? num(avg, 1) : '—', rated.length ? '★'.repeat(Math.round(avg)) : t('noRating')],
  ].map(([k, v, s]) => `<div class="stat-tile"><span class="kicker-d">${esc(k)}</span><span class="stat-v">${esc(v)}</span><span class="stat-s">${esc(s)}</span></div>`).join('');

  // Pace: how far ahead or behind an even spread of the goal across the year (current year only).
  let pace = '';
  if (ctx.isCurrentYear && ctx.goalN > 0) {
    const now = new Date(), y = now.getFullYear();
    const frac = (now - new Date(y, 0, 1)) / (new Date(y + 1, 0, 1) - new Date(y, 0, 1));
    const diff = Math.round(finished.length - ctx.goalN * frac);
    pace = `<p class="pace">${esc(diff > 0 ? t('paceAhead', diff) : diff < 0 ? t('paceBehind', -diff) : t('paceOn'))}</p>`;
  }

  // Books finished per month: one series, one hue, labels only on months that have books.
  const months = Array(12).fill(0); let undated = 0;
  finished.forEach(b => { if (b.end && b.end.startsWith(ctx.year + '-')) months[+b.end.slice(5, 7) - 1]++; else undated++; });
  const max = Math.max(1, ...months);
  const mName = (m) => new Date(2000, m, 15).toLocaleDateString(getLang(), { month: 'short' });
  const bars = months.map((n, m) => `
    <div class="mbar" tabindex="0" data-tip="${esc(t('monthTip', mName(m), n))}" aria-label="${esc(t('monthTip', mName(m), n))}">
      <span class="mbar-v">${n || ''}</span>
      <span class="mbar-fill" style="height:${n ? Math.max(4, n / max * 100) : 0}%"></span>
      <span class="mbar-m">${esc(mName(m))}</span>
    </div>`).join('');

  const g = new Map();
  all.forEach(b => (b.tags || []).forEach(x => g.set(x, (g.get(x) || 0) + 1)));
  const gs = [...g.entries()].sort((a, b) => b[1] - a[1] || label(a[0]).localeCompare(label(b[0]), getLang()));
  const gmax = Math.max(1, ...gs.map(x => x[1]));
  const genres = gs.length ? gs.map(([k, n]) => `
    <div class="gbar"><span class="gbar-k">${esc(label(k))}</span><span class="gbar-track"><span style="width:${n / gmax * 100}%"></span></span><span class="gbar-n">${num(n)}</span></div>`).join('')
    : `<p class="stat-note">${esc(t('noGenres'))}</p>`;

  return `
    <div class="stat-tiles">${tiles}</div>
    ${pace}
    <section class="stat-block"><h3>${t('perMonth')}</h3><div class="mchart">${bars}</div>
      ${undated ? `<p class="stat-note">${esc(t('undated', undated))}</p>` : ''}</section>
    <section class="stat-block"><h3>${t('genresTitle')}</h3>${genres}</section>`;
}
