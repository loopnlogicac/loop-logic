// Seat limits per batch, course reviews and ratings, and invite codes (referrals).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { MemoryStore } from '../src/store/store.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { WatchService } from '../src/app/watch.ts';
import { AdminService, type YtFetch } from '../src/app/admin.ts';
import { OrderService } from '../src/app/orders.ts';
import { ReviewService, MIN_SHOWN } from '../src/app/reviews.ts';
import { ReferralService, INVITE_CODE } from '../src/app/referrals.ts';
import { NoticeService } from '../src/app/notices.ts';

const kit = join(import.meta.dirname, '..', 'content-kit');
const yt: YtFetch = async (url) => {
  const u = new URL(url);
  const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
  const list = u.searchParams.get('playlistId') ?? u.searchParams.get('id') ?? 'x';
  const tag = list.slice(-3);
  if (u.pathname.endsWith('/playlists')) return ok({ items: [{ snippet: { title: `Course ${tag}`, channelId: 'UC1' } }] });
  if (u.pathname.endsWith('/playlistItems')) return ok({ items: ['a', 'b', 'c', 'd'].map((x) => ({ contentDetails: { videoId: `v${tag}0000000${x}` }, status: { privacyStatus: 'unlisted' } })) });
  return ok({ items: (u.searchParams.get('id') ?? '').split(',').map((id) => ({ id, snippet: { title: id, channelId: 'UC1' }, contentDetails: { duration: 'PT10M' } })) });
};
const BOSS = 'boss@example.com';

async function setup(opts: { seats?: number } = {}) {
  const store = new MemoryStore();
  let clock = Date.parse('2026-12-07T10:00:00Z');
  const now = () => new Date(clock);
  const tick = (ms = 1000) => { clock += ms; };
  const tutorials = new TutorialService(store, kit);
  const watch = new WatchService(store);
  const admin = new AdminService(store, tutorials, watch, { adminEmails: [BOSS], youtubeKey: 'k', fetchImpl: yt, timers: false, now });
  await admin.init();
  const course = await admin.saveCourse(BOSS, { access: 'paid', title: { en: 'Algorithms Premium' }, price: 1000, playlist: 'PLalgo00000a01', published: true, seats: opts.seats ?? 0 });
  await admin.savePaymentSettings(BOSS, { bkash: { on: true, number: '01712345678' } });
  const notices = new NoticeService(store);
  const referrals = new ReferralService(store, admin, { notices, now });
  const orders = new OrderService(store, admin, { notices, referrals, now });
  const reviews = new ReviewService(store, { access: (l, c) => admin.hasAccess(l, c), watched: (l, c) => watch.watchedCount(c, l), now });
  let trx = 0;
  const pay = (learner: string, email: string, courseId = course.id, extra: Record<string, unknown> = {}) => orders.submit(learner, email, true, courseId, { method: 'bkash', trxId: `TRX${String(++trx).padStart(7, '0')}`, senderLast4: '1234', ...extra });
  return { store, admin, watch, orders, reviews, referrals, notices, course, pay, tick, now };
}

// ── seats ──
test('a batch with seats fills up, and a rejected payment frees its seat', async () => {
  const { admin, orders, course, pay } = await setup({ seats: 2 });
  assert.deepEqual(await orders.seats(course.id), { total: 2, left: 2 });
  const a = await pay('s-1', 'a@x.com');
  await pay('s-2', 'b@x.com');
  assert.deepEqual((await orders.page('s-3', 'c@x.com', true, course.id, 'en')).seats, { total: 2, left: 0 });
  await assert.rejects(pay('s-3', 'c@x.com'), (e: any) => e.code === 'batch_full' && /batch is full/.test(e.message));
  await orders.decide(BOSS, a.id, false, 'No payment found');
  assert.equal((await orders.seats(course.id))!.left, 1);
  await pay('s-3', 'c@x.com');
  assert.equal((await orders.seatMap([course.id]))[course.id]!.left, 0);
  // The admin page shows how many seats are used, with or without a limit.
  assert.equal(await orders.seatsTaken(course.id), 2);
  void admin;
});

