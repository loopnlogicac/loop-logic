// Buying a paid course with bKash, Nagad or Rocket, checked by an admin.
//
// The student sends money in their own bKash, Nagad or Rocket app to the number the admin
// set, with a reference code, then tells us the transaction ID (TrxID) and the
// last four digits of the number they paid from. Nothing else about their
// account is collected. An admin matches the TrxID in the wallet's app and
// approves the order, which unlocks the course. A course whose price a coupon
// brings to zero is unlocked at once.
//
// Seats: a course can limit its batch. Payments approved or still being checked since
// the admin last started counting each hold a seat; when none are left, new payments wait
// for the next batch. Invite codes (REF-…, see referrals.ts) go in the coupon box.

import { createHash, randomUUID } from 'node:crypto';
import { PAY_METHODS, isPayMethod, payName } from '../core/payments.ts';
import { NoticeService } from './notices.ts';
import { AppError } from './service.ts';
import type { DocRow, Store } from '../store/store.ts';
import type { AdminService } from './admin.ts';
import { getCourse } from '../content/courses.ts';
import { courseVideoOrder } from './watch.ts';
import { premiumFacts } from './learner.ts';
import { isInviteCode, type ReferralService } from './referrals.ts';

type Json = Record<string, any>;
type Lang = 'en' | 'bn';
const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const bad = (msg: string) => new AppError('bad_input', 400, msg);
const MAX_PENDING = 3;
/** While a payment is being checked, this many videos after the free demos open, so a student can start at once. */
export const PREVIEW_WHILE_PENDING = 5;

export class OrderService {
  private readonly store: Store;
  private readonly admin: AdminService;
  private readonly now: () => Date;
  private readonly notices: NoticeService;

  private readonly onSubmit: (o: { total: number; courseTitle: string; method: string; email: string }) => void;
  private readonly referrals: ReferralService | null;
  constructor(store: Store, admin: AdminService, opts: { now?: () => Date; notices?: NoticeService; referrals?: ReferralService; onSubmit?: (o: { total: number; courseTitle: string; method: string; email: string }) => void } = {}) {
    this.store = store;
    this.referrals = opts.referrals ?? null;
    this.onSubmit = opts.onSubmit ?? (() => {});
    this.notices = opts.notices ?? new NoticeService(store);
    this.admin = admin;
    this.now = opts.now ?? (() => new Date());
  }

  /** A short code the student writes in the payment's reference box, so the admin can match it. */
  static reference(learnerId: string, courseId: string) {
    return `LL${createHash('sha256').update(`${learnerId}:${courseId}`).digest('hex').slice(0, 6).toUpperCase()}`;
  }

  /** The course, if it can be bought now (offSaleToo: also one that is off sale, for people who paid or have it). */
  private course(courseId: string, offSaleToo = false) {
    const c = this.admin.courseDoc(courseId);
    if (!c || !c.published || c.access !== 'paid' || (c.offSale && !offSaleToo)) throw new AppError('not_found', 404, 'This course is not for sale.');
    return c;
  }
  /**
   * True while this student has a payment waiting for this course and none was ever rejected for it (so a made-up
   * TrxID opens a few videos once, until an admin looks). Cached for a minute; every order change clears it.
   */
  private readonly previewCache = new Map<string, { at: number; ok: boolean }>();
  async previewWhilePending(learnerId: string, courseId: string) {
    const key = `${learnerId}:${courseId}`;
    const hit = this.previewCache.get(key);
    if (hit && this.now().getTime() - hit.at < 60_000) return hit.ok;
    const mine = await this.orders((o) => o.learnerId === learnerId && o.courseId === courseId);
    const ok = mine.some((o) => o.status === 'pending') && !mine.some((o) => o.status === 'rejected');
    this.previewCache.set(key, { at: this.now().getTime(), ok });
    return ok;
  }

  /** True while a payment from this student for this course waits to be checked. */
  async isPending(learnerId: string, courseId: string) {
    return (await this.orders((o) => o.learnerId === learnerId && o.courseId === courseId && o.status === 'pending')).length > 0;
  }

