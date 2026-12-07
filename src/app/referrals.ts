// Invite a friend. Every signed-in student has an invite code (REF-XXXXXX) and a link that carries it.
//
// - The friend types the code (or opens the link) at checkout and gets the friend's discount on
//   their FIRST Premium course. It goes in the coupon box, so it cannot be added to another coupon.
// - When the friend's payment is approved, the student who invited them gets a one-time gift code
//   (GIFT-XXXXXX) for any Premium course, for their own account only, up to maxRewards gifts.
// - Nothing is paid out in cash, and nothing is given for a payment that is rejected or cancelled.
// The admin switches the program on and sets both amounts (Admin → Coupons).

import { randomBytes } from 'node:crypto';
import type { Store } from '../store/store.ts';
import type { AdminService } from './admin.ts';
import { NoticeService } from './notices.ts';

type Json = Record<string, any>;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I, so a code read aloud is typed right
const randomCode = (prefix: string) => `${prefix}-${[...randomBytes(6)].map((b) => ALPHABET[b % ALPHABET.length]).join('')}`;
export const INVITE_CODE = /^REF-[A-HJ-NP-Z2-9]{6}$/;
export const isInviteCode = (code: string) => code.startsWith('REF-');
const moneyText = (m: { kind: string; value: number }) => (m.kind === 'percent' ? `${m.value}%` : `৳${m.value}`);

type Money = { kind: 'percent' | 'fixed'; value: number };
/** What a student sees in "Invite a friend" (code is null while signed out or while the program is off). */
export interface InviteCard {
  on: boolean; friend: Money; reward: Money; maxRewards: number; rewardDays: number; signedIn: boolean;
  code: string | null; joined: number; waiting: number; capped: boolean;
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
    if (!signedIn || !email) return { ...base, signedIn: false, code: null, joined: 0, waiting: 0, rewards: [], capped: false };
    const gifts = (await this.store.listDocs('referral_reward')).filter((r) => r.data.referrer === learnerId).sort((a, b) => String(b.data.at).localeCompare(String(a.data.at)));
    const rewards = gifts.map((g) => {
      const c = this.admin.couponDoc(g.data.code);
      const today = this.now().toISOString().slice(0, 10);
      return { code: g.data.code, kind: c?.kind ?? s.reward.kind, value: c?.value ?? s.reward.value, used: (c?.used ?? 0) >= 1, expired: Boolean(c?.end && c.end < today), end: c?.end ?? null, at: g.data.at };
    });
    // A student sees their code only while the program is on; gift codes they earned stay listed either way.
    if (!s.on) return { ...base, signedIn: true, code: null, joined: gifts.length, waiting: 0, rewards, capped: gifts.length >= s.maxRewards };
    const code = await this.codeFor(learnerId, email);
    const orders = (await this.store.listDocs('order')).filter((o) => o.data.referral === code);
    return { ...base, signedIn: true, code, joined: orders.filter((o) => o.data.status === 'approved').length, waiting: orders.filter((o) => o.data.status === 'pending').length, rewards, capped: gifts.length >= s.maxRewards };
  }

  /** For the admin: how the program is doing, and who invites the most. */
  async stats() {
    const orders = (await this.store.listDocs('order')).filter((o) => o.data.referral);
    const gifts = await this.store.listDocs('referral_reward');
    const by = new Map<string, { email: string; joined: number; gifts: number; used: number }>();
    for (const o of orders) {
      if (o.data.status !== 'approved') continue;
      const owner = await this.owner(String(o.data.referral));
      if (!owner) continue;
      const row = by.get(owner.learnerId) ?? { email: owner.email, joined: 0, gifts: 0, used: 0 };
      row.joined += 1; by.set(owner.learnerId, row);
    }
    for (const g of gifts) {
      const row = by.get(g.data.referrer) ?? { email: g.data.email, joined: 0, gifts: 0, used: 0 };
      row.gifts += 1; if ((this.admin.couponDoc(g.data.code)?.used ?? 0) >= 1) row.used += 1;
      by.set(g.data.referrer, row);
    }
    const approved = orders.filter((o) => o.data.status === 'approved');
    return {
      friends: approved.length, waiting: orders.filter((o) => o.data.status === 'pending').length,
      discountGiven: approved.reduce((n, o) => n + (Number(o.data.discount) || 0), 0),
      gifts: gifts.length, giftsUsed: [...by.values()].reduce((n, r) => n + r.used, 0),
      top: [...by.values()].sort((a, b) => b.joined - a.joined || b.gifts - a.gifts).slice(0, 20),
    };
  }
}
