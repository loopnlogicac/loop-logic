// Personalization demo: one lesson that changes while the visitor reads it, and the same
// lesson for three example students. The server replays the actions and works out the page
// (src/app/personalization-demo.ts); this file only shows the result.
import { api, getLang, applyI18n, mountNav, el, errorBox, digits } from './common.js';

const T = {
  en: {
    tagline: 'Learn with purpose', foot: 'Loop & Logic · nothing you do on this page is saved',
    title: 'One lesson, made for each student',
    sub: 'Read, tap a word, ask for Bangla or answer a question. The lesson changes as you go, and it always tells you why.',
    who: 'Who is reading?', you: 'You', youAbout: 'Try it yourself', restart: 'Start again',
    hint: 'Tap any dotted word you don’t know. Each part of the lesson has its own level.',
    hintExample: (n) => `${n} is a made-up example student. This is the page our code gives them.`,
    level: (n, of) => `Level ${n} of ${of}`, simpler: 'Simpler', technical: 'More technical',
    hard: 'Too hard', easy: 'Too easy', bangla: 'Explain in Bangla', inBangla: 'This part in Bangla',
    link: 'From what you know: ', steps: 'Step by step', right: 'Right.', wrong: 'Not quite.',
    why: 'Why it looks like this', whyNone: 'You haven’t done anything yet, so every part starts at the standard version, level 4.',
    levels: 'Level for each part', mastery: (p) => `estimated mastery ${p}`, noAnswer: 'no answer yet',
    words: 'Words', wordsNone: 'Words you look up or use correctly appear here.', wordsHint: 'Wrong about a word? Tap to correct it.',
    known: 'Knows', learning: 'Still learning', seen: 'What the site noticed', seenNone: 'Nothing yet. Start reading.',
    did: { right: (x) => `Answered “${x}” correctly`, wrong: (x) => `Answered “${x}” wrongly`, lookup: (x) => `Looked up “${x}”`, bangla: (x) => `Asked for Bangla in “${x}”`, too_hard: (x) => `Said “${x}” is too hard`, too_easy: (x) => `Said “${x}” is too easy`, know: (x) => `Said they know “${x}”`, unknow: (x) => `Said they are still learning “${x}”` },
    next: 'Study next', open: 'Open the lesson',
    three: 'The same paragraph for three students',
    threeNote: 'Ayesha, Rafi and Nila are made-up examples, not study results. Only what they did is made up. Our code worked out their pages from it.',
    how: 'How it works: this is a preview of our next version. Clear rules choose the level, the explained words and the Bangla from what the reader does, and a statistical model (Bayesian Knowledge Tracing) estimates mastery from the answers. The text and the Bangla were written in advance, so this page makes no AI calls. Lessons on the site today adapt with three levels. Next, AI will predict what each student will find hard, on every lesson, and we will measure how often it is right.',
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', foot: 'লুপ অ্যান্ড লজিক · এই পাতায় তুমি যা করো তার কিছুই জমা থাকে না',
    title: 'একই পাঠ, প্রত্যেক শিক্ষার্থীর মতো করে',
    sub: 'পড়ো, কোনো শব্দে চাপ দাও, প্রশ্নের উত্তর দাও। সঙ্গে সঙ্গে পাঠ বদলায়, আর কেন বদলাল তা সবসময় জানায়।',
    who: 'কে পড়ছে?', you: 'তুমি', youAbout: 'নিজে করে দেখো', restart: 'আবার শুরু করো',
    hint: 'ডট দেওয়া কোনো শব্দ না জানলে তাতে চাপ দাও। পাঠের প্রতিটি অংশের আলাদা স্তর আছে। ব্র্যাকেটে বাংলা দেখতে ওপরের বোতাম দিয়ে ইংরেজি পাঠে যাও।',
    hintExample: (n) => `${n} একজন বানানো উদাহরণ শিক্ষার্থী। আমাদের কোড তাকে এই পাতাটি দেয়।`,
    level: (n, of) => `স্তর ${n} / ${of}`, simpler: 'সহজ', technical: 'কারিগরি',
    hard: 'বেশি কঠিন', easy: 'বেশি সহজ', bangla: '', inBangla: '',
    link: 'তোমার জানা থেকে: ', steps: 'ধাপে ধাপে', right: 'ঠিক।', wrong: 'ঠিক হয়নি।',
    why: 'পাতাটি এমন কেন', whyNone: 'তুমি এখনো কিছু করোনি, তাই প্রতিটি অংশ সাধারণ সংস্করণ, স্তর ৪ থেকে শুরু।',
    levels: 'প্রতিটি অংশের স্তর', mastery: (p) => `আনুমানিক দক্ষতা ${p}`, noAnswer: 'এখনো উত্তর নেই',
    words: 'শব্দ', wordsNone: 'যে শব্দের মানে দেখবে বা ঠিকভাবে ব্যবহার করবে, তা এখানে আসবে।', wordsHint: 'কোনো শব্দ ভুল জায়গায় আছে? চাপ দিয়ে ঠিক করো।',
    known: 'জানা', learning: 'এখনো শিখছে', seen: 'সাইট যা লক্ষ করেছে', seenNone: 'এখনো কিছু না। পড়া শুরু করো।',
    did: { right: (x) => `“${x}”: ঠিক উত্তর`, wrong: (x) => `“${x}”: ভুল উত্তর`, lookup: (x) => `“${x}” শব্দের মানে দেখা হয়েছে`, bangla: (x) => `“${x}” অংশে বাংলা চাওয়া হয়েছে`, too_hard: (x) => `“${x}” বেশি কঠিন বলা হয়েছে`, too_easy: (x) => `“${x}” বেশি সহজ বলা হয়েছে`, know: (x) => `“${x}” জানা বলা হয়েছে`, unknow: (x) => `“${x}” এখনো শেখা হচ্ছে বলা হয়েছে` },
    next: 'এরপর যা পড়বে', open: 'পাঠটি খোলো',
    three: 'একই অনুচ্ছেদ, তিনজন শিক্ষার্থী',
    threeNote: 'আয়েশা, রাফি আর নীলা বানানো উদাহরণ, কোনো গবেষণার ফল নয়। শুধু তারা কী করেছে সেটুকু বানানো। তা থেকে তাদের পাতা আমাদের কোডই তৈরি করেছে।',
    how: 'যেভাবে কাজ করে: এটি আমাদের পরের সংস্করণের নমুনা। পাঠক যা করে তা দেখে স্পষ্ট নিয়ম ঠিক করে কোন স্তর, কোন শব্দের ব্যাখ্যা আর কোথায় বাংলা দেখানো হবে; আর একটি পরিসংখ্যান মডেল (Bayesian Knowledge Tracing) উত্তর থেকে দক্ষতা অনুমান করে। সব লেখা আগে থেকে তৈরি, তাই এই পাতা কোনো এআই ব্যবহার করে না। সাইটের পাঠ এখন তিনটি স্তরে বদলায়। এরপর প্রতিটি পাঠে এআই অনুমান করবে কোন শিক্ষার্থীর কোথায় কঠিন লাগবে, আর সেই অনুমান কতবার ঠিক হয় তা আমরা মাপব।',
  },
};
const t = () => T[getLang() === 'bn' ? 'bn' : 'en'];
const main = document.getElementById('main');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STEP_MS = 1300;

