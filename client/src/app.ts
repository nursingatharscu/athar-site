// @ts-nocheck
import { createIcons, Bookmark, Menu, Share, SquarePlus, Bell, BellOff, Activity, ArrowLeft, ArrowRight, Baby, BellRing, Bone, BookOpen, BookOpenCheck, BookOpenText, Brain, BriefcaseMedical, Check, ChevronLeft, ClipboardCheck, Compass, Download, ExternalLink, FileCheck2, FileText, FlaskConical, Flower2, FolderOpen, GraduationCap, HeartHandshake, HeartPulse, History, Home, Info, LoaderCircle, Maximize2, MessageCircle, Microscope, Minimize2, Minus, Monitor, Moon, Play, PlayCircle, Plus, PlusCircle, Search, Send, Share2, ShieldPlus, SlidersHorizontal, Smartphone, Sparkles, Star, Stethoscope, Sun, UploadCloud, Users, X } from 'lucide';

const PICKED = { Bookmark, Menu, Share, SquarePlus, Bell, BellOff, Activity, ArrowLeft, ArrowRight, Baby, BellRing, Bone, BookOpen, BookOpenCheck, BookOpenText, Brain, BriefcaseMedical, Check, ChevronLeft, ClipboardCheck, Compass, Download, ExternalLink, FileCheck2, FileText, FlaskConical, Flower2, FolderOpen, GraduationCap, HeartHandshake, HeartPulse, History, Home, Info, LoaderCircle, Maximize2, MessageCircle, Microscope, Minimize2, Minus, Monitor, Moon, Play, PlayCircle, Plus, PlusCircle, Search, Send, Share2, ShieldPlus, SlidersHorizontal, Smartphone, Sparkles, Star, Stethoscope, Sun, UploadCloud, Users, X };
const refreshIcons = () => createIcons({ icons: PICKED });

const ACADEMIC_YEARS = [
  { number: 1, label: 'الفرقة الأولى', terms: [{ key: 'semester-1', label: 'الترم الأول' }, { key: 'semester-2', label: 'الترم الثاني' }] },
  { number: 2, label: 'الفرقة الثانية', terms: [{ key: 'semester-1', label: 'الترم الأول' }, { key: 'semester-2', label: 'الترم الثاني' }] },
  { number: 3, label: 'الفرقة الثالثة', terms: [{ key: 'women', label: 'ترم نسا' }, { key: 'children', label: 'ترم أطفال' }] },
  { number: 4, label: 'الفرقة الرابعة', terms: [{ key: 'psychology-management', label: 'ترم نفسية وإدارة' }, { key: 'geriatrics-community', label: 'ترم مسنين وصحة مجتمع' }] },
];

const CATALOG_URL = import.meta.env.VITE_CATALOG_URL || '/api/catalog';
const CACHE_KEY = 'athar_catalog_v2';
const STORE_KEY = 'athar_ui_v2';
const VAPID_PUBLIC_KEY = 'BLUrRczcQKKNqp3KhHYSerVPljKlwU2XP7hUdK7z5uIf2E49P-ZuPRea9O59z6bpzyxjC2UUIwmOWOSkFAK0khM';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = (u) => { try { const x = new URL(String(u || '')); return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : ''; } catch { return ''; } };
const driveId = (u) => {
  try {
    const x = new URL(u);
    if (x.hostname !== 'drive.google.com') return '';
    const id = (x.pathname.match(/\/file\/d\/([\w-]+)/) || [])[1] || x.searchParams.get('id') || '';
    return /^[\w-]{10,}$/.test(id) ? id : '';
  } catch { return ''; }
};
const iconFor = (name) => {
  const n = String(name || '');
  if (/تخرج/.test(n)) return 'graduation-cap';
  if (/وبائ/.test(n)) return 'microscope';
  if (/مسنين/.test(n)) return /عملي/.test(n) ? 'stethoscope' : (/طب/.test(n) ? 'activity' : 'heart-handshake');
  if (/مجتمع/.test(n)) return /عملي/.test(n) ? 'clipboard-check' : (/طب/.test(n) ? 'shield-plus' : 'users');
  if (/عملي/.test(n)) return 'stethoscope';
  return 'book-open';
};

let SUBJECTS = [];
let SUMMARIES = [];
let ready = false;
let loadError = false;

function mediaItem(x, i, total, kind) {
  const url = safeUrl(x && x.url);
  if (!url) return null;
  const raw = String((x && x.title) || '').trim() || (total > 1 ? (kind === 'pdf' ? 'ملف ' : 'فيديو ') + (i + 1) : (kind === 'pdf' ? 'ملف PDF' : 'فيديو'));
  return { title: esc(raw), url, driveId: kind === 'pdf' ? driveId(url) : '' };
}

function ingest(cat) {
  const now = Date.now();
  SUBJECTS = cat.subjects.map((s) => ({ id: s.id, name: esc(s.name), year: Number(s.academic_year), term: s.term, icon: iconFor(s.name) }));
  SUMMARIES = cat.summaries.map((m) => ({
    id: m.id,
    subjectId: m.subject_id,
    title: esc(m.title),
    english_title: esc(m.english_title),
    category: esc(m.category),
    keywords: (m.keywords || []).map(esc),
    createdAt: Date.parse(m.created_at) || 0,
    isNew: now - (Date.parse(m.created_at) || 0) < 7 * 864e5,
    drive_url: safeUrl(m.drive_url),
    pdfs: (m.pdfs || []).map((x, i, a) => mediaItem(x, i, a.length, 'pdf')).filter(Boolean),
    videos: (m.videos || []).map((x, i, a) => mediaItem(x, i, a.length, 'video')).filter(Boolean),
  })).sort((a, b) => b.createdAt - a.createdAt);
  SUMMARIES.forEach((m) => {
    if (!m.pdfs.length && !m.videos.length && driveId(m.drive_url)) m.pdfs = [mediaItem({ title: '', url: m.drive_url }, 0, 1, 'pdf')];
  });
}

const state = {
  view: 'home',
  selectedYear: 4,
  selectedTerm: 'geriatrics-community',
  selectedSubjectId: '',
  selectedSummaryId: '',
  myTerm: { year: 4, term: 'geriatrics-community' },
  email: '',
  name: '',
  search: '',
  activeCategory: 'الكل',
  favorites: [],
  lastReadId: '',
  push: false,
  termChosen: false,
  readerKind: 'pdf',
  readerItemIndex: { pdf: 0, video: 0 },
  readerFocus: false,
  dark: window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches,
};
try {
  const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
  if (saved) {
    if (saved.myTerm) state.myTerm = saved.myTerm;
    if (typeof saved.email === 'string') state.email = saved.email;
    if (typeof saved.name === 'string') state.name = saved.name;
    if (Array.isArray(saved.favorites)) state.favorites = saved.favorites;
    if (typeof saved.dark === 'boolean') state.dark = saved.dark;
    if (saved.lastReadId) state.lastReadId = saved.lastReadId;
    if (typeof saved.push === 'boolean') state.push = saved.push;
    if (typeof saved.termChosen === 'boolean') state.termChosen = saved.termChosen;
  }
} catch {}
state.selectedYear = state.myTerm.year;
state.selectedTerm = state.myTerm.term;

