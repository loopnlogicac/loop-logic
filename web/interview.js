// ML interview and exam practice: practise by topic with instant feedback, take a timed
// 20-question mock exam, and rehearse "explain it" answers against a model answer.
import { api, getLang, applyI18n, mountNav, el, num, errorBox, toast, currentUser, showSignIn } from './common.js';

const T = {
  en: {
    tagline: 'Learn with purpose', foot: 'Loop & Logic · answers come only from reviewed notes and approved websites',
    h1: 'ML interview and exam practice', lead: (n, m, o) => `${n} questions in English and Bangla: ${m} multiple-choice questions checked instantly, and ${o} “explain it” questions with model answers. Practise by topic, then take a timed mock exam.`,
    tabs: { practice: 'Practise by topic', mock: 'Mock exam', explain: 'Explain it' },
    locked: (n) => `You can try ${n} free questions. The Project Lab and Interview Pass opens the full bank and the mock exam.`, unlock: 'Unlock everything', signIn: 'Sign in to save your progress',
    all: 'All topics', progress: (a, c) => `${a} answered · ${c} correct`, q: (i, n) => `Question ${i} of ${n}`, check: 'Check answer', next: 'Next question', prev: 'Previous',
    right: 'Correct.', wrong: 'Not quite.', free: 'Free', core: 'Core', intermediate: 'Intermediate', none: 'No questions here yet.', done: 'You have gone through every question in this topic.', again: 'Start again',
    mockH: 'Timed mock exam', mockP: (n, m) => `${n} random multiple-choice questions from every topic, ${m} minutes. Answers are shown at the end, like a real exam.`, start: 'Start the mock exam', submit: 'Submit answers', left: 'left', score: (s, n, p) => `You scored ${s} of ${n} (${p}%).`, byTopic: 'By topic', review: 'Review your answers', yours: 'Your answer', correct: 'Correct answer', skipped: 'Not answered', past: 'Your recent mock exams', retake: 'Take another mock exam', confirmSubmit: 'Some questions are not answered. Submit anyway?',
    explainH: 'Say your answer out loud or write it down, then compare it with the model answer.', reveal: 'Show the model answer', points: 'What an interviewer listens for', rehearsed: 'Rehearsed',
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', foot: 'লুপ অ্যান্ড লজিক · উত্তর আসে শুধু পর্যালোচিত নোট আর অনুমোদিত ওয়েবসাইট থেকে',
    h1: 'এমএল ইন্টারভিউ ও পরীক্ষার প্র্যাকটিস', lead: (n, m, o) => `বাংলা ও ইংরেজিতে ${n}টি প্রশ্ন: সঙ্গে সঙ্গে যাচাই হওয়া ${m}টি বহুনির্বাচনী প্রশ্ন, আর মডেল উত্তরসহ ${o}টি “ব্যাখ্যা করো” প্রশ্ন। টপিক ধরে প্র্যাকটিস করো, তারপর সময় ধরে মক পরীক্ষা দাও।`,
    tabs: { practice: 'টপিক ধরে প্র্যাকটিস', mock: 'মক পরীক্ষা', explain: 'ব্যাখ্যা করো' },
    locked: (n) => `${n}টি প্রশ্ন ফ্রিতে চেষ্টা করতে পারো। প্রজেক্ট ল্যাব ও ইন্টারভিউ পাস নিলে পুরো প্রশ্নব্যাংক আর মক পরীক্ষা খুলে যাবে।`, unlock: 'সব খুলে নাও', signIn: 'অগ্রগতি সেভ করতে সাইন ইন করো',
    all: 'সব টপিক', progress: (a, c) => `${a}টির উত্তর · ${c}টি সঠিক`, q: (i, n) => `প্রশ্ন ${i} / ${n}`, check: 'উত্তর যাচাই করো', next: 'পরের প্রশ্ন', prev: 'আগের',
    right: 'সঠিক।', wrong: 'হয়নি।', free: 'ফ্রি', core: 'মূল', intermediate: 'মাঝারি', none: 'এখানে এখনো প্রশ্ন নেই।', done: 'এই টপিকের সব প্রশ্ন শেষ করেছ।', again: 'আবার শুরু করো',
    mockH: 'সময় ধরে মক পরীক্ষা', mockP: (n, m) => `সব টপিক থেকে এলোমেলো ${n}টি বহুনির্বাচনী প্রশ্ন, ${m} মিনিট। আসল পরীক্ষার মতো উত্তর দেখাবে শেষে।`, start: 'মক পরীক্ষা শুরু করো', submit: 'উত্তর জমা দাও', left: 'বাকি', score: (s, n, p) => `তুমি ${n}টির মধ্যে ${s}টি পেয়েছ (${p}%)।`, byTopic: 'টপিক অনুযায়ী', review: 'তোমার উত্তর দেখো', yours: 'তোমার উত্তর', correct: 'সঠিক উত্তর', skipped: 'উত্তর দেওয়া হয়নি', past: 'সাম্প্রতিক মক পরীক্ষা', retake: 'আরেকটি মক পরীক্ষা দাও', confirmSubmit: 'কিছু প্রশ্নের উত্তর দেওয়া হয়নি। তবুও জমা দেবে?',
    explainH: 'উত্তরটি জোরে বলো বা লিখে ফেলো, তারপর মডেল উত্তরের সাথে মিলিয়ে দেখো।', reveal: 'মডেল উত্তর দেখাও', points: 'ইন্টারভিউয়ার যা শুনতে চান', rehearsed: 'অনুশীলন হয়েছে',
  },
};
const t = () => T[getLang()];
const main = document.getElementById('main');
let data = null;
let tab = new URLSearchParams(location.search).get('tab') ?? 'practice';
let topic = 'all';
let index = 0;
let mockRun = null; // { ids, answers, startedAt, timer }

