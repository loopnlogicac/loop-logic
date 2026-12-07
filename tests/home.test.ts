// The top of the student dashboard: continue card, Premium courses, tutorial progress, coding,
// the next contest and unfinished class assignments, all from what the student did.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { MemoryStore } from '../src/store/store.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { WatchService } from '../src/app/watch.ts';
import { VideoExtrasService } from '../src/app/video-extras.ts';
import { AdminService, type YtFetch } from '../src/app/admin.ts';
import { OrderService } from '../src/app/orders.ts';
import { JudgeService } from '../src/app/judge.ts';
import { ContestService } from '../src/app/contests.ts';
import { ClassService, type Staff } from '../src/app/classes.ts';
import { HomeService } from '../src/app/home.ts';
import { loadBuiltInProblems } from '../src/content/problems.ts';
import type { RunBackend } from '../src/app/runner.ts';

const kit = join(import.meta.dirname, '..', 'content-kit');
const BOSS = 'boss@example.com';
const teacher: Staff = { learnerId: 't-1', email: 'teacher@uni.edu.bd', role: 'instructor' };
const yt: YtFetch = async (url) => {
  const u = new URL(url);
  const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
  const tag = (u.searchParams.get('playlistId') ?? u.searchParams.get('id') ?? 'x').slice(-3);
  if (u.pathname.endsWith('/playlists')) return ok({ items: [{ snippet: { title: `Course ${tag}`, channelId: 'UC1' } }] });
  if (u.pathname.endsWith('/playlistItems')) return ok({ items: ['a', 'b', 'c', 'd'].map((x) => ({ contentDetails: { videoId: `h${tag}0000000${x}` }, status: { privacyStatus: 'unlisted' } })) });
  return ok({ items: (u.searchParams.get('id') ?? '').split(',').map((id) => ({ id, snippet: { title: `Video ${id.slice(-1)}`, channelId: 'UC1' }, contentDetails: { duration: 'PT10M' } })) });
};
const sandbox: RunBackend = { name: 'fake', async run(_l, code, stdin) { return { status: 'ok', stdout: String(new Function('input', code)(stdin)), stderr: '', compileOutput: '', exitCode: 0, timeMs: 5, memoryKb: 1 }; } };

async function setup() {
  const store = new MemoryStore();
  const tutorials = new TutorialService(store, kit);
  const extras = new VideoExtrasService(store);
  const watch = new WatchService(store, extras);
  const admin = new AdminService(store, tutorials, watch, { adminEmails: [BOSS], youtubeKey: 'k', fetchImpl: yt, timers: false });
  await admin.init();
  const course = await admin.saveCourse(BOSS, { access: 'paid', title: { en: 'Algorithms Premium', bn: 'অ্যালগরিদম প্রিমিয়াম' }, price: 1000, playlist: 'PLalgoHome0a01', published: true, batchStart: '2099-01-15', batchDays: { en: 'Fri & Sat, 8 pm' } });
  const other = await admin.saveCourse(BOSS, { access: 'paid', title: { en: 'ML Premium' }, price: 800, playlist: 'PLmlHome000b02', published: true });
  await admin.savePaymentSettings(BOSS, { bkash: { on: true, number: '01712345678' } });
  const orders = new OrderService(store, admin);
  let clock = Date.now() + 3_600_000; // the judge's clock runs ahead, so a submission is the latest thing
  const judge = new JudgeService(store, sandbox, loadBuiltInProblems(kit), { now: () => new Date(clock) });
  const contests = new ContestService(store, judge, { now: () => new Date(clock) });
  const classes = new ClassService(store, tutorials, extras, { minGroup: 3 });
  const home = new HomeService({ store, tutorials, watch, orders, judge, contests, classes });
  return { store, tutorials, watch, admin, orders, judge, contests, classes, home, course, other, tick: (ms: number) => { clock += ms; } };
}

test('a new student sees an empty dashboard top, with a first problem suggested', async () => {
  const { home } = await setup();
  const d = await home.summary('s-0', true, 'en');
  assert.equal(d.continue, null);
  assert.deepEqual(d.premium, []);
  assert.deepEqual(d.tutorials, []);
  assert.equal(d.coding!.solved, 0);
  assert.equal(d.coding!.next!.id, 'taka-total');
  assert.deepEqual(d.assignments, []);
  const guest = await home.summary('anon', false, 'en');
  assert.equal(guest.coding, null);
});

