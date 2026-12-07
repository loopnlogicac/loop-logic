// Coding problems (/problems.html): the list by level, your points and public name, and the next contest.
import { api, getLang, applyI18n, mountNav, el, num, errorBox } from './common.js';
import { LEVELS, DIFF, handleBox, when, span } from './judge-ui.js';

const T = {
  en: {
    tagline: 'Learn with purpose', foot: 'Loop & Logic · answers come only from reviewed notes and approved websites',
    title: 'Coding problems', sub: 'Solve contest problems in C, C++, Java or Python. Your code runs on hidden tests and you get the result in seconds. Every problem is in English and Bangla.',
    all: 'All levels', status: { all: 'All', todo: 'Not solved', done: 'Solved' }, empty: 'No problems match.',
    pts: (n) => `${n} pts`, solvedBy: (n) => `${n} solved`, solved: 'Solved', tried: 'Tried', problem: 'Problem', level: 'Level', points: 'Points',
    you: 'Your progress', points2: 'points', solvedN: 'solved', board: 'See the leaderboard', contests: 'All contests',
    live: 'Contest live now', next: 'Next contest', ends: (s) => `ends in ${s}`, starts: (s) => `starts in ${s}`, open: 'Open the contest',
    how: 'How it works', howList: ['Read the problem and the sample.', 'Write your code. The first line of input is T, the number of test cases; print one line for each.', '“Run samples” checks the sample. “Submit” runs the hidden tests.', 'A first accepted answer earns the points.'],
    off: 'Grading is being set up. You can read every problem now; running and submitting open soon.',
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', foot: 'লুপ অ্যান্ড লজিক · উত্তর আসে শুধু পর্যালোচিত নোট আর অনুমোদিত ওয়েবসাইট থেকে',
    title: 'কোডিং প্রবলেম', sub: 'C, C++, Java বা Python-এ কনটেস্টের প্রবলেম সমাধান করো। তোমার কোড লুকানো টেস্টে চলে, আর কয়েক সেকেন্ডেই ফলাফল পাও। প্রতিটা প্রবলেম ইংরেজি আর বাংলায় আছে।',
    all: 'সব লেভেল', status: { all: 'সব', todo: 'সমাধান হয়নি', done: 'সমাধান হয়েছে' }, empty: 'কোনো প্রবলেম মেলেনি।',
    pts: (n) => `${n} পয়েন্ট`, solvedBy: (n) => `${n} জন সমাধান করেছে`, solved: 'সমাধান হয়েছে', tried: 'চেষ্টা করেছ', problem: 'প্রবলেম', level: 'লেভেল', points: 'পয়েন্ট',
    you: 'তোমার অগ্রগতি', points2: 'পয়েন্ট', solvedN: 'সমাধান', board: 'লিডারবোর্ড দেখো', contests: 'সব কনটেস্ট',
    live: 'কনটেস্ট এখন চলছে', next: 'পরের কনটেস্ট', ends: (s) => `শেষ হবে ${s} পরে`, starts: (s) => `শুরু হবে ${s} পরে`, open: 'কনটেস্ট খোলো',
    how: 'কীভাবে কাজ করে', howList: ['প্রবলেম আর স্যাম্পল পড়ো।', 'কোড লেখো। ইনপুটের প্রথম লাইনে থাকে T, মানে কয়টা টেস্ট কেস; প্রতিটার জন্য এক লাইন প্রিন্ট করো।', '“স্যাম্পল চালাও” স্যাম্পল যাচাই করে। “জমা দাও” লুকানো টেস্টগুলো চালায়।', 'প্রথমবার সঠিক উত্তরেই পয়েন্ট পাবে।'],
    off: 'গ্রেডিং চালু করা হচ্ছে। এখনই সব প্রবলেম পড়তে পারো; চালানো আর জমা দেওয়া শিগগিরই খুলবে।',
  },
};
const t = () => T[getLang()];
const main = document.getElementById('main');
const state = { level: 'all', status: 'all' };
let data = null;

