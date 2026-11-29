import './styles/classical.css';
import './styles/app.css';
import './styles/features.css';
import { LibraryScene } from './scene.js';
import { searchBooks, coverColor } from './books.js';
import { t, label, toKey, getLang, setLang, applyStatic } from './i18n.js';
import { openPanel } from './panel.js';
import { canScan, scanIsbn, toIsbn } from './scanner.js';

applyStatic();

// v2 keeps one shelf per year. v1 (a single shelf) is read once, on the first visit,
// and left in place untouched as a backup.
const KEY = 'folio-library-v2', OLD_KEY = 'folio-library-v1';
const THIS_YEAR = String(new Date().getFullYear());
const SW = ['#6b2a22', '#2f4a3a', '#1f2d44', '#8a6a3a', '#4a3a5a', '#2a2622', '#9b3b2f', '#3c5560'];
const GENRES = ['Fiction', 'Non-fiction', 'Poetry', 'History', 'Philosophy', 'Science', 'Biography', 'Essays'];
const STATUSES = ['To read', 'Reading', 'Finished'];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => new Date().toISOString().slice(0, 10);

// ───────────────────────────── state
const state = { phase: 'intro', goal: '20', goalN: 0, books: {}, years: {}, year: THIS_YEAR, modal: null, form: null, hover: null, wide: false, day: false, panel: false };
let migrated = false;
try {
  let s = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (!s) {
    const old = JSON.parse(localStorage.getItem(OLD_KEY) || 'null');
    if (old) { s = { years: { [THIS_YEAR]: { goal: old.goal || 0, books: old.books || {} } }, day: !!old.day }; migrated = true; }
  }
  if (s) { state.years = s.years || {}; state.day = !!s.day; }
} catch (e) { /* fresh start */ }
// Keep saved values in their stable English form, whatever language they were written in.
Object.values(state.years).forEach(Y => Object.values(Y.books || {}).forEach(b => {
  if (b.status) b.status = toKey(b.status);
  if (b.tags) b.tags = b.tags.map(toKey);
}));
// The year that opens is always the current one; earlier years are a pick away.
function loadYear(y) {
  const Y = state.years[y] || { goal: 0, books: {} };
  Object.assign(state, { year: y, goalN: Y.goal || 0, books: Y.books || {}, goal: String(Y.goal || state.goal || 20) });
}
loadYear(THIS_YEAR);
const persist = () => {
  if (state.goalN || Object.keys(state.books).length) state.years[state.year] = { goal: state.goalN, books: state.books };
  try { localStorage.setItem(KEY, JSON.stringify({ version: 2, years: state.years, day: state.day })); }
  catch (e) { console.warn('Could not save library', e); }
};
if (migrated) persist();
const doneCount = () => Object.keys(state.books).filter(k => +k < state.goalN).length;
const yearList = () => [...new Set([THIS_YEAR, ...Object.keys(state.years).filter(y => state.years[y].goal > 0)])].sort().reverse();

// Lite rendering on phones and low-memory devices; ?hq forces full quality, ?lite forces lite.
const params = new URLSearchParams(location.search);
const LITE = params.has('hq') ? false : params.has('lite') ? true
  : (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 700) || (navigator.deviceMemory > 0 && navigator.deviceMemory <= 4);

// ───────────────────────────── scene
const scene = new LibraryScene($('stage'), {
  onHover: (s) => { state.hover = s; renderHud(); },
  onPick: (i) => openSlot(i),
  onWideChange: (w) => { state.wide = w; renderHud(); },
  lite: LITE,
});
if (import.meta.env.DEV) window.__folio = scene;

// ───────────────────────────── chrome: top bar, intro, hud
const SUN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
const MOON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

