// Homepage: a hero with a real lab screenshot; "What do you want to do?" (four goals); the
// "Platform overview" hub, whose tabs (Tutorials, Video courses, Labs, and Premium if an admin
// turns it on) list items A–Z on the left and preview the chosen one on the right; a strip of
// Premium subjects; the Virtual Office with a real screenshot and the other career tools; FAQ.
import { api, getLang, applyI18n, mountNav, el, num, getSite, fillAdSlots } from './common.js';
import { courseAccess, paidCourses } from './course-access.js';
import { iconKey, iconSvg } from './subject-icons.js';
import { GROUP_ORDER, groupOf, launchLabel, batchLine, svgEl, seatsInfo, ratingInfo, starsEl, bonusEl } from './premium-ui.js';

const T = {
  en: {
    tagline: 'Learn with purpose',
    follow: (v, p) => `subscribers · ${v} videos · ${p} playlists on YouTube`, vh: (n, h) => `${n} videos · ${h} h`,
    h1: 'One place to learn CSE, one clear step at a time.',
    lead: 'Written tutorials, free Bangla video courses, interactive labs and an AI teacher that answers from checked sources, all in one place.',
    start: 'Start learning for free', explorePro: 'See Premium courses',
    sTopics: 'tutorial topics', sLabs: 'interactive labs', sVideos: 'free videos', sCourses: 'video courses',
    overview: 'PLATFORM OVERVIEW', hubH: ['One platform.', 'Everything for your semester.'],
    tabs: { tutorials: 'Tutorials', courses: 'Video courses', labs: 'Labs', premium: 'Premium' },
    az: 'A–Z', filter: 'Filter this list', filterPh: 'Filter…', jump: 'Jump to letter', none: 'Nothing matches.',
    complete: (n) => `Complete · ${n} topics`, ofTopics: (a, b) => `${a}/${b} topics`, labsN: (n) => `${n} labs`, noLabs: 'Labs coming soon',
    modules: (n) => `${n} modules`, interactive: (n) => `${n} interactive labs`, ready: (a, b) => `${a} of ${b} topics ready`, readyTag: 'Ready', soonTag: 'Coming soon', more: (n) => `+ ${n} more modules`,
    free: 'FREE', startReading: 'Start reading', seeLabs: 'See the labs',
    videos: (n, h) => `${n} videos · ${h} h · Bangla`, playlist: 'Playlist', startWatching: 'Start watching', watchSamples: 'Watch the free demos', buy: 'Buy', readTut: (t) => `Read the ${t} tutorial`, samples: (n) => `${n} free demo videos`, locked: 'Locked until you buy', sample: 'Free demo',
    labsFor: 'Labs for this course', pickLab: 'Lab topics · pick one to preview', openLab: 'Open this lab', readLesson: 'Read the lesson', labsWay: 'Labs for this course are on the way', labsWayP: 'The written tutorial is ready to read now. When its labs are published, they will appear here, grouped by topic.', readTutorial: 'Read the tutorial',
    premiumTag: 'Premium course', outline: 'See the outline', enroll: 'Enroll now', allPremium: 'All Premium courses', noPremium: 'Premium courses are on the way. Everything else here is free.',
    play: 'Play', stepOf: 'Step 1 of many',
    heroImg: 'An interactive Loop & Logic lab: quick sort, one step at a time, with the code and variables beside it', heroCap: 'Interactive lab · Quick sort',
    goalsH: 'What do you want to do?', mlTutorial: 'ML tutorial',
    goals: {
      semester: ['Pass my semester', 'Written tutorials, free video courses and labs for every CSE subject.', [['/learn.html', 'Tutorials'], ['/courses.html', 'Video courses'], ['/paid-courses.html#g-cse', 'CSE core Premium']]],
      career: ['Get an ML internship', 'Learn ML from zero, build a portfolio and practise the interview.', [['/paid-courses.html#g-career', 'AI and ML courses'], ['/project-lab.html', 'Project Lab'], ['/interview.html', 'Interview prep'], ['/virtual-office.html', 'Virtual Office']]],
      juniors: ['Start coding at school', 'Code Champs: four levels for Class 3 to 12, from Scratch to Olympiad.', [['/paid-courses.html#g-juniors', 'Code Champs levels']]],
      research: ['Start doing research', 'From a research question to a paper, with experiments and statistics.', [['/paid-courses.html#g-research', 'Research courses']]],
    },
    premH: 'Premium subjects', premP: 'Pay only for the subject you need. Each one has free demo videos and ends with a certificate you can verify.', premAll: (n) => `All ${n} Premium courses →`, premOutline: 'See the outline',
    officeKicker: 'Virtual Office · Beta', officeH: 'Your first day at a software company', officeP: 'Log in to an intern’s desktop and work a real ticket on an existing codebase.',
    officeList: ['Team chat, mail, a ticket board and a wiki', 'Colleagues who are busy, on leave or disagree', 'An AI assistant that is sometimes wrong on purpose', 'A debrief built from what you actually did'],
    officeGo: 'Start your first day', officeImg: 'The Virtual Office desktop: a mail inbox with the first ticket and the team chat',
    tools: [['/problems.html', 'code', 'Coding problems', 'Contest problems graded in seconds, plus monthly contests.'], ['/project-lab.html', 'se', 'Project Lab', 'Build a real project for each subject and get it checked.'], ['/interview.html', 'ml', 'Interview prep', '150 ML interview questions and timed mock tests.'], ['/certificate.html', 'research', 'Verify a certificate', 'Employers can check any Loop & Logic certificate code.']],
    faqH: 'Questions students ask',
    faq: [['Is everything free?', 'Tutorials, labs, quizzes and all free video courses are free. Premium courses are sold one subject at a time: each has a few free demo videos, and buying it unlocks the rest.'], ['Can I learn in Bangla?', 'Yes. Switch with EN · বাংলা at the top. Videos are in Bangla, and more tutorials get full Bangla text every week.'], ['Do I need an account?', 'No. Sign in with Google only if you want your progress on every device.']],
    footP: 'Answers come only from reviewed notes and approved websites.',
    foot: [['/learn.html', 'Tutorials'], ['/courses.html', 'Video courses'], ['/blog.html', 'Blog'], ['/practice.html', 'Practice'], ['/paid-courses.html', 'Premium courses'], ['/instructor.html', 'For instructors'], ['/privacy.html', 'Privacy'], ['/terms.html', 'Terms']],
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা',
    follow: (v, p) => `সাবস্ক্রাইবার · ইউটিউবে ${v}টি ভিডিও · ${p}টি প্লেলিস্ট`, vh: (n, h) => `${n}টি ভিডিও · ${h} ঘণ্টা`,
    h1: 'CSE শেখার এক জায়গা, এক একটি পরিষ্কার ধাপে।',
    lead: 'লিখিত টিউটোরিয়াল, ফ্রি বাংলা ভিডিও কোর্স, ইন্টারঅ্যাকটিভ ল্যাব আর যাচাই করা উৎস থেকে উত্তর দেওয়া এআই শিক্ষক, সব এক জায়গায়।',
    start: 'ফ্রিতে শেখা শুরু করো', explorePro: 'প্রিমিয়াম কোর্স দেখো',
    sTopics: 'টিউটোরিয়াল টপিক', sLabs: 'ইন্টারঅ্যাকটিভ ল্যাব', sVideos: 'ফ্রি ভিডিও', sCourses: 'ভিডিও কোর্স',
    overview: 'প্ল্যাটফর্ম এক নজরে', hubH: ['একটাই প্ল্যাটফর্ম।', 'সেমিস্টারের সব কিছু।'],
    tabs: { tutorials: 'টিউটোরিয়াল', courses: 'ভিডিও কোর্স', labs: 'ল্যাব', premium: 'প্রিমিয়াম' },
    az: 'A–Z', filter: 'এই তালিকায় খোঁজো', filterPh: 'খোঁজো…', jump: 'অক্ষরে যাও', none: 'কিছু মেলেনি।',
    complete: (n) => `সম্পূর্ণ · ${n}টি টপিক`, ofTopics: (a, b) => `${a}/${b} টপিক`, labsN: (n) => `${n}টি ল্যাব`, noLabs: 'ল্যাব শিগগিরই আসছে',
    modules: (n) => `${n}টি মডিউল`, interactive: (n) => `${n}টি ইন্টারঅ্যাকটিভ ল্যাব`, ready: (a, b) => `${b}টির মধ্যে ${a}টি টপিক তৈরি`, readyTag: 'তৈরি', soonTag: 'শিগগিরই', more: (n) => `+ আরও ${n}টি মডিউল`,
    free: 'ফ্রি', startReading: 'পড়া শুরু করো', seeLabs: 'ল্যাবগুলো দেখো',
    videos: (n, h) => `${n}টি ভিডিও · ${h} ঘণ্টা · বাংলা`, playlist: 'প্লেলিস্ট', startWatching: 'দেখা শুরু করো', watchSamples: 'ফ্রি ডেমো দেখো', buy: 'কিনে নাও', readTut: (t) => `${t} টিউটোরিয়াল পড়ো`, samples: (n) => `${n}টি ফ্রি ডেমো ভিডিও`, locked: 'কিনলে খুলবে', sample: 'ফ্রি ডেমো',
    labsFor: 'এই কোর্সের ল্যাব', pickLab: 'ল্যাবের টপিক · একটি বেছে নিয়ে দেখো', openLab: 'ল্যাবটি খোলো', readLesson: 'পাঠটি পড়ো', labsWay: 'এই কোর্সের ল্যাব আসছে', labsWayP: 'লিখিত টিউটোরিয়াল এখনই পড়া যায়। ল্যাব প্রকাশ হলে টপিক অনুযায়ী এখানে দেখা যাবে।', readTutorial: 'টিউটোরিয়াল পড়ো',
    premiumTag: 'প্রিমিয়াম কোর্স', outline: 'আউটলাইন দেখো', enroll: 'এখনই ভর্তি হও', allPremium: 'সব প্রিমিয়াম কোর্স', noPremium: 'প্রিমিয়াম কোর্স আসছে। এখানকার বাকি সবকিছু ফ্রি।',
    play: 'চালাও', stepOf: 'প্রথম ধাপ',
    heroImg: 'লুপ অ্যান্ড লজিকের একটি ইন্টারঅ্যাকটিভ ল্যাব: কুইক সর্ট, ধাপে ধাপে, পাশে কোড আর ভেরিয়েবল', heroCap: 'ইন্টারঅ্যাকটিভ ল্যাব · কুইক সর্ট',
    goalsH: 'তুমি কী করতে চাও?', mlTutorial: 'এমএল টিউটোরিয়াল',
    goals: {
      semester: ['সেমিস্টারে ভালো করতে', 'CSE-র প্রতিটি বিষয়ের লিখিত টিউটোরিয়াল, ফ্রি ভিডিও কোর্স আর ল্যাব।', [['/learn.html', 'টিউটোরিয়াল'], ['/courses.html', 'ভিডিও কোর্স'], ['/paid-courses.html#g-cse', 'CSE কোর প্রিমিয়াম']]],
      career: ['এমএল ইন্টার্নশিপ পেতে', 'শূন্য থেকে এমএল শেখো, পোর্টফোলিও বানাও, ইন্টারভিউয়ের অনুশীলন করো।', [['/paid-courses.html#g-career', 'এআই ও এমএল কোর্স'], ['/project-lab.html', 'প্রজেক্ট ল্যাব'], ['/interview.html', 'ইন্টারভিউ প্রস্তুতি'], ['/virtual-office.html', 'ভার্চুয়াল অফিস']]],
      juniors: ['স্কুলেই কোডিং শুরু করতে', 'কোড চ্যাম্পস: তৃতীয় থেকে দ্বাদশ শ্রেণির জন্য চারটি লেভেল, স্ক্র্যাচ থেকে অলিম্পিয়াড।', [['/paid-courses.html#g-juniors', 'কোড চ্যাম্পস লেভেল']]],
      research: ['গবেষণা শুরু করতে', 'গবেষণার প্রশ্ন থেকে পেপার, পরীক্ষা আর পরিসংখ্যানসহ।', [['/paid-courses.html#g-research', 'গবেষণার কোর্স']]],
    },
    premH: 'প্রিমিয়াম বিষয়', premP: 'শুধু যে বিষয় দরকার তার জন্য টাকা দাও। প্রতিটিতে ফ্রি ডেমো ভিডিও আছে, আর শেষে যাচাইযোগ্য সার্টিফিকেট।', premAll: (n) => `সব ${n}টি প্রিমিয়াম কোর্স →`, premOutline: 'আউটলাইন দেখো',
    officeKicker: 'ভার্চুয়াল অফিস · বেটা', officeH: 'সফটওয়্যার কোম্পানিতে তোমার প্রথম দিন', officeP: 'একজন ইন্টার্নের ডেস্কটপে লগ ইন করো, চালু কোডবেসে একটা সত্যিকারের টিকিটে কাজ করো।',
    officeList: ['টিম চ্যাট, মেইল, টিকিট বোর্ড আর উইকি', 'সহকর্মীরা ব্যস্ত, ছুটিতে বা দ্বিমত করে', 'একটা এআই সহকারী, যে ইচ্ছে করেই মাঝে মাঝে ভুল বলে', 'দিন শেষে তুমি যা করেছ তা থেকে একটা ডিব্রিফ'],
    officeGo: 'প্রথম দিন শুরু করো', officeImg: 'ভার্চুয়াল অফিসের ডেস্কটপ: প্রথম টিকিটসহ মেইল ইনবক্স আর টিম চ্যাট',
    tools: [['/problems.html', 'code', 'কোডিং প্রবলেম', 'কনটেস্টের প্রবলেম, সেকেন্ডেই ফলাফল, আর মাসিক কনটেস্ট।'], ['/project-lab.html', 'se', 'প্রজেক্ট ল্যাব', 'প্রতিটি বিষয়ে একটা সত্যিকারের প্রজেক্ট বানাও, যাচাই করিয়ে নাও।'], ['/interview.html', 'ml', 'ইন্টারভিউ প্রস্তুতি', '১৫০টি এমএল ইন্টারভিউ প্রশ্ন আর সময় ধরে মক টেস্ট।'], ['/certificate.html', 'research', 'সার্টিফিকেট যাচাই', 'নিয়োগকর্তারা যেকোনো সার্টিফিকেট কোড যাচাই করতে পারেন।']],
    faqH: 'শিক্ষার্থীরা যা জানতে চায়',
    faq: [['সব কি ফ্রি?', 'টিউটোরিয়াল, ল্যাব, কুইজ আর সব ফ্রি ভিডিও কোর্স ফ্রি। প্রিমিয়াম কোর্স বিক্রি হয় বিষয় ধরে, একটা একটা করে: প্রতিটিতে কয়েকটা ফ্রি ডেমো ভিডিও থাকে, কিনলে বাকিগুলো খুলে যায়।'], ['বাংলায় কি শেখা যায়?', 'হ্যাঁ। উপরের EN · বাংলা দিয়ে বদলাও। ভিডিও বাংলায়, আর প্রতি সপ্তাহে আরও টিউটোরিয়াল পুরো বাংলায় আসছে।'], ['অ্যাকাউন্ট কি লাগবে?', 'না। সব ডিভাইসে অগ্রগতি রাখতে চাইলে Google দিয়ে সাইন ইন করো।']],
    footP: 'উত্তর আসে শুধু পর্যালোচিত নোট আর অনুমোদিত ওয়েবসাইট থেকে।',
    foot: [['/learn.html', 'টিউটোরিয়াল'], ['/courses.html', 'ভিডিও কোর্স'], ['/blog.html', 'ব্লগ'], ['/practice.html', 'অনুশীলন'], ['/paid-courses.html', 'প্রিমিয়াম কোর্স'], ['/instructor.html', 'শিক্ষকদের জন্য'], ['/privacy.html', 'গোপনীয়তা'], ['/terms.html', 'শর্তাবলি']],
  },
};
const t = () => T[getLang()];
const TINTS = ['#e6efb5', '#d9ecf2', '#f4e3c8', '#e5e0f4', '#f3dcd6', '#dcefe4'];
const KIND = { array: 'Array', heap: 'Heap', grid: 'Table', 'linked-list': 'Linked list', queue: 'Queue', stack: 'Stack', tree: 'Tree', ml: 'ML plot', graph: 'Graph', 'hash-table': 'Hash table' };
const svg = (cls, html) => { const s = el('span', { class: cls, 'aria-hidden': 'true' }); s.innerHTML = html; return s; };
const SEARCH = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
const PLAY = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
const LOCK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

