// Seven-level personalization of the "stack-queue" lesson: the rules, used in two places.
//  - The real lesson (/lesson.html?id=stack-queue): each student's own actions are saved
//    and replayed here (src/app/lesson-levels.ts).
//  - The demo (/congress.html), made for the AI Builders Congress, 26 December 2026: no
//    account, and nothing is saved.
//
// Every other lesson has three levels per subject (src/reading/profile.ts).
// This one has seven levels, a separate level for each idea, a memory of which
// words the reader knows, Bangla in brackets for readers who ask for it, worked steps
// after a mistake, and explanations that start from something the reader already knows.
//
// Everything here is explicit rules over text written in advance (src/content/congress-lesson.ts);
// no AI is called. Mastery estimates come from the site's real learner model (BKT).
// The page is always worked out from the full list of actions.
//
// Ayesha, Rafi and Nila are made-up example students: only their actions are made up,
// their pages are computed here like anyone else's.

import { IDEAS, TERMS, type Idea, type IdeaId, type Level, type Term } from '../content/congress-lesson.ts';
import { getLesson } from '../content/lessons.ts';
import type { Bi } from '../content/pricing-pack.ts';
import type { KnowledgeService } from '../learner/knowledge-service.ts';
import { ConceptGraph, recommendNext, trace, type Observation } from '../learner/knowledge.ts';
import { quizOrder } from '../reading/service.ts';
import { AppError } from './service.ts';

type Lang = 'en' | 'bn';
export const LEVELS = 7;
const START: Level = 4; // the lesson's standard version
const MAX_EVENTS = 60; // one demo visit
export const MAX_SAVED = 300; // one student's saved actions
const AUTO_EXPLAIN = 2; // words explained unasked in one paragraph, so the text stays readable

const lesson = getLesson('stack-queue')!;
const quizOf = (i: Idea) => lesson.blocks.find((b) => b.id === i.block)!;
const orderOf = (i: Idea) => quizOrder(lesson.id, quizOf(i));
const GRAPH = new ConceptGraph(IDEAS.map((x, order) => ({ id: x.id, title: x.title, track: 'demo', prerequisites: [], order })));

export type DemoEvent =
  | { type: 'answer'; idea: IdeaId; choice: number }
  | { type: 'lookup'; idea: IdeaId; term: string }
  | { type: 'bangla'; idea: IdeaId }
  | { type: 'feedback'; idea: IdeaId; value: 'too_easy' | 'too_hard' }
  | { type: 'know'; term: string; value: boolean };

const bad = () => new AppError('bad_input', 400, 'That action is not part of this lesson.', undefined, 'এই কাজটি এই পাঠের অংশ নয়।');

function parse(raw: unknown, max = MAX_EVENTS): DemoEvent[] {
  if (!Array.isArray(raw) || raw.length > max) throw bad();
  const answered = new Set<IdeaId>();
  return raw.map((e): DemoEvent => {
    const term = TERMS.find((t) => t.id === e?.term)?.id;
    if (e?.type === 'know' && term && typeof e.value === 'boolean') return { type: 'know', term, value: e.value };
    const idea = IDEAS.find((i) => i.id === e?.idea);
    if (!idea) throw bad();
    if (e.type === 'bangla') return { type: 'bangla', idea: idea.id };
    if (e.type === 'lookup' && term) return { type: 'lookup', idea: idea.id, term };
    if (e.type === 'feedback' && (e.value === 'too_easy' || e.value === 'too_hard')) return { type: 'feedback', idea: idea.id, value: e.value };
    if (e.type === 'answer' && !answered.has(idea.id) && Number.isInteger(e.choice) && e.choice >= 0 && e.choice < orderOf(idea).length) {
      answered.add(idea.id);
      return { type: 'answer', idea: idea.id, choice: e.choice };
    }
    throw bad();
  });
}

// ── what the page knows about one reader ─────────────────────────────────

