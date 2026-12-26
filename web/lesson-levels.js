// The lesson with seven levels, inside the lesson reader: each part has its own level, words
// can be tapped for a meaning, and Bangla appears in brackets for students who ask for it.
// The server saves what the student does and works out the page (src/app/lesson-levels.ts).
import { api, getLang, el, digits } from './common.js';

const T = {
  en: {
    level: (n, of) => `Level ${n} of ${of}`, simpler: 'Simpler', technical: 'More technical',
    hint: 'This lesson changes as you read. Tap a dotted word you don’t know, ask for Bangla, or answer a question. Each part has its own level.',
    hard: 'Too hard', easy: 'Too easy', bangla: 'Explain in Bangla', inBangla: 'This part in Bangla',
    link: 'From what you know: ', steps: 'Step by step', right: 'Right.', wrong: 'Not quite.',
    why: 'Why it looks like this', whyNone: (n) => `You haven’t done anything here yet, so every part is at level ${n}.`,
    levels: 'Level for each part', mastery: (p) => `estimated mastery ${p}`, noAnswer: 'no answer yet',
    words: 'Your words', wordsNone: 'Words you look up or use correctly appear here.', wordsHint: 'Wrong about a word? Tap to correct it.', known: 'You know', learning: 'Still learning',
    next: 'Study next', open: 'Open the lesson', restart: 'Start again', restartNote: 'Clears the levels and words of this lesson. Your quiz results stay.',
    how: 'Fixed rules decide this from what you do in the lesson. No AI is used here. Your place is saved for next time.',
  },
  bn: {
    level: (n, of) => `স্তর ${n} / ${of}`, simpler: 'সহজ', technical: 'কারিগরি',
    hint: 'তুমি পড়ার সঙ্গে সঙ্গে এই পাঠ বদলায়। ডট দেওয়া কোনো শব্দ না জানলে চাপ দাও, অথবা প্রশ্নের উত্তর দাও। প্রতিটি অংশের আলাদা স্তর আছে।',
    hard: 'বেশি কঠিন', easy: 'বেশি সহজ', bangla: '', inBangla: '',
    link: 'তোমার জানা থেকে: ', steps: 'ধাপে ধাপে', right: 'ঠিক।', wrong: 'ঠিক হয়নি।',
    why: 'পাতাটি এমন কেন', whyNone: (n) => `তুমি এখানে এখনো কিছু করোনি, তাই প্রতিটি অংশ স্তর ${n}-এ আছে।`,
    levels: 'প্রতিটি অংশের স্তর', mastery: (p) => `আনুমানিক দক্ষতা ${p}`, noAnswer: 'এখনো উত্তর নেই',
    words: 'তোমার শব্দ', wordsNone: 'যে শব্দের মানে দেখবে বা ঠিকভাবে ব্যবহার করবে, তা এখানে আসবে।', wordsHint: 'কোনো শব্দ ভুল জায়গায় আছে? চাপ দিয়ে ঠিক করো।', known: 'জানা', learning: 'এখনো শিখছ',
    next: 'এরপর যা পড়বে', open: 'পাঠটি খোলো', restart: 'আবার শুরু করো', restartNote: 'এই পাঠের স্তর আর শব্দ মুছে যাবে। কুইজের ফল থাকবে।',
    how: 'তুমি পাঠে যা করো তা দেখে নির্দিষ্ট নিয়ম এগুলো ঠিক করে। এখানে কোনো এআই ব্যবহার হয় না। পরের বারের জন্য তোমার জায়গা জমা থাকে।',
  },
};
const t = () => T[getLang() === 'bn' ? 'bn' : 'en'];

export const hasLevels = (lessonId) => lessonId === 'stack-queue';
const path = (lessonId) => `/api/lesson-levels/${encodeURIComponent(lessonId)}`;
const words = (idea) => idea.parts.map((p) => p.s).join('|');

/**
 * Loads this student's version. Returns null when the page is not adapted for them.
 * `onChange` runs after every action, once the parts on the page have been redrawn.
 */
