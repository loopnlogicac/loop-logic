// Builds the concept graph from the course content and answers learner-model questions
// (mastery per concept, what to study next) by replaying the learner's graded answers.

import { existsSync, readFileSync } from 'node:fs';
import type { Store } from '../store/store.ts';
import type { TutorialService } from '../app/tutorials.ts';
import { LESSONS, PREREQ_CHECKS, getLesson } from '../content/lessons.ts';
import { GLOSSARY } from '../content/library.ts';
import {
  BKT_VERSION, ConceptGraph, DEFAULT_PARAMS, MASTERED, masteryReason, observations, recommendNext, trace,
  type BktParams, type ConceptNode, type ConceptState,
} from './knowledge.ts';

type Lang = 'en' | 'bn';

/** Whether the learner model may run for this learner (see src/app/consent.ts: minors need a guardian's consent). */
export type ProfilingAllowed = (learnerId: string) => Promise<{ allowed: boolean; reason?: string }>;

export class KnowledgeService {
  readonly graph: ConceptGraph;
  private readonly store: Store;
  private readonly fitted: Record<string, BktParams>;
  private readonly fittedFrom: string | null;
  private allowed: ProfilingAllowed = async () => ({ allowed: true });

  constructor(store: Store, tutorials: TutorialService, opts: { paramsFile?: string } = {}) {
    this.store = store;
    this.graph = new ConceptGraph([...tutorials.conceptNodes(), ...lessonConceptNodes()]);
    const file = opts.paramsFile && existsSync(opts.paramsFile) ? JSON.parse(readFileSync(opts.paramsFile, 'utf8')) : null;
    this.fitted = file?.concepts ?? {};
    this.fittedFrom = file ? `${file.source ?? 'fitted'} (${file.fittedAt ?? 'unknown date'})` : null;
  }

  setConsentCheck(fn: ProfilingAllowed) { this.allowed = fn; }

  params = (concept: string): BktParams => this.fitted[concept] ?? DEFAULT_PARAMS;

  private async states(learnerId: string): Promise<Map<string, ConceptState>> {
    const events = await this.store.readingEvents(learnerId);
    return trace(observations(events, { blockConcepts, labConcepts }), this.params);
  }

  /** Estimated mastery of one concept (null when the learner model is off for this learner). */
  async concept(learnerId: string, concept: string): Promise<ConceptState | null> {
    if (!(await this.allowed(learnerId)).allowed) return null;
    return (await this.states(learnerId)).get(concept) ?? { concept, pKnown: this.params(concept).prior, answers: 0, correct: 0, last: null };
  }

  /** The learner's model: every concept with evidence, and what to study next. */
  async overview(learnerId: string, lang: Lang, track?: string) {
    const consent = await this.allowed(learnerId);
    const model = { version: BKT_VERSION, params: this.fittedFrom ? `fitted: ${this.fittedFrom}` : 'default starting values (not yet fitted on real logs)', concepts: this.graph.size, prerequisiteEdges: this.graph.edges };
    if (!consent.allowed) return { model, enabled: false, reason: consent.reason ?? null, concepts: [], next: [] };
    const states = await this.states(learnerId);
    const rows = [...states.values()]
      .filter((s) => !track || this.graph.nodes.get(s.concept)?.track === track)
      .sort((a, b) => (b.last ?? '').localeCompare(a.last ?? ''))
      .map((s) => ({ concept: s.concept, title: this.graph.title(s.concept, lang), track: this.graph.nodes.get(s.concept)?.track ?? null, pKnown: Math.round(s.pKnown * 100) / 100, mastered: s.pKnown >= MASTERED, answers: s.answers, correct: s.correct, why: masteryReason(this.graph, s)[lang] }));
    return { model, enabled: true, reason: null, concepts: rows, next: recommendNext(this.graph, states, { track, lang, params: this.params }).map((r) => ({ ...r, reason: r.reason[lang] })) };
  }
}

// ── lesson concepts (pricing, ML, OS, … lessons) ────────────────────────

function lessonConceptNodes(): ConceptNode[] {
  const nodes = new Map<string, ConceptNode>();
  const title = (c: string) => {
    const g = GLOSSARY.find((x) => x.concept === c);
    return g ? { en: g.term.en, bn: g.term.bn } : { en: c.replace(/[-_]/g, ' '), bn: c.replace(/[-_]/g, ' ') };
  };
  let order = 900_000;
  for (const l of LESSONS) for (const b of l.blocks) for (const c of b.concepts) if (!nodes.has(c)) nodes.set(c, { id: c, title: title(c), track: `lesson:${l.subject}`, prerequisites: [], order: order++ });
  for (const [c, check] of Object.entries(PREREQ_CHECKS)) {
    if (!nodes.has(check.prerequisite)) nodes.set(check.prerequisite, { id: check.prerequisite, title: title(check.prerequisite), track: nodes.get(c)?.track ?? null, prerequisites: [], order: order++ });
    const n = nodes.get(c);
    if (n) n.prerequisites.push(check.prerequisite);
  }
  return [...nodes.values()];
}

function blockConcepts(lessonId: string, blockId: string): string[] {
  return getLesson(lessonId)?.blocks.find((b) => b.id === blockId)?.concepts ?? [];
}

function labConcepts(lessonId: string): string[] {
  return [...new Set(getLesson(lessonId)?.blocks.flatMap((b) => b.concepts) ?? [])];
}