const LETTERS = ['A', 'B', 'C', 'D'];
const levelChip = (q, L) => el('span', { class: `tag${q.free ? ' live' : ''}`, text: q.free ? L.free : L[q.level] });

function header(L) {
  const c = data.counts;
  const nodes = [el('div', { class: 'page-head' }, el('h1', { text: L.h1 }), el('p', { text: L.lead(num(c.total), num(c.mcq), num(c.open)) }))];
  if (!data.access.full) {
    nodes.push(el('div', { class: 'iv-lock' }, el('p', { text: L.locked(num(c.free)) }),
      data.access.unlock ? el('a', { class: 'btn primary small', href: `/course.html?id=${encodeURIComponent(data.access.unlock.id)}`, text: data.access.unlock.price ? `${L.unlock} · ৳ ${num(data.access.unlock.price)}` : L.unlock }) : null));
  }
  if (!currentUser()) nodes.push(el('p', { class: 'small muted' }, el('button', { class: 'linkish', type: 'button', text: L.signIn, onclick: () => showSignIn() })));
  const tabs = el('div', { class: 'iv-tabs', role: 'tablist' }, ...Object.entries(L.tabs).map(([id, label]) =>
    el('button', { type: 'button', role: 'tab', 'aria-selected': String(id === tab), text: label, onclick: () => { tab = id; index = 0; history.replaceState(null, '', `?tab=${id}`); render(); } })));
  nodes.push(tabs);
  return nodes;
}

function topicChips(L, kind) {
  const counts = (id) => data.questions.filter((q) => q.kind === kind && (id === 'all' || q.topic === id)).length;
  return el('div', { class: 'iv-topics' },
    el('button', { type: 'button', class: `chip${topic === 'all' ? ' on' : ''}`, 'aria-pressed': String(topic === 'all'), text: `${L.all} · ${num(counts('all'))}`, onclick: () => { topic = 'all'; index = 0; render(); } }),
    ...data.topics.map((tp) => {
      const n = counts(tp.id);
      return el('button', { type: 'button', class: `chip${topic === tp.id ? ' on' : ''}`, 'aria-pressed': String(topic === tp.id), disabled: n ? null : true, text: `${tp.name} · ${num(n)}`, onclick: () => { topic = tp.id; index = 0; render(); } });
    }));
}

