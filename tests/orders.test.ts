// Buying a paid course: payment settings, quotes with coupons, submitting a
// bKash/Nagad payment, duplicate transaction IDs, and admin approval unlocking the course.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { MemoryStore } from '../src/store/store.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { WatchService } from '../src/app/watch.ts';
import { AdminService, type YtFetch } from '../src/app/admin.ts';
import { OrderService, PREVIEW_WHILE_PENDING } from '../src/app/orders.ts';

const kit = join(import.meta.dirname, '..', 'content-kit');
const yt: YtFetch = async (url) => {
  const u = new URL(url);
  const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
  if (u.pathname.endsWith('/playlists')) return ok({ items: [{ snippet: { title: 'MAT-101', channelId: 'UC1' } }] });
  if (u.pathname.endsWith('/playlistItems')) return ok({ items: ['a', 'b', 'c', 'd'].map((x) => ({ contentDetails: { videoId: `vid0000000${x}` }, status: { privacyStatus: 'unlisted' } })) });
  return ok({ items: (u.searchParams.get('id') ?? '').split(',').map((id) => ({ id, snippet: { title: id, channelId: 'UC1' }, contentDetails: { duration: 'PT10M' } })) });
};

async function setup() {
  const store = new MemoryStore();
  const tutorials = new TutorialService(store, kit);
  const watch = new WatchService(store);
  const admin = new AdminService(store, tutorials, watch, { adminEmails: ['boss@example.com'], youtubeKey: 'k', fetchImpl: yt, timers: false });
  await admin.init();
  const course = await admin.saveCourse('boss@example.com', { access: 'paid', title: { en: 'MAT-101 Complete' }, price: 500, playlist: 'PLmat101000001', published: true });
  const orders = new OrderService(store, admin);
  return { store, admin, watch, orders, course };
}

test('payment numbers must be real mobile numbers', async () => {
  const { admin } = await setup();
  await assert.rejects(admin.savePaymentSettings('boss@example.com', { bkash: { on: true, number: '12345' } }), /11-digit/);
  const s = await admin.savePaymentSettings('boss@example.com', { bkash: { on: true, number: '017 1234-5678', type: 'personal' }, nagad: { on: false } });
  assert.equal(s.bkash.number, '01712345678');
});

test('Rocket: 12-digit account number, shown in full, and a payment goes through', async () => {
  const { store, admin, orders, course } = await setup();
  // Settings saved before Rocket existed still open.
  await store.putDoc({ kind: 'site', id: 'payments', data: { bkash: { on: false, number: '', type: 'personal' }, nagad: { on: false, number: '', type: 'personal' }, note: { en: '', bn: '' } }, updatedAt: '' });
  await admin.init();
  assert.equal(admin.paymentSettings().rocket.on, false);
  await assert.rejects(admin.savePaymentSettings('boss@example.com', { rocket: { on: true, number: '01712345678' } }), /12-digit Rocket/);
  await assert.rejects(admin.savePaymentSettings('boss@example.com', { nagad: { on: true, number: '017123456789' } }), /11-digit/);
  await admin.savePaymentSettings('boss@example.com', { bkash: { on: true, number: '+8801712345678' }, rocket: { on: true, number: '+88 017123456789' } });
  const page = await orders.page('s-1', 'a@x.com', true, course.id, 'en');
  assert.deepEqual(page.methods.map((m) => [m.id, m.number]), [['bkash', '01712345678'], ['rocket', '017123456789']], 'the country code goes, every other digit stays');
  const o = await orders.submit('s-1', 'a@x.com', true, course.id, { method: 'rocket', trxId: '1234567890', senderLast4: '6789' });
  assert.deepEqual([o.method, o.status], ['rocket', 'pending']);
  await assert.rejects(orders.decide('boss@example.com', o.id, true, null, ''), /in your Rocket statement/);
  await orders.decide('boss@example.com', o.id, true, null, '500');
  assert.equal(await admin.hasAccess('s-1', course.id), true);
});

