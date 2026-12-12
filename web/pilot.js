// Online learning study (pilot/README.md, online mode): consent → pre-test → study week → post-test.
import { api, getLang, setLang, applyI18n, mountNav, el, ensureSignedIn, toast, signInGate, errorBox } from './common.js';

const T = {
  en: {
    tagline: 'Learn with purpose', foot: 'Loop & Logic · learning study',
    title: 'Learning study: evaluating classifiers',
    closed: 'The study is not taking new participants right now. Thank you for your interest.',
    intro: 'Help us find out whether lessons that adapt to each student help them learn more. It takes about two hours over one week.',
    steps: ['A 10-question quiz now (about 15 minutes, no help, no notes).', 'Study four short topics on this site, about 3 times for 30 minutes, over the next days.', 'A second 10-question quiz after the study days.'],
    info: [
      'You are placed in one of two groups by chance. Both groups use the same lessons; in one, lessons and suggestions adapt to you, in the other you see the standard version. You learn which group you were in at the end.',
      'We keep your quiz scores and what you do on the site, under a study code (for example P014). Results are published only as group averages. Nothing is shared with your teachers or institution, and nothing is sold.',
      'Taking part is voluntary. You can leave at any time from this page, and your study scores are deleted.',
    ],
    adult: 'I am 18 or older.', agree: 'I have read this and agree to take part.', join: 'Join the study',
    pre: 'Quiz 1 of 2', post: 'Quiz 2 of 2', quizHint: 'Answer every question on your own, without notes or AI. There is no penalty for wrong answers.',
    submit: 'Submit answers', answerAll: 'Please answer every question.',
    study: 'You are in. Your study code:', studyHint: 'Over the next days, study these topics on this site (about 3 sessions of 30 minutes). Try the practice task too.',
    practice: 'Practice: judge the AI coworker', postOpens: (d) => `Quiz 2 opens on ${d}. Come back to this page then.`,
    done: (p, q, m) => `Thank you! You scored ${p}/${m} on quiz 1 and ${q}/${m} on quiz 2.`, group: (a) => (a === 'adaptive' ? 'You were in the adaptive group: lessons and suggestions adapted to you.' : 'You were in the standard group: you saw the standard lessons. Personalisation is now on for you again.'), leave: 'Leave the study', leaveSure: 'Click again to leave and delete your study scores', left: 'You have left the study. Your study scores were deleted.',
    signIn: 'Sign in to join the study',
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', foot: 'লুপ অ্যান্ড লজিক · শেখার গবেষণা',
    title: 'শেখার গবেষণা: ক্লাসিফায়ার মূল্যায়ন',
    closed: 'এখন গবেষণায় নতুন অংশগ্রহণকারী নেওয়া হচ্ছে না। আগ্রহের জন্য ধন্যবাদ।',
    intro: 'প্রত্যেক শিক্ষার্থীর মতো করে সাজানো পাঠ বেশি শেখায় কি না, তা জানতে আমাদের সাহায্য করো। এক সপ্তাহে মোট প্রায় দুই ঘণ্টা লাগবে।',
    steps: ['এখন ১০ প্রশ্নের একটি কুইজ (প্রায় ১৫ মিনিট, কোনো সাহায্য বা নোট ছাড়া)।', 'পরের কয়েক দিনে এই সাইটে চারটি ছোট টপিক পড়ো, প্রায় তিনবার, প্রতিবার ৩০ মিনিট।', 'পড়ার দিনগুলো শেষে আরেকটি ১০ প্রশ্নের কুইজ।'],
    info: [
      'লটারির মতো করে তোমাকে দুটি দলের একটিতে রাখা হবে। দুই দলই একই পাঠ পড়বে; একটিতে পাঠ আর পরামর্শ তোমার মতো করে সাজানো হয়, অন্যটিতে সাধারণ সংস্করণ। শেষে জানানো হবে তুমি কোন দলে ছিলে।',
      'আমরা একটি কোডে (যেমন P014) তোমার কুইজের নম্বর আর সাইটে তুমি কী করেছ তা রাখি। ফলাফল শুধু দলের গড় হিসেবে প্রকাশ হবে। তোমার শিক্ষক বা প্রতিষ্ঠানকে কিছু দেওয়া হবে না, কিছু বিক্রিও হবে না।',
      'অংশ নেওয়া স্বেচ্ছায়। যেকোনো সময় এই পাতা থেকে বেরিয়ে যেতে পারো, তখন তোমার গবেষণার নম্বর মুছে যাবে।',
    ],
    adult: 'আমার বয়স ১৮ বা বেশি।', agree: 'আমি পড়েছি এবং অংশ নিতে রাজি।', join: 'গবেষণায় যোগ দাও',
    pre: 'কুইজ ১/২', post: 'কুইজ ২/২', quizHint: 'নোট বা AI ছাড়া নিজে প্রতিটি প্রশ্নের উত্তর দাও। ভুল উত্তরে নম্বর কাটা নেই।',
    submit: 'উত্তর জমা দাও', answerAll: 'প্রতিটি প্রশ্নের উত্তর দাও।',
    study: 'তুমি যোগ দিয়েছ। তোমার গবেষণা কোড:', studyHint: 'পরের কয়েক দিনে এই সাইটে টপিকগুলো পড়ো (প্রায় তিনবার, ৩০ মিনিট করে)। অনুশীলনের কাজটিও করে দেখো।',
    practice: 'অনুশীলন: AI সহকর্মীর পরামর্শ যাচাই', postOpens: (d) => `কুইজ ২ খুলবে ${d} তারিখে। তখন এই পাতায় ফিরে এসো।`,
    done: (p, q, m) => `ধন্যবাদ! কুইজ ১-এ তোমার নম্বর ${p}/${m}, কুইজ ২-এ ${q}/${m}।`, group: (a) => (a === 'adaptive' ? 'তুমি অ্যাডাপটিভ দলে ছিলে: পাঠ আর পরামর্শ তোমার মতো করে সাজানো হয়েছিল।' : 'তুমি সাধারণ দলে ছিলে: তুমি সাধারণ পাঠ দেখেছ। এখন তোমার জন্য ব্যক্তিগতকরণ আবার চালু।'), leave: 'গবেষণা থেকে বেরিয়ে যাও', leaveSure: 'বেরিয়ে যেতে আর নম্বর মুছতে আবার ক্লিক করো', left: 'তুমি গবেষণা থেকে বেরিয়ে গেছ। তোমার গবেষণার নম্বর মুছে ফেলা হয়েছে।',
    signIn: 'গবেষণায় যোগ দিতে সাইন ইন করো',
  },
};
const TOPIC_TITLES = { 'ml-confusion-matrix': 'Confusion matrix', 'ml-precision-recall': 'Precision and recall', 'ml-roc-auc': 'ROC curve, AUC and the threshold', 'ml-evaluation-practice-sheet': 'Evaluation practice sheet' };
const t = () => T[getLang()];
const main = document.getElementById('main');