let data = null; // the first view and the three students, step by step
let who = 'you';
let events = []; // the visitor's own actions
let mine = null; // the page those actions lead to
let view = null; // what is on screen
let playing = 0; // changes whenever another view takes over, so an old replay stops
let busy = false;

const student = () => data.students.find((s) => s.id === who);
const words = (idea) => idea.parts.map((p) => p.s).join('|');

/** Shows one student's steps one after another, so the audience sees each change happen. */
async function play(id) {
  who = id;
  const run = ++playing;
  const { steps } = student();
  view = calm ? steps.at(-1) : data.start;
  draw();
  if (calm) return;
  for (const step of steps) {
    await new Promise((r) => setTimeout(r, STEP_MS));
    if (run !== playing) return;
    const before = view;
    view = step;
    draw(before);
  }
}

function showMine() { who = 'you'; playing++; view = mine; draw(); }
function restart() { events = []; mine = data.start; showMine(); }

async function act(event) {
  if (busy || who !== 'you') return;
  busy = true;
  const before = view;
  try {
    mine = await api('POST', '/api/congress/try', { events: [...events, event], lang: getLang() });
    events = [...events, event];
    if (who === 'you') { view = mine; draw(before); }
  } catch (e) {
    document.getElementById('pd-error').textContent = e.message;
  } finally { busy = false; }
}