test('a student pays by bKash, the admin approves, the course unlocks', async () => {
  const { store, admin, watch, orders, course } = await setup();
  await admin.savePaymentSettings('boss@example.com', { bkash: { on: true, number: '01712345678' } });
  const page = await orders.page('s-1', 'rafi@gmail.com', true, course.id, 'en');
  assert.equal(page.course.price, 500);
  assert.deepEqual(page.methods.map((m) => m.id), ['bkash']);
  assert.match(page.reference, /^LL[0-9A-F]{6}$/);
  await assert.rejects(orders.submit('anon', null, false, course.id, {}), /Sign in first/);
  await assert.rejects(orders.submit('s-1', 'rafi@gmail.com', true, course.id, { method: 'nagad', trxId: 'ABC12345XY', senderLast4: '1234' }), /bKash, Nagad or Rocket/);
  await assert.rejects(orders.submit('s-1', 'rafi@gmail.com', true, course.id, { method: 'bkash', trxId: 'x', senderLast4: '1234' }), /transaction ID/);
  const o = await orders.submit('s-1', 'rafi@gmail.com', true, course.id, { method: 'bkash', trxId: 'bfk3x9q2la', senderLast4: '4321' });
  assert.equal(o.status, 'pending');
  assert.equal(o.trxId, 'BFK3X9Q2LA');
  await assert.rejects(orders.submit('s-1', 'rafi@gmail.com', true, course.id, { method: 'bkash', trxId: 'OTHER12345', senderLast4: '4321' }), /already sent a payment/);
  await assert.rejects(orders.submit('s-2', 'nusrat@gmail.com', true, course.id, { method: 'bkash', trxId: 'BFK3X9Q2LA', senderLast4: '1111' }), /already been used/);
  assert.equal((await watch.view(course.id, 's-1', 'en')).course.owned, false);
  assert.equal((await admin.overview()).attention[0]!.tag, 'Payments');
  await assert.rejects(orders.decide('boss@example.com', o.id, false, ''), /Tell the student why/);
  // Approving needs the amount the admin found in the bKash/Nagad statement, and it must match.
  await assert.rejects(orders.decide('boss@example.com', o.id, true, null), /type the amount you see/);
  await assert.rejects(orders.decide('boss@example.com', o.id, true, null, '450'), /does not match this order \(৳500\)/);
  await orders.decide('boss@example.com', o.id, true, null, '৳ 500');
  assert.equal((await store.getDoc('order', o.id))!.data.seenAmount, 500);
  assert.equal((await watch.view(course.id, 's-1', 'en')).course.owned, true);
  assert.equal((await orders.mine('s-1')).orders[0]!.status, 'approved');
  await assert.rejects(orders.decide('boss@example.com', o.id, true, null, 500), /already approved/);
});

test('a rejected payment frees its transaction ID and tells the student why', async () => {
  const { admin, orders, course } = await setup();
  await admin.savePaymentSettings('boss@example.com', { nagad: { on: true, number: '01812345678' } });
  const o = await orders.submit('s-1', 'a@x.com', true, course.id, { method: 'nagad', trxId: '7QW2ER9T', senderLast4: '0000' });
  await orders.decide('boss@example.com', o.id, false, 'No payment with this TrxID');
  const mine = await orders.mine('s-1');
  assert.equal(mine.orders[0]!.reason, 'No payment with this TrxID');
  const again = await orders.submit('s-1', 'a@x.com', true, course.id, { method: 'nagad', trxId: '7QW2ER9T', senderLast4: '0000' });
  assert.equal(again.status, 'pending');
  await orders.cancel('s-1', again.id);
  assert.equal((await orders.mine('s-1')).orders.find((x) => x.id === again.id)!.status, 'cancelled');
});

test('coupons: discount, per-person limit, and a full discount unlocks at once', async () => {
  const { admin, watch, orders, course } = await setup();
  await admin.savePaymentSettings('boss@example.com', { bkash: { on: true, number: '01712345678' } });
  await admin.saveCoupon('boss@example.com', { code: 'MID20', kind: 'percent', value: 20, appliesTo: `course:${course.id}` });
  await assert.rejects(admin.saveCoupon('boss@example.com', { code: 'FREE', kind: 'percent', value: 100 }), /Set "Total uses"/, 'a free code needs a use limit');
  await admin.saveCoupon('boss@example.com', { code: 'FREE', kind: 'percent', value: 100, maxUses: 2 });
  await admin.saveCoupon('boss@example.com', { code: 'EDU', kind: 'fixed', value: 100, eduOnly: true });
  assert.equal((await orders.quote('s-1', 'a@x.com', course.id, 'mid20')).total, 400);
  assert.equal((await orders.quote('s-1', 'a@gmail.com', course.id, 'EDU')).coupon?.ok, false);
  assert.equal((await orders.quote('s-1', 'a@uiu.edu.bd', course.id, 'EDU')).total, 400);
  const o = await orders.submit('s-1', 'a@x.com', true, course.id, { coupon: 'MID20', method: 'bkash', trxId: 'AAAA1111BB', senderLast4: '1234' });
  assert.equal(o.total, 400);
  await orders.decide('boss@example.com', o.id, true, null, 400);
  assert.equal(admin.couponDoc('MID20')!.used, 1);
  assert.equal(((await orders.quote('s-1', 'a@x.com', course.id, 'MID20')).coupon as any)?.reason, 'You have already used this code.');
  const free = await orders.submit('s-2', 'b@x.com', true, course.id, { coupon: 'FREE' });
  assert.equal(free.status, 'approved');
  assert.equal((await watch.view(course.id, 's-2', 'en')).course.owned, true);
});

