// Learner model: Bayesian Knowledge Tracing (BKT) over a concept graph.
//
// Concepts are the 447 tutorial topics (with the 327 prerequisite lists written into
// their topic.json files) plus the lesson concepts (margin, profit, …) and their
// prerequisite checks. For each learner and concept the model keeps P(known): the
// probability that the learner has mastered it, updated after every graded answer
// with BKT's four parameters (Corbett & Anderson, 1994):
//
//   prior  P(L0)  known before any practice
//   learn  P(T)   learned at one practice opportunity
//   guess  P(G)   right answer while not knowing
//   slip   P(S)   wrong answer while knowing
//
//   after a right answer:  P(L|right) = P(L)(1−S) / (P(L)(1−S) + (1−P(L))G)
//   after a wrong answer:  P(L|wrong) = P(L)S     / (P(L)S     + (1−P(L))(1−G))
//   then learning:         P(L') = P(L|obs) + (1 − P(L|obs)) T
//
// The model is event-sourced: it replays the learner's graded answers already stored
// in ll_reading_events, so it needs no new table, works on history recorded before it
// existed, and can be recomputed after a parameter refit (scripts/fit_bkt.py, pyBKT).
//
// What it drives (each with a plain-language reason the learner can read):
// - the starting difficulty and every next question of the adaptive quiz,
// - "what to study next": the weakest concept whose prerequisites are mastered,
// - the mastery line in "Why is this tailored?".
// It never labels the learner, only their estimated mastery of a concept.

import type { ReadingEventRow } from '../store/store.ts';
import type { Bi } from '../content/pricing-pack.ts';

export const BKT_VERSION = 'bkt@1.0.0';

export interface BktParams { prior: number; learn: number; guess: number; slip: number }

/**
 * Defaults until parameters are fitted on real logs (scripts/fit_bkt.py). Values in the
 * range commonly used as BKT starting points; guess is 0.25 because most quiz questions
 * have four options. They are assumptions, not measurements.
 */
export const DEFAULT_PARAMS: BktParams = { prior: 0.25, learn: 0.12, guess: 0.25, slip: 0.1 };

/** Standard BKT mastery threshold. */
export const MASTERED = 0.95;
/** A prerequisite at or above this is "secure enough" to move on. */
export const PREREQ_READY = 0.7;

export function bktUpdate(pKnown: number, correct: boolean, p: BktParams): number {
  const posterior = correct
    ? (pKnown * (1 - p.slip)) / (pKnown * (1 - p.slip) + (1 - pKnown) * p.guess)
    : (pKnown * p.slip) / (pKnown * p.slip + (1 - pKnown) * (1 - p.guess));
  return posterior + (1 - posterior) * p.learn;
}

export interface ConceptNode { id: string; title: Bi; track: string | null; prerequisites: string[]; order: number }

export class ConceptGraph {
  readonly nodes = new Map<string, ConceptNode>();
  constructor(nodes: ConceptNode[]) {
    for (const n of nodes) this.nodes.set(n.id, { ...n, prerequisites: [...new Set(n.prerequisites)].filter((p) => p !== n.id) });
    // Drop edges to concepts we do not know about, so recommendations never wait on a missing node.
    for (const n of this.nodes.values()) n.prerequisites = n.prerequisites.filter((p) => this.nodes.has(p));
  }
  get size() { return this.nodes.size; }
  get edges() { return [...this.nodes.values()].reduce((s, n) => s + n.prerequisites.length, 0); }
  title(id: string, lang: 'en' | 'bn') { return this.nodes.get(id)?.title[lang] ?? id; }
  /** Concepts that list `id` as a prerequisite. */
  dependents(id: string) { return [...this.nodes.values()].filter((n) => n.prerequisites.includes(id)).map((n) => n.id); }
}

export interface Observation { concept: string; correct: boolean; at: string; source: string }

/** How graded answers in the reading-event log map to concepts. */
export interface ObservationMap {
  /** Concepts of a lesson paragraph (lesson quizzes). */
  blockConcepts(lessonId: string, blockId: string): string[];
  /** Concepts a lesson's lab checks exercise. */
  labConcepts(lessonId: string): string[];
}