function renderChrome() {
  const shelf = state.phase === 'shelf';
  $('intro').hidden = shelf;
  $('goalReadout').hidden = !shelf;
  $('goalCount').textContent = `${doneCount()} / ${state.goalN}`;
  const tt = $('timeToggle'), tip = state.day ? t('toEvening') : t('toDay');
  tt.innerHTML = state.day ? MOON : SUN; tt.title = tip; tt.setAttribute('aria-label', tip);
  document.querySelectorAll('#langSwitch button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === getLang())));
  const ys = yearList(), sel = $('yearSel');
  sel.innerHTML = ys.map(y => `<option value="${y}" ${y === state.year ? 'selected' : ''}>${y}</option>`).join('');
  sel.setAttribute('aria-label', t('year'));
  renderHud();
}
function renderHud() {
  const shelf = state.phase === 'shelf', open = state.modal != null || state.panel;
  $('hud').hidden = !shelf || open;
  if (!shelf) return;
  const done = doneCount(), hb = state.hover != null ? state.books[state.hover] : null;
  $('hint').textContent = state.wide ? t('hintWide')
    : state.hover != null ? (hb ? `${hb.title || t('untitled')}${hb.author ? ' — ' + hb.author : ''}` : t('hintEmpty', state.hover + 1))
      : (done ? t('hintSome') : t('hintFirst'));
  $('viewLabel').textContent = state.wide ? t('backToShelf') : t('wideView');
  $('progress').style.width = state.goalN ? Math.round(done / state.goalN * 100) + '%' : '0%';
}

$('goalInput').value = state.goal;
$('goalInput').addEventListener('input', (e) => { state.goal = e.target.value; });
$('goalInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') submitGoal(); });
$('reserveBtn').addEventListener('click', () => submitGoal());
document.querySelectorAll('.quick').forEach(b => b.addEventListener('click', () => { state.goal = b.dataset.n; $('goalInput').value = state.goal; }));
$('viewBtn').addEventListener('click', () => scene.setWide(!state.wide));
$('changeGoalBtn').addEventListener('click', () => {
  state.phase = 'intro'; state.hover = null; state.wide = false;
  scene.phase = 'intro'; scene.unfocus(); renderChrome();
});
$('timeToggle').addEventListener('click', () => { state.day = !state.day; scene.setDay(state.day); persist(); renderChrome(); });
$('yearSel').addEventListener('change', (e) => switchYear(e.target.value));
$('listBtn').addEventListener('click', () => openBooksPanel());

// Each year has its own goal and shelf. A year without a goal opens on the goal question.
function switchYear(y) {
  if (y === state.year || !scene.renderer) return;
  if (state.modal != null) closeModal();
  if (state.panel) closeBooksPanel();
  persist();
  loadYear(y);
  Object.assign(state, { hover: null, wide: false });
  scene.wide = false; scene.setBooks(state.books); scene.reserve(state.goalN);
  if (state.goalN > 0) { state.phase = 'shelf'; scene.phase = 'shelf'; scene.focusZone(2.2); }
  else { state.phase = 'intro'; scene.phase = 'intro'; scene.unfocus(); }
  $('goalInput').value = state.goal;
  renderChrome();
}

// ───────────────────────────── "My books": list and stats
function openBooksPanel() {
  if (state.modal != null) return;
  state.panel = true; scene.modalOpen = true; state.hover = null;
  openPanel($('panelRoot'), {
    year: state.year, goalN: state.goalN, books: state.books, isCurrentYear: state.year === THIS_YEAR,
    onClose: () => closeBooksPanel(),
    onPick: (i) => { closeBooksPanel(); if (state.wide) scene.setWide(false); openSlot(i); },
  });
  renderHud();
}
function closeBooksPanel() {
  state.panel = false; scene.modalOpen = false; $('panelRoot').innerHTML = '';
  renderHud();
  $('listBtn').focus({ preventScroll: true });
}
$('langSwitch').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-lang]');
  if (!b || !setLang(b.dataset.lang)) return;
  if (scene.renderer) scene.relabel();
  renderChrome();
});

function submitGoal() {
  const N = Math.max(1, Math.min(120, parseInt(state.goal, 10) || 0));
  if (!N || !scene.renderer) return;
  // Books beyond a lowered goal stay saved (just off the shelf) and return if the goal goes back up.
  Object.assign(state, { goalN: N, goal: String(N), phase: 'shelf', wide: false });
  $('goalInput').value = state.goal;
  scene.setBooks(state.books); scene.reserve(N); scene.phase = 'shelf'; scene.wide = false; scene.focusZone(2.8);
  persist(); renderChrome();
}

// ───────────────────────────── catalogue card
let previewQ = null;
const queuePreview = () => {
  if (previewQ) return;
  previewQ = requestAnimationFrame(() => { previewQ = null; if (state.modal != null) scene.previewSlot(state.modal, { ...state.form }); });
};

