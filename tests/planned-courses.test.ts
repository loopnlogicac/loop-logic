// The course plan's premium courses go on the Premium page once, with outline and launch price.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { MemoryStore } from '../src/store/store.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { WatchService } from '../src/app/watch.ts';
import { AdminService } from '../src/app/admin.ts';
import { allCourses, everyCourse, getCourse, setExtraCourses } from '../src/content/courses.ts';
import { setExtraVideos } from '../src/content/videos.ts';
import { BONUS_TEMPLATE, OFF_SALE_UPDATE, PLANNED_COURSES } from '../src/content/planned-courses.ts';
import { getOutlineTemplate } from '../src/content/outline-templates.ts';
import { OrderService } from '../src/app/orders.ts';
import { bonusInfo } from '../web/premium-ui.js';

const make = (store: MemoryStore) => {
  const tutorials = new TutorialService(store, join(import.meta.dirname, '..', 'content-kit'));
  return new AdminService(store, tutorials, new WatchService(store), { adminEmails: ['boss@example.com'], youtubeKey: null, timers: false, seedPlannedCourses: true });
};

const ON_SALE = ['Structured Programming in C (CSE Core)', 'Data Structures (CSE Core)', 'Algorithms (CSE Core)', 'Database Management Systems (CSE Core)', 'OOP1: Object Oriented Programming 1 (CSE Core)', 'Python Programming: OOP2 (CSE Core)', 'Electronic Devices and Circuits (CSE Core)', 'Engineering Mathematics (CSE Core)'];