function quiz(items, label, path) {
  const L = t();
  const form = el('form', { class: 'stack', novalidate: true },
    el('h2', { text: label }), el('p', { class: 'muted small', text: L.quizHint }),
    ...items.map((q, qi) => el('fieldset', { class: 'quiz-q' }, el('legend', { text: `${q.n}. ${q.text}` }),
      ...q.options.map((o, oi) => el('label', { class: 'opt' }, el('input', { type: 'radio', name: `q${qi}`, value: String(oi), required: true }), o)))),
    el('button', { type: 'submit', class: 'btn primary', text: L.submit }));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const answers = items.map((_, qi) => { const c = form.querySelector(`input[name=q${qi}]:checked`); return c ? Number(c.value) : null; });
    if (answers.some((a) => a === null)) { toast(L.answerAll); return; }
    try { render(await api('POST', path, { answers, lang: getLang() })); window.scrollTo(0, 0); } catch (err) { toast(err.message); }
  });
  return form;
}

function leaveButton() {
  const L = t();
  // Two clicks, no browser dialog: the first asks, the second leaves.
  const b = el('button', { type: 'button', class: 'btn ghost', text: L.leave, onclick: async () => {
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = L.leaveSure; return; }
    render(await api('POST', '/api/pilot/withdraw', { lang: getLang() })); toast(L.left);
  } });
  return b;
}

function render(s) {
  const L = t();
  applyI18n(L);
  document.title = `${L.title} · Loop & Logic`;
  const card = el('section', { class: 'card' }, el('h1', { text: L.title }));
  if (s.step === 'closed') card.append(el('p', { text: L.closed }));
  if (s.step === 'consent') {
    const adult = el('input', { type: 'checkbox' }), agree = el('input', { type: 'checkbox' });
    card.append(el('p', { text: L.intro }), el('ol', {}, ...L.steps.map((x) => el('li', { text: x }))),
      ...L.info.map((x) => el('p', { class: 'small', text: x })),
      el('label', { class: 'toggle' }, adult, L.adult), el('label', { class: 'toggle' }, agree, L.agree),
      el('p', {}, el('button', { type: 'button', class: 'btn primary', text: L.join, onclick: async () => {
        try { render(await api('POST', '/api/pilot/enroll', { adult: adult.checked, agree: agree.checked, lang: getLang() })); } catch (e) { toast(e.message); }
      } })));
  }
  if (s.step === 'pre') card.append(quiz(s.items, L.pre, '/api/pilot/pre'));
  if (s.step === 'post') card.append(quiz(s.items, L.post, '/api/pilot/post'));
  if (s.step === 'study') {
    const date = new Date(s.postOpensAt).toLocaleString(getLang() === 'bn' ? 'bn-BD' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
    card.append(el('p', {}, L.study, ' ', el('b', { text: s.code })), el('p', { text: L.studyHint }),
      el('ul', {}, ...s.studyTopics.map((x) => el('li', {}, el('a', { href: `/learn.html?track=${x.track}&topic=${x.topic}`, text: TOPIC_TITLES[x.topic] ?? x.topic }))),
        el('li', {}, el('a', { href: '/practice.html', text: L.practice }))),
      el('p', { class: 'alert small', text: L.postOpens(date) }));
  }
  if (s.step === 'done') card.append(el('p', { text: L.done(s.pre, s.post, s.max) }), el('p', { text: L.group(s.arm) }), el('p', { class: 'muted small', text: `${s.code}` }));
  if (['pre', 'study', 'post'].includes(s.step)) card.append(el('p', { style: 'margin-top:16px' }, leaveButton()));
  main.replaceChildren(card);
}

async function load() {
  if (await signInGate(main, t().signIn)) return;
  try { render(await api('GET', `/api/pilot?lang=${getLang()}`)); } catch (e) { errorBox(main, e.message, load); }
}

window.addEventListener('ll-auth', () => load());
await ensureSignedIn();
mountNav('pilot', load);
applyI18n(t());
load();