function openSlot(i) {
  const b = state.books[i];
  state.form = { title: '', author: '', status: 'Reading', start: today(), end: '', pages: '', current: '', rating: 0, notes: '', tags: [], color: SW[i % SW.length], cover: '', ...(b || {}) };
  state.form.tags = [...(state.form.tags || [])];
  state.modal = i; state.hover = null;
  scene.modalOpen = true; scene.pickSlot(i);
  renderHud();
  // Let the book slide off the shelf before the card lands on top of it.
  setTimeout(() => { if (state.modal === i) renderModal(); }, 420);
}
function closeModal({ keep } = {}) {
  const i = state.modal; if (i == null) return;
  state.modal = null; state.form = null; $('modalRoot').innerHTML = '';
  scene.modalOpen = false; if (!keep) scene.restoreSlot(i); scene.returnSlot(i);
  renderChrome();
}
function saveBook() {
  const i = state.modal, f = { ...state.form };
  f.title = f.title.trim();
  state.books = { ...state.books, [i]: f }; persist();
  scene.setBooks(state.books); scene.fillSlot(i, f);
  closeModal({ keep: true });
}
function removeBook() {
  const i = state.modal, books = { ...state.books }; delete books[i];
  state.books = books; persist(); scene.setBooks(books); scene.emptySlot(i);
  closeModal({ keep: true });
}