export async function openLevels(lessonId, onChange) {
  let view = await api('GET', `${path(lessonId)}?lang=${getLang()}`);
  if (!view.enabled) return null;
  let busy = false;
  const slots = new Map(); // block id → the part on the page
  const side = el('aside', { class: 'lv-side', 'aria-label': t().why });
  const error = el('p', { class: 'lv-error', role: 'alert' });

  async function send(request, where) {
    if (busy) return;
    busy = true;
    error.remove();
    const before = view;
    try {
      view = await request();
      for (const id of slots.keys()) fill(id, before);
      drawSide();
      onChange();
    } catch (e) { error.textContent = e.message; where?.append(error); } finally { busy = false; }
  }
  const act = (event) => send(() => api('POST', path(lessonId), { event, lang: getLang() }), slots.get(view.ideas.find((i) => i.id === event.idea)?.block) ?? side);

  const meter = (level) => el('span', { class: 'lv-meter', 'aria-hidden': 'true' }, ...Array.from({ length: view.levels }, (_, i) => el('i', { class: i < level ? 'on' : '' })));

  function paragraph(idea, changed) {
    return el('p', { class: `lv-text${changed ? ' changed' : ''}` }, ...idea.parts.map((p) => {
      if (p.t === 'text') return p.s;
      if (p.t === 'meaning') return el('span', { class: 'lv-def', text: ` (${p.s})` });
      if (p.t === 'bangla') return el('span', { class: 'lv-def bn', lang: 'bn', text: ` (${p.s})` });
      return p.explained ? el('b', { text: p.s }) : el('button', { type: 'button', class: 'lv-term', text: p.s, onclick: () => act({ type: 'lookup', idea: idea.id, term: p.term }) });
    }));
  }

  function question(idea) {
    const L = t();
    const a = idea.answered;
    return el('fieldset', { class: 'lv-quiz' }, el('legend', { text: idea.question }),
      el('div', { class: 'lv-opts' }, ...idea.options.map((o, i) => el('button', {
        type: 'button', text: o, disabled: Boolean(a), class: a && i === a.answer ? 'right' : a && i === a.choice ? 'wrong' : '', onclick: () => act({ type: 'answer', idea: idea.id, choice: i }),
      }))),
      a ? el('p', { class: 'lv-explain', text: `${a.correct ? L.right : L.wrong} ${a.explanation}` }) : null,
      idea.steps ? el('div', { class: 'lv-extra' }, el('b', { text: L.steps }), el('ol', {}, ...idea.steps.map((s) => el('li', { text: s })))) : null);
  }

  function fill(blockId, before) {
    const L = t();
    const idea = view.ideas.find((i) => i.block === blockId);
    const old = before?.ideas.find((i) => i.block === blockId);
    const ask = (text, event, disabled) => el('button', { type: 'button', class: 'chip', text, disabled, onclick: () => act({ ...event, idea: idea.id }) });
    slots.get(blockId).replaceChildren(...[
      el('div', { class: 'lv-head' }, el('h2', { text: idea.title }), el('span', { class: 'lv-level' }, meter(idea.level), digits(L.level(idea.level, view.levels)))),
      idea.link ? el('p', { class: 'lv-link' }, el('b', { text: L.link }), idea.link) : null,
      paragraph(idea, Boolean(old) && words(old) !== words(idea)),
      idea.inBangla ? el('div', { class: 'lv-extra', lang: 'bn' }, el('b', { lang: 'en', text: L.inBangla }), el('p', { text: idea.inBangla })) : null,
      el('div', { class: 'lv-feel' }, ask(L.hard, { type: 'feedback', value: 'too_hard' }, idea.level === 1), ask(L.easy, { type: 'feedback', value: 'too_easy' }, idea.level === view.levels),
        L.bangla ? ask(L.bangla, { type: 'bangla' }, Boolean(idea.inBangla)) : null),
      question(idea)].filter(Boolean));
  }

  function drawSide() {
    const L = t();
    const card = (title, ...body) => el('section', {}, el('h2', { text: title }), ...body);
    const chips = (state) => {
      const list = view.words.filter((w) => w.state === state);
      return list.length ? el('div', { class: 'lv-words' }, el('span', { class: 'small muted', text: L[state] }), ...list.map((w) => el('button', { type: 'button', class: state, text: w.word, onclick: () => act({ type: 'know', term: w.term, value: state !== 'known' }) }))) : null;
    };
    side.replaceChildren(...[
      card(L.why, el('div', { 'aria-live': 'polite' }, ...reasons().map((r, i) => el('p', { class: i ? 'lv-older' : 'lv-latest', text: r })))),
      card(L.levels, ...view.ideas.map((i) => el('div', { class: 'lv-idea' }, el('div', {}, el('span', { text: i.title }), el('b', { text: digits(i.level) })), meter(i.level),
        el('span', { class: 'small muted', text: i.pKnown === null ? L.noAnswer : digits(L.mastery(`${Math.round(i.pKnown * 100)}%`)) }))),
      el('div', { class: 'lv-ends small muted' }, el('span', { text: L.simpler }), el('span', { text: L.technical }))),
      card(L.words, ...(view.words.length ? [chips('learning'), chips('known'), el('p', { class: 'small muted', text: L.wordsHint })] : [el('p', { class: 'muted', text: L.wordsNone })])),
      view.next ? card(`${L.next}: ${view.next.title}`, el('p', { text: digits(view.next.reason) }), el('p', {}, el('a', { href: view.next.href, text: L.open }))) : null,
      el('p', { class: 'small muted', text: L.how }),
      view.seen.length ? el('p', { class: 'small muted' }, el('button', { type: 'button', class: 'linkish', text: L.restart, onclick: () => send(() => api('DELETE', `${path(lessonId)}?lang=${getLang()}`), side) }), ` ${L.restartNote}`) : null].filter(Boolean));
  }
  const reasons = () => (view.reasons.length ? view.reasons : [digits(t().whyNone(view.start))]);

  drawSide();
  return {
    side,
    reasons,
    hint: () => el('p', { class: 'lv-hint', text: t().hint }),
    has: (blockId) => view.ideas.some((i) => i.block === blockId),
    /** The words of one part as they stand now (for the help sidebar). */
    text: (blockId) => view.ideas.find((i) => i.block === blockId).parts.filter((p) => p.t === 'text' || p.t === 'word').map((p) => p.s).join(''),
    part(blockId) {
      const slot = el('div', { class: 'lv-part' });
      slots.set(blockId, slot);
      fill(blockId);
      return slot;
    },
  };
}