interface Reader {
  /** Where the lesson starts for this reader. */
  start: Level;
  /** Ideas the reader has acted on. The others start near these (see levelOf). */
  level: Map<IdeaId, Level>;
  helps: Map<IdeaId, number>;
  right: Set<IdeaId>;
  wrong: Set<IdeaId>;
  streak: number;
  words: Map<string, 'learning' | 'known'>;
  /** idea:term pairs looked up, so the meaning shows where it was asked for. */
  asked: Set<string>;
  bangla: number;
  reasons: Bi[];
}

const clamp = (n: number) => Math.min(LEVELS, Math.max(1, n)) as Level;
const title = (id: IdeaId) => IDEAS.find((i) => i.id === id)!.title;
const word = (id: string) => TERMS.find((t) => t.id === id)!.match;

/** An idea the reader has not touched starts between the reader's first level and the levels they have shown elsewhere. */
function levelOf(r: Reader, id: IdeaId): Level {
  const shown = r.level.get(id);
  if (shown) return shown;
  const all = [r.start, ...r.level.values()];
  const away = all.reduce((a, b) => a + b, 0) / all.length - r.start;
  return clamp(r.start + Math.sign(away) * Math.ceil(Math.abs(away) - 0.5)); // a half step is not enough to move
}

function apply(r: Reader, e: DemoEvent) {
  const why = (en: string, bn: string) => { r.reasons.push({ en, bn }); };
  if (e.type === 'know') {
    r.words.set(e.term, e.value ? 'known' : 'learning');
    const w = word(e.term);
    if (e.value) why(`You said you know “${w.en}”, so it is not explained any more.`, `তুমি বলেছ “${w.bn}” জানো, তাই এটি আর ব্যাখ্যা করা হচ্ছে না।`);
    else why(`You said you are still learning “${w.en}”, so it is explained again.`, `তুমি বলেছ “${w.bn}” এখনো শিখছ, তাই এটি আবার ব্যাখ্যা করা হচ্ছে।`);
    return;
  }
  const t = title(e.idea);
  const from = levelOf(r, e.idea);
  r.level.set(e.idea, from);
  const move = (by: number) => { r.level.set(e.idea, clamp(from + by)); return levelOf(r, e.idea) !== from; };
  /** Two requests for help in the same paragraph make it one step simpler. */
  const helped = () => {
    const n = (r.helps.get(e.idea) ?? 0) + 1;
    r.helps.set(e.idea, n);
    if (n % 2 === 0 && move(-1)) why(`You needed help twice with “${t.en}”, so that part is one step simpler.`, `“${t.bn}” অংশে দুবার সাহায্য লেগেছে, তাই অংশটি এক ধাপ সহজ করা হলো।`);
  };

  if (e.type === 'lookup') {
    const w = word(e.term);
    if (r.words.get(e.term) === 'known') why(`You looked up “${w.en}” again, so its meaning is back.`, `তুমি “${w.bn}” আবার দেখেছ, তাই এর মানে আবার দেখানো হচ্ছে।`);
    else why(`You looked up “${w.en}”, so it stays explained until you answer correctly.`, `তুমি “${w.bn}” দেখেছ, তাই ঠিক উত্তর না দেওয়া পর্যন্ত এর মানে দেখানো হবে।`);
    r.words.set(e.term, 'learning');
    r.asked.add(`${e.idea}:${e.term}`);
    helped();
  } else if (e.type === 'bangla') {
    r.bangla += 1;
    if (r.bangla === 1) why('You asked for Bangla, so the hardest phrases now have Bangla beside them. The lesson stays in English.', 'তুমি বাংলা চেয়েছ, তাই ইংরেজি পাঠে সবচেয়ে কঠিন অংশগুলোর পাশে বাংলা দেখানো হয়।');
    if (r.bangla === 3) why('You often ask for Bangla, so more phrases now have it.', 'তুমি প্রায়ই বাংলা চাও, তাই ইংরেজি পাঠে এখন আরও বেশি অংশে বাংলা দেখানো হয়।');
    helped();
  } else if (e.type === 'feedback') {
    if (e.value === 'too_hard' && move(-1)) why(`You said “${t.en}” was too hard, so that part is one step simpler.`, `তুমি বলেছ “${t.bn}” বেশি কঠিন, তাই অংশটি এক ধাপ সহজ করা হলো।`);
    if (e.value === 'too_easy' && move(1)) why(`You said “${t.en}” was too easy, so that part is one step more technical.`, `তুমি বলেছ “${t.bn}” বেশি সহজ, তাই অংশটি এক ধাপ কারিগরি করা হলো।`);
  } else {
    const idea = IDEAS.find((i) => i.id === e.idea)!;
    if (orderOf(idea)[e.choice] === quizOf(idea).quiz!.answer) {
      r.right.add(e.idea);
      r.streak += 1;
      for (const w of idea.core) r.words.set(w, 'known');
      if (move(1)) why(`You got “${t.en}” right, so that part is one step more technical and its basic words are no longer explained.`, `“${t.bn}” অংশের উত্তর ঠিক হয়েছে, তাই অংশটি এক ধাপ কারিগরি হলো আর এর মূল শব্দগুলো আর ব্যাখ্যা করা হচ্ছে না।`);
      else why(`You got “${t.en}” right, so its basic words are no longer explained.`, `“${t.bn}” অংশের উত্তর ঠিক হয়েছে, তাই এর মূল শব্দগুলো আর ব্যাখ্যা করা হচ্ছে না।`);
      if (r.streak === IDEAS.length) {
        for (const i of IDEAS) r.level.set(i.id, clamp(levelOf(r, i.id) + 1));
        why('Three right answers in a row, so every part goes up one more step.', 'পরপর তিনটি ঠিক উত্তর, তাই সব অংশ আরও এক ধাপ ওপরে উঠল।');
      }
    } else {
      r.wrong.add(e.idea);
      r.streak = 0;
      if (move(-1)) why(`“${t.en}” went wrong, so that part is one step simpler and shows the steps one by one.`, `“${t.bn}” অংশে ভুল হয়েছে, তাই অংশটি এক ধাপ সহজ হলো আর ধাপগুলো একে একে দেখানো হচ্ছে।`);
      else why(`“${t.en}” went wrong, so it now shows the steps one by one.`, `“${t.bn}” অংশে ভুল হয়েছে, তাই ধাপগুলো একে একে দেখানো হচ্ছে।`);
    }
  }
}