const STAR = (on) => `<svg width="17" height="17" viewBox="0 0 24 24" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;

function renderModal() {
  const f = state.form, i = state.modal, canRemove = !!state.books[i];
  $('modalRoot').innerHTML = `
  <div class="backdrop" data-act="backdrop">
    <div class="card-c" role="dialog" aria-modal="true" aria-label="${t('card')}">
      <div class="card-head">
        <span class="card-no">No. ${String(i + 1).padStart(2, '0')}</span>
        <span class="card-kind">${t('card')}</span>
        <button class="btn btn-icon" data-act="close" style="width:28px;height:28px;" aria-label="${t('close')}"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
      </div>
      <div class="card-cover-col">
        <div class="plate cover-plate" id="coverPlate"></div>
        <label class="btn btn-secondary cover-btn">
          <span id="coverLabel"></span>
          <input type="file" accept="image/*" id="coverFile" style="display:none;">
        </label>
      </div>
      <div class="card-fields">
        <div class="f-row">
          <span class="f-lab">${t('fTitle')}</span>
          <div class="title-wrap">
            <input class="f-in f-title" id="fTitle" value="${esc(f.title)}" placeholder="${esc(t('titlePh'))}" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="suggest">
            <span class="search-spin" id="spin" hidden></span>
            ${canScan() ? `<button type="button" class="scan-btn" data-act="scan" title="${esc(t('scan'))}" aria-label="${esc(t('scan'))}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8v8M10 8v8M13 8v8M16 8v8"/></svg></button>` : ''}
            <div class="suggest" id="suggest" role="listbox" hidden></div>
          </div>
        </div>
        <div class="f-row">
          <span class="f-lab">${t('fAuthor')}</span>
          <input class="f-in f-author" id="fAuthor" value="${esc(f.author)}" placeholder="—">
        </div>
        <div class="f-row dates">
          <span class="f-lab">${t('fStarted')}</span>
          <input class="f-in f-date" type="date" id="fStart" value="${esc(f.start)}">
          <span class="f-lab">${t('fFinished')}</span>
          <input class="f-in f-date" type="date" id="fEnd" value="${esc(f.end)}">
        </div>
        <div class="f-row pages">
          <span class="f-lab">${t('fPages')}</span>
          <input class="f-in f-num" type="number" min="0" id="fCurrent" value="${esc(f.current)}" placeholder="0">
          <span class="f-of">${t('of')}</span>
          <input class="f-in f-num" type="number" min="0" id="fPages" value="${esc(f.pages)}" placeholder="320">
          <span class="f-pct" id="readPct"></span>
        </div>
        <div class="f-row">
          <span class="f-lab">${t('fStatus')}</span>
          <div class="statuses" id="statuses"></div>
        </div>
        <div class="f-row genre">
          <span class="f-lab">${t('fGenre')}</span>
          <div class="genres" id="genres"></div>
        </div>
        <div class="f-row rating">
          <span class="f-lab">${t('fRating')}</span>
          <div class="stars" id="stars"></div>
          <span></span>
          <div class="swatches" id="swatches"></div>
        </div>
        <div class="f-row notes">
          <span class="f-lab">${t('fNotes')}</span>
          <textarea class="f-notes" id="fNotes" rows="2" placeholder="${esc(t('notesPh'))}">${esc(f.notes)}</textarea>
        </div>
        <div class="card-actions">
          ${canRemove ? '<button class="btn btn-ghost" data-act="remove" style="color:var(--color-accent-700);">' + t('withdraw') + '</button>' : ''}
          <div class="grow"></div>
          <button class="btn btn-secondary" data-act="close">${t('cancel')}</button>
          <button class="btn btn-primary" data-act="save">${t('save')}</button>
        </div>
      </div>
      <div class="card-hole"></div>
    </div>
  </div>`;
  bindModal();
  renderCardParts();
  if (!f.title) $('fTitle').focus();
}

function renderCardParts() {
  const f = state.form;
  // The drawn cover always sits underneath, so a slow or missing photo never leaves a blank plate.
  $('coverPlate').innerHTML = `<div class="cover-blank" style="background:${esc(f.color)}"><span class="t">${esc(f.title || t('coverTitle'))}</span><span class="a">${esc(f.author || t('coverAuthor'))}</span></div>`
    + (f.cover ? `<img src="${esc(f.cover)}" alt="" onerror="this.remove()">` : '');
  $('coverLabel').textContent = f.cover ? t('changeCover') : t('uploadCover');
  const cur = parseFloat(f.current) || 0, tot = parseFloat(f.pages) || 0;
  $('readPct').textContent = tot > 0 ? Math.min(100, Math.round(cur / tot * 100)) + '%' : '0%';
  $('statuses').innerHTML = STATUSES.map(l => `<button class="${f.status === l ? 'on' : ''}" data-status="${l}">${label(l)}</button>`).join('');
  const tags = f.tags || [], allG = [...GENRES, ...tags.filter(g => !GENRES.includes(g))];
  $('genres').innerHTML = allG.map(g => `<button class="${tags.includes(g) ? 'on' : ''}" data-genre="${esc(g)}">${esc(label(g))}</button>`).join('');
  $('stars').innerHTML = [1, 2, 3, 4, 5].map(n => `<button data-star="${n}" aria-label="${t('stars', n)}">${STAR((f.rating || 0) >= n)}</button>`).join('');
  $('swatches').innerHTML = SW.map(c => `<button class="${f.color === c ? 'on' : ''}" data-color="${c}" style="background:${c}" aria-label="${t('spineColour', c)}"></button>`).join('');
}

function setField(k, v, { preview = false } = {}) {
  state.form[k] = v;
  renderCardParts();
  if (preview) queuePreview();
}

function bindModal() {
  const root = $('modalRoot');
  root.querySelector('.backdrop').addEventListener('click', (e) => { if (e.target.dataset.act === 'backdrop') closeModal(); });
  root.addEventListener('click', onCardClick);
  const text = (id, k, preview) => $(id).addEventListener('input', (e) => { state.form[k] = e.target.value; if (k === 'title' || k === 'author' || k === 'current' || k === 'pages') renderCardParts(); if (preview) queuePreview(); });
  text('fAuthor', 'author', true); text('fStart', 'start'); text('fEnd', 'end');
  text('fCurrent', 'current'); text('fPages', 'pages'); text('fNotes', 'notes');
  $('fTitle').addEventListener('input', (e) => { state.form.title = e.target.value; renderCardParts(); queuePreview(); scheduleSearch(); });
  $('fTitle').addEventListener('keydown', onTitleKey);
  $('fTitle').addEventListener('blur', () => setTimeout(hideSuggest, 150));
  $('coverFile').addEventListener('change', onCoverFile);
}

function onCardClick(e) {
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset, f = state.form;
  if (d.act === 'close') return closeModal();
  if (d.act === 'save') return saveBook();
  if (d.act === 'remove') return removeBook();
  if (d.act === 'scan') return startScan();
  if (d.status) {
    if (d.status === 'Finished' && !f.end) { f.end = today(); $('fEnd').value = f.end; }
    return setField('status', d.status);
  }
  if (d.genre) { const tags = f.tags || []; return setField('tags', tags.includes(d.genre) ? tags.filter(x => x !== d.genre) : [...tags, d.genre]); }
  if (d.star) { const n = +d.star; return setField('rating', f.rating === n ? 0 : n); }
  if (d.color) return setField('color', d.color, { preview: true });
  if (d.pick != null) return applyResult(+d.pick);
}

function onCoverFile(e) {
  const file = e.target.files && e.target.files[0]; if (!file) return;
  const rd = new FileReader();
  rd.onload = () => {
    const img = new Image();
    img.onload = () => {
      const sc = Math.min(1, 520 / img.width), c = document.createElement('canvas');
      c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const url = c.toDataURL('image/jpeg', .85);
      coverColor(url).then(col => { if (!state.form) return; state.form.cover = url; if (col) state.form.color = col; renderCardParts(); queuePreview(); });
    };
    img.src = rd.result;
  };
  rd.readAsDataURL(file);
}

// ───────────────────────────── Open Library search in the Title field
let searchT = null, searchCtl = null, results = [], active = -1;
function scheduleSearch() {
  clearTimeout(searchT);
  const q = state.form.title.trim();
  if (q.length < 3) { hideSuggest(); return; }
  // An ISBN typed into the title field is looked up as an ISBN.
  const isbn = toIsbn(q);
  searchT = setTimeout(() => (isbn ? runSearch(`isbn:${isbn}`, { isbn }) : runSearch(q)), 350);
}
async function runSearch(q, { isbn = '', auto = false } = {}) {
  if (searchCtl) searchCtl.abort();
  searchCtl = new AbortController();
  $('spin').hidden = false;
  try {
    results = await searchBooks(q, { signal: searchCtl.signal });
    active = -1;
    if (isbn && !results.length) showSuggest(t('isbnNone', isbn));
    else if (auto && results.length) applyResult(0);
    else showSuggest();
  } catch (e) {
    if (e.name !== 'AbortError') { results = []; showSuggest(t('searchError')); }
  } finally { if ($('spin')) $('spin').hidden = true; }
}
function showSuggest(msg) {
  const el = $('suggest'); if (!el || state.modal == null) return;
  el.innerHTML = msg ? `<div class="s-empty">${esc(msg)}</div>`
    : results.length ? results.map((r, k) => `
      <button type="button" role="option" data-pick="${k}" class="${k === active ? 'active' : ''}" onmousedown="event.preventDefault()">
        ${r.thumb ? `<img class="thumb" src="${esc(r.thumb)}" alt="" loading="lazy">` : '<span class="thumb"></span>'}
        <span style="min-width:0"><div class="s-t">${esc(r.title)}</div><div class="s-a">${esc(r.author || t('unknownAuthor'))}</div></span>
        <span class="s-y">${esc(r.year)}</span>
      </button>`).join('') + `<div class="s-foot">${t('fromOL')}</div>`
      : `<div class="s-empty">${t('noMatches')}</div>`;
  el.hidden = false; $('fTitle').setAttribute('aria-expanded', 'true');
}
function hideSuggest() {
  clearTimeout(searchT); if (searchCtl) searchCtl.abort();
  const el = $('suggest'); if (el) { el.hidden = true; el.innerHTML = ''; }
  if ($('fTitle')) $('fTitle').setAttribute('aria-expanded', 'false');
  if ($('spin')) $('spin').hidden = true;
}
function onTitleKey(e) {
  const open = !$('suggest').hidden && results.length;
  if (e.key === 'ArrowDown' && open) { e.preventDefault(); active = (active + 1) % results.length; showSuggest(); }
  else if (e.key === 'ArrowUp' && open) { e.preventDefault(); active = (active - 1 + results.length) % results.length; showSuggest(); }
  else if (e.key === 'Enter' && open && active >= 0) { e.preventDefault(); applyResult(active); }
  else if (e.key === 'Escape' && !$('suggest').hidden) { e.stopPropagation(); hideSuggest(); }
}
function applyResult(k) {
  const r = results[k]; if (!r || !state.form) return;
  const f = state.form;
  Object.assign(f, { title: r.title, author: r.author, olKey: r.key });
  if (r.pages) f.pages = String(r.pages);
  if (r.cover) f.cover = r.cover;
  if (r.genres.length) f.tags = [...new Set([...(f.tags || []), ...r.genres])];
  $('fTitle').value = f.title; $('fAuthor').value = f.author; $('fPages').value = f.pages;
  hideSuggest(); renderCardParts(); queuePreview();
  if (r.cover) coverColor(r.cover).then(col => { if (col && state.form && state.form.cover === r.cover) { state.form.color = col; renderCardParts(); queuePreview(); } });
}

// Scan the barcode on the back of the book, then fill the card from Open Library.
async function startScan() {
  const slot = state.modal;
  hideSuggest();
  const isbn = await scanIsbn();
  if (!isbn || state.modal !== slot || !state.form) return;
  showSuggest(t('isbnSearching', isbn));
  runSearch(`isbn:${isbn}`, { isbn, auto: true });
}

window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (state.modal != null) closeModal();
  else if (state.panel) closeBooksPanel();
});

// ───────────────────────────── boot
scene.day = state.day;
scene.init({ goalN: state.goalN, books: state.books }).then(() => {
  $('loading').hidden = true;
  if (state.goalN > 0) state.phase = 'shelf';
  renderChrome();
}).catch((err) => {
  console.error(err);
  $('loading').removeAttribute('data-i18n');
  $('loading').textContent = t('loadError');
});