test('coupons: payments still waiting count toward total uses, and old unlimited codes cannot make a course free', async () => {
  const { store, admin, orders, course } = await setup();
  await admin.savePaymentSettings('boss@example.com', { bkash: { on: true, number: '01712345678' } });
  await admin.saveCoupon('boss@example.com', { code: 'TWO', kind: 'percent', value: 10, maxUses: 2 });
  await orders.submit('s-1', 'a@x.com', true, course.id, { coupon: 'TWO', method: 'bkash', trxId: 'TWOUSE0001', senderLast4: '1234' });
  await orders.submit('s-2', 'b@x.com', true, course.id, { coupon: 'TWO', method: 'bkash', trxId: 'TWOUSE0002', senderLast4: '1234' });
  assert.equal(admin.couponDoc('TWO')!.used, 0, 'nothing approved yet');
  assert.equal(((await orders.quote('s-3', 'c@x.com', course.id, 'TWO')).coupon as any)?.reason, 'This code has been used up.', 'two payments waiting use up a 2-use code');
  // A 100% code saved before limits were required (no total uses) no longer unlocks courses for free.
  await store.putDoc({ kind: 'coupon', id: 'OLDFREE', data: { kind: 'percent', value: 100, appliesTo: 'all', maxUses: 0, perPerson: 1, active: true, used: 0 }, updatedAt: new Date().toISOString() });
  await admin.init();
  const q = await orders.quote('s-4', 'd@x.com', course.id, 'OLDFREE');
  assert.equal(q.coupon?.ok, false);
  assert.match(q.coupon!.reason!, /no use limit/);
  await assert.rejects(orders.submit('s-4', 'd@x.com', true, course.id, { coupon: 'OLDFREE' }), /no use limit/);
});

test('the Paid courses page sees only the signed-in student’s own access: owned and under review', async () => {
  const { admin, orders, course } = await setup();
  await admin.savePaymentSettings('boss@example.com', { bkash: { on: true, number: '01712345678' } });
  const ids = [course.id];
  assert.deepEqual(await orders.myAccess('s-1', false, ids), { owned: [], pending: [], preview: {} }, 'guests get nothing');
  const o = await orders.submit('s-1', 'rafi@gmail.com', true, course.id, { method: 'bkash', trxId: 'PAIDPAGE01', senderLast4: '4321' });
  assert.deepEqual(await orders.myAccess('s-1', true, ids), { owned: [], pending: [course.id], preview: { [course.id]: 2 } }, '4 videos, 2 demos: the other 2 open early');
  assert.deepEqual(await orders.myAccess('s-2', true, ids), { owned: [], pending: [], preview: {} }, 'another student sees none of it');
  await orders.decide('boss@example.com', o.id, true, null, o.total);
  assert.deepEqual(await orders.myAccess('s-1', true, ids), { owned: [course.id], pending: [], preview: {} });
});