function contestBanner(c, L) {
  if (!c) return null;
  const now = Date.now();
  const live = c.state === 'running';
  return el('a', { class: `jd-banner${live ? ' live' : ''}`, href: `/contest.html?id=${encodeURIComponent(c.id)}` },
    el('span', { class: 'jd-banner-tag', text: live ? L.live : L.next }),
    el('strong', { text: c.title }),
    el('span', { text: live ? L.ends(span(Date.parse(c.end) - now)) : `${when(c.start)} · ${L.starts(span(Date.parse(c.start) - now))}` }),
    el('span', { class: 'jd-banner-go', text: `${L.open} →` }));
}

function table(L) {
  const lang = getLang();
  const rows = data.problems.filter((p) => (state.level === 'all' || p.level === state.level) && (state.status === 'all' || (state.status === 'done') === (p.mine === 'solved')));
  if (!rows.length) return el('p', { class: 'muted', text: L.empty });
  return el('ol', { class: 'jd-list' }, ...rows.map((p) => el('li', {},
    el('a', { class: `jd-item${p.mine ? ` ${p.mine}` : ''}`, href: `/problem.html?id=${encodeURIComponent(p.id)}` },
      el('span', { class: 'jd-tick', 'aria-label': p.mine === 'solved' ? L.solved : p.mine === 'tried' ? L.tried : '', text: p.mine === 'solved' ? '✓' : p.mine === 'tried' ? '•' : '' }),
      el('span', { class: 'jd-item-main' }, el('strong', { text: p.title }), el('span', { class: 'jd-tags', text: p.tags.filter((x) => !x.startsWith('cse-')).slice(0, 3).join(' · ') })),
      el('span', { class: `jd-level l-${p.level}`, text: LEVELS[lang][p.level] }),
      el('span', { class: `jd-diff d-${p.difficulty}`, text: DIFF[lang][p.difficulty] }),
      el('span', { class: 'jd-pts', text: L.pts(num(p.points)) }),
      el('span', { class: 'jd-by muted small', text: L.solvedBy(num(p.solvedBy)) })))));
}

function render() {
  const L = t();
  const lang = getLang();
  applyI18n(L);
  document.title = `${L.title} · Loop & Logic`;
  const levels = ['all', ...['cc2', 'cc3', 'cc4', 'open'].filter((l) => data.problems.some((p) => p.level === l))];
  const listHost = el('div', {}, table(L));
  const chips = (key, opts, labels) => el('div', { class: 'jd-chips', role: 'group' }, ...opts.map((o) => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(state[key] === o), text: labels(o), onclick: () => { state[key] = o; render(); } })));
  const me = data.me;
  main.replaceChildren(...[
    el('div', { class: 'page-head' }, el('h1', { text: L.title }), el('p', { text: L.sub })),
    contestBanner(data.contest, L),
    !data.judge.enabled ? el('p', { class: 'jd-note', text: L.off }) : null,
    el('div', { class: 'jd-layout' },
      el('div', { class: 'jd-main' },
        el('div', { class: 'jd-filters' }, chips('level', levels, (l) => (l === 'all' ? L.all : LEVELS[lang][l])), chips('status', ['all', 'todo', 'done'], (s) => L.status[s])),
        listHost),
      el('aside', { class: 'jd-side' },
        me ? el('section', { class: 'jd-card' }, el('h2', { text: L.you }),
          el('div', { class: 'jd-stats' }, el('div', {}, el('strong', { text: num(me.points) }), el('span', { text: L.points2 })), el('div', {}, el('strong', { text: num(me.solved) }), el('span', { text: L.solvedN }))),
          el('a', { class: 'btn secondary small', href: '/leaderboard.html', text: L.board })) : null,
        handleBox(me, (next) => { data.me = { ...data.me, ...next }; }),
        el('section', { class: 'jd-card' }, el('h2', { text: L.how }), el('ol', { class: 'jd-how' }, ...L.howList.map((x) => el('li', { text: x }))),
          el('p', { class: 'small' }, el('a', { href: '/leaderboard.html', text: L.board }), ' · ', el('a', { href: '/contest.html', text: L.contests }))))),
  ].filter(Boolean));
}

async function load() {
  try { data = await api('GET', `/api/problems?lang=${getLang()}`); render(); }
  catch (e) { errorBox(main, e.message, load); }
}
mountNav('problems', load);
window.addEventListener('ll-auth', () => load());
load();