let learn = null, catalog = null, site = null;
const freeCourses = () => (catalog?.courses ?? []).filter((c) => !courseAccess(c).paid);
const state = { tab: 'tutorials', sel: {}, lab: {}, filter: '' };
const cache = new Map();
const once = (key, fn) => { if (!cache.has(key)) cache.set(key, fn().catch((e) => { cache.delete(key); throw e; })); return cache.get(key); };

function hero(L) {
  const subs = catalog?.channel?.subscribers;
  const stat = (v, label) => el('div', { class: 'hh-stat' }, el('strong', { text: num(v) }), el('span', { text: label }));
  return el('section', { class: 'hh wrap', 'aria-labelledby': 'hh-title' },
    el('div', { class: 'hh-text' },
      subs ? el('a', { class: 'hh-follow', href: catalog.channel.url, target: '_blank', rel: 'noopener' }, el('strong', { text: `${num(subs)}+` }), ` ${L.follow(num(catalog.channel.videos), num(catalog.channel.playlists))}`) : null,
      el('h1', { id: 'hh-title', text: L.h1 }),
      el('p', { class: 'hh-lead', text: L.lead }),
      el('div', { class: 'hh-cta' },
        el('a', { class: 'btn primary big', href: '#goals' }, L.start, svg('', '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>')),
        el('a', { class: 'btn ghost big', href: '/paid-courses.html', text: L.explorePro })),
      el('div', { class: 'hh-stats' }, stat(learn.totals.topics, L.sTopics), stat(learn.totals.labs, L.sLabs), stat(catalog?.totals?.videos ?? 0, L.sVideos), stat(freeCourses().length, L.sCourses))),
    el('figure', { class: 'hh-visual' },
      el('img', { src: '/img/home-lab.webp', alt: L.heroImg, width: '1000', height: '961', fetchpriority: 'high' }),
      el('figcaption', { text: L.heroCap })),
    el('div', { id: 'ad-inline', class: 'ad-slot' }));
}

