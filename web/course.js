// One course: adaptive lessons (with progress), practice, and the video course (played in the site).
import { api, getLang, applyI18n, mountNav, el, num, ago, errorBox, ensureSignedIn, currentUser, toast } from './common.js';
import { launchLabel, batchLine, seatsInfo, ratingInfo, starsEl, bonusEl } from './premium-ui.js';
import { reviewsSection } from './reviews.js';
import { thumbEl, parseOutlineLine, splitModuleTitle } from './course-thumbs.js';
import { resourceGroups } from './course-resources.js';

const T = {
  en: {
    tagline: 'Learn with purpose', foot: 'Loop & Logic · answers come only from reviewed notes and approved websites',
    courses: 'Courses', lessons: 'Adaptive lessons', practice: 'Practice', videos: 'Video playlists', videosN: (n) => `${n} videos`,
    start: 'Start', resume: 'Continue', review: 'Review', labBtn: 'Lab', labDone: 'Lab done', labPart: (c, t) => `Lab ${c}/${t}`, labTime: (m) => `Lab · ${m} min`, vids: (n) => `${n} videos`, done: (p) => `${p}% read`, quiz: (c, t) => `${c} of ${t} quizzes correct`, last: 'last read',
    noLessons: 'Adaptive lessons for this course are on the way.', noLessonsSub: 'Until then, watch the full video course here, in Bangla.',
    practiceH: 'Judge the AI coworker', practiceP: 'Decide whether an AI’s pricing advice is right, see why you went wrong, then take a sealed check with no help.', practiceCta: 'Open practice',
    watch: 'Watch on YouTube', startWatching: 'Start watching', keepWatching: 'Continue watching', rewatch: 'Watch again', vcourse: 'Video course', watchedN: (a, b) => `${a} of ${b} watched`, hm: (h, m) => (h ? `${h} h ${m} min` : `${m} min`), by: (b) => `by ${b}`, ytLink: 'Playlist on YouTube ↗', adaptiveTag: 'Lessons + labs', videoTag: 'Video playlists', notFound: 'Course not found.', back: 'Back to courses',
    enroll: (p) => `Enroll now · ${p}`, enrollShort: 'Enroll now', nextBatch: 'Next batch', instructorFact: 'Instructor', off: (n) => `Save ${n}%`, offer: 'Limited-time offer', premium: 'Premium course',
    ownedNote: 'You own this course.', continueBtn: 'Continue learning', pending: 'Payment under review',
    pendingNote: 'We are checking your payment. The course unlocks as soon as an admin approves it, usually within a day.',
    pendingOpen: (n) => `We are checking your payment, usually within a day. Meanwhile the next ${n} videos after the free demos are open.`, watchOpen: 'Watch the open videos',
    trust: 'Pay with bKash, Nagad or Rocket. An admin checks the payment and unlocks the course, usually within a day.',
    access: (m) => (m ? `Access for ${m} months` : 'Lifetime access'), samples: (n) => `${n} free demo videos`, modulesN: (n) => `${n} modules, each with an assignment and a project`, modulesOnly: (n) => `${n} modules`,
    outlineH: 'Course outline', modulesH: 'Module by module', weeksH: 'Week by week', expandAll: 'Expand all', collapseAll: 'Collapse all',
    classN: (n) => `Class ${n}`, classesN: (n) => `${n} classes`, testsN: (n) => `${n} ${n === '1' ? 'test' : 'tests'}`, assignN: (n) => `${n} ${n === '1' ? 'assignment' : 'assignments'}`, projectsN: (n) => `${n} ${n === '1' ? 'project' : 'projects'}`, weeksN: (n) => `${n} weeks`, modulesCount: (n) => `${n} modules`, testTag: 'Test', assignment: 'Assignment', project: 'Project', assessH: 'How you are assessed',
    noVideosH: 'Class videos are on the way', noVideosP: 'Enrol now to keep your seat. Each class is added here as soon as it is recorded.',
    fullCta: 'Join the waitlist for the next batch', fullNote: 'Every seat in this batch is taken. Join the waitlist and we will tell you when the next batch opens.',
    writtenH: 'Modules to read and practise', writtenP: (m, n, l) => `${m} modules with ${n} topics${l ? ` and ${l} interactive labs` : ''}, with quizzes and practice to go with your classes. These are free for everyone.`, writtenBtn: 'Open the modules', topicsN: (n) => `${n} topics`, labTag: 'Lab',
    passTag: 'Practice pass', passAbout: 'About the pass', passOwned: 'Your pass is active.', passLab: 'Open Project Lab', passIv: 'Open the interview bank', passBuy: (p) => `Get the pass · ${p}`, passBuyShort: 'Get the pass',
    seatsOf: (left, total) => `${left} of ${total} seats left in this batch`, ratingsN: (n) => `${n} ratings`,
    resH: 'Resources', resP: (n) => `${n} study files in order: slides, notes, books and past questions. Tap a file to read it here, or open it in Google Drive.`, filesN: (n) => `${n} files`, resDrive: 'Open in Drive ↗', resClose: 'Close',
    resG: { books: 'Books and syllabus', slides: 'Slides', notes: 'Notes and problem sets', questions: 'Previous questions', lab: 'Lab and projects' },
    kinds: { pdf: 'PDF', slides: 'Slides', doc: 'Word', sheet: 'Sheet', image: 'Image', video: 'Video', file: 'File' },
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', foot: 'লুপ অ্যান্ড লজিক · উত্তর আসে শুধু পর্যালোচিত নোট আর অনুমোদিত ওয়েবসাইট থেকে',
    courses: 'কোর্স', lessons: 'অ্যাডাপটিভ পাঠ', practice: 'অনুশীলন', videos: 'ভিডিও প্লেলিস্ট', videosN: (n) => `${n}টি ভিডিও`,
    start: 'শুরু করো', resume: 'চালিয়ে যাও', review: 'আবার দেখো', labBtn: 'ল্যাব', labDone: 'ল্যাব সম্পন্ন', labPart: (c, t) => `ল্যাব ${c}/${t}`, labTime: (m) => `ল্যাব · ${m} মিনিট`, vids: (n) => `${n}টি ভিডিও`, done: (p) => `${p}% পড়া হয়েছে`, quiz: (c, t) => `${t}টির মধ্যে ${c}টি কুইজ ঠিক`, last: 'শেষ পড়া',
    noLessons: 'এই কোর্সের অ্যাডাপটিভ পাঠ আসছে।', noLessonsSub: 'ততদিন পুরো ভিডিও কোর্স এখানেই বাংলায় দেখো।',
    practiceH: 'এআই সহকর্মীর পরামর্শ যাচাই', practiceP: 'এআই-এর দামের পরামর্শ ঠিক কি না সিদ্ধান্ত নাও, কোথায় ভুল হলো দেখো, তারপর সাহায্য ছাড়া বন্ধ যাচাই দাও।', practiceCta: 'অনুশীলন খোলো',
    watch: 'ইউটিউবে দেখো', startWatching: 'দেখা শুরু করো', keepWatching: 'দেখা চালিয়ে যাও', rewatch: 'আবার দেখো', vcourse: 'ভিডিও কোর্স', watchedN: (a, b) => `${b}টির মধ্যে ${a}টি দেখা হয়েছে`, hm: (h, m) => (h ? `${h} ঘণ্টা ${m} মিনিট` : `${m} মিনিট`), by: (b) => `${b}-এর ভিডিও`, ytLink: 'ইউটিউবে প্লেলিস্ট ↗', adaptiveTag: 'পাঠ + ল্যাব', videoTag: 'ভিডিও প্লেলিস্ট', notFound: 'কোর্স পাওয়া যায়নি।', back: 'কোর্সে ফিরে যাও',
    enroll: (p) => `এখনই ভর্তি হও · ${p}`, enrollShort: 'এখনই ভর্তি হও', nextBatch: 'পরের ব্যাচ', instructorFact: 'শিক্ষক', off: (n) => `${n}% ছাড়`, offer: 'সীমিত সময়ের অফার', premium: 'প্রিমিয়াম কোর্স',
    ownedNote: 'কোর্সটা তোমার কেনা আছে।', continueBtn: 'শেখা চালিয়ে যাও', pending: 'পেমেন্ট যাচাই চলছে',
    pendingNote: 'তোমার পেমেন্ট যাচাই হচ্ছে। অ্যাডমিন অনুমোদন দিলেই কোর্স খুলে যাবে, সাধারণত এক দিনের মধ্যে।',
    pendingOpen: (n) => `তোমার পেমেন্ট যাচাই হচ্ছে, সাধারণত এক দিনের মধ্যে। ততক্ষণ ফ্রি ডেমোর পরের ${n}টি ভিডিও খোলা।`, watchOpen: 'খোলা ভিডিওগুলো দেখো',
    trust: 'bKash, Nagad বা Rocket দিয়ে পেমেন্ট করো। একজন অ্যাডমিন পেমেন্ট মিলিয়ে কোর্স খুলে দেন, সাধারণত এক দিনের মধ্যে।',
    access: (m) => (m ? `${m} মাসের অ্যাক্সেস` : 'আজীবন অ্যাক্সেস'), samples: (n) => `${n}টি ফ্রি ডেমো ভিডিও`, modulesN: (n) => `${n}টি মডিউল, প্রতিটিতে অ্যাসাইনমেন্ট আর প্রজেক্ট`, modulesOnly: (n) => `${n}টি মডিউল`,
    outlineH: 'কোর্স আউটলাইন', modulesH: 'মডিউল ধরে ধরে', weeksH: 'সপ্তাহ ধরে ধরে', expandAll: 'সব খোলো', collapseAll: 'সব বন্ধ করো',
    classN: (n) => `ক্লাস ${n}`, classesN: (n) => `${n}টি ক্লাস`, testsN: (n) => `${n}টি টেস্ট`, assignN: (n) => `${n}টি অ্যাসাইনমেন্ট`, projectsN: (n) => `${n}টি প্রজেক্ট`, weeksN: (n) => `${n} সপ্তাহ`, modulesCount: (n) => `${n}টি মডিউল`, testTag: 'টেস্ট', assignment: 'অ্যাসাইনমেন্ট', project: 'প্রজেক্ট', assessH: 'মূল্যায়ন কীভাবে হবে',
    noVideosH: 'ক্লাসের ভিডিও আসছে', noVideosP: 'এখনই ভর্তি হয়ে জায়গা নিশ্চিত করো। প্রতিটা ক্লাস রেকর্ড হলেই এখানে যোগ হবে।',
    fullCta: 'পরের ব্যাচের ওয়েটলিস্টে যোগ দাও', fullNote: 'এই ব্যাচের সব সিট পূরণ হয়ে গেছে। ওয়েটলিস্টে যোগ দাও, পরের ব্যাচ খুললে জানাব।',
    writtenH: 'পড়া আর অনুশীলনের মডিউল', writtenP: (m, n, l) => `${m}টি মডিউলে ${n}টি টপিক${l ? ` আর ${l}টি ইন্টারঅ্যাকটিভ ল্যাব` : ''}, সাথে কুইজ আর অনুশীলন; ক্লাসের পাশাপাশি পড়ার জন্য। এগুলো সবার জন্য ফ্রি।`, writtenBtn: 'মডিউলগুলো খোলো', topicsN: (n) => `${n}টি টপিক`, labTag: 'ল্যাব',
    passTag: 'প্র্যাকটিস পাস', passAbout: 'পাসে যা আছে', passOwned: 'তোমার পাস চালু আছে।', passLab: 'প্রজেক্ট ল্যাব খোলো', passIv: 'ইন্টারভিউ ব্যাংক খোলো', passBuy: (p) => `পাস নাও · ${p}`, passBuyShort: 'পাস নাও',
    seatsOf: (left, total) => `এই ব্যাচে ${total}টির মধ্যে ${left}টি সিট বাকি`, ratingsN: (n) => `${n}টি রেটিং`,
    resH: 'রিসোর্স', resP: (n) => `ক্রম অনুযায়ী ${n}টি পড়ার ফাইল: স্লাইড, নোট, বই আর আগের প্রশ্ন। ফাইলে চাপ দিলে এখানেই পড়া যাবে, চাইলে গুগল ড্রাইভেও খোলা যাবে।`, filesN: (n) => `${n}টি ফাইল`, resDrive: 'ড্রাইভে খোলো ↗', resClose: 'বন্ধ করো',
    resG: { books: 'বই আর সিলেবাস', slides: 'স্লাইড', notes: 'নোট আর প্রবলেম সেট', questions: 'আগের প্রশ্ন', lab: 'ল্যাব আর প্রজেক্ট' },
    kinds: { pdf: 'PDF', slides: 'স্লাইড', doc: 'Word', sheet: 'শিট', image: 'ছবি', video: 'ভিডিও', file: 'ফাইল' },
  },
};
const t = () => T[getLang()];
const id = new URLSearchParams(location.search).get('id') ?? '';
const main = document.getElementById('main');

