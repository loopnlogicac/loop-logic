// Personalization demo: one lesson that changes while the visitor reads it, and the same
// lesson for three example students. The server replays the actions through the real
// lesson rules and learner model (src/app/personalization-demo.ts); this page only shows the result.
import { api, getLang, applyI18n, mountNav, el, errorBox, digits } from './common.js';

const T = {
  en: {
    tagline: 'Learn with purpose', foot: 'Loop & Logic · nothing you do on this page is saved',
    title: 'One lesson, made for each student',
    sub: 'Read, tap a word, answer a question. The lesson changes while you read, and it always tells you why.',
    who: 'Who is reading?', you: 'You', youAbout: 'Try it yourself', restart: 'Start again',
    levels: ['Simpler', 'Standard', 'Technical'],
    hint: 'Tap a dotted word if you don’t know it. Look up three and the lesson gets simpler. Three right answers in a row make it more technical.',
    hintExample: (n) => `${n} is a made-up example student. This is the page our code gives them.`,
    extra: 'Extra example: ', feel: 'This lesson is', hard: 'Too hard', easy: 'Too easy',
    why: 'Why this version?', whyNone: 'Nothing has triggered a change, so this is the standard version.',
    seen: 'What the site noticed', seenNone: 'Nothing yet. Start reading.',
    right: 'Answered correctly', wrong: 'Answered wrongly', looked: (w) => `Looked up “${w}”`, slow: (s) => `Spent ${s} seconds on one paragraph, over twice the expected time`,
    saidHard: 'Said it was too hard', saidEasy: 'Said it was too easy', down: 'lesson made simpler', up: 'lesson made more technical',
    mastery: 'Estimated mastery', masteryNone: 'Answer a question to see an estimate.', notYet: 'no answer yet',
    nextQ: { easy: 'Next question: easy', medium: 'Next question: medium', hard: 'Next question: hard' },
    next: 'Study next', open: 'Open the lesson',
    three: 'The same paragraph for three students',
    threeNote: 'Ayesha, Rafi and Nila are made-up examples, not study results. Their pages, reasons and percentages are worked out by our real code from what each of them did.',
    how: 'How it works: clear rules choose the lesson version, and a statistical model (Bayesian Knowledge Tracing) estimates mastery from the answers. The model still uses standard starting values, not values fitted to our students. All three versions were written in advance, so the facts stay the same, and this page makes no AI calls. Student accounts use the same rules and model, and students can switch personalization off.',
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', foot: 'লুপ অ্যান্ড লজিক · এই পাতায় তুমি যা করো তার কিছুই জমা থাকে না',
    title: 'একই পাঠ, প্রত্যেক শিক্ষার্থীর মতো করে',
    sub: 'পড়ো, কোনো শব্দে চাপ দাও, প্রশ্নের উত্তর দাও। পড়তে পড়তেই পাঠ বদলায়, আর কেন বদলাল তা সবসময় জানায়।',
    who: 'কে পড়ছে?', you: 'তুমি', youAbout: 'নিজে করে দেখো', restart: 'আবার শুরু করো',
    levels: ['সহজ', 'সাধারণ', 'কারিগরি'],
    hint: 'ডট দেওয়া কোনো শব্দ না জানলে তাতে চাপ দাও। তিনটি শব্দের মানে দেখলে পাঠ সহজ হয়। পরপর তিনটি ঠিক উত্তর দিলে আরও কারিগরি হয়।',
    hintExample: (n) => `${n} একজন বানানো উদাহরণ শিক্ষার্থী। আমাদের কোড তাকে এই পাতাটি দেয়।`,
    extra: 'বাড়তি উদাহরণ: ', feel: 'এই পাঠ', hard: 'বেশি কঠিন', easy: 'বেশি সহজ',
    why: 'এই সংস্করণ কেন?', whyNone: 'বদলানোর মতো কিছু এখনো ঘটেনি, তাই এটি সাধারণ সংস্করণ।',
    seen: 'সাইট যা লক্ষ করেছে', seenNone: 'এখনো কিছু না। পড়া শুরু করো।',
    right: 'ঠিক উত্তর', wrong: 'ভুল উত্তর', looked: (w) => `“${w}” শব্দের মানে দেখা হয়েছে`, slow: (s) => `এক অনুচ্ছেদে ${s} সেকেন্ড, স্বাভাবিক সময়ের দ্বিগুণের বেশি`,
    saidHard: 'জানানো হয়েছে: বেশি কঠিন', saidEasy: 'জানানো হয়েছে: বেশি সহজ', down: 'পাঠ সহজ করা হলো', up: 'পাঠ আরও কারিগরি করা হলো',
    mastery: 'আনুমানিক দক্ষতা', masteryNone: 'অনুমান দেখতে একটি প্রশ্নের উত্তর দাও।', notYet: 'এখনো উত্তর নেই',
    nextQ: { easy: 'পরের প্রশ্ন: সহজ', medium: 'পরের প্রশ্ন: মাঝারি', hard: 'পরের প্রশ্ন: কঠিন' },
    next: 'এরপর যা পড়বে', open: 'পাঠটি খোলো',
    three: 'একই অনুচ্ছেদ, তিনজন শিক্ষার্থী',
    threeNote: 'আয়েশা, রাফি আর নীলা বানানো উদাহরণ, কোনো গবেষণার ফল নয়। তারা যা করেছে তা থেকে তাদের পাতা, কারণ আর শতাংশ আমাদের আসল কোডই হিসাব করেছে।',
    how: 'যেভাবে কাজ করে: স্পষ্ট নিয়ম পাঠের সংস্করণ বেছে নেয়, আর একটি পরিসংখ্যান মডেল (Bayesian Knowledge Tracing) উত্তর থেকে দক্ষতা অনুমান করে। মডেলটি এখনো সাধারণ শুরুর মান ব্যবহার করে, আমাদের শিক্ষার্থীদের তথ্যে মেলানো মান নয়। তিনটি সংস্করণই আগে থেকে লেখা, তাই তথ্য একই থাকে, আর এই পাতা কোনো এআই ব্যবহার করে না। শিক্ষার্থীদের অ্যাকাউন্টেও একই নিয়ম আর মডেল চলে, আর তারা চাইলে তা বন্ধ করতে পারে।',
  },
};
const t = () => T[getLang() === 'bn' ? 'bn' : 'en'];
const main = document.getElementById('main');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STEP_MS = 1100;

