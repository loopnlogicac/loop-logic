// Certificates (claim, verify, admin issue and revoke), the ML interview bank (content, access,
// checking answers, mock exams) and alerts (throttling, payments, AI allowance, health check).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { MemoryStore } from '../src/store/store.ts';
import { WatchService } from '../src/app/watch.ts';
import { CertificateService, cleanName, newCode } from '../src/app/certificates.ts';
import { InterviewService, order, MOCK_SIZE } from '../src/app/interview.ts';
import { INTERVIEW_QUESTIONS, TOPICS } from '../src/content/interview/index.ts';
import { AlertService, msUntilDhaka } from '../src/app/alerts.ts';
import { COURSES } from '../src/content/courses.ts';
import { courseVideoOrder } from '../src/app/watch.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { AdminService } from '../src/app/admin.ts';
import { createApp } from '../src/server/app.ts';

const BANGLA = /[ঀ-৿]/;
const root = join(import.meta.dirname, '..');

// ── certificates ──
test('certificate codes and names are checked', () => {
  for (let i = 0; i < 50; i++) assert.match(newCode(), /^LL-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  assert.equal(cleanName('  Md   Adib Yasir '), 'Md Adib Yasir');
  assert.equal(cleanName('মো. আদিব ইয়াসির'), 'মো. আদিব ইয়াসির');
  assert.equal(cleanName("Nusrat O'Neil-Rahman"), "Nusrat O'Neil-Rahman");
  for (const bad of ['', 'A', '<script>', 'Rafi 123', 'x'.repeat(81), '=HYPERLINK("x")']) assert.equal(cleanName(bad), null, bad);
});

test('a student who watched every video claims a certificate; anyone can verify it; nothing leaks', async () => {
  const store = new MemoryStore();
  const watch = new WatchService(store);
  const certs = new CertificateService({ store, watch });
  const course = COURSES.find((c) => courseVideoOrder(c).length > 0 && courseVideoOrder(c).length <= 40)!;
  const ids = courseVideoOrder(course);
  const s0 = await certs.status('stu', true, course.id, 'en', 'rafi@gmail.com');
  assert.equal(s0.rule, 'watch');
  assert.equal(s0.eligible, false);
  await assert.rejects(certs.claim('stu', 'rafi@gmail.com', true, course.id, 'Rafi Ahmed', 'en'), /Watch every video first/);
  await assert.rejects(certs.claim('guest', null, false, course.id, 'Rafi Ahmed', 'en'), /Sign in first/);
  for (const id of ids) await watch.mark(course.id, 'stu', { videoId: id, watched: true });
  const s1 = await certs.status('stu', true, course.id, 'en', 'rafi@gmail.com');
  assert.equal(s1.eligible, true);
  await assert.rejects(certs.claim('stu', 'rafi@gmail.com', true, course.id, '<b>x</b>', 'en'), /Type your name/);
  const c = await certs.claim('stu', 'rafi@gmail.com', true, course.id, 'Rafi Ahmed', 'en');
  assert.match(c.code, /^LL-/);
  assert.equal(c.url, `/certificate.html?code=${c.code}`);
  assert.equal((await certs.claim('stu', 'rafi@gmail.com', true, course.id, 'Someone Else', 'en')).code, c.code, 'claiming again returns the same certificate');
  const pub = await certs.verify(c.code.toLowerCase(), 'bn');
  assert.equal(pub.name, 'Rafi Ahmed');
  assert.equal(pub.course, course.title.bn);
  assert.equal(pub.status, 'valid');
  assert.ok(!JSON.stringify(pub).includes('rafi@gmail.com'), 'the public page never shows the email');
  await assert.rejects(certs.verify('LL-AAAA-AAAA', 'en'), /No certificate has this code/);
  await assert.rejects(certs.verify('../../etc', 'en'), /No certificate/);
  assert.equal((await certs.mine('stu', 'rafi@gmail.com', true, 'en')).certificates.length, 1);
  assert.equal((await certs.mine('stu', 'rafi@gmail.com', false, 'en')).certificates.length, 0, 'guests see none');
  // Revoked: the public page says so.
  await assert.rejects(certs.revoke('boss@example.com', c.code, ''), /Say why/);
  await certs.revoke('boss@example.com', c.code, 'Issued to the wrong account');
  const after = await certs.verify(c.code, 'en');
  assert.equal(after.status, 'revoked');
  assert.ok(!JSON.stringify(after).includes('wrong account'), 'the reason stays private');
});

test('manual courses: only an admin issues; the student sees it by email; "off" gives none', async () => {
  const store = new MemoryStore();
  const watch = new WatchService(store);
  const course = COURSES[0]!;
  let rule: 'watch' | 'manual' | 'off' = 'manual';
  const certs = new CertificateService({ store, watch, ruleFor: () => rule });
  await assert.rejects(certs.claim('stu', 'nusrat@uiu.ac.bd', true, course.id, 'Nusrat Jahan', 'en'), /issued by the instructors/);
  const issued = await certs.issue('boss@example.com', { courseId: course.id, email: 'Nusrat@UIU.ac.bd', name: 'Nusrat Jahan', note: 'Grade A' }, async () => null);
  assert.equal(issued.email, 'nusrat@uiu.ac.bd');
  assert.equal(issued.rule, 'manual');
  await assert.rejects(certs.issue('boss@example.com', { courseId: course.id, email: 'nusrat@uiu.ac.bd', name: 'Nusrat Jahan' }, async () => null), /already has a certificate/);
  await assert.rejects(certs.issue('boss@example.com', { courseId: course.id, email: 'not-an-email', name: 'Nusrat Jahan' }, async () => null), /email/);
  const mine = await certs.mine('some-learner-id', 'nusrat@uiu.ac.bd', true, 'en');
  assert.equal(mine.certificates[0]!.note, 'Grade A');
  rule = 'off';
  await assert.rejects(certs.claim('stu', 'x@y.com', true, course.id, 'Rafi Ahmed', 'en'), /does not give certificates/);
});

// ── interview bank ──
test('the interview bank: 150 bilingual questions across 9 topics, each well formed', () => {
  assert.equal(INTERVIEW_QUESTIONS.length, 150);
  assert.equal(new Set(INTERVIEW_QUESTIONS.map((q) => q.id)).size, 150);
  const mcq = INTERVIEW_QUESTIONS.filter((q) => q.kind === 'mcq');
  assert.equal(mcq.length, 120);
  for (const t of Object.keys(TOPICS)) assert.ok(INTERVIEW_QUESTIONS.filter((q) => q.topic === t).length >= 15, t);
  for (const q of INTERVIEW_QUESTIONS) {
    assert.ok(q.prompt.en.length > 10 && BANGLA.test(q.prompt.bn), `${q.id}: prompt`);
    if (q.kind === 'mcq') {
      assert.equal(q.options.en.length, 4); assert.equal(q.options.bn.length, 4);
      assert.equal(new Set(q.options.en).size, 4, `${q.id}: distinct options`);
      assert.ok(q.answer >= 0 && q.answer <= 3);
      assert.ok(q.explanation.en.length > 20 && BANGLA.test(q.explanation.bn), `${q.id}: explanation`);
    } else {
      assert.ok(q.modelAnswer.en.length > 150 && BANGLA.test(q.modelAnswer.bn), `${q.id}: model answer`);
      assert.ok(q.points.en.length >= 3 && q.points.en.length === q.points.bn.length, `${q.id}: key points`);
    }
  }
  // Shown option order is a fixed shuffle per question, so the right answer is spread across A–D.
  const spread = [0, 0, 0, 0];
  for (const q of mcq) { const o = order(q.id); assert.deepEqual([...o].sort(), [0, 1, 2, 3]); spread[o.indexOf(q.answer)]!++; }
  assert.ok(spread.every((n) => n >= 15), `answers spread over A–D: ${spread}`);
});

test('interview practice: free sample for everyone, full bank with access; answers checked on the server', async () => {
  const store = new MemoryStore();
  const iv = new InterviewService(store);
  const none = { full: false, unlock: { id: 'bootcamp', price: 3000 } }, full = { full: true, unlock: null };
  const free = await iv.list('guest', 'en', none);
  assert.equal(free.questions.length, 36, '3 multiple-choice and 1 explain-it question per topic');
  assert.ok(free.questions.every((q) => !('answer' in q) && !('explanation' in q) && !('modelAnswer' in q)), 'no answers in the list');
  assert.equal(free.mock.available, false);
  const locked = INTERVIEW_QUESTIONS.find((q) => q.kind === 'mcq' && !iv.isFree(q.id))!;
  await assert.rejects(iv.check('guest', locked.id, 0, 'en', none), /Buy the course/);
  const q = INTERVIEW_QUESTIONS.find((x) => x.kind === 'mcq' && iv.isFree(x.id))!;
  const shown = order(q.id).indexOf((q as any).answer);
  const right = await iv.check('stu', q.id, shown, 'bn', none);
  assert.equal(right.correct, true);
  assert.ok(BANGLA.test(right.explanation));
  const wrong = await iv.check('stu', q.id, (shown + 1) % 4, 'en', none);
  assert.equal(wrong.correct, false);
  assert.equal(wrong.answer, shown);
  await assert.rejects(iv.check('stu', q.id, 7, 'en', none), /Choose one option/);
  const all = await iv.list('stu', 'en', full);
  assert.equal(all.questions.length, 150);
  assert.equal(all.progress.answered, 1);
  // Mock exam
  await assert.rejects(iv.mock('guest', { ids: [q.id], answers: {} }, 'en', none), /part of the full question bank/);
  const ids = INTERVIEW_QUESTIONS.filter((x) => x.kind === 'mcq').slice(0, MOCK_SIZE).map((x) => x.id);
  const answers = Object.fromEntries(ids.slice(0, 10).map((id) => [id, order(id).indexOf((INTERVIEW_QUESTIONS.find((x) => x.id === id) as any).answer)]));
  const r = await iv.mock('stu', { ids, answers, seconds: 600 }, 'en', full);
  assert.equal(r.total, 20);
  assert.equal(r.score, 10);
  assert.equal(r.percent, 50);
  assert.ok(r.results.slice(10).every((x) => x.choice === -1 && !x.correct), 'unanswered questions count as wrong');
  assert.equal((await iv.list('stu', 'en', full)).progress.mocks.length, 1);
  // Explain-it answers
  const openQ = INTERVIEW_QUESTIONS.find((x) => x.kind === 'open' && !iv.isFree(x.id))!;
  await assert.rejects(iv.answer('guest', openQ.id, 'en', none), /Buy the course/);
  const a = await iv.answer('stu', openQ.id, 'bn', full);
  assert.ok(BANGLA.test(a.modelAnswer) && a.points.length >= 3);
});

// ── alerts ──
test('alerts: errors are grouped, payments hide the email, AI warnings once a day, nothing sent when off', async () => {
  let now = new Date('2026-12-07T10:00:00Z');
  const calls: { url: string; body: any }[] = [];
  const a = new AlertService({ telegramToken: 'T0KEN', telegramChatId: '42', now: () => now, fetchImpl: async (url, init) => { calls.push({ url, body: JSON.parse(init.body) }); return { ok: true, status: 200 }; } });
  assert.deepEqual(a.channels, { telegram: true, webhook: false });
  a.error('GET /api/x', new Error('boom'));
  a.error('GET /api/y', new Error('again'));
  a.error('GET /api/z', new Error('and again'));
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls.length, 1, 'only the first error is sent at once');
  assert.match(calls[0]!.body.text, /Server error on GET \/api\/x: boom/);
  assert.equal(calls[0]!.url, 'https://api.telegram.org/botT0KEN/sendMessage');
  a.flushErrors();
  assert.equal(calls.length, 1, 'grouped errors wait for the window');
  now = new Date(now.getTime() + 11 * 60_000);
  a.flushErrors();
  await new Promise((r) => setTimeout(r, 10));
  assert.match(calls[1]!.body.text, /2 more server errors/);
  assert.equal(a.errorsLast24h(), 3);
  a.payment({ total: 1500, courseTitle: 'ML Foundations', method: 'bkash', email: 'rafiahmed@gmail.com' });
  await new Promise((r) => setTimeout(r, 10));
  assert.match(calls[2]!.body.text, /৳1500 for "ML Foundations" from r\*\*\*@gmail\.com/);
  assert.ok(!calls[2]!.body.text.includes('rafiahmed'), 'the full email is never sent to a chat app');
  a.aiUsage(2500, 3000); a.aiUsage(2600, 3000); a.aiUsage(3000, 3000); a.aiUsage(3001, 3000);
  await new Promise((r) => setTimeout(r, 10));
  const ai = calls.filter((c) => c.body.text.includes('AI use today'));
  assert.equal(ai.length, 2, 'one warning at 80% and one at 100%');
  await a.daily({ aiCalls: 3001, aiCap: 3000, pendingOrders: 2, newOrders: 3, revenueToday: 4500, certificates: 1, newMembers: 5 });
  assert.match(calls.at(-1)!.body.text, /Daily summary[\s\S]*waiting to be checked: 2[\s\S]*Server errors \(24 h\): 3/);
  const off = new AlertService({ fetchImpl: async () => { throw new Error('should not be called'); } });
  assert.equal(await off.send('hello'), false);
  assert.equal(msUntilDhaka(21, 0, new Date('2026-12-07T14:00:00Z')), 60 * 60_000, '21:00 Dhaka is 15:00 UTC');
});

