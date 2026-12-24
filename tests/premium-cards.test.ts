// Premium page cards: sections by audience, an honest launch-price label, the next batch and the instructor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { MemoryStore } from '../src/store/store.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { WatchService } from '../src/app/watch.ts';
import { AdminService } from '../src/app/admin.ts';
import { allCourses, everyCourse, premiumGroup, setExtraCourses } from '../src/content/courses.ts';
import { setExtraVideos } from '../src/content/videos.ts';
import { premiumFacts } from '../src/app/learner.ts';
import { iconKey, iconSvg, ICON_KEYS } from '../web/subject-icons.js';
import { groupOf, launchLabel, batchLine, fmtDay } from '../web/premium-ui.js';

const make = (store: MemoryStore, seed = true) => {
  const tutorials = new TutorialService(store, join(import.meta.dirname, '..', 'content-kit'));
  return new AdminService(store, tutorials, new WatchService(store), { adminEmails: ['boss@example.com'], youtubeKey: null, timers: false, seedPlannedCourses: seed });
};
const PHOTO = `data:image/jpeg;base64,${Buffer.from('fake-jpeg-bytes').toString('base64')}`;

test('every planned course lands in its audience section; an admin can move one', async () => {
  const store = new MemoryStore();
  const admin = make(store);
  await admin.init();
  try {
    const paid = everyCourse().filter((c) => c.access === 'paid' && !c.pass);
    const by = (g: string) => paid.filter((c) => c.group === g).map((c) => c.title.en);
    assert.equal(by('cse').length, 9);
    assert.equal(by('career').length, 5);
    assert.equal(by('juniors').length, 4);
    assert.deepEqual(by('research'), ['Research Methods for CS and AI']);
    const doc = (await store.listDocs('course')).find((d) => d.data.outlineTemplate === 'research-methods')!;
    await admin.saveCourse('boss@example.com', { ...doc.data, group: 'career' }, doc.id);
    assert.equal(everyCourse().find((c) => c.id === doc.id)!.group, 'career', 'the admin choice wins');
    await admin.saveCourse('boss@example.com', { ...doc.data, group: 'nonsense' }, doc.id);
    assert.equal(everyCourse().find((c) => c.id === doc.id)!.group, 'research', 'unknown section: back to automatic');
  } finally { setExtraCourses([]); setExtraVideos([], []); }
});

test('group rule: admin choice, then outline, then subject', () => {
  assert.equal(premiumGroup({ group: 'juniors', outlineTemplate: 'cse-dbms' }), 'juniors');
  assert.equal(premiumGroup({ outlineTemplate: 'cse-dbms' }), 'cse');
  assert.equal(premiumGroup({ outlineTemplate: 'junior-cp-level-2' }), 'juniors');
  assert.equal(premiumGroup({ outlineTemplate: 'deep-learning-foundations' }), 'career');
  assert.equal(premiumGroup({ subject: 'cse' }), 'cse');
  assert.equal(premiumGroup({ subject: 'physics' }), 'other');
});