/** "What do you want to do?": four doors; the junior and research ones appear only when those Premium courses exist. */
function goals(L) {
  const has = new Set(paidCourses(catalog?.courses).map(groupOf));
  const ICON = { semester: 'code', career: 'ml', juniors: 'junior', research: 'research' };
  const shown = Object.entries(L.goals).filter(([k]) => k === 'semester' || k === 'career' || has.has(k))
    // The AI and ML link goes to the Premium section only while it has courses; the free ML tutorial takes its place.
    .map(([k, [title, desc, links]]) => [k, [title, desc, links.map(([href, text]) => (href.endsWith('#g-career') && !has.has('career') ? ['/learn.html?track=machine-learning', L.mlTutorial] : [href, text]))]]);
  return el('section', { class: 'wrap hgoals', id: 'goals', 'aria-labelledby': 'goals-title' },
    el('h2', { id: 'goals-title', text: L.goalsH }),
    el('div', { class: 'hgoals-grid' }, ...shown.map(([k, [title, desc, links]]) => el('article', { class: `hgoal g-${k}` },
      svgEl('span', 'hgoal-ico', iconSvg(ICON[k], 24)),
      el('h3', {}, el('a', { href: links[0][0], text: title })),
      el('p', { text: desc }),
      el('ul', {}, ...links.map(([href, text]) => el('li', {}, el('a', { href, text: `${text} →` }))))))));
}