  /** How many videos open early for this course: up to PREVIEW_WHILE_PENDING, never more than it has beyond the free demos. */
  earlyCount(courseId: string) {
    const c = getCourse(courseId);
    if (!c || c.access !== 'paid') return 0;
    return Math.min(PREVIEW_WHILE_PENDING, Math.max(0, courseVideoOrder(c).length - (c.sampleIds ?? []).length));
  }

  private async orders(filter: (o: Json) => boolean = () => true) {
    return (await this.store.listDocs('order')).map((d): Json => ({ id: d.id, ...d.data })).filter(filter).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }

  // ── seats ──
  /** All orders, kept for half a minute for the catalog's seat counts (every order change clears it). */
  private allCache: { at: number; rows: Json[] } | null = null;
  private async allOrders() {
    if (this.allCache && this.now().getTime() - this.allCache.at < 30_000) return this.allCache.rows;
    const rows = await this.orders();
    this.allCache = { at: this.now().getTime(), rows };
    return rows;
  }
  private takenIn(rows: Json[], courseId: string, from: string) {
    return rows.filter((o) => o.courseId === courseId && (o.status === 'approved' || o.status === 'pending') && String(o.createdAt) >= from).length;
  }
  /** Seats used in the current batch: payments approved or being checked since the admin last started counting. */
  async seatsTaken(courseId: string) {
    const c = this.admin.courseDoc(courseId);
    return this.takenIn(await this.allOrders(), courseId, c?.seatsFrom ? String(c.seatsFrom) : '');
  }
  /** Seats for one course, or null when its batch has no limit. */
  async seats(courseId: string) {
    return (await this.seatMap([courseId]))[courseId] ?? null;
  }
  /** Seats left per course, for the courses that limit their batch. */
  async seatMap(courseIds: string[]) {
    const out: Record<string, { total: number; left: number }> = {};
    const limited = courseIds.map((id) => [id, this.admin.courseDoc(id)] as const).filter(([, c]) => c && c.access === 'paid' && Number(c.seats) > 0);
    if (!limited.length) return out;
    const rows = await this.allOrders();
    for (const [id, c] of limited) out[id] = { total: Number(c!.seats), left: Math.max(0, Number(c!.seats) - this.takenIn(rows, id, c!.seatsFrom ? String(c!.seatsFrom) : '')) };
    return out;
  }

  /** Price after a coupon, with the reason when the coupon does not apply. */
  async quote(learnerId: string, email: string | null, courseId: string, codeIn: unknown) {
    const c = this.course(courseId);
    const price = Number(c.price) || 0;
    const code = str(codeIn, 24).toUpperCase();
    if (!code) return { price, discount: 0, total: price, coupon: null };
    const no = (reason: string) => ({ price, discount: 0, total: price, coupon: { code, ok: false as const, reason } });
    if (c.couponsAllowed === false) return no('Coupon codes cannot be used for this course.');
    if (isInviteCode(code)) {
      // A friend's invite code: money off a first purchase (referrals.ts decides who may use it).
      if (!this.referrals) return no('This code does not exist.');
      const r = await this.referrals.check(learnerId, code, await this.orders((o) => o.learnerId === learnerId && o.status !== 'rejected' && o.status !== 'cancelled'));
      if (!r.ok) return no(r.reason);
      const discount = r.kind === 'percent' ? Math.round((price * r.value) / 100) : Math.min(price, r.value);
      if (discount >= price) return no('This invite code cannot be used for this course.');
      return { price, discount, total: price - discount, coupon: { code, ok: true as const, kind: r.kind, value: r.value, invite: true } };
    }
    const check = this.admin.checkCoupon(code, `course:${courseId}`, email);
    if (!check.ok) return no(check.reason);
    const coupon = this.admin.couponDoc(code)!;
    const mine = await this.orders((o) => o.learnerId === learnerId && o.status !== 'rejected' && o.status !== 'cancelled');
    if (mine.filter((o) => o.coupon === code).length >= (coupon.perPerson || 1)) return no('You have already used this code.');
    if (coupon.firstOnly && mine.some((o) => o.status === 'approved')) return no('This code is for a first purchase only.');
    // Total uses count payments still waiting to be checked too, so a limited code cannot be over-used.
    if (coupon.maxUses) {
      const inUse = await this.orders((o) => o.coupon === code && o.status === 'pending');
      if ((coupon.used ?? 0) + inUse.length >= coupon.maxUses) return no('This code has been used up.');
    }
    if (coupon.waitlistOnly && !(await this.store.listWaitlist(5000)).some((w) => w.email === (email ?? '').toLowerCase())) return no('This code is for people on the waitlist.');
    const discount = check.kind === 'percent' ? Math.round((price * check.value) / 100) : Math.min(price, check.value);
    if (discount >= price && price > 0 && !coupon.maxUses) return no('This code has no use limit, so it cannot make a course free. Ask us for a new code.');
    return { price, discount, total: Math.max(0, price - discount), coupon: { code, ok: true as const, kind: check.kind, value: check.value, invite: false } };
  }