let data = null; // the first view and the three students, step by step
let who = 'you';
let events = []; // the visitor's own actions
let mine = null; // the page those actions lead to
let view = null; // what is on screen
let playing = 0; // changes whenever a new view takes over, so an old replay stops
let busy = false;

const student = () => data.students.find((s) => s.id === who);

/** Shows one student's steps one after another, so the audience sees the moment the lesson changes. */
async function play(id) {
  who = id;
  const run = ++playing;
  const steps = student().steps;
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
    const next = await api('POST', '/api/congress/try', { events: [...events, event], lang: getLang() });
    events = [...events, event];
    mine = next;
    if (who === 'you') { view = next; draw(before); }
  } catch (e) {
    document.getElementById('pd-error').textContent = e.message;
  } finally { busy = false; }
}

/** The paragraph with its key words: tap for the meaning, or the meaning in brackets once term help is on. */
function paragraph(b, v, before, tappable) {
  const p = el('p', { class: `pd-text${before && before.blocks.find((x) => x.id === b.id)?.text !== b.text ? ' changed' : ''}` });
  const opened = new Set(v.seen.filter((e) => e.type === 'lookup' && e.block === b.id).map((e) => e.term));
  const explained = new Set();
  let at = 0;
  for (const w of b.terms) {
    p.append(b.text.slice(at, w.at));
    at = w.at + w.match.length;
    const show = v.termHelp || opened.has(w.term);
    if (show || !tappable) p.append(el('b', { text: w.match }));
    else p.append(el('button', { type: 'button', class: 'pd-term', text: w.match, onclick: () => act({ type: 'lookup', block: b.id, term: w.term }) }));
    if (show && !explained.has(w.term)) { explained.add(w.term); p.append(' ', el('span', { class: 'pd-def', text: `(${w.definition.replace(/[.।]$/, '')})` })); }
  }
  p.append(b.text.slice(at));
  return p;
}

function question(b, v) {
  const L = t();
  const done = v.seen.find((e) => e.type === 'answer' && e.block === b.id);
  return el('fieldset', { class: 'pd-quiz' }, el('legend', { text: b.question }),
    el('div', { class: 'pd-opts' }, ...b.options.map((o, i) => el('button', {
      type: 'button', text: o, disabled: Boolean(done) || who !== 'you',
      class: done && i === done.answer ? 'right' : done && i === done.choice ? 'wrong' : '',
      onclick: () => act({ type: 'answer', block: b.id, choice: i }),
    }))),
    done ? el('p', { class: 'pd-explain', text: `${done.correct ? L.right : L.wrong}. ${done.explanation}` }) : null);
}