function practice(L) {
  const list = data.questions.filter((q) => q.kind === 'mcq' && (topic === 'all' || q.topic === topic));
  const box = el('section', { class: 'card iv-card' });
  const stats = el('p', { class: 'small muted', text: L.progress(num(data.progress.answered), num(data.progress.correct)) });
  if (!list.length) { box.append(el('p', { text: L.none })); return [topicChips(L, 'mcq'), stats, box]; }
  if (index >= list.length) {
    box.append(el('p', { text: L.done }), el('button', { class: 'btn secondary', type: 'button', text: L.again, onclick: () => { index = 0; render(); } }));
    return [topicChips(L, 'mcq'), stats, box];
  }
  const q = list[index];
  let choice = null;
  const opts = el('div', { class: 'iv-options', role: 'radiogroup', 'aria-label': q.prompt });
  const feedback = el('div', { class: 'iv-feedback', 'aria-live': 'polite' });
  const check = el('button', { class: 'btn primary', type: 'button', text: L.check, disabled: true });
  const next = el('button', { class: 'btn secondary', type: 'button', text: L.next, onclick: () => { index++; render(); } });
  q.options.forEach((o, i) => {
    const b = el('button', { type: 'button', role: 'radio', 'aria-checked': 'false', class: 'iv-option' }, el('span', { class: 'iv-letter', text: LETTERS[i] }), el('span', { text: o }));
    b.onclick = () => { if (check.dataset.done) return; choice = i; for (const x of opts.children) x.setAttribute('aria-checked', 'false'); b.setAttribute('aria-checked', 'true'); check.disabled = false; };
    opts.append(b);
  });
  check.onclick = async () => {
    check.disabled = true;
    try {
      const r = await api('POST', '/api/interview/check', { id: q.id, choice, lang: getLang() });
      check.dataset.done = '1';
      [...opts.children].forEach((b, i) => { b.disabled = true; if (i === r.answer) b.classList.add('right'); else if (i === choice) b.classList.add('wrong'); });
      feedback.replaceChildren(el('p', { class: r.correct ? 'ok' : 'bad' }, el('strong', { text: r.correct ? L.right : L.wrong }), ' ', r.explanation));
      data.progress.answered++; if (r.correct) data.progress.correct++;
      stats.textContent = L.progress(num(data.progress.answered), num(data.progress.correct));
      next.focus();
    } catch (e) { check.disabled = false; toast(e.message); }
  };
  box.append(
    el('div', { class: 'iv-meta' }, el('span', { class: 'small muted', text: L.q(num(index + 1), num(list.length)) }), levelChip(q, L)),
    el('h2', { class: 'iv-prompt', text: q.prompt }), opts, feedback,
    el('div', { class: 'iv-actions' }, index > 0 ? el('button', { class: 'btn ghost', type: 'button', text: L.prev, onclick: () => { index--; render(); } }) : el('span'), check, next));
  return [topicChips(L, 'mcq'), stats, box];
}

function explain(L) {
  const list = data.questions.filter((q) => q.kind === 'open' && (topic === 'all' || q.topic === topic));
  const cards = list.map((q) => {
    const body = el('div', { class: 'iv-model' });
    const btn = el('button', { class: 'btn secondary small', type: 'button', text: L.reveal });
    btn.onclick = async () => {
      btn.disabled = true;
      try {
        const a = await api('GET', `/api/interview/answer/${encodeURIComponent(q.id)}?lang=${getLang()}`);
        btn.remove();
        body.append(el('p', { text: a.modelAnswer }), el('h4', { text: L.points }), el('ul', {}, ...a.points.map((p) => el('li', { text: p }))));
      } catch (e) { btn.disabled = false; toast(e.message); }
    };
    return el('article', { class: 'card iv-open' }, el('div', { class: 'iv-meta' }, el('span', { class: 'small muted', text: data.topics.find((x) => x.id === q.topic)?.name ?? '' }), levelChip(q, L)), el('h3', { text: q.prompt }), btn, body);
  });
  return [topicChips(L, 'open'), el('p', { class: 'muted', text: L.explainH }), ...(cards.length ? cards : [el('p', { text: L.none })])];
}

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function mock(L) {
  const m = data.mock;
  if (!mockRun) {
    const past = data.progress.mocks.length
      ? el('div', {}, el('h3', { text: L.past }), el('ul', { class: 'iv-past' }, ...data.progress.mocks.slice().reverse().map((x) => el('li', { text: `${new Date(x.at).toLocaleDateString(getLang() === 'bn' ? 'bn-BD' : 'en-GB')} · ${num(x.score)}/${num(x.total)}` }))))
      : null;
    return [el('section', { class: 'card iv-card' }, el('h2', { text: L.mockH }), el('p', { text: L.mockP(num(m.size), num(m.seconds / 60)) }),
      m.available ? el('button', { class: 'btn primary', type: 'button', text: L.start, onclick: startMock }) : el('p', { class: 'iv-lock', text: L.locked(num(data.counts.free)) }), past)];
  }
  if (mockRun.result) return mockResult(L, mockRun.result);
  const qs = mockRun.ids.map((id) => data.questions.find((q) => q.id === id));
  const timer = el('span', { class: 'iv-timer', role: 'timer', 'aria-live': 'off' });
  const tick = () => {
    const left = Math.max(0, m.seconds - Math.round((Date.now() - mockRun.startedAt) / 1000));
    timer.textContent = `${num(Math.floor(left / 60))}:${String(left % 60).padStart(2, '0')} ${L.left}`;
    if (left === 0) submitMock(true);
  };
  clearInterval(mockRun.timer); mockRun.timer = setInterval(tick, 1000); tick();
  const items = qs.map((q, n) => el('fieldset', { class: 'card iv-mock-q' },
    el('legend', { text: `${num(n + 1)}. ${q.prompt}` }),
    ...q.options.map((o, i) => el('label', { class: 'iv-radio' },
      el('input', { type: 'radio', name: q.id, value: String(i), checked: mockRun.answers[q.id] === i ? true : null, onchange: () => { mockRun.answers[q.id] = i; } }), el('span', { text: `${LETTERS[i]}. ${o}` })))));
  return [el('div', { class: 'iv-mock-bar' }, el('strong', { text: L.mockH }), timer), ...items,
    el('div', { class: 'iv-actions' }, el('button', { class: 'btn primary', type: 'button', text: L.submit, onclick: () => submitMock(false) }))];
}