test('starting a new batch counts seats again; no limit means no seat info', async () => {
  const { admin, orders, course, pay, tick } = await setup({ seats: 1 });
  const o = await pay('s-1', 'a@x.com');
  await orders.decide(BOSS, o.id, true, null, 1000);
  assert.equal((await orders.seats(course.id))!.left, 0);
  tick(60_000);
  const saved = admin.getCourse(course.id);
  await admin.saveCourse(BOSS, { ...saved, seats: 3, resetSeats: true }, course.id);
  assert.deepEqual(await orders.seats(course.id), { total: 3, left: 3 });
  // Saving again without resetting keeps the same starting point.
  await admin.saveCourse(BOSS, { ...admin.getCourse(course.id), seats: 3 }, course.id);
  await pay('s-2', 'b@x.com');
  assert.equal((await orders.seats(course.id))!.left, 2);
  await admin.saveCourse(BOSS, { ...admin.getCourse(course.id), seats: 0 }, course.id);
  assert.equal(await orders.seats(course.id), null);
  assert.deepEqual(await orders.seatMap([course.id]), {});
});

// ── reviews ──
test('only students who have a Premium course can review it', async () => {
  const { admin, reviews, course } = await setup();
  const view = await reviews.forCourse(course.id, 'anon', false);
  assert.equal(view.can.ok, false);
  assert.equal(view.can.reason, 'signin');
  assert.equal((await reviews.forCourse(course.id, 's-1', true)).can.reason, 'buy');
  await assert.rejects(reviews.save(course.id, 's-1', 'a@x.com', true, { stars: 5, name: 'Rafi' }), /Only students of this course/);
  await admin.grantLearner(BOSS, course.id, 's-1', 'a@x.com');
  await assert.rejects(reviews.save(course.id, 's-1', 'a@x.com', true, { stars: 6, name: 'Rafi' }), /1 to 5 stars/);
  await assert.rejects(reviews.save(course.id, 's-1', 'a@x.com', true, { stars: 4, name: 'R' }), /name to show/);
  await assert.rejects(reviews.save(course.id, 's-1', 'a@x.com', true, { stars: 4, name: 'Rafi', text: 'ok' }), /a little more/);
  await assert.rejects(reviews.save(course.id, 's-1', 'a@x.com', true, { stars: 4, name: 'Rafi', text: 'great, see https://spam.example' }), /Links are not allowed/);
  const out = await reviews.save(course.id, 's-1', 'a@x.com', true, { stars: 4, name: '  Rafi  ', about: 'DIU CSE', text: 'Clear explanations and good practice problems.' });
  assert.equal(out.mine!.name, 'Rafi');
  assert.equal(out.mine!.verified, true);
  assert.equal(out.summary.count, 1);
  assert.equal(out.summary.avg, null, `the average waits for ${MIN_SHOWN} ratings`);
  // The public list never carries the student's email or account id.
  assert.equal(JSON.stringify(out.reviews).includes('a@x.com'), false);
  assert.equal(JSON.stringify(out.reviews).includes('s-1'), false);
});

test('the average appears after three ratings; hiding words keeps the stars', async () => {
  const { admin, reviews, course, tick } = await setup();
  for (const [i, stars] of [[1, 5], [2, 4], [3, 1]] as const) {
    await admin.grantLearner(BOSS, course.id, `s-${i}`, `s${i}@x.com`);
    await reviews.save(course.id, `s-${i}`, `s${i}@x.com`, true, { stars, name: `Student ${i}`, text: stars === 1 ? 'This is rude and abusive text.' : 'Helpful course, would recommend.' });
    tick();
  }
  let v = await reviews.forCourse(course.id, 'guest', false);
  assert.equal(v.summary.avg, 3.3);
  assert.deepEqual(v.summary.dist, [1, 0, 0, 1, 1]);
  assert.equal(v.reviews[0]!.stars, 1, 'newest first');
  await reviews.setHidden(BOSS, course.id, 's-3', true);
  v = await reviews.forCourse(course.id, 'guest', false);
  assert.equal(v.reviews.length, 2, 'the hidden words are not shown');
  assert.equal(v.summary.avg, 3.3, 'but the stars still count');
  assert.deepEqual((await reviews.summaries())[course.id], { avg: 3.3, count: 3 });
  // Editing a hidden review keeps it hidden; the student sees that.
  const mine = await reviews.save(course.id, 's-3', 's3@x.com', true, { stars: 2, name: 'Student 3', text: 'Changed my words a bit.' });
  assert.equal(mine.mine!.hidden, true);
  assert.equal(mine.mine!.edited, true);
  // A student can delete their own review.
  const gone = await reviews.remove(course.id, 's-3', true);
  assert.equal(gone.summary.count, 2);
  assert.equal(gone.summary.avg, null);
  assert.equal((await reviews.adminList()).total, 2);
});