  /** What the buy page shows. */
  async page(learnerId: string, email: string | null, signedIn: boolean, courseId: string, lang: Lang) {
    const owned = await this.admin.hasAccess(learnerId, courseId);
    const c = this.course(courseId, owned || (signedIn && await this.isPending(learnerId, courseId)));
    const pay = this.admin.paymentSettings();
    const methods = PAY_METHODS.filter((m) => pay[m]?.on && pay[m]?.number).map((m) => ({ id: m, number: pay[m].number, type: pay[m].type }));
    const shown = (c.videos ?? []).filter((v: Json) => !v.hidden);
    return {
      course: {
        id: courseId, title: (lang === 'bn' && c.title.bn) || c.title.en, blurb: (lang === 'bn' && c.blurb?.bn) || c.blurb?.en || '', code: c.code || null,
        price: Number(c.price) || 0, listPrice: Number(c.listPrice) > Number(c.price) ? Number(c.listPrice) : null, accessMonths: c.accessMonths ?? 0, videos: shown.length, samples: shown.filter((v: Json) => v.sample).length,
        hours: Math.round(shown.reduce((n: number, v: Json) => n + (v.seconds || 0), 0) / 360) / 10, couponsAllowed: c.couponsAllowed !== false, tint: c.tint ?? null, pass: c.pass === true,
      },
      ...(({ bonus, freeWithOthers }) => ({ bonus, freeWithOthers }))(premiumFacts(getCourse(courseId)!, lang)),
      owned, signedIn, email, methods, note: (lang === 'bn' && pay.note?.bn) || pay.note?.en || '', support: pay.support || null,
      seats: await this.seats(courseId),
      reference: OrderService.reference(learnerId, courseId),
      orders: signedIn ? (await this.orders((o) => o.learnerId === learnerId && o.courseId === courseId)).map((o) => this.publicOrder(o)) : [],
      previewVideos: signedIn && !owned && this.earlyCount(courseId) && await this.previewWhilePending(learnerId, courseId) ? this.earlyCount(courseId) : 0,
    };
  }

  private publicOrder(o: Json) {
    return { id: o.id, courseId: o.courseId, courseTitle: o.courseTitle, method: o.method, trxId: o.trxId, total: o.total, coupon: o.coupon ?? o.referral ?? null, status: o.status, reason: o.reason ?? null, createdAt: o.createdAt, decidedAt: o.decidedAt ?? null };
  }

