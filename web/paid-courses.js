// Premium courses (/paid-courses.html): each Premium course is one subject with its own price,
// free demo videos and Buy. A student who already has a course sees "Owned · Continue",
// and a payment waiting for the admin shows "Payment under review". Below the courses: the
// questions students ask before buying, and an email form for news of new subjects
// (this page replaced the old pricing page, which still redirects here).
import { api, getLang, applyI18n, mountNav, el, num, errorBox, currentUser } from './common.js';
import { courseAccess, paidCourses } from './course-access.js';

const T = {
  en: {
    tagline: 'Learn with purpose', foot: 'Loop & Logic · answers come only from reviewed notes and approved websites',
    title: 'Premium courses',
    sub: 'Each Premium course is one subject, bought on its own. Watch its free demo videos first, then buy it to unlock every video. Pay with bKash or Nagad; an admin checks the payment and unlocks it, usually within a day.',
    privacy: 'What we keep about payments',
    videos: (v, h) => `${v} videos · ${h} h`, samples: (n) => `${n} free demo videos`,
    watchSamples: 'Watch free demos', buy: 'Buy', enroll: 'Enroll now', off: (n) => `Save ${n}%`, sessions: (n) => `${n} sessions`, outline: 'See the outline', owned: 'Owned · Continue', pending: 'Payment under review',
    empty: 'Premium subjects are coming soon. Meanwhile, all our free video courses and tutorials are open to everyone.', browse: 'Browse all courses',
    faqH: 'Before you buy',
    faq: [['Can I try a subject first?', 'Yes. Every Premium subject has a few free demo videos. Watch them before you pay; the rest unlock when you buy that subject.'],
      ['How do I pay?', 'With bKash or Nagad. Send the fee, enter the transaction ID, and an admin unlocks the subject, usually within a day.'],
      ['Do I need an account?', 'Yes, to buy. Sign in first so the subject is added to your account and opens on every device.'],
      ['Will the free courses stay free?', 'Yes. Tutorials, labs, quizzes and every free video course stay free. Only Premium subjects are paid.']],
    wlH: 'More subjects are on the way', wlLabel: 'Get an email when a new Premium subject opens', wlPh: 'you@example.com', wlBtn: 'Notify me',
    wlOk: 'Done. We will email you when a new subject opens.', wlAgain: 'You were already on the list. We will email you when a new subject opens.', wlPrivacy: 'We use your email only for news of new subjects. No spam.',
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', foot: 'লুপ অ্যান্ড লজিক · উত্তর আসে শুধু পর্যালোচিত নোট আর অনুমোদিত ওয়েবসাইট থেকে',
    title: 'প্রিমিয়াম কোর্স',
    sub: 'প্রতিটি প্রিমিয়াম কোর্স একটা বিষয়, আলাদা করে কেনা যায়। আগে ফ্রি ডেমো ভিডিওগুলো দেখো, তারপর কিনলে সব ভিডিও খুলে যাবে। bKash বা Nagad দিয়ে পেমেন্ট করো; একজন অ্যাডমিন পেমেন্ট দেখে সাধারণত এক দিনের মধ্যে খুলে দেন।',
    privacy: 'পেমেন্টের কোন তথ্য আমরা রাখি',
    videos: (v, h) => `${v}টি ভিডিও · ${h} ঘণ্টা`, samples: (n) => `${n}টি ফ্রি ডেমো ভিডিও`,
    watchSamples: 'ফ্রি ডেমো দেখো', buy: 'কিনো', enroll: 'এখনই ভর্তি হও', off: (n) => `${n}% ছাড়`, sessions: (n) => `${n}টি সেশন`, outline: 'আউটলাইন দেখো', owned: 'কেনা আছে · দেখা চালিয়ে যাও', pending: 'পেমেন্ট যাচাই চলছে',
    empty: 'প্রিমিয়াম কোর্স শিগগিরই আসছে। এর মধ্যে আমাদের সব ভিডিও কোর্স আর টিউটোরিয়াল ফ্রি।', browse: 'সব কোর্স দেখো',
    faqH: 'কেনার আগে',
    faq: [['আগে একটু দেখে নেওয়া যায়?', 'হ্যাঁ। প্রতিটি প্রিমিয়াম বিষয়ে কয়েকটা ফ্রি ডেমো ভিডিও আছে। পেমেন্টের আগে সেগুলো দেখে নাও; বিষয়টা কিনলে বাকিগুলো খুলে যাবে।'],
      ['কীভাবে পেমেন্ট করব?', 'বিকাশ বা নগদে। ফি পাঠাও, ট্রানজেকশন আইডি দাও, সাধারণত এক দিনের মধ্যে অ্যাডমিন বিষয়টা খুলে দেবেন।'],
      ['অ্যাকাউন্ট লাগবে?', 'কিনতে হলে লাগবে। আগে সাইন ইন করো, যাতে বিষয়টা তোমার অ্যাকাউন্টে যোগ হয় আর সব ডিভাইসে খোলে।'],
      ['ফ্রি কোর্সগুলো কি ফ্রি থাকবে?', 'হ্যাঁ। টিউটোরিয়াল, ল্যাব, কুইজ আর সব ফ্রি ভিডিও কোর্স ফ্রি থাকবে। শুধু প্রিমিয়াম বিষয়গুলোর দাম আছে।']],
    wlH: 'আরও বিষয় আসছে', wlLabel: 'নতুন প্রিমিয়াম বিষয় চালু হলে ইমেইল পেতে চাও?', wlPh: 'you@example.com', wlBtn: 'জানিয়ো',
    wlOk: 'হয়ে গেছে। নতুন বিষয় চালু হলে ইমেইল করব।', wlAgain: 'তুমি আগেই তালিকায় ছিলে। নতুন বিষয় চালু হলে ইমেইল করব।', wlPrivacy: 'তোমার ইমেইল শুধু নতুন বিষয়ের খবর দিতে ব্যবহার করব। কোনো স্প্যাম নয়।',
  },
};
const t = () => T[getLang()];
const main = document.getElementById('main');
const enc = encodeURIComponent;