function videoCard(c, v, L) {
  const watch = (id) => `/watch.html?course=${encodeURIComponent(c.id)}&v=${encodeURIComponent(id)}`;
  const p = v.progress;
  const label = p.watched === 0 ? L.startWatching : p.watched === p.total ? L.rewatch : L.keepWatching;
  return el('div', { class: 'card', id: 'videos' },
    el('div', { class: 'card-head' }, el('h2', { text: L.vcourse }), el('span', { class: 'muted small', text: `${L.videosN(num(p.total))} · ${L.hm(num(p.totalTime.hours), num(p.totalTime.minutes))}` })),
    el('div', { class: 'vcourse-head' },
      el('div', { class: 'progress', role: 'progressbar', 'aria-valuenow': String(p.percent), 'aria-valuemin': '0', 'aria-valuemax': '100' }, el('i', { style: `width:${p.percent}%` })),
      el('span', { class: 'small muted', text: L.watchedN(num(p.watched), num(p.total)) }),
      p.nextUp ? el('a', { class: 'btn primary small', href: watch(p.nextUp), text: label }) : null),
    el('div', { class: 'vlist' }, ...v.sections.map((s, si) => el('details', { open: si === 0 && v.sections.length <= 3 },
      el('summary', {}, el('span', { text: s.title }), el('span', { text: `${num(s.items.filter((i) => i.watched).length)}/${num(s.items.length)}` })),
      el('ol', {}, ...s.items.map((i) => el('li', {}, el('a', { href: watch(i.id) },
        el('span', { class: `tick ${i.watched ? 'on' : ''}`, text: i.watched ? '✓' : num(i.n) }),
        el('span', {}, i.title, i.by ? el('span', { class: 'by', text: L.by(i.by) }) : null),
        el('span', { class: 'dur', text: i.duration }))))),
      el('p', { class: 'small', style: 'margin:6px 0 0' }, el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', text: L.ytLink }))))));
}

const enc = encodeURIComponent;

const C = {
  en: { h: 'Certificate', watchAll: (w, n) => `Watch all ${n} videos to get a certificate (${w} done).`, signIn: 'Sign in to get a certificate when you finish.', ready: 'You finished every video. Get your certificate:', name: 'Name on the certificate', get: 'Get certificate', view: 'View your certificate', manual: 'Certificates for this course are given by the instructors after the final assessment.', nameHelp: 'Type it exactly as it should be printed. It cannot be changed later.' },
  bn: { h: 'সার্টিফিকেট', watchAll: (w, n) => `সার্টিফিকেট পেতে ${n}টি ভিডিওর সবগুলো দেখো (${w}টি হয়েছে)।`, signIn: 'শেষ করলে সার্টিফিকেট পেতে সাইন ইন করো।', ready: 'তুমি সব ভিডিও শেষ করেছ। সার্টিফিকেট নাও:', name: 'সার্টিফিকেটে নাম', get: 'সার্টিফিকেট নাও', view: 'তোমার সার্টিফিকেট দেখো', manual: 'এই কোর্সের সার্টিফিকেট শেষ মূল্যায়নের পর শিক্ষকেরা দেন।', nameHelp: 'যেভাবে ছাপা হবে ঠিক সেভাবে লেখো। পরে বদলানো যাবে না।' },
};
/** The certificate box under the videos: progress, the claim form when finished, or a link to the certificate. */
function certSlot(courseId, v) {
  const box = el('div', { class: 'cert-box', 'aria-live': 'polite' });
  const L = C[getLang()];
  const show = async () => {
    let s;
    try { s = await api('GET', `/api/certificates/status/${enc(courseId)}?lang=${getLang()}`); } catch { return; }
    if (s.rule === 'off' || !s.total) { box.replaceChildren(); return; }
    const head = el('h3', { text: `🎓 ${L.h}` });
    if (s.certificate) { box.replaceChildren(head, el('a', { class: 'btn primary small', href: s.certificate.url, text: L.view })); return; }
    if (s.rule === 'manual') { box.replaceChildren(head, el('p', { class: 'small muted', text: L.manual })); return; }
    if (!s.signedIn) { box.replaceChildren(head, el('p', { class: 'small muted', text: L.signIn })); return; }
    if (!s.eligible) { box.replaceChildren(head, el('p', { class: 'small muted', text: L.watchAll(num(s.watched), num(s.total)) })); return; }
    const input = el('input', { type: 'text', id: 'cert-name', value: s.suggestedName ?? currentUser()?.name ?? '', maxlength: '80', autocomplete: 'name', 'aria-describedby': 'cert-name-help' });
    const btn = el('button', { class: 'btn primary small', type: 'submit', text: L.get });
    const form = el('form', { class: 'cert-claim' }, el('label', { for: 'cert-name', text: L.name }), input, el('small', { id: 'cert-name-help', class: 'muted', text: L.nameHelp }), btn);
    form.onsubmit = async (e) => {
      e.preventDefault(); btn.disabled = true;
      try { const c = await api('POST', '/api/certificates/claim', { courseId, name: input.value, lang: getLang() }); location.href = c.url; }
      catch (err) { btn.disabled = false; toast(err.message); }
    };
    box.replaceChildren(head, el('p', { class: 'small', text: L.ready }), form);
  };
  if (v.progress.total) show();
  return box;
}

const ICON = {
  chev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  task: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6v20h12V8z"/><path d="M14 2v6h6M9 13h6M9 17h4"/></svg>',
  project: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z"/></svg>',
  test: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>',
};
const iconEl = (cls, key) => { const s = el('span', { class: cls, 'aria-hidden': 'true' }); s.innerHTML = ICON[key]; return s; };

/** The week-by-week (or module-by-module) plan: a numbered timeline of weeks that open to show each class. */
function curriculum(o, L) {
  const weeks = o.modules.map((m) => ({ ...m, head: splitModuleTitle(m.title), lines: m.topics.map(parseOutlineLine) }));
  const count = (k) => weeks.reduce((n, w) => n + w.lines.filter((x) => x.kind === k).length, 0);
  const classes = count('class'), tests = count('test');
  const assigns = weeks.filter((w) => w.assignment).length, projects = weeks.filter((w) => w.project).length;
  const byWeek = weeks.length > 1 && weeks.every((w) => /^(week|সপ্তাহ)/i.test(w.head.label));
  const stats = [byWeek ? L.weeksN(num(weeks.length)) : L.modulesCount(num(weeks.length)), classes ? L.classesN(num(classes)) : null,
    tests ? L.testsN(num(tests)) : null, assigns ? L.assignN(num(assigns)) : null, projects ? L.projectsN(num(projects)) : null].filter(Boolean);
  const items = weeks.map((w, i) => el('details', { class: 'cur-week', open: i === 0 },
    el('summary', {},
      el('span', { class: 'cur-num', 'aria-hidden': 'true', text: num(i + 1) }),
      el('span', { class: 'cur-ttl' }, w.head.label ? el('small', { text: w.head.label }) : null, el('b', { text: w.head.title })),
      el('span', { class: 'cur-meta' },
        w.duration ? el('span', { class: 'cur-chip', text: w.duration }) : null,
        w.lines.some((x) => x.kind === 'test') ? el('span', { class: 'cur-chip test' }, iconEl('ic', 'test'), L.testTag) : null,
        w.assignment ? el('span', { class: 'cur-chip assign' }, iconEl('ic', 'task'), L.assignment) : null,
        w.project ? el('span', { class: 'cur-chip project' }, iconEl('ic', 'project'), L.project) : null),
      iconEl('cur-chev', 'chev')),
    el('div', { class: 'cur-body' },
      w.lines.length ? el('ol', { class: 'cur-lines' }, ...w.lines.map((x) => el('li', { class: `cur-line ${x.kind}` },
        x.kind === 'class' ? el('span', { class: 'cur-cn', text: L.classN(num(x.n)) })
          : x.kind === 'test' ? el('span', { class: 'cur-cn test' }, iconEl('ic', 'test'), L.testTag)
            : el('span', { class: 'cur-dot', 'aria-hidden': 'true' }),
        el('div', { class: 'cur-txt' }, ...(x.kind === 'topic' && !x.detail ? [x.title] : [el('b', { text: x.title }), x.detail ? el('span', { text: x.detail }) : null]))))) : null,
      w.assignment || w.project ? el('div', { class: 'cur-tasks' },
        w.assignment ? el('div', { class: 'cur-task assign' }, iconEl('ic', 'task'), el('div', {}, el('b', { text: L.assignment }), el('span', { text: w.assignment }))) : null,
        w.project ? el('div', { class: 'cur-task project' }, iconEl('ic', 'project'), el('div', {}, el('b', { text: L.project }), el('span', { text: w.project }))) : null) : null)));
  const toggle = el('button', { type: 'button', class: 'cur-toggle', text: L.expandAll });
  const sync = () => { const all = items.every((d) => d.open); toggle.textContent = all ? L.collapseAll : L.expandAll; toggle.setAttribute('aria-pressed', String(all)); };
  toggle.addEventListener('click', () => { const open = !items.every((d) => d.open); items.forEach((d) => { d.open = open; }); sync(); });
  items.forEach((d) => d.addEventListener('toggle', sync));
  sync();
  return el('div', { class: 'cur', id: 'curriculum' },
    el('div', { class: 'cur-head' },
      el('div', {}, el('h3', { text: byWeek ? L.weeksH : L.modulesH }), el('p', { class: 'cur-stats', text: stats.join(' · ') })),
      weeks.length > 1 ? toggle : null),
    el('div', { class: 'cur-list' }, ...items));
}

function outlineCard(o, L, heading = L.outlineH) {
  if (!o) return null;
  return el('section', { class: 'card outline', 'aria-labelledby': 'outline-h' },
    el('h2', { id: 'outline-h', text: heading }),
    o.facts.length ? el('ul', { class: 'fact-chips' }, ...o.facts.map((f) => el('li', {}, el('b', { text: `${f.label}: ` }), f.value))) : null,
    o.about ? el('p', { class: 'about', text: o.about }) : null,
    o.lists.length ? el('div', { class: 'two-lists' }, ...o.lists.map((l) => el('div', {}, el('h3', { text: l.title }), el('ul', {}, ...l.items.map((i) => el('li', { text: i })))))) : null,
    o.modules.length ? curriculum(o, L) : null,
    o.assessment.length ? el('div', {}, el('h3', { text: L.assessH }),
      el('table', { class: 'assess' }, el('tbody', {}, ...o.assessment.map((a) => el('tr', {}, el('td', { text: a.label }), el('td', { text: a.weight })))))) : null);
}

/** The written modules on the site that go with this course, topic by topic (free for everyone). */
function writtenCard(tr, L) {
  const modules = (tr?.modules ?? []).map((m) => ({ ...m, topics: m.topics.filter((x) => x.available) })).filter((m) => m.topics.length);
  if (!modules.length) return null;
  const topics = modules.reduce((n, m) => n + m.topics.length, 0), labs = modules.reduce((n, m) => n + m.topics.reduce((k, x) => k + (x.labs || 0), 0), 0);
  const base = `/learn.html?track=${enc(tr.id)}`;
  return el('section', { class: 'card outline written', id: 'modules', 'aria-labelledby': 'written-h' },
    el('h2', { id: 'written-h', text: L.writtenH }),
    el('p', { class: 'about', text: L.writtenP(num(modules.length), num(topics), labs ? num(labs) : '') }),
    el('div', { class: 'modules' }, ...modules.map((m, i) => el('details', { class: 'module', open: i === 0 },
      el('summary', {}, el('span', { class: 'num', 'aria-hidden': 'true', text: num(i + 1) }), el('span', { class: 't', text: m.title }), el('span', { class: 'd', text: L.topicsN(num(m.topics.length)) })),
      el('div', { class: 'body' }, el('ul', {}, ...m.topics.map((x) => el('li', {}, el('a', { href: `${base}&topic=${enc(x.id)}`, text: x.title }), x.labs ? el('span', { class: 'lab-tag', text: L.labTag }) : null))))))),
    el('a', { class: 'btn secondary', href: base, text: L.writtenBtn }));
}

/**
 * Shows a study file in Drive's own viewer over the page, with a close button and a link to the file in Drive.
 * The list's plain links still open Drive in a new tab (with a modifier key, or with no script).
 */
function openResource(f, L, opener) {
  document.getElementById('res-viewer')?.remove();
  const others = [...document.body.children];
  const close = () => {
    box.remove();
    document.removeEventListener('keydown', onKey);
    document.body.classList.remove('res-open');
    for (const n of others) n.inert = false;
    opener?.focus();
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const x = el('button', { type: 'button', class: 'res-x', 'aria-label': L.resClose, title: L.resClose, text: '×', onclick: close });
  const box = el('div', { id: 'res-viewer', class: 'res-viewer', onclick: (e) => { if (e.target === box) close(); } },
    el('div', { class: 'res-panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'res-title' },
      el('div', { class: 'res-bar' },
        el('h2', { id: 'res-title', text: f.title }),
        el('a', { class: 'btn secondary small', href: f.url, target: '_blank', rel: 'noopener noreferrer', text: L.resDrive }),
        x),
      el('iframe', { class: 'res-frame', src: f.preview, title: f.title, allow: 'autoplay; fullscreen', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' })));
  for (const n of others) n.inert = true;
  document.body.classList.add('res-open');
  document.body.append(box);
  document.addEventListener('keydown', onKey);
  x.focus();
}

/** The course's study files in Google Drive, group by group in study order. */
function resourcesCard(c, L) {
  const groups = resourceGroups(c.id);
  if (!groups.length) return null;
  const total = groups.reduce((n, g) => n + g.files.length, 0);
  return el('section', { class: 'card outline resources', id: 'resources', 'aria-labelledby': 'resources-h' },
    el('h2', { id: 'resources-h', text: L.resH }),
    el('p', { class: 'about', text: L.resP(num(total)) }),
    el('div', { class: 'modules' }, ...groups.map((g, i) => el('details', { class: 'module', open: i === 0 },
      el('summary', {}, el('span', { class: 'num', 'aria-hidden': 'true', text: num(i + 1) }), el('span', { class: 't', text: L.resG[g.key] ?? g.key }), el('span', { class: 'd', text: L.filesN(num(g.files.length)) })),
      el('div', { class: 'body' }, el('ol', { class: 'res-list' }, ...g.files.map((f) => el('li', {},
        el('a', { href: f.url, target: '_blank', rel: 'noopener noreferrer', text: f.title, onclick: (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); openResource(f, L, e.currentTarget); } }),
        el('span', { class: 'res-kind', text: L.kinds[f.kind] ?? L.kinds.file })))))))));
}

function priceLine(c, L) {
  return el('div', { class: 'price-line' },
    el('span', { class: 'price-now', text: c.price }),
    c.listPrice ? el('span', { class: 'price-was' }, el('span', { class: 'sr-only', text: getLang() === 'bn' ? 'নিয়মিত দাম ' : 'Regular price ' }), c.listPrice) : null,
    c.listPrice ? el('span', { class: 'launch', text: launchLabel(c, getLang()) }) : null);
}

let buyBarWatch = null;
function renderPaid(c, v, L, pending, nodes, preview = null, written = null) {
  const owned = v.course.owned;
  const buyHref = `/buy.html?course=${enc(c.id)}`;
  const watchHref = v.progress.nextUp ? `/watch.html?course=${enc(c.id)}&v=${enc(v.progress.nextUp)}` : '#videos';
  const seats = owned ? null : seatsInfo(c.seats, getLang());
  const full = Boolean(seats?.full && !pending);
  const cta = owned
    ? c.pass ? el('a', { class: 'btn primary', href: '/project-lab.html', text: L.passLab }) : el('a', { class: 'btn primary', href: watchHref, text: L.continueBtn })
    : pending
      ? el('a', { class: 'btn ghost', href: buyHref, text: L.pending })
      : full
        ? el('a', { class: 'btn ghost', href: '/paid-courses.html#waitlist', text: L.fullCta })
        : el('a', { class: 'btn enroll', href: buyHref }, (c.pass ? L.passBuy : L.enroll)(c.price), el('span', { class: 'arrow', 'aria-hidden': 'true', text: '→' }));
  const o = c.outline;
  const when = batchLine(c, getLang());
  const facts = [
    when ? `${L.nextBatch}: ${when}` : null,
    c.instructor ? `${L.instructorFact}: ${c.instructor}` : null,
    ...(c.pass ? [] : o?.facts ?? []).slice(0, 4).map((f) => `${f.label}: ${f.value}`),
    o?.modules?.length ? (o.modules.every((m) => m.assignment && m.project) ? L.modulesN : L.modulesOnly)(num(o.modules.length)) : null,
    c.samples ? L.samples(num(c.samples)) : null,
    L.access(c.accessMonths ? num(c.accessMonths) : 0),
  ].filter(Boolean);
  const panel = el('aside', { class: 'card buy-panel', 'aria-label': c.pass ? L.passTag : L.premium },
    thumbEl(c, 'cthumb panel-thumb', true),
    el('p', { class: 'panel-kicker', text: c.pass ? L.passTag : L.premium }),
    priceLine(c, L),
    owned || pending ? null : bonusEl(c, getLang()),
    seats ? el('p', { class: `pc-seats${seats.low ? ' low' : ''}${seats.full ? ' full' : ''}`, text: seats.full ? seats.text : L.seatsOf(num(c.seats.left), num(c.seats.total)) }) : null,
    owned ? el('p', { class: 'owned-note', text: c.pass ? L.passOwned : L.ownedNote }) : null,
    cta,
    owned && c.pass ? el('a', { class: 'btn secondary', href: '/interview.html', text: L.passIv }) : null,
    full ? el('p', { class: 'trust', text: L.fullNote }) : null,
    pending && !owned ? el('p', { class: 'trust', text: preview ? L.pendingOpen(num(preview)) : L.pendingNote }) : null,
    pending && !owned && preview ? el('a', { class: 'btn primary', href: `/watch.html?course=${encodeURIComponent(c.id)}`, text: L.watchOpen }) : null,
    el('ul', { class: 'facts' }, ...facts.map((f) => el('li', { text: f }))),
    owned || pending || full ? null : el('p', { class: 'trust', text: L.trust }));
  const videos = c.pass ? null : v.progress.total > 0
    ? videoCard(c, v, L)
    : el('div', { class: 'card empty no-videos', id: 'videos' }, el('h2', { text: L.noVideosH }), el('p', { text: L.noVideosP }));
  nodes.push(el('div', { class: 'premium-layout' }, el('div', { style: 'display:grid;grid-template-columns:minmax(0,1fr);gap:24px;min-width:0' }, ...[outlineCard(o, L, c.pass ? L.passAbout : undefined), writtenCard(written, L), videos, resourcesCard(c, L), c.pass ? null : reviewsSection(c.id, (s) => fillRating(s, L))].filter(Boolean)), panel));
  document.body.classList.toggle('has-buy-bar', !owned && !pending && !full);
  document.body.classList.remove('buy-bar-on');
  document.querySelector('.buy-bar')?.remove();
  buyBarWatch?.disconnect();
  if (!owned && !pending && !full) {
    const bar = el('div', { class: 'buy-bar' },
      el('div', {}, el('div', { class: 'price-line' }, el('span', { class: 'price-now', text: c.price }), c.listPrice ? el('span', { class: 'price-was', text: c.listPrice }) : null),
        c.listPrice ? el('span', { class: 'launch', text: launchLabel(c, getLang()) }) : null),
      el('a', { class: 'btn enroll small', href: buyHref }, c.pass ? L.passBuyShort : L.enrollShort, el('span', { class: 'arrow', 'aria-hidden': 'true', text: '→' })));
    document.body.append(bar);
    // The bar repeats the panel's Enroll button, so it shows only while that button is off screen (phones put the panel first).
    const show = (on) => { bar.classList.toggle('off', !on); bar.inert = !on; document.body.classList.toggle('buy-bar-on', on); };
    if ('IntersectionObserver' in window) {
      show(false);
      buyBarWatch = new IntersectionObserver(([e]) => show(!e.isIntersecting));
      buyBarWatch.observe(cta);
    } else show(true);
  }
  main.replaceChildren(...nodes);
  if (location.hash === '#reviews') document.getElementById('reviews')?.scrollIntoView();
}

/** The star line under the course title, once the average is shown; kept up to date when a review is posted. */
let ratingSlot = null;
function fillRating(s, L) {
  if (!ratingSlot) return;
  const r = ratingInfo(s, getLang());
  ratingSlot.hidden = !r;
  if (r) ratingSlot.replaceChildren(starsEl(r.avg), el('b', { 'aria-hidden': 'true', text: r.short }), el('span', { 'aria-hidden': 'true', text: L.ratingsN(r.count) }), el('span', { class: 'sr-only', text: r.label }));
}

function render(c, v, tut, mine, written) {
  const L = t();
  applyI18n(L);
  document.title = `${c.title} · Loop & Logic`;
  ratingSlot = el('a', { class: 'course-rating', href: '#reviews', hidden: true });
  fillRating(c.rating, L);
  const nodes = [
    el('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb' }, el('a', { href: '/courses.html', text: L.courses }), '›', el('span', { text: c.title })),
    el('div', { class: 'course-hero' },
      el('div', { class: 'page-head' },
        el('p', { class: 'kicker', text: [c.code, c.subjectName].filter(Boolean).join(' · ') }),
        el('h1', { text: c.title }),
        ratingSlot,
        el('p', { text: c.blurb })),
      el('div', { class: 'hero-side' },
        c.access === 'paid' ? null : thumbEl(c, 'cthumb hero-thumb', true),
        c.access === 'paid' ? el('span', { class: 'tag live', text: c.pass ? L.passTag : L.premium }) : el('span', { class: `tag ${c.adaptive ? 'live' : ''}`, text: c.adaptive ? L.adaptiveTag : L.videoTag }))),
  ];
  if (c.access === 'paid') return renderPaid(c, v, L, mine.pending.includes(c.id), nodes, mine.preview?.[c.id] ?? null, written);
  const tr = tut?.tracks?.find((x) => x.course === c.id && x.available);
  if (tr) {
    const bn = getLang() === 'bn';
    nodes.push(el('a', { class: 'card tut-banner', href: `/learn.html?track=${tr.id}` },
      el('div', {}, el('span', { class: 'pill', text: bn ? 'লিখিত টিউটোরিয়াল' : 'Written tutorial' }),
        el('h2', { text: tr.title }),
        el('p', { text: bn ? `${num(tr.delivered)}টি টপিক${tr.labs ? `, ${num(tr.labs)}টি ইন্টারঅ্যাকটিভ ল্যাব` : ''}: চালানো যায় এমন কোড, কুইজ আর অনুশীলন।` : `${num(tr.delivered)} topics${tr.labs ? ` and ${num(tr.labs)} interactive labs` : ''}: runnable code, quizzes and practice to go with the videos.` })),
      el('span', { class: 'btn primary', text: bn ? 'পড়া শুরু করো →' : 'Start reading →' })));
  }

  const left = el('div', { class: 'card' }, el('div', { class: 'card-head' }, el('h2', { text: L.lessons })));
  if (!c.lessonList.length) {
    left.append(el('div', { class: 'empty' }, el('h2', { text: L.noLessons }), el('p', { text: L.noLessonsSub }),
      v.progress.nextUp ? el('a', { class: 'btn primary', href: '#videos', text: L.vcourse + ' ↓' }) : null));
  } else {
    for (const l of c.lessonList) {
      const label = !l.started ? L.start : l.percent >= 100 ? L.review : L.resume;
      left.append(el('div', { class: 'lesson-row' },
        el('div', {},
          el('h3', { text: l.title }),
          el('p', { text: l.summary }),
          el('div', { class: 'mini-tags' },
            l.lab ? el('span', { class: `tag ${l.labDone ? 'live' : ''}`, text: l.labDone ? `✓ ${L.labDone}` : l.labChecksCorrect ? L.labPart(num(l.labChecksCorrect), num(l.labChecksTotal)) : L.labTime(num(l.lab.minutes)) }) : null,
            l.videos ? el('span', { class: 'tag', text: `▶ ${L.vids(num(l.videos))}` }) : null),
          l.started ? el('p', { class: 'small', text: [L.done(num(l.percent)), l.quizzesTotal ? L.quiz(num(l.quizzesCorrect), num(l.quizzesTotal)) : null, l.lastAt ? `${L.last} ${ago(l.lastAt)}` : null].filter(Boolean).join(' · ') }) : null,
          l.started ? el('div', { class: 'progress', role: 'progressbar', 'aria-valuenow': String(l.percent), 'aria-valuemin': '0', 'aria-valuemax': '100' }, el('i', { style: `width:${l.percent}%` })) : null),
        el('div', { class: 'lesson-actions' },
          el('a', { class: `btn ${l.started ? 'secondary' : 'primary'}`, href: `/lesson.html?id=${encodeURIComponent(l.id)}`, text: label }),
          l.lab ? el('a', { class: 'btn ghost', href: `/lab.html?id=${encodeURIComponent(l.id)}`, text: L.labBtn }) : null)));
    }
  }
  if (c.practice) {
    left.append(el('div', { class: 'lesson-row' },
      el('div', {}, el('span', { class: 'tag', text: L.practice }), el('h3', { text: L.practiceH, style: 'margin-top:6px' }), el('p', { text: L.practiceP })),
      el('a', { class: 'btn secondary', href: '/practice.html', text: L.practiceCta })));
  }

  const right = videoCard(c, v, L);
  right.append(certSlot(c.id, v));
  if (!c.lessonList.length && !c.practice) nodes.push(right);
  else nodes.push(el('div', { class: 'two-col' }, left, right));
  const res = resourcesCard(c, L);
  if (res) nodes.push(res);
  nodes.push(reviewsSection(c.id, (s) => fillRating(s, L)));
  main.replaceChildren(...nodes);
  if (location.hash === '#reviews') document.getElementById('reviews')?.scrollIntoView();
}

async function load() {
  try {
    const [c, v, tut] = await Promise.all([api('GET', `/api/courses/${encodeURIComponent(id)}?lang=${getLang()}`), api('GET', `/api/courses/${encodeURIComponent(id)}/videos?lang=${getLang()}`), api('GET', `/api/learn?lang=${getLang()}`).catch(() => null)]);
    const mine = c.access === 'paid' && currentUser() ? await api('GET', '/api/my-course-access').catch(() => ({ owned: [], pending: [], preview: {} })) : { owned: [], pending: [], preview: {} };
    const written = c.track ? await api('GET', `/api/learn/${enc(c.track)}?lang=${getLang()}`).catch(() => null) : null;
    render(c, v, tut, mine, written);
  } catch (e) {
    if (e.status === 404) {
      main.replaceChildren(el('div', { class: 'card empty' }, el('h2', { text: t().notFound }), el('a', { class: 'btn secondary', href: '/courses.html', text: t().back })));
    } else errorBox(main, e.message, load);
  }
}

await ensureSignedIn();
mountNav('courses', load);
applyI18n(t());
load();
