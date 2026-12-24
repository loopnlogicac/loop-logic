// Premium courses (/paid-courses.html): each Premium course is one subject with its own price,
// free demo videos and Buy. A student who already has a course sees "Owned · Continue",
// and a payment waiting for the admin shows "Payment under review". Below the courses: the
// questions students ask before buying, and an email form for news of new subjects
// (this page replaced the old pricing page, which still redirects here).
import { api, getLang, applyI18n, mountNav, el, num, errorBox, currentUser, savedInvite } from './common.js';
import { courseAccess, paidCourses } from './course-access.js';
import { iconKey, iconSvg } from './subject-icons.js';
import { GROUP_ORDER, groupOf, launchLabel, batchLine, svgEl, seatsInfo, ratingInfo, starsEl, moneyText, bonusEl } from './premium-ui.js';
import { thumbEl } from './course-thumbs.js';

const T = {
  en: {
    tagline: 'Learn with purpose', foot: 'Loop & Logic · answers come only from reviewed notes and approved websites',
    title: 'Premium courses',
    sub: 'Each Premium course is one subject, bought on its own. Watch its free demo videos first, then buy it to unlock every video. Pay with bKash, Nagad or Rocket; an admin checks the payment and unlocks it, usually within a day.',
    privacy: 'What we keep about payments',
    videos: (v, h) => `${v} videos · ${h} h`, samples: (n) => `${n} free demo videos`,
    watchSamples: 'Watch free demos', buy: 'Buy', enroll: 'Enroll now', off: (n) => `Save ${n}%`, jump: 'Jump to',
    groups: { cse: ['University CSE core', 'Semester subjects with exam prep and projects.'], career: ['AI, ML and data careers', 'From your first model to an internship-ready portfolio.'], juniors: ['Juniors · Class 3–12', 'Coding and programming contests for school students, step by step.'], research: ['Research', 'From a research question to a published paper.'], other: ['More Premium courses', ''] },
    instructor: (n) => `Instructor: ${n}`, sessions: (n) => `${n} sessions`, outline: 'See the outline', owned: 'Owned · Continue', pending: 'Payment under review',
    bonusH: 'Buy any Premium course, get the Python course free', bonusP: 'Python opens in your account together with the course you buy. No coupon needed.',
    empty: 'Premium subjects are coming soon. Meanwhile, all our free video courses and tutorials are open to everyone.', browse: 'Browse all courses',
    faqH: 'Before you buy',
    faq: [['Can I try a subject first?', 'Yes. Every Premium subject has a few free demo videos. Watch them before you pay; the rest unlock when you buy that subject.'],
      ['How do I pay?', 'With bKash, Nagad or Rocket. Send the fee, enter the transaction ID, and an admin unlocks the subject, usually within a day.'],
      ['Do I need an account?', 'Yes, to buy. Sign in first so the subject is added to your account and opens on every device.'],
      ['Will the free courses stay free?', 'Yes. Tutorials, labs, quizzes and every free video course stay free. Only Premium subjects are paid.']],
    wlH: 'More subjects are on the way', wlLabel: 'Get an email when a new Premium subject opens', wlPh: 'you@example.com', wlBtn: 'Notify me',
    full: 'Join the waitlist',
    inviteSaved: (code, off) => `Your friend's invite code ${code} is saved: ${off} off your first Premium course. It is filled in when you buy.`,
    inviteH: 'Invite a friend', inviteP: (off, gift) => `Your friend gets ${off} off their first Premium course. When their payment is approved, you get a ${gift} gift code for your next one.`, inviteBtn: 'Get your invite link',
    wlOk: 'Done. We will email you when a new subject opens.', wlAgain: 'You were already on the list. We will email you when a new subject opens.', wlPrivacy: 'We use your email only for news of new subjects. No spam.',
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', foot: 'লুপ অ্যান্ড লজিক · উত্তর আসে শুধু পর্যালোচিত নোট আর অনুমোদিত ওয়েবসাইট থেকে',
    title: 'প্রিমিয়াম কোর্স',
    sub: 'প্রতিটি প্রিমিয়াম কোর্স একটা বিষয়, আলাদা করে কেনা যায়। আগে ফ্রি ডেমো ভিডিওগুলো দেখো, তারপর কিনলে সব ভিডিও খুলে যাবে। bKash, Nagad বা Rocket দিয়ে পেমেন্ট করো; একজন অ্যাডমিন পেমেন্ট দেখে সাধারণত এক দিনের মধ্যে খুলে দেন।',
    privacy: 'পেমেন্টের কোন তথ্য আমরা রাখি',
    videos: (v, h) => `${v}টি ভিডিও · ${h} ঘণ্টা`, samples: (n) => `${n}টি ফ্রি ডেমো ভিডিও`,
    watchSamples: 'ফ্রি ডেমো দেখো', jump: 'সরাসরি যাও',
    groups: { cse: ['বিশ্ববিদ্যালয়ের CSE কোর', 'পরীক্ষার প্রস্তুতি আর প্রজেক্টসহ সেমিস্টারের বিষয়।'], career: ['এআই, এমএল আর ডেটা ক্যারিয়ার', 'প্রথম মডেল থেকে ইন্টার্নশিপের উপযোগী পোর্টফোলিও।'], juniors: ['জুনিয়র · তৃতীয় থেকে দ্বাদশ শ্রেণি', 'স্কুলের শিক্ষার্থীদের জন্য ধাপে ধাপে কোডিং আর প্রোগ্রামিং কনটেস্ট।'], research: ['গবেষণা', 'গবেষণার প্রশ্ন থেকে প্রকাশিত পেপার পর্যন্ত।'], other: ['আরও প্রিমিয়াম কোর্স', ''] },
    instructor: (n) => `শিক্ষক: ${n}`, buy: 'কিনো', enroll: 'এখনই ভর্তি হও', off: (n) => `${n}% ছাড়`, sessions: (n) => `${n}টি সেশন`, outline: 'আউটলাইন দেখো', owned: 'কেনা আছে · দেখা চালিয়ে যাও', pending: 'পেমেন্ট যাচাই চলছে',
    bonusH: 'যেকোনো প্রিমিয়াম কোর্স কিনলেই পাইথন কোর্স সম্পূর্ণ ফ্রি!', bonusP: 'যে কোর্স কিনবে, তার সাথেই তোমার অ্যাকাউন্টে পাইথন কোর্স খুলে যাবে। কোনো কুপন লাগবে না।',
    empty: 'প্রিমিয়াম কোর্স শিগগিরই আসছে। এর মধ্যে আমাদের সব ভিডিও কোর্স আর টিউটোরিয়াল ফ্রি।', browse: 'সব কোর্স দেখো',
    faqH: 'কেনার আগে',
    faq: [['আগে একটু দেখে নেওয়া যায়?', 'হ্যাঁ। প্রতিটি প্রিমিয়াম বিষয়ে কয়েকটা ফ্রি ডেমো ভিডিও আছে। পেমেন্টের আগে সেগুলো দেখে নাও; বিষয়টা কিনলে বাকিগুলো খুলে যাবে।'],
      ['কীভাবে পেমেন্ট করব?', 'বিকাশ, নগদ বা রকেটে। ফি পাঠাও, ট্রানজেকশন আইডি দাও, সাধারণত এক দিনের মধ্যে অ্যাডমিন বিষয়টা খুলে দেবেন।'],
      ['অ্যাকাউন্ট লাগবে?', 'কিনতে হলে লাগবে। আগে সাইন ইন করো, যাতে বিষয়টা তোমার অ্যাকাউন্টে যোগ হয় আর সব ডিভাইসে খোলে।'],
      ['ফ্রি কোর্সগুলো কি ফ্রি থাকবে?', 'হ্যাঁ। টিউটোরিয়াল, ল্যাব, কুইজ আর সব ফ্রি ভিডিও কোর্স ফ্রি থাকবে। শুধু প্রিমিয়াম বিষয়গুলোর দাম আছে।']],
    wlH: 'আরও বিষয় আসছে', wlLabel: 'নতুন প্রিমিয়াম বিষয় চালু হলে ইমেইল পেতে চাও?', wlPh: 'you@example.com', wlBtn: 'জানিয়ো',
    full: 'ওয়েটলিস্টে যোগ দাও',
    inviteSaved: (code, off) => `তোমার বন্ধুর আমন্ত্রণ কোড ${code} সেভ করা আছে: প্রথম প্রিমিয়াম কোর্সে ${off} ছাড়। কেনার সময় নিজে থেকেই বসে যাবে।`,
    inviteH: 'বন্ধুকে আমন্ত্রণ জানাও', inviteP: (off, gift) => `তোমার বন্ধু প্রথম প্রিমিয়াম কোর্সে ${off} ছাড় পাবে। তার পেমেন্ট অনুমোদন হলে তুমি পরের কোর্সের জন্য ${gift} গিফট কোড পাবে।`, inviteBtn: 'তোমার আমন্ত্রণ লিংক নাও',
    wlOk: 'হয়ে গেছে। নতুন বিষয় চালু হলে ইমেইল করব।', wlAgain: 'তুমি আগেই তালিকায় ছিলে। নতুন বিষয় চালু হলে ইমেইল করব।', wlPrivacy: 'তোমার ইমেইল শুধু নতুন বিষয়ের খবর দিতে ব্যবহার করব। কোনো স্প্যাম নয়।',
  },
};
const t = () => T[getLang()];
const main = document.getElementById('main');
const enc = encodeURIComponent;
const money = (m) => moneyText(m, getLang());