function card(c, L, mine) {
  const acc = courseAccess(c, getLang());
  const owned = mine.owned.includes(c.id), pending = mine.pending.includes(c.id);
  const action = owned
    ? el('a', { class: 'btn primary small', href: `/watch.html?course=${enc(c.id)}`, text: L.owned })
    : pending
      ? el('a', { class: 'btn ghost small', href: `/buy.html?course=${enc(c.id)}`, text: L.pending })
      : el('a', { class: 'btn enroll small', href: `/buy.html?course=${enc(c.id)}` }, L.enroll, el('span', { class: 'arrow', 'aria-hidden': 'true', text: '→' }));
  return el('article', { class: 'course-card paid-card' },
    el('div', { class: 'top-row' }, el('span', { class: `course-ico s-${c.subject}`, 'aria-hidden': 'true', text: (c.code ?? c.title).replace(/[^A-Za-z0-9ঀ-৿ ]/g, '').split(/\s+/).map((w) => w[0]).join('').slice(0, 3).toUpperCase() }),
      el('span', { class: 'access-tag paid', text: acc.label })),
    el('h3', {}, el('a', { href: `/course.html?id=${enc(c.id)}`, text: c.title })),
    el('p', { text: c.blurb }),
    acc.price ? el('div', { class: 'price-line' }, el('span', { class: 'price-now', text: acc.price }), c.listPrice ? el('span', { class: 'price-was', text: c.listPrice }) : null, c.percentOff ? el('span', { class: 'save-badge', text: L.off(num(c.percentOff)) }) : null) : null,
    el('div', { class: 'meta' }, c.videos ? el('span', { text: L.videos(num(c.videos), num(c.hours)) }) : c.sessions ? el('span', { text: c.sessions }) : null, c.samples ? el('span', { text: L.samples(num(c.samples)) }) : null),
    el('div', { class: 'course-cell-actions' }, c.samples && !owned ? el('a', { class: 'btn ghost small', href: `/watch.html?course=${enc(c.id)}`, text: L.watchSamples }) : el('a', { class: 'btn ghost small', href: `/course.html?id=${enc(c.id)}`, text: L.outline }), action));
}

/** Email form for news of new Premium subjects (stored by POST /api/waitlist). */
function notifyBox(L) {
  const msg = el('p', { class: 'wl-msg', role: 'status' });
  const email = el('input', { id: 'waitlist-email', type: 'email', required: true, autocomplete: 'email', placeholder: L.wlPh });
  const btn = el('button', { type: 'submit', class: 'btn-pro', text: L.wlBtn });
  const form = el('form', { class: 'pc-notify', id: 'waitlist' },
    el('h2', { text: L.wlH }), el('label', { for: 'waitlist-email', text: L.wlLabel }), el('div', { class: 'wl-row' }, email, btn), msg, el('p', { class: 'wl-note', text: L.wlPrivacy }));
  form.onsubmit = async (e) => {
    e.preventDefault();
    btn.disabled = true; msg.className = 'wl-msg';
    try { const r = await api('POST', '/api/waitlist', { email: email.value, lang: getLang() }); msg.textContent = r.already ? L.wlAgain : L.wlOk; msg.classList.add('ok'); email.value = ''; }
    catch (err) { msg.textContent = err.message; msg.classList.add('bad'); }
    btn.disabled = false;
  };
  return form;
}

async function load() {
  const L = t();
  applyI18n(L);
  document.title = `${L.title} · Loop & Logic`;
  try {
    const data = await fetch(`/api/courses?lang=${getLang()}`).then((r) => { if (!r.ok) throw new Error(r.statusText); return r.json(); });
    const list = paidCourses(data.courses);
    const mine = list.length && currentUser() ? await api('GET', '/api/my-course-access').catch(() => ({ owned: [], pending: [] })) : { owned: [], pending: [] };
    main.replaceChildren(
      el('div', { class: 'page-head' }, el('h1', { text: L.title }), el('p', { text: L.sub }),
        el('p', { class: 'small' }, el('a', { href: '/privacy.html#what-we-collect', text: L.privacy }))),
      list.length
        ? el('div', { class: 'grid' }, ...list.map((c) => card(c, L, mine)))
        : el('div', { class: 'card empty' }, el('p', { text: L.empty }), el('a', { class: 'btn primary', href: '/courses.html', text: L.browse })),
      el('section', { class: 'pc-more', 'aria-labelledby': 'pc-faq-title' },
        el('div', { class: 'pc-faq' }, el('h2', { id: 'pc-faq-title', text: L.faqH }),
          ...L.faq.map(([q, a]) => el('div', { class: 'pc-q' }, el('strong', { text: q }), el('p', { text: a })))),
        notifyBox(L)));
    if (location.hash === '#waitlist') document.getElementById('waitlist')?.scrollIntoView({ block: 'center' });
  } catch (e) { errorBox(main, e.message, load); }
}

mountNav('paid', load);
window.addEventListener('ll-auth', () => load());
applyI18n(t());
load();