function side(v) {
  const L = t();
  const said = (e) => (e.type === 'answer' ? (e.correct ? L.right : L.wrong) : e.type === 'lookup' ? L.looked(e.word) : e.type === 'slow' ? L.slow(digits(e.seconds)) : e.value === 'too_hard' ? L.saidHard : L.saidEasy);
  return el('aside', { class: 'pd-side' },
    el('section', { class: 'card', 'aria-live': 'polite' }, el('h2', { text: L.why }),
      el('ol', { class: 'pd-steps' }, ...L.levels.map((x, i) => el('li', { 'aria-current': v.level === i + 1 ? 'step' : null, text: x }))),
      ...(v.reasons.length ? v.reasons.map((r) => el('p', { text: r })) : [el('p', { class: 'muted', text: L.whyNone })])),
    el('section', { class: 'card' }, el('h2', { text: L.seen }),
      v.seen.length ? el('ul', { class: 'pd-seen' }, ...v.seen.map((e) => el('li', { class: e.change ? 'moved' : '' }, said(e), e.change ? el('b', { text: ` → ${e.change < 0 ? L.down : L.up}` }) : null))) : el('p', { class: 'muted', text: L.seenNone })),
    el('section', { class: 'card' }, el('h2', { text: L.mastery }),
      v.mastery.some((m) => m.pKnown !== null) ? null : el('p', { class: 'muted', text: L.masteryNone }),
      ...(v.mastery.some((m) => m.pKnown !== null) ? v.mastery.map((m) => el('div', { class: 'pd-idea' },
        el('div', {}, el('span', { text: m.title }), el('b', { text: m.pKnown === null ? L.notYet : digits(`${Math.round(m.pKnown * 100)}%`) })),
        m.pKnown === null ? null : el('meter', { min: 0, max: 1, low: 0.4, high: 0.75, optimum: 1, value: m.pKnown, 'aria-label': m.title }),
        m.nextQuestion ? el('span', { class: 'muted small', text: L.nextQ[m.nextQuestion] }) : null)) : [])),
    v.next ? el('section', { class: 'card' }, el('h2', { text: `${L.next}: ${v.next.title}` }), el('p', { text: digits(v.next.reason) }),
      el('p', { style: 'margin-top:10px' }, el('a', { class: 'btn secondary small', href: v.next.href, text: L.open }))) : null);
}

function draw(before = null) {
  const L = t();
  const v = view;
  const people = [{ id: 'you', name: L.you, about: L.youAbout }, ...data.students];
  main.replaceChildren(
    el('div', { class: 'page-head' }, el('h1', { text: L.title }), el('p', { text: L.sub })),
    el('div', { class: 'pd-who', role: 'group', 'aria-label': L.who }, ...people.map((p) => el('button', { type: 'button', 'data-who': p.id, 'aria-pressed': String(p.id === who), onclick: () => (p.id === 'you' ? showMine() : play(p.id)) }, el('b', { text: p.name }), el('span', { text: p.about })))),
    el('div', { class: 'pd-grid' },
      el('article', { class: 'card pd-lesson' },
        el('div', { class: 'pd-head' }, el('h2', { text: data.title }), el('span', { class: 'pd-level', text: L.levels[v.level - 1] })),
        el('p', { class: 'pd-hint', text: who === 'you' ? L.hint : L.hintExample(student().name) }),
        ...v.blocks.map((b) => el('section', { class: 'pd-block' }, paragraph(b, v, before, who === 'you'),
          b.extraExample ? el('p', { class: 'pd-extra' }, el('b', { text: L.extra }), b.extraExample.replace(/^[^:]{0,30}:\s*/, '')) : null,
          question(b, v))),
        who === 'you' ? el('div', { class: 'pd-feel' }, el('span', { text: L.feel }),
          el('button', { type: 'button', class: 'chip', text: L.hard, disabled: v.level === 1, onclick: () => act({ type: 'feedback', value: 'too_hard' }) }),
          el('button', { type: 'button', class: 'chip', text: L.easy, disabled: v.level === 3, onclick: () => act({ type: 'feedback', value: 'too_easy' }) }),
          events.length ? el('button', { type: 'button', class: 'btn ghost small', text: L.restart, onclick: restart }) : null) : null,
        el('p', { id: 'pd-error', role: 'alert', class: 'small' })),
      side(v)),
    el('section', {}, el('h2', { text: L.three }), el('p', { class: 'muted', text: L.threeNote })),
    el('div', { class: 'pd-three' }, ...data.students.map((s) => {
      const last = s.steps.at(-1);
      return el('section', { class: 'card' }, el('span', { class: 'pd-level', text: L.levels[last.level - 1] }), el('h3', { text: s.name }), el('p', { class: 'muted small', text: s.about }),
        paragraph(last.blocks[0], last, null, false), el('p', { class: 'pd-why', text: last.reasons[0] ?? L.whyNone }));
    })),
    el('p', { class: 'pd-how', text: L.how }));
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
