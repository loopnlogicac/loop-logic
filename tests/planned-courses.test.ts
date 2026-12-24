// The course plan's premium courses go on the Premium page once, with outline and launch price.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { MemoryStore } from '../src/store/store.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { WatchService } from '../src/app/watch.ts';
import { AdminService } from '../src/app/admin.ts';
import { allCourses, setExtraCourses } from '../src/content/courses.ts';
import { setExtraVideos } from '../src/content/videos.ts';
import { BONUS_TEMPLATE, PLANNED_COURSES } from '../src/content/planned-courses.ts';
import { getOutlineTemplate } from '../src/content/outline-templates.ts';
import { OrderService } from '../src/app/orders.ts';
import { bonusInfo } from '../web/premium-ui.js';

const make = (store: MemoryStore) => {
  const tutorials = new TutorialService(store, join(import.meta.dirname, '..', 'content-kit'));
  return new AdminService(store, tutorials, new WatchService(store), { adminEmails: ['boss@example.com'], youtubeKey: null, timers: false, seedPlannedCourses: true });
};

test('19 planned premium courses are published once with outline, price and options; deleted ones stay deleted', async () => {
  const store = new MemoryStore();
  // an admin already made one by hand: it is kept, not duplicated
  const pre = make(store);
  await pre.init();
  try {
    assert.equal(PLANNED_COURSES.length, 19);
    for (const p of PLANNED_COURSES) {
      assert.ok(getOutlineTemplate(p.template), p.template);
      assert.ok(p.price > 0 && p.listPrice > p.price, `${p.template}: prices`);
    }
    const paid = allCourses().filter((c) => c.access === 'paid');
    assert.equal(paid.length, 19);
    assert.deepEqual(paid.slice(0, 3).map((c) => c.title.en), ['ML Foundations', 'ML Internship Bootcamp + Interview & Exam Prep', 'Data Analyst Track'], 'plan order');
    // editing a planned course keeps its place
    const first = (await store.listDocs('course')).find((d) => d.data.outlineTemplate === 'ml-foundations')!;
    await pre.saveCourse('boss@example.com', { ...first.data, price: 2200 }, first.id);
    assert.equal(allCourses().filter((c) => c.access === 'paid')[0]!.title.en, 'ML Foundations');
    const boot = paid.find((c) => c.title.en.startsWith('ML Internship Bootcamp'))!;
    assert.equal(boot.price, '৳ 5,500');
    assert.equal(boot.listPrice, '৳ 8,000');
    assert.equal(boot.outline!.modules.length, 8);
    assert.deepEqual(pre.interviewCourses().map((c) => c.id), [boot.id]);
    assert.ok(pre.projectLabCourses().some((c) => c.id === boot.id));
    assert.equal(pre.certificateRule(boot.id), 'manual');
    assert.ok(paid.every((c) => c.outline && c.outline.modules.length >= 5 && /[ঀ-৿]/.test(c.blurb.bn)), 'every course has an outline and a Bangla description');
    assert.ok(pre.outlineTemplates().every((t) => t.usedBy?.published === true), 'every ready-made outline is now in use');

    // restart: nothing is added twice
    const again = make(store);
    await again.init();
    assert.equal(allCourses().filter((c) => c.access === 'paid').length, 19);

    // an admin deletes one: a restart does not bring it back
    await again.deleteCourse('boss@example.com', boot.id);
    const third = make(store);
    await third.init();
    assert.equal(allCourses().filter((c) => c.access === 'paid').length, 18);
    assert.ok(!allCourses().some((c) => c.id === boot.id));
  } finally { setExtraCourses([]); setExtraVideos([], []); }
});

test('a course an admin already created with the same name is left alone', async () => {
  const store = new MemoryStore();
  const plain = new AdminService(store, new TutorialService(store, join(import.meta.dirname, '..', 'content-kit')), new WatchService(store), { adminEmails: ['boss@example.com'], youtubeKey: null, timers: false });
  await plain.init();
  try {
    const mine = await plain.saveCourse('boss@example.com', { access: 'paid', title: { en: 'Data Analyst Track' }, price: 999, published: false });
    const seeded = make(store);
    await seeded.init();
    const das = (await store.listDocs('course')).filter((d) => d.data.title.en === 'Data Analyst Track');
    assert.equal(das.length, 1);
    assert.equal(das[0]!.id, mine.id);
    assert.equal(das[0]!.data.price, 999, 'the admin’s price is kept');
    assert.equal((await store.listDocs('course')).length, 19);
  } finally { setExtraCourses([]); setExtraVideos([], []); }
});

