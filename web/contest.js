// Contests (/contest.html): the list, or one contest (?id=…) with its problems and live standings.
import { api, getLang, applyI18n, mountNav, el, num, errorBox } from './common.js';
import { when, span, handleBox } from './judge-ui.js';

const T = {
  en: {
    tagline: 'Learn with purpose', foot: 'Loop & Logic · answers come only from reviewed notes and approved websites',
    title: 'Contests', sub: 'Timed contests on the coding problems, such as the monthly contest. Solve as many as you can; standings update as people submit.',
    running: 'Live now', upcoming: 'Coming up', past: 'Past contests', none: 'No contests are planned yet. Practise on the problems meanwhile.',
    problemsN: (n) => `${n} problems`, starts: (s) => `Starts in ${s}`, ends: (s) => `Ends in ${s}`, ended: 'Finished', open: 'Open',
    back: '← All contests', rules: 'Rules', ruleList: (p) => ['Problems appear when the contest starts.', 'Submit in C, C++, Java or Python. Hidden tests are not shown during the contest.', `More points ranks higher. On a tie, less penalty time: minutes to each solved problem, plus ${p} minutes for every wrong try before it.`, 'After the contest, every problem stays open for practice.'],
    problems: 'Problems', standings: 'Standings', rank: '#', name: 'Name', score: 'Points', penalty: 'Penalty', noOne: 'No accepted answers yet.', solvedBy: (n) => `${n} solved`,
    wait: 'The problems appear when the contest starts.', go: 'Solve', practice: 'Practise', yourHandle: 'You will appear as', needHandle: 'Choose a public name before you submit.',
    you: 'you', allProblems: 'All problems', notFound: 'No such contest.',
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', foot: 'লুপ অ্যান্ড লজিক · উত্তর আসে শুধু পর্যালোচিত নোট আর অনুমোদিত ওয়েবসাইট থেকে',
    title: 'কনটেস্ট', sub: 'কোডিং প্রবলেম নিয়ে সময় বাঁধা কনটেস্ট, যেমন মাসিক কনটেস্ট। যত বেশি পারো সমাধান করো; সবাই জমা দিলে র‍্যাঙ্কিং সাথে সাথে বদলায়।',
    running: 'এখন চলছে', upcoming: 'সামনে আসছে', past: 'আগের কনটেস্ট', none: 'এখনো কোনো কনটেস্ট ঠিক হয়নি। এর মধ্যে প্রবলেমগুলো অনুশীলন করো।',
    problemsN: (n) => `${n}টি প্রবলেম`, starts: (s) => `শুরু হবে ${s} পরে`, ends: (s) => `শেষ হবে ${s} পরে`, ended: 'শেষ', open: 'খোলো',
    back: '← সব কনটেস্ট', rules: 'নিয়ম', ruleList: (p) => ['কনটেস্ট শুরু হলে প্রবলেম দেখা যাবে।', 'C, C++, Java বা Python-এ জমা দাও। কনটেস্টের সময় লুকানো টেস্ট দেখানো হয় না।', `বেশি পয়েন্ট মানে উপরে। পয়েন্ট সমান হলে যার পেনাল্টি কম সে উপরে: প্রতিটা সমাধান করা প্রবলেম পর্যন্ত মিনিট, আর তার আগের প্রতিটা ভুল চেষ্টার জন্য ${p} মিনিট।`, 'কনটেস্টের পরে সব প্রবলেম অনুশীলনের জন্য খোলা থাকে।'],
    problems: 'প্রবলেম', standings: 'র‍্যাঙ্কিং', rank: '#', name: 'নাম', score: 'পয়েন্ট', penalty: 'পেনাল্টি', noOne: 'এখনো কারো উত্তর সঠিক হয়নি।', solvedBy: (n) => `${n} জন সমাধান করেছে`,
    wait: 'কনটেস্ট শুরু হলে প্রবলেম দেখা যাবে।', go: 'সমাধান করো', practice: 'অনুশীলন করো', yourHandle: 'তোমাকে দেখাবে এই নামে', needHandle: 'জমা দেওয়ার আগে একটা পাবলিক নাম বেছে নাও।',
    you: 'তুমি', allProblems: 'সব প্রবলেম', notFound: 'এমন কোনো কনটেস্ট নেই।',
  },
};
const t = () => T[getLang()];
const main = document.getElementById('main');
const id = new URLSearchParams(location.search).get('id');
let timer = 0;

function card(c, L) {
  const now = Date.now();
  const line = c.state === 'running' ? L.ends(span(Date.parse(c.end) - now)) : c.state === 'upcoming' ? `${when(c.start)} · ${L.starts(span(Date.parse(c.start) - now))}` : `${when(c.start)} · ${L.ended}`;
  return el('a', { class: `jd-contest ${c.state}`, href: `/contest.html?id=${encodeURIComponent(c.id)}` },
    el('strong', { text: c.title }), el('span', { class: 'muted small', text: `${line} · ${L.problemsN(num(c.problems))}` }), el('span', { class: 'jd-banner-go', text: `${L.open} →` }));
}