test('while a payment is checked the next videos after the free demos open; not after a rejection', async () => {
  const store = new MemoryStore();
  const tutorials = new TutorialService(store, kit);
  const watch = new WatchService(store);
  // a 9-video course: the first 2 are free demos
  const nine: YtFetch = async (url) => {
    const u = new URL(url);
    const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
    if (u.pathname.endsWith('/playlists')) return ok({ items: [{ snippet: { title: 'Algo', channelId: 'UC1' } }] });
    if (u.pathname.endsWith('/playlistItems')) return ok({ items: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((x) => ({ contentDetails: { videoId: `vidalgo000${x}` }, status: { privacyStatus: 'unlisted' } })) });
    return ok({ items: (u.searchParams.get('id') ?? '').split(',').map((id) => ({ id, snippet: { title: id, channelId: 'UC1' }, contentDetails: { duration: 'PT10M' } })) });
  };
  const admin = new AdminService(store, tutorials, watch, { adminEmails: ['boss@example.com'], youtubeKey: 'k', fetchImpl: nine, timers: false });
  await admin.init();
  const course = await admin.saveCourse('boss@example.com', { access: 'paid', title: { en: 'Algorithms Premium' }, price: 1200, playlist: 'PLalgo00000001', published: true });
  let clock = new Date('2026-12-07T10:00:00Z');
  const orders = new OrderService(store, admin, { now: () => clock });
  watch.setPendingPreview((l, c) => orders.previewWhilePending(l, c), PREVIEW_WHILE_PENDING);
  await admin.savePaymentSettings('boss@example.com', { bkash: { on: true, number: '01712345678' }, support: 'https://wa.me/8801712345678' });
  const open = async (who: string) => (await watch.view(course.id, who, 'en')).sections.flatMap((x: any) => x.items).filter((v: any) => !v.locked).map((v: any) => v.id);
  assert.deepEqual(await open('s-1'), ['vidalgo0001', 'vidalgo0002'], 'before paying: the free demos only');

  const o = await orders.submit('s-1', 'rafi@gmail.com', true, course.id, { method: 'bkash', trxId: 'PREVIEW001', senderLast4: '4321' });
  assert.deepEqual(await open('s-1'), ['vidalgo0001', 'vidalgo0002', 'vidalgo0003', 'vidalgo0004', 'vidalgo0005', 'vidalgo0006', 'vidalgo0007'], 'payment sent: 5 more open at once');
  assert.deepEqual(await open('s-2'), ['vidalgo0001', 'vidalgo0002'], 'nobody else');
  await assert.rejects(watch.mark(course.id, 's-1', { videoId: 'vidalgo0009', watched: true }), /Buy the course/, 'the rest stay locked on the server');
  const early = await watch.view(course.id, 's-1', 'en', 'vidalgo0005', { email: 'rafi@gmail.com' } as any);
  assert.ok(early.current?.embedUrl && early.protect, 'an early video plays with the watermark');
  const page = await orders.page('s-1', 'rafi@gmail.com', true, course.id, 'en');
  assert.equal(page.previewVideos, 5);
  assert.equal(page.support, 'https://wa.me/8801712345678');

  await orders.decide('boss@example.com', o.id, false, 'No payment with this TrxID');
  assert.deepEqual(await open('s-1'), ['vidalgo0001', 'vidalgo0002'], 'rejected: back to the demos');
  clock = new Date(clock.getTime() + 2 * 60_000);
  await orders.submit('s-1', 'rafi@gmail.com', true, course.id, { method: 'bkash', trxId: 'PREVIEW002', senderLast4: '4321' });
  assert.deepEqual(await open('s-1'), ['vidalgo0001', 'vidalgo0002'], 'after a rejection, a new payment opens nothing early');

  const o3 = await orders.submit('s-3', 'mim@gmail.com', true, course.id, { method: 'bkash', trxId: 'PREVIEW003', senderLast4: '1111' });
  assert.equal((await open('s-3')).length, 7);
  await orders.cancel('s-3', o3.id);
  assert.deepEqual(await open('s-3'), ['vidalgo0001', 'vidalgo0002'], 'cancelled: closed again');
  await assert.rejects(admin.savePaymentSettings('boss@example.com', { bkash: { on: false }, support: 'javascript:alert(1)' }), /WhatsApp/);
});