/** A few Premium subjects (from as many sections as possible), with price, launch label and the next batch when set. */
function premiumStrip(L) {
  const all = paidCourses(catalog?.courses);
  if (!all.length) return null;
  const lang = getLang();
  // One from each section first, then more until there are four.
  const firsts = GROUP_ORDER.map((g) => all.find((c) => groupOf(c) === g)).filter(Boolean);
  const picks = [...firsts, ...all.filter((c) => !firsts.includes(c))].slice(0, 4);
  return el('section', { class: 'wrap hprem', 'aria-labelledby': 'prem-title' },
    el('div', { class: 'hsec-head' }, el('div', {}, el('h2', { id: 'prem-title', text: L.premH }), el('p', { text: L.premP })), el('a', { class: 'hsec-all', href: '/paid-courses.html', text: L.premAll(num(all.length)) })),
    el('div', { class: 'hprem-grid' }, ...picks.map((c) => {
      const acc = courseAccess(c, lang);
      const when = batchLine(c, lang);
      const rating = ratingInfo(c.rating, lang);
      const seats = seatsInfo(c.seats, lang);
      return el('a', { class: `hprem-card g-${groupOf(c)}`, href: `/course.html?id=${encodeURIComponent(c.id)}` },
        svgEl('span', 'hprem-ico', iconSvg(iconKey(c), 22)),
        el('strong', { class: 'hprem-title', text: c.title }),
        rating ? el('span', { class: 'hprem-rating' }, starsEl(rating.avg, 'small'), el('b', { 'aria-hidden': 'true', text: rating.short }), el('span', { 'aria-hidden': 'true', text: `(${rating.count})` }), el('span', { class: 'sr-only', text: rating.label })) : null,
        when ? el('span', { class: 'hprem-when', text: when }) : c.sessions ? el('span', { class: 'hprem-meta', text: c.sessions }) : null,
        seats ? el('span', { class: `pc-seats${seats.low ? ' low' : ''}${seats.full ? ' full' : ''}`, text: seats.text }) : null,
        el('span', { class: 'hprem-price' }, el('b', { text: acc.label }), c.listPrice ? el('s', { text: c.listPrice }) : null, launchLabel(c, lang) ? el('small', { text: launchLabel(c, lang) }) : null),
        bonusEl(c, lang),
        el('span', { class: 'hprem-go', text: `${L.premOutline} →` }));
    })));
}