test('a free course can be reviewed after watching a few videos', async () => {
  const { admin, watch, reviews } = await setup();
  const free = await admin.saveCourse(BOSS, { access: 'free', title: { en: 'Free DS' }, playlist: 'PLfree0000f01', published: true });
  const v = await reviews.forCourse(free.id, 's-9', true);
  assert.deepEqual(v.can, { ok: false, reason: 'watch', need: 3, watched: 0 });
  const ids = (await watch.view(free.id, 's-9', 'en')).sections.flatMap((s: any) => s.items.map((i: any) => i.id));
  for (const id of ids.slice(0, 3)) await watch.mark(free.id, 's-9', { videoId: id, watched: true });
  const out = await reviews.save(free.id, 's-9', 'n@x.com', true, { stars: 5, name: 'Nusrat' });
  assert.equal(out.mine!.verified, false);
  assert.equal(out.reviews.length, 0, 'a rating with no words is counted but not listed');
});

// ── invite codes ──
test('a friend gets money off with an invite code, and the inviter gets a gift code when it is approved', async () => {
  const { admin, orders, referrals, notices, course, pay } = await setup();
  // Off until an admin switches it on.
  assert.equal((await referrals.mine('s-1', 'a@x.com', true)).code, null);
  await admin.saveReferralSettings(BOSS, { on: true, friend: { kind: 'percent', value: 10 }, reward: { kind: 'fixed', value: 200 }, maxRewards: 2 });
  const me = await referrals.mine('s-1', 'a@x.com', true);
  assert.match(me.code!, INVITE_CODE);
  assert.equal((await referrals.mine('s-1', 'a@x.com', true)).code, me.code, 'the same code every time');
  // Not with your own code.
  const own = (await orders.quote('s-1', 'a@x.com', course.id, me.code)).coupon as any;
  assert.equal(own.ok, false);
  assert.match(own.reason, /your own invite code/);
  const q = await orders.quote('s-2', 'b@x.com', course.id, me.code!.toLowerCase());
  assert.equal(q.discount, 100);
  assert.equal(q.total, 900);
  const o = await pay('s-2', 'b@x.com', course.id, { coupon: me.code });
  assert.equal(o.total, 900);
  assert.equal(o.coupon, me.code);
  assert.equal((await referrals.mine('s-1', 'a@x.com', true)).waiting, 1);
  await orders.decide(BOSS, o.id, true, null, 900);
  const after = await referrals.mine('s-1', 'a@x.com', true);
  assert.equal(after.joined, 1);
  assert.equal(after.rewards.length, 1);
  const gift = after.rewards[0]!;
  assert.match(gift.code, /^GIFT-[A-Z2-9]{6}$/);
  assert.equal(gift.value, 200);
  assert.match((await notices.list('s-1', 'en')).notices[0]!.text, /friend joined.*GIFT-/);
  // The gift code works only for the inviter's own account, once.
  assert.equal((await orders.quote('s-3', 'c@x.com', course.id, gift.code)).coupon!.ok, false);
  const mineQ = await orders.quote('s-1', 'a@x.com', course.id, gift.code);
  assert.equal(mineQ.total, 800);
  // Gift codes are not listed with the admin's coupons, and cannot be edited there.
  assert.equal(admin.coupons().some((c) => c.code === gift.code), false);
  await assert.rejects(admin.saveCoupon(BOSS, { code: 'REF-ABCDEF', kind: 'percent', value: 10 }), /kept for invite codes/);
  const stats = await referrals.stats();
  assert.equal(stats.friends, 1);
  assert.equal(stats.discountGiven, 100);
  assert.equal(stats.top[0]!.email, 'a@x.com');
});