/** Every graded answer in the log, in time order, as concept observations. */
export function observations(events: ReadingEventRow[], map: ObservationMap): Observation[] {
  const out: Observation[] = [];
  const seenAdaptive = new Set<string>();
  const sorted = [...events].sort((a, b) => a.at.localeCompare(b.at));
  for (const e of sorted) {
    const tut = /^tutorial:[^:]+:(.+)$/.exec(e.lessonId);
    const p = e.payload ?? {};
    if (e.type === 'quiz' && tut) {
      const correct = (p.correct && typeof p.correct === 'object' ? p.correct : {}) as Record<string, unknown>;
      for (const [qid, ok] of Object.entries(correct)) {
        if (typeof ok !== 'boolean') continue;
        // Adaptive-quiz events repeat every earlier answer of the run: count each answer once.
        if (p.adaptive && typeof p.runId === 'string') {
          const k = `${p.runId}:${qid}`;
          if (seenAdaptive.has(k)) continue;
          seenAdaptive.add(k);
        }
        out.push({ concept: tut[1]!, correct: ok, at: e.at, source: p.adaptive ? 'adaptive_quiz' : 'topic_quiz' });
      }
    } else if ((e.type === 'pre_check' || e.type === 'post_check') && tut) {
      const score = Number(p.score), total = Number(p.total);
      if (!Number.isInteger(score) || !Number.isInteger(total) || total <= 0 || score < 0 || score > total) continue;
      // Order inside a check is not stored; alternate wrong and right so neither end is favoured.
      const seq: boolean[] = [];
      let r = score, w = total - score;
      while (r + w > 0) { if (w > 0) { seq.push(false); w--; } if (r > 0) { seq.push(true); r--; } }
      for (const ok of seq) out.push({ concept: tut[1]!, correct: ok, at: e.at, source: e.type });
    } else if (e.type === 'quiz' && e.blockId && typeof p.correct === 'boolean') {
      for (const c of map.blockConcepts(e.lessonId, e.blockId)) out.push({ concept: c, correct: p.correct, at: e.at, source: 'lesson_quiz' });
    } else if (e.type === 'lab_check' && typeof p.correct === 'boolean' && !tut) {
      for (const c of map.labConcepts(e.lessonId)) out.push({ concept: c, correct: p.correct, at: e.at, source: 'lab_check' });
    }
  }
  return out;
}

export interface ConceptState { concept: string; pKnown: number; answers: number; correct: number; last: string | null }

export function trace(obs: Observation[], params: (concept: string) => BktParams = () => DEFAULT_PARAMS): Map<string, ConceptState> {
  const states = new Map<string, ConceptState>();
  for (const o of obs) {
    const p = params(o.concept);
    const s = states.get(o.concept) ?? { concept: o.concept, pKnown: p.prior, answers: 0, correct: 0, last: null };
    s.pKnown = bktUpdate(s.pKnown, o.correct, p);
    s.answers += 1;
    if (o.correct) s.correct += 1;
    s.last = o.at;
    states.set(o.concept, s);
  }
  return states;
}

/** Question difficulty for an estimated mastery (adaptive quiz). */
export function difficultyFor(pKnown: number): 'easy' | 'medium' | 'hard' {
  return pKnown < 0.4 ? 'easy' : pKnown < 0.75 ? 'medium' : 'hard';
}

const pctText = (p: number) => `${Math.round(p * 100)}%`;

export interface Recommendation { concept: string; title: string; track: string | null; pKnown: number; answers: number; reason: Bi; ready: boolean }

/**
 * What to study next in a track: the concept with the lowest mastery among those whose
 * prerequisites are all secure (≥ PREREQ_READY), preferring concepts already started.
 * When a started concept is blocked by a weak prerequisite, that prerequisite comes first.
 */