function card(c, L, mine) {
  const acc = courseAccess(c, getLang());
  const owned = mine.owned.includes(c.id), pending = mine.pending.includes(c.id);
  const lang = getLang();
  const seats = seatsInfo(c.seats, lang);
  const rating = ratingInfo(c.rating, lang);
  const action = owned
    ? el('a', { class: 'btn primary small', href: `/watch.html?course=${enc(c.id)}`, text: L.owned })
    : pending
      ? el('a', { class: 'btn ghost small', href: `/buy.html?course=${enc(c.id)}`, text: L.pending })
      : seats?.full
        ? el('a', { class: 'btn ghost small', href: '#waitlist', text: L.full })
        : el('a', { class: 'btn enroll small', href: `/buy.html?course=${enc(c.id)}` }, L.enroll, el('span', { class: 'arrow', 'aria-hidden': 'true', text: '→' }));
  const launch = launchLabel(c, lang);
  const when = batchLine(c, lang);
  const thumb = thumbEl(c, 'cthumb card-thumb');
  return el('article', { class: `course-card paid-card g-${groupOf(c)}${thumb ? ' has-thumb' : ''}` },
    thumb ? el('a', { href: `/course.html?id=${enc(c.id)}`, tabindex: '-1', 'aria-hidden': 'true', class: 'card-thumb-link' }, thumb) : null,
    el('div', { class: 'top-row' }, svgEl('span', 'course-ico', iconSvg(iconKey(c))),
      c.videos ? el('span', { class: 'pc-kind', text: L.videos(num(c.videos), num(c.hours)) }) : c.sessions ? el('span', { class: 'pc-kind', text: c.sessions }) : null),
    el('h3', {}, el('a', { href: `/course.html?id=${enc(c.id)}`, text: c.title })),
    rating ? el('a', { class: 'pc-rating', href: `/course.html?id=${enc(c.id)}#reviews` }, starsEl(rating.avg), el('b', { 'aria-hidden': 'true', text: rating.short }), el('span', { 'aria-hidden': 'true', text: `(${rating.count})` }), el('span', { class: 'sr-only', text: rating.label })) : null,
    el('p', { text: c.blurb }),
    when ? el('p', { class: 'pc-when' }, svgEl('span', 'pc-cal', '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>'), when) : null,
    c.instructor ? el('p', { class: 'pc-teacher' },
      c.instructorPhoto ? el('img', { src: c.instructorPhoto, alt: '', width: '28', height: '28', loading: 'lazy' }) : el('span', { class: 'pc-avatar', 'aria-hidden': 'true', text: c.instructor.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() }),
      L.instructor(c.instructor)) : null,
    acc.price ? el('div', { class: 'price-line' }, el('span', { class: 'price-now', text: acc.price }), c.listPrice ? el('span', { class: 'price-was', text: c.listPrice }) : null,
      launch ? el('span', { class: 'launch', text: launch }) : null) : null,
    owned || pending ? null : bonusEl(c, lang),
    seats && !owned ? el('p', { class: `pc-seats${seats.low ? ' low' : ''}${seats.full ? ' full' : ''}`, text: seats.text }) : null,
    c.samples ? el('div', { class: 'meta' }, el('span', { text: L.samples(num(c.samples)) })) : null,
    el('div', { class: 'course-cell-actions' }, c.samples && !owned ? el('a', { class: 'btn ghost small', href: `/watch.html?course=${enc(c.id)}`, text: L.watchSamples }) : el('a', { class: 'btn ghost small', href: `/course.html?id=${enc(c.id)}`, text: L.outline }), action));
}