/** The paragraph: dotted words can be tapped; meanings and Bangla sit in brackets after them. */
function paragraph(idea, { changed = false, tap = false } = {}) {
  return el('p', { class: `pd-text${changed ? ' changed' : ''}` }, ...idea.parts.map((p) => {
    if (p.t === 'text') return p.s;
    if (p.t === 'meaning') return el('span', { class: 'pd-def', text: ` (${p.s})` });
    if (p.t === 'bangla') return el('span', { class: 'pd-def bn', lang: 'bn', text: ` (${p.s})` });
    return tap && !p.explained
      ? el('button', { type: 'button', class: 'pd-term', text: p.s, onclick: () => act({ type: 'lookup', idea: idea.id, term: p.term }) })
      : el('b', { text: p.s });
  }));
}

function meter(level) {
  return el('span', { class: 'pd-meter', 'aria-hidden': 'true' }, ...Array.from({ length: data.levels }, (_, i) => el('i', { class: i < level ? 'on' : '' })));
}

function question(idea) {
  const L = t();
  const a = idea.answered;
  return el('fieldset', { class: 'pd-quiz' }, el('legend', { text: idea.question }),
    el('div', { class: 'pd-opts' }, ...idea.options.map((o, i) => el('button', {
      type: 'button', text: o, disabled: Boolean(a) || who !== 'you',
      class: a && i === a.answer ? 'right' : a && i === a.choice ? 'wrong' : '',
      onclick: () => act({ type: 'answer', idea: idea.id, choice: i }),
    }))),
    a ? el('p', { class: 'pd-explain', text: `${a.correct ? L.right : L.wrong} ${a.explanation}` }) : null,
    idea.steps ? el('div', { class: 'pd-extra' }, el('b', { text: L.steps }), el('ol', {}, ...idea.steps.map((s) => el('li', { text: s })))) : null);
}

function part(idea, before) {
  const L = t();
  const old = before?.ideas.find((x) => x.id === idea.id);
  const ask = (text, event, disabled = false) => el('button', { type: 'button', class: 'chip', text, disabled, onclick: () => act({ ...event, idea: idea.id }) });
  return el('section', { class: 'pd-block', 'data-idea': idea.id },
    el('div', { class: 'pd-head' }, el('h3', { text: idea.title }), el('span', { class: 'pd-level' }, meter(idea.level), digits(L.level(idea.level, data.levels)))),
    idea.link ? el('p', { class: 'pd-link' }, el('b', { text: L.link }), idea.link) : null,
    paragraph(idea, { changed: Boolean(old) && words(old) !== words(idea), tap: who === 'you' }),
    idea.inBangla ? el('div', { class: 'pd-extra', lang: 'bn' }, el('b', { lang: 'en', text: L.inBangla }), el('p', { text: idea.inBangla })) : null,
    who === 'you' ? el('div', { class: 'pd-feel' },
      ask(L.hard, { type: 'feedback', value: 'too_hard' }, idea.level === 1), ask(L.easy, { type: 'feedback', value: 'too_easy' }, idea.level === data.levels),
      L.bangla ? ask(L.bangla, { type: 'bangla' }, Boolean(idea.inBangla)) : null) : null,
    question(idea));
}