export function recommendNext(graph: ConceptGraph, states: Map<string, ConceptState>, opts: { track?: string; lang: 'en' | 'bn'; limit?: number; params?: (c: string) => BktParams }): Recommendation[] {
  const params = opts.params ?? (() => DEFAULT_PARAMS);
  const pk = (c: string) => states.get(c)?.pKnown ?? params(c).prior;
  const nodes = [...graph.nodes.values()].filter((n) => !opts.track || n.track === opts.track);
  const out: Recommendation[] = [];
  const add = (id: string, reason: Bi, ready: boolean) => {
    if (out.some((o) => o.concept === id)) return;
    out.push({ concept: id, title: graph.title(id, opts.lang), track: graph.nodes.get(id)?.track ?? null, pKnown: Math.round(pk(id) * 100) / 100, answers: states.get(id)?.answers ?? 0, reason, ready });
  };
  // 1. Started but not mastered, with a weak prerequisite: fix the prerequisite first.
  for (const n of nodes) {
    const s = states.get(n.id);
    if (!s || s.pKnown >= MASTERED) continue;
    const weak = n.prerequisites.filter((p) => pk(p) < PREREQ_READY).sort((a, b) => pk(a) - pk(b))[0];
    if (weak && (states.get(weak)?.answers ?? 0) > 0) {
      add(weak, {
        en: `Your estimated mastery of "${graph.title(n.id, 'en')}" is ${pctText(s.pKnown)}, and it builds on "${graph.title(weak, 'en')}", estimated at ${pctText(pk(weak))}. Strengthen that first.`,
        bn: `"${graph.title(n.id, 'bn')}"-এ তোমার আনুমানিক দক্ষতা ${pctText(s.pKnown)}, আর এটি "${graph.title(weak, 'bn')}"-এর ওপর দাঁড়িয়ে, যেখানে আনুমানিক ${pctText(pk(weak))}। আগে ওটা পোক্ত করো।`,
      }, true);
    }
  }
  // 2. Started, prerequisites secure, not mastered: lowest mastery first.
  const started = nodes.filter((n) => { const s = states.get(n.id); return s && s.pKnown < MASTERED && n.prerequisites.every((p) => pk(p) >= PREREQ_READY || !states.get(p)); })
    .sort((a, b) => pk(a.id) - pk(b.id));
  for (const n of started) {
    const s = states.get(n.id)!;
    add(n.id, {
      en: `Estimated mastery ${pctText(s.pKnown)} after ${s.answers} graded answer${s.answers === 1 ? '' : 's'} (${s.correct} right). More practice here moves it fastest.`,
      bn: `${s.answers}টি উত্তরের পর (${s.correct}টি সঠিক) আনুমানিক দক্ষতা ${pctText(s.pKnown)}। এখানে আরও অনুশীলন করলে সবচেয়ে দ্রুত এগোবে।`,
    }, true);
  }
  // 3. Not started, every prerequisite mastered or secure: the next new concept, in course order.
  const fresh = nodes.filter((n) => !states.get(n.id) && n.prerequisites.length > 0 && n.prerequisites.every((p) => pk(p) >= PREREQ_READY))
    .sort((a, b) => a.order - b.order);
  for (const n of fresh) {
    add(n.id, {
      en: `New topic: its prerequisites (${n.prerequisites.map((p) => `"${graph.title(p, 'en')}" ${pctText(pk(p))}`).join(', ')}) are secure.`,
      bn: `নতুন টপিক: এর পূর্বশর্ত (${n.prerequisites.map((p) => `"${graph.title(p, 'bn')}" ${pctText(pk(p))}`).join(', ')}) পোক্ত হয়েছে।`,
    }, true);
  }
  return out.slice(0, opts.limit ?? 3);
}

/** One line for "Why is this tailored?", quoting the estimate and its evidence. */
export function masteryReason(graph: ConceptGraph, s: ConceptState): Bi {
  return {
    en: `Estimated mastery of "${graph.title(s.concept, 'en')}": ${pctText(s.pKnown)}, from ${s.answers} graded answer${s.answers === 1 ? '' : 's'} (${s.correct} right). This is an estimate of one topic, not a judgement of you.`,
    bn: `"${graph.title(s.concept, 'bn')}"-এ আনুমানিক দক্ষতা: ${pctText(s.pKnown)}, ${s.answers}টি উত্তর থেকে (${s.correct}টি সঠিক)। এটা একটি টপিকের অনুমান, তোমার সম্পর্কে কোনো রায় নয়।`,
  };
}