/** Courses in sections by audience, with quick links to each section when there is more than one. */
function grouped(list, L, mine) {
  const groups = GROUP_ORDER.map((g) => [g, list.filter((c) => groupOf(c) === g)]).filter(([, xs]) => xs.length);
  if (groups.length < 2) return el('div', { class: 'grid' }, ...list.map((c) => card(c, L, mine)));
  return el('div', { class: 'pc-groups' },
    el('nav', { class: 'pc-jump', 'aria-label': L.jump }, ...groups.map(([g, xs]) => el('a', { href: `#g-${g}`, class: `g-${g}` }, L.groups[g][0], el('span', { text: num(xs.length) })))),
    ...groups.map(([g, xs]) => el('section', { class: 'pc-group', id: `g-${g}`, 'aria-labelledby': `g-${g}-h` },
      el('div', { class: 'pc-group-head' }, el('h2', { id: `g-${g}-h`, text: L.groups[g][0] }), L.groups[g][1] ? el('p', { text: L.groups[g][1] }) : null),
      el('div', { class: 'grid' }, ...xs.map((c) => card(c, L, mine))))));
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
    const [mine, invite] = await Promise.all([
      list.length && currentUser() ? api('GET', '/api/my-course-access').catch(() => ({ owned: [], pending: [] })) : { owned: [], pending: [] },
      api('GET', '/api/referrals/info').catch(() => ({ on: false })),
    ]);
    const saved = invite.on && !mine.owned.length ? savedInvite() : null;
    main.replaceChildren(...[
      el('div', { class: 'page-head' }, el('h1', { text: L.title }), el('p', { text: L.sub }),
        el('p', { class: 'small' }, el('a', { href: '/privacy.html#what-we-collect', text: L.privacy }))),
      list.some((c) => c.bonus) ? el('div', { class: 'bonus-banner' }, el('strong', { text: L.bonusH }), el('p', { text: L.bonusP })) : null,
      saved ? el('p', { class: 'pc-invite-saved', role: 'status', text: L.inviteSaved(saved, money(invite.friend)) }) : null,
      list.length
        ? grouped(list, L, mine)
        : el('div', { class: 'card empty' }, el('p', { text: L.empty }), el('a', { class: 'btn primary', href: '/courses.html', text: L.browse })),
      el('section', { class: 'pc-more', 'aria-labelledby': 'pc-faq-title' },
        el('div', { class: 'pc-faq' }, el('h2', { id: 'pc-faq-title', text: L.faqH }),
          ...L.faq.map(([q, a]) => el('div', { class: 'pc-q' }, el('strong', { text: q }), el('p', { text: a })))),
        el('div', { class: 'pc-side' }, notifyBox(L),
          invite.on ? el('div', { class: 'pc-invite' }, el('h2', { text: L.inviteH }), el('p', { text: L.inviteP(money(invite.friend), money(invite.reward)) }),
            el('a', { class: 'btn secondary small', href: '/dashboard.html#invite', text: L.inviteBtn })) : null))].filter(Boolean));
    if (location.hash === '#waitlist') document.getElementById('waitlist')?.scrollIntoView({ block: 'center' });
  } catch (e) { errorBox(main, e.message, load); }
}

mountNav('paid', load);
window.addEventListener('ll-auth', () => load());
applyI18n(t());
load();
