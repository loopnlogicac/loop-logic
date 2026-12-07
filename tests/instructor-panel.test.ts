// Instructor panel: Premium courses linked to instructor accounts, coding problems in class assignments,
// class leaderboards, class-only contests, instructors' own problems and "needs attention".

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { MemoryStore } from '../src/store/store.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { WatchService } from '../src/app/watch.ts';
import { VideoExtrasService } from '../src/app/video-extras.ts';
import { AdminService, type YtFetch } from '../src/app/admin.ts';
import { OrderService } from '../src/app/orders.ts';
import { ReviewService } from '../src/app/reviews.ts';
import { CertificateService } from '../src/app/certificates.ts';
import { JudgeService } from '../src/app/judge.ts';
import { ContestService } from '../src/app/contests.ts';
import { ClassService, type Staff } from '../src/app/classes.ts';
import { TeachingService } from '../src/app/teaching.ts';
import { loadBuiltInProblems } from '../src/content/problems.ts';
import type { RunBackend } from '../src/app/runner.ts';

const kit = join(import.meta.dirname, '..', 'content-kit');
const BOSS = 'boss@example.com';
const teacher: Staff = { learnerId: 't-1', email: 'teacher@uni.edu.bd', role: 'instructor' };
const other: Staff = { learnerId: 't-2', email: 'other@uni.edu.bd', role: 'instructor' };
const yt: YtFetch = async (url) => {
  const u = new URL(url);
  const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
  const tag = (u.searchParams.get('playlistId') ?? u.searchParams.get('id') ?? 'x').slice(-3);
  if (u.pathname.endsWith('/playlists')) return ok({ items: [{ snippet: { title: `Course ${tag}`, channelId: 'UC1' } }] });
  if (u.pathname.endsWith('/playlistItems')) return ok({ items: ['a', 'b'].map((x) => ({ contentDetails: { videoId: `i${tag}0000000${x}` }, status: { privacyStatus: 'unlisted' } })) });
  return ok({ items: (u.searchParams.get('id') ?? '').split(',').map((id) => ({ id, snippet: { title: `Video ${id.slice(-1)}`, channelId: 'UC1' }, contentDetails: { duration: 'PT10M' } })) });
};
// The fake sandbox runs the "code" as a JS function body that gets the whole input.
const sandbox: RunBackend = { name: 'fake', async run(_l, code, stdin) { return { status: 'ok', stdout: String(new Function('input', code)(stdin)), stderr: '', compileOutput: '', exitCode: 0, timeMs: 5, memoryKb: 1 }; } };

async function setup() {
  const store = new MemoryStore();
  let clock = Date.parse('2026-12-07T10:00:00Z');
  const now = () => new Date(clock);
  const tutorials = new TutorialService(store, kit);
  const extras = new VideoExtrasService(store);
  const watch = new WatchService(store, extras);
  const admin = new AdminService(store, tutorials, watch, { adminEmails: [BOSS], youtubeKey: 'k', fetchImpl: yt, timers: false, now });
  await admin.init();
  const course = await admin.saveCourse(BOSS, { access: 'paid', title: { en: 'Algorithms Premium' }, price: 1000, playlist: 'PLalgoTeach001', published: true, seats: 10, certificate: 'manual', instructorEmails: ` ${teacher.email.toUpperCase()} ` });
  await admin.savePaymentSettings(BOSS, { bkash: { on: true, number: '01712345678' } });
  const orders = new OrderService(store, admin, { now });
  const reviews = new ReviewService(store, { access: (l, c) => admin.hasAccess(l, c), watched: (l, c) => watch.watchedCount(c, l), now });
  const certificates = new CertificateService({ store, watch, ruleFor: (id) => admin.certificateRule(id) });
  const judge = new JudgeService(store, sandbox, loadBuiltInProblems(kit), { now });
  const contests = new ContestService(store, judge, { now });
  const classes = new ClassService(store, tutorials, extras, { minGroup: 3, now });
  classes.setCoding(judge, contests);
  contests.setClassLink(classes);
  judge.setClassAccess((p, l) => classes.problemSetFor(p, l));
  const teaching = new TeachingService({ store, admin, watch, orders, certificates, classes, now });
  const answers = (id: string) => `return ${JSON.stringify(judge.find(id)!.tests.map((x) => x.out).join('\n'))}`;
  return { store, admin, watch, orders, reviews, certificates, judge, contests, classes, teaching, course, answers, tick: (ms: number) => { clock += ms; }, now };
}

