import test from 'node:test';
import assert from 'node:assert/strict';
import { ConsentService } from '../src/app/consent.ts';
import { KnowledgeService } from '../src/learner/knowledge-service.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { MemoryStore } from '../src/store/store.ts';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const kit = join(dirname(fileURLToPath(import.meta.url)), '../content-kit');

test('adults and unstated ages are profiled by default; minors need a guardian', async () => {
  const c = new ConsentService(new MemoryStore());
  assert.equal((await c.profilingAllowed('a')).allowed, true);
  await c.setAgeBand('a', '18plus');
  assert.equal((await c.profilingAllowed('a')).allowed, true);
  await c.setAgeBand('b', '13to17');
  assert.deepEqual(await c.profilingAllowed('b'), { allowed: false, reason: 'guardian_consent_needed' });
  await assert.rejects(c.setAgeBand('b', '12'), /ageBand/);
  const strict = new ConsentService(new MemoryStore(), { unknownAge: 'deny' });
  assert.deepEqual(await strict.profilingAllowed('x'), { allowed: false, reason: 'age_not_stated' });
});

test('guardian link: give, withdraw, and the link cannot be guessed or reused after replacement', async () => {
  const store = new MemoryStore();
  let now = new Date('2026-12-12T10:00:00Z');
  const c = new ConsentService(store, { now: () => now });
  await assert.rejects(c.createLink('kid'), /only needed/);
  await c.setAgeBand('kid', 'under13');
  const first = await c.createLink('kid');
  const second = await c.createLink('kid');
  const tok = (p: string) => p.split('#')[1]!;
  await assert.rejects(c.linkView(tok(first.path), 'en'), /expired or was replaced/);
  await assert.rejects(c.linkView('x'.repeat(32), 'en'), /not valid/);
  const view = await c.linkView(tok(second.path), 'bn');
  assert.equal(view.alreadyGiven, false);
  assert.ok(view.notice.length >= 3);
  await assert.rejects(c.give(tok(second.path), { name: 'R', relation: 'mother', agree: true }), /full name/);
  await assert.rejects(c.give(tok(second.path), { name: 'Rina Akter', relation: 'aunt', agree: true }), /relation/);
  await assert.rejects(c.give(tok(second.path), { name: 'Rina Akter', relation: 'mother', agree: false }), /tick/);
  await c.give(tok(second.path), { name: 'Rina Akter', relation: 'mother', agree: true });
  assert.equal((await c.profilingAllowed('kid')).allowed, true);
  const s = await c.status('kid');
  assert.equal(s.guardian?.name, 'Rina Akter');
  // The same link lets the guardian withdraw later; the learner can withdraw too.
  await c.withdrawByToken(tok(second.path));
  assert.equal((await c.profilingAllowed('kid')).allowed, false);
  // Only a hash of the token is stored.
  const raw = JSON.stringify(await store.getDoc('consent', 'kid'));
  assert.ok(!raw.includes(tok(second.path)));
  // Links expire after 14 days.
  const third = await c.createLink('kid');
  now = new Date('2026-12-27T10:00:00Z');
  await assert.rejects(c.linkView(tok(third.path), 'en'), /expired/);
});

test('the learner model is off for a minor without consent, and on once consent is given', async () => {
  const store = new MemoryStore();
  const c = new ConsentService(store);
  const k = new KnowledgeService(store, new TutorialService(store, kit));
  k.setConsentCheck((id) => c.profilingAllowed(id));
  await c.setAgeBand('kid', '13to17');
  const off = await k.overview('kid', 'en');
  assert.equal(off.enabled, false);
  assert.equal(off.reason, 'guardian_consent_needed');
  const link = await c.createLink('kid');
  await c.give(link.path.split('#')[1], { name: 'Karim Uddin', relation: 'father', agree: true });
  assert.equal((await k.overview('kid', 'en')).enabled, true);
});

test('reading profile: without consent no inference is saved and lessons are not adapted; display settings still apply', async () => {
  const { ReadingService } = await import('../src/reading/service.ts');
  const { AiGateway } = await import('../src/ai/gateway.ts');
  const { LiveSearch } = await import('../src/library/live.ts');
  const { LESSONS } = await import('../src/content/lessons.ts');
  const { quizOrder } = await import('../src/reading/service.ts');
  const store = new MemoryStore();
  const c = new ConsentService(store);
  const reading = new ReadingService(store, new AiGateway([]), new LiveSearch({ apiKey: null }));
  reading.setConsentCheck((id) => c.profilingAllowed(id));
  await c.setAgeBand('kid', '13to17');
  const lesson = LESSONS.find((l) => l.blocks.some((b) => b.quiz))!;
  const block = lesson.blocks.find((b) => b.quiz)!;
  const wrong = quizOrder(lesson.id, block).findIndex((i) => i !== block.quiz!.answer);
  const before = JSON.stringify(await store.getProfile('kid'));
  for (let i = 0; i < 3; i++) await reading.checkQuiz('kid', { lessonId: lesson.id, blockId: block.id, choice: wrong, lang: 'en' });
  assert.equal(JSON.stringify(await store.getProfile('kid')), before, 'nothing inferred or saved');
  await reading.recordEvents('kid', [{ type: 'setting', lessonId: lesson.id, display: { preset: 'dark' }, enabled: true }]);
  const p = await reading.profile('kid');
  assert.equal(p.display.preset, 'dark');
  assert.equal(p.enabled, false);
  const view = await reading.getLesson(lesson.id, 'kid', { lang: 'en' });
  assert.equal(view.personalised, false);
});