function persist() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      myTerm: state.myTerm, email: state.email, name: state.name,
      favorites: state.favorites, dark: state.dark, lastReadId: state.lastReadId, push: state.push, termChosen: state.termChosen,
    }));
  } catch {}
  schedulePushSync();
}

const directPdfs = (m) => m.pdfs.filter((p) => !p.driveId);
// The in-site reader is used only for videos, direct PDFs, or several files. A single Drive PDF opens on Drive.
const hasReader = (m) => directPdfs(m).length > 0 || m.videos.length > 0 || m.pdfs.length > 1;
const singleLink = (m) => (m.pdfs.length === 1 ? m.pdfs[0].url : m.drive_url);
let lastToggled = '';
let animateNext = true;
const getYearObj = (n) => ACADEMIC_YEARS.find((y) => y.number === Number(n));
const getTermObj = (y, t) => getYearObj(y)?.terms.find((item) => item.key === t);
const getSubject = (id) => SUBJECTS.find((s) => s.id === id);
const getSummary = (id) => SUMMARIES.find((m) => m.id === id);
const linkFor = (m) => hasReader(m) ? `${location.origin}/#/read/${m.id}` : singleLink(m);
function openSummary(id) {
  const m = getSummary(id);
  if (!m) return;
  if (hasReader(m)) navigate('reader', { summaryId: id });
  else { const u = singleLink(m); if (u) window.open(u, '_blank', 'noopener'); }
}

function applyTheme() {
  document.documentElement.classList.toggle('dark', state.dark);
  const btn = document.getElementById('themeBtn');
  if (btn) btn.innerHTML = `<i data-lucide="${state.dark ? 'sun' : 'moon'}" class="w-[18px] h-[18px]"></i>`;
  refreshIcons();
}
function toggleTheme() {
  state.dark = !state.dark;
  persist();
  applyTheme();
  refreshMenu();
}

function toggleFavorite(id, label) {
  const idx = state.favorites.indexOf(id);
  if (idx >= 0) {
    state.favorites.splice(idx, 1);
    showToast(`تمت إزالة ${label} من المفضلة`);
  } else {
    state.favorites.push(id);
    lastToggled = id;
    setTimeout(() => { lastToggled = ''; }, 700);
    showToast(`تم حفظ ${label} في المفضلة`);
  }
  persist();
  if (state.view === 'reader' && id === state.selectedSummaryId) { updateReaderTop(); updateNav(); }
  else render();
}


// ---------------------------------------------------------------- prototype views

function normalizeArabic(val) {
  return String(val || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}


function categoryStyle(cat) {
  const light = {
    'محاضرة': 'background: var(--primary-soft); color: var(--primary);',
    'عملي': 'background: #e8f3ea; color: #24683b;',
    'مراجعة': 'background: var(--gold-soft); color: var(--gold);',
    'بنك أسئلة': 'background: #efeaf9; color: #5b3ca3;',
  };
  const dark = {
    'محاضرة': 'background: rgba(99,183,177,.15); color: #7ac7c1;',
    'عملي': 'background: rgba(82,183,120,.15); color: #7ad99c;',
    'مراجعة': 'background: rgba(226,184,104,.15); color: #e8c47d;',
    'بنك أسئلة': 'background: rgba(167,139,250,.15); color: #c4b5fd;',
  };
  return (state.dark ? dark : light)[cat] || (state.dark ? dark['محاضرة'] : light['محاضرة']);
}


function showToast(msg) {
  const wrap = document.getElementById('toastWrap');
  wrap.innerHTML = `<div class="toast px-4 py-2.5 text-xs font-bold whitespace-nowrap">${msg}</div>`;
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => { wrap.innerHTML = ''; }, 2400);
}


function copyText(text, label) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast(label)).catch(() => fallbackCopy(text, label));
  } else {
    fallbackCopy(text, label);
  }
}


function fallbackCopy(text, label) {
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); showToast(label); } catch { showToast('تعذر النسخ'); }
  ta.remove();
}