test('the dashboard gathers courses, tutorials, coding, the next contest and assignments', async () => {
  const { home, tutorials, watch, admin, orders, judge, contests, classes, course, other } = await setup();
  // Premium: one bought (1 of 4 videos watched), one with a payment being checked.
  await admin.grantLearner(BOSS, course.id, 's-1', 's1@x.com');
  const v = await watch.view(course.id, 's-1', 'en');
  await watch.mark(course.id, 's-1', { videoId: v.sections[0]!.items[0]!.id, watched: true });
  await orders.submit('s-1', 's1@x.com', true, other.id, { method: 'bkash', trxId: 'HOME000001', senderLast4: '1234' });
  await sleep(5);
  // Tutorials: two topics read in Data Structures.
  await tutorials.recordActivity('s-1', { kind: 'view', track: 'data-structures', topic: 'ds-introduction' });
  await sleep(5);
  await tutorials.recordActivity('s-1', { kind: 'view', track: 'data-structures', topic: 'ds-complexity-basics' });
  // A class assignment: the reading is done, the quiz is not.
  const c = await classes.saveClass(teacher, { name: 'DS Sec A', track: 'data-structures' });
  await classes.join('s-1', 's1@x.com', true, c.code);
  const due = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  await classes.saveAssignment(teacher, c.id, { title: 'Week 1', due, items: [{ kind: 'read', topic: 'ds-introduction' }, { kind: 'quiz', topic: 'ds-c-review' }] });

  let d = await home.summary('s-1', true, 'en');
  assert.deepEqual(d.premium.map((p) => [p.title, p.state, p.watched, p.total]), [['Algorithms Premium', 'owned', 1, 4], ['ML Premium', 'pending', 0, 4]]);
  assert.equal(d.premium[0]!.batchStart, '2099-01-15');
  assert.equal(d.premium[0]!.nextUp, v.sections[0]!.items[1]!.id, 'continue from the first unwatched video');
  assert.equal(d.premium[1]!.nextUp, null, 'no locked video is offered while the payment is checked');
  assert.equal(d.tutorials[0]!.title, 'Data Structures');
  assert.equal(d.tutorials[0]!.read, 2);
  assert.equal(d.tutorials[0]!.next!.id, 'ds-c-review');
  assert.equal(d.continue!.kind, 'tutorial', 'the tutorial was the latest thing');
  assert.match(d.continue!.href, /topic=ds-c-review/);
  assert.equal(d.assignments.length, 1);
  assert.deepEqual([d.assignments[0]!.done, d.assignments[0]!.total, d.assignments[0]!.soon], [1, 2, true]);
  assert.equal(d.assignments[0]!.next!.topic, 'ds-c-review');

  // Coding: a solve, then a wrong answer on another problem, which becomes the latest thing.
  const answers = (id: string) => `return ${JSON.stringify(judge.find(id)!.tests.map((x) => x.out).join('\n'))}`;
  await judge.submit('taka-total', 's-1', true, { language: 'python', code: answers('taka-total') });
  await judge.submit('exam-grade', 's-1', true, { language: 'python', code: 'return "A"' });
  await contests.save(BOSS, { title: { en: 'December Monthly' }, start: new Date(Date.now() + 2 * 86_400_000).toISOString(), minutes: 120, problems: ['range-sum'], published: true });
  d = await home.summary('s-1', true, 'en');
  assert.deepEqual([d.coding!.points, d.coding!.solved, d.coding!.rank], [10, 1, null], 'no rank without a public name');
  assert.equal(d.coding!.next!.id, 'even-or-odd');
  assert.equal(d.continue!.kind, 'problem');
  assert.equal(d.continue!.title, 'Exam grade');
  assert.equal(d.contest!.title, 'December Monthly');
  await judge.setHandle('s-1', true, { handle: 'Rafi' });
  assert.equal((await home.summary('s-1', true, 'en')).coding!.rank, 1);
  // Solving it moves the card on: the latest unfinished thing is shown instead.
  await judge.submit('exam-grade', 's-1', true, { language: 'python', code: answers('exam-grade') });
  assert.notEqual((await home.summary('s-1', true, 'en')).continue!.kind, 'problem');
});

test('the continue card offers the next video of the course watched last', async () => {
  const { home, watch, admin, course } = await setup();
  await admin.grantLearner(BOSS, course.id, 's-2', 's2@x.com');
  const v = await watch.view(course.id, 's-2', 'en');
  await watch.mark(course.id, 's-2', { videoId: v.sections[0]!.items[0]!.id, watched: true });
  const d = await home.summary('s-2', true, 'bn');
  assert.equal(d.continue!.kind, 'premium');
  assert.equal(d.continue!.context, 'অ্যালগরিদম প্রিমিয়াম');
  assert.equal(d.continue!.title, 'Video b');
  assert.match(d.continue!.href, /watch\.html\?course=.*&v=/);
});
