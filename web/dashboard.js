import { studyPlanStrings, studyPlan } from './study-plan.js';
import { masteryStrings, masteryDashboard } from './mastery.js';
// Learner dashboard: continue reading, progress, practice, focus areas, receipts.
import { api, getLang, applyI18n, mountNav, el, num, ago, errorBox, ensureSignedIn, currentUser, showSignIn, toast, signInGate } from './common.js';
import { savedStrings, savedList } from './saved.js';
import { moneyText, fmtDay } from './premium-ui.js';
import { HOME_T, loadHome, continueCard, premiumSection, tutorialsCard, codingCard, assignmentsCard, videoCoursesSection, startHere } from './dashboard-home.js';
import { handleBox } from './judge-ui.js';

const T = {
  en: {
    ...savedStrings.en,
    tagline: 'Learn with purpose', foot: 'Loop & Logic · answers come only from reviewed notes and approved websites',
    hi: (n) => `Hi ${n}, welcome back`, hello: 'Your learning', helloSub: 'Pick up where you left off. Everything here comes from what you did on Loop & Logic.',
    welcome: 'Welcome to Loop & Logic', welcomeSub: 'Start with a five-minute lesson. Select any line you don’t understand — you’ll get a short answer with its source.',
    tryMl: 'Machine-learning lesson', tryBiz: 'Accounting lesson', browse: 'Browse all courses',
    continue: 'Continue reading', contWatch: 'Continue watching', watchedN: (a, b) => `${a} of ${b} videos watched`, play: 'Play next', read: (p) => `${p}% read`, resume: 'Continue', last: 'last read',
    sLessons: 'Lessons started', sQuiz: 'Quizzes correct', sHelp: 'Labs completed', labDone: 'Lab done', labBtn: 'Lab', more: (n) => `${n} more lessons in Courses`, sPractice: 'Practice tasks',
    ...studyPlanStrings.en,
    lessons: 'Your lessons', notStarted: 'Not started', start: 'Start', open: 'Open',
    practice: 'Practice and sealed check', noPractice: 'You haven’t practised yet.', noPracticeSub: 'Judge an AI coworker’s pricing advice, then prove it on a fresh task with no help.', practiceCta: 'Start practice',
    phase: { practice: 'Practising', assessment: 'Sealed check open', complete: 'Completed' },
    customQuiz: 'Custom quiz',
    attempts: (a, c, i) => `${a} attempts · ${c} correct · ${i} without help`, ready: 'Ready for the sealed check', keepGoing: 'Get two right without help to unlock the sealed check.', go: 'Go to practice',
    mistakes: 'Mistakes you make most', focus: 'Worth another look', focusNone: 'Nothing flagged. When a paragraph takes you a long time and you ask about it, it shows up here.', reread: 'Re-read',
    receipts: 'Evidence receipts', shown: 'Shown alone', notYet: 'Not yet shown', withHelp: 'With help', noReceipts: 'Finish a sealed check to get your first receipt.',
    ...masteryStrings.en,
  },
  bn: {
    ...savedStrings.bn,
    tagline: 'উদ্দেশ্য নিয়ে শেখা', foot: 'লুপ অ্যান্ড লজিক · উত্তর আসে শুধু পর্যালোচিত নোট আর অনুমোদিত ওয়েবসাইট থেকে',
    hi: (n) => `${n}, আবার স্বাগতম`, hello: 'তোমার শেখা', helloSub: 'যেখানে থেমেছিলে সেখান থেকে শুরু করো। এখানের সবকিছু লুপ অ্যান্ড লজিকে তোমার কাজ থেকে।',
    welcome: 'লুপ অ্যান্ড লজিকে স্বাগতম', welcomeSub: 'পাঁচ মিনিটের একটা পাঠ দিয়ে শুরু করো। যে লাইন বোঝোনি তা সিলেক্ট করো — উৎসসহ ছোট উত্তর পাবে।',
    tryMl: 'মেশিন লার্নিং পাঠ', tryBiz: 'অ্যাকাউন্টিং পাঠ', browse: 'সব কোর্স দেখো',
    continue: 'পড়া চালিয়ে যাও', contWatch: 'দেখা চালিয়ে যাও', watchedN: (a, b) => `${b}টির মধ্যে ${a}টি ভিডিও দেখা হয়েছে`, play: 'পরেরটি চালাও', read: (p) => `${p}% পড়া হয়েছে`, resume: 'চালিয়ে যাও', last: 'শেষ পড়া',
    sLessons: 'শুরু করা পাঠ', sQuiz: 'ঠিক কুইজ', sHelp: 'সম্পন্ন ল্যাব', labDone: 'ল্যাব সম্পন্ন', labBtn: 'ল্যাব', more: (n) => `কোর্সে আরও ${n}টি পাঠ আছে`, sPractice: 'অনুশীলনী প্রশ্ন',
    ...studyPlanStrings.bn,
    lessons: 'তোমার পাঠ', notStarted: 'শুরু হয়নি', start: 'শুরু করো', open: 'খোলো',
    practice: 'অনুশীলন ও বন্ধ যাচাই', noPractice: 'এখনো অনুশীলন করোনি।', noPracticeSub: 'এআই সহকর্মীর দামের পরামর্শ যাচাই করো, তারপর সাহায্য ছাড়া নতুন প্রশ্নে প্রমাণ দাও।', practiceCta: 'অনুশীলন শুরু করো',
    phase: { practice: 'অনুশীলন চলছে', assessment: 'বন্ধ যাচাই খোলা', complete: 'সম্পন্ন' },
    customQuiz: 'নিজের তৈরি কুইজ',
    attempts: (a, c, i) => `${a}টি চেষ্টা · ${c}টি ঠিক · ${i}টি সাহায্য ছাড়া`, ready: 'বন্ধ যাচাইয়ের জন্য প্রস্তুত', keepGoing: 'সাহায্য ছাড়া দুটি ঠিক করলে বন্ধ যাচাই খুলবে।', go: 'অনুশীলনে যাও',
    mistakes: 'সবচেয়ে বেশি যে ভুল হয়', focus: 'আরেকবার দেখা ভালো', focusNone: 'কিছু চিহ্নিত হয়নি। কোনো অনুচ্ছেদে অনেক সময় লাগলে আর সেটা নিয়ে প্রশ্ন করলে এখানে দেখাবে।', reread: 'আবার পড়ো',
    receipts: 'প্রমাণপত্র', shown: 'একা দেখিয়েছ', notYet: 'এখনো দেখানো হয়নি', withHelp: 'সাহায্য নিয়ে', noReceipts: 'বন্ধ যাচাই শেষ করলে প্রথম প্রমাণপত্র পাবে।',
    ...masteryStrings.bn,
  },
};
const t = () => T[getLang()];
const main = document.getElementById('main');
const stat = (label, value) => el('div', { class: 'stat' }, el('span', { text: label }), el('b', { text: value }));

