// Personalization demo (/congress.html): one real lesson that changes as a visitor
// reads it, with no account. Made for the AI Builders Congress, 26 December 2026.
//
// It runs the same code a signed-in student gets: ReadingService (lesson level, term
// help, extra examples, reasons) and the Bayesian Knowledge Tracing learner model.
// The browser sends the whole list of actions each time; they are replayed in a
// throwaway in-memory store, so nothing about a visitor is kept and no AI is called.
//
// Ayesha, Rafi and Nila are made-up example students. Only their actions are made up:
// levels, reasons and mastery estimates are computed from those actions here.

import { AiGateway } from '../ai/gateway.ts';
import { GLOSSARY } from '../content/library.ts';
import { getLesson, type LessonBlock } from '../content/lessons.ts';
import type { Bi } from '../content/pricing-pack.ts';
import type { KnowledgeService } from '../learner/knowledge-service.ts';
import { ConceptGraph, difficultyFor, observations, recommendNext, trace } from '../learner/knowledge.ts';
import { LiveSearch } from '../library/live.ts';
import { quizOrder, ReadingService } from '../reading/service.ts';
import { MemoryStore } from '../store/store.ts';
import { AppError } from './service.ts';

type Lang = 'en' | 'bn';
const LESSON_ID = 'stack-queue';
const LEARNER = 'demo';
const MAX_EVENTS = 40;
/** What the demo reports for "stayed on this paragraph": over twice the expected time for every paragraph here. */
export const SLOW_SECONDS = 64;

const lesson = getLesson(LESSON_ID)!;
const TEXT_BLOCKS = lesson.blocks.filter((b) => b.type === 'text');

/** The ideas this lesson teaches, in teaching order, with the tutorial page that practises each one. */
const IDEAS: { id: string; title: Bi; topic: string }[] = [
  { id: 'stack', title: { en: 'Stack', bn: 'স্ট্যাক' }, topic: 'ds-stack-array' },
  { id: 'queue', title: { en: 'Queue', bn: 'কিউ' }, topic: 'ds-queue-array' },
  { id: 'array_implementation', title: { en: 'Building both with an array', bn: 'অ্যারে দিয়ে দুটোই বানানো' }, topic: 'ds-circular-queue' },
];
const GRAPH = new ConceptGraph(IDEAS.map((x, order) => ({ id: x.id, title: x.title, track: 'demo', prerequisites: [], order })));

export type DemoEvent =
  | { type: 'answer'; block: string; choice: number }
  | { type: 'lookup'; block: string; term: string }
  | { type: 'slow'; block: string }
  | { type: 'feedback'; value: 'too_easy' | 'too_hard' };

const bad = () => new AppError('bad_input', 400, 'That action is not part of this demo.', undefined, 'এই কাজটি এই ডেমোর অংশ নয়।');

/** Glossary words a reader can tap in this text: whole words only, so Bangla word endings are never split. */
function lookups(text: string, lang: Lang) {
  const found: { at: number; match: string; term: string; definition: string }[] = [];
  for (const g of GLOSSARY.filter((x) => IDEAS.some((i) => i.id === x.concept))) {
    for (const word of new Set([g.term[lang], ...g.aliases])) {
      const m = new RegExp(`(?<![\\p{L}\\p{M}])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{M}])`, 'iu').exec(text);
      if (m && !found.some((f) => f.at === m.index)) found.push({ at: m.index, match: m[0], term: g.id, definition: g.definition[lang] });
    }
  }
  return found.sort((a, b) => a.at - b.at);
}

function parse(raw: unknown): DemoEvent[] {
  if (!Array.isArray(raw) || raw.length > MAX_EVENTS) throw bad();
  const answered = new Set<string>();
  return raw.map((e): DemoEvent => {
    if (e?.type === 'feedback') {
      if (e.value !== 'too_easy' && e.value !== 'too_hard') throw bad();
      return { type: 'feedback', value: e.value };
    }
    const block = TEXT_BLOCKS.find((b) => b.id === e?.block);
    if (!block) throw bad();
    if (e.type === 'slow') return { type: 'slow', block: block.id };
    if (e.type === 'lookup' && GLOSSARY.some((g) => g.id === e.term)) return { type: 'lookup', block: block.id, term: String(e.term) };
    if (e.type === 'answer' && !answered.has(block.id) && Number.isInteger(e.choice) && e.choice >= 0 && e.choice < block.quiz!.options.length) {
      answered.add(block.id);
      return { type: 'answer', block: block.id, choice: e.choice };
    }
    throw bad();
  });
}

const blockById = (id: string): LessonBlock => TEXT_BLOCKS.find((b) => b.id === id)!;
const answer = (block: string, right: boolean): DemoEvent => {
  const at = quizOrder(LESSON_ID, blockById(block)).indexOf(blockById(block).quiz!.answer);
  return { type: 'answer', block, choice: right ? at : (at + 1) % blockById(block).quiz!.options.length };
};