test('invite codes are for a first purchase only, once, and gifts stop at the limit', async () => {
  const { admin, orders, referrals, course, pay } = await setup();
  await admin.saveReferralSettings(BOSS, { on: true, friend: { kind: 'fixed', value: 150 }, reward: { kind: 'percent', value: 20 }, maxRewards: 1 });
  const second = await admin.saveCourse(BOSS, { access: 'paid', title: { en: 'Second course' }, price: 600, playlist: 'PLsecond00b02', published: true });
  const code = (await referrals.mine('s-1', 'a@x.com', true)).code!;
  // s-2 already bought a course: no invite discount.
  const first = await pay('s-2', 'b@x.com', second.id);
  await orders.decide(BOSS, first.id, true, null, 600);
  assert.match(((await orders.quote('s-2', 'b@x.com', course.id, code)).coupon as any).reason, /first purchase only/);
  // s-3 uses it; s-4 too, but the inviter's gifts stop at 1.
  const o3 = await pay('s-3', 'c@x.com', course.id, { coupon: code });
  await orders.decide(BOSS, o3.id, true, null, 850);
  const o4 = await pay('s-4', 'd@x.com', course.id, { coupon: code });
  await orders.decide(BOSS, o4.id, true, null, 850);
  const mine = await referrals.mine('s-1', 'a@x.com', true);
  assert.equal(mine.joined, 2);
  assert.equal(mine.rewards.length, 1);
  assert.equal(mine.capped, true);
  // A rejected payment with an invite code gives nothing.
  const o5 = await pay('s-5', 'e@x.com', second.id, { coupon: code });
  await orders.decide(BOSS, o5.id, false, 'No payment found');
  assert.equal((await referrals.stats()).gifts, 1);
  // Switching the program off stops new discounts; gifts already earned stay listed.
  await admin.saveReferralSettings(BOSS, { on: false, friend: { kind: 'fixed', value: 150 }, reward: { kind: 'percent', value: 20 } });
  assert.equal((await orders.quote('s-6', 'f@x.com', course.id, code)).coupon!.ok, false);
  assert.equal((await referrals.mine('s-1', 'a@x.com', true)).rewards.length, 1);
  await assert.rejects(admin.saveReferralSettings(BOSS, { on: true, friend: { kind: 'percent', value: 80 }, reward: { kind: 'fixed', value: 100 } }), /1–50 percent/);
});

// ── what the cards show ──
test('cards show seats left, the rating and amounts in either language', async () => {
  const { seatsInfo, ratingInfo, moneyText } = await import('../web/premium-ui.js');
  assert.equal(seatsInfo(null), null);
  assert.equal(seatsInfo({ total: 0, left: 0 }), null);
  assert.deepEqual(seatsInfo({ total: 30, left: 12 }), { full: false, low: false, text: '12 seats left' });
  assert.deepEqual(seatsInfo({ total: 30, left: 1 }), { full: false, low: true, text: '1 seat left' });
  assert.equal(seatsInfo({ total: 100, left: 20 })!.low, true, 'the last fifth is "low"');
  assert.deepEqual(seatsInfo({ total: 30, left: 0 }), { full: true, low: true, text: 'This batch is full' });
  assert.equal(seatsInfo({ total: 30, left: 5 }, 'bn')!.text, '৫টি সিট বাকি');
  assert.equal(ratingInfo({ avg: null, count: 2 }), null, 'no average before enough ratings');
  assert.equal(ratingInfo({ avg: 5, count: 3 })!.short, '5.0');
  assert.equal(ratingInfo({ avg: 4.6, count: 23 })!.label, '4.6 out of 5, 23 ratings');
  assert.equal(ratingInfo({ avg: 4.6, count: 23 }, 'bn')!.short, '৪.৬');
  assert.equal(moneyText({ kind: 'percent', value: 10 }), '10%');
  assert.equal(moneyText({ kind: 'fixed', value: 1200 }), '৳1,200');
});

