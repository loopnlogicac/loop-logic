// Premium course pages: the outline an admin types as plain text, the regular price
// shown struck through next to the offer price, and paid courses that open for
// enrolment before their videos exist.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseOutline } from '../src/content/course-outline.ts';
import { MemoryStore } from '../src/store/store.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { WatchService } from '../src/app/watch.ts';
import { AdminService } from '../src/app/admin.ts';
import { OrderService } from '../src/app/orders.ts';
import { allCourses, setExtraCourses } from '../src/content/courses.ts';
import { setExtraVideos } from '../src/content/videos.ts';

const OUTLINE = readFileSync(join(import.meta.dirname, 'fixtures', 'python-to-ml-outline.txt'), 'utf8');

test('the Python to Machine Learning outline parses into facts, lists, 7 modules and the assessment', () => {
  const o = parseOutline(OUTLINE)!;
  assert.deepEqual(o.facts.map((f) => f.label), ['Level', 'Sessions', 'Format', 'Prerequisite']);
  assert.match(o.about, /^The course begins with Python programming fundamentals/);
  assert.deepEqual(o.lists.map((l) => [l.title, l.items.length]), [['What you will be able to do', 6], ['Course objectives', 5], ['Before the first class', 1]]);
  assert.equal(o.modules.length, 7);
  assert.deepEqual(o.modules[0], {
    title: 'Module 1: Python Programming Fundamentals', duration: '4 sessions',
    topics: ['Python syntax, variables, data types, input and output', 'Operators, type conversion and string formatting', 'Conditional statements and introductory debugging'],
    assignment: 'Build small programs such as an age calculator, converter, grade calculator, BMI calculator and password validator.',
    project: 'Interactive Utility Calculator: mathematical operations, unit conversion, BMI calculation, input validation and formatted output.',
  });
  assert.equal(o.modules[4]!.duration, '3 sessions');
  assert.equal(o.modules[5]!.topics.length, 4);
  assert.deepEqual(o.assessment, [
    { label: 'Module assignments', weight: '25%' }, { label: 'Module projects', weight: '35%' },
    { label: 'Final capstone project', weight: '30%' }, { label: 'Participation and practical exercises', weight: '10%' },
  ]);
  assert.equal(o.assessment.reduce((n, a) => n + Number.parseFloat(a.weight), 0), 100);
});

test('the parser copes with loose text and gives nothing for an empty outline', () => {
  assert.equal(parseOutline(''), null);
  assert.equal(parseOutline('   \n\n'), null);
  const o = parseOutline('Just one sentence about the course.\n## Basics\nsome topic\nProject: a thing\nthat continues here\nAssessment:\n- Exam: 60\n')!;
  assert.equal(o.about, 'Just one sentence about the course.');
  assert.deepEqual(o.modules, [{ title: 'Basics', duration: '', topics: ['some topic'], assignment: '', project: 'a thing that continues here' }]);
  assert.deepEqual(o.assessment, [{ label: 'Exam', weight: '60%' }]);
  const big = parseOutline(Array.from({ length: 50 }, (_, i) => `## M${i}`).join('\n'))!;
  assert.equal(big.modules.length, 30, 'capped');
});

async function setup() {
  const store = new MemoryStore();
  const tutorials = new TutorialService(store, join(import.meta.dirname, '..', 'content-kit'));
  const watch = new WatchService(store);
  const admin = new AdminService(store, tutorials, watch, { adminEmails: ['boss@example.com'], timers: false } as any);
  await admin.init();
  return { store, admin, watch, orders: new OrderService(store, admin) };
}

test('a paid course with an offer price and an outline, before any videos exist', async () => {
  const { admin, watch, orders } = await setup();
  try {
    await assert.rejects(admin.saveCourse('boss@example.com', { access: 'paid', title: { en: 'X' }, price: 1399, listPrice: 1399 }), /regular price must be higher/);
    await assert.rejects(admin.saveCourse('boss@example.com', { access: 'free', title: { en: 'Y' } }), /needs its YouTube playlist/);
    const saved = await admin.saveCourse('boss@example.com', {
      access: 'paid', title: { en: 'Basic Python to Machine Learning' }, blurb: { en: 'From your first line of Python to an end-to-end ML project.' },
      price: 1399, listPrice: 2500, accessMonths: 12, outlineText: OUTLINE, published: true,
    });
    assert.equal(saved.playlistId, '', 'no playlist yet');
    assert.equal(saved.videos.length, 0);
    const c = allCourses().find((x) => x.id === saved.id)!;
    assert.equal(c.price, '৳ 1,399');
    assert.equal(c.listPrice, '৳ 2,500');
    assert.equal(c.percentOff, 44);
    assert.equal(c.accessMonths, 12);
    assert.equal(c.outline!.modules.length, 7);
    const view = await watch.view(saved.id, 's-1', 'en');
    assert.equal(view.progress.total, 0);
    assert.equal(view.course.owned, false);
    const page = await orders.page('s-1', 'rafi@gmail.com', true, saved.id, 'en');
    assert.equal(page.course.price, 1399);
    assert.equal(page.course.listPrice, 2500);
    // Syncing a course without a playlist does nothing and doesn't fail.
    assert.equal((await admin.syncCourse('boss@example.com', saved.id)).added, 0);
    // Saving again keeps the outline; a free course never carries one.
    const again = await admin.saveCourse('boss@example.com', { ...admin.getCourse(saved.id), listPrice: 0 }, saved.id);
    assert.equal(again.listPrice, null);
    assert.equal(allCourses().find((x) => x.id === saved.id)!.listPrice, null, 'no regular price, no strike-through');
    assert.equal(allCourses().find((x) => x.id === saved.id)!.outline!.modules.length, 7);
  } finally { setExtraCourses([]); setExtraVideos([], []); }
});