/** Made-up students, the same three as in the Congress slides. */
const STUDENTS: { id: string; name: Bi; about: Bi; events: DemoEvent[] }[] = [
  {
    id: 'ayesha', name: { en: 'Ayesha', bn: 'আয়েশা' }, about: { en: 'Strong and fast', bn: 'ভালো পারে, দ্রুত পড়ে' },
    events: [answer('sq-1', true), answer('sq-2', true), answer('sq-4', true)],
  },
  {
    id: 'rafi', name: { en: 'Rafi', bn: 'রাফি' }, about: { en: 'In the middle', bn: 'মাঝামাঝি' },
    events: [answer('sq-1', true), answer('sq-2', true), answer('sq-4', false)],
  },
  {
    id: 'nila', name: { en: 'Nila', bn: 'নীলা' }, about: { en: 'New to the topic', bn: 'বিষয়টা একেবারে নতুন' },
    events: [
      { type: 'lookup', block: 'sq-1', term: 'g-stack' }, { type: 'slow', block: 'sq-1' }, answer('sq-1', false),
      { type: 'lookup', block: 'sq-2', term: 'g-queue' }, { type: 'lookup', block: 'sq-4', term: 'g-overflow' },
    ],
  },
];

export class PersonalizationDemo {
  private readonly knowledge: KnowledgeService | null;
  private readonly opened = new Map<Lang, Promise<unknown>>();
  constructor(knowledge: KnowledgeService | null = null) { this.knowledge = knowledge; }

  /** The first view, and every step of the three example students. The same for everyone, so it is built once. */
  open(lang: Lang) {
    let view = this.opened.get(lang);
    if (!view) {
      view = this.build(lang);
      this.opened.set(lang, view);
      view.catch(() => this.opened.delete(lang));
    }
    return view;
  }

  private async build(lang: Lang) {
    return {
      title: lesson.title[lang],
      start: await this.replay([], lang),
      students: await Promise.all(STUDENTS.map(async (s) => ({
        id: s.id, name: s.name[lang], about: s.about[lang],
        steps: await Promise.all(s.events.map((_, i) => this.replay(s.events.slice(0, i + 1), lang))),
      }))),
    };
  }

  /** Replays the visitor's actions through the real services and returns the page they now get. */
  try(events: unknown, lang: Lang) { return this.replay(parse(events), lang); }

  private async replay(events: DemoEvent[], lang: Lang) {
    const store = new MemoryStore();
    const reading = new ReadingService(store, new AiGateway([]), new LiveSearch({}));
    const seen = [];
    let level = 2;
    for (const e of events) {
      const entry: Record<string, unknown> = { ...e };
      if (e.type === 'answer') {
        const r = await reading.checkQuiz(LEARNER, { lessonId: LESSON_ID, blockId: e.block, choice: e.choice, lang });
        Object.assign(entry, { correct: r.correct, answer: r.answer, explanation: r.explanation });
      } else if (e.type === 'lookup') {
        const g = GLOSSARY.find((x) => x.id === e.term)!;
        await reading.help(LEARNER, { lessonId: LESSON_ID, blockId: e.block, text: g.term[lang], action: 'understand', lang, skipPrereq: true });
        entry.word = g.term[lang];
      } else if (e.type === 'slow') {
        await reading.recordEvents(LEARNER, [{ type: 'active_time', lessonId: LESSON_ID, blockId: e.block, seconds: SLOW_SECONDS }]);
        entry.seconds = SLOW_SECONDS;
      } else {
        await reading.feedback(LEARNER, { lessonId: LESSON_ID, blockId: TEXT_BLOCKS[0]!.id, value: e.value, lang });
      }
      const now = (await reading.profile(LEARNER)).level[lesson.subject];
      seen.push({ ...entry, change: Math.sign(now - level) });
      level = now;
    }

    const page = await reading.getLesson(LESSON_ID, LEARNER, { lang });
    const params = this.knowledge?.params;
    const states = trace(observations(await store.readingEvents(LEARNER), { blockConcepts: (_, id) => blockById(id)?.concepts ?? [], labConcepts: () => [] }), params);
    const next = recommendNext(GRAPH, states, { lang, limit: 1, params })[0];
    return {
      level: page.level,
      termHelp: page.profile.termHelp[lesson.subject],
      reasons: page.profile.whyTailored,
      seen,
      blocks: page.blocks.filter((b) => b.type === 'text').map((b) => {
        const block = blockById(b.id);
        return {
          id: b.id, text: b.text, extraExample: b.extraExample, terms: lookups(b.text, lang),
          question: block.quiz!.question[lang], options: quizOrder(LESSON_ID, block).map((i) => block.quiz!.options[i]![lang]),
        };
      }),
      mastery: IDEAS.map((x) => {
        const s = states.get(x.id);
        return { id: x.id, title: x.title[lang], pKnown: s ? Math.round(s.pKnown * 100) / 100 : null, answers: s?.answers ?? 0, nextQuestion: s ? difficultyFor(s.pKnown) : null };
      }),
      next: next ? { title: next.title, reason: next.reason[lang], href: `/learn.html?track=data-structures&topic=${IDEAS.find((x) => x.id === next.concept)!.topic}` } : null,
    };
  }
}
