// Buy a paid course (/buy.html?course=…): price and coupon, then pay by bKash,
// Nagad or Rocket with a reference code, then send the transaction ID. A person checks it.
import { api, getLang, applyI18n, mountNav, el, num, toast, currentUser, showSignIn, ago, savedInvite, forgetInvite } from './common.js';
import { iconKey, iconSvg } from './subject-icons.js';
import { svgEl, seatsInfo, bonusEl } from './premium-ui.js';

const T = {
  en: {
    tagline: 'Learn with purpose', title: (c) => `Buy “${c}”`, back: '← Back to the course',
    videos: (n, h) => `${n} videos · ${h} hours`, samples: (n) => `${n} free demo videos you can watch first`, access: (m) => (m ? `Access for ${m} months` : 'Access for ever'),
    regular: 'Regular price', offer: 'Offer price', price: 'Price', coupon: 'Coupon or invite code', apply: 'Apply', discount: (c) => `Coupon ${c}`, invite: (c) => `Friend's invite ${c}`, total: 'To pay', remove: 'Remove',
    fullH: 'This batch is full', fullP: 'Every seat in this batch is taken. Join the waitlist and we will tell you when the next batch opens.',
    owned: 'You already have this course.', watch: 'Start watching', passOwned: 'Your pass is active.', passLab: 'Open Project Lab', passIv: 'Open the interview bank', passTitle: (c) => `Get the ${c}`, passBack: '← About the pass', bonusOpen: 'Open your free Python course',
    pay: 'How to pay', choose: 'Pay with', personal: 'Personal number: use Send Money', merchant: 'Merchant number: use Payment', agent: 'Agent number: use Cash In', rocketNumber: 'Use all 12 digits: a Rocket account has one more digit than the mobile number.',
    step1: (m) => `Open your ${m} app.`, step2: (how) => how, step3: (n) => ['Send to ', el('strong', { class: 'big', text: n }), el('button', { type: 'button', class: 'chip small buy-copy', text: 'Copy', onclick: () => navigator.clipboard?.writeText(n).then(() => toast('Number copied.')) })],
    step4: (a) => ['Amount: ', el('strong', { class: 'big', text: `৳ ${a}` })], step5: (r) => ['In “Reference”, write ', el('strong', { class: 'big', text: r })],
    step6: 'You get a message with a transaction ID (TrxID). Enter it below.',
    trx: 'Transaction ID (TrxID)', last4: 'Last 4 digits of the number you paid from', send: 'I have paid · send for checking',
    sent: 'Thank you! We check payments by hand, usually within a day. The course opens as soon as it is approved.',
    steps: ['Payment sent', 'Being checked, usually within a day', 'Whole course unlocked'], openNow: (n) => `While we check, the next ${n} videos after the free demos are open.`, watchNow: 'Start watching now', help: 'Questions about your payment? Write to us:',
    noMethods: 'Payments are not open yet. Join the waitlist and we will tell you when they are.', waitlist: 'Join the waitlist',
    signIn: 'Sign in first, so the course is added to your account.', signInBtn: 'Sign in',
    orders: 'Your payments for this course', status: { pending: 'Being checked', approved: 'Approved', rejected: 'Not accepted', cancelled: 'Cancelled' }, cancel: 'Cancel',
    privacy: 'We only ask for the transaction ID and the last 4 digits of your number. Never share your PIN or OTP with anyone.',
    free: 'Unlock for free', freeNote: 'Your coupon covers the whole price.',
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', title: (c) => `“${c}” কেনো`, back: '← কোর্সে ফিরে যাও',
    videos: (n, h) => `${n}টি ভিডিও · ${h} ঘণ্টা`, samples: (n) => `${n}টি ফ্রি ডেমো ভিডিও আগে দেখে নিতে পারো`, access: (m) => (m ? `${m} মাসের জন্য অ্যাক্সেস` : 'সারাজীবনের অ্যাক্সেস'),
    regular: 'নিয়মিত দাম', offer: 'অফার দাম', price: 'দাম', coupon: 'কুপন বা আমন্ত্রণ কোড', apply: 'লাগাও', discount: (c) => `কুপন ${c}`, invite: (c) => `বন্ধুর আমন্ত্রণ ${c}`, total: 'দিতে হবে', remove: 'সরাও',
    fullH: 'এই ব্যাচের সিট পূর্ণ', fullP: 'এই ব্যাচের সব সিট পূরণ হয়ে গেছে। ওয়েটলিস্টে যোগ দাও, পরের ব্যাচ খুললে জানাব।',
    owned: 'এই কোর্সটি তোমার কেনা আছে।', watch: 'দেখা শুরু করো', passOwned: 'তোমার পাস চালু আছে।', passLab: 'প্রজেক্ট ল্যাব খোলো', passIv: 'ইন্টারভিউ ব্যাংক খোলো', passTitle: (c) => `${c} নাও`, passBack: '← পাসের বিস্তারিত', bonusOpen: 'তোমার ফ্রি পাইথন কোর্স খোলো',
    pay: 'কীভাবে টাকা পাঠাবে', choose: 'যেভাবে পাঠাবে', personal: 'পার্সোনাল নম্বর: Send Money ব্যবহার করো', merchant: 'মার্চেন্ট নম্বর: Payment ব্যবহার করো', agent: 'এজেন্ট নম্বর: Cash In ব্যবহার করো', rocketNumber: '১২টি সংখ্যাই লেখো: রকেট অ্যাকাউন্টে মোবাইল নম্বরের চেয়ে একটি সংখ্যা বেশি থাকে।',
    step1: (m) => `তোমার ${m} অ্যাপ খোলো।`, step2: (how) => how, step3: (n) => ['এই নম্বরে পাঠাও ', el('strong', { class: 'big', text: n }), el('button', { type: 'button', class: 'chip small buy-copy', text: 'কপি', onclick: () => navigator.clipboard?.writeText(n).then(() => toast('নম্বর কপি হয়েছে।')) })],
    step4: (a) => ['পরিমাণ: ', el('strong', { class: 'big', text: `৳ ${a}` })], step5: (r) => ['“Reference”-এ লেখো ', el('strong', { class: 'big', text: r })],
    step6: 'একটি মেসেজে ট্রানজ্যাকশন আইডি (TrxID) পাবে। নিচে সেটা লেখো।',
    trx: 'ট্রানজ্যাকশন আইডি (TrxID)', last4: 'যে নম্বর থেকে পাঠিয়েছ তার শেষ ৪ সংখ্যা', send: 'টাকা পাঠিয়েছি · যাচাইয়ের জন্য পাঠাও',
    sent: 'ধন্যবাদ! আমরা নিজে হাতে পেমেন্ট দেখি, সাধারণত এক দিনের মধ্যে। অনুমোদন হলেই কোর্স খুলে যাবে।',
    steps: ['পেমেন্ট পাঠানো হয়েছে', 'যাচাই চলছে, সাধারণত এক দিনের মধ্যে', 'পুরো কোর্স খুলে যাবে'], openNow: (n) => `যাচাইয়ের সময় ফ্রি ডেমোর পরের ${n}টি ভিডিও খোলা থাকবে।`, watchNow: 'এখনই দেখা শুরু করো', help: 'পেমেন্ট নিয়ে প্রশ্ন? আমাদের লেখো:',
    noMethods: 'পেমেন্ট এখনো চালু হয়নি। ওয়েটলিস্টে যোগ দাও, চালু হলে জানাব।', waitlist: 'ওয়েটলিস্টে যোগ দাও',
    signIn: 'আগে সাইন ইন করো, যাতে কোর্সটি তোমার অ্যাকাউন্টে যোগ হয়।', signInBtn: 'সাইন ইন',
    orders: 'এই কোর্সের জন্য তোমার পেমেন্ট', status: { pending: 'যাচাই চলছে', approved: 'অনুমোদিত', rejected: 'গ্রহণ করা হয়নি', cancelled: 'বাতিল' }, cancel: 'বাতিল করো',
    privacy: 'আমরা শুধু ট্রানজ্যাকশন আইডি আর নম্বরের শেষ ৪ সংখ্যা চাই। পিন বা ওটিপি কখনো কাউকে দিও না।',
    free: 'ফ্রিতে খুলে নাও', freeNote: 'তোমার কুপনে পুরো দাম মাফ।',
  },
};
const t = () => T[getLang()];
const main = document.getElementById('main');
const courseId = new URLSearchParams(location.search).get('course') ?? '';
const NAMES = { bkash: 'bKash', nagad: 'Nagad', rocket: 'Rocket' };
const COLORS = { bkash: '#e2136e', nagad: '#ec1c24', rocket: '#8c3494' };
let d = null;
const state = { coupon: '', quote: null, method: null, trx: '', last4: '' };