  async submit(learnerId: string, email: string | null, signedIn: boolean, courseId: string, body: Json) {
    if (!signedIn || !email) throw new AppError('unauthenticated', 401, 'Sign in first, so the course is added to your account.');
    const c = this.course(courseId);
    if (await this.admin.hasAccess(learnerId, courseId)) throw bad('You already have this course.');
    const q = await this.quote(learnerId, email, courseId, body.coupon);
    if (q.coupon && !q.coupon.ok) throw bad(q.coupon.reason ?? 'This coupon cannot be used.');
    const mine = await this.orders((o) => o.learnerId === learnerId && o.status === 'pending');
    if (mine.some((o) => o.courseId === courseId)) throw bad('You already sent a payment for this course. It is waiting for an admin to check it.');
    if (mine.length >= MAX_PENDING) throw bad('You have several payments waiting to be checked. Please wait until they are done.');
    const seats = await this.seats(courseId);
    if (seats && seats.left <= 0) throw new AppError('batch_full', 409, 'This batch is full. Join the waitlist on the Premium page and we will tell you when the next batch opens.', undefined, 'এই ব্যাচের সব সিট পূরণ হয়ে গেছে। প্রিমিয়াম পেজে ওয়েটলিস্টে যোগ দাও, পরের ব্যাচ খুললে জানাব।');
    const invite = q.coupon?.ok === true && q.coupon.invite;
    const base = {
      learnerId, email: email.toLowerCase(), courseId, courseTitle: c.title.en, price: q.price, coupon: q.coupon?.ok && !invite ? q.coupon.code : null, discount: q.discount, total: q.total,
      referral: invite ? q.coupon!.code : null,
      reference: OrderService.reference(learnerId, courseId), createdAt: this.now().toISOString(),
    };
    const id = randomUUID();
    if (q.total === 0) {
      // A coupon covered the whole price: nothing to check.
      const order = { ...base, method: 'free', trxId: null, senderLast4: null, status: 'approved', decidedAt: base.createdAt, decidedBy: 'system (fully discounted)' };
      await this.put(id, order);
      if (order.coupon) await this.admin.useCoupon(order.coupon);
      await this.admin.grantLearner('system (fully discounted)', courseId, learnerId, base.email, { order: id, coupon: order.coupon });
      await this.rewardInviter({ id, ...order });
      await this.notices.emit(learnerId, 'payment_approved', id, { title: c.title.en, courseId });
      return this.publicOrder({ id, ...order });
    }
    const method = isPayMethod(body.method) ? body.method : null;
    const pay = this.admin.paymentSettings();
    if (!method || !pay[method]?.on) throw bad('Choose bKash, Nagad or Rocket.');
    const trxId = str(body.trxId, 30).toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9]{8,12}$/.test(trxId)) throw bad('Enter the transaction ID (TrxID) from your payment message: 8–12 letters and numbers.');
    const senderLast4 = str(body.senderLast4, 4);
    if (!/^\d{4}$/.test(senderLast4)) throw bad('Enter the last 4 digits of the number you paid from.');
    const used = await this.orders((o) => o.trxId === trxId && o.method === method && o.status !== 'rejected' && o.status !== 'cancelled');
    if (used.length) throw bad('This transaction ID has already been used. If you think this is a mistake, contact us.');
    const order = { ...base, method, trxId, senderLast4, status: 'pending' };
    await this.put(id, order);
    await this.admin.logAudit(base.email, 'order.submit', id, { courseId, method, total: q.total, coupon: order.coupon });
    try { this.onSubmit({ total: q.total, courseTitle: c.title.en, method, email: base.email }); } catch { /* alerts never block a payment */ }
    return this.publicOrder({ id, ...order });
  }

  async cancel(learnerId: string, id: string) {
    const d = await this.store.getDoc('order', id);
    if (!d || d.data.learnerId !== learnerId) throw new AppError('not_found', 404, 'No such order.');
    if (d.data.status !== 'pending') throw bad('Only a payment that is still waiting can be cancelled.');
    await this.put(id, { ...d.data, status: 'cancelled', decidedAt: this.now().toISOString(), decidedBy: 'student' });
    return { ok: true };
  }

  async mine(learnerId: string) {
    return { orders: (await this.orders((o) => o.learnerId === learnerId)).map((o) => this.publicOrder(o)) };
  }

  /**
   * The signed-in learner's own course access, for the Paid courses page: courses they can watch
   * (approved order or a manual grant) and courses with a payment under review. Nobody else's.
   */
  async myAccess(learnerId: string, signedIn: boolean, courseIds: string[]) {
    if (!signedIn) return { owned: [] as string[], pending: [] as string[], preview: {} as Record<string, number> };
    const owned: string[] = [];
    for (const id of courseIds) if (await this.admin.hasAccess(learnerId, id)) owned.push(id);
    const pending = [...new Set((await this.orders((o) => o.learnerId === learnerId && o.status === 'pending')).map((o) => String(o.courseId)))].filter((id) => !owned.includes(id));
    // Pending courses whose next few videos are open while the payment is checked (none after a rejection): id → how many.
    const preview: Record<string, number> = {};
    for (const id of pending) if (this.earlyCount(id) && await this.previewWhilePending(learnerId, id)) preview[id] = this.earlyCount(id);
    return { owned, pending, preview };
  }

  // ── admin ──
  async adminList(status?: string) {
    const all = await this.orders();
    const counts = { pending: 0, approved: 0, rejected: 0, cancelled: 0 } as Record<string, number>;
    for (const o of all) counts[o.status] = (counts[o.status] ?? 0) + 1;
    const dupes = new Map<string, number>();
    for (const o of all) if (o.trxId) dupes.set(`${o.method}:${o.trxId}`, (dupes.get(`${o.method}:${o.trxId}`) ?? 0) + 1);
    const rejected = new Map<string, number>();
    for (const o of all) if (o.status === 'rejected') rejected.set(o.learnerId, (rejected.get(o.learnerId) ?? 0) + 1);
    const revenue = all.filter((o) => o.status === 'approved').reduce((n, o) => n + (o.total || 0), 0);
    return {
      counts, revenue,
      orders: all.filter((o) => !status || status === 'all' || o.status === status).slice(0, 300).map((o) => ({ ...o, duplicate: o.trxId ? (dupes.get(`${o.method}:${o.trxId}`) ?? 0) > 1 : false, rejectedBefore: rejected.get(o.learnerId) ?? 0 })),
    };
  }
  /** Approve (after the admin found the payment in the wallet statement and typed its amount) or reject. */
  async decide(actor: string, id: string, approve: boolean, reasonIn: unknown, seenAmountIn?: unknown) {
    const d = await this.store.getDoc('order', id);
    if (!d) throw new AppError('not_found', 404, 'No such order.');
    if (d.data.status !== 'pending') throw bad(`This order is already ${d.data.status}.`);
    const reason = str(reasonIn, 300);
    if (!approve && !reason) throw bad('Tell the student why, e.g. "No payment with this TrxID".');
    let seenAmount: number | null = null;
    if (approve) {
      seenAmount = Number(String(seenAmountIn ?? '').replace(/[৳,\s]/g, ''));
      if (!Number.isFinite(seenAmount) || seenAmount <= 0) throw bad(`Find TrxID ${d.data.trxId} in your ${payName(d.data.method)} statement and type the amount you see there.`);
      if (Math.round(seenAmount) !== Math.round(Number(d.data.total))) throw bad(`The amount you typed (৳${seenAmount}) does not match this order (৳${d.data.total}). Check the TrxID again, or reject the order.`);
      const others = await this.orders((o) => o.trxId === d.data.trxId && o.method === d.data.method && o.status === 'approved');
      if (others.length) throw bad('Another order with this TrxID is already approved. Reject this one.');
    }
    const data = { ...d.data, status: approve ? 'approved' : 'rejected', reason: approve ? null : reason, decidedAt: this.now().toISOString(), decidedBy: actor, ...(approve ? { seenAmount } : {}) };
    await this.put(id, data);
    if (approve) {
      await this.admin.grantLearner(actor, d.data.courseId, d.data.learnerId, d.data.email, { order: id, trxId: d.data.trxId, total: d.data.total, seenAmount });
      if (d.data.coupon) await this.admin.useCoupon(d.data.coupon);
      await this.rewardInviter({ id, ...data });
    } else await this.admin.logAudit(actor, 'order.reject', id, { reason, trxId: d.data.trxId });
    await this.notices.emit(d.data.learnerId, approve ? 'payment_approved' : 'payment_rejected', id, { title: d.data.courseTitle, courseId: d.data.courseId });
    return { ok: true, status: data.status };
  }
  async pendingCount() { return (await this.orders((o) => o.status === 'pending')).length; }
  /** A friend paid with an invite code: the student who invited them gets a gift code. Never blocks the order. */
  private async rewardInviter(order: Json & { id: string }) {
    if (!order.referral || !this.referrals) return;
    try { await this.referrals.reward(order); } catch (e) { console.warn('invite gift:', (e as Error).message); }
  }

  private async put(id: string, data: Json) {
    await this.store.putDoc({ kind: 'order', id, data, updatedAt: this.now().toISOString() });
    this.previewCache.delete(`${data.learnerId}:${data.courseId}`);
    this.allCache = null;
  }
}

export type { DocRow };
