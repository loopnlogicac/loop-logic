// Invite a friend. Every signed-in student has an invite code (REF-XXXXXX) and a link that carries it.
//
// - The friend types the code (or opens the link) at checkout and gets the friend's discount on
//   their FIRST Premium course. It goes in the coupon box, so it cannot be added to another coupon.
// - When the friend's payment is approved, the student who invited them gets a one-time gift code
//   (GIFT-XXXXXX) for any Premium course, for their own account only, up to maxRewards gifts.
// - Nothing is paid out in cash, and nothing is given for a payment that is rejected or cancelled.
// The admin switches the program on and sets both amounts (Admin → Coupons).
//
// Personal links: loopnlogic.com/i/REF-XXXXXX always works, and a student may pick a name for a shorter,
// friendlier link (loopnlogic.com/i/adib). Names are unique, can change once a week, and an old name keeps
// working for 30 days (nobody else can take it meanwhile). An admin can remove a name that is rude.

import { randomBytes } from 'node:crypto';
import { AppError } from './service.ts';
import type { Store } from '../store/store.ts';
import type { AdminService } from './admin.ts';
import { NoticeService } from './notices.ts';

type Json = Record<string, any>;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I, so a code read aloud is typed right
const randomCode = (prefix: string) => `${prefix}-${[...randomBytes(6)].map((b) => ALPHABET[b % ALPHABET.length]).join('')}`;
export const INVITE_CODE = /^REF-[A-HJ-NP-Z2-9]{6}$/;
export const isInviteCode = (code: string) => code.startsWith('REF-');
const moneyText = (m: { kind: string; value: number }) => (m.kind === 'percent' ? `${m.value}%` : `৳${m.value}`);

/** A link name: 3–20 letters, digits, - or _, starting with a letter. Matched without case. */
export const LINK_NAME = /^[a-z][a-z0-9_-]{2,19}$/i;
const LINK_RESERVED = /^(admin|administrator|mod|moderator|support|help|staff|team|teacher|instructor|loop|logic|loopnlogic|loopandlogic|loop-logic|official|root|system|null|undefined|anonymous|ref|gift|coupon|discount|offer|free|premium|bkash|nagad|payment|pay|login|signin|signup)$/i;
const LINK_RUDE = /(fuck|shit|bitch|cunt|dick|porn|sex|nude|kutta|harami|magi|choda|chudi|bal(?![a-z]))/i;
const LINK_CHANGE_DAYS = 7;
/** An old link name keeps working, and stays reserved, for this long after a change. */
export const LINK_GRACE_DAYS = 30;
const DAY = 86_400_000;
const bad = (en: string, bn: string) => new AppError('bad_input', 400, en, undefined, bn);

type Money = { kind: 'percent' | 'fixed'; value: number };
/** What a student sees in "Invite a friend" (code is null while signed out or while the program is off). */
export interface InviteCard {
  on: boolean; friend: Money; reward: Money; maxRewards: number; rewardDays: number; signedIn: boolean;
  code: string | null; joined: number; waiting: number; capped: boolean;
  /** The student's chosen link name, and when they may change it next (null: now). */
  link: { name: string; changeAfter: string | null } | null;
  rewards: { code: string; kind: string; value: number; used: boolean; expired: boolean; end: string | null; at: string }[];
}

export class ReferralService {
  private readonly store: Store;
  private readonly admin: AdminService;
  private readonly notices: NoticeService;
  private readonly now: () => Date;
  constructor(store: Store, admin: AdminService, opts: { notices?: NoticeService; now?: () => Date } = {}) {
    this.store = store;
    this.admin = admin;
    this.notices = opts.notices ?? new NoticeService(store);
    this.now = opts.now ?? (() => new Date());
  }

  /** The student's invite code, made the first time they ask for it. */
  async codeFor(learnerId: string, email: string) {
    const have = await this.store.getDoc('referrer', learnerId);
    if (have?.data.code) return String(have.data.code);
    let code = randomCode('REF');
    while (await this.store.getDoc('referral', code)) code = randomCode('REF');
    const at = this.now().toISOString();
    await this.store.putDoc({ kind: 'referral', id: code, data: { learnerId, email: email.toLowerCase(), createdAt: at }, updatedAt: at });
    await this.store.putDoc({ kind: 'referrer', id: learnerId, data: { code, email: email.toLowerCase(), createdAt: at }, updatedAt: at });
    return code;
  }
  async owner(code: string) {
    if (!INVITE_CODE.test(code)) return null;
    const d = await this.store.getDoc('referral', code);
    return d ? { learnerId: String(d.data.learnerId), email: String(d.data.email) } : null;
  }