const price = (L) => {
  const q = state.quote ?? { price: d.course.price, discount: 0, total: d.course.price, coupon: null };
  const list = d.course.listPrice;
  return el('div', { class: 'buy-price' },
    list ? el('div', {}, el('span', { text: L.regular }), el('span', { class: 'price-was', text: `৳ ${num(list)}` })) : null,
    el('div', {}, el('span', { text: list ? L.offer : L.price }), el('span', {}, `৳ ${num(q.price)}`, list ? el('span', { class: 'save-badge', style: 'margin-left:8px', text: `−${num(Math.round((1 - q.price / list) * 100))}%` }) : null)),
    q.discount ? el('div', { class: 'off' }, el('span', { text: q.coupon.invite ? L.invite(q.coupon.code) : L.discount(q.coupon.code) }), el('span', { text: `− ৳ ${num(q.discount)}` })) : null,
    el('div', { class: 'total' }, el('span', { text: L.total }), el('span', { text: `৳ ${num(q.total)}` })));
};

function render() {
  const L = t();
  applyI18n({ tagline: L.tagline });
  const c = d.course;
  const title = (c.pass ? L.passTitle : L.title)(c.title);
  document.title = `${title} · Loop & Logic`;
  const q = state.quote ?? { total: c.price };
  const head = [el('a', { href: `/course.html?id=${encodeURIComponent(c.id)}`, text: c.pass ? L.passBack : L.back }), el('h1', { text: title })];
  const summary = el('div', { class: 'buy-card' },
    el('div', { class: 'buy-tile', style: `background:${c.tint ?? '#e6efb5'}` }, svgEl('span', 'buy-tile-ico', iconSvg(iconKey(c), 44))),
    el('h2', { text: c.title }), c.blurb ? el('p', { class: 'muted', style: 'margin:0', text: c.blurb }) : null,
    el('p', { class: 'muted small', style: 'margin:0', text: [c.videos ? L.videos(num(c.videos), num(c.hours)) : null, L.access(c.accessMonths), c.samples ? L.samples(num(c.samples)) : null].filter(Boolean).join(' · ') }),
    price(L),
    d.owned ? null : bonusEl(d, getLang()),
    (() => { const s = d.owned ? null : seatsInfo(d.seats, getLang()); return s ? el('p', { class: `pc-seats${s.low ? ' low' : ''}${s.full ? ' full' : ''}`, text: s.text }) : null; })(),
    c.couponsAllowed && !d.owned && !(d.seats && d.seats.left <= 0) ? (() => {
      const inp = el('input', { type: 'text', id: 'cp', class: 'mono', value: state.coupon, autocomplete: 'off', oninput: (e) => { state.coupon = e.target.value; } });
      const apply = el('button', { type: 'button', class: 'btn secondary', text: state.quote?.coupon?.ok ? L.remove : L.apply, onclick: async () => {
        if (state.quote?.coupon?.ok) { state.coupon = ''; state.quote = null; return render(); }
        try { state.quote = await api('POST', `/api/buy/${encodeURIComponent(c.id)}/quote`, { coupon: state.coupon }); if (state.quote.coupon && !state.quote.coupon.ok) toast(state.quote.coupon.reason); render(); } catch (e) { toast(e.message); }
      } });
      return el('div', { class: 'buy-row' }, el('label', { class: 'buy-field', for: 'cp' }, L.coupon, inp), apply);
    })() : null);

  let right;
  if (d.owned && c.pass) {
    right = el('div', { class: 'buy-card' }, el('div', { class: 'buy-ok', text: L.passOwned }), el('a', { class: 'btn primary', href: '/project-lab.html', text: L.passLab }), el('a', { class: 'btn secondary', href: '/interview.html', text: L.passIv }));
  } else if (d.owned) {
    right = el('div', { class: 'buy-card' }, el('div', { class: 'buy-ok', text: L.owned }), el('a', { class: 'btn primary', href: `/watch.html?course=${encodeURIComponent(c.id)}`, text: L.watch }),
      d.bonus ? el('a', { class: 'btn secondary', href: `/course.html?id=${encodeURIComponent(d.bonus.id)}`, text: L.bonusOpen }) : null);
  } else if (d.seats && d.seats.left <= 0) {
    right = el('div', { class: 'buy-card' }, el('h2', { text: L.fullH }), el('p', { class: 'buy-note', text: L.fullP }), el('a', { class: 'btn primary', href: '/paid-courses.html#waitlist', text: L.waitlist }));
  } else if (!d.signedIn) {
    right = el('div', { class: 'buy-card' }, el('p', { text: L.signIn }), el('button', { type: 'button', class: 'btn primary', text: L.signInBtn, onclick: () => showSignIn() }));
  } else if (q.total === 0 && state.quote?.coupon?.ok) {
    const go = el('button', { type: 'button', class: 'btn primary', text: L.free });
    go.onclick = async () => { go.disabled = true; try { await api('POST', `/api/buy/${encodeURIComponent(c.id)}`, { coupon: state.quote.coupon.code }); if (state.quote.coupon.invite) forgetInvite(); await load(); } catch (e) { toast(e.message); go.disabled = false; } };
    right = el('div', { class: 'buy-card' }, el('p', { class: 'buy-ok', text: L.freeNote }), go);
  } else if (!d.methods.length) {
    right = el('div', { class: 'buy-card' }, el('p', { class: 'buy-note', text: L.noMethods }), el('a', { class: 'btn primary', href: '/paid-courses.html#waitlist', text: L.waitlist }));
  } else {
    state.method ??= d.methods[0].id;
    const m = d.methods.find((x) => x.id === state.method) ?? d.methods[0];
    const how = { personal: L.personal, merchant: L.merchant, agent: L.agent }[m.type];
    const trx = el('input', { type: 'text', id: 'trx', class: 'mono', value: state.trx, maxlength: '12', autocomplete: 'off', oninput: (e) => { state.trx = e.target.value; } });
    const last4 = el('input', { type: 'text', id: 'l4', inputmode: 'numeric', maxlength: '4', value: state.last4, autocomplete: 'off', oninput: (e) => { state.last4 = e.target.value.replace(/\D/g, ''); } });
    const send = el('button', { type: 'submit', class: 'btn primary', text: L.send });
    const form = el('form', { class: 'buy-card', 'aria-labelledby': 'pay-h' },
      el('h2', { id: 'pay-h', text: L.pay }),
      el('fieldset', { style: 'border:0;margin:0;padding:0' }, el('legend', { class: 'muted small', text: L.choose }),
        el('div', { class: 'buy-methods' }, ...d.methods.map((x) => el('label', { class: 'buy-method', 'data-on': String(x.id === m.id) },
          el('input', { type: 'radio', name: 'method', checked: x.id === m.id || null, onchange: () => { state.method = x.id; render(); } }), el('span', { class: 'dot', style: `background:${COLORS[x.id]}`, 'aria-hidden': 'true' }), NAMES[x.id])))),
      el('ol', { class: 'buy-steps' }, el('li', { text: L.step1(NAMES[m.id]) }), el('li', { text: m.id === 'rocket' ? `${L.step2(how)}. ${L.rocketNumber}` : L.step2(how) }), el('li', {}, ...L.step3(m.number)), el('li', {}, ...L.step4(num(q.total))), el('li', {}, ...L.step5(d.reference)), el('li', { text: L.step6 })),
      d.note ? el('p', { class: 'buy-note', text: d.note }) : null,
      el('div', { class: 'buy-row' }, el('label', { class: 'buy-field', for: 'trx' }, L.trx, trx), el('label', { class: 'buy-field', for: 'l4' }, L.last4, last4)),
      el('p', { class: 'muted small', style: 'margin:0', text: L.privacy }),
      send);
    form.onsubmit = async (e) => {
      e.preventDefault(); send.disabled = true;
      try {
        await api('POST', `/api/buy/${encodeURIComponent(c.id)}`, { method: m.id, trxId: state.trx, senderLast4: state.last4, coupon: state.quote?.coupon?.ok ? state.quote.coupon.code : '' });
        if (state.quote?.coupon?.invite) forgetInvite();
        toast(L.sent); state.trx = ''; await load();
      } catch (err) { toast(err.message); send.disabled = false; }
    };
    right = form;
  }
  const orders = d.orders.length ? el('div', { class: 'buy-card' }, el('h2', { text: L.orders }), el('div', { class: 'buy-orders' }, ...d.orders.map((o) => el('div', { class: 'buy-order' },
    el('span', { class: `st ${o.status}`, text: L.status[o.status] ?? o.status }), el('span', { text: `৳ ${num(o.total)}${o.method !== 'free' ? ` · ${NAMES[o.method] ?? o.method} · ${o.trxId}` : ''}` }), el('span', { class: 'muted small', text: ago(o.createdAt) }),
    o.reason ? el('span', { class: 'muted small', style: 'flex-basis:100%', text: o.reason }) : null,
    o.status === 'pending' ? el('button', { type: 'button', class: 'linkish small', text: L.cancel, onclick: async () => { await api('POST', `/api/orders/${o.id}/cancel`); await load(); } }) : null)))) : null;
  const pending = d.orders.some((o) => o.status === 'pending');
  main.replaceChildren(...head, el('div', { class: 'buy-grid' }, el('div', { style: 'display:flex;flex-direction:column;gap:18px' }, summary, orders), pending && !d.owned ? waiting(d, L) : right));
}