test('an admin links a Premium course to an instructor, who sees its students, progress and reviews', async () => {
  const { admin, watch, orders, reviews, teaching, course } = await setup();
  assert.deepEqual((admin.getCourse(course.id) as any).instructorEmails, [teacher.email]);
  assert.equal(admin.roleOf(teacher.email), 'instructor', 'linking a course gives the instructor role');
  await assert.rejects(admin.saveCourse(BOSS, { ...admin.getCourse(course.id), instructorEmails: 'teacher@uni.edu.bd, not-an-email' }, course.id), (e: any) => e.status === 400);

  await admin.grantLearner(BOSS, course.id, 's-1', 's1@x.com');
  await admin.grantLearner(BOSS, course.id, 's-2', 's2@x.com');
  const v = await watch.view(course.id, 's-1', 'en');
  for (const it of v.sections[0]!.items) await watch.mark(course.id, 's-1', { videoId: it.id, watched: true });
  await orders.submit('s-3', 's3@x.com', true, course.id, { method: 'bkash', trxId: 'TEACH00001', senderLast4: '1234' });
  await reviews.save(course.id, 's-1', 's1@x.com', true, { stars: 2, name: 'Rafi', text: 'Too fast for me.' });

  const mine = await teaching.myCourses(teacher);
  assert.deepEqual(mine.courses.map((c) => [c.title, c.students, c.waiting, c.seats!.left, c.certificate]), [['Algorithms Premium', 2, 1, 9, 'manual']], 'access given by hand takes no seat; the payment being checked does');
  const d = await teaching.course(teacher, course.id);
  assert.deepEqual(d.students.map((s) => [s.email, s.watched, s.total, s.percent]), [['s1@x.com', 2, 2, 100], ['s2@x.com', 0, 2, 0]]);
  assert.deepEqual(d.waiting.map((w) => w.email), ['s3@x.com']);
  assert.ok(!('trxId' in d.waiting[0]!), 'payment details stay with admins');
  assert.equal(d.reviews[0]!.text, 'Too fast for me.');
  assert.ok(!('email' in d.reviews[0]!), 'reviewers stay anonymous to the instructor');

  await assert.rejects(teaching.course(other, course.id), (e: any) => e.status === 403);
  assert.deepEqual((await teaching.myCourses(other)).courses, []);
  // An admin sees every Premium course.
  assert.equal((await teaching.myCourses({ learnerId: 'b', email: BOSS, role: 'admin' })).courses.length, 1);

  // "Needs attention": a new low review, a waiting payment, a finished student without a certificate.
  const a = await teaching.attention(teacher);
  assert.equal(a.reviews[0]!.low, true);
  assert.deepEqual(a.waiting.map((w: any) => w.count), [1]);
  assert.deepEqual(a.certificates.map((c: any) => c.count), [1]);
});

test('an instructor issues certificates only to their course\'s students', async () => {
  const { admin, teaching, course } = await setup();
  await admin.grantLearner(BOSS, course.id, 's-1', 's1@x.com');
  await assert.rejects(teaching.issueCertificate(teacher, course.id, { email: 'stranger@x.com', name: 'Stranger' }), (e: any) => e.status === 400);
  await assert.rejects(teaching.issueCertificate(other, course.id, { email: 's1@x.com', name: 'Rafi Ahmed' }), (e: any) => e.status === 403);
  const cert = await teaching.issueCertificate(teacher, course.id, { email: 'S1@x.com', name: 'Rafi Ahmed', note: 'With distinction' });
  assert.equal(cert.issuedBy, teacher.email);
  const d = await teaching.course(teacher, course.id);
  assert.equal(d.students[0]!.certificate!.code, cert.code);
  assert.equal(d.certificates.length, 1);
  assert.deepEqual((await teaching.attention(teacher)).certificates, [], 'no longer waiting');
});