async function list() {
  const L = t();
  const d = await api('GET', `/api/contests?lang=${getLang()}`);
  const sec = (title, items) => items.length ? el('section', { class: 'jd-section' }, el('h2', { text: title }), el('div', { class: 'jd-contests' }, ...items.map((c) => card(c, L)))) : null;
  main.replaceChildren(...[
    el('div', { class: 'page-head' }, el('h1', { text: L.title }), el('p', { text: L.sub })),
    sec(L.running, d.running), sec(L.upcoming, d.upcoming), sec(L.past, d.past),
    !d.running.length && !d.upcoming.length && !d.past.length ? el('p', { class: 'muted', text: L.none }) : null,
    el('p', {}, el('a', { class: 'btn secondary small', href: '/problems.html', text: L.allProblems })),
  ].filter(Boolean));
}

async function one() {
  const L = t();
  const c = await api('GET', `/api/contests/${encodeURIComponent(id)}?lang=${getLang()}`);
  document.title = `${c.title} · Loop & Logic`;
  const now = Date.now();
  const clock = c.state === 'running' ? L.ends(span(Date.parse(c.end) - now)) : c.state === 'upcoming' ? L.starts(span(Date.parse(c.start) - now)) : L.ended;
  const s = c.standings;
  main.replaceChildren(...[
    el('a', { class: 'jd-back', href: '/contest.html', text: L.back }),
    el('div', { class: 'page-head' }, el('h1', { text: c.title }),
      el('p', { class: 'jd-when' }, `${when(c.start)} – ${when(c.end)} · `, el('strong', { class: `jd-clock ${c.state}`, text: clock })),
      c.about ? el('p', { text: c.about }) : null),
    el('div', { class: 'jd-layout' },
      el('div', { class: 'jd-main' },
        el('section', { class: 'jd-card' }, el('h2', { text: L.problems }),
          c.problems.length ? el('ol', { class: 'jd-list' }, ...c.problems.map((p) => el('li', {},
            el('a', { class: `jd-item${p.solved ? ' solved' : p.tries ? ' tried' : ''}`, href: `/problem.html?id=${encodeURIComponent(p.id)}${c.state === 'running' ? `&contest=${encodeURIComponent(c.id)}` : ''}` },
              el('span', { class: 'jd-letter', text: p.letter }), el('span', { class: 'jd-item-main' }, el('strong', { text: p.title })),
              el('span', { class: 'jd-pts', text: num(p.points) }), el('span', { class: 'muted small', text: L.solvedBy(num(p.solvedBy)) }),
              el('span', { class: 'jd-banner-go', text: c.state === 'running' ? L.go : L.practice }))))) : el('p', { class: 'muted', text: L.wait })),
        s ? el('section', { class: 'jd-card' }, el('h2', { text: L.standings }),
          s.rows.length ? el('div', { class: 'jd-scroll' }, el('table', { class: 'jd-board jd-standings' },
            el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: L.rank }), el('th', { scope: 'col', text: L.name }), el('th', { scope: 'col', text: L.score }), el('th', { scope: 'col', text: L.penalty }), ...s.letters.map((x) => el('th', { scope: 'col', text: x })))),
            el('tbody', {}, ...s.rows.map((r) => el('tr', { class: r.me ? 'me' : '' },
              el('td', { class: `rk${r.rank <= 3 ? ` top${r.rank}` : ''}`, text: num(r.rank) }), el('td', {}, r.handle, r.me ? el('span', { class: 'jd-you', text: L.you }) : null),
              el('td', { text: num(r.score) }), el('td', { text: num(r.penalty) }),
              ...r.cells.map((x) => el('td', { class: x.solved ? 'cell ok' : x.tries ? 'cell bad' : 'cell' }, x.solved ? `+${x.tries ? num(x.tries) : ''}` : x.tries ? `−${num(x.tries)}` : '', x.solved ? el('small', { text: num(x.minute) }) : null))))))) : el('p', { class: 'muted', text: L.noOne })) : null),
      el('aside', { class: 'jd-side' },
        c.state !== 'ended' ? (c.handle ? el('section', { class: 'jd-card' }, el('p', { class: 'small muted', text: L.yourHandle }), el('strong', { class: 'jd-handle-name', text: c.handle })) : el('div', {}, el('p', { class: 'jd-note small', text: L.needHandle }), handleBox({ handle: null }, () => load()))) : null,
        el('section', { class: 'jd-card' }, el('h2', { text: L.rules }), el('ol', { class: 'jd-how' }, ...L.ruleList(num(c.penalty)).map((x) => el('li', { text: x }))))))].filter(Boolean));
  clearTimeout(timer);
  // Live standings: refresh every 30 seconds while it runs, and at the start of an upcoming one.
  if (c.state === 'running') timer = setTimeout(load, 30_000);
  else if (c.state === 'upcoming') timer = setTimeout(load, Math.min(Math.max(Date.parse(c.start) - Date.now() + 1500, 5_000), 10 * 60_000));
}

async function load() {
  const L = t();
  applyI18n(L);
  document.title = `${L.title} · Loop & Logic`;
  try { await (id ? one() : list()); }
  catch (e) {
    if (e.status === 404) main.replaceChildren(el('div', { class: 'card empty' }, el('h2', { text: L.notFound }), el('a', { class: 'btn secondary', href: '/contest.html', text: L.back })));
    else errorBox(main, e.message, load);
  }
}
mountNav('problems', load);
window.addEventListener('ll-auth', () => load());
load();