/** After a payment is sent: where it stands, and the videos that are already open. */
function waiting(d, L) {
  return el('div', { class: 'buy-card buy-wait' },
    el('ol', { class: 'buy-steps' }, ...L.steps.map((t, i) => el('li', { class: i === 0 ? 'done' : i === 1 ? 'now' : '' }, el('span', { class: 'n', 'aria-hidden': 'true', text: i === 0 ? '✓' : String(i + 1) }), el('span', { text: t })))),
    el('p', { class: 'buy-ok', text: L.sent }),
    d.previewVideos ? el('div', { class: 'buy-open' }, el('p', { text: L.openNow(num(d.previewVideos)) }), el('a', { class: 'btn primary', href: `/watch.html?course=${encodeURIComponent(d.course.id)}`, text: L.watchNow })) : null,
    d.support ? el('p', { class: 'buy-help' }, `${L.help} `, el('a', { href: d.support, target: '_blank', rel: 'noopener', text: d.support.replace(/^https?:\/\//, '') })) : null);
}

async function load() {
  try {
    d = await api('GET', `/api/buy/${encodeURIComponent(courseId)}?lang=${getLang()}`);
    // A friend's invite link: try its code once, quietly (it only applies to a first purchase).
    const invite = savedInvite();
    if (invite && !state.quote && !state.coupon && d.signedIn && !d.owned && d.course.couponsAllowed && !d.orders.some((o) => o.status === 'pending')) {
      const q = await api('POST', `/api/buy/${encodeURIComponent(courseId)}/quote`, { coupon: invite }).catch(() => null);
      if (q?.coupon?.ok) { state.coupon = invite; state.quote = q; }
    }
    render();
  } catch (e) {
    main.replaceChildren(el('div', { class: 'card empty' }, el('h2', { text: e.message }), el('a', { class: 'btn secondary', href: '/courses.html', text: 'Courses' })));
  }
}
mountNav('paid', load);
load();