// ── one paragraph for one reader ─────────────────────────────────────────

export type Part = { t: 'text'; s: string } | { t: 'word'; s: string; term: string; explained: boolean } | { t: 'meaning'; s: string } | { t: 'bangla'; s: string };

/** Where a word stands in the text, as a whole word (Bangla word endings are never split). */
const find = (text: string, w: string) => new RegExp(`(?<![\\p{L}\\p{M}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{M}])`, 'iu').exec(text);

/** `shown` collects words already explained higher on the page: each is explained once, and wherever it was looked up. */
function parts(idea: Idea, level: Level, r: Reader, lang: Lang, shown: Set<string>): Part[] {
  const text = idea.text[level][lang];
  const words: { at: number; end: number; s: string; term: Term; explained: boolean }[] = [];
  // Longest first, so "call stack" is one word and not "stack".
  for (const term of [...TERMS].sort((a, b) => b.match[lang].length - a.match[lang].length)) {
    const m = find(text, term.match[lang]);
    if (m && !words.some((w) => m.index < w.end && m.index + m[0].length > w.at)) words.push({ at: m.index, end: m.index + m[0].length, s: m[0], term, explained: r.words.get(term.id) === 'learning' && (!shown.has(term.id) || r.asked.has(`${idea.id}:${term.id}`)) });
  }
  words.sort((a, b) => a.at - b.at);
  let auto = AUTO_EXPLAIN;
  for (const w of words) {
    const [lo, hi] = w.term.explain ?? [0, 0];
    if (!w.explained && auto > 0 && !r.words.has(w.term.id) && !shown.has(w.term.id) && level >= lo && level <= hi) { w.explained = true; auto -= 1; }
    if (w.explained) shown.add(w.term.id);
  }
  // Notes go after the word or phrase, and after a bracket that closes right behind it.
  const after = (end: number) => (text[end] === ')' ? end + 1 : end);
  let notes: { at: number; part: Part }[] = words.filter((w) => w.explained).map((w) => ({ at: after(w.end), part: { t: 'meaning', s: w.term.meaning[lang] } }));
  if (lang === 'en') {
    const count = r.bangla === 0 ? 0 : r.bangla < 3 ? 1 : 2;
    for (const h of idea.bangla[level].slice(0, count)) {
      const at = text.indexOf(h.phrase);
      if (at < 0 || (h.term && r.words.get(h.term) === 'known')) continue;
      const end = after(at + h.phrase.length);
      // A phrase that ends on an explained word gets one bracket, not two: the Bangla already covers the word.
      notes = [...notes.filter((n) => n.at !== end), { at: end, part: { t: 'bangla', s: h.bn } }];
    }
  }
  const out: Part[] = [];
  const cuts = [...new Set([0, text.length, ...words.flatMap((w) => [w.at, w.end]), ...notes.map((n) => n.at)])].sort((a, b) => a - b);
  cuts.forEach((at, i) => {
    for (const n of notes) if (n.at === at) out.push(n.part);
    const next = cuts[i + 1];
    if (next === undefined) return;
    const w = words.find((x) => x.at <= at && next <= x.end);
    out.push(w ? { t: 'word', s: text.slice(at, next), term: w.term.id, explained: w.explained } : { t: 'text', s: text.slice(at, next) });
  });
  return out;
}

