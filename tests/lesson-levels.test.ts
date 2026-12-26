import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore } from '../src/store/store.ts';
import { ReadingService, quizOrder } from '../src/reading/service.ts';
import { AiGateway } from '../src/ai/gateway.ts';
import { LiveSearch } from '../src/library/live.ts';
import { LessonLevels } from '../src/app/lesson-levels.ts';
import { MAX_SAVED, PersonalizationDemo } from '../src/app/personalization-demo.ts';
import { LESSONS, getLesson } from '../src/content/lessons.ts';

const ID = 'stack-queue';
const lesson = getLesson(ID)!;
function setup() {
  const store = new MemoryStore();
  const reading = new ReadingService(store, new AiGateway([]), new LiveSearch({}));
  return { store, reading, levels: new LessonLevels(new PersonalizationDemo(), reading) };
}
const answer = (idea: string, blockId: string, right: boolean) => {
  const b = lesson.blocks.find((x) => x.id === blockId)!;
  const at = quizOrder(ID, b).indexOf(b.quiz!.answer);
  return { type: 'answer', idea, choice: right ? at : (at + 1) % b.quiz!.options.length };
};
const plain = (v: any, i: number) => v.ideas[i].parts.filter((p: any) => p.t === 'text' || p.t === 'word').map((p: any) => p.s).join('');

test('the page is the student’s current version until they act, then each part moves on its own', async () => {
  const { reading, levels } = setup();
  for (const [own, level] of [[2, 4], [1, 1], [3, 7]] as const) {
    const who = `s${own}`;
    await reading.addSignals(who, [{ kind: 'setting', level: { subject: 'cs', value: own } }]);
    const v: any = await levels.view(who, ID, 'en');
    assert.deepEqual(v.ideas.map((i: any) => i.level), [level, level, level]);
    assert.equal(plain(v, 0), lesson.blocks[0]!.text[own].en);
  }
  const v = await levels.act('s2', ID, { type: 'feedback', idea: 'stack', value: 'too_hard' }, 'en');
  assert.deepEqual(v.ideas.map((i) => i.level), [3, 4, 4]);
});

test('what a student did is there next time, in either language, and is theirs alone', async () => {
  const { levels } = setup();
  await levels.act('a', ID, { type: 'lookup', idea: 'stack', term: 'lifo' }, 'en');
  await levels.act('a', ID, { type: 'bangla', idea: 'queue' }, 'en');
  const again: any = await levels.view('a', ID, 'en');
  assert.deepEqual(again.words, [{ term: 'lifo', word: 'LIFO', state: 'learning' }]);
  assert.ok(again.ideas.some((i: any) => i.parts.some((p: any) => p.t === 'bangla')));
  assert.equal(((await levels.view('a', ID, 'bn')) as any).words.length, 1);
  assert.equal(((await levels.view('b', ID, 'en')) as any).words.length, 0);
});

test('an answer also counts in the student’s progress; starting again keeps it', async () => {
  const { store, levels } = setup();
  await levels.act('a', ID, answer('stack', 'sq-1', true), 'en');
  const quizzes = async () => (await store.readingEvents('a')).filter((e) => e.type === 'quiz' && e.lessonId === ID && e.blockId === 'sq-1' && e.payload.correct === true).length;
  assert.equal(await quizzes(), 1);
  await assert.rejects(levels.act('a', ID, answer('stack', 'sq-1', true), 'en'), /not part of/); // one answer per part
  assert.equal(await quizzes(), 1);
  const fresh: any = await levels.restart('a', ID, 'en');
  assert.deepEqual([fresh.words, fresh.seen], [[], []]);
  assert.equal(await quizzes(), 1);
});

test('three right answers do not move the parts twice through the subject level', async () => {
  const { levels } = setup();
  await levels.act('a', ID, answer('stack', 'sq-1', true), 'en');
  await levels.act('a', ID, answer('queue', 'sq-2', true), 'en');
  const v = await levels.act('a', ID, answer('array', 'sq-4', true), 'en');
  assert.deepEqual(v.ideas.map((i) => i.level), [6, 6, 7]);
  assert.deepEqual(((await levels.view('a', ID, 'en')) as any).ideas.map((i: any) => i.level), [6, 6, 7]);
});

test('actions and reading signals saved at the same moment do not undo each other', async () => {
  const { store, reading, levels } = setup();
  const read = store.getProfile.bind(store);
  store.getProfile = async (id: string) => { const p = await read(id); await new Promise((r) => setTimeout(r, 5)); return p; }; // a real database takes time
  await Promise.all([
    levels.act('a', ID, { type: 'bangla', idea: 'stack' }, 'en'),
    reading.addSignals('a', [{ kind: 'setting', display: { preset: 'dark' } }]),
    levels.act('a', ID, { type: 'lookup', idea: 'queue', term: 'fifo' }, 'en'),
  ]);
  const p = await reading.profile('a');
  assert.equal(p.display.preset, 'dark');
  assert.equal(p.lessonActions[ID]!.events.length, 2);
});

test('nothing is adapted or saved without consent or when the student switched it off', async () => {
  const { store, reading, levels } = setup();
  await reading.addSignals('off', [{ kind: 'setting', enabled: false }]);
  assert.deepEqual(await levels.view('off', ID, 'en'), { enabled: false });
  reading.setConsentCheck(async (id) => ({ allowed: id !== 'child' }));
  assert.deepEqual(await levels.view('child', ID, 'en'), { enabled: false });
  await assert.rejects(levels.act('child', ID, { type: 'bangla', idea: 'stack' }, 'en'), /not being adapted/);
  assert.equal(await store.getProfile('child'), undefined);
});

test('deleting reading data clears it; other lessons and bad actions are refused', async () => {
  const { store, levels } = setup();
  await levels.act('a', ID, { type: 'know', term: 'fifo', value: true }, 'en');
  await store.deleteReading('a');
  assert.equal(((await levels.view('a', ID, 'en')) as any).words.length, 0);
  for (const l of LESSONS) if (l.id !== ID) await assert.rejects(levels.view('a', l.id, 'en'), /seven levels/);
  for (const e of [null, 'x', {}, { type: 'bangla', idea: 'x' }, { type: 'lookup', idea: 'stack', term: 'x' }]) await assert.rejects(levels.act('a', ID, e, 'en'), /not part of/);
  await (levels as any).reading.saveLessonActions('a', ID, () => ({ start: 4, events: Array(MAX_SAVED).fill({ type: 'bangla', idea: 'stack' }) }));
  await assert.rejects(levels.act('a', ID, { type: 'bangla', idea: 'stack' }, 'en'), /Start again/);
});