test('Project Lab unlocks for staff and for students who bought a course that includes it', async () => {
  const { createApp } = await import('../src/server/app.ts');
  const { ProjectLabService } = await import('../src/app/project-lab.ts');
  const { store, admin, orders } = await setup();
  const pack = await admin.saveCourse('boss@example.com', { access: 'paid', title: { en: 'Project Lab pack' }, price: 299, playlist: 'PLoffice00001', published: true, includesOffice: true });
  assert.deepEqual(admin.projectLabCourses(), [{ id: pack.id, price: 299 }]);
  await admin.setRole('boss@example.com', 'teacher@uni.edu.bd', 'instructor');
  await admin.savePaymentSettings('boss@example.com', { bkash: { on: true, number: '01712345678' } });
  const users: Record<string, [string, string]> = { stu: ['s-1', 'rafi@gmail.com'], teach: ['t-1', 'teacher@uni.edu.bd'] };
  const auth = { mode: 'hybrid', async identify(req: any) { const u = users[String(req.headers.authorization ?? '').slice(7)]; return u ? { learnerId: u[0], email: u[1], signedIn: true } : { learnerId: 'anon', email: null }; } };
  const app = createApp({ store, admin, orders, projectLab: new ProjectLabService(store), auth, publicDir: join(import.meta.dirname, '..', 'web'), config: {} } as any);
  await new Promise<void>((r) => app.listen(0, '127.0.0.1', () => r()));
  const base = `http://127.0.0.1:${(app.address() as { port: number }).port}`;
  const get = (path: string, who?: string) => fetch(base + path, { headers: who ? { authorization: `Bearer ${who}` } : {} });
  try {
    assert.equal((await get('/api/project-lab/sales-report')).status, 200, 'the free sample is open to guests');
    assert.equal((await get('/api/project-lab/dropout-model', 'stu')).status, 403);
    const lobby = await (await get('/api/project-lab', 'stu')).json();
    assert.equal(lobby.unlock.id, pack.id);
    assert.equal((await get('/api/project-lab/dropout-model', 'teach')).status, 200, 'instructors can open every project');
    const o = await orders.submit('s-1', 'rafi@gmail.com', true, pack.id, { method: 'bkash', trxId: 'OFFICE0001', senderLast4: '4321' });
    await orders.decide('boss@example.com', o.id, true, null, o.total);
    assert.equal((await get('/api/project-lab/dropout-model', 'stu')).status, 200, 'buying the pack unlocks the premium projects');
    // Renamed from the Virtual Office: the old page forwards, and the old API path is left free for the planned office.
    const old = await fetch(`${base}/office.html?p=sales-report`, { redirect: 'manual' });
    assert.equal(old.status, 301);
    assert.equal(old.headers.get('location'), '/project-lab.html?p=sales-report');
    const pricing = await fetch(`${base}/pricing.html`, { redirect: 'manual' });
    assert.equal(pricing.status, 301, 'the old pricing page moved');
    assert.equal(pricing.headers.get('location'), '/paid-courses.html');
    assert.equal((await get('/api/office/cgpa-portal')).status, 404);
  } finally { app.close(); }
});

test('HTTP: an admin approves and rejects payments through the API (amount from the statement)', async () => {
  const { store, admin, orders, course } = await setup();
  await admin.savePaymentSettings('boss@example.com', { bkash: { on: true, number: '01712345678' } });
  const { createApp } = await import('../src/server/app.ts');
  const people: Record<string, string> = { boss: 'boss@example.com', stu: 'rafi@gmail.com' };
  const auth = { mode: 'hybrid', async identify(req: any) { const w = String(req.headers.authorization ?? '').slice(7); return people[w] ? { learnerId: `id-${w}`, email: people[w], signedIn: true } : { learnerId: 'anon', email: null, signedIn: false }; } };
  const app = createApp({ store, admin, orders, auth, publicDir: join(import.meta.dirname, '..', 'web'), config: {} } as any);
  await new Promise<void>((r) => app.listen(0, '127.0.0.1', () => r()));
  const base = `http://127.0.0.1:${(app.address() as { port: number }).port}`;
  const post = (path: string, who: string, body: unknown) => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${who}` }, body: JSON.stringify(body) });
  try {
    const o = await orders.submit('id-stu', 'rafi@gmail.com', true, course.id, { method: 'bkash', trxId: 'HTTPAPPR01', senderLast4: '4321' });
    assert.equal((await post(`/api/admin/orders/${o.id}/approve`, 'stu', { seenAmount: 500 })).status, 403, 'students cannot approve');
    const wrong = await post(`/api/admin/orders/${o.id}/approve`, 'boss', { seenAmount: 450 });
    assert.equal(wrong.status, 400);
    assert.match((await wrong.json()).error.message, /does not match/);
    const ok = await post(`/api/admin/orders/${o.id}/approve`, 'boss', { seenAmount: '500' });
    assert.equal(ok.status, 200);
    assert.equal((await ok.json()).status, 'approved');
    const o2 = await orders.submit('id-x', 'x@gmail.com', true, course.id, { method: 'bkash', trxId: 'HTTPREJ001', senderLast4: '1111' });
    const rej = await post(`/api/admin/orders/${o2.id}/reject`, 'boss', { reason: 'No payment with this TrxID' });
    assert.equal(rej.status, 200);
  } finally { app.close(); }
});