function welcome(L) {
  return el('div', { class: 'card empty' },
    el('h2', { text: L.welcome }), el('p', { text: L.welcomeSub }),
    el('div', { class: 'row', style: 'justify-content:center' },
      el('a', { class: 'btn primary', href: '/lesson.html?id=classification-threshold', text: L.tryMl }),
      el('a', { class: 'btn secondary', href: '/lesson.html?id=margin-basics', text: L.tryBiz }),
      el('a', { class: 'btn ghost', href: '/courses.html', text: L.browse })));
}

// ── layout: a sidebar of views (a scrollable tab bar on phones); the hash picks the view ──
const VIEWS = ['overview', 'courses', 'tutorials', 'coding', 'classes', 'certificates', 'payments', 'saved', 'invite', 'practice'];
const ALIAS = { 'mc-h': 'classes' }; // older links
const ICON = {
  overview: 'M3 11l9-7 9 7M5 9.5V20h5v-6h4v6h5V9.5', courses: 'M3 5h18v12H3zM8 21h8M12 17v4', tutorials: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM20 17v4H6.5',
  coding: 'M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14', classes: 'M16 21v-2a4 4 0 0 0-8 0v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM20 21v-2a4 4 0 0 0-3-3.9M4 21v-2a4 4 0 0 1 3-3.9',
  certificates: 'M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM8.2 13.9L7 22l5-3 5 3-1.2-8.1', payments: 'M3 6h18v12H3zM3 10h18M7 15h4', saved: 'M6 3h12v18l-6-4-6 4z',
  invite: 'M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H8a2.5 2.5 0 1 1 0-5c3 0 4 5 4 5zM12 7h4a2.5 2.5 0 1 0 0-5c-3 0-4 5-4 5z', practice: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
};
const NAV = {
  en: { overview: 'Overview', courses: 'My courses', tutorials: 'Tutorials', coding: 'Coding', classes: 'Classes', certificates: 'Certificates', payments: 'Payments', saved: 'Saved', invite: 'Invite friends', practice: 'More practice', menu: 'Dashboard sections',
    due: (n) => `${n} due`, late: (n) => `${n} late`, checking: (n) => `${n} checking`, certNone: 'No certificates yet. Finish every video of a course, then get your certificate from the course page.', certH: 'My certificates', revoked: 'revoked',
    payNone: 'No payments yet. When you buy a Premium course, its payment shows here.', subsH: 'Your recent submissions', subsNone: 'No submissions yet.', board: 'See the leaderboard' },
  bn: { overview: 'সারসংক্ষেপ', courses: 'আমার কোর্স', tutorials: 'টিউটোরিয়াল', coding: 'কোডিং', classes: 'ক্লাস', certificates: 'সার্টিফিকেট', payments: 'পেমেন্ট', saved: 'সেভ করা', invite: 'বন্ধুদের আমন্ত্রণ', practice: 'আরও অনুশীলন', menu: 'ড্যাশবোর্ডের অংশ',
    due: (n) => `${n}টি বাকি`, late: (n) => `${n}টি দেরি`, checking: (n) => `${n}টি যাচাই`, certNone: 'এখনো কোনো সার্টিফিকেট নেই। একটি কোর্সের সব ভিডিও শেষ করলে কোর্স পেজ থেকে সার্টিফিকেট নিতে পারবে।', certH: 'আমার সার্টিফিকেট', revoked: 'বাতিল',
    payNone: 'এখনো কোনো পেমেন্ট নেই। প্রিমিয়াম কোর্স কিনলে তার পেমেন্ট এখানে দেখাবে।', subsH: 'সম্প্রতি জমা দেওয়া', subsNone: 'এখনো কিছু জমা দাওনি।', board: 'লিডারবোর্ড দেখো' },
};
const icon = (d) => { const s = el('span', { class: 'db-ico', 'aria-hidden': 'true' }); s.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`; return s; };
const viewFromHash = () => { const h = location.hash.slice(1); const v = ALIAS[h] ?? h; return VIEWS.includes(v) ? v : 'overview'; };
let dash = null; // /api/dashboard (the older practice data)
let content = null;
let side = null;

function sidebar(home) {
  const N = NAV[getLang()];
  const due = home?.assignments ?? [];
  const late = due.filter((a) => a.overdue).length;
  const checking = (home?.premium ?? []).filter((c) => c.state === 'pending').length;
  const badge = { classes: late ? [N.late(num(late)), 'bad'] : due.length ? [N.due(num(due.length)), 'warn'] : null, payments: checking ? [N.checking(num(checking)), 'warn'] : null, courses: home?.premium?.length ? [num(home.premium.length), ''] : null };
  const current = viewFromHash();
  return el('nav', { class: 'db-side', 'aria-label': N.menu }, el('ul', {}, ...VIEWS.map((v) => el('li', {},
    el('a', { href: `#${v}`, class: v === current ? 'on' : '', 'aria-current': v === current ? 'page' : null }, icon(ICON[v]), el('span', { class: 'db-label', text: N[v] }),
      badge[v] ? el('span', { class: `db-badge ${badge[v][1]}`, text: badge[v][0] }) : null)))));
}