  /**
   * May this buyer use this invite code? `mine` is the buyer's own orders. The friend's discount is for a
   * first purchase only, once per person, and never with the buyer's own code.
   */
  async check(buyerId: string, code: string, mine: Json[]) {
    const s = this.admin.referralSettings();
    const no = (reason: string) => ({ ok: false as const, reason });
    if (!s.on) return no('Invite codes are switched off right now.');
    const owner = await this.owner(code);
    if (!owner) return no('This code does not exist.');
    if (owner.learnerId === buyerId) return no('This is your own invite code. Share it with a friend instead.');
    const live = mine.filter((o) => o.status === 'approved' || o.status === 'pending');
    if (live.some((o) => o.referral)) return no('You have already used an invite code.');
    if (mine.some((o) => o.status === 'approved')) return no('Invite codes are for a first purchase only.');
    return { ok: true as const, kind: s.friend.kind, value: s.friend.value, referrer: owner.learnerId };
  }

  /** After a friend's payment with an invite code is approved: a gift code for the student who invited them. */
  async reward(order: Json & { id: string }) {
    if (!order.referral) return null;
    if (await this.store.getDoc('referral_reward', order.id)) return null; // already given for this order
    const owner = await this.owner(String(order.referral));
    if (!owner || owner.learnerId === order.learnerId) return null;
    const s = this.admin.referralSettings();
    const given = (await this.store.listDocs('referral_reward')).filter((r) => r.data.referrer === owner.learnerId).length;
    if (given >= s.maxRewards) return null;
    let code = randomCode('GIFT');
    while (this.admin.couponDoc(code)) code = randomCode('GIFT');
    const end = new Date(this.now().getTime() + s.rewardDays * 86_400_000).toISOString().slice(0, 10);
    await this.admin.addRewardCoupon(code, { kind: s.reward.kind, value: s.reward.value, forEmail: owner.email, end, referrer: owner.learnerId, friendOrder: order.id });
    const at = this.now().toISOString();
    await this.store.putDoc({ kind: 'referral_reward', id: order.id, data: { referrer: owner.learnerId, email: owner.email, code, courseId: order.courseId, friendEmail: order.email, at }, updatedAt: at });
    await this.notices.emit(owner.learnerId, 'referral_reward', order.id, { title: `${code} · ${moneyText(s.reward)}` });
    await this.admin.logAudit('system (invite)', 'referral.reward', code, { inviter: owner.email, friend: order.email, course: order.courseId });
    return code;
  }

  /** The student's invite card: their code, what a friend gets, what they get, and their gift codes. */
  async mine(learnerId: string, email: string | null, signedIn: boolean): Promise<InviteCard> {
    const s = this.admin.referralSettings();
    const base = { on: s.on, friend: s.friend, reward: s.reward, maxRewards: s.maxRewards, rewardDays: s.rewardDays };
    if (!signedIn || !email) return { ...base, signedIn: false, code: null, joined: 0, waiting: 0, rewards: [], capped: false, link: null };
    const gifts = (await this.store.listDocs('referral_reward')).filter((r) => r.data.referrer === learnerId).sort((a, b) => String(b.data.at).localeCompare(String(a.data.at)));
    const rewards = gifts.map((g) => {
      const c = this.admin.couponDoc(g.data.code);
      const today = this.now().toISOString().slice(0, 10);
      return { code: g.data.code, kind: c?.kind ?? s.reward.kind, value: c?.value ?? s.reward.value, used: (c?.used ?? 0) >= 1, expired: Boolean(c?.end && c.end < today), end: c?.end ?? null, at: g.data.at };
    });
    // A student sees their code only while the program is on; gift codes they earned stay listed either way.
    if (!s.on) return { ...base, signedIn: true, code: null, joined: gifts.length, waiting: 0, rewards, capped: gifts.length >= s.maxRewards, link: null };
    const code = await this.codeFor(learnerId, email);
    const orders = (await this.store.listDocs('order')).filter((o) => o.data.referral === code);
    return { ...base, signedIn: true, code, joined: orders.filter((o) => o.data.status === 'approved').length, waiting: orders.filter((o) => o.data.status === 'pending').length, rewards, capped: gifts.length >= s.maxRewards, link: await this.linkOf(learnerId) };
  }

