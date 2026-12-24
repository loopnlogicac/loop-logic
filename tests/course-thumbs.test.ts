// Course thumbnails: every listed course has its picture, and the outline helpers read a week's lines.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { THUMB_IDS, thumbSrc, parseOutlineLine, splitModuleTitle } from '../web/course-thumbs.js';

test('every listed course has a thumbnail file, and an unlisted one gets none', () => {
  for (const id of THUMB_IDS) assert.ok(existsSync(join(import.meta.dirname, '..', 'web', 'thumbs', `${id}.webp`)), id);
  assert.equal(thumbSrc('data-structures-cse-core'), '/thumbs/data-structures-cse-core.webp');
  assert.equal(thumbSrc('no-such-course'), null);
});

test('outline lines are read as classes, tests or topics', () => {
  assert.deepEqual(parseOutlineLine('Class 3 · Arrays as a data structure: Insertion, deletion and search'), { kind: 'class', n: 3, title: 'Arrays as a data structure', detail: 'Insertion, deletion and search' });
  assert.equal(parseOutlineLine('Live lab test 1: Lists, stacks and queues').kind, 'test');
  assert.equal(parseOutlineLine('Python syntax, variables and data types').kind, 'topic');
  assert.deepEqual(splitModuleTitle('Week 1: Foundations · Algorithm analysis'), { label: 'Week 1', title: 'Foundations · Algorithm analysis' });
  assert.deepEqual(splitModuleTitle('Python Programming Fundamentals'), { label: '', title: 'Python Programming Fundamentals' });
});
