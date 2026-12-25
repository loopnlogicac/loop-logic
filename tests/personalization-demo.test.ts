import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PersonalizationDemo } from '../src/app/personalization-demo.ts';
import { getLesson } from '../src/content/lessons.ts';

const demo = new PersonalizationDemo();
const lesson = getLesson('stack-queue')!;
const textAt = (level: 1 | 2 | 3, lang: 'en' | 'bn' = 'en') => lesson.blocks.filter((b) => b.type === 'text').map((b) => b.text[level][lang]);
const texts = (v: any) => v.blocks.map((b: any) => b.text);

test('a new visitor gets the standard lesson with no estimate', async () => {
  const v = await demo.try([], 'en') as any;
  assert.equal(v.level, 2);
  assert.deepEqual(texts(v), textAt(2));
  assert.deepEqual(v.reasons, []);
  assert.equal(v.next, null);
  assert.ok(v.mastery.every((m: any) => m.pKnown === null));
});

test('three look-ups make the lesson simpler and say why', async () => {
  const look = (block: string, term: string) => ({ type: 'lookup', block, term });
  const two = await demo.try([look('sq-1', 'g-stack'), look('sq-2', 'g-queue')], 'en') as any;
  assert.equal(two.level, 2);
  const v = await demo.try([look('sq-1', 'g-stack'), look('sq-2', 'g-queue'), look('sq-4', 'g-overflow')], 'en') as any;
  assert.equal(v.level, 1);
  assert.equal(v.termHelp, true);
  assert.deepEqual(texts(v), textAt(1));
  assert.match(v.reasons[0], /looked up several terms/);
  assert.deepEqual(v.seen.map((e: any) => e.change), [0, 0, -1]);
});

test('the three example students get three versions, the same in both languages', async () => {
  for (const lang of ['en', 'bn'] as const) {
    const { students } = await demo.open(lang) as any;
    const last = (id: string) => students.find((s: any) => s.id === id).steps.at(-1);
    assert.deepEqual(['ayesha', 'rafi', 'nila'].map((id) => last(id).level), [3, 2, 1]);
    assert.deepEqual(texts(last('ayesha')), textAt(3, lang));
    assert.deepEqual(texts(last('nila')), textAt(1, lang));
    assert.ok(last('nila').blocks.some((b: any) => b.extraExample), 'slow reading with a look-up adds an example');
    assert.equal(last('nila').next.href, '/learn.html?track=data-structures&topic=ds-stack-array');
    assert.deepEqual(last('rafi').seen.map((e: any) => e.correct), [true, true, false]);
    for (const b of last('nila').blocks) for (const w of b.terms) assert.equal(b.text.slice(w.at, w.at + w.match.length), w.match);
  }
});

test('visitors do not affect each other, and unknown actions are refused', async () => {
  await demo.try([{ type: 'feedback', value: 'too_hard' }], 'en');
  assert.equal((await demo.try([], 'en') as any).level, 2);
  const answer = { type: 'answer', block: 'sq-1', choice: 0 };
  for (const events of [null, 'x', [null], [{ type: 'answer', block: 'nope', choice: 0 }], [{ ...answer, choice: 9 }], [answer, answer], [{ type: 'lookup', block: 'sq-1', term: 'nope' }], [{ type: 'feedback', value: 'x' }], Array(41).fill({ type: 'slow', block: 'sq-1' })])
    assert.throws(() => demo.try(events, 'en'), /not part of this demo/);
});
