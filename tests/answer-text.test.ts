// How an Ask AI answer is shown: no raw passage ids, Markdown marks or LaTeX, and code left alone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
// @ts-ignore: plain browser module without type declarations
import { answerBlocks, inline, plainMath, stripCitations } from '../web/answer-text.js';

test('passage ids are removed, ordinary brackets stay', () => {
  assert.equal(stripCitations('LIFO [lib-ds-stack]। FIFO [lib-ds-queue, tutorial:c-queue#@key-points]।'), 'LIFO। FIFO।');
  assert.equal(stripCitations('See [https://ocw.mit.edu/a_b.pdf].'), 'See.');
  assert.equal(stripCitations('Known id [p1].', ['p1']), 'Known id.');
  for (const s of ['a[i] = a[j]', 'the list [1, 2, 3]', 'an [optional] step', 'arr[p1]']) assert.equal(stripCitations(s), s);
});

test('simple LaTeX becomes readable text; prices are not formulas', () => {
  assert.equal(plainMath('P = \\frac{TP}{TP + FP}'), 'P = TP / (TP + FP)');
  assert.equal(plainMath('\\text{Recall} = \\frac{\\text{TP}}{\\text{TP} + \\text{FN}}'), 'Recall = TP / (TP + FN)');
  assert.equal(plainMath('O(n \\log n) \\le n^{2}'), 'O(n log n) ≤ n^2');
  assert.deepEqual(answerBlocks('It costs $5 and $10.'), [{ type: 'p', parts: [{ text: 'It costs $5 and $10.' }] }]);
  assert.deepEqual(answerBlocks('Use $R = \\frac{TP}{TP + FN}$ here.'), [{ type: 'p', parts: [{ text: 'Use R = TP / (TP + FN) here.' }] }]);
});

test('the live stack and queue answer: paragraphs, bold words and lists, nothing raw', () => {
  const text = 'প্রধান পার্থক্য:\n\n১. **কার্যপদ্ধতি (Order):** \n- **Stack:** এটি LIFO [lib-ds-stack]।\n- **Queue:** এটি FIFO [lib-ds-queue, tutorial:c-queue#@key-points]।\n\n২. **অপারেশন:**\n- **Stack:** push ও pop';
  const blocks = answerBlocks(text, ['lib-ds-stack', 'lib-ds-queue']);
  assert.deepEqual(blocks.map((b: { type: string }) => b.type), ['p', 'p', 'ul', 'p', 'ul']);
  assert.deepEqual(blocks[2].items[0], [{ bold: 'Stack:' }, { text: ' এটি LIFO।' }]);
  assert.doesNotMatch(JSON.stringify(blocks), /\*\*|\[lib-|tutorial:/);
});

test('code keeps every character', () => {
  assert.deepEqual(inline('call `a[i] ** 2` now'), [{ text: 'call ' }, { code: 'a[i] ** 2' }, { text: ' now' }]);
  const blocks = answerBlocks('Try:\n```c\nint *p = &a[0]; // $x$\n\n- not a list\n```\nDone.');
  assert.deepEqual(blocks[1], { type: 'code', text: 'int *p = &a[0]; // $x$\n\n- not a list' });
  assert.equal(blocks.length, 3);
  assert.deepEqual(answerBlocks('2 * 3 * 4 = 24'), [{ type: 'p', parts: [{ text: '2 * 3 * 4 = 24' }] }]);
  assert.deepEqual(answerBlocks(''), []);
  assert.deepEqual(answerBlocks(undefined), []);
});

test('the chat never turns model text into HTML', () => {
  const ask = readFileSync(join(import.meta.dirname, '..', 'web', 'ask.js'), 'utf8');
  assert.match(ask, /answerBody\(m\)/);
  assert.doesNotMatch(ask, /innerHTML|insertAdjacentHTML|outerHTML/);
  assert.deepEqual(answerBlocks('<img src=x onerror=alert(1)>'), [{ type: 'p', parts: [{ text: '<img src=x onerror=alert(1)>' }] }]);
});