async function viewNodes(v) {
  const L = t(), H = HOME_T[getLang()], N = NAV[getLang()];
  if (v === 'practice') return practiceView(dash, L);
  if (v === 'classes') return [classesBox()];
  if (v === 'payments') { const box = purchasesBox(N.payNone); return [box]; }
  if (v === 'saved') return [savedList(L)];
  if (v === 'invite') return [inviteBox(true)];
  if (v === 'certificates') {
    const { certificates } = await api('GET', `/api/certificates/mine?lang=${getLang()}`).catch(() => ({ certificates: [] }));
    const bn = getLang() === 'bn';
    return [el('section', { class: 'card dh-card' }, el('h2', { text: N.certH }), certificates.length
      ? el('ul', { class: 'db-certs' }, ...certificates.map((c) => el('li', {}, el('span', { class: 'db-cert-ico', 'aria-hidden': 'true', text: '🎓' }), el('div', {}, el('a', { href: c.url, text: c.course }),
        el('span', { class: 'muted small', text: `${new Date(c.issuedAt).toLocaleDateString(bn ? 'bn-BD' : 'en-GB')} · ${c.code}${c.status === 'revoked' ? ` · ${N.revoked}` : ''}` })))))
      : el('p', { class: 'muted small', text: N.certNone }))];
  }
  const home = await loadHome();
  if (v === 'courses') return [premiumSection(home.premium, H), videoCoursesSection(home.videoCourses, H)];
  if (v === 'tutorials') return [tutorialsCard(home.tutorials, H), masteryDashboard(L), studyPlan(L)];
  if (v === 'coding') {
    const subs = await api('GET', '/api/my-submissions').catch(() => ({ submissions: [] }));
    const V = { accepted: '✓', wrong_answer: '✗', time_limit: '⏱', runtime_error: '!', compile_error: '⚠' };
    return [el('div', { class: 'dh-two' }, codingCard(home.coding, home.contest, H), handleBox(home.coding ? { handle: home.coding.handle, hidden: home.coding.hidden } : null)),
      el('section', { class: 'card dh-card' }, el('div', { class: 'dh-head' }, el('h2', { text: N.subsH }), el('a', { class: 'small', href: '/leaderboard.html', text: N.board })),
        subs.submissions.length ? el('ul', { class: 'db-subs' }, ...subs.submissions.slice(0, 15).map((s) => el('li', { class: s.verdict === 'accepted' ? 'v-ok' : 'v-bad' },
          el('span', { class: 'db-v', 'aria-hidden': 'true', text: V[s.verdict] ?? '•' }), el('a', { href: `/problem.html?id=${encodeURIComponent(s.problemId)}`, text: s.title }),
          el('span', { class: 'muted small', text: `${s.verdict.replace('_', ' ')} · ${ago(s.at)}${s.contestId ? ' · contest' : ''}` })))) : el('p', { class: 'muted small', text: N.subsNone }))];
  }
  // overview: short on purpose; each part links to its own view for more
  const empty = !home.continue && !home.premium.length && !home.tutorials.length && !home.videoCourses.length && !(home.coding?.solved);
  return [
    continueCard(home.continue, H),
    empty ? startHere(H) : null,
    home.premium.length ? premiumSection(home.premium, H, 3) : null,
    el('div', { class: 'dh-two' }, tutorialsCard(home.tutorials, H, 3), codingCard(home.coding, home.contest, H)),
    assignmentsCard(home.assignments, H, 3),
  ].filter(Boolean);
}

