// The top of My learning: continue where you left off, Premium courses, tutorial progress,
// coding problems with the next contest, and class assignments due. One call: /api/dashboard/home.
import { api, getLang, el, num, ago } from './common.js';
import { iconKey, iconSvg } from './subject-icons.js';
import { svgEl, batchLine } from './premium-ui.js';
import { LEVELS, when, span } from './judge-ui.js';

export const HOME_T = {
  en: {
    cont: 'Continue where you left off', kinds: { tutorial: 'Tutorial', video: 'Video course', premium: 'Premium course', problem: 'Coding problem' },
    nextTopic: 'Next topic', reopen: 'Open again', watchNext: 'Play next', tryAgain: 'Try again', lastTry: { wrong_answer: 'Last try: wrong answer', time_limit: 'Last try: too slow', runtime_error: 'Last try: runtime error', compile_error: 'Last try: did not compile' },
    readOf: (a, b) => `${a} of ${b} topics read`, watchedOf: (a, b) => `${a} of ${b} videos watched`,
    myCourses: 'My Premium courses', browse: 'Browse Premium courses', noCourses: 'You have no Premium courses yet. Each one is a subject with live classes, projects and a certificate.',
    owned: 'Yours', pending: 'Payment being checked', seePayment: 'See the payment', open: (n) => `${n} videos open while we check`, continueBtn: 'Continue', startBtn: 'Start watching', watchOpen: 'Watch the open videos', noVideos: 'Class videos are added as each class is recorded.', passOpen: 'Open Project Lab', seeCourse: 'See the course',
    nextBatch: 'Next batch', done: 'Finished, well done!',
    tutorials: 'Tutorials', noTutorials: 'Open any tutorial topic and your progress shows up here.', startTut: 'Browse tutorials', next: 'Next', allRead: 'All topics read',
    coding: 'Coding problems', points: 'points', solved: 'solved', rank: 'this month', noRank: 'Choose a public name to get a rank', tryNext: 'Try next', allSolved: 'You solved every problem. Watch for the next contest!', board: 'Leaderboard', problems: 'All problems',
    contest: 'Next contest', live: 'Live now', starts: (s) => `starts in ${s}`, ends: (s) => `ends in ${s}`, openContest: 'Open',
    due: 'Assignments due', dueOn: (d) => `due ${d}`, overdue: 'overdue', soon: 'due soon', noDue: 'no due date', progress: (a, b) => `${a} of ${b} done`, go: 'Do next',
    item: { read: 'Read', quiz: 'Quiz', lab: 'Lab', custom_quiz: 'Quiz', problem: 'Solve' },
    allCourses: 'All my courses', seeAll: 'See all', videoCourses: 'Video courses you started', noVideo: 'Start any free video course and it shows up here.', browseVideo: 'Browse video courses',
    startH: 'Start here', startP: 'Pick a first step. Your progress shows up here as you go.',
    starts4: [['/learn.html', 'Read a tutorial', 'C, Data Structures, Algorithms and more, with runnable code'], ['/courses.html', 'Watch a video course', 'Free Bangla video courses for every semester'], ['/problems.html', 'Solve a coding problem', 'Get graded in seconds and climb the leaderboard'], ['/paid-courses.html', 'See Premium courses', 'Live classes, projects and a certificate']],
  },
  bn: {
    cont: 'যেখানে থেমেছিলে সেখান থেকে', kinds: { tutorial: 'টিউটোরিয়াল', video: 'ভিডিও কোর্স', premium: 'প্রিমিয়াম কোর্স', problem: 'কোডিং প্রবলেম' },
    nextTopic: 'পরের টপিক', reopen: 'আবার খোলো', watchNext: 'পরেরটা চালাও', tryAgain: 'আবার চেষ্টা করো', lastTry: { wrong_answer: 'শেষ চেষ্টা: ভুল উত্তর', time_limit: 'শেষ চেষ্টা: অনেক ধীর', runtime_error: 'শেষ চেষ্টা: রানটাইম এরর', compile_error: 'শেষ চেষ্টা: কম্পাইল হয়নি' },
    readOf: (a, b) => `${b}টির মধ্যে ${a}টি টপিক পড়া হয়েছে`, watchedOf: (a, b) => `${b}টির মধ্যে ${a}টি ভিডিও দেখা হয়েছে`,
    myCourses: 'আমার প্রিমিয়াম কোর্স', browse: 'প্রিমিয়াম কোর্স দেখো', noCourses: 'এখনো কোনো প্রিমিয়াম কোর্স নেই। প্রতিটা একটা বিষয়, লাইভ ক্লাস, প্রজেক্ট আর সার্টিফিকেটসহ।',
    owned: 'তোমার', pending: 'পেমেন্ট যাচাই চলছে', seePayment: 'পেমেন্টটা দেখো', open: (n) => `যাচাইয়ের সময় ${n}টি ভিডিও খোলা`, continueBtn: 'চালিয়ে যাও', startBtn: 'দেখা শুরু করো', watchOpen: 'খোলা ভিডিওগুলো দেখো', noVideos: 'প্রতিটা ক্লাস রেকর্ড হলে ভিডিও যোগ হবে।', passOpen: 'প্রজেক্ট ল্যাব খোলো', seeCourse: 'কোর্সটা দেখো',
    nextBatch: 'পরের ব্যাচ', done: 'শেষ করেছ, দারুণ!',
    tutorials: 'টিউটোরিয়াল', noTutorials: 'যেকোনো টিউটোরিয়ালের টপিক খুললেই এখানে অগ্রগতি দেখাবে।', startTut: 'টিউটোরিয়াল দেখো', next: 'পরের', allRead: 'সব টপিক পড়া শেষ',
    coding: 'কোডিং প্রবলেম', points: 'পয়েন্ট', solved: 'সমাধান', rank: 'এই মাসে', noRank: 'র‍্যাঙ্ক পেতে একটা পাবলিক নাম বেছে নাও', tryNext: 'এরপর চেষ্টা করো', allSolved: 'সব প্রবলেম সমাধান করেছ। পরের কনটেস্টের দিকে চোখ রাখো!', board: 'লিডারবোর্ড', problems: 'সব প্রবলেম',
    contest: 'পরের কনটেস্ট', live: 'এখন চলছে', starts: (s) => `শুরু হবে ${s} পরে`, ends: (s) => `শেষ হবে ${s} পরে`, openContest: 'খোলো',
    due: 'জমা দেওয়ার কাজ', dueOn: (d) => `জমার তারিখ ${d}`, overdue: 'সময় পেরিয়ে গেছে', soon: 'শিগগির জমা', noDue: 'তারিখ নেই', progress: (a, b) => `${b}টির মধ্যে ${a}টি হয়েছে`, go: 'পরেরটা করো',
    item: { read: 'পড়া', quiz: 'কুইজ', lab: 'ল্যাব', custom_quiz: 'কুইজ', problem: 'সমাধান' },
    allCourses: 'আমার সব কোর্স', seeAll: 'সব দেখো', videoCourses: 'যে ভিডিও কোর্সগুলো শুরু করেছ', noVideo: 'যেকোনো ফ্রি ভিডিও কোর্স শুরু করলেই এখানে দেখাবে।', browseVideo: 'ভিডিও কোর্স দেখো',
    startH: 'এখান থেকে শুরু করো', startP: 'প্রথম ধাপটা বেছে নাও। যত এগোবে, এখানে অগ্রগতি দেখাবে।',
    starts4: [['/learn.html', 'একটা টিউটোরিয়াল পড়ো', 'C, ডেটা স্ট্রাকচার, অ্যালগরিদমসহ আরও অনেক কিছু, চালানো যায় এমন কোডসহ'], ['/courses.html', 'একটা ভিডিও কোর্স দেখো', 'প্রতিটি সেমিস্টারের ফ্রি বাংলা ভিডিও কোর্স'], ['/problems.html', 'একটা কোডিং প্রবলেম সমাধান করো', 'সেকেন্ডেই ফলাফল, আর লিডারবোর্ডে ওঠো'], ['/paid-courses.html', 'প্রিমিয়াম কোর্স দেখো', 'লাইভ ক্লাস, প্রজেক্ট আর সার্টিফিকেট']],
  },
};
const enc = encodeURIComponent;
const bar = (pct, label) => el('div', { class: 'progress', role: 'progressbar', 'aria-valuenow': String(pct), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': label }, el('i', { style: `width:${pct}%` }));
const day = (iso) => new Intl.DateTimeFormat(getLang() === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Dhaka' }).format(new Date(iso));

export function continueCard(c, L) {
  if (!c) return null;
  const meta = c.kind === 'problem' ? (L.lastTry[c.context] ?? '') : c.kind === 'tutorial' ? `${c.isNext ? `${L.nextTopic} · ` : ''}${c.context}` : c.context;
  const progress = c.kind === 'problem' ? null : c.percent;
  const action = c.kind === 'problem' ? L.tryAgain : c.kind === 'tutorial' ? (c.isNext ? L.nextTopic : L.reopen) : L.watchNext;
  return el('section', { class: 'continue dh-continue', 'aria-label': L.cont },
    el('div', {},
      el('p', { class: 'kicker', style: 'color:#d9e8a6', text: `${L.cont} · ${L.kinds[c.kind]}` }),
      el('h2', { text: c.title }),
      el('p', { text: [meta, c.watched != null ? L.watchedOf(num(c.watched), num(c.total)) : null, ago(c.at)].filter(Boolean).join(' · ') }),
      progress != null ? bar(progress, `${progress}%`) : null),
    el('a', { class: 'btn primary', href: c.href }, action, el('span', { 'aria-hidden': 'true', text: ' →' })));
}

export function premiumSection(all, L, limit = 0) {
  const list = limit ? all.slice(0, limit) : all;
  const head = el('div', { class: 'dh-head' }, el('h2', { text: L.myCourses }), limit && all.length > limit ? el('a', { class: 'small', href: '#courses', text: `${L.allCourses} (${num(all.length)})` }) : el('a', { class: 'small', href: '/paid-courses.html', text: L.browse }));
  if (!list.length) return el('section', { class: 'dh-section' }, head, el('div', { class: 'dh-empty' }, el('p', { text: L.noCourses }), el('a', { class: 'btn secondary small', href: '/paid-courses.html', text: L.browse })));
  return el('section', { class: 'dh-section' }, head, el('div', { class: 'dh-courses' }, ...list.map((c) => {
    const when = batchLine(c, getLang());
    const owned = c.state === 'owned';
    const action = owned && c.pass ? el('a', { class: 'btn primary small', href: '/project-lab.html', text: L.passOpen }) : owned
      ? (c.total ? el('a', { class: 'btn primary small', href: `/watch.html?course=${enc(c.id)}${c.nextUp ? `&v=${enc(c.nextUp)}` : ''}`, text: c.watched ? L.continueBtn : L.startBtn }) : el('a', { class: 'btn secondary small', href: `/course.html?id=${enc(c.id)}`, text: L.seeCourse }))
      : c.preview ? el('a', { class: 'btn secondary small', href: `/watch.html?course=${enc(c.id)}`, text: L.watchOpen }) : el('a', { class: 'btn ghost small', href: `/buy.html?course=${enc(c.id)}`, text: L.seePayment });
    return el('article', { class: `dh-course${owned ? '' : ' pending'}` },
      el('div', { class: 'dh-course-top' },
        el('span', { class: 'dh-tile', style: `background:${c.tint ?? '#e6efb5'}` }, svgEl('span', 'dh-tile-ico', iconSvg(iconKey(c), 22))),
        el('div', {}, el('a', { class: 'dh-course-title', href: `/course.html?id=${enc(c.id)}`, text: c.title }),
          el('span', { class: `dh-state ${c.state}`, text: owned ? L.owned : L.pending }))),
      c.total ? el('div', { class: 'dh-prog' }, bar(c.percent, L.watchedOf(c.watched, c.total)), el('span', { class: 'small muted', text: c.watched === c.total && owned ? L.done : L.watchedOf(num(c.watched), num(c.total)) })) : c.pass ? null : el('p', { class: 'small muted', text: L.noVideos }),
      !owned && c.preview ? el('p', { class: 'small muted', text: L.open(num(c.preview)) }) : null,
      when ? el('p', { class: 'dh-when small' }, el('b', { text: `${L.nextBatch}: ` }), when) : null,
      action);
  })));
}

export function tutorialsCard(all, L, limit = 0) {
  const list = limit ? all.slice(0, limit) : all;
  return el('section', { class: 'card dh-card' },
    el('div', { class: 'dh-head' }, el('h2', { text: L.tutorials }), limit && all.length > limit ? el('a', { class: 'small', href: '#tutorials', text: L.seeAll }) : el('a', { class: 'small', href: '/learn.html', text: L.startTut })),
    list.length ? el('ul', { class: 'dh-tracks' }, ...list.map((t) => el('li', {},
      el('div', { class: 'dh-track-head' }, el('a', { href: `/learn.html?track=${enc(t.track)}`, text: t.title }), el('span', { class: 'small muted', text: L.readOf(num(t.read), num(t.total)) })),
      bar(t.percent, L.readOf(t.read, t.total)),
      t.next ? el('a', { class: 'dh-next small', href: `/learn.html?track=${enc(t.track)}&topic=${enc(t.next.id)}` }, el('b', { text: `${L.next}: ` }), t.next.title, ' →') : el('span', { class: 'small dh-done', text: `✓ ${L.allRead}` })))) : el('p', { class: 'muted small', text: L.noTutorials }));
}

export function codingCard(c, contest, L) {
  if (!c) return null;
  const lang = getLang();
  const now = Date.now();
  return el('section', { class: 'card dh-card' },
    el('div', { class: 'dh-head' }, el('h2', { text: L.coding }), el('a', { class: 'small', href: '/problems.html', text: L.problems })),
    el('div', { class: 'dh-stats' },
      el('div', {}, el('strong', { text: num(c.points) }), el('span', { text: L.points })),
      el('div', {}, el('strong', { text: `${num(c.solved)}/${num(c.total)}` }), el('span', { text: L.solved })),
      el('a', { href: '/leaderboard.html' }, el('strong', { text: c.rank ? `#${num(c.rank)}` : '—' }), el('span', { text: c.rank ? L.rank : L.board }))),
    !c.rank ? el('p', { class: 'small muted', style: 'margin:0', text: L.noRank }) : null,
    c.next ? el('a', { class: 'dh-try', href: `/problem.html?id=${enc(c.next.id)}` },
      el('span', { class: 'small muted', text: L.tryNext }), el('strong', { text: c.next.title }),
      el('span', { class: 'small muted', text: `${LEVELS[lang][c.next.level]} · ${num(c.next.points)} ${L.points}` })) : el('p', { class: 'small', text: L.allSolved }),
    contest ? el('a', { class: `dh-contest${contest.state === 'running' ? ' live' : ''}`, href: `/contest.html?id=${enc(contest.id)}` },
      el('span', { class: 'small', text: contest.state === 'running' ? L.live : L.contest }), el('strong', { text: contest.title }),
      el('span', { class: 'small', text: contest.state === 'running' ? L.ends(span(Date.parse(contest.end) - now)) : `${when(contest.start)} · ${L.starts(span(Date.parse(contest.start) - now))}` })) : null);
}

export function assignmentsCard(all, L, limit = 0) {
  if (!all.length) return null;
  const list = limit ? all.slice(0, limit) : all;
  const href = (i) => (i.kind === 'problem' ? `/problem.html?id=${enc(i.problem ?? i.topic)}` : i.kind === 'custom_quiz' ? `/custom-quiz.html?id=${enc(i.quizId)}` : `/learn.html?track=${enc(i.track ?? '')}&topic=${enc(i.topic ?? '')}${i.lab ? `#lab-${i.lab}` : ''}`);
  return el('section', { class: 'card dh-card' },
    el('div', { class: 'dh-head' }, el('h2', { text: L.due }), limit && all.length > limit ? el('a', { class: 'small', href: '#classes', text: `${L.seeAll} (${num(all.length)})` }) : null),
    el('ul', { class: 'dh-due' }, ...list.map((a) => el('li', { class: a.overdue ? 'overdue' : a.soon ? 'soon' : '' },
      el('div', {}, el('strong', { text: a.title }), el('span', { class: 'small muted', text: `${a.className} · ${L.progress(num(a.done), num(a.total))}` })),
      el('span', { class: `dh-chip${a.overdue ? ' bad' : a.soon ? ' warn' : ''}`, text: a.due ? `${a.overdue ? `${L.overdue} · ` : a.soon ? `${L.soon} · ` : ''}${L.dueOn(day(a.due))}` : L.noDue }),
      a.next ? el('a', { class: 'btn secondary small', href: href(a.next) }, `${L.item[a.next.kind] ?? ''}: ${a.next.title}`) : null))));
}

/** Free video courses the student started. */
export function videoCoursesSection(list, L) {
  const head = el('div', { class: 'dh-head' }, el('h2', { text: L.videoCourses }), el('a', { class: 'small', href: '/courses.html', text: L.browseVideo }));
  if (!list.length) return el('section', { class: 'dh-section' }, head, el('p', { class: 'muted small', text: L.noVideo }));
  return el('section', { class: 'dh-section' }, head, el('div', { class: 'dh-courses' }, ...list.map((c) => el('article', { class: 'dh-course' },
    el('div', { class: 'dh-course-top' },
      el('span', { class: 'dh-tile', style: `background:${c.tint ?? '#d9ecf2'}` }, svgEl('span', 'dh-tile-ico', iconSvg(iconKey(c), 22))),
      el('div', {}, el('a', { class: 'dh-course-title', href: `/course.html?id=${enc(c.id)}`, text: c.title }))),
    el('div', { class: 'dh-prog' }, bar(c.percent, L.watchedOf(c.watched, c.total)), el('span', { class: 'small muted', text: c.watched === c.total ? L.done : L.watchedOf(num(c.watched), num(c.total)) })),
    el('a', { class: 'btn secondary small', href: `/watch.html?course=${enc(c.id)}${c.nextUp ? `&v=${enc(c.nextUp)}` : ''}`, text: L.continueBtn })))));
}

/** For a brand-new student: four first steps. */
export function startHere(L) {
  return el('section', { class: 'card dh-card dh-start' }, el('h2', { text: L.startH }), el('p', { class: 'muted', style: 'margin:0', text: L.startP }),
    el('div', { class: 'dh-start-grid' }, ...L.starts4.map(([href, title, desc]) => el('a', { href }, el('strong', { text: title }), el('span', { class: 'small muted', text: desc })))));
}

let cached = null;
/** The dashboard summary (/api/dashboard/home), fetched once per page view unless `fresh`. */
export function loadHome(fresh = false) {
  if (!cached || fresh) cached = api('GET', `/api/dashboard/home?lang=${getLang()}`);
  return cached;
}