/** The Virtual Office, with a real screenshot, then the other career tools. */
function office(L) {
  return el('section', { class: 'wrap hoffice', 'aria-labelledby': 'office-title' },
    el('div', { class: 'hoffice-card' },
      el('div', { class: 'hoffice-text' },
        el('span', { class: 'hoffice-kicker', text: L.officeKicker }),
        el('h2', { id: 'office-title', text: L.officeH }),
        el('p', { text: L.officeP }),
        el('ul', {}, ...L.officeList.map((x) => el('li', { text: x }))),
        el('a', { class: 'btn-pro big', href: '/virtual-office.html', text: L.officeGo })),
      el('figure', { class: 'hoffice-shot' }, el('img', { src: '/img/home-office.webp', alt: L.officeImg, width: '1280', height: '730', loading: 'lazy' }))),
    el('div', { class: 'htools' }, ...L.tools.map(([href, icon, title, desc]) => el('a', { class: 'htool', href },
      svgEl('span', 'htool-ico', iconSvg(icon, 20)), el('span', {}, el('strong', { text: title }), el('small', { text: desc }))))));
}

// ── the hub ──
function items(tab, L) {
  if (tab === 'tutorials' || tab === 'labs') {
    return learn.tracks.filter((x) => tab === 'labs' || x.available).map((x) => ({
      key: x.id, label: x.title, icon: iconKey({ id: x.id, title: x.title }),
      meta: tab === 'labs' ? (x.labs ? L.labsN(num(x.labs)) : L.noLabs) : x.delivered >= x.planned ? L.complete(num(x.delivered)) : `${L.ofTopics(num(x.delivered), num(x.planned))}${x.labs ? ` · ${L.labsN(num(x.labs))}` : ''}`,
    }));
  }
  if (tab === 'courses') return freeCourses().map((c) => ({ key: c.id, label: c.title, icon: iconKey(c), meta: L.vh(num(c.videos), num(c.hours)) }));
  return paidCourses(catalog?.courses).map((c) => ({ key: c.id, label: c.title, icon: iconKey(c), meta: [courseAccess(c, getLang()).label, c.sessions].filter(Boolean).join(' · ') }));
}

function hubTabs(L) {
  // 'exam' is the old name of the Premium tab, still saved in some site settings
  const tabs = [...new Set((site?.hubTabs ?? ['tutorials', 'courses', 'labs']).map((x) => (x === 'exam' ? 'premium' : x)))].filter((x) => L.tabs[x]);
  if (!tabs.includes(state.tab)) state.tab = tabs[0];
  return el('div', { class: 'hub-tabs', role: 'tablist', 'aria-label': L.overview },
    ...tabs.map((id) => el('button', { type: 'button', role: 'tab', id: `tab-${id}`, 'aria-selected': String(id === state.tab), 'aria-controls': 'hub-panel', class: 'hub-tab',
      onclick: () => { state.tab = id; state.filter = ''; renderHub(); document.getElementById(`tab-${id}`)?.focus(); } },
      L.tabs[id], el('span', { class: 'hub-count', text: num(items(id, L).length) }))));
}

