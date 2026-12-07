// Leaderboard (/leaderboard.html): points from first accepted solutions, this month or all time,
// for everyone or one level. Only public names are shown, and only for students who chose one.
import { api, getLang, applyI18n, mountNav, el, num, errorBox } from './common.js';
import { LEVELS, handleBox } from './judge-ui.js';

const T = {
  en: {
    tagline: 'Learn with purpose', foot: 'Loop & Logic · answers come only from reviewed notes and approved websites',
    title: 'Leaderboard', sub: 'Points from coding problems: each problem counts once, the first time you solve it. Only public names are shown.',
    month: 'This month', all: 'All time', allLevels: 'All levels', rank: 'Rank', name: 'Name', points: 'Points', solved: 'Solved', you: 'you',
    empty: 'Nobody here yet. Solve a problem and choose a public name to be first.', yourRank: (r, n) => `You are #${r} of ${n}.`, notListed: 'Choose a public name to appear here.',
    problems: 'Go to the problems', hidden: 'You are hidden from the leaderboard.',
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', foot: 'লুপ অ্যান্ড লজিক · উত্তর আসে শুধু পর্যালোচিত নোট আর অনুমোদিত ওয়েবসাইট থেকে',
    title: 'লিডারবোর্ড', sub: 'কোডিং প্রবলেমের পয়েন্ট: প্রতিটা প্রবলেম একবারই গোনা হয়, প্রথমবার সমাধান করলে। শুধু পাবলিক নাম দেখানো হয়।',
    month: 'এই মাস', all: 'সব সময়', allLevels: 'সব লেভেল', rank: 'র‍্যাঙ্ক', name: 'নাম', points: 'পয়েন্ট', solved: 'সমাধান', you: 'তুমি',
    empty: 'এখনো কেউ নেই। একটা প্রবলেম সমাধান করো আর পাবলিক নাম বেছে নাও, তুমিই প্রথম হবে।', yourRank: (r, n) => `${n} জনের মধ্যে তুমি #${r}।`, notListed: 'এখানে থাকতে একটা পাবলিক নাম বেছে নাও।',
    problems: 'প্রবলেমগুলো দেখো', hidden: 'লিডারবোর্ডে তোমাকে লুকানো আছে।',
  },
};
const t = () => T[getLang()];
const main = document.getElementById('main');
const state = { period: 'month', level: '' };

async function load() {
  const L = t();
  applyI18n(L);
  document.title = `${L.title} · Loop & Logic`;
  try {
    const d = await api('GET', `/api/leaderboard?period=${state.period}${state.level ? `&level=${state.level}` : ''}`);
    const lang = getLang();
    const tab = (k, label) => el('button', { type: 'button', role: 'tab', class: 'chip', 'aria-selected': String(state.period === k), 'aria-pressed': String(state.period === k), text: label, onclick: () => { state.period = k; load(); } });
    const level = el('select', { 'aria-label': L.allLevels, onchange: (e) => { state.level = e.target.value; load(); } },
      el('option', { value: '', text: L.allLevels }), ...['cc2', 'cc3', 'cc4', 'open'].map((l) => el('option', { value: l, text: LEVELS[lang][l], selected: state.level === l || null })));
    main.replaceChildren(
      el('div', { class: 'page-head' }, el('h1', { text: L.title }), el('p', { text: L.sub })),
      el('div', { class: 'jd-layout' },
        el('div', { class: 'jd-main' },
          el('div', { class: 'jd-filters' }, el('div', { class: 'jd-chips', role: 'tablist' }, tab('month', L.month), tab('all', L.all)), level),
          d.rows.length ? el('table', { class: 'jd-board' },
            el('thead', {}, el('tr', {}, ...[L.rank, L.name, L.points, L.solved].map((h) => el('th', { scope: 'col', text: h })))),
            el('tbody', {}, ...d.rows.map((r) => el('tr', { class: r.me ? 'me' : '' },
              el('td', { class: `rk${r.rank <= 3 ? ` top${r.rank}` : ''}`, text: num(r.rank) }), el('td', {}, r.handle, r.me ? el('span', { class: 'jd-you', text: L.you }) : null),
              el('td', { text: num(r.points) }), el('td', { text: num(r.solved) }))))) : el('p', { class: 'muted', text: L.empty }),
          d.me ? el('p', { class: 'small', text: L.yourRank(num(d.me.rank), num(d.total)) }) : d.you?.hidden ? el('p', { class: 'muted small', text: L.hidden }) : d.you && !d.you.handle ? el('p', { class: 'muted small', text: L.notListed }) : null),
        el('aside', { class: 'jd-side' }, handleBox(d.you, () => load()), el('a', { class: 'btn secondary small', href: '/problems.html', text: L.problems }))));
  } catch (e) { errorBox(main, e.message, load); }
}
mountNav('problems', load);
window.addEventListener('ll-auth', () => load());
load();
