import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PersonalizationDemo, LEVELS } from '../src/app/personalization-demo.ts';
import { IDEAS, TERMS, type Level } from '../src/content/congress-lesson.ts';
import { getLesson } from '../src/content/lessons.ts';
import { quizOrder } from '../src/reading/service.ts';

const demo = new PersonalizationDemo();
const lesson = getLesson('stack-queue')!;
const idea = (id: string) => IDEAS.find((i) => i.id === id)!;
const answer = (id: string, right: boolean) => {
  const b = lesson.blocks.find((x) => x.id === idea(id).block)!;
  const at = quizOrder(lesson.id, b).indexOf(b.quiz!.answer);
  return { type: 'answer', idea: id, choice: right ? at : (at + 1) % b.quiz!.options.length };
};
const look = (id: string, term: string) => ({ type: 'lookup', idea: id, term });
const hard = (id: string) => ({ type: 'feedback', idea: id, value: 'too_hard' });
const easy = (id: string) => ({ type: 'feedback', idea: id, value: 'too_easy' });
const bangla = (id: string) => ({ type: 'bangla', idea: id });
type View = ReturnType<typeof demo.try>;
const levels = (v: View) => v.ideas.map((i) => i.level);
const part = (v: View, id: string) => v.ideas.find((i) => i.id === id)!;
const plain = (v: View, id: string) => part(v, id).parts.filter((p) => p.t === 'text' || p.t === 'word').map((p) => p.s).join('');
const meanings = (v: View, id: string) => part(v, id).parts.filter((p) => p.t === 'meaning').map((p) => p.s);
const brackets = (v: View) => v.ideas.flatMap((i) => i.parts.filter((p) => p.t === 'bangla').map((p) => p.s));
const meaning = (term: string) => TERMS.find((t) => t.id === term)!.meaning.en;

test('the text: seven different versions of every part, with the facts and Bangla notes in place', () => {
  for (const i of IDEAS) {
    const block = lesson.blocks.find((b) => b.id === i.block)!;
    for (const lang of ['en', 'bn'] as const) {
      assert.equal(new Set(Object.values(i.text).map((t) => t[lang])).size, LEVELS);
      for (const [own, level] of [[1, 1], [2, 4], [3, 7]] as const) assert.equal(i.text[level][lang], block.text[own][lang]);
    }
    for (let n = 1; n <= LEVELS; n++) {
      for (const a of block.anchors) assert.ok(i.text[n as Level].en.toLowerCase().includes(a.toLowerCase()), `${i.id} level ${n} keeps "${a}"`);
      for (const h of i.bangla[n as Level]) assert.ok(i.text[n as Level].en.includes(h.phrase), `${i.id} level ${n}: "${h.phrase}"`);
    }
  }
});

test('a new visitor gets the standard version everywhere, with no Bangla and no estimate', () => {
  const v = demo.try([], 'en');
  assert.deepEqual(levels(v), [4, 4, 4]);
  for (const i of IDEAS) assert.equal(plain(v, i.id), i.text[4].en);
  assert.deepEqual([v.reasons, v.words, brackets(v), v.next], [[], [], [], null]);
});

test('each part has its own level and moves one step at a time, to both ends', () => {
  let events: unknown[] = [];
  const stack = [4];
  for (let k = 0; k < 4; k++) { events = [...events, easy('stack')]; stack.push(levels(demo.try(events, 'en'))[0]!); }
  assert.deepEqual(stack, [4, 5, 6, 7, 7]);
  const v = demo.try([easy('stack'), easy('stack'), hard('queue'), hard('queue'), hard('queue')], 'en');
  assert.equal(part(v, 'stack').level, 6);
  assert.equal(part(v, 'queue').level, 2);
  assert.equal(plain(v, 'queue'), idea('queue').text[2].en);
  assert.match(v.reasons[0]!, /“Queue” was too hard/);
});

