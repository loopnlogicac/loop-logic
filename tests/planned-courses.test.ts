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
import { PLANNED_COURSES } from '../src/content/planned-courses.ts';
import { getOutlineTemplate } from '../src/content/outline-templates.ts';

const make = (store: MemoryStore) => {
  const tutorials = new TutorialService(store, join(import.meta.dirname, '..', 'content-kit'));
  return new AdminService(store, tutorials, new WatchService(store), { adminEmails: ['boss@example.com'], youtubeKey: null, timers: false, seedPlannedCourses: true });
};

test('15 planned premium courses are published once with outline, price and options; deleted ones stay deleted', async () => {
  const store = new MemoryStore();
  // an admin already made one by hand: it is kept, not duplicated
  const pre = make(store);
  await pre.init();
  try {
    assert.equal(PLANNED_COURSES.length, 15);
    for (const p of PLANNED_COURSES) {
      assert.ok(getOutlineTemplate(p.template), p.template);
      assert.ok(p.price > 0 && p.listPrice > p.price, `${p.template}: prices`);
    }
    const paid = allCourses().filter((c) => c.access === 'paid');
    assert.equal(paid.length, 15);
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
    assert.equal(allCourses().filter((c) => c.access === 'paid').length, 15);

    // an admin deletes one: a restart does not bring it back
    await again.deleteCourse('boss@example.com', boot.id);
    const third = make(store);
    await third.init();
    assert.equal(allCourses().filter((c) => c.access === 'paid').length, 14);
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
    assert.equal((await store.listDocs('course')).length, 15);
  } finally { setExtraCourses([]); setExtraVideos([], []); }
});
