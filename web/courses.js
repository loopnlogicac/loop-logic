// Course catalog: search and filter the Loop & Logic courses.
import { getLang, applyI18n, mountNav, el, num, errorBox } from './common.js';
import { courseCard } from './ui.js';
import { courseAccess } from './course-access.js';

const T = {
  en: {
    tagline: 'Learn with purpose', foot: 'Loop & Logic · answers come only from reviewed notes and approved websites',
    title: 'Courses', sub: (n, v) => `${n} university courses with ${v} Bangla video lessons. Courses marked “Lessons + labs” also have adaptive lessons with select-to-ask help and a hands-on lab.`,
    search: 'Search courses, e.g. “OS”, “MAT-101”, “ডেটা”', all: 'All', adaptiveOnly: 'With lessons and labs only',
    adaptive: 'Lessons + labs', videoOnly: 'Video course', videos: 'videos', lessonsLabs: (l, b) => `${l} ${l === '1' ? 'lesson' : 'lessons'} · ${b} ${b === '1' ? 'lab' : 'labs'}`,
    none: 'No course matches that search.', clear: 'Clear filters', count: (n) => `${n} courses`,
    access: 'Price', accessAll: 'All', free: 'Free', paid: 'Premium', buy: 'Buy', samples: 'Free demos',
    noPaid: 'Premium courses are coming soon. Meanwhile, all our video courses and tutorials are free.',
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', foot: 'লুপ অ্যান্ড লজিক · উত্তর আসে শুধু পর্যালোচিত নোট আর অনুমোদিত ওয়েবসাইট থেকে',
    title: 'কোর্স', sub: (n, v) => `${n}টি বিশ্ববিদ্যালয় কোর্স, ${v}টি বাংলা ভিডিও লেসন। “পাঠ + ল্যাব” চিহ্নিত কোর্সে সিলেক্ট করে প্রশ্ন করার সুবিধাসহ অ্যাডাপটিভ পাঠ আর হাতে-কলমে ল্যাবও আছে।`,
    search: 'কোর্স খোঁজো, যেমন “OS”, “MAT-101”, “ডেটা”', all: 'সব', adaptiveOnly: 'শুধু পাঠ ও ল্যাবসহ',
    adaptive: 'পাঠ + ল্যাব', videoOnly: 'ভিডিও কোর্স', videos: 'ভিডিও', lessonsLabs: (l, b) => `${l}টি পাঠ · ${b}টি ল্যাব`,
    none: 'এই খোঁজে কোনো কোর্স মেলেনি।', clear: 'ফিল্টার মুছে দাও', count: (n) => `${n}টি কোর্স`,
    access: 'দাম', accessAll: 'সব', free: 'ফ্রি', paid: 'প্রিমিয়াম', buy: 'কিনো', samples: 'ফ্রি ডেমো',
    noPaid: 'প্রিমিয়াম কোর্স শিগগিরই আসছে। এর মধ্যে আমাদের সব ভিডিও কোর্স আর টিউটোরিয়াল ফ্রি।',
  },
};
const t = () => T[getLang()];
const params = new URLSearchParams(location.search);
const state = { q: params.get('q') ?? '', subject: 'all', adaptiveOnly: false, access: ['free', 'paid'].includes(params.get('access')) ? params.get('access') : 'all' };

/** Keep the Free / Paid choice in the address, so it can be shared. */
function syncUrl() {
  const u = new URL(location.href);
  if (state.access === 'all') u.searchParams.delete('access'); else u.searchParams.set('access', state.access);
  history.replaceState(null, '', u.pathname + u.search + u.hash);
}
let data = null;
const main = document.getElementById('main');

function matches(c) {
  if (state.subject !== 'all' && c.subject !== state.subject) return false;
  if (state.adaptiveOnly && !c.adaptive) return false;
  if (state.access !== 'all' && (state.access === 'paid') !== courseAccess(c).paid) return false;
  const q = state.q.trim().toLowerCase();
  if (!q) return true;
  return [c.title, c.blurb, c.code ?? '', c.subjectName, c.id.replace(/-/g, ' ')].join(' ').toLowerCase().includes(q);
}

function render() {
  const L = t();
  applyI18n(L);
  document.title = `${L.title} · Loop & Logic`;
  const totalVideos = data.totals?.videos ?? data.courses.reduce((n, c) => n + c.videos, 0);
  const input = el('input', { type: 'search', value: state.q, placeholder: L.search, 'aria-label': L.search });
  input.addEventListener('input', () => { state.q = input.value; drawGrid(); });
  const chips = el('div', { class: 'fchips', role: 'group', 'aria-label': 'Subject' },
    ...[{ id: 'all', name: L.all }, ...data.subjects].map((s) => el('button', { type: 'button', 'aria-pressed': String(state.subject === s.id), text: s.name, onclick: () => { state.subject = s.id; render(); } })));
  const only = el('label', { class: 'toggle' }, el('input', { type: 'checkbox', checked: state.adaptiveOnly || null, onchange: (e) => { state.adaptiveOnly = e.target.checked; drawGrid(); } }), L.adaptiveOnly);
  const grid = el('div', { class: 'grid', id: 'grid' });
  const count = el('p', { class: 'muted small', id: 'count' });
  const accessChips = el('div', { class: 'fchips', role: 'group', 'aria-label': L.access },
    ...[['all', L.accessAll], ['free', L.free], ['paid', L.paid]].map(([id, name]) => el('button', { type: 'button', 'aria-pressed': String(state.access === id), text: name, onclick: () => { state.access = id; syncUrl(); render(); } })));
  main.replaceChildren(
    el('div', { class: 'page-head' }, el('h1', { text: L.title }), el('p', { text: L.sub(num(data.courses.length), num(totalVideos)) })),
    el('div', { class: 'filters' }, el('div', { class: 'search' }, input), only),
    accessChips, chips, count, grid);
  drawGrid();
}

function drawGrid() {
  const L = t();
  const list = data.courses.filter(matches).sort((a, b) => Number(b.adaptive) - Number(a.adaptive));
  document.getElementById('count').textContent = L.count(num(list.length));
  const grid = document.getElementById('grid');
  if (!list.length) {
    const noPaidYet = state.access === 'paid' && !data.courses.some((c) => courseAccess(c).paid);
    grid.replaceChildren(el('div', { class: 'card empty', style: 'grid-column: 1 / -1' }, el('p', { text: noPaidYet ? L.noPaid : L.none }),
      el('button', { type: 'button', class: 'btn secondary', text: L.clear, onclick: () => { Object.assign(state, { q: '', subject: 'all', adaptiveOnly: false, access: 'all' }); syncUrl(); render(); } })));
    return;
  }
  grid.replaceChildren(...list.map((c) => courseCard(c, L)));
}

async function load() {
  try {
    data = await fetch(`/api/courses?lang=${getLang()}`).then((r) => { if (!r.ok) throw new Error(r.statusText); return r.json(); });
    render();
  } catch (e) { errorBox(main, e.message, load); }
}

mountNav('courses', load);
applyI18n(t());
load();