test('the HTTP layer adds seats and ratings to course cards and serves the invite amounts', async () => {
  const { buildRoutes } = await import('../src/server/app.ts');
  const { admin, orders, reviews, referrals, course, store } = await setup({ seats: 4 });
  await admin.saveReferralSettings(BOSS, { on: true, friend: { kind: 'percent', value: 10 }, reward: { kind: 'fixed', value: 200 } });
  const routes = buildRoutes({ admin, orders, reviews, referrals, store, learner: { catalog: () => ({ courses: [{ id: course.id, access: 'paid' }] }), course: async () => ({ id: course.id, access: 'paid' }) }, auth: { mode: 'hybrid' }, config: {} } as any);
  const call = async (method: string, path: string) => {
    const r = routes.find((x) => x.method === method && x.pattern.test(path))!;
    return r.handler({ params: {}, query: new URLSearchParams(), body: {}, learnerId: 'g', email: null, headers: {}, ip: '1.1.1.1' } as any);
  };
  const cat: any = await call('GET', '/api/courses');
  assert.deepEqual(cat.courses[0].seats, { total: 4, left: 4 });
  assert.equal(cat.courses[0].rating, null);
  assert.deepEqual(await call('GET', '/api/referrals/info'), { on: true, friend: { kind: 'percent', value: 10 }, reward: { kind: 'fixed', value: 200 } });
});

// ── personal invite links: loopnlogic.com/i/<name> ──
test('a student picks a name for their invite link; names are unique and checked', async () => {
  const { admin, referrals } = await setup();
  await assert.rejects(referrals.setLink('s-1', 'a@x.com', true, { name: 'adib' }), /switched off/);
  await admin.saveReferralSettings(BOSS, { on: true, friend: { kind: 'percent', value: 10 }, reward: { kind: 'fixed', value: 200 } });
  await assert.rejects(referrals.setLink('anon', null, false, { name: 'adib' }), (e: any) => e.status === 401);
  const code = (await referrals.mine('s-1', 'a@x.com', true)).code!;
  for (const name of ['ab', '9lives', 'has space', 'a'.repeat(21), 'call01712345678', 'admin', 'Support', 'ref-ABCDEF', 'gift_x1', 'fuckoff']) {
    await assert.rejects(referrals.setLink('s-1', 'a@x.com', true, { name }), (e: any) => e.status === 400, name);
  }
  assert.deepEqual(await referrals.setLink('s-1', 'a@x.com', true, { name: '@Adib' }), { name: 'Adib', code });
  assert.equal((await referrals.mine('s-1', 'a@x.com', true)).link!.name, 'Adib');
  assert.equal((await referrals.mine('s-1', 'a@x.com', true)).link!.changeAfter, null, 'a first name can be fixed right away');
  // Unique without case; the owner may fix their own capital letters.
  await assert.rejects(referrals.setLink('s-2', 'b@x.com', true, { name: 'ADIB' }), /taken/);
  await referrals.setLink('s-1', 'a@x.com', true, { name: 'adib' });
  assert.deepEqual(await referrals.resolve('ADIB'), { code, name: 'adib' });
  assert.deepEqual(await referrals.resolve(code.toLowerCase()), { code, name: null }, 'the code link works too');
  assert.equal(await referrals.resolve('nobody'), null);
  assert.equal(await referrals.resolve('REF-ZZZZZZ'), null);
  assert.equal(await referrals.resolve('../admin'), null);
});