test('a word stays explained until a right answer, then comes back if it is looked up again', () => {
  assert.ok(!meanings(demo.try([], 'en'), 'stack').includes(meaning('lifo')));
  assert.ok(meanings(demo.try([look('stack', 'lifo')], 'en'), 'stack').includes(meaning('lifo')));
  const right = [look('stack', 'lifo'), answer('stack', true)];
  const known = demo.try(right, 'en');
  assert.ok(!meanings(known, 'stack').includes(meaning('lifo')));
  assert.ok(meanings(known, 'stack').includes(meaning('call-stack')), 'other words at that level are still explained');
  assert.equal(known.words.find((w) => w.term === 'lifo')!.state, 'known');
  const again = demo.try([...right, look('stack', 'lifo')], 'en');
  assert.ok(meanings(again, 'stack').includes(meaning('lifo')));
  assert.ok(again.reasons.some((x) => /again, so its meaning is back/.test(x)));
  const corrected = demo.try([look('stack', 'lifo'), { type: 'know', term: 'lifo', value: true }], 'en');
  assert.ok(!meanings(corrected, 'stack').includes(meaning('lifo')));
});

test('Bangla appears in brackets only for readers who ask, and more of it for those who ask often', () => {
  const one = demo.try([bangla('stack')], 'en');
  assert.equal(brackets(one).length, 3);
  assert.equal(part(one, 'stack').inBangla, idea('stack').text[4].bn);
  for (const i of IDEAS) assert.equal(plain(one, i.id), i.text[part(one, i.id).level as Level].en, 'the lesson itself stays in English');
  const often = demo.try([bangla('stack'), bangla('queue'), bangla('array')], 'en');
  assert.equal(brackets(often).length, 6);
  const knows = demo.try([bangla('stack'), bangla('queue'), bangla('array'), { type: 'know', term: 'fifo', value: true }], 'en');
  assert.equal(brackets(knows).length, 5, 'a phrase about a known word stays in English only');
  assert.equal(brackets(demo.try([bangla('stack')], 'bn')).length, 0);
});

test('a mistake adds worked steps; a right answer links the next part to it', () => {
  const v = demo.try([answer('stack', false)], 'en');
  assert.equal(part(v, 'stack').steps!.length, 4);
  assert.equal(part(v, 'queue').steps, null);
  assert.equal(part(v, 'queue').link, null);
  const linked = demo.try([answer('stack', true), hard('queue')], 'en');
  assert.match(part(linked, 'queue').link!, /already know the stack/);
});

test('the three example students get different pages, with the same levels in both languages', () => {
  for (const lang of ['en', 'bn'] as const) {
    const last = Object.fromEntries(demo.open(lang).students.map((s) => [s.id, s.steps.at(-1)!]));
    assert.deepEqual(levels(last.ayesha!), [6, 6, 7]);
    assert.deepEqual(levels(last.rafi!), [5, 5, 3]);
    assert.deepEqual(levels(last.nila!), [2, 2, 3]);
  }
  const en = Object.fromEntries(demo.open('en').students.map((s) => [s.id, brackets(s.steps.at(-1)!).length]));
  assert.equal(en.ayesha, 0);
  assert.ok(en.nila! > en.rafi! && en.rafi! > 0);
});

test('nothing is kept between visitors, and unknown actions are refused', () => {
  demo.try([hard('stack')], 'en');
  assert.deepEqual(levels(demo.try([], 'en')), [4, 4, 4]);
  const a = answer('stack', true);
  for (const events of [null, 'x', [null], [{ ...a, idea: 'nope' }], [{ ...a, choice: 9 }], [a, a], [look('stack', 'nope')], [{ ...hard('stack'), value: 'x' }], [{ type: 'know', term: 'lifo', value: 1 }], Array(61).fill(bangla('stack'))])
    assert.throws(() => demo.try(events, 'en'), /not part of this lesson/);
});
