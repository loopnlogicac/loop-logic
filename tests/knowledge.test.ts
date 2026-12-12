// Learner model: Bayesian Knowledge Tracing over the concept graph.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { MemoryStore, type ReadingEventRow } from '../src/store/store.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { AdaptiveQuizService } from '../src/app/adaptive-quiz.ts';
import { KnowledgeService } from '../src/learner/knowledge-service.ts';
import { bktUpdate, ConceptGraph, observations, recommendNext, trace, difficultyFor, DEFAULT_PARAMS } from '../src/learner/knowledge.ts';

const kit = join(import.meta.dirname, '..', 'content-kit');
const noMap = { blockConcepts: () => [], labConcepts: () => [] };
const ev = (n: number, lessonId: string, type: ReadingEventRow['type'], payload: Record<string, unknown>, blockId: string | null = null): ReadingEventRow =>
  ({ id: `e${n}`, learnerId: 'a', lessonId, blockId, type, payload, at: `2026-12-12T10:00:${String(n).padStart(2, '0')}Z` });

test('BKT update matches the textbook formula', () => {
  const p = { prior: 0.3, learn: 0.1, guess: 0.2, slip: 0.1 };
  // right: 0.3*0.9 / (0.27 + 0.7*0.2) = 0.27/0.41 = 0.6585…; then + (1-0.6585)*0.1
  assert.ok(Math.abs(bktUpdate(0.3, true, p) - (0.27 / 0.41 + (1 - 0.27 / 0.41) * 0.1)) < 1e-12);
  // wrong: 0.3*0.1 / (0.03 + 0.7*0.8) = 0.03/0.59; then learning
  assert.ok(Math.abs(bktUpdate(0.3, false, p) - (0.03 / 0.59 + (1 - 0.03 / 0.59) * 0.1)) < 1e-12);
  let k = DEFAULT_PARAMS.prior;
  for (let i = 0; i < 6; i++) k = bktUpdate(k, true, DEFAULT_PARAMS);
  assert.ok(k > 0.95, 'six right answers in a row reach mastery');
  assert.equal(difficultyFor(0.2), 'easy'); assert.equal(difficultyFor(0.5), 'medium'); assert.equal(difficultyFor(0.9), 'hard');
});

test('observations: topic quizzes, checks and lesson quizzes count; adaptive runs are not double-counted', () => {
  const obs = observations([
    ev(1, 'tutorial:ds:ds-heap', 'quiz', { correct: { q1: true, q2: false } }),
    ev(2, 'tutorial:ds:ds-heap', 'quiz', { adaptive: true, runId: 'r', correct: { q1: true } }),
    ev(3, 'tutorial:ds:ds-heap', 'quiz', { adaptive: true, runId: 'r', correct: { q1: true, q3: false } }),
    ev(4, 'tutorial:ds:ds-trie', 'pre_check', { score: 1, total: 3 }),
    ev(5, 'margin-basics', 'quiz', { correct: true }, 'b1'),
    ev(6, 'tutorial:ds:ds-heap', 'view', {}),
  ], { blockConcepts: () => ['margin'], labConcepts: () => [] });
  assert.equal(obs.filter((o) => o.concept === 'ds-heap').length, 4, '2 topic quiz + 2 distinct adaptive answers');
  assert.equal(obs.filter((o) => o.concept === 'ds-trie').length, 3);
  assert.equal(obs.filter((o) => o.concept === 'ds-trie' && o.correct).length, 1);
  assert.deepEqual(obs.filter((o) => o.concept === 'margin').map((o) => o.correct), [true]);
});

test('recommendations follow the prerequisite graph and say why', () => {
  const g = new ConceptGraph([
    { id: 'arrays', title: { en: 'Arrays', bn: 'অ্যারে' }, track: 't', prerequisites: [], order: 1 },
    { id: 'stack', title: { en: 'Stack', bn: 'স্ট্যাক' }, track: 't', prerequisites: ['arrays'], order: 2 },
    { id: 'queue', title: { en: 'Queue', bn: 'কিউ' }, track: 't', prerequisites: ['arrays'], order: 3 },
  ]);
  const weakArrays = trace([
    { concept: 'arrays', correct: false, at: '1', source: 'x' }, { concept: 'arrays', correct: false, at: '2', source: 'x' },
    { concept: 'stack', correct: false, at: '3', source: 'x' },
  ]);
  const r1 = recommendNext(g, weakArrays, { lang: 'en' });
  assert.equal(r1[0]!.concept, 'arrays', 'a started topic with a weak prerequisite sends you back to the prerequisite');
  assert.match(r1[0]!.reason.en, /builds on "Arrays"/);
  const strongArrays = trace([1, 2, 3, 4, 5, 6].map((i) => ({ concept: 'arrays', correct: true, at: String(i), source: 'x' })));
  const r2 = recommendNext(g, strongArrays, { lang: 'bn' });
  assert.deepEqual(r2.map((r) => r.concept), ['stack', 'queue'], 'arrays mastered: the topics that build on it come next, in course order');
  assert.match(r2[0]!.reason.bn, /পূর্বশর্ত/);
});

test('the concept graph is built from tutorial prerequisites and lesson prerequisite checks', () => {
  const store = new MemoryStore();
  const k = new KnowledgeService(store, new TutorialService(store, kit));
  assert.ok(k.graph.size > 400);
  assert.ok(k.graph.edges > 300);
  assert.deepEqual(k.graph.nodes.get('algo-n-queens')?.prerequisites, ['algo-backtracking-intro']);
  assert.ok(k.graph.nodes.get('margin')?.prerequisites.includes('profit'));
});

test('adaptive quiz: difficulty follows estimated mastery; the learner model can be switched off per learner', async () => {
  const store = new MemoryStore();
  const tutorials = new TutorialService(store, kit);
  const k = new KnowledgeService(store, tutorials);
  const quiz = new AdaptiveQuizService(store, tutorials);
  quiz.setKnowledge(k);
  const topic = tutorials.track('data-structures', 'en').modules.flatMap((m: any) => m.topics).find((t: any) => t.available)!.id as string;
  const fresh = await quiz.start('new', 'data-structures', topic, 'en') as any;
  assert.equal(fresh.model.difficulty, 'easy', 'no evidence yet: prior 25% → easy first');
  // A learner with many right answers on this topic starts on a harder question.
  await store.addReadingEvents([1, 2, 3, 4, 5, 6, 7].map((i) => ev(i, `tutorial:data-structures:${topic}`, 'quiz', { correct: { [`q${i}`]: true } })).map((e) => ({ ...e, learnerId: 'strong' })));
  const strong = await quiz.start('strong', 'data-structures', topic, 'en') as any;
  assert.equal(strong.model.difficulty, 'hard');
  assert.match(strong.model.why, /estimated mastery of this topic is \d+%/);
  k.setConsentCheck(async (id) => ({ allowed: id !== 'minor', reason: 'guardian_consent_needed' }));
  const off = await k.overview('minor', 'en');
  assert.equal(off.enabled, false);
  assert.equal((await quiz.start('minor', 'data-structures', topic, 'en') as any).model, null, 'no profiling: plain staircase quiz');
});