function side(v) {
  const L = t();
  const kind = (e) => (e.type === 'answer' ? (e.value ? 'right' : 'wrong') : e.type === 'feedback' ? e.value : e.type === 'know' ? (e.value ? 'know' : 'unknow') : e.type);
  const chips = (state) => {
    const list = v.words.filter((w) => w.state === state);
    return list.length ? el('div', { class: 'pd-words' }, el('span', { class: 'small muted', text: L[state] }), ...list.map((w) => (who === 'you'
      ? el('button', { type: 'button', class: state, text: w.word, onclick: () => act({ type: 'know', term: w.term, value: state !== 'known' }) })
      : el('span', { class: state, text: w.word })))) : null;
  };
  return el('aside', { class: 'pd-side' },
    el('section', { class: 'card', 'aria-live': 'polite' }, el('h2', { text: L.why }),
      ...(v.reasons.length ? v.reasons.map((r, i) => el('p', { class: i ? 'pd-older' : 'pd-latest', text: r })) : [el('p', { class: 'muted', text: digits(L.whyNone) })])),
    el('section', { class: 'card' }, el('h2', { text: L.levels }),
      ...v.ideas.map((i) => el('div', { class: 'pd-idea' }, el('div', {}, el('span', { text: i.title }), el('b', { text: digits(i.level) })), meter(i.level),
        el('span', { class: 'small muted', text: i.pKnown === null ? L.noAnswer : digits(L.mastery(`${Math.round(i.pKnown * 100)}%`)) }))),
      el('div', { class: 'pd-ends small muted' }, el('span', { text: L.simpler }), el('span', { text: L.technical }))),
    el('section', { class: 'card' }, el('h2', { text: L.words }),
      v.words.length ? [chips('learning'), chips('known'), who === 'you' ? el('p', { class: 'small muted', text: L.wordsHint }) : null] : el('p', { class: 'muted', text: L.wordsNone })),
    el('section', { class: 'card' }, el('h2', { text: L.seen }),
      v.seen.length ? el('ul', { class: 'pd-seen' }, ...v.seen.map((e) => el('li', { class: e.moved.length ? 'moved' : '' }, L.did[kind(e)](e.about),
        e.moved.length ? el('b', { text: digits(e.moved.map((m) => `${m.title} ${m.from} → ${m.to}`).join(', ')) }) : null))) : el('p', { class: 'muted', text: L.seenNone })),
    v.next ? el('section', { class: 'card' }, el('h2', { text: `${L.next}: ${v.next.title}` }), el('p', { text: digits(v.next.reason) }),
      el('p', { style: 'margin-top:10px' }, el('a', { class: 'btn secondary small', href: v.next.href, text: L.open }))) : null);
}

function draw(before = null) {
  const L = t();
  const focus = document.activeElement?.closest?.('[data-who]')?.dataset.who;
  const people = [{ id: 'you', name: L.you, about: L.youAbout }, ...data.students];
  main.replaceChildren(
    el('div', { class: 'page-head' }, el('h1', { text: L.title }), el('p', { text: L.sub })),
    el('div', { class: 'pd-who', role: 'group', 'aria-label': L.who }, ...people.map((p) => el('button', { type: 'button', 'data-who': p.id, 'aria-pressed': String(p.id === who), onclick: () => (p.id === 'you' ? showMine() : play(p.id)) }, el('b', { text: p.name }), el('span', { text: p.about })))),
    el('div', { class: 'pd-grid' },
      el('article', { class: 'card pd-lesson' },
        el('div', { class: 'pd-head' }, el('h2', { text: data.title }), who === 'you' && events.length ? el('button', { type: 'button', class: 'btn ghost small pd-restart', text: L.restart, onclick: restart }) : null),
        el('p', { class: 'pd-hint', text: who === 'you' ? L.hint : L.hintExample(student().name) }),
        el('p', { id: 'pd-error', role: 'alert' }),
        ...view.ideas.map((i) => part(i, before))),
      side(view)),
    el('section', {}, el('h2', { text: L.three }), el('p', { class: 'muted', text: L.threeNote })),
    el('div', { class: 'pd-three' }, ...data.students.map((s) => {
      const last = s.steps.at(-1);
      return el('section', { class: 'card' }, el('h3', { text: s.name }), el('p', { class: 'muted small', text: s.about }),
        el('span', { class: 'pd-level' }, meter(last.ideas[0].level), digits(L.level(last.ideas[0].level, data.levels))), paragraph(last.ideas[0]));
    })),
    el('p', { class: 'pd-how', text: L.how }));
  if (focus) main.querySelector(`[data-who="${focus}"]`)?.focus({ preventScroll: true });
}

async function load() {
  try {
    const lang = getLang();
    data = await api('GET', `/api/congress?lang=${lang}`);
    mine = events.length ? await api('POST', '/api/congress/try', { events, lang }) : data.start;
    playing++;
    view = who === 'you' ? mine : student().steps.at(-1);
    applyI18n(t());
    document.title = `${t().title} · Loop & Logic`;
    draw();
  } catch (e) { errorBox(main, e.message, load); }
}

mountNav('', load);
load();