function renderTermPickerList() {
  const list = document.getElementById('termPickerList');
  list.innerHTML = ACADEMIC_YEARS.map(y => `
    <div class="p-3 rounded-2xl border" style="background: var(--bg); border-color: var(--border);">
      <div class="font-heading text-xs font-extrabold mb-2" style="color: var(--text-muted);">${y.label}</div>
      <div class="grid grid-cols-2 gap-2">
        ${y.terms.map(t => {
          const selected = draftTerm.year === y.number && draftTerm.term === t.key;
          return `
            <button type="button" onclick="selectMyTerm(${y.number}, '${t.key}')" class="px-3 py-2.5 rounded-xl text-xs font-bold border transition text-center" style="${selected ? 'background: var(--primary); border-color: var(--primary); color: ' + (state.dark ? '#0c1716' : '#fff') : 'background: var(--surface); border-color: var(--border); color: var(--text);'}">
              ${t.label}
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `).join('');
}


function selectMyTerm(year, term) {
  draftTerm = { year, term };
  renderTermPickerList();
}


function openMyTerm() {
  navigate('term', { year: state.myTerm.year, term: state.myTerm.term });
}


function updateNav() {
  document.querySelectorAll('.nav-pill').forEach(el => {
    const key = el.dataset.nav;
    const active = (key === state.view) || (key === 'myterm' && state.view === 'term' && state.selectedYear === state.myTerm.year && state.selectedTerm === state.myTerm.term);
    el.style.background = active ? 'var(--primary-soft)' : 'transparent';
    el.style.color = active ? 'var(--primary)' : 'var(--text-muted)';
  });
  document.querySelectorAll('.mobile-nav-item').forEach(el => {
    const key = el.dataset.mnav;
    const active = (key === state.view) || (key === 'myterm' && state.view === 'term');
    el.classList.toggle('active', active);
  });
  document.getElementById('favDot').classList.toggle('hidden', state.favorites.length === 0);
}


function renderSummaryCard(item) {
  const subj = getSubject(item.subjectId);
  const isFav = state.favorites.includes(item.id);
  const pop = lastToggled === item.id ? ' fav-pop' : '';
  const external = !hasReader(item);
  return `
    <article class="card card-interactive press p-4 cursor-pointer" role="link" tabindex="0" onclick="openSummary('${item.id}')" onkeydown="if(event.key==='Enter'){openSummary('${item.id}')}">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-1.5 mb-1.5">
            ${subj ? `<span class="text-[11px] font-bold" style="color: var(--text-muted);">${subj.name}</span>` : ''}
            ${item.category ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold" style="${categoryStyle(item.category)}">${item.category}</span>` : ''}
            ${item.isNew ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold" style="background: var(--gold-soft); color: var(--gold);">جديد</span>` : ''}
          </div>
          <h3 class="font-heading text-[15px] font-bold leading-snug">${item.title}</h3>
          ${item.english_title ? `<p class="text-[11px] mt-0.5 mb-2.5" dir="ltr" style="color: var(--text-muted); text-align: right;">${item.english_title}</p>` : '<div class="mb-2.5"></div>'}
          <div class="flex flex-wrap items-center gap-2">
            ${item.pdfs.length ? `<span class="inline-flex items-center gap-1 px-2.5 h-7 rounded-full text-[11px] font-bold" style="background: var(--primary-soft); color: var(--primary);"><i data-lucide="file-text" class="w-3 h-3"></i> PDF${item.pdfs.length > 1 ? ` ×${item.pdfs.length}` : ''}</span>` : ''}
            ${item.videos.length ? `<span class="inline-flex items-center gap-1 px-2.5 h-7 rounded-full text-[11px] font-bold" style="background: var(--video-soft); color: var(--video);"><i data-lucide="play-circle" class="w-3 h-3"></i> فيديو${item.videos.length > 1 ? ` ×${item.videos.length}` : ''}</span>` : ''}
            ${external ? `<span class="inline-flex items-center gap-1 px-2.5 h-7 rounded-full text-[11px] font-bold" style="background: var(--surface-alt); color: var(--text-muted);"><i data-lucide="external-link" class="w-3 h-3"></i> يفتح على Drive</span>` : ''}
          </div>
        </div>
        <div class="flex flex-col gap-1.5 shrink-0">
          <button type="button" onclick="event.stopPropagation(); toggleFavorite('${item.id}', 'التلخيص')" class="icon-btn !w-9 !h-9" aria-label="حفظ في المفضلة">
            <i data-lucide="bookmark" class="w-4 h-4${pop}" style="${isFav ? 'color: var(--yellow); fill: var(--yellow);' : ''}"></i>
          </button>
          <button type="button" onclick="event.stopPropagation(); copyText(this.dataset.url, 'تم نسخ رابط التلخيص')" data-url="${esc(linkFor(item))}" class="icon-btn !w-9 !h-9" aria-label="نسخ الرابط">
            <i data-lucide="share-2" class="w-4 h-4"></i>
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderSearchResults() {
  const box = document.getElementById('searchResultsBox');
  if (!box) return;
  const q = normalizeArabic(state.search);
  if (!q) { box.innerHTML = ''; return; }
  const words = q.split(' ');
  const matches = SUMMARIES.filter(m => {
    const sName = getSubject(m.subjectId)?.name || '';
    const hay = normalizeArabic([m.title, m.english_title, m.category, sName, ...m.keywords].join(' '));
    return words.every(w => hay.includes(w));
  });
  box.innerHTML = `
    <div class="mt-3 space-y-2.5">
      <div class="flex items-center justify-between text-xs font-bold px-1" style="color: var(--text-muted);">
        <span>نتائج البحث</span>
        <span>${matches.length} نتيجة</span>
      </div>
      ${matches.length
        ? matches.map(renderSummaryCard).join('')
        : `<div class="card p-6 text-center text-sm" style="color: var(--text-muted);">ما لقيناش نتيجة مطابقة لـ «${esc(state.search)}». جرّب <strong style="color: var(--primary);">HTN</strong> أو <strong style="color: var(--primary);">PHC</strong>.</div>`
      }
    </div>
  `;
  refreshIcons();
}


function renderHome() {
  const myYear = getYearObj(state.myTerm.year);
  const myTerm = getTermObj(state.myTerm.year, state.myTerm.term);
  const myTermCount = SUBJECTS.filter(s => s.year === state.myTerm.year && s.term === state.myTerm.term).length;
  const lastRead = getSummary(state.lastReadId);
  const lastReadSubj = lastRead ? getSubject(lastRead.subjectId) : null;
  const recent = SUMMARIES.slice(0, 4);

  return `
    <div class="space-y-6">
      <!-- Calm Search-First Header -->
      <section class="pt-1">

        <div class="search-shell flex items-center gap-2.5 px-4 h-14">
          <i data-lucide="search" class="w-5 h-5 shrink-0" style="color: var(--primary);"></i>
          <input type="search" value="${esc(state.search)}" oninput="state.search=this.value; renderSearchResults();" placeholder="ابحث بالعربي أو الإنجليزي (مثال: ضغط الدم أو HTN)..." class="flex-1 bg-transparent border-0 text-sm font-medium focus:outline-none min-w-0" style="color: var(--text);" />
          ${state.search ? `<button type="button" onclick="state.search=''; render();" class="text-xs font-bold px-2 py-1 rounded-lg" style="color: var(--text-muted);">مسح</button>` : ''}
        </div>
        <div id="searchResultsBox"></div>
      </section>

      <!-- Current Term Banner (Saved locally on device) -->
      <section class="term-banner rounded-3xl p-5 sm:p-6 shadow-md">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2 mb-2">
              <span class="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full" style="background: rgba(255,255,255,0.16);">
                <i data-lucide="compass" class="w-3.5 h-3.5"></i> ترمك الحالي
              </span>
              <button type="button" onclick="openTermPicker()" class="text-[11px] underline opacity-90 hover:opacity-100">تغيير</button>
            </div>
            <h2 class="font-heading text-lg sm:text-xl font-extrabold">${myYear.label} · ${myTerm.label}</h2>
            <p class="text-xs opacity-90 mt-1">${myTermCount} مواد</p>
          </div>
          <button type="button" onclick="openMyTerm()" class="inline-flex items-center justify-center gap-2 px-5 h-11 rounded-2xl text-sm font-extrabold transition hover:scale-[1.02] active:scale-[0.98]" style="background: #fff; color: #154d4b;">
            افتح مواد ترمك
            <i data-lucide="arrow-left" class="w-4 h-4"></i>
          </button>
        </div>
      </section>

      <!-- Continue Reading Card (Huge Mobile UX Win) -->
      ${lastRead && hasReader(lastRead) ? `
        <section>
          <button type="button" onclick="navigate('reader', { summaryId: '${lastRead.id}' })" class="card card-interactive w-full p-4 text-right flex items-center gap-3.5" style="border-color: color-mix(in srgb, var(--gold) 35%, var(--border));">
            <div class="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style="background: var(--gold-soft); color: var(--gold);">
              <i data-lucide="history" class="w-5 h-5"></i>
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-[11px] font-bold" style="color: var(--gold);">كمّل مذاكرة · ${lastReadSubj?.name || ''}</div>
              <div class="font-heading text-sm font-extrabold truncate">${lastRead.title}</div>
            </div>
            <i data-lucide="arrow-left" class="w-4 h-4 shrink-0" style="color: var(--gold);"></i>
          </button>
        </section>
      ` : ''}

      <!-- 4 Academic Years -->
      <section>
        <div class="flex items-center justify-between mb-3">
          <h2 class="font-heading text-lg font-extrabold">الفرق الدراسية</h2>
        </div>
        <div class="year-grid grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${ACADEMIC_YEARS.map(y => {
            const count = SUBJECTS.filter(s => s.year === y.number).length;
            return `
              <button type="button" onclick="navigate('year', { year: ${y.number} })" class="card card-interactive p-4 text-right flex items-center gap-3.5 w-full">
                <div class="w-12 h-12 rounded-2xl flex items-center justify-center font-heading text-lg font-extrabold shrink-0" style="background: var(--primary-soft); color: var(--primary);">0${y.number}</div>
                <div class="flex-1 min-w-0">
                  <div class="font-heading text-base font-extrabold">${y.label}</div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0 text-xs font-bold" style="color: var(--text-muted);">
                  <span>${count} مواد</span>
                  <i data-lucide="chevron-left" class="w-4 h-4" style="color: var(--primary);"></i>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Recently Added -->
      <section>
        <div class="flex items-center justify-between mb-3">
          <h2 class="font-heading text-lg font-extrabold">آخر ما أُضيف</h2>
          <button type="button" onclick="navigate('favorites')" class="text-xs font-bold hover:underline" style="color: var(--primary);">مفضّلاتك (${state.favorites.length})</button>
        </div>
        <div class="space-y-3">
          ${recent.map(renderSummaryCard).join('') || '<div class="card p-6 text-center text-sm" style="color: var(--text-muted);">لسه مفيش تلخيصات منشورة.</div>'}
        </div>
      </section>
    </div>
  `;
}


function renderYear() {
  const y = getYearObj(state.selectedYear);
  return `
    <div class="space-y-5">
      <div class="flex items-center gap-2 text-xs font-bold" style="color: var(--text-muted);">
        <button type="button" onclick="navigate('home')" class="hover:underline">الرئيسية</button>
        <i data-lucide="chevron-left" class="w-3.5 h-3.5"></i>
        <span style="color: var(--text);">${y.label}</span>
      </div>
      <div>
        <h1 class="font-heading text-2xl font-extrabold">${y.label}</h1>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        ${y.terms.map(t => {
          const subjects = SUBJECTS.filter(s => s.year === y.number && s.term === t.key);
          return `
            <button type="button" onclick="navigate('term', { year: ${y.number}, term: '${t.key}' })" class="card card-interactive p-5 text-right w-full flex flex-col gap-3">
              <div class="w-11 h-11 rounded-2xl flex items-center justify-center" style="background: var(--primary-soft); color: var(--primary);">
                <i data-lucide="folder-open" class="w-5 h-5"></i>
              </div>
              <div>
                <div class="font-heading text-lg font-extrabold">${t.label}</div>
                <div class="text-xs mt-1" style="color: var(--text-muted);">${subjects.length} مواد متاحة</div>
              </div>
              <div class="inline-flex items-center gap-1 text-xs font-bold mt-auto" style="color: var(--primary);">
                استعرض المواد <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;
}


function renderTerm() {
  const y = getYearObj(state.selectedYear);
  const t = getTermObj(state.selectedYear, state.selectedTerm);
  const subjects = SUBJECTS.filter(s => s.year === y.number && s.term === t.key);
  return `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center gap-1.5 text-xs font-bold" style="color: var(--text-muted);">
        <button type="button" onclick="navigate('home')" class="hover:underline">الرئيسية</button>
        <i data-lucide="chevron-left" class="w-3.5 h-3.5"></i>
        <button type="button" onclick="navigate('year', { year: ${y.number} })" class="hover:underline">${y.label}</button>
        <i data-lucide="chevron-left" class="w-3.5 h-3.5"></i>
        <span style="color: var(--text);">${t.label}</span>
      </div>
      <div class="flex items-end justify-between gap-3">
        <div>
          <span class="text-xs font-bold" style="color: var(--primary);">${y.label}</span>
          <h1 class="font-heading text-2xl font-extrabold">${t.label}</h1>
        </div>
        <span class="text-xs font-bold px-3 py-1.5 rounded-full border" style="background: var(--surface); border-color: var(--border); color: var(--text-muted);">${subjects.length} مواد</span>
      </div>
      <div class="subject-grid grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${subjects.map(s => {
          const sCount = SUMMARIES.filter(m => m.subjectId === s.id).length;
          const isFav = state.favorites.includes(s.id);
          return `
            <div class="card card-interactive p-4 flex items-center gap-3.5">
              <button type="button" onclick="navigate('subject', { subjectId: '${s.id}' })" class="flex items-center gap-3.5 flex-1 text-right min-w-0">
                <div class="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style="background: var(--primary-soft); color: var(--primary);">
                  <i data-lucide="${s.icon}" class="w-5 h-5"></i>
                </div>
                <div class="min-w-0 flex-1">
                  <div class="font-heading text-[15px] font-bold truncate">${s.name}</div>
                  <div class="text-xs mt-0.5" style="color: var(--text-muted);">${sCount ? `${sCount} موضوعات متاحة` : 'قريبًا أول تلخيص'}</div>
                </div>
              </button>
              <button type="button" onclick="toggleFavorite('${s.id}', 'المادة')" class="icon-btn !w-9 !h-9 shrink-0" aria-label="حفظ المادة">
                <i data-lucide="bookmark" class="w-4 h-4" style="${isFav ? 'color: var(--yellow); fill: var(--yellow);' : ''}"></i>
              </button>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}


function renderSubject() {
  const s = getSubject(state.selectedSubjectId);
  const y = getYearObj(s.year);
  const t = getTermObj(s.year, s.term);
  const all = SUMMARIES.filter(m => m.subjectId === s.id);
  const cats = ['الكل', ...new Set(all.map(m => m.category).filter(Boolean))];
  const filtered = state.activeCategory === 'الكل' ? all : all.filter(m => m.category === state.activeCategory);
  const isFav = state.favorites.includes(s.id);

  return `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center gap-1.5 text-xs font-bold" style="color: var(--text-muted);">
        <button type="button" onclick="navigate('home')" class="hover:underline">الرئيسية</button>
        <i data-lucide="chevron-left" class="w-3.5 h-3.5"></i>
        <button type="button" onclick="navigate('term', { year: ${y.number}, term: '${t.key}' })" class="hover:underline">${t.label}</button>
        <i data-lucide="chevron-left" class="w-3.5 h-3.5"></i>
        <span style="color: var(--text);">${s.name}</span>
      </div>

      <div class="flex items-start justify-between gap-3">
        <div>
          <span class="text-xs font-bold" style="color: var(--primary);">${y.label} · ${t.label}</span>
          <h1 class="font-heading text-2xl font-extrabold mt-0.5">${s.name}</h1>
        </div>
        <button type="button" onclick="toggleFavorite('${s.id}', 'المادة')" class="icon-btn shrink-0" aria-label="حفظ المادة">
          <i data-lucide="bookmark" class="w-[18px] h-[18px]" style="${isFav ? 'color: var(--yellow); fill: var(--yellow);' : ''}"></i>
        </button>
      </div>

      ${cats.length > 1 ? `
        <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          ${cats.map(c => `<button type="button" onclick="state.activeCategory='${c}'; render();" class="chip ${state.activeCategory === c ? 'active' : ''}">${c}</button>`).join('')}
        </div>
      ` : ''}

      <div class="space-y-3">
        ${filtered.length
          ? filtered.map(renderSummaryCard).join('')
          : `<div class="card p-8 text-center text-sm" style="color: var(--text-muted);">لسه مفيش تلخيصات للمادة دي.</div>`
        }
      </div>
    </div>
  `;
}


function renderFavorites() {
  const favSubjs = SUBJECTS.filter(s => state.favorites.includes(s.id));
  const favSums = SUMMARIES.filter(m => state.favorites.includes(m.id));
  const total = favSubjs.length + favSums.length;
  return `
    <div class="space-y-5">
      <div>
        <h1 class="font-heading text-2xl font-extrabold">مفضلّاتك (${total})</h1>
      </div>
      ${!total ? `
        <div class="card p-8 text-center text-sm" style="color: var(--text-muted);">لسه ما حفظتش أي مادة أو تلخيص — اضغط النجمة للوصول السريع هنا.</div>
      ` : `
        ${favSubjs.length ? `
          <div>
            <h2 class="font-heading text-sm font-bold mb-2.5" style="color: var(--text-muted);">المواد</h2>
            <div class="subject-grid grid grid-cols-1 sm:grid-cols-2 gap-3">
              ${favSubjs.map(s => `
                <div class="card card-interactive p-3.5 flex items-center gap-3">
                  <button type="button" onclick="navigate('subject', { subjectId: '${s.id}' })" class="flex items-center gap-3 flex-1 text-right min-w-0">
                    <div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style="background: var(--primary-soft); color: var(--primary);">
                      <i data-lucide="${s.icon}" class="w-4 h-4"></i>
                    </div>
                    <span class="font-heading text-sm font-bold truncate">${s.name}</span>
                  </button>
                  <button type="button" onclick="toggleFavorite('${s.id}', 'المادة')" class="icon-btn !w-8 !h-8">
                    <i data-lucide="bookmark" class="w-4 h-4" style="color: var(--yellow); fill: var(--yellow);"></i>
                  </button>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
        ${favSums.length ? `
          <div>
            <h2 class="font-heading text-sm font-bold mb-2.5" style="color: var(--text-muted);">التلخيصات</h2>
            <div class="space-y-3">${favSums.map(renderSummaryCard).join('')}</div>
          </div>
        ` : ''}
      `}
    </div>
  `;
}



// ---------------------------------------------------------------- routing
let skipHash = false;
function hashFor() {
  switch (state.view) {
    case 'year': return `#/year/${state.selectedYear}`;
    case 'term': return `#/term/${state.selectedYear}/${state.selectedTerm}`;
    case 'subject': return `#/subject/${state.selectedSubjectId}`;
    case 'reader': return `#/read/${state.selectedSummaryId}`;
    case 'favorites': return '#/favorites';
    case 'about': return '#/about';
    default: return '#/';
  }
}
function openReaderState(id) {
  const m = getSummary(id);
  state.selectedSummaryId = id;
  state.readerItemIndex = { pdf: 0, video: 0 };
  if (m) {
    state.lastReadId = id;
    state.readerKind = m.pdfs.length ? 'pdf' : 'video';
    persist();
  }
}
function leaveFocus() {
  if (state.readerFocus) {
    state.readerFocus = false;
    document.body.classList.remove('reader-focus');
  }
}
function applyHash() {
  const [v, a, b] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  leaveFocus();
  if (v === 'year' && getYearObj(a)) { state.view = 'year'; state.selectedYear = Number(a); }
  else if (v === 'term' && getTermObj(a, b)) { state.view = 'term'; state.selectedYear = Number(a); state.selectedTerm = b; }
  else if (v === 'subject' && a) { state.view = 'subject'; state.selectedSubjectId = a; state.activeCategory = 'الكل'; }
  else if (v === 'read' && a) { state.view = 'reader'; openReaderState(a); }
  else if (v === 'favorites' || v === 'about') state.view = v;
  else state.view = 'home';
}
function navigate(view, params = {}) {
  leaveFocus();
  state.view = view;
  if (params.year) state.selectedYear = params.year;
  if (params.term) state.selectedTerm = params.term;
  if (params.subjectId) { state.selectedSubjectId = params.subjectId; state.activeCategory = 'الكل'; }
  if (params.summaryId) openReaderState(params.summaryId);
  const h = hashFor();
  if (location.hash !== h) { skipHash = true; location.hash = h; }
  animateNext = true;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
window.addEventListener('hashchange', () => {
  if (skipHash) { skipHash = false; return; }
  applyHash();
  animateNext = true;
  render();
  window.scrollTo({ top: 0 });
});

// ---------------------------------------------------------------- reader
function toEmbed(raw) {
  let url;
  try { url = new URL(raw); } catch { return { kind: 'link' }; }
  const host = url.hostname.replace(/^www\.|^m\./, '');
  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const parts = url.pathname.split('/').filter(Boolean);
    const id = host === 'youtu.be' ? parts[0] : (url.searchParams.get('v') || (['shorts', 'embed', 'live'].includes(parts[0]) ? parts[1] : ''));
    if (id && /^[\w-]{6,20}$/.test(id)) return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}?rel=0` };
  }
  if (host === 'drive.google.com') {
    const id = driveId(raw);
    if (id) return { kind: 'iframe', src: `https://drive.google.com/file/d/${id}/preview` };
  }
  if (/\.(mp4|webm|ogv|m4v|mov)$/i.test(url.pathname)) return { kind: 'file', src: raw };
  return { kind: 'link' };
}

function readerCtx() {
  const m = getSummary(state.selectedSummaryId);
  const subj = getSubject(m.subjectId);
  const kind = (state.readerKind === 'video' && m.videos.length) ? 'video' : (m.pdfs.length ? 'pdf' : 'video');
  const items = kind === 'pdf' ? m.pdfs : m.videos;
  const activeIdx = Math.min(state.readerItemIndex[kind] || 0, items.length - 1);
  return { m, subj, kind, items, activeIdx, cur: items[activeIdx] };
}

function readerTopHtml(m, subj) {
  const isFav = state.favorites.includes(m.id);
  return `
    <div class="flex items-center justify-between gap-2">
      <button type="button" onclick="navigate('subject', { subjectId: '${m.subjectId}' })" class="inline-flex items-center gap-1.5 text-xs font-bold px-3 h-10 rounded-xl border" style="background: var(--surface); border-color: var(--border); color: var(--text);">
        <i data-lucide="arrow-right" class="w-4 h-4"></i>
        رجوع
      </button>
      <div class="flex items-center gap-1.5">
        <button type="button" onclick="toggleReaderFocus()" class="inline-flex items-center gap-1.5 px-3 h-10 rounded-xl border text-xs font-bold" style="${state.readerFocus ? 'background: var(--primary); border-color: var(--primary); color: ' + (state.dark ? '#0c1716' : '#fff') : 'background: var(--surface); border-color: var(--border); color: var(--text);'}">
          <i data-lucide="${state.readerFocus ? 'minimize-2' : 'maximize-2'}" class="w-3.5 h-3.5"></i>
          ${state.readerFocus ? 'إنهاء التركيز' : 'وضع التركيز'}
        </button>
        <button type="button" onclick="toggleFavorite('${m.id}', 'التلخيص')" class="icon-btn" aria-label="حفظ في المفضلة">
          <i data-lucide="bookmark" class="w-4 h-4" style="${isFav ? 'color: var(--yellow); fill: var(--yellow);' : ''}"></i>
        </button>
        <button type="button" onclick="copyText(this.dataset.url, 'تم نسخ رابط التلخيص')" data-url="${esc(linkFor(m))}" class="icon-btn" aria-label="مشاركة">
          <i data-lucide="share-2" class="w-4 h-4"></i>
        </button>
      </div>
    </div>
    <div class="px-1 mt-4">
      <div class="flex flex-wrap items-center gap-1.5 mb-1">
        ${subj ? `<span class="text-xs font-bold" style="color: var(--primary);">${subj.name}</span>` : ''}
        ${m.category ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold" style="${categoryStyle(m.category)}">${m.category}</span>` : ''}
      </div>
      <h1 class="font-heading text-xl sm:text-2xl font-extrabold leading-snug">${m.title}</h1>
      ${m.english_title ? `<p class="text-xs mt-0.5" dir="ltr" style="color: var(--text-muted); text-align: right;">${m.english_title}</p>` : ''}
    </div>`;
}

function renderReader() {
  const { m, subj, kind, items, activeIdx } = readerCtx();
  const seg = (k, icon, label, count) => `
    <button type="button" onclick="setReaderKind('${k}')" class="flex items-center justify-center gap-2 h-11 rounded-xl text-xs font-extrabold transition" style="${kind === k ? 'background: var(--primary); color: ' + (state.dark ? '#0c1716' : '#fff') : 'color: var(--text-muted);'}">
      <i data-lucide="${icon}" class="w-4 h-4"></i>
      ${label} (${count})
    </button>`;
  return `
    <div class="space-y-4">
      <div id="readerTop">${readerTopHtml(m, subj)}</div>
      ${m.pdfs.length && m.videos.length ? `
        <div class="p-1 rounded-2xl border grid grid-cols-2 gap-1" style="background: var(--surface); border-color: var(--border);">
          ${seg('pdf', 'file-text', 'ملفات PDF', m.pdfs.length)}
          ${seg('video', 'play-circle', 'فيديوهات', m.videos.length)}
        </div>` : ''}
      ${items.length > 1 ? `
        <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          ${items.map((it, idx) => `<button type="button" onclick="setReaderItem('${kind}', ${idx})" class="chip ${idx === activeIdx ? 'active' : ''}">${it.title}</button>`).join('')}
        </div>` : ''}
      <div id="mediaSlot"></div>
    </div>`;
}

function updateReaderTop() {
  const el = document.getElementById('readerTop');
  const m = getSummary(state.selectedSummaryId);
  if (!el || !m) return;
  el.innerHTML = readerTopHtml(m, getSubject(m.subjectId));
  refreshIcons();
}
function toggleReaderFocus() {
  state.readerFocus = !state.readerFocus;
  document.body.classList.toggle('reader-focus', state.readerFocus);
  updateReaderTop();
}
function setReaderKind(k) { state.readerKind = k; render(); }
function setReaderItem(k, i) { state.readerItemIndex[k] = i; render(); }

let media = { key: '', el: null, unmount: null, dead: false };
function releaseMedia() {
  media.dead = true;
  try { media.unmount && media.unmount(); } catch {}
  media = { key: '', el: null, unmount: null, dead: false };
}
function driveEmbedHtml(cur) {
  return `
    <div class="card p-6 text-center space-y-4">
      <div class="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center" style="background: var(--primary-soft); color: var(--primary);"><i data-lucide="file-text" class="w-7 h-7"></i></div>
      <div class="font-heading font-bold text-[15px]">${cur.title}</div>
      <div class="flex flex-col gap-2.5">
        <a href="${esc(cur.url)}" target="_blank" rel="noopener" class="btn-primary inline-flex items-center justify-center gap-2 px-6 h-12 text-sm"><i data-lucide="external-link" class="w-4 h-4"></i> فتح الملف</a>
      </div>
    </div>`;
}
function videoEmbedHtml(cur) {
  const e = toEmbed(cur.url);
  if (e.kind === 'iframe') return `<div class="card overflow-hidden"><div class="video-frame"><iframe src="${esc(e.src)}" title="${cur.title}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div></div>`;
  if (e.kind === 'file') return `<div class="card overflow-hidden"><div class="video-frame"><video src="${esc(e.src)}" controls playsinline preload="metadata" title="${cur.title}"></video></div></div>`;
  return `<a href="${esc(cur.url)}" target="_blank" rel="noopener" class="btn-primary inline-flex items-center gap-2 px-5 h-11 text-sm"><i data-lucide="external-link" class="w-4 h-4"></i> فتح الفيديو</a>`;
}
function mountReaderMedia() {
  const slot = document.getElementById('mediaSlot');
  if (!slot) return;
  const { m, kind, cur } = readerCtx();
  const key = `${m.id}|${kind}|${cur.url}`;
  if (media.key === key && media.el) { slot.replaceWith(media.el); return; }
  releaseMedia();
  const host = document.createElement('div');
  const mine = { key, el: host, unmount: null, dead: false };
  media = mine;
  if (kind === 'video') host.innerHTML = videoEmbedHtml(cur);
  else if (cur.driveId) host.innerHTML = driveEmbedHtml(cur);
  else {
    host.innerHTML = '<div class="card p-6 text-center text-sm" style="color: var(--text-muted);">جاري تحميل الملف...</div>';
    import('./pdf-island').then(({ mountPdf }) => {
      if (mine.dead) return;
      host.innerHTML = '';
      mine.unmount = mountPdf(host, cur.url, cur.title.replace(/&[a-z#0-9]+;/g, ''));
    }).catch(() => { host.innerHTML = `<a href="${esc(cur.url)}" target="_blank" rel="noopener" class="btn-primary inline-flex items-center gap-2 px-5 h-11 text-sm">فتح الملف</a>`; });
  }
  slot.replaceWith(host);
}

function renderAbout() {
  return `
    <div class="max-w-2xl mx-auto">
      <div class="card p-6 sm:p-8 text-center">
        <div class="w-16 h-16 rounded-3xl mx-auto mb-4 flex items-center justify-center font-heading text-2xl font-extrabold" style="background: var(--primary-soft); color: var(--primary);">أثر</div>
        <h1 class="font-heading text-2xl font-extrabold">عن Mr Eslam</h1>
        <p class="text-sm font-bold mt-2" style="color: var(--primary);">أؤمن إن المعرفة لما تتشارك، أثرها بيكبر.</p>
        <p class="text-sm mt-4 leading-relaxed" style="color: var(--text-muted);">
          من هنا بدأت فكرة «أثر»: مساحة بسيطة وهادئة تجمع التلخيصات والشروحات في مكان واحد، لتوصل المعلومة لكل طالب بأسرع وأريح شكل.
        </p>
      </div>
    </div>`;
}

function panel(html) { return `<div class="card p-8 text-center text-sm" style="color: var(--text-muted);">${html}</div>`; }

function render() {
  const root = document.getElementById('viewRoot');
  if (!ready) {
    releaseMedia();
    root.innerHTML = loadError
      ? panel('تعذّر تحميل المحتوى الآن.<br><button type="button" onclick="loadCatalog()" class="btn-primary mt-4 px-5 h-10 text-xs">إعادة المحاولة</button>')
      : '<div class="space-y-3">' + '<div class="card skeleton" style="height:88px"></div>'.repeat(4) + '</div>';
    updateNav();
    return;
  }
  const rm = state.view === 'reader' ? getSummary(state.selectedSummaryId) : null;
  const missing = (state.view === 'subject' && !getSubject(state.selectedSubjectId)) || (state.view === 'reader' && (!rm || (!hasReader(rm) && !rm.pdfs.length)));
  if (state.view !== 'reader' || missing) releaseMedia();
  if (missing) root.innerHTML = panel('المحتوى المطلوب غير متاح هنا.<br>' + (rm && singleLink(rm)
    ? `<a href="${esc(singleLink(rm))}" target="_blank" rel="noopener" class="btn-primary inline-flex items-center mt-4 px-5 h-10 text-xs">فتح على Drive</a>`
    : '<button type="button" onclick="navigate(\'home\')" class="btn-primary mt-4 px-5 h-10 text-xs">الرئيسية</button>'));
  else if (state.view === 'home') root.innerHTML = renderHome();
  else if (state.view === 'year') root.innerHTML = renderYear();
  else if (state.view === 'term') root.innerHTML = renderTerm();
  else if (state.view === 'subject') root.innerHTML = renderSubject();
  else if (state.view === 'reader') root.innerHTML = renderReader();
  else if (state.view === 'favorites') root.innerHTML = renderFavorites();
  else if (state.view === 'about') root.innerHTML = renderAbout();
  if (animateNext && root.firstElementChild) root.firstElementChild.classList.add('anim-in');
  animateNext = false;
  if (state.view === 'reader' && !missing) mountReaderMedia();
  if (state.view === 'home' && state.search) renderSearchResults();
  updateNav();
  refreshIcons();
}

// ---------------------------------------------------------------- term + registration
let draftTerm = { year: 4, term: 'geriatrics-community' };
function openTermPicker() {
  draftTerm = { year: state.myTerm.year, term: state.myTerm.term };
  renderTermPickerList();
  document.getElementById('prefsName').value = state.name || '';
  document.getElementById('prefsEmail').value = state.email || '';
  document.getElementById('termModal').classList.remove('hidden');
  refreshIcons();
}
function closeTermPicker() { document.getElementById('termModal').classList.add('hidden'); pendingEnablePush = false; }
async function postJson(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.ok) throw new Error('request failed');
  return data;
}
async function saveTermPreferences(e) {
  e.preventDefault();
  const resumePush = pendingEnablePush;
  const name = document.getElementById('prefsName').value.trim();
  const email = document.getElementById('prefsEmail').value.trim().toLowerCase();
  const hp = document.getElementById('prefsHp').value;
  if (email || name) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { showToast('اكتب بريد إلكتروني صحيح'); document.getElementById('prefsEmail').focus(); return; }
    if (name.length < 2) { showToast('اكتب اسمك'); document.getElementById('prefsName').focus(); return; }
  }
  state.myTerm = { year: draftTerm.year, term: draftTerm.term };
  state.termChosen = true;
  state.email = email;
  state.name = name;
  persist();
  const btn = document.getElementById('prefsSubmit');
  if (email) {
    btn.disabled = true;
    try {
      const data = await postJson('/api/register', { email, name, year: state.myTerm.year, term: state.myTerm.term, hp });
      showToast(data.status === 'created' ? 'تم الحفظ، وبعتنالك رسالة ترحيب' : 'تم تحديث بياناتك');
    } catch {
      showToast('اتحفظ ترمك على جهازك، وتعذّر حفظ بياناتك الآن. جرّب بعد قليل');
    }
    btn.disabled = false;
  } else {
    showToast(`تم حفظ ترمك: ${getYearObj(state.myTerm.year).label} · ${getTermObj(state.myTerm.year, state.myTerm.term).label}`);
  }
  closeTermPicker();
  render();
  if (resumePush) enableNotifications();
}

// ---------------------------------------------------------------- suggest a summary (link only)
function openSuggestModal() {
  document.getElementById('sugYear').innerHTML = ACADEMIC_YEARS.map((y) => `<option value="${y.number}" ${y.number === state.myTerm.year ? 'selected' : ''}>${y.label}</option>`).join('');
  onSuggestYearChange(state.myTerm.term);
  const cats = [...new Set(SUMMARIES.map((m) => m.category).filter(Boolean))];
  document.getElementById('sugCategoryWrap').classList.toggle('hidden', cats.length === 0);
  document.getElementById('sugCategory').innerHTML = '<option value="">بدون تصنيف</option>' + cats.map((c) => `<option value="${c}">${c}</option>`).join('');
  document.getElementById('suggestModal').classList.remove('hidden');
  refreshIcons();
}
function closeSuggestModal() { document.getElementById('suggestModal').classList.add('hidden'); }
function onSuggestYearChange(preferredTerm) {
  const y = getYearObj(document.getElementById('sugYear').value);
  const tSel = document.getElementById('sugTerm');
  tSel.innerHTML = y.terms.map((t) => `<option value="${t.key}">${t.label}</option>`).join('');
  if (typeof preferredTerm === 'string' && y.terms.some((t) => t.key === preferredTerm)) tSel.value = preferredTerm;
  onSuggestTermChange();
}
function onSuggestTermChange() {
  const year = Number(document.getElementById('sugYear').value);
  const term = document.getElementById('sugTerm').value;
  const subs = SUBJECTS.filter((s) => s.year === year && s.term === term);
  document.getElementById('sugSubject').innerHTML = subs.length ? subs.map((s) => `<option value="${s.id}">${s.name}</option>`).join('') : '<option value="">—</option>';
}
async function submitSuggestion(e) {
  e.preventDefault();
  const url = document.getElementById('sugUrl').value.trim();
  if (!/^https:\/\/\S+$/i.test(url)) { showToast('اكتب رابطًا صحيحًا يبدأ بـ https'); return; }
  const subSel = document.getElementById('sugSubject');
  const btn = document.getElementById('sugSubmit');
  btn.disabled = true;
  try {
    await postJson('/api/suggest', {
      title: document.getElementById('sugTitle').value.trim(),
      year: Number(document.getElementById('sugYear').value),
      term: document.getElementById('sugTerm').value,
      subject: subSel.selectedOptions[0] ? subSel.selectedOptions[0].textContent : '',
      category: document.getElementById('sugCategory').value,
      url,
      hp: document.getElementById('sugHp').value,
    });
    showToast('وصل اقتراحك، شكرًا ليك');
    document.getElementById('suggestForm').reset();
    closeSuggestModal();
  } catch {
    showToast('تعذّر إرسال الاقتراح الآن. جرّب بعد قليل');
  }
  btn.disabled = false;
}


// ---------------------------------------------------------------- menu + install
let deferredPrompt = null;
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; refreshMenu(); });
window.addEventListener('appinstalled', () => { deferredPrompt = null; refreshMenu(); showToast('تم تثبيت أثر'); });

const menuRowCls = 'w-full flex items-center gap-3 px-4 h-14 text-right transition active:opacity-70';
function menuRow(icon, label, onclick, trailing = '') {
  return `<button type="button" onclick="${onclick}" class="${menuRowCls}">
    <span class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style="background: var(--primary-soft); color: var(--primary);"><i data-lucide="${icon}" class="w-[18px] h-[18px]"></i></span>
    <span class="flex-1 text-sm font-bold">${label}</span>${trailing}
  </button>`;
}
function renderMenuBody() {
  const y = getYearObj(state.myTerm.year);
  const tm = getTermObj(state.myTerm.year, state.myTerm.term);
  const sw = `<span class="relative inline-block w-11 h-6 rounded-full shrink-0" style="background: ${state.dark ? 'var(--primary)' : 'var(--border)'};"><span class="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all" style="${state.dark ? 'right: 2px;' : 'right: 22px;'}"></span></span>`;
  const rows = [];
  if (!isStandalone()) rows.push(menuRow('smartphone', 'تثبيت التطبيق', 'installApp()'));
  if (pushSupported() || (isIOS() && !isStandalone())) {
    const on = pushOn();
    rows.push(menuRow(on ? 'bell-off' : 'bell', on ? 'إيقاف الإشعارات' : 'تفعيل الإشعارات', on ? 'disableNotifications()' : 'enableNotifications()',
      on ? '<span class="text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0" style="background: var(--primary-soft); color: var(--primary);">مفعّلة</span>' : ''));
  }
  rows.push(menuRow('plus-circle', 'اقترح ملخص', 'closeMenu(); openSuggestModal()'));
  rows.push(menuRow('info', 'عن Mr Eslam', "closeMenu(); navigate('about')"));
  rows.push(menuRow(state.dark ? 'sun' : 'moon', 'الوضع الليلي', 'toggleTheme()', sw));
  return `
    <button type="button" onclick="closeMenu(); openTermPicker()" class="card press w-full p-4 text-right flex items-center gap-3">
      <span class="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0" style="background: var(--primary-soft); color: var(--primary);"><i data-lucide="compass" class="w-5 h-5"></i></span>
      <span class="flex-1 min-w-0">
        <span class="block text-[11px] font-bold" style="color: var(--text-muted);">فرقتك وترمك</span>
        <span class="block text-sm font-extrabold truncate">${y ? y.label : ''} · ${tm ? tm.label : ''}</span>
      </span>
      <i data-lucide="chevron-left" class="w-4 h-4 shrink-0" style="color: var(--text-muted);"></i>
    </button>
    <div class="card divide-y" style="--tw-divide-color: var(--border);">${rows.join('')}</div>`;
}
function refreshMenu() {
  const body = document.getElementById('menuBody');
  const drawer = document.getElementById('menuDrawer');
  if (!body || !drawer || drawer.classList.contains('hidden')) return;
  body.innerHTML = renderMenuBody();
  refreshIcons();
}
function openMenu() {
  document.getElementById('menuBody').innerHTML = renderMenuBody();
  document.getElementById('menuDrawer').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  refreshIcons();
}
function closeMenu() {
  document.getElementById('menuDrawer').classList.add('hidden');
  document.body.style.overflow = '';
}
function openInfo(title, bodyHtml) {
  document.getElementById('infoTitle').textContent = title;
  document.getElementById('infoBody').innerHTML = bodyHtml;
  document.getElementById('infoModal').classList.remove('hidden');
  refreshIcons();
}
function closeInfo() { document.getElementById('infoModal').classList.add('hidden'); }
async function installApp() {
  if (deferredPrompt) {
    const p = deferredPrompt;
    deferredPrompt = null;
    p.prompt();
    try { await p.userChoice; } catch {}
    refreshMenu();
    return;
  }
  closeMenu();
  const step = (n, icon, text) => `<li class="flex items-start gap-3"><span class="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-extrabold" style="background: var(--primary-soft); color: var(--primary);">${n}</span><span class="text-sm leading-relaxed pt-1">${text}</span></li>`;
  openInfo('تثبيت أثر على جهازك', isIOS()
    ? `<ol class="space-y-4">${step(1, '', 'افتح الموقع من متصفح <b>Safari</b>.')}${step(2, '', 'اضغط زر <b>المشاركة</b> في شريط المتصفح.')}${step(3, '', 'اختار <b>إضافة إلى الشاشة الرئيسية</b>، وبعدها <b>إضافة</b>.')}</ol>`
    : `<ol class="space-y-4">${step(1, '', 'افتح قائمة المتصفح (النقط الثلاث ⋮).')}${step(2, '', 'اختار <b>تثبيت التطبيق</b> أو <b>إضافة إلى الشاشة الرئيسية</b>.')}</ol>`);
}

// ---------------------------------------------------------------- push notifications
let pendingEnablePush = false;
let lastPushSig = '';
let pushTimer = null;
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const urlB64ToU8 = (b64) => {
  const raw = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};
const termKey = () => `${state.myTerm.year}:${state.myTerm.term}`;
const favSubjectIds = () => state.favorites.filter((id) => SUBJECTS.some((s) => s.id === id));
const pushSig = () => termKey() + '|' + favSubjectIds().slice().sort().join(',');
const postPush = (action, subscription) => postJson('/api/push', { action, subscription, term: termKey(), favs: favSubjectIds() });
const pushOn = () => state.push && pushSupported() && Notification.permission === 'granted';

async function enableNotifications() {
  if (!pushSupported()) {
    closeMenu();
    openInfo('الإشعارات على الآيفون', isIOS() && !isStandalone()
      ? '<p class="text-sm leading-relaxed mb-4">الإشعارات بتشتغل على الآيفون بعد تثبيت أثر على الشاشة الرئيسية، وبعدها افتحه من الأيقونة وفعّل الإشعارات من القائمة.</p><button type="button" onclick="closeInfo(); installApp()" class="btn-primary w-full h-12 text-sm">طريقة التثبيت</button>'
      : '<p class="text-sm leading-relaxed">متصفحك الحالي مش بيدعم الإشعارات.</p>');
    return;
  }
  if (!state.termChosen) {
    pendingEnablePush = true;
    closeMenu();
    showToast('اختار فرقتك وترمك الأول');
    openTermPicker();
    return;
  }
  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      showToast(permission === 'denied' ? 'الإشعارات مقفولة من إعدادات المتصفح' : 'لم يتم تفعيل الإشعارات');
      return;
    }
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToU8(VAPID_PUBLIC_KEY) });
    await postPush('subscribe', sub.toJSON());
    state.push = true;
    lastPushSig = pushSig();
    persist();
    showToast('تم تفعيل الإشعارات');
    refreshMenu();
  } catch {
    showToast('تعذّر تفعيل الإشعارات الآن. جرّب بعد قليل');
  }
}
async function disableNotifications() {
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      const json = sub.toJSON();
      await sub.unsubscribe();
      try { await postPush('unsubscribe', json); } catch {}
    }
  } catch {}
  state.push = false;
  persist();
  showToast('تم إيقاف الإشعارات');
  refreshMenu();
}
function schedulePushSync() {
  if (!state.push) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(async () => {
    if (pushSig() === lastPushSig) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (!sub) return;
      await postPush('subscribe', sub.toJSON());
      lastPushSig = pushSig();
    } catch {}
  }, 1500);
}
async function ensurePushOnLoad() {
  if (!state.push || !pushSupported()) return;
  if (Notification.permission !== 'granted') { state.push = false; persist(); return; }
  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToU8(VAPID_PUBLIC_KEY) });
    await postPush('subscribe', sub.toJSON());
    lastPushSig = pushSig();
  } catch {}
}

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));

