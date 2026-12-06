// Free and Premium: what stays free, and what a Premium course adds (bought one at a time).
// The email form stores the address on the server, for news of new Premium batches.
import { api, getLang, applyI18n, mountNav, el, num, getConfig } from './common.js';
import { courseAccess, paidCourses } from './course-access.js';

const T = {
  en: {
    tagline: 'Learn with purpose', foot: 'Loop & Logic · every video and tutorial stays free',
    title: 'Free and Premium',
    h1: 'Learn free. Pay only for the course you need.', lead: 'Every video, tutorial, lab and quiz stays free. Premium courses go deeper: you buy one at a time, and each comes with its own classes, projects and certificate.',
    free: 'Free', freeP: 'For every student, always.', start: 'Start learning',
    freeList: (v, c, t, l, ai) => [`All ${v} videos from ${c} video courses, in order`, `${t} written tutorial topics with runnable examples`, `${l} interactive labs and topic quizzes`, `Ask AI: ${ai} answers a day`, 'Bangla and English'],
    premium: 'Premium', premiumP: 'One course at a time, when you want to go deeper.', from: (p) => `From ${p}`, perCourse: 'per course, paid once', noPrice: 'Prices on each course',
    plus: 'Everything in Free, plus in each course:',
    premiumList: ['Classes and assignments, set out week by week in the outline', 'Projects you can show in a CV or portfolio', 'A certificate with a verification link when you finish', 'Some courses also unlock Project Lab and the full ML interview bank', 'Pay with bKash or Nagad; an admin unlocks the course, usually within a day'],
    see: 'See Premium courses',
    wlLabel: 'Get an email when a new Premium batch opens', wlPh: 'you@example.com', wlBtn: 'Notify me', wlOk: 'Done. We will email you when a new batch opens.', wlAgain: 'You were already on the list. We will email you when a new batch opens.',
    wlPrivacy: 'We use your email only for batch news. No spam.',
    compare: 'Compare', feature: 'What you get', premiumCol: 'Premium course', inc: 'Included', no: '—',
    rows: (c) => [[`Video courses (${c})`, 1, 1], ['Written tutorials, labs and quizzes', 1, 1], ['Classes and assignments', 0, 1], ['Course projects', 0, 1], ['Certificate', 0, 1], ['Project Lab', 'Free samples', 'All projects, with selected courses'], ['ML interview bank', 'Sample questions', 'All questions, with selected courses']],
    faqH: 'Questions',
    faq: [['Will the videos stay free?', 'Yes. Every playlist on the Loop & Logic YouTube channel is free, here and on YouTube. So are the written tutorials and labs.'],
      ['How do I pay for a Premium course?', 'With bKash or Nagad. Send the course fee, enter the transaction ID, and an admin unlocks the course, usually within a day.'],
      ['Do I need an account?', 'You can learn without signing in. To buy a course and keep your progress on every device, sign in first.']],
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', foot: 'লুপ অ্যান্ড লজিক · সব ভিডিও আর টিউটোরিয়াল ফ্রিই থাকবে',
    title: 'ফ্রি আর প্রিমিয়াম',
    h1: 'ফ্রিতে শেখো। টাকা দাও শুধু যে কোর্স দরকার তার জন্য।', lead: 'প্রতিটি ভিডিও, টিউটোরিয়াল, ল্যাব আর কুইজ ফ্রি থাকবে। প্রিমিয়াম কোর্সে আরও গভীরে যাওয়া যায়: একটা একটা করে কেনা যায়, আর প্রতিটিতে থাকে নিজস্ব ক্লাস, প্রজেক্ট আর সার্টিফিকেট।',
    free: 'ফ্রি', freeP: 'সব শিক্ষার্থীর জন্য, সবসময়।', start: 'শেখা শুরু করো',
    freeList: (v, c, t, l, ai) => [`${c}টি ভিডিও কোর্সের ${v}টি ভিডিও, ক্রমানুসারে`, `চালানো যায় এমন উদাহরণসহ ${t}টি লিখিত টিউটোরিয়াল টপিক`, `${l}টি ইন্টারঅ্যাকটিভ ল্যাব আর টপিক কুইজ`, `এআই-কে জিজ্ঞেস করো: দিনে ${ai}টি উত্তর`, 'বাংলা ও ইংরেজি'],
    premium: 'প্রিমিয়াম', premiumP: 'একবারে একটা কোর্স, যখন আরও গভীরে শিখতে চাও।', from: (p) => `${p} থেকে শুরু`, perCourse: 'প্রতি কোর্স, একবারই পেমেন্ট', noPrice: 'দাম প্রতিটি কোর্সের পাতায়',
    plus: 'ফ্রি-র সবকিছু, সঙ্গে প্রতিটি কোর্সে:',
    premiumList: ['আউটলাইনে সপ্তাহ ধরে সাজানো ক্লাস আর অ্যাসাইনমেন্ট', 'সিভি বা পোর্টফোলিওতে দেখানোর মতো প্রজেক্ট', 'কোর্স শেষে যাচাই-লিংকসহ সার্টিফিকেট', 'কিছু কোর্সে প্রজেক্ট ল্যাব আর পুরো এমএল ইন্টারভিউ প্রশ্নব্যাংকও খুলে যায়', 'বিকাশ বা নগদে পেমেন্ট; সাধারণত এক দিনের মধ্যে অ্যাডমিন কোর্স খুলে দেন'],
    see: 'প্রিমিয়াম কোর্স দেখো',
    wlLabel: 'নতুন প্রিমিয়াম ব্যাচ খুললে ইমেইল পেতে চাও?', wlPh: 'you@example.com', wlBtn: 'জানিয়ো', wlOk: 'হয়ে গেছে। নতুন ব্যাচ খুললে ইমেইল করব।', wlAgain: 'তুমি আগেই তালিকায় ছিলে। নতুন ব্যাচ খুললে ইমেইল করব।',
    wlPrivacy: 'তোমার ইমেইল শুধু ব্যাচের খবর দিতে ব্যবহার করব। কোনো স্প্যাম নয়।',
    compare: 'মিলিয়ে দেখো', feature: 'যা পাবে', premiumCol: 'প্রিমিয়াম কোর্স', inc: 'আছে', no: '—',
    rows: (c) => [[`ভিডিও কোর্স (${c})`, 1, 1], ['লিখিত টিউটোরিয়াল, ল্যাব আর কুইজ', 1, 1], ['ক্লাস আর অ্যাসাইনমেন্ট', 0, 1], ['কোর্সের প্রজেক্ট', 0, 1], ['সার্টিফিকেট', 0, 1], ['প্রজেক্ট ল্যাব', 'ফ্রি নমুনা', 'সব প্রজেক্ট, নির্দিষ্ট কোর্সের সঙ্গে'], ['এমএল ইন্টারভিউ প্রশ্নব্যাংক', 'নমুনা প্রশ্ন', 'সব প্রশ্ন, নির্দিষ্ট কোর্সের সঙ্গে']],
    faqH: 'প্রশ্ন',
    faq: [['ভিডিওগুলো কি ফ্রি থাকবে?', 'হ্যাঁ। লুপ অ্যান্ড লজিক ইউটিউব চ্যানেলের প্রতিটি প্লেলিস্ট এখানে আর ইউটিউবে ফ্রি। লিখিত টিউটোরিয়াল আর ল্যাবও ফ্রি।'],
      ['প্রিমিয়াম কোর্সের পেমেন্ট কীভাবে দেব?', 'বিকাশ বা নগদে। কোর্স ফি পাঠাও, ট্রানজেকশন আইডি দাও, সাধারণত এক দিনের মধ্যে অ্যাডমিন কোর্স খুলে দেবেন।'],
      ['অ্যাকাউন্ট লাগবে?', 'সাইন ইন ছাড়াই শিখতে পারো। কোর্স কিনতে আর সব ডিভাইসে অগ্রগতি রাখতে আগে সাইন ইন করো।']],
  },
};
const t = () => T[getLang()];
const main = document.getElementById('main');
const tick = (color) => { const s = el('span', { class: 'tick', 'aria-hidden': 'true' }); s.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>`; return s; };

async function render() {
  const L = t();
  applyI18n(L);
  document.title = `${L.title} · Loop & Logic`;
  const lang = getLang();
  const [cfg, catalog, learn] = await Promise.all([getConfig().catch(() => ({})), fetch(`/api/courses?lang=${lang}`).then((r) => r.json()).catch(() => null), fetch(`/api/learn?lang=${lang}`).then((r) => r.json()).catch(() => null)]);
  const ai = num(cfg.freeDailyAi ?? 10);
  const all = catalog?.courses ?? [];
  const nC = num(all.filter((c) => !courseAccess(c).paid).length || 22);
  const priced = paidCourses(all).map((c) => courseAccess(c).price).filter(Boolean).map((p) => ({ p, n: Number(p.replace(/[^0-9]/g, '')) })).filter((x) => x.n > 0);
  const cheapest = priced.sort((a, b) => a.n - b.n)[0]?.p ?? null;
  const msg = el('p', { class: 'wl-msg', role: 'status' });
  const email = el('input', { id: 'waitlist-email', type: 'email', required: true, autocomplete: 'email', placeholder: L.wlPh });
  const btn = el('button', { type: 'submit', class: 'btn-pro', text: L.wlBtn });
  const form = el('form', { class: 'wl', id: 'waitlist' },
    el('label', { for: 'waitlist-email', text: L.wlLabel }), el('div', { class: 'wl-row' }, email, btn), msg, el('p', { class: 'wl-note', text: L.wlPrivacy }));
  form.onsubmit = async (e) => {
    e.preventDefault();
    btn.disabled = true; msg.className = 'wl-msg';
    try { const r = await api('POST', '/api/waitlist', { email: email.value, lang }); msg.textContent = r.already ? L.wlAgain : L.wlOk; msg.classList.add('ok'); email.value = ''; }
    catch (err) { msg.textContent = err.message; msg.classList.add('bad'); }
    btn.disabled = false;
  };
  main.replaceChildren(
    el('div', { class: 'pr-head' }, el('h1', { text: L.h1 }), el('p', { text: L.lead })),
    el('div', { class: 'pr-plans' },
      el('section', { class: 'pr-plan', 'aria-labelledby': 'free-plan' },
        el('div', {}, el('h2', { id: 'free-plan', text: L.free }), el('p', { class: 'muted', text: L.freeP })),
        el('strong', { class: 'pr-price', text: '৳0' }),
        el('ul', {}, ...L.freeList(num(catalog?.totals.videos ?? 302), nC, num(learn?.totals.topics ?? 0), num(learn?.totals.labs ?? 0), ai).map((x) => el('li', {}, tick('#116b58'), el('span', { text: x })))),
        el('a', { class: 'btn ghost big', href: '/learn.html', text: L.start })),
      el('section', { class: 'pr-plan pro', 'aria-labelledby': 'premium-plan' },
        el('div', {}, el('h2', { id: 'premium-plan', text: L.premium }), el('p', { text: L.premiumP })),
        cheapest ? el('div', { class: 'pr-from' }, el('strong', { class: 'pr-price', text: L.from(cheapest) }), el('span', { text: L.perCourse })) : el('strong', { class: 'pr-price small', text: L.noPrice }),
        el('ul', {}, el('li', { class: 'plus', text: L.plus }), ...L.premiumList.map((x) => el('li', {}, tick('#f2c14e'), el('span', { text: x })))),
        el('a', { class: 'btn-pro big', href: '/paid-courses.html', text: L.see }),
        form)),
    el('section', { class: 'pr-sec', 'aria-labelledby': 'compare-title' }, el('h2', { id: 'compare-title', text: L.compare }),
      el('div', { class: 'pr-table' }, el('table', {},
        el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: L.feature }), el('th', { scope: 'col', text: L.free }), el('th', { scope: 'col', text: L.premiumCol }))),
        el('tbody', {}, ...L.rows(nC).map(([f, a, b]) => el('tr', {}, el('th', { scope: 'row', text: f }), el('td', { text: a === 1 ? L.inc : a === 0 ? L.no : a }), el('td', { class: 'strong', text: b === 1 ? L.inc : b === 0 ? L.no : b }))))))),
    el('section', { class: 'pr-sec pr-faq', 'aria-labelledby': 'faq-title' }, el('h2', { id: 'faq-title', text: L.faqH }),
      ...L.faq.map(([q, a]) => el('div', { class: 'pr-q' }, el('strong', { text: q }), el('p', { text: a })))));
  if (location.hash === '#waitlist') { form.scrollIntoView({ block: 'center' }); email.focus(); }
}
mountNav('pricing', render);
render();