function startMock() {
  const pool = shuffle(data.questions.filter((q) => q.kind === 'mcq').map((q) => q.id));
  mockRun = { ids: pool.slice(0, data.mock.size), answers: {}, startedAt: Date.now(), timer: null };
  render(); window.scrollTo({ top: 0 });
}

async function submitMock(timeUp) {
  const L = t();
  if (!mockRun || mockRun.sending) return;
  if (!timeUp && Object.keys(mockRun.answers).length < mockRun.ids.length && !confirm(L.confirmSubmit)) return;
  mockRun.sending = true; clearInterval(mockRun.timer);
  try {
    mockRun.result = await api('POST', '/api/interview/mock', { ids: mockRun.ids, answers: mockRun.answers, seconds: Math.round((Date.now() - mockRun.startedAt) / 1000), lang: getLang() });
    data.progress.mocks.push({ at: new Date().toISOString(), score: mockRun.result.score, total: mockRun.result.total });
    render(); window.scrollTo({ top: 0 });
  } catch (e) { mockRun.sending = false; toast(e.message); }
}

function mockResult(L, r) {
  const qs = new Map(data.questions.map((q) => [q.id, q]));
  return [
    el('section', { class: 'card iv-card' }, el('h2', { text: L.score(num(r.score), num(r.total), num(r.percent)) }),
      el('h3', { text: L.byTopic }), el('ul', { class: 'iv-bytopic' }, ...r.byTopic.map((b) => el('li', {}, el('span', { text: b.name }), el('strong', { text: `${num(b.correct)}/${num(b.total)}` })))),
      el('button', { class: 'btn primary', type: 'button', text: L.retake, onclick: () => { mockRun = null; render(); } })),
    el('h3', { text: L.review }),
    ...r.results.map((x, n) => {
      const q = qs.get(x.id);
      return el('article', { class: `card iv-review ${x.correct ? 'ok' : 'bad'}` },
        el('p', { class: 'iv-prompt-sm' }, el('strong', { text: `${num(n + 1)}. ` }), q.prompt),
        el('p', { class: 'small' }, `${L.yours}: `, el('strong', { text: x.choice >= 0 ? `${LETTERS[x.choice]}. ${q.options[x.choice]}` : L.skipped })),
        x.correct ? null : el('p', { class: 'small' }, `${L.correct}: `, el('strong', { text: `${LETTERS[x.answer]}. ${q.options[x.answer]}` })),
        el('p', { class: 'small muted', text: x.explanation }));
    }),
  ];
}

function render() {
  const L = t();
  applyI18n(L);
  const body = tab === 'mock' ? mock(L) : tab === 'explain' ? explain(L) : practice(L);
  main.replaceChildren(...header(L), ...body);
}

async function load() {
  try {
    data = await api('GET', `/api/interview?lang=${getLang()}`);
    if (mockRun && !mockRun.result) { clearInterval(mockRun.timer); mockRun = null; } // a language switch restarts an unfinished mock
    render();
  } catch (e) { errorBox(main, e.message, load); }
}

window.addEventListener('ll-auth', () => load());
mountNav('interview', load);
applyI18n(t());
load();