  // ── personal links ──
  private async linkOf(learnerId: string) {
    const r = await this.store.getDoc('referrer', learnerId);
    if (!r?.data.link) return null;
    const changed = r.data.linkChangedAt ? Date.parse(r.data.linkChangedAt) : 0;
    const after = changed + LINK_CHANGE_DAYS * DAY;
    return { name: String(r.data.link), changeAfter: after > this.now().getTime() ? new Date(after).toISOString() : null };
  }
  /** Is this name free for this student? Taken by someone else, or someone's old name still in its 30 days, is not. */
  private async nameFree(key: string, learnerId: string) {
    const d = await this.store.getDoc('invite_link', key);
    if (!d || d.data.learnerId === learnerId) return true;
    if (d.data.removedBy) return false; // removed by an admin: never given out again
    return Boolean(d.data.retiredAt && this.now().getTime() - Date.parse(d.data.retiredAt) > LINK_GRACE_DAYS * DAY);
  }
  private async retire(key: string) {
    const d = await this.store.getDoc('invite_link', key);
    if (!d || d.data.retiredAt) return;
    const at = this.now().toISOString();
    await this.store.putDoc({ kind: 'invite_link', id: key, data: { ...d.data, retiredAt: at }, updatedAt: at });
  }

  /** The student picks (or clears, with an empty name) the name in their link: loopnlogic.com/i/<name>. */
  async setLink(learnerId: string, email: string | null, signedIn: boolean, body: Json) {
    if (!signedIn || !email) throw new AppError('unauthenticated', 401, 'Sign in to choose your link.', undefined, 'লিংক বেছে নিতে সাইন ইন করো।');
    if (!this.admin.referralSettings().on) throw bad('Invites are switched off right now.', 'এখন আমন্ত্রণ বন্ধ আছে।');
    const raw = String(body.name ?? '').trim().replace(/^@/, '');
    const code = await this.codeFor(learnerId, email);
    const me = (await this.store.getDoc('referrer', learnerId))!;
    const current = me.data.link ? String(me.data.link) : null;
    if (raw && current && raw.toLowerCase() === current.toLowerCase() && raw === current) return { name: current, code };
    const changeAfter = me.data.linkChangedAt ? Date.parse(me.data.linkChangedAt) + LINK_CHANGE_DAYS * DAY : 0;
    // Fixing the capital letters of the same name is always allowed; a new name once a week.
    const sameName = Boolean(raw && current && raw.toLowerCase() === current.toLowerCase());
    if (raw && !sameName && changeAfter > this.now().getTime()) throw bad('You can change your link once a week. Your current link keeps working.', 'সপ্তাহে একবার লিংক বদলানো যায়। তোমার এখনকার লিংক কাজ করছে।');
    if (raw) {
      if (!LINK_NAME.test(raw)) throw bad('Use 3–20 letters, numbers, - or _, starting with a letter.', '৩–২০টি অক্ষর, সংখ্যা, - বা _ ব্যবহার করো; শুরুতে একটা অক্ষর।');
      if (/\d{6,}/.test(raw)) throw bad('Leave out long numbers such as phone numbers.', 'ফোন নম্বরের মতো লম্বা সংখ্যা দিও না।');
      if (LINK_RESERVED.test(raw) || LINK_RUDE.test(raw) || /^(ref|gift)[-_]/i.test(raw)) throw bad('Choose another name.', 'অন্য একটা নাম বেছে নাও।');
      if (!(await this.nameFree(raw.toLowerCase(), learnerId))) throw bad('That name is taken. Try another.', 'এই নামটা কেউ নিয়ে নিয়েছে। অন্য একটা চেষ্টা করো।');
    }
    const at = this.now().toISOString();
    if (current && !sameName) await this.retire(current.toLowerCase());
    if (raw) await this.store.putDoc({ kind: 'invite_link', id: raw.toLowerCase(), data: { learnerId, code, name: raw, createdAt: at }, updatedAt: at });
    await this.store.putDoc({ kind: 'referrer', id: learnerId, data: { ...me.data, link: raw || null, linkChangedAt: current && !sameName ? at : me.data.linkChangedAt ?? null }, updatedAt: at });
    return { name: raw || null, code };
  }