test('next batch, class days, launch-price end and instructor photo: saved, shown while ahead, photo served', async () => {
  const store = new MemoryStore();
  const admin = make(store, false);
  await admin.init();
  try {
    const out = await admin.saveCourse('boss@example.com', {
      access: 'paid', title: { en: 'Algorithms (CSE Core)', bn: '' }, subject: 'cse', price: 1200, listPrice: 2000, published: true,
      instructor: 'Md Adib Yasir', batchStart: '2027-01-15', batchDays: { en: 'Fri & Sat, 8 pm', bn: 'শুক্র ও শনি, রাত ৮টা' }, offerEnds: '2026-12-31', instructorPhoto: PHOTO,
    });
    const c = allCourses().find((x) => x.id === out.id)!;
    assert.equal(c.batchStart, '2027-01-15');
    assert.equal(c.offerEnds, '2026-12-31');
    assert.match(c.instructorPhoto!, new RegExp(`^/api/courses/${out.id}/instructor-photo\\?v=[0-9a-f]{10}$`), 'a URL, not the picture, goes in the catalog');
    const shown = premiumFacts(c, 'bn', new Date('2026-12-07T00:00:00Z'));
    assert.deepEqual([shown.batchStart, shown.batchDays, shown.offerEnds, shown.instructor], ['2027-01-15', 'শুক্র ও শনি, রাত ৮টা', '2026-12-31', 'Md Adib Yasir']);
    const later = premiumFacts(c, 'en', new Date('2027-02-01T00:00:00Z'));
    assert.equal(later.batchStart, null, 'a batch that has started is not advertised as upcoming');
    assert.equal(later.offerEnds, null, 'an offer that ended is not shown as running');
    const photo = admin.instructorPhoto(out.id)!;
    assert.equal(photo.mime, 'image/jpeg');
    assert.equal(photo.body.toString(), 'fake-jpeg-bytes');
    // saving without the photo field keeps it; an empty value removes it
    const doc = (await store.listDocs('course')).find((d) => d.id === out.id)!;
    const { instructorPhoto: _drop, ...rest } = doc.data;
    await admin.saveCourse('boss@example.com', rest, out.id);
    assert.ok(admin.instructorPhoto(out.id), 'kept');
    await admin.saveCourse('boss@example.com', { ...rest, instructorPhoto: '' }, out.id);
    assert.equal(admin.instructorPhoto(out.id), null, 'removed');
    // bad input
    await assert.rejects(admin.saveCourse('boss@example.com', { ...rest, instructorPhoto: 'https://evil.example/x.jpg' }, out.id), /JPEG, PNG or WebP/);
    await assert.rejects(admin.saveCourse('boss@example.com', { ...rest, instructorPhoto: `data:image/svg+xml;base64,${Buffer.from('<svg/>').toString('base64')}` }, out.id), /JPEG, PNG or WebP/, 'no SVG (it can carry script)');
    await admin.saveCourse('boss@example.com', { ...rest, listPrice: null, offerEnds: '2026-12-31', batchStart: '15/01/2027' }, out.id);
    const plain = allCourses().find((x) => x.id === out.id)!;
    assert.equal(plain.offerEnds, null, 'no regular price, no launch offer');
    assert.equal(plain.batchStart, null, 'dates must be YYYY-MM-DD');
    // drafts do not serve their photo
    await admin.saveCourse('boss@example.com', { ...rest, instructorPhoto: PHOTO, published: false }, out.id);
    assert.equal(admin.instructorPhoto(out.id), null);
  } finally { setExtraCourses([]); setExtraVideos([], []); }
});

test('card wording: a launch price is called a launch price, with its end date only when set', () => {
  const now = new Date('2026-12-07T00:00:00Z');
  assert.equal(launchLabel({ listPrice: '৳ 2,000' }, 'en', now), 'Launch price');
  assert.equal(launchLabel({ listPrice: '৳ 2,000', offerEnds: '2026-12-31' }, 'en', now), 'Launch price until 31 Dec');
  assert.match(launchLabel({ listPrice: '৳ 2,000', offerEnds: '2026-12-31' }, 'bn', now)!, /পর্যন্ত লঞ্চ মূল্য$/);
  assert.equal(launchLabel({ listPrice: null }, 'en', now), null, 'no regular price, no label');
  assert.equal(batchLine({ batchStart: '2027-01-15', batchDays: 'Fri & Sat, 8 pm' }, 'en', now), 'Starts 15 Jan 2027 · Fri & Sat, 8 pm', 'next year shows the year');
  assert.equal(batchLine({ batchDays: 'Fri & Sat, 8 pm' }, 'en', now), 'Fri & Sat, 8 pm');
  assert.equal(batchLine({}, 'en', now), null);
  assert.equal(fmtDay('2026-12-20', 'en', now), '20 Dec');
  assert.equal(groupOf({ group: 'juniors' }), 'juniors');
  assert.equal(groupOf({ group: 'x' }), 'other');
});

test('subject icons instead of letter tiles', () => {
  const k = (title: string, extra: object = {}) => iconKey({ title, ...extra });
  assert.equal(k('Structured Programming in C (CSE Core)'), 'c');
  assert.equal(k('Data Structures (CSE Core)'), 'ds');
  assert.equal(k('Database Management Systems (CSE Core)'), 'db');
  assert.equal(k('ML Internship Bootcamp + Interview & Exam Prep'), 'ml');
  assert.equal(k('Deep Learning Foundations'), 'dl');
  assert.equal(k('From Prompts to Agents'), 'agent');
  assert.equal(k('Code Champs Level 1: Explorer (Class 3–5)'), 'junior');
  assert.equal(k('Research Methods for CS and AI'), 'research');
  assert.equal(k('Physics II', { code: 'PHY102' }), 'physics');
  assert.equal(k('Something new', { subject: 'eee' }), 'eee', 'subject fallback');
  assert.equal(k('Something new'), 'book');
  for (const key of ICON_KEYS) assert.match(iconSvg(key), /^<svg [^>]*aria-hidden="true">.+<\/svg>$/, key);
});