test('a price change in the plan reaches courses that already exist, once; later admin prices are kept', async () => {
  const store = new MemoryStore();
  const first = make(store);
  await first.init();
  try {
    // The site as it was before the change: old prices, and no record of this update.
    const at = async (template: string) => (await store.listDocs('course')).find((d) => d.data.outlineTemplate === template)!;
    for (const t of ['cse-c-programming', 'cse-data-structures', 'cse-algorithms', 'cse-dbms']) { const d = await at(t); await store.putDoc({ ...d, data: { ...d.data, price: 1200, instructor: 'Kept' } }); }
    const seeded = (await store.getDoc('site', 'planned-courses'))!;
    await store.putDoc({ ...seeded, data: { seeded: seeded.data.seeded, at: seeded.data.at } });

    const second = make(store);
    await second.init();
    const price = async (t: string) => { const d = await at(t); return [d.data.price, d.data.listPrice]; };
    assert.deepEqual(await price('cse-c-programming'), [1530, 2000]);
    assert.deepEqual(await price('cse-data-structures'), [1350, 2000]);
    assert.deepEqual(await price('cse-algorithms'), [1700, 2000]);
    assert.deepEqual(await price('cse-dbms'), [1530, 2000]);
    assert.deepEqual(await price('cse-oop-java'), [1600, 2000]);
    assert.deepEqual(await price('cse-oop-python'), [1000, 1500]);
    assert.deepEqual(await price('cse-electronic-devices'), [1350, 2000]);
    assert.deepEqual(await price('cse-engineering-math'), [1350, 2000]);
    assert.equal((await at('cse-dbms')).data.instructor, 'Kept', 'only the prices change');
    assert.equal(allCourses().find((c) => c.title.en === 'Algorithms (CSE Core)')!.price, '৳ 1,700');

    const c = await at('cse-c-programming');
    await second.saveCourse('boss@example.com', { ...c.data, price: 1400 }, c.id);
    await make(store).init();
    assert.deepEqual(await price('cse-c-programming'), [1400, 2000], 'a restart does not undo the admin');
  } finally { setExtraCourses([]); setExtraVideos([], []); }
});

test('the Python course comes free with every other Premium course, and really opens', async () => {
  const store = new MemoryStore();
  const admin = make(store);
  await admin.init();
  try {
    const id = (t: string) => admin.outlineTemplates().find((x) => x.id === t)!.usedBy!.id;
    const python = id(BONUS_TEMPLATE), c = id('cse-c-programming'), dbms = id('cse-dbms');
    const paid = allCourses().filter((x) => x.access === 'paid');
    assert.ok(paid.every((x) => (x.id === python ? x.freeWithOthers && !x.bonus : x.bonus?.id === python && !x.freeWithOthers)), 'on every Premium course except Python');

    await admin.grantLearner('boss@example.com', c, 'stu', 'stu@example.com');
    assert.equal(await admin.hasAccess('stu', python), true);
    assert.equal(await admin.hasAccess('stu', dbms), false, 'only Python is free');
    assert.equal(await admin.hasAccess('other', python), false);
    const orders = new OrderService(store, admin);
    assert.deepEqual((await orders.myAccess('stu', true, paid.map((x) => x.id))).owned.sort(), [c, python].sort());
    const page = await orders.page('other', null, false, c, 'bn');
    assert.equal(page.bonus?.id, python);
    assert.match(bonusInfo(page, 'bn')!.text, /পাইথন কোর্স সম্পূর্ণ ফ্রি/);
    assert.match(bonusInfo(await orders.page('other', null, false, python, 'en'), 'en')!.text, /any other Premium course/);
    // The Python course's own student list includes them, once.
    const grants = (await store.listDocs('grant')).map((g) => g.data);
    assert.deepEqual(admin.withBonusStudents(grants).filter((g) => g.courseId === python).map((g) => g.learnerId), ['stu']);

    // Buying Python alone opens nothing else; losing the paid course closes the free one.
    await admin.grantLearner('boss@example.com', python, 'py', 'py@example.com');
    assert.equal(await admin.hasAccess('py', c), false);
    await admin.revokeAccess('boss@example.com', c, 'stu');
    assert.equal(await admin.hasAccess('stu', python), false);

    // No published Python course: no promise on any page.
    await admin.saveCourse('boss@example.com', { ...admin.getCourse(python), published: false }, python);
    assert.ok(allCourses().every((x) => !x.bonus));
    assert.equal(bonusInfo(await orders.page('other', null, false, c, 'en')), null);
  } finally { setExtraCourses([]); setExtraVideos([], []); }
});