// ── example students ─────────────────────────────────────────────────────

const answer = (id: IdeaId, right: boolean): DemoEvent => {
  const idea = IDEAS.find((i) => i.id === id)!;
  const at = orderOf(idea).indexOf(quizOf(idea).quiz!.answer);
  return { type: 'answer', idea: id, choice: right ? at : (at + 1) % orderOf(idea).length };
};
/** The same three students as in the Congress slides. */
const STUDENTS: { id: string; name: Bi; about: Bi; events: DemoEvent[] }[] = [
  {
    id: 'ayesha', name: { en: 'Ayesha', bn: 'আয়েশা' }, about: { en: 'Strong and fast', bn: 'ভালো পারে, দ্রুত পড়ে' },
    events: [answer('stack', true), answer('queue', true), answer('array', true)],
  },
  {
    id: 'rafi', name: { en: 'Rafi', bn: 'রাফি' }, about: { en: 'Good at stacks and queues, weak at arrays', bn: 'স্ট্যাক ও কিউ ভালো, অ্যারেতে দুর্বল' },
    events: [{ type: 'lookup', idea: 'stack', term: 'lifo' }, answer('stack', true), answer('queue', true), answer('array', false), { type: 'bangla', idea: 'array' }, { type: 'lookup', idea: 'array', term: 'underflow' }],
  },
  {
    id: 'nila', name: { en: 'Nila', bn: 'নীলা' }, about: { en: 'New to the topic, English is hard', bn: 'বিষয়টা নতুন, ইংরেজি কঠিন লাগে' },
    events: [{ type: 'lookup', idea: 'stack', term: 'stack' }, { type: 'bangla', idea: 'stack' }, answer('stack', false), { type: 'bangla', idea: 'queue' }, { type: 'bangla', idea: 'array' }, { type: 'lookup', idea: 'queue', term: 'queue' }],
  },
];

export class PersonalizationDemo {
  private readonly knowledge: KnowledgeService | null;
  private readonly opened = new Map<Lang, ReturnType<PersonalizationDemo['build']>>();
  constructor(knowledge: KnowledgeService | null = null) { this.knowledge = knowledge; }