test('19 planned premium courses and the practice pass are made once with outline, price and options; eight are on sale; deleted ones stay deleted', async () => {
  const store = new MemoryStore();
  // an admin already made one by hand: it is kept, not duplicated
  const pre = make(store);
  await pre.init();
  try {
    assert.equal(PLANNED_COURSES.length, 20);
    assert.deepEqual(allCourses().filter((c) => c.access === 'paid').map((c) => c.title.en), ON_SALE, 'only these are listed');
    for (const p of PLANNED_COURSES) {
      assert.ok(getOutlineTemplate(p.template), p.template);
      assert.ok(p.price > 0 && (p.pass ? !p.listPrice : p.listPrice! > p.price), `${p.template}: prices`);
    }
    const paid = everyCourse().filter((c) => c.access === 'paid');
    assert.equal(paid.length, 20);
    assert.deepEqual(paid.slice(0, 3).map((c) => c.title.en), ['ML Foundations', 'ML Internship Bootcamp + Interview & Exam Prep', 'Data Analyst Track'], 'plan order');
    // editing a planned course keeps its place
    const first = (await store.listDocs('course')).find((d) => d.data.outlineTemplate === 'ml-foundations')!;
    await pre.saveCourse('boss@example.com', { ...first.data, price: 2200 }, first.id);
    assert.equal(everyCourse().filter((c) => c.access === 'paid')[0]!.title.en, 'ML Foundations');
    assert.equal(getCourse(first.id)!.unlisted, true, 'an edit does not put it back on sale');
    const boot = paid.find((c) => c.title.en.startsWith('ML Internship Bootcamp'))!;
    assert.equal(boot.price, '৳ 5,500');
    assert.equal(boot.listPrice, '৳ 8,000');
    assert.equal(boot.outline!.modules.length, 8);
    const pass = paid.find((c) => c.pass)!;
    assert.deepEqual(pre.interviewCourses(), [{ id: pass.id, price: 1500 }], 'the pass is what is sold, not the bootcamp');
    assert.deepEqual(pre.projectLabCourses(), [{ id: pass.id, price: 1500 }]);
    assert.equal(pre.certificateRule(boot.id), 'manual');
    assert.ok(paid.every((c) => c.outline && (c.pass || c.outline.modules.length >= 5) && /[ঀ-৿]/.test(c.blurb.bn)), 'every course has an outline and a Bangla description');
    assert.ok(pre.outlineTemplates().every((t) => t.usedBy?.published === true), 'every ready-made outline is now in use');

    // restart: nothing is added twice
    const again = make(store);
    await again.init();
    assert.equal(everyCourse().filter((c) => c.access === 'paid').length, 20);

    // an admin deletes one: a restart does not bring it back
    await again.deleteCourse('boss@example.com', boot.id);
    const third = make(store);
    await third.init();
    assert.equal(everyCourse().filter((c) => c.access === 'paid').length, 19);
    assert.ok(!everyCourse().some((c) => c.id === boot.id));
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
    assert.equal((await store.listDocs('course')).length, 20);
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

test('off sale: gone from every list and not for sale, but students who have it keep it, and an admin can put it back', async () => {
  const store = new MemoryStore();
  const admin = make(store);
  await admin.init();
  try {
    const id = (t: string) => admin.outlineTemplates().find((x) => x.id === t)!.usedBy!.id;
    const boot = id('ml-internship-bootcamp'), pass = id('project-lab-pass'), python = id(BONUS_TEMPLATE), c = id('cse-c-programming');
    for (const t of OFF_SALE_UPDATE.templates) assert.ok(!allCourses().some((x) => x.id === id(t)), t);
    const orders = new OrderService(store, admin);
    await admin.savePaymentSettings('boss@example.com', { bkash: { on: true, number: '01712345678' } });
    await assert.rejects(orders.page('new', 'new@example.com', true, boot, 'en'), /not for sale/);
    await assert.rejects(orders.quote('new', 'new@example.com', boot, ''), /not for sale/);

    // Someone who already had the bootcamp keeps it, with everything it opens.
    await admin.grantLearner('boss@example.com', boot, 'old', 'old@example.com');
    assert.equal(await admin.hasAccess('old', boot), true);
    assert.equal(await admin.opensFor('old', 'includesOffice'), true);
    assert.equal(await admin.opensFor('old', 'includesInterview'), true);
    assert.equal(await admin.hasAccess('old', python), true, 'and the free Python course');
    assert.equal((await orders.page('old', 'old@example.com', true, boot, 'en')).owned, true);

    // The pass opens the practice areas, and no course.
    const o = await orders.submit('p', 'p@example.com', true, pass, { method: 'bkash', trxId: 'PASS000001', senderLast4: '4321' });
    assert.equal(o.total, 1500);
    await orders.decide('boss@example.com', o.id, true, null, 1500);
    assert.equal(await admin.opensFor('p', 'includesOffice'), true);
    assert.equal(await admin.opensFor('p', 'includesInterview'), true);
    assert.equal(await admin.hasAccess('p', python), false, 'Python is free with courses, not with the pass');
    assert.equal(getCourse(pass)!.bonus, null);
    assert.deepEqual(admin.withBonusStudents([{ courseId: pass, learnerId: 'p' }]).map((g) => g.courseId), [pass]);
    assert.equal(await admin.opensFor('nobody', 'includesOffice'), false);

    // Back on sale with one switch, and a restart does not hide it again.
    await admin.saveCourse('boss@example.com', { ...admin.getCourse(boot), offSale: false }, boot);
    assert.ok(allCourses().some((x) => x.id === boot));
    assert.equal(admin.projectLabCourses()[0]!.id, pass, 'the pass is still offered first');
    await make(store).init();
    assert.ok(allCourses().some((x) => x.id === boot));
    assert.equal(getCourse(c)!.unlisted, undefined);
  } finally { setExtraCourses([]); setExtraVideos([], []); }
});

test('new outlines and tutorial links reach courses that already exist, once', async () => {
  const store = new MemoryStore();
  await make(store).init();
  try {
    const at = async (template: string) => (await store.listDocs('course')).find((d) => d.data.outlineTemplate === template)!;
    const d = await at('cse-algorithms');
    await store.putDoc({ ...d, data: { ...d.data, outlineText: 'Level: Old', outline: null, linkedTrack: null, price: 1234 } });
    const seeded = (await store.getDoc('site', 'planned-courses'))!;
    await store.putDoc({ ...seeded, data: { seeded: seeded.data.seeded, priceUpdate: seeded.data.priceUpdate } });
    await make(store).init();
    const now = await at('cse-algorithms');
    assert.equal(now.data.outlineText, getOutlineTemplate('cse-algorithms')!.text);
    assert.equal(now.data.price, 1234, 'nothing else changes');
    const shown = getCourse(now.id)!;
    assert.equal(shown.track, 'algorithms');
    assert.equal(shown.outline!.modules.length, 12);
    await store.putDoc({ ...now, data: { ...now.data, outlineText: 'Level: Edited by the admin' } });
    await make(store).init();
    assert.equal((await at('cse-algorithms')).data.outlineText, 'Level: Edited by the admin');
  } finally { setExtraCourses([]); setExtraVideos([], []); }
});

test('the site hides an off-sale course from visitors and opens it for its students', async () => {
  const { createApp } = await import('../src/server/app.ts');
  const { LearnerService } = await import('../src/app/learner.ts');
  const store = new MemoryStore();
  const admin = make(store);
  await admin.init();
  const orders = new OrderService(store, admin);
  const auth = { mode: 'hybrid', async identify(req: any) { const w = String(req.headers.authorization ?? '').slice(7); return w ? { learnerId: w, email: `${w}@example.com`, signedIn: true } : { learnerId: 'anon', email: null, signedIn: false }; } };
  const app = createApp({ store, admin, orders, auth, watch: new WatchService(store), learner: new LearnerService(store, null as any, null as any), publicDir: join(import.meta.dirname, '..', 'web'), config: {} } as any);
  await new Promise<void>((r) => app.listen(0, '127.0.0.1', () => r()));
  const get = (path: string, who?: string) => fetch(`http://127.0.0.1:${(app.address() as { port: number }).port}${path}`, { headers: who ? { authorization: `Bearer ${who}` } : {} });
  try {
    const id = (t: string) => admin.outlineTemplates().find((x) => x.id === t)!.usedBy!.id;
    const boot = id('ml-internship-bootcamp');
    await admin.grantLearner('boss@example.com', boot, 'old', 'old@example.com');
    const url = `/api/courses/${boot}`;
    assert.deepEqual(await Promise.all([get(url), get(url, 'new'), get(url, 'old'), get(url, 'boss')].map(async (r) => (await r).status)), [404, 404, 200, 200]);
    assert.deepEqual(await Promise.all([get(`${url}/videos`), get(`${url}/videos`, 'old')].map(async (r) => (await r).status)), [404, 200]);
    const list = await (await get('/api/courses?lang=en')).json();
    assert.deepEqual(list.courses.filter((c: any) => c.access === 'paid').map((c: any) => c.title), ON_SALE);
    assert.ok((await (await get('/api/my-course-access', 'old')).json()).owned.includes(boot));
    const algo = await (await get(`/api/courses/${id('cse-algorithms')}?lang=en`)).json();
    assert.deepEqual([algo.track, algo.outline.modules.length], ['algorithms', 12]);
    assert.equal((await get(`/api/courses/${id('project-lab-pass')}`)).status, 200, 'the pass page is open to everyone');
  } finally { app.close(); setExtraCourses([]); setExtraVideos([], []); }
});