// ── HTTP ──
test('HTTP: health check, certificate verify is public, interview locks, admin issue and alert test', async () => {
  const store = new MemoryStore();
  const tutorials = new TutorialService(store, join(root, 'content-kit'));
  const watch = new WatchService(store);
  const admin = new AdminService(store, tutorials, watch, { adminEmails: ['boss@example.com'], youtubeKey: null, timers: false });
  await admin.init();
  const sent: string[] = [];
  const alerts = new AlertService({ webhookUrl: 'https://hooks.example.com/x', fetchImpl: async (_u, init) => { sent.push(JSON.parse(init.body).text); return { ok: true, status: 200 }; } });
  const people: Record<string, string> = { boss: 'boss@example.com', stu: 'rafi@gmail.com' };
  const auth = { mode: 'hybrid', async identify(req: any) { const w = String(req.headers.authorization ?? '').slice(7); return people[w] ? { learnerId: `id-${w}`, email: people[w], signedIn: true } : { learnerId: 'anon', email: null, signedIn: false }; } };
  const app = createApp({ store, tutorials, watch, admin, auth, publicDir: join(root, 'web'), certificates: new CertificateService({ store, watch, ruleFor: (id) => admin.certificateRule(id) }), interview: new InterviewService(store), alerts,
    config: { supabaseUrl: null, supabaseAnonKey: null, aiDescription: 'off', liveSearch: false, storeKind: 'memory', instructorKey: null, editLocked: true, allowSeed: false } } as any);
  await new Promise<void>((r) => app.listen(0, '127.0.0.1', () => r()));
  const base = `http://127.0.0.1:${(app.address() as { port: number }).port}`;
  const call = (method: string, path: string, who?: string, body?: unknown) => fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(who ? { authorization: `Bearer ${who}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  try {
    const h = await call('GET', '/api/health');
    assert.equal(h.status, 200);
    assert.equal((await h.json()).ok, true);
    // interview: guests get the free sample only
    const g = await (await call('GET', '/api/interview?lang=en')).json();
    assert.equal(g.access.full, false);
    assert.equal(g.questions.length, 36);
    const b = await (await call('GET', '/api/interview?lang=en', 'boss')).json();
    assert.equal(b.access.full, true, 'staff open the full bank');
    // a premium course that includes interview practice unlocks it for its buyers
    const course = await admin.saveCourse('boss@example.com', { access: 'paid', title: { en: 'ML Internship Bootcamp' }, price: 3000, published: true, includesInterview: true, certificate: 'manual' });
    assert.deepEqual(admin.interviewCourses(), [{ id: course.id, price: 3000 }]);
    assert.equal(admin.certificateRule(course.id), 'manual');
    assert.equal((await (await call('GET', '/api/interview?lang=en', 'stu')).json()).access.unlock.id, course.id);
    await admin.grantLearner('boss@example.com', course.id, 'id-stu', 'rafi@gmail.com', {});
    assert.equal((await (await call('GET', '/api/interview?lang=en', 'stu')).json()).access.full, true);
    // certificates: admin issues, the public verify works without sign-in, the student sees it
    assert.equal((await call('POST', '/api/admin/certificates', 'stu', { courseId: course.id, email: 'rafi@gmail.com', name: 'Rafi Ahmed' })).status, 403);
    const issued = await (await call('POST', '/api/admin/certificates', 'boss', { courseId: course.id, email: 'rafi@gmail.com', name: 'Rafi Ahmed' })).json();
    assert.match(issued.code, /^LL-/);
    const v = await call('GET', `/api/certificates/verify/${issued.code}?lang=en`);
    assert.equal(v.status, 200);
    assert.equal((await v.json()).name, 'Rafi Ahmed');
    assert.equal((await call('GET', '/api/certificates/verify/LL-ZZZZ-ZZZZ')).status, 404);
    assert.equal((await (await call('GET', '/api/certificates/mine?lang=en', 'stu')).json()).certificates.length, 1);
    assert.equal((await (await call('GET', '/api/certificates/mine?lang=en')).json()).certificates.length, 0);
    const st = await (await call('GET', `/api/certificates/status/${course.id}?lang=en`, 'stu')).json();
    assert.equal(st.rule, 'manual');
    assert.equal(st.certificate.code, issued.code);
    // alerts
    assert.equal((await call('POST', '/api/admin/alerts/test', 'stu')).status, 403);
    assert.equal((await call('POST', '/api/admin/alerts/test', 'boss')).status, 200);
    assert.match(sent.at(-1)!, /Test alert sent by boss@example.com/);
    const ad = await (await call('GET', '/api/admin/alerts', 'boss')).json();
    assert.deepEqual(ad.channels, { telegram: false, webhook: true });
    // the certificate page itself is served, and not indexed
    const page = await call('GET', `/certificate.html?code=${issued.code}`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /noindex/);
  } finally { app.close(); }
});