test('coding problems in assignments tick off when solved, with a class leaderboard of public names', async () => {
  const { classes, judge, answers } = await setup();
  const c = await classes.saveClass(teacher, { name: 'CSE 1101 A' });
  for (const [id, email] of [['s-1', 'a@x.com'], ['s-2', 'b@x.com'], ['s-3', 'c@x.com']]) await classes.join(id!, email!, true, c.code);
  await classes.saveAssignment(teacher, c.id, { title: 'Loops', items: [{ kind: 'problem', problem: 'taka-total' }, { kind: 'problem', problem: 'even-or-odd' }] });
  await assert.rejects(classes.saveAssignment(teacher, c.id, { title: 'Bad', items: [{ kind: 'problem', problem: 'no-such-problem' }] }), (e: any) => e.status === 400);

  await judge.submit('taka-total', 's-1', true, { language: 'python', code: answers('taka-total') });
  await judge.submit('even-or-odd', 's-1', true, { language: 'python', code: answers('even-or-odd') });
  await judge.submit('taka-total', 's-2', true, { language: 'python', code: answers('taka-total') });
  await judge.submit('even-or-odd', 's-2', true, { language: 'python', code: 'return "Even"' });
  await judge.setHandle('s-1', true, { handle: 'rafi_codes' });

  const mine = (await classes.studentClasses('s-2', 'en')).classes[0]!;
  const items = mine.assignments[0]!.items;
  assert.deepEqual(items.map((i: any) => [i.kind, i.title, i.done]), [['problem', 'Taka total', true], ['problem', 'Even or odd', false]]);
  // Only public names are listed; s-2 has none but still sees their own place.
  assert.deepEqual(mine.board!.rows.map((r: any) => [r.rank, r.handle, r.me]), [[1, 'rafi_codes', false], [2, null, true]]);
  assert.equal(mine.board!.me.rank, 2);
  assert.equal(mine.board!.students, 3);

  // The instructor's Coding page: each student's points, solved-in-class, and their code.
  const page: any = await classes.codingPage(teacher, c.id);
  assert.deepEqual(page.roster.map((r: any) => [r.email, r.setSolved, r.solved]), [['a@x.com', 2, 2], ['b@x.com', 1, 1], ['c@x.com', 0, 0]]);
  assert.deepEqual(page.problems.map((p: any) => [p.id, p.solvedBy]), [['taka-total', 2], ['even-or-odd', 1]]);
  const subs = await classes.studentSubmissions(teacher, c.id, 's-2');
  assert.equal(subs.submissions[0]!.verdict, 'wrong_answer');
  const code = await classes.studentCode(teacher, c.id, 's-2', String(subs.submissions[0]!.id));
  assert.equal(code.code, 'return "Even"');
  await assert.rejects(classes.studentSubmissions(other, c.id, 's-2'), (e: any) => e.status === 404 || e.status === 403);
  await assert.rejects(classes.studentSubmissions(teacher, c.id, 'not-in-class'), (e: any) => e.status === 404);
});

test('an instructor\'s own problems stay private to their classes, and only they can change them', async () => {
  const { classes, judge } = await setup();
  const owner = { learnerId: teacher.learnerId, email: teacher.email, admin: false };
  const body = {
    title: { en: 'Double it' }, statement: { en: 'Print twice the number.' }, input: { en: 'T, then one number per case.' }, output: { en: 'One line per case.' },
    level: 'open', difficulty: 'easy', points: 10, sampleInputs: '2', sampleAnswers: '4', testInputs: '1\n---\n5\n---\n7', testAnswers: '2\n10\n14', published: true,
  };
  const p = await judge.saveProblem(teacher.email, body, undefined, owner);
  assert.equal(p.published, false, 'an instructor cannot put a problem in site-wide practice');
  assert.ok(!(await judge.list('s-9', true, 'en')).problems.some((x: any) => x.id === p.id));
  await assert.rejects(judge.problem(p.id, 's-9', true, 'en'), (e: any) => e.status === 404);
  assert.ok(await judge.problem(p.id, teacher.learnerId, true, 'en'), 'the teacher can try their own problem');
  await assert.rejects(judge.saveProblem(other.email, body, p.id, { learnerId: other.learnerId, email: other.email, admin: false }), (e: any) => e.status === 403);
  await assert.rejects(judge.deleteProblem(other.email, p.id, { learnerId: other.learnerId, admin: false }), (e: any) => e.status === 403);
  assert.deepEqual((await judge.problemsBy(teacher.learnerId)).map((x) => x.id), [p.id]);

  // Another instructor cannot set it; its owner can, and then the class's students can open and solve it.
  const theirs = await classes.saveClass(other, { name: 'Other class' });
  await assert.rejects(classes.saveAssignment(other, theirs.id, { title: 'X', items: [{ kind: 'problem', problem: p.id }] }), (e: any) => e.status === 400);
  const c = await classes.saveClass(teacher, { name: 'CSE 1101 B' });
  await classes.join('s-1', 'a@x.com', true, c.code);
  await classes.saveAssignment(teacher, c.id, { title: 'Warm-up', items: [{ kind: 'problem', problem: p.id }] });
  const opened = await judge.problem(p.id, 's-1', true, 'en');
  assert.equal(opened.title, 'Double it');
  const r = await judge.submit(p.id, 's-1', true, { language: 'python', code: 'return "2\\n10\\n14"' });
  assert.equal(r.verdict, 'accepted');
  await assert.rejects(judge.problem(p.id, 's-9', true, 'en'), (e: any) => e.status === 404, 'still hidden from everyone else');
  // An admin can add it to practice from the admin site.
  await judge.saveProblem(BOSS, { ...body, published: true }, p.id);
  assert.ok((await judge.list('s-9', true, 'en')).problems.some((x: any) => x.id === p.id));
});