test('changing a link name: once a week, and the old name keeps working for 30 days', async () => {
  const { admin, referrals, tick } = await setup();
  await admin.saveReferralSettings(BOSS, { on: true, friend: { kind: 'percent', value: 10 }, reward: { kind: 'fixed', value: 200 } });
  const code = (await referrals.mine('s-1', 'a@x.com', true)).code!;
  await referrals.setLink('s-1', 'a@x.com', true, { name: 'rafi' });
  await referrals.setLink('s-1', 'a@x.com', true, { name: 'rafi_codes' });
  const card = await referrals.mine('s-1', 'a@x.com', true);
  assert.equal(card.link!.name, 'rafi_codes');
  assert.ok(card.link!.changeAfter);
  await assert.rejects(referrals.setLink('s-1', 'a@x.com', true, { name: 'rafi2' }), /once a week/);
  // Clearing is allowed, but it does not skip the week.
  await referrals.setLink('s-1', 'a@x.com', true, { name: '' });
  assert.equal((await referrals.mine('s-1', 'a@x.com', true)).link, null);
  await assert.rejects(referrals.setLink('s-1', 'a@x.com', true, { name: 'rafi2' }), /once a week/);
  // The old names still bring friends to the same code, and nobody else can take them meanwhile.
  assert.deepEqual(await referrals.resolve('rafi'), { code, name: 'rafi' });
  await assert.rejects(referrals.setLink('s-2', 'b@x.com', true, { name: 'rafi' }), /taken/);
  tick(8 * 86_400_000);
  await referrals.setLink('s-1', 'a@x.com', true, { name: 'rafi2' });
  assert.deepEqual(await referrals.resolve('rafi'), { code, name: 'rafi2' }, 'an old name greets with the current one');
  tick(31 * 86_400_000);
  assert.equal(await referrals.resolve('rafi'), null);
  assert.ok(await referrals.setLink('s-2', 'b@x.com', true, { name: 'rafi' }), 'free again after 30 days');
});

test('an admin removes a rude link name; it is never given out again', async () => {
  const { admin, referrals } = await setup();
  await admin.saveReferralSettings(BOSS, { on: true, friend: { kind: 'percent', value: 10 }, reward: { kind: 'fixed', value: 200 } });
  await referrals.setLink('s-1', 'a@x.com', true, { name: 'officialteam' });
  await assert.rejects(referrals.removeLink(BOSS, 'nobody'), (e: any) => e.status === 404);
  await referrals.removeLink(BOSS, 'loopnlogic.com/i/OfficialTeam');
  assert.equal(await referrals.resolve('officialteam'), null);
  assert.equal((await referrals.mine('s-1', 'a@x.com', true)).link, null);
  await assert.rejects(referrals.setLink('s-2', 'b@x.com', true, { name: 'officialteam' }), /taken/);
  assert.ok(await referrals.setLink('s-1', 'a@x.com', true, { name: 'rafi' }), 'the student can pick another name right away');
  assert.equal((await referrals.stats()).links, 1);
});

test('/i/<name> redirects to the Premium page with the code and the name', async () => {
  const { admin, referrals, store } = await setup();
  await admin.saveReferralSettings(BOSS, { on: true, friend: { kind: 'percent', value: 10 }, reward: { kind: 'fixed', value: 200 } });
  const code = (await referrals.mine('s-1', 'a@x.com', true)).code!;
  await referrals.setLink('s-1', 'a@x.com', true, { name: 'Adib' });
  const { createApp } = await import('../src/server/app.ts');
  const app = createApp({ store, admin, referrals, tutorials: new TutorialService(store, kit), auth: { mode: 'anonymous', identify: async () => ({ learnerId: 'g', email: null }) }, publicDir: join(import.meta.dirname, '..', 'web'), config: {} } as any);
  await new Promise<void>((r) => app.listen(0, '127.0.0.1', () => r()));
  const base = `http://127.0.0.1:${(app.address() as any).port}`;
  try {
    const go = (p: string) => fetch(base + p, { redirect: 'manual' });
    let r = await go('/i/adib');
    assert.equal(r.status, 302);
    assert.equal(r.headers.get('location'), `/paid-courses.html?ref=${code}&by=Adib`);
    assert.equal(r.headers.get('x-robots-tag'), 'noindex');
    r = await go(`/i/${code}`);
    assert.equal(r.headers.get('location'), `/paid-courses.html?ref=${code}`);
    r = await go('/i/nobody');
    assert.equal(r.headers.get('location'), '/paid-courses.html');
    await admin.saveReferralSettings(BOSS, { on: false, friend: { kind: 'percent', value: 10 }, reward: { kind: 'fixed', value: 200 } });
    r = await go('/i/adib');
    assert.equal(r.headers.get('location'), '/paid-courses.html', 'no code while invites are off');
  } finally { app.close(); }
});