function hubList(L, list) {
  const sel = state.sel[state.tab] ?? list[0]?.key;
  const f = state.filter.trim().toLowerCase();
  const shown = list.filter((x) => !f || x.label.toLowerCase().includes(f)).sort((a, b) => a.label.localeCompare(b.label, 'en', { sensitivity: 'base' }));
  const groups = new Map();
  for (const x of shown) { const ch = x.label[0].toUpperCase(); (groups.get(ch) ?? groups.set(ch, []).get(ch)).push(x); }
  const input = el('input', { type: 'search', placeholder: L.filterPh, value: state.filter, 'aria-label': L.filter,
    oninput: (e) => { state.filter = e.target.value; const pos = e.target.selectionStart; renderHub(); const i = document.querySelector('.hub-filter input'); i?.focus(); i?.setSelectionRange(pos, pos); } });
  return el('aside', { class: 'hub-list', 'aria-label': `${L.tabs[state.tab]}, ${L.az}` },
    el('div', { class: 'hub-list-head' }, el('strong', { text: L.tabs[state.tab] }), el('span', { text: `${L.az} · ${num(list.length)}` })),
    el('label', { class: 'hub-filter' }, svg('', SEARCH), input),
    el('nav', { class: 'hub-letters', 'aria-label': L.jump }, ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => groups.has(ch)
      ? el('a', { href: `#az-${state.tab}-${ch}`, text: ch, onclick: (e) => { e.preventDefault(); document.getElementById(`az-${state.tab}-${ch}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } })
      : el('span', { 'aria-hidden': 'true', text: ch }))),
    el('div', { class: 'hub-scroll' }, shown.length ? [...groups].flatMap(([ch, xs]) => [
      el('div', { class: 'hub-letter', id: `az-${state.tab}-${ch}`, text: ch }),
      ...xs.map((x) => el('button', { type: 'button', class: 'hub-item', 'aria-current': String(x.key === sel), onclick: () => { state.sel[state.tab] = x.key; renderHub(); if (matchMedia('(max-width: 860px)').matches) document.getElementById('hub-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } },
        svgEl('span', 'hub-mark', iconSvg(x.icon, 16)),
        el('span', { class: 'hub-item-text' }, el('span', { class: 'hub-item-title', text: x.label }), el('span', { class: 'hub-item-meta', text: x.meta })))),
    ]) : el('p', { class: 'hub-none', text: L.none })));
}

const loading = () => el('div', { class: 'hub-loading' }, el('div', { class: 'skeleton' }), el('div', { class: 'skeleton' }));
const btn = (href, text, kind = 'primary') => el('a', { class: `btn ${kind}`, href, text });

async function tutorialPreview(L, key) {
  const x = learn.tracks.find((tr) => tr.id === key) ?? learn.tracks.find((tr) => tr.available);
  const d = await once(`track:${x.id}:${getLang()}`, () => api('GET', `/api/learn/${x.id}?lang=${getLang()}`));
  const pct = Math.round((100 * x.delivered) / Math.max(1, x.planned));
  const mods = d.modules.slice(0, 8);
  return [
    el('div', { class: 'hp-head' },
      el('div', { class: 'hp-title' }, svgEl('span', 'hp-mark', iconSvg(iconKey({ id: x.id, title: x.title }), 28)), el('div', {}, el('h3', { text: x.title }), el('span', { class: 'hp-sub', text: `${L.modules(num(d.modules.length))}${x.labs ? ` · ${L.interactive(num(x.labs))}` : ''}` }))),
      el('span', { class: 'hp-free', text: L.free })),
    el('p', { class: 'hp-blurb', text: x.blurb }),
    el('div', { class: 'hp-progress' }, el('div', { class: 'hp-progress-row' }, el('span', { text: L.ready(num(x.delivered), num(x.planned)) }), el('span', { text: `${num(pct)}%` })), el('div', { class: 'bar' }, el('div', { style: `width:${pct}%` }))),
    el('div', { class: 'hp-mods' }, ...mods.map((m, i) => {
      const ready = m.topics.filter((tp) => tp.available).length;
      const done = ready >= m.topics.length && m.topics.length > 0;
      return el('div', { class: 'hp-mod' },
        el('div', { class: 'hp-mod-row' }, el('strong', { text: `${num(i + 1)}. ${m.title}` }), el('span', { class: `hp-tag${done ? ' on' : ''}`, text: done ? L.readyTag : ready ? `${num(ready)}/${num(m.topics.length)}` : L.soonTag })),
        el('div', { class: 'bar thin' }, el('div', { style: `width:${Math.round((100 * ready) / Math.max(1, m.topics.length))}%` })));
    })),
    d.modules.length > 8 ? el('span', { class: 'hp-sub', text: L.more(num(d.modules.length - 8)) }) : null,
    el('div', { class: 'hp-actions' }, btn(`/learn.html?track=${x.id}`, L.startReading), x.labs ? el('button', { type: 'button', class: 'btn ghost', text: L.seeLabs, onclick: () => { state.tab = 'labs'; state.sel.labs = x.id; renderHub(); } }) : null),
  ];
}

async function coursePreview(L, key) {
  const list = catalog?.courses ?? [];
  const i = Math.max(0, list.findIndex((c) => c.id === key));
  const c = list[i];
  if (!c) return [el('p', { text: L.none })];
  const v = await once(`videos:${c.id}:${getLang()}`, () => api('GET', `/api/courses/${c.id}/videos?lang=${getLang()}`));
  const first = (v.sections ?? []).flatMap((s) => s.items).filter((it) => !it.repeat).slice(0, 4);
  const tut = learn.tracks.find((tr) => tr.course === c.id && tr.available);
  const acc = courseAccess(c, getLang());
  const paid = acc.paid;
  return [
    el('div', { class: 'hp-course' },
      el('div', { class: 'hp-tile', style: `background:${c.tint ?? TINTS[i % TINTS.length]}` }, svgEl('span', 'hp-tile-ico', iconSvg(iconKey(c), 40)), svg('hp-play', PLAY)),
      el('div', { class: 'hp-course-text' }, el('span', { class: 'hp-sub', text: c.subjectName }), el('h3', { text: c.title }),
        el('span', { class: 'hp-course-meta' }, L.videos(num(c.videos), num(c.hours)), ' · ', el('strong', { class: paid ? 'hp-price' : 'hp-free-text', text: paid ? acc.label : L.free })),
        paid && c.samples ? el('span', { class: 'hp-sub', text: L.samples(num(c.samples)) }) : null)),
    el('div', { class: 'hp-videos' }, el('strong', { class: 'hp-sub', text: L.playlist }),
      ...first.map((it, k) => el('div', { class: `hp-video${it.locked ? ' locked' : ''}` }, el('span', { class: 'hp-n', text: num(k + 1) }), el('span', { class: 'hp-video-title', text: it.title }),
        it.locked ? svg('hp-lock', LOCK) : it.sample ? el('span', { class: 'hp-tag on', text: L.sample }) : svg('hp-play-s', PLAY)))),
    el('div', { class: 'hp-actions' }, btn(`/watch.html?course=${encodeURIComponent(c.id)}`, paid ? L.watchSamples : L.startWatching), paid ? btn(`/buy.html?course=${encodeURIComponent(c.id)}`, acc.price ? `${L.buy} · ${acc.price}` : L.buy, 'pro') : null, tut ? btn(`/learn.html?track=${tut.id}`, L.readTut(tut.title), 'ghost') : null),
  ];
}

const VIZ = {
  bars: () => el('div', { class: 'viz-bars' }, ...[42, 17, 63, 25, 88, 9, 54, 31].map((n, k) => el('div', { class: `vb${k === 3 || k === 4 ? ' hot' : k > 5 ? ' done' : ''}`, style: `height:${30 + n * 1.3}px` }, el('span', { text: String(n) })))),
  list: () => el('div', { class: 'viz-list' }, ...[72, 85, 91, 40].flatMap((n, k, a) => [el('div', { class: `vn${k === 1 ? ' hot' : ''}`, text: String(n) }), el('span', { class: 'va', text: k < a.length - 1 ? '→' : '∅' })])),
  tree: () => el('div', { class: 'viz-tree' }, ...[[50, 8, 50], [25, 45, 30], [75, 45, 70], [12, 82, 20], [38, 82, 40], [62, 82, 60], [88, 82, 80]].map(([x, y, n], k) => el('div', { class: `vt${k === 2 ? ' done' : ''}`, style: `left:calc(${x}% - 20px);top:calc(${y}% - 10px)`, text: String(n) }))),
  plot: () => el('div', { class: 'viz-plot' }, el('div', { class: 'vp-line' }), ...[[12, 70, 0], [20, 55, 0], [28, 78, 0], [18, 40, 0], [35, 62, 0], [40, 30, 0], [62, 22, 1], [70, 35, 1], [78, 15, 1], [66, 50, 1], [85, 40, 1], [90, 25, 1]].map(([x, y, c]) => el('div', { class: `vp${c ? ' b' : ''}`, style: `left:${x}%;top:${y}%` }))),
  grid: () => el('div', { class: 'viz-grid' }, ...Array.from({ length: 24 }, (_, k) => el('div', { class: `vg${k < 9 ? ' done' : k === 9 ? ' hot' : ''}`, text: k < 10 ? String([0, 1, 1, 2, 3, 5, 8, 13, 21, 34][k]) : '' }))),
  graph: () => { const s = svg('viz-graph', '<svg viewBox="0 0 300 160" width="100%" height="160"><g stroke="currentColor" stroke-width="2" opacity=".5"><line x1="40" y1="80" x2="120" y2="30"/><line x1="40" y1="80" x2="120" y2="130"/><line x1="120" y1="30" x2="200" y2="30"/><line x1="120" y1="130" x2="200" y2="130"/><line x1="200" y1="30" x2="260" y2="80"/><line x1="200" y1="130" x2="260" y2="80"/><line x1="120" y1="30" x2="120" y2="130"/></g><g font-size="13" font-weight="700" text-anchor="middle"><circle cx="40" cy="80" r="16" fill="#2e9e5b"/><text x="40" y="85" fill="#fff">A</text><circle cx="120" cy="30" r="16" fill="#2e9e5b"/><text x="120" y="35" fill="#fff">B</text><circle cx="120" cy="130" r="16" fill="#f2b705"/><text x="120" y="135" fill="#173a36">C</text><circle cx="200" cy="30" r="16" fill="#2a3d37"/><text x="200" y="35" fill="#fff">D</text><circle cx="200" cy="130" r="16" fill="#2a3d37"/><text x="200" y="135" fill="#fff">E</text><circle cx="260" cy="80" r="16" fill="#2a3d37"/><text x="260" y="85" fill="#fff">F</text></g></svg>'); return s; },
};
const vizFor = (kind) => ({ array: 'bars', heap: 'bars', stack: 'bars', queue: 'bars', 'hash-table': 'bars', 'linked-list': 'list', tree: 'tree', ml: 'plot', grid: 'grid', graph: 'graph' }[kind] ?? 'bars');

async function labsPreview(L, key) {
  const x = learn.tracks.find((tr) => tr.id === key) ?? learn.tracks[0];
  const head = el('div', { class: 'hp-head' },
    el('div', { class: 'hp-title' }, svgEl('span', 'hp-mark', iconSvg(iconKey({ id: x.id, title: x.title }), 28)), el('div', {}, el('span', { class: 'hp-sub', text: L.labsFor }), el('h3', { text: x.title }))),
    el('span', { class: `hp-free${x.labs ? '' : ' off'}`, text: x.labs ? L.interactive(num(x.labs)).toUpperCase() : L.noLabs.toUpperCase() }));
  if (!x.labs) return [head, el('div', { class: 'hp-empty' }, el('strong', { text: L.labsWay }), el('p', { text: L.labsWayP }), x.available ? btn(`/learn.html?track=${x.id}`, L.readTutorial) : null)];
  const d = await once(`labs:${x.id}:${getLang()}`, () => api('GET', `/api/learn-labs/${x.id}?lang=${getLang()}`));
  const all = d.topics.flatMap((tp) => tp.labs.map((lb) => ({ ...lb, topic: tp })));
  const pickedId = state.lab[x.id] ?? all[0]?.id;
  const picked = all.find((lb) => lb.id === pickedId) ?? all[0];
  return [head,
    el('div', { class: 'hp-labtopics' }, el('strong', { class: 'hp-sub', text: L.pickLab }),
      el('div', { class: 'hp-labscroll' }, ...d.topics.map((tp, i) => el('div', { class: 'hp-labtopic' },
        el('span', { class: 'hp-labtopic-title', text: `${num(i + 1)}. ${tp.title}` }),
        el('div', { class: 'hp-labchips' }, ...tp.labs.map((lb) => el('button', { type: 'button', class: 'hp-labchip', 'aria-pressed': String(lb.id === picked.id), text: lb.title, onclick: () => { state.lab[x.id] = lb.id; renderHub(); } }))))))),
    el('div', { class: 'hp-lab' },
      el('div', { class: 'hp-lab-head' }, el('div', {}, el('span', { class: 'hp-sub', text: picked.topic.title }), el('h4', { text: picked.title })), el('span', { class: 'hp-kind', text: `LAB · ${(KIND[picked.kind] ?? picked.kind).toUpperCase()}` })),
      el('p', { class: 'hp-blurb', text: picked.summary }),
      el('div', { class: 'hp-viz', 'aria-hidden': 'true' }, VIZ[vizFor(picked.kind)]()),
      el('div', { class: 'hp-player', 'aria-hidden': 'true' }, el('span', { text: '⏮' }), el('span', { text: '◀' }), el('span', { class: 'on', text: `▶ ${L.play}` }), el('span', { text: '▶|' }))),
    el('div', { class: 'hp-actions' }, btn(`/learn.html?track=${x.id}&topic=${picked.topic.id}#lab-${picked.id}`, L.openLab), btn(`/learn.html?track=${x.id}&topic=${picked.topic.id}`, L.readLesson, 'ghost')),
  ];
}

async function premiumPreview(L, key) {
  const list = paidCourses(catalog?.courses);
  const c = list.find((x) => x.id === key) ?? list[0];
  if (c?.videos) return coursePreview(L, c.id); // its playlist: free demos playable, the rest locked
  if (!c) return [el('div', { class: 'hp-empty' }, el('strong', { text: L.noPremium }), btn('/courses.html', L.tabs.courses))];
  const acc = courseAccess(c, getLang());
  const id = encodeURIComponent(c.id);
  return [
    el('div', { class: 'hp-course' },
      el('div', { class: 'hp-tile', style: `background:${c.tint ?? TINTS[list.indexOf(c) % TINTS.length]}` }, svgEl('span', 'hp-tile-ico', iconSvg(iconKey(c), 40))),
      el('div', { class: 'hp-course-text' }, el('span', { class: 'hp-sub', text: c.subjectName ?? L.premiumTag }), el('h3', { text: c.title }),
        c.sessions || c.videos ? el('span', { class: 'hp-course-meta', text: c.sessions ?? L.videos(num(c.videos), num(c.hours)) }) : null)),
    c.blurb ? el('p', { class: 'hp-blurb', text: c.blurb }) : null,
    bonusEl(c, getLang()),
    el('div', { class: 'hp-actions' },
      el('strong', { class: 'hp-price-big', text: acc.label }), c.listPrice ? el('s', { class: 'hp-was', text: c.listPrice }) : null,
      btn(`/buy.html?course=${id}`, L.enroll, 'pro'), btn(`/course.html?id=${id}`, L.outline, 'ghost'), btn('/paid-courses.html', L.allPremium, 'ghost')),
  ];
}

let hubSeq = 0;
async function renderHub() {
  const L = t();
  const hub = document.getElementById('hub');
  if (!hub) return;
  const list = items(state.tab, L);
  const key = state.sel[state.tab] ?? [...list].sort((a, b) => a.label.localeCompare(b.label, 'en', { sensitivity: 'base' }))[0]?.key;
  state.sel[state.tab] = key;
  const panel = el('div', { class: 'hub-panel', id: 'hub-panel', role: 'tabpanel', 'aria-labelledby': `tab-${state.tab}`, 'aria-live': 'polite' }, loading());
  hub.querySelector('.hub-tabs')?.replaceWith(hubTabs(L));
  hub.querySelector('.hub-body').replaceChildren(hubList(L, list), panel);
  const seq = ++hubSeq;
  try {
    const content = state.tab === 'tutorials' ? await tutorialPreview(L, key) : state.tab === 'courses' ? await coursePreview(L, key) : state.tab === 'labs' ? await labsPreview(L, key) : await premiumPreview(L, key);
    if (seq === hubSeq) panel.replaceChildren(...content.filter(Boolean));
  } catch (e) {
    if (seq === hubSeq) panel.replaceChildren(el('p', { class: 'hub-none', text: e.message }));
  }
}

function render() {
  const L = t();
  applyI18n({ tagline: L.tagline });
  const main = document.getElementById('home');
  main.replaceChildren(
    hero(L),
    goals(L),
    el('section', { id: 'hub', class: 'hub', 'aria-labelledby': 'hub-title' }, el('div', { class: 'wrap hub-wrap' },
      el('div', { class: 'hub-head' }, el('span', { class: 'hub-chip', text: L.overview }), el('h2', { id: 'hub-title' }, L.hubH[0], el('br'), L.hubH[1])),
      el('div', { class: 'hub-tabs' }),
      el('div', { class: 'hub-body' }))),
    premiumStrip(L),
    office(L),
    el('section', { class: 'wrap hfaq', 'aria-labelledby': 'faq-title' }, el('h2', { id: 'faq-title', text: L.faqH }),
      el('div', { class: 'hfaq-grid' }, ...L.faq.map(([q, a]) => el('div', { class: 'hfaq-card' }, el('strong', { text: q }), el('p', { text: a }))))));
  document.getElementById('foot').replaceChildren(el('div', { class: 'wrap h-foot' },
    el('div', {}, el('strong', { text: 'loop & logic' }), el('p', { text: L.footP })),
    el('nav', { 'aria-label': 'Footer' }, ...L.foot.map(([href, text]) => el('a', { href, text })))));
  renderHub();
  fillAdSlots();
}

async function load() {
  cache.clear();
  [learn, catalog, site] = await Promise.all([
    api('GET', `/api/learn?lang=${getLang()}`),
    api('GET', `/api/courses?lang=${getLang()}`).catch(() => null),
    getSite(),
  ]);
  render();
}

mountNav('home', load);
load().catch((e) => { document.getElementById('home').replaceChildren(el('div', { class: 'wrap card empty' }, el('h2', { text: 'Couldn’t load this' }), el('p', { text: e.message }))); });