async function show() {
  if (!content) return;
  const v = viewFromHash();
  side?.querySelectorAll('a').forEach((a) => { const on = a.getAttribute('href') === `#${v}`; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  side?.querySelector('a.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  content.replaceChildren(el('div', { class: 'skeleton' }));
  try { const nodes = await viewNodes(v); if (viewFromHash() === v) content.replaceChildren(...nodes.filter(Boolean)); }
  catch (e) { errorBox(content, e.message, show); }
}

function render(d) {
  const L = t();
  applyI18n(L);
  document.title = `${L.hello} · Loop & Logic`;
  dash = d;
  const name = currentUser()?.name?.split(/\s+/)[0];
  side = sidebar(null);
  content = el('div', { class: 'db-content', 'aria-live': 'polite' });
  main.replaceChildren(el('div', { class: 'page-head' }, el('h1', { text: name ? L.hi(name) : L.hello }), el('p', { text: L.helloSub })), el('div', { class: 'db-layout' }, side, content));
  Promise.all([loadHome(true), api('GET', '/api/referrals/info').catch(() => ({ on: false }))]).then(([home, inv]) => {
    const next = sidebar(home);
    if (!inv.on) next.querySelector('a[href="#invite"]')?.parentElement?.remove();
    side.replaceWith(next); side = next;
  }).catch(() => {});
  show();
}
window.addEventListener('hashchange', () => { show(); window.scrollTo({ top: 0 }); });

/** The first prototype's practice: adaptive lessons, the AI-coworker check, focus areas and evidence receipts. */
function practiceView(d, L) {
  const nodes = [];
  if (d.isNew) nodes.push(welcome(L));
  if (!d.isNew) {
    nodes.push(el('div', { class: 'stat-row' },
      stat(L.sLessons, `${num(d.stats.lessonsStarted)} / ${num(d.lessons.length)}`),
      stat(L.sQuiz, `${num(d.stats.quizzesCorrect)} / ${num(d.stats.quizzesTotal)}`),
      stat(L.sHelp, `${num(d.stats.labsDone)} / ${num(d.stats.labsTotal)}`),
      stat(L.sPractice, num(d.practice.totals.attempts))));
  }

  // left column: lessons + practice
  const lessons = el('section', { class: 'card' }, el('div', { class: 'card-head' }, el('h2', { text: L.lessons })));
  const startedLessons = d.lessons.filter((l) => l.started);
  const fresh = d.lessons.filter((l) => !l.started);
  const shown = [...startedLessons, ...fresh.slice(0, Math.max(0, 4 - startedLessons.length))];
  for (const l of shown) {
    lessons.append(el('div', { class: 'lesson-row' },
      el('div', {},
        el('h3', { text: l.title }),
        el('p', { text: l.courseTitle ?? '' }),
        l.started ? el('div', { class: 'progress' }, el('i', { style: `width:${l.percent}%` })) : el('p', { class: 'small', text: L.notStarted }),
        l.labDone ? el('div', { class: 'mini-tags' }, el('span', { class: 'tag live', text: `✓ ${L.labDone}` })) : null),
      el('div', { class: 'lesson-actions' },
        el('a', { class: `btn ${l.started ? 'secondary' : 'primary'} small`, href: `/lesson.html?id=${encodeURIComponent(l.id)}`, text: l.started ? L.open : L.start }),
        l.hasLab && l.started ? el('a', { class: 'btn ghost small', href: `/lab.html?id=${encodeURIComponent(l.id)}`, text: L.labBtn }) : null)));
  }
  if (d.lessons.length > shown.length) lessons.append(el('p', { style: 'margin:12px 0 0' }, el('a', { href: '/courses.html', text: L.more(num(d.lessons.length - shown.length)) })));

  const p = d.practice;
  const practice = el('section', { class: 'card' }, el('div', { class: 'card-head' }, el('h2', { text: L.practice })));
  if (!p.latest) {
    practice.append(el('p', { text: L.noPractice }), el('p', { class: 'muted small', text: L.noPracticeSub }), el('a', { class: 'btn primary', href: '/practice.html', text: L.practiceCta }));
  } else {
    const s = p.latest;
    const pct = s.attempts ? Math.round((s.correct / s.attempts) * 100) : 0;
    practice.append(el('div', { class: 'practice-state' },
      el('div', { class: 'ring', style: `--p:${pct}`, 'aria-label': `${pct}%` }, el('b', { text: `${num(pct)}%` })),
      el('div', {},
        el('span', { class: `tag ${s.phase === 'complete' ? 'live' : ''}`, text: L.phase[s.phase] }),
        el('p', { style: 'margin:6px 0 0', text: L.attempts(num(s.attempts), num(s.correct), num(s.independent)) }),
        s.phase === 'practice' ? el('p', { class: 'muted small', style: 'margin:4px 0 0', text: s.readyForTransfer ? L.ready : L.keepGoing }) : null)),
      el('div', { class: 'row' }, el('a', { class: 'btn secondary', href: '/practice.html', text: L.go })));
    if (p.commonMistakes.length) {
      practice.append(el('h3', { class: 'small muted', style: 'margin:16px 0 8px;text-transform:uppercase;letter-spacing:.06em', text: L.mistakes }),
        el('ul', { class: 'mistake-list' }, ...p.commonMistakes.map((m) => el('li', {}, el('span', { text: m.name }), el('b', { text: `×${num(m.count)}` })))));
    }
  }

  // right column: focus + receipts
  const focus = el('section', { class: 'card' }, el('div', { class: 'card-head' }, el('h2', { text: L.focus })));
  if (!d.focus.length) focus.append(el('p', { class: 'muted small', text: L.focusNone }));
  else focus.append(el('ul', { class: 'focus-list' }, ...d.focus.map((f) => el('li', {}, el('span', { text: f.name }),
    f.lessonId ? el('a', { class: 'btn ghost small', href: `/lesson.html?id=${encodeURIComponent(f.lessonId)}`, text: L.reread }) : null))));

  const receipts = el('section', { class: 'card' }, el('div', { class: 'card-head' }, el('h2', { text: L.receipts })));
  if (!p.receipts.length) receipts.append(el('p', { class: 'muted small', text: L.noReceipts }));
  for (const r of p.receipts) {
    receipts.append(el('div', { class: 'receipt-mini' },
      el('span', { class: 'muted small', text: ago(r.at) }),
      ...r.shown.map((x) => el('span', {}, el('span', { class: 'ok', text: '✓ ' }), x)),
      ...r.notYet.map((x) => el('span', {}, el('span', { class: 'no', text: '○ ' }), x)),
      ...r.withHelp.map((x) => el('span', { class: 'muted small', text: `${L.withHelp}: ${x}` }))));
  }

  nodes.push(el('div', { class: 'dash-grid' },
    el('div', { style: 'display:grid;gap:20px' }, lessons, practice),
    el('div', { style: 'display:grid;gap:20px' }, focus, receipts)));
  return nodes;
}

// ── My classes: join with the code from your instructor; see posts and assignments ──
const C = {
  en: { h: 'My classes', join: 'Join a class', code: 'Class code from your instructor', go: 'Join', signIn: 'Sign in to join your class', note: 'When you join, your instructor sees your progress in their class: topics opened, quiz scores and labs run. Your questions to the AI stay private.', pending: 'Waiting for your instructor to accept you', due: 'due', noDue: 'no due date', done: 'Done', todo: 'To do', read: 'Read', quiz: 'Pass the quiz', lab: 'Run the lab', leave: 'Leave class', left: 'You left the class.', joined: 'You joined', waiting: 'Request sent to', none: 'No assignments yet.', by: 'Instructor', problem: 'Solve', board: 'Class coding leaderboard', boardNote: 'Points this month from coding problems. Only public names are shown.', you: 'You', pts: 'pts', solved: 'solved', noBoard: 'Nobody in the class has solved a coding problem yet.', setName: 'Choose a public name to appear here', contests: 'Class contests', upcoming: 'Upcoming', running: 'Live now', ended: 'Ended', open: 'Open' },
  bn: { h: 'আমার ক্লাস', join: 'ক্লাসে যোগ দাও', code: 'শিক্ষকের দেওয়া ক্লাস কোড', go: 'যোগ দাও', signIn: 'ক্লাসে যোগ দিতে সাইন ইন করো', note: 'যোগ দিলে তোমার শিক্ষক তাঁর ক্লাসে তোমার অগ্রগতি দেখবেন: কোন টপিক খুলেছ, কুইজের নম্বর আর কোন ল্যাব চালিয়েছ। এআই-কে করা প্রশ্ন গোপন থাকবে।', pending: 'শিক্ষকের অনুমোদনের অপেক্ষায়', due: 'জমার শেষ দিন', noDue: 'শেষ দিন নেই', done: 'সম্পন্ন', todo: 'বাকি', read: 'পড়ো', quiz: 'কুইজে পাস করো', lab: 'ল্যাব চালাও', leave: 'ক্লাস ছাড়ো', left: 'তুমি ক্লাস ছেড়েছ।', joined: 'যোগ দিয়েছ', waiting: 'অনুরোধ পাঠানো হয়েছে', none: 'এখনো কোনো অ্যাসাইনমেন্ট নেই।', by: 'শিক্ষক', problem: 'সমাধান করো', board: 'ক্লাসের কোডিং লিডারবোর্ড', boardNote: 'এই মাসে কোডিং প্রবলেম থেকে পাওয়া পয়েন্ট। শুধু পাবলিক নাম দেখানো হয়।', you: 'তুমি', pts: 'পয়েন্ট', solved: 'সমাধান', noBoard: 'ক্লাসের কেউ এখনো কোডিং প্রবলেম সমাধান করেনি।', setName: 'এখানে দেখাতে একটা পাবলিক নাম বেছে নাও', contests: 'ক্লাস কনটেস্ট', upcoming: 'আসছে', running: 'চলছে', ended: 'শেষ', open: 'খোলো' },
};
function classesBox() {
  const L = C[getLang()];
  const box = el('section', { class: 'card my-classes', 'aria-labelledby': 'mc-h' }, el('h2', { id: 'mc-h', text: L.h }), el('div', { class: 'skeleton' }));
  const fill = async () => {
    if (!currentUser()) {
      box.replaceChildren(el('h2', { id: 'mc-h', text: L.h }), el('p', { class: 'muted small', text: L.note }), el('button', { type: 'button', class: 'btn secondary', text: L.signIn, onclick: () => showSignIn() }));
      return;
    }
    const { classes } = await api('GET', `/api/my-classes?lang=${getLang()}`).catch(() => ({ classes: [] }));
    const input = el('input', { type: 'text', id: 'mc-code', placeholder: 'ABCD-EFGH', autocomplete: 'off', style: 'text-transform:uppercase' });
    const joinBtn = el('button', { type: 'submit', class: 'btn primary', text: L.go });
    const form = el('form', { class: 'mc-join' }, el('label', { for: 'mc-code', text: L.code }), el('div', { class: 'row' }, input, joinBtn));
    form.onsubmit = async (e) => {
      e.preventDefault(); joinBtn.disabled = true;
      try { const r = await api('POST', '/api/classes/join', { code: input.value }); toast(`${r.status === 'pending' ? L.waiting : L.joined}: ${r.name}`); fill(); } catch (err) { toast(err.message); } finally { joinBtn.disabled = false; }
    };
    const kind = { read: L.read, quiz: L.quiz, lab: L.lab, custom_quiz: T[getLang()].customQuiz, problem: L.problem };
    const itemHref = (i) => (i.kind === 'problem' ? `/problem.html?id=${encodeURIComponent(i.problem)}` : i.kind === 'custom_quiz' ? `/custom-quiz.html?id=${encodeURIComponent(i.quizId)}` : `/learn.html?track=${encodeURIComponent(i.track)}&topic=${encodeURIComponent(i.topic)}${i.lab ? `#lab-${i.lab}` : ''}`);
    const when = (iso) => new Date(iso).toLocaleString(getLang() === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    // The class's own contests and coding leaderboard (public names only; you always see your own place).
    const codingBits = (c) => {
      const out = [];
      if (c.contests?.length) out.push(el('div', { class: 'mc-contests' }, el('strong', { class: 'small', text: L.contests }),
        ...c.contests.map((x) => el('a', { class: 'mc-contest', href: `/contest.html?id=${encodeURIComponent(x.id)}` }, el('span', { text: x.title }), el('span', { class: `tag ${x.state === 'running' ? 'live' : ''}`, text: `${L[x.state] ?? x.state} · ${when(x.start)}` })))));
      const b = c.board;
      if (b && b.coding) out.push(el('details', { class: 'mc-board' }, el('summary', {}, el('span', { text: L.board }), b.me.rank ? el('span', { class: 'tag', text: `#${num(b.me.rank)} · ${num(b.me.monthPoints)} ${L.pts}` }) : null),
        el('p', { class: 'muted small', text: L.boardNote }),
        el('ol', {}, ...b.rows.map((r) => el('li', { class: r.me ? 'me' : '' }, el('span', { class: 'mc-rank', text: `#${num(r.rank)}` }), el('span', { class: 'mc-name', text: r.me ? `${r.handle ?? L.you}${r.handle ? ` (${L.you})` : ''}` : r.handle }), el('span', { class: 'muted small', text: `${num(r.monthPoints)} ${L.pts} · ${num(r.solved)} ${L.solved}` })))),
        b.me.handle ? null : el('a', { class: 'small', href: '/leaderboard.html', text: `${L.setName} →` })));
      return out;
    };
    box.replaceChildren(el('h2', { id: 'mc-h', text: L.h }),
      ...classes.map((c) => el('div', { class: 'mc-class' },
        el('div', { class: 'mc-head' }, el('strong', { text: c.name }), el('span', { class: 'muted small', text: `${L.by}: ${c.instructor}` })),
        c.status === 'pending' ? el('p', { class: 'tag', text: L.pending }) : null,
        ...c.posts.slice(0, 2).map((p) => el('div', { class: 'mc-post' }, el('strong', { text: `${p.pinned ? '📌 ' : ''}${p.title}` }), el('p', { text: p.body }), el('span', { class: 'muted small', text: ago(p.at) }))),
        c.status === 'active' ? (c.assignments.length ? el('div', { class: 'mc-assign' }, ...c.assignments.map((a) => {
          const done = a.items.filter((i) => i.done).length;
          return el('details', { open: done < a.items.length || null },
            el('summary', {}, el('span', { text: a.title }), el('span', { class: `tag ${done === a.items.length ? 'live' : ''}`, text: `${num(done)}/${num(a.items.length)} · ${a.due ? `${L.due} ${new Date(a.due).toLocaleDateString(getLang() === 'bn' ? 'bn-BD' : 'en-GB')}` : L.noDue}` })),
            el('ul', {}, ...a.items.map((i) => el('li', {}, el('span', { class: i.done ? 'ok' : 'todo', text: i.done ? '✓' : '○' }), ' ', `${kind[i.kind]}: `,
              el('a', { href: itemHref(i), text: i.title })))));
        })) : el('p', { class: 'muted small', text: L.none })) : null,
        ...(c.status === 'active' ? codingBits(c) : []),
        el('button', { type: 'button', class: 'linkish small', text: L.leave, onclick: async () => { if (!confirm(`${L.leave}: ${c.name}?`)) return; await api('POST', `/api/classes/${c.id}/leave`); toast(L.left); fill(); } }))),
      el('details', { class: 'mc-joinbox', open: !classes.length || null }, el('summary', { text: L.join }), el('p', { class: 'muted small', text: L.note }), form));
  };
  fill().catch(() => {});
  return box;
}

/** Payments for paid courses, while any is waiting or recently decided. */
function purchasesBox(emptyText) {
  const bn = getLang() === 'bn';
  const box = el('div');
  if (!currentUser()) return box;
  api('GET', '/api/my-orders').then(({ orders }) => {
    if (!orders.length) { if (emptyText) box.replaceWith(el('section', { class: 'card dh-card' }, el('h2', { text: bn ? 'আমার কেনাকাটা' : 'My purchases' }), el('p', { class: 'muted small', text: emptyText }))); return; }
    const st = { pending: bn ? 'যাচাই চলছে' : 'Being checked', approved: bn ? 'অনুমোদিত' : 'Approved', rejected: bn ? 'গ্রহণ করা হয়নি' : 'Not accepted', cancelled: bn ? 'বাতিল' : 'Cancelled' };
    box.replaceWith(el('section', { class: 'card my-classes' }, el('h2', { text: bn ? 'আমার কেনাকাটা' : 'My purchases' }),
      ...orders.slice(0, 30).map((o) => el('div', { class: 'mc-head' }, el('strong', { text: o.courseTitle }), el('span', { class: `tag ${o.status === 'approved' ? 'live' : ''}`, text: st[o.status] ?? o.status }),
        el('span', { class: 'muted small', text: `৳ ${num(o.total)} · ${ago(o.createdAt)}${o.reason ? ` · ${o.reason}` : ''}` }),
        el('a', { href: o.status === 'approved' ? `/watch.html?course=${encodeURIComponent(o.courseId)}` : `/buy.html?course=${encodeURIComponent(o.courseId)}`, text: o.status === 'approved' ? (bn ? 'দেখো' : 'Watch') : (bn ? 'খোলো' : 'Open') })))));
  }).catch(() => {});
  return box;
}

// ── Invite a friend: the student's invite link, what each side gets, and gift codes earned ──
const I = {
  en: {
    h: 'Invite a friend', p: (off, gift) => `Share your link. Your friend gets ${off} off their first Premium course. When their payment is approved, you get a ${gift} gift code for your next course.`,
    code: 'Your invite code', link: 'Your invite link', copy: 'Copy link', copied: 'Link copied.', share: 'Share on WhatsApp', msg: (off, url) => `I am learning on Loop & Logic. Use my invite link and get ${off} off your first Premium course: ${url}`,
    joined: (n) => `${n} friend${n === '1' ? '' : 's'} joined`, waiting: (n) => `${n} waiting for approval`, gifts: 'Your gift codes', off: (m) => `${m} off any Premium course`, until: (d) => `use by ${d}`, used: 'Used', expired: 'Expired',
    capped: (n) => `You have earned the most gifts (${n}). Thank you for spreading the word!`, rules: (n, d) => `Up to ${n} gift codes. Each works once, for your account only, for ${d} days.`,
    pick: 'Make your link personal', pickHint: '3–20 letters, numbers, - or _, starting with a letter. You can change it once a week; an old link keeps working for 30 days.',
    name: 'Your link name', save: 'Save', saved: 'Saved. Share your new link.', remove: 'Use the code link instead', removed: 'Your link now uses your code.', change: 'Change', next: (d) => `You can change it again after ${d}.`,
  },
  bn: {
    h: 'বন্ধুকে আমন্ত্রণ জানাও', p: (off, gift) => `তোমার লিংক শেয়ার করো। তোমার বন্ধু প্রথম প্রিমিয়াম কোর্সে ${off} ছাড় পাবে। তার পেমেন্ট অনুমোদন হলে তুমি পরের কোর্সের জন্য ${gift} গিফট কোড পাবে।`,
    code: 'তোমার আমন্ত্রণ কোড', link: 'তোমার আমন্ত্রণ লিংক', copy: 'লিংক কপি করো', copied: 'লিংক কপি হয়েছে।', share: 'হোয়াটসঅ্যাপে শেয়ার করো', msg: (off, url) => `আমি Loop & Logic-এ শিখছি। আমার আমন্ত্রণ লিংক দিয়ে প্রথম প্রিমিয়াম কোর্সে ${off} ছাড় নাও: ${url}`,
    joined: (n) => `${n} জন বন্ধু যোগ দিয়েছে`, waiting: (n) => `${n}টি অনুমোদনের অপেক্ষায়`, gifts: 'তোমার গিফট কোড', off: (m) => `যেকোনো প্রিমিয়াম কোর্সে ${m} ছাড়`, until: (d) => `${d}-এর মধ্যে ব্যবহার করো`, used: 'ব্যবহৃত', expired: 'মেয়াদ শেষ',
    capped: (n) => `তুমি সর্বোচ্চ গিফট (${n}টি) পেয়ে গেছ। ছড়িয়ে দেওয়ার জন্য ধন্যবাদ!`, rules: (n, d) => `সর্বোচ্চ ${n}টি গিফট কোড। প্রতিটি একবার, শুধু তোমার অ্যাকাউন্টে, ${d} দিনের জন্য।`,
    pick: 'নিজের মতো লিংক বানাও', pickHint: '৩–২০টি অক্ষর, সংখ্যা, - বা _; শুরুতে একটা অক্ষর। সপ্তাহে একবার বদলানো যায়; পুরোনো লিংক ৩০ দিন কাজ করবে।',
    name: 'লিংকের নাম', save: 'সেভ করো', saved: 'সেভ হয়েছে। নতুন লিংকটা শেয়ার করো।', remove: 'কোডের লিংক ব্যবহার করো', removed: 'তোমার লিংক এখন কোড দিয়ে।', change: 'বদলাও', next: (d) => `${d}-এর পরে আবার বদলাতে পারবে।`,
  },
};
function inviteBox() {
  let box = el('div');
  if (!currentUser()) return box;
  const draw = () => api('GET', '/api/referrals/mine').then((r) => {
    if (!r.code && !r.rewards?.length) return;
    const L = I[getLang()];
    const lang = getLang();
    const off = moneyText(r.friend, lang), gift = moneyText(r.reward, lang);
    // Short links: /i/<name> once the student picks a name, /i/REF-XXXXXX until then (?ref= links still work too).
    const url = r.code ? `${location.origin}/i/${r.link?.name ?? r.code}` : null;
    const copy = url ? el('button', { type: 'button', class: 'btn primary small', text: L.copy, onclick: () => navigator.clipboard?.writeText(url).then(() => toast(L.copied), () => toast(url)) }) : null;
    const next = el('section', { class: 'card invite-card', id: 'invite', 'aria-labelledby': 'invite-h' },
      el('h2', { id: 'invite-h', text: L.h }),
      r.code ? el('p', { class: 'muted', text: L.p(off, gift) }) : null,
      r.code ? el('div', { class: 'invite-link' },
        el('div', {}, el('span', { class: 'muted small', text: L.code }), el('strong', { class: 'mono', text: r.code })),
        el('div', { class: 'invite-url' }, el('span', { class: 'muted small', text: L.link }), el('input', { type: 'text', readonly: true, value: url, 'aria-label': L.link, onfocus: (e) => e.target.select() })),
        el('div', { class: 'invite-btns' }, copy, el('a', { class: 'btn ghost small', href: `https://wa.me/?text=${encodeURIComponent(L.msg(off, url))}`, target: '_blank', rel: 'noopener', text: L.share }))) : null,
      r.code ? el('p', { class: 'small', text: [L.joined(num(r.joined)), r.waiting ? L.waiting(num(r.waiting)) : null].filter(Boolean).join(' · ') }) : null,
      r.rewards.length ? el('div', { class: 'invite-gifts' }, el('h3', { text: L.gifts }), ...r.rewards.map((g) => el('div', { class: `invite-gift${g.used || g.expired ? ' done' : ''}` },
        el('strong', { class: 'mono', text: g.code }), el('span', { text: L.off(moneyText(g, lang)) }),
        el('span', { class: 'muted small', text: g.used ? L.used : g.expired ? L.expired : g.end ? L.until(fmtDay(g.end, lang)) : '' }),
        !g.used && !g.expired ? el('a', { class: 'linkish small', href: '/paid-courses.html', text: lang === 'bn' ? 'কোর্স দেখো' : 'See courses' }) : null))) : null,
      r.code ? linkForm(r, L, lang) : null,
      r.capped ? el('p', { class: 'muted small', text: L.capped(num(r.maxRewards)) }) : r.code ? el('p', { class: 'muted small', text: L.rules(num(r.maxRewards), num(r.rewardDays)) }) : null);
    box.replaceWith(next); box = next;
    if (location.hash === '#invite') document.getElementById('invite')?.scrollIntoView();
  }).catch(() => {});
  /** loopnlogic.com/i/[name] with a Save button; locked for a week after a change. */
  function linkForm(r, L, lang) {
    const locked = Boolean(r.link?.changeAfter);
    const input = el('input', { type: 'text', id: 'invite-name', value: r.link?.name ?? '', maxlength: '20', autocomplete: 'off', spellcheck: 'false', placeholder: lang === 'bn' ? 'যেমন adib' : 'e.g. adib', disabled: locked || null, 'aria-describedby': 'invite-name-hint' });
    const save = el('button', { type: 'submit', class: 'btn secondary small', text: L.save, disabled: locked || null });
    const form = el('form', { class: 'invite-name' },
      el('label', { for: 'invite-name', text: L.name }),
      el('div', { class: 'invite-name-row' }, el('span', { class: 'invite-prefix', text: `${location.host}/i/` }), input, save),
      el('span', { class: 'muted small', id: 'invite-name-hint', text: locked ? L.next(fmtDay(String(r.link.changeAfter).slice(0, 10), lang)) : L.pickHint }),
      r.link && !locked ? el('button', { type: 'button', class: 'linkish small', text: L.remove, onclick: () => send('') }) : null);
    async function send(name) {
      save.disabled = true;
      try { await api('POST', '/api/referrals/link', { name }); toast(name ? L.saved : L.removed); draw(); }
      catch (e) { toast(e.message); save.disabled = false; }
    }
    form.onsubmit = (e) => { e.preventDefault(); send(input.value.trim()); };
    return el('details', { class: 'invite-pick', open: !r.link || null }, el('summary', { text: r.link ? `${L.change}: ${location.host}/i/${r.link.name}` : L.pick }), form);
  }
  draw();
  return box;
}

async function load() {
  if (await signInGate(main, getLang() === 'bn' ? '‘আমার শেখা’ দেখতে সাইন ইন করো' : 'Sign in to see My learning')) return;
  try { render(await api('GET', `/api/dashboard?lang=${getLang()}`)); } catch (e) { errorBox(main, e.message, load); }
}
window.addEventListener('ll-auth', () => load());

await ensureSignedIn();
mountNav('dashboard', load);
applyI18n(t());
load();