// ---------------------------------------------------------------- boot
async function loadCatalog() {
  loadError = false;
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (cached && Array.isArray(cached.subjects) && Array.isArray(cached.summaries)) { ingest(cached); ready = true; }
  } catch {}
  render();
  try {
    const r = await fetch(CATALOG_URL, { headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(String(r.status));
    const cat = await r.json();
    if (!cat || !Array.isArray(cat.subjects) || !Array.isArray(cat.summaries)) throw new Error('shape');
    ingest(cat);
    ready = true;
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(cat)); } catch {}
  } catch {
    if (!ready) loadError = true;
  }
  if (!(state.view === 'reader' && media.el)) render();
  if (ready && !pushChecked) { pushChecked = true; ensurePushOnLoad(); }
}
let pushChecked = false;

Object.assign(window, {
  state, navigate, render, esc, loadCatalog,
  openMyTerm, openTermPicker, closeTermPicker, selectMyTerm, saveTermPreferences,
  openSuggestModal, closeSuggestModal, onSuggestYearChange, onSuggestTermChange, submitSuggestion,
  toggleTheme, toggleFavorite, copyText, showToast, renderSearchResults,
  toggleReaderFocus, setReaderKind, setReaderItem,
  openSummary, openMenu, closeMenu, openInfo, closeInfo, installApp, enableNotifications, disableNotifications,
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeTermPicker(); closeSuggestModal(); closeMenu(); closeInfo(); }
});
applyTheme();
applyHash();
loadCatalog();