test('class contests: only the class takes part, and they stay off the public Contests page', async () => {
  const { classes, contests, judge, answers, tick, now } = await setup();
  const c = await classes.saveClass(teacher, { name: 'CSE 1101 C' });
  await classes.join('s-1', 'a@x.com', true, c.code);
  await judge.setHandle('s-1', true, { handle: 'member_one' });
  await judge.setHandle('s-9', true, { handle: 'outsider' });
  const start = new Date(now().getTime() + 60_000).toISOString();
  await assert.rejects(contests.saveForClass(other, c.id, { title: { en: 'Quiz' }, start, minutes: 60, problems: ['taka-total'], published: true }), (e: any) => e.status === 403);
  const x = await contests.saveForClass(teacher, c.id, { title: { en: 'Class quiz' }, start, minutes: 60, problems: ['taka-total'], published: true });
  assert.equal((await contests.list('en')).upcoming.length, 0, 'not on the public Contests page');
  assert.equal((await contests.next('en')), null);
  assert.deepEqual((await contests.forClass(c.id, 'en')).map((k: any) => k.title), ['Class quiz']);
  assert.deepEqual((await classes.studentClasses('s-1', 'en')).classes[0]!.contests.map((k: any) => k.title), ['Class quiz']);

  tick(2 * 60_000);
  await assert.rejects(judge.submit('taka-total', 's-9', true, { language: 'python', code: answers('taka-total'), contest: x.id }), (e: any) => e.status === 403);
  await assert.rejects(contests.view(x.id, 's-9', 'en'), (e: any) => e.status === 404);
  const r = await judge.submit('taka-total', 's-1', true, { language: 'python', code: answers('taka-total'), contest: x.id });
  assert.equal(r.verdict, 'accepted');
  const v = await contests.view(x.id, 's-1', 'en');
  assert.equal(v.classOnly, true);
  // Practice problems used in a class contest stay in practice.
  assert.ok((await judge.list('s-9', true, 'en')).problems.some((p: any) => p.id === 'taka-total'));
  await assert.rejects(contests.removeForClass(other, c.id, x.id), (e: any) => e.status === 404);
  await contests.removeForClass(teacher, c.id, x.id);
  assert.deepEqual(await contests.forClass(c.id, 'en'), []);
});

test('needs attention lists join requests and assignments due soon', async () => {
  const { classes, teaching } = await setup();
  const c = await classes.saveClass(teacher, { name: 'CSE 2103 A', track: 'data-structures', requireApproval: true });
  await classes.join('s-1', 'a@x.com', true, c.code);
  const open = await classes.saveClass(teacher, { name: 'CSE 2103 B', track: 'data-structures' });
  await classes.join('s-2', 'b@x.com', true, open.code);
  await classes.saveAssignment(teacher, open.id, { title: 'Week 2', due: '2026-12-08', items: [{ kind: 'read', topic: 'ds-introduction' }] });
  await classes.saveAssignment(teacher, open.id, { title: 'Later', due: '2026-12-30', items: [{ kind: 'read', topic: 'ds-introduction' }] });
  const a = await teaching.attention(teacher);
  assert.deepEqual(a.requests.map((r: any) => [r.className, r.count]), [['CSE 2103 A', 1]]);
  assert.deepEqual(a.due.map((d: any) => [d.title, d.done, d.students]), [['Week 2', 0, 1]]);
  assert.equal(a.courses, 1, 'the Premium course linked in setup');
  assert.deepEqual((await teaching.attention(other)).requests, []);
});