  /**
   * Where /i/<name> goes: the invite code it stands for (and the name, to greet the friend). Works for a
   * REF-XXXXXX code too. Null when the name is unknown, was removed, or its 30 days after a change are over.
   */
  async resolve(nameIn: string): Promise<{ code: string; name: string | null } | null> {
    const name = decodeURIComponent(String(nameIn)).trim();
    if (INVITE_CODE.test(name.toUpperCase())) return (await this.owner(name.toUpperCase())) ? { code: name.toUpperCase(), name: null } : null;
    if (!LINK_NAME.test(name)) return null;
    const d = await this.store.getDoc('invite_link', name.toLowerCase());
    if (!d || d.data.removedBy) return null;
    if (d.data.retiredAt && this.now().getTime() - Date.parse(d.data.retiredAt) > LINK_GRACE_DAYS * DAY) return null;
    // An old name still works for its 30 days, and greets with the student's current name.
    const r = await this.store.getDoc('referrer', d.data.learnerId);
    return { code: String(d.data.code), name: String(r?.data.link ?? d.data.name) };
  }

  /** An admin removes a link name (rude, or pretending to be someone). The student keeps their code and can pick another. */
  async removeLink(actor: string, nameIn: unknown) {
    const key = String(nameIn ?? '').trim().replace(/^.*\/i\//, '').replace(/^@/, '').toLowerCase();
    const d = await this.store.getDoc('invite_link', key);
    if (!d) throw new AppError('not_found', 404, 'No invite link with that name.');
    const at = this.now().toISOString();
    await this.store.putDoc({ kind: 'invite_link', id: key, data: { ...d.data, retiredAt: d.data.retiredAt ?? at, removedBy: actor }, updatedAt: at });
    const r = await this.store.getDoc('referrer', d.data.learnerId);
    if (r && String(r.data.link ?? '').toLowerCase() === key) await this.store.putDoc({ kind: 'referrer', id: r.id, data: { ...r.data, link: null, linkChangedAt: null }, updatedAt: at });
    await this.admin.logAudit(actor, 'referral.link_removed', key, { owner: r?.data.email ?? null });
    return { ok: true, name: key };
  }

  /** For the admin: how the program is doing, and who invites the most. */
  async stats() {
    const orders = (await this.store.listDocs('order')).filter((o) => o.data.referral);
    const gifts = await this.store.listDocs('referral_reward');
    const by = new Map<string, { email: string; link: string | null; joined: number; gifts: number; used: number }>();
    for (const o of orders) {
      if (o.data.status !== 'approved') continue;
      const owner = await this.owner(String(o.data.referral));
      if (!owner) continue;
      const row = by.get(owner.learnerId) ?? { email: owner.email, link: null, joined: 0, gifts: 0, used: 0 };
      row.joined += 1; by.set(owner.learnerId, row);
    }
    for (const g of gifts) {
      const row = by.get(g.data.referrer) ?? { email: g.data.email, link: null, joined: 0, gifts: 0, used: 0 };
      row.gifts += 1; if ((this.admin.couponDoc(g.data.code)?.used ?? 0) >= 1) row.used += 1;
      by.set(g.data.referrer, row);
    }
    for (const [id, row] of by) row.link = (await this.store.getDoc('referrer', id))?.data.link ?? null;
    const links = (await this.store.listDocs('invite_link')).filter((l) => !l.data.retiredAt).length;
    const approved = orders.filter((o) => o.data.status === 'approved');
    return {
      links,
      friends: approved.length, waiting: orders.filter((o) => o.data.status === 'pending').length,
      discountGiven: approved.reduce((n, o) => n + (Number(o.data.discount) || 0), 0),
      gifts: gifts.length, giftsUsed: [...by.values()].reduce((n, r) => n + r.used, 0),
      top: [...by.values()].sort((a, b) => b.joined - a.joined || b.gifts - a.gifts).slice(0, 20),
    };
  }
}