  /** The first view, and every step of the three example students. The same for everyone, so it is built once. */
  open(lang: Lang) {
    if (!this.opened.has(lang)) this.opened.set(lang, this.build(lang));
    return this.opened.get(lang)!;
  }

  private build(lang: Lang) {
    return {
      title: lesson.title[lang],
      levels: LEVELS,
      start: this.page([], lang),
      students: STUDENTS.map((s) => ({ id: s.id, name: s.name[lang], about: s.about[lang], steps: s.events.map((_, i) => this.page(s.events.slice(0, i + 1), lang)) })),
    };
  }

  /** The page a visitor gets after these actions. */
  try(events: unknown, lang: Lang) { return this.page(parse(events), lang); }

  /** The lesson for a student whose actions are saved. `start` is the level it had before the first one. */
  saved(events: unknown, start: Level, lang: Lang) { return this.page(parse(events, MAX_SAVED), lang, start); }

  private page(events: DemoEvent[], lang: Lang, start: Level = START) {
    const r: Reader = { start, level: new Map(), helps: new Map(), right: new Set(), wrong: new Set(), streak: 0, words: new Map(), asked: new Set(), bangla: 0, reasons: [] };
    const seen = events.map((e) => {
      const before = IDEAS.map((i) => levelOf(r, i.id));
      apply(r, e);
      return {
        type: e.type,
        about: e.type === 'lookup' || e.type === 'know' ? word(e.term)[lang] : title(e.idea)[lang],
        value: e.type === 'answer' ? r.right.has(e.idea) : 'value' in e ? e.value : null,
        moved: IDEAS.map((i, k) => ({ title: i.title[lang], from: before[k]!, to: levelOf(r, i.id) })).filter((m) => m.from !== m.to),
      };
    });

    const obs: Observation[] = events.flatMap((e, i) => (e.type === 'answer' ? [{ concept: e.idea, correct: r.right.has(e.idea), at: String(i), source: 'demo' }] : []));
    const params = this.knowledge?.params;
    const states = trace(obs, params);
    const next = recommendNext(GRAPH, states, { lang, limit: 1, params })[0];
    const last = events.at(-1);
    const shown = new Set<string>();
    return {
      seen,
      reasons: r.reasons.slice(-3).reverse().map((x) => x[lang]),
      bangla: r.bangla,
      ideas: IDEAS.map((i) => {
        const level = levelOf(r, i.id);
        const quiz = quizOf(i).quiz!;
        const given = events.find((e) => e.type === 'answer' && e.idea === i.id) as { choice: number } | undefined;
        const s = states.get(i.id);
        return {
          id: i.id, block: i.block, title: i.title[lang], level, pKnown: s ? Math.round(s.pKnown * 100) / 100 : null,
          parts: parts(i, level, r, lang, shown),
          // The whole paragraph in Bangla, right after it was asked for. Later the brackets take over.
          inBangla: lang === 'en' && last?.type === 'bangla' && last.idea === i.id ? i.text[level].bn : null,
          link: i.link && level <= START && !given && i.link.from.every((x) => r.right.has(x)) ? i.link.text[lang] : null,
          steps: r.wrong.has(i.id) ? i.steps.map((x) => x[lang]) : null,
          question: quiz.question[lang], options: orderOf(i).map((k) => quiz.options[k]![lang]),
          answered: given ? { choice: given.choice, correct: r.right.has(i.id), answer: orderOf(i).indexOf(quiz.answer), explanation: quiz.explanation[lang] } : null,
        };
      }),
      words: [...r.words].map(([id, state]) => ({ term: id, word: word(id)[lang], state })),
      next: next ? { title: next.title, reason: next.reason[lang], href: `/learn.html?track=data-structures&topic=${IDEAS.find((x) => x.id === next.concept)!.topic}` } : null,
    };
  }
}
