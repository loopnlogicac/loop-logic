// Age band and guardian consent for learner profiling.
//
// What "profiling" covers here: the reading profile that adapts lessons, the learner model
// (Bayesian Knowledge Tracing per concept, "study next", adaptive-quiz difficulty). Everything
// else (lessons, practice, Ask AI with citations, certificates) works the same for everyone.
//
// Rules (CONSENT_VERSION):
//   - A learner states an age band once: under 13, 13–17, or 18+. It can be changed.
//   - 18+: profiling follows the learner's own "Adapt lessons to me" switch, as before.
//   - Under 18: profiling stays OFF until a parent or guardian gives consent. The learner
//     creates a one-time consent link (valid 14 days) and shares it with the guardian, who opens
//     it on their own device, reads a plain notice (EN/BN) and confirms with their name and
//     relation. The guardian (or the learner) can withdraw at any time; profiling stops at once.
//   - Not stated yet: governed by CONSENT_DEFAULT. 'allow' (default) keeps today's behaviour for
//     existing accounts and asks them to state an age band; 'deny' treats unknown as a minor
//     (for a deployment aimed at schools).
//
// Honest limit: the guardian's identity is declared, not verified. Verified consent needs an
// email or SMS one-time code, which needs a paid sender; that is a documented next step.
// Only a hash of the link token is stored; the guardian's name and relation are kept with the
// timestamp and the notice version so the record can be shown and exported.

import { createHash, randomBytes } from 'node:crypto';
import type { Store } from '../store/store.ts';
import { AppError } from './service.ts';

export const CONSENT_VERSION = 'guardian-consent@1.0.0';
export type AgeBand = 'under13' | '13to17' | '18plus';
const BANDS: AgeBand[] = ['under13', '13to17', '18plus'];
const LINK_DAYS = 14;
const RELATIONS = ['mother', 'father', 'guardian', 'teacher_on_behalf_of_school'] as const;

interface ConsentRecord {
  ageBand: AgeBand | null;
  statedAt: string | null;
  guardian: { name: string; relation: string; consentedAt: string; notice: string } | null;
  withdrawnAt: string | null;
  pending: { tokenHash: string; expiresAt: string } | null;
  /** Hash of the link the guardian used; it stays valid for withdrawing consent. */
  guardianLink: string | null;
  history: { at: string; event: string }[];
}

const empty = (): ConsentRecord => ({ ageBand: null, statedAt: null, guardian: null, withdrawnAt: null, pending: null, guardianLink: null, history: [] });
const hash = (s: string) => createHash('sha256').update(s).digest('hex');

export const NOTICE = {
  en: [
    'Loop & Logic adapts lessons to each learner. To do that it keeps a record of which questions they answered and whether they were right, and estimates which topics they know.',
    'We use this only to choose easier or harder material and to suggest what to study next. We never label personality or "learning style", never sell data, and never show ads based on it.',
    'Without your consent everything still works, but every learner under 18 sees the standard version and no learning profile is built.',
    'You can withdraw at any time from this page or from the learner\'s profile. The learner can download or delete their data at any time.',
  ],
  bn: [
    'লুপ অ্যান্ড লজিক প্রত্যেক শিক্ষার্থীর জন্য পাঠ মানিয়ে নেয়। এজন্য সে কোন প্রশ্নের উত্তর দিয়েছে আর ঠিক হয়েছে কি না তার রেকর্ড রাখে, আর কোন বিষয়গুলো সে জানে তার একটা আন্দাজ করে।',
    'এটা শুধু সহজ বা কঠিন পাঠ বেছে নিতে আর পরের পড়ার পরামর্শ দিতে ব্যবহার হয়। আমরা কখনো ব্যক্তিত্ব বা "শেখার ধরন" লেবেল দিই না, ডেটা বিক্রি করি না, এর ভিত্তিতে বিজ্ঞাপনও দেখাই না।',
    'আপনার সম্মতি ছাড়াও সব কিছু চলবে, তবে ১৮ বছরের কম বয়সী শিক্ষার্থী সাধারণ সংস্করণ দেখবে এবং কোনো শেখার প্রোফাইল তৈরি হবে না।',
    'আপনি যেকোনো সময় এই পাতা বা শিক্ষার্থীর প্রোফাইল থেকে সম্মতি তুলে নিতে পারেন। শিক্ষার্থী যেকোনো সময় নিজের ডেটা ডাউনলোড বা মুছে ফেলতে পারে।',
  ],
};

export class ConsentService {
  private readonly store: Store;
  private readonly unknown: 'allow' | 'deny';
  private readonly now: () => Date;
  constructor(store: Store, opts: { unknownAge?: 'allow' | 'deny'; now?: () => Date } = {}) {
    this.store = store;
    this.unknown = opts.unknownAge ?? 'allow';
    this.now = opts.now ?? (() => new Date());
  }

  private async load(learnerId: string): Promise<ConsentRecord> {
    const doc = await this.store.getDoc('consent', learnerId);
    return { ...empty(), ...(doc?.data ?? {}) };
  }
  private async save(learnerId: string, r: ConsentRecord) {
    r.history = r.history.slice(-50);
    await this.store.putDoc({ kind: 'consent', id: learnerId, data: r, updatedAt: this.now().toISOString() });
  }

  /** May the learner model and lesson adaptation run for this learner? */
  async profilingAllowed(learnerId: string): Promise<{ allowed: boolean; reason?: string }> {
    const r = await this.load(learnerId);
    if (r.ageBand === '18plus') return { allowed: true };
    if (r.ageBand === null) return this.unknown === 'allow' ? { allowed: true } : { allowed: false, reason: 'age_not_stated' };
    if (r.guardian && !r.withdrawnAt) return { allowed: true };
    return { allowed: false, reason: 'guardian_consent_needed' };
  }

  async status(learnerId: string) {
    const r = await this.load(learnerId);
    const p = await this.profilingAllowed(learnerId);
    const live = r.pending && r.pending.expiresAt > this.now().toISOString() ? r.pending.expiresAt : null;
    return {
      version: CONSENT_VERSION,
      ageBand: r.ageBand,
      needsGuardian: r.ageBand === 'under13' || r.ageBand === '13to17',
      guardian: r.guardian && !r.withdrawnAt ? { name: r.guardian.name, relation: r.guardian.relation, consentedAt: r.guardian.consentedAt } : null,
      withdrawnAt: r.withdrawnAt,
      linkPendingUntil: live,
      profiling: p.allowed,
      reason: p.reason ?? null,
      history: r.history,
    };
  }

  async setAgeBand(learnerId: string, band: unknown) {
    if (!BANDS.includes(band as AgeBand)) throw new AppError('bad_input', 400, 'ageBand must be under13, 13to17 or 18plus');
    const r = await this.load(learnerId);
    const at = this.now().toISOString();
    r.ageBand = band as AgeBand;
    r.statedAt = at;
    r.history.push({ at, event: `age_band:${band}` });
    await this.save(learnerId, r);
    return this.status(learnerId);
  }

  /** A one-time link for the guardian. Only its hash is stored. */
  async createLink(learnerId: string) {
    const r = await this.load(learnerId);
    if (r.ageBand !== 'under13' && r.ageBand !== '13to17') throw new AppError('not_minor', 409, 'Guardian consent is only needed for learners under 18.');
    const token = randomBytes(24).toString('base64url');
    const at = this.now();
    r.pending = { tokenHash: hash(token), expiresAt: new Date(at.getTime() + LINK_DAYS * 864e5).toISOString() };
    r.history.push({ at: at.toISOString(), event: 'link_created' });
    await this.save(learnerId, r);
    await this.store.putDoc({ kind: 'consent_link', id: hash(token), data: { learnerId }, updatedAt: at.toISOString() });
    return { path: `/consent.html#${token}`, expiresAt: r.pending.expiresAt };
  }

  private async byToken(token: unknown, purpose: 'give' | 'withdraw' = 'give'): Promise<{ learnerId: string; r: ConsentRecord }> {
    if (typeof token !== 'string' || token.length < 20 || token.length > 100) throw new AppError('bad_link', 404, 'This consent link is not valid.');
    const link = await this.store.getDoc('consent_link', hash(token));
    const learnerId = link?.data.learnerId as string | undefined;
    if (!learnerId) throw new AppError('bad_link', 404, 'This consent link is not valid.');
    const r = await this.load(learnerId);
    const h = hash(token);
    if (purpose === 'withdraw' && r.guardianLink === h) return { learnerId, r };
    if (!r.pending || r.pending.tokenHash !== h || r.pending.expiresAt <= this.now().toISOString()) throw new AppError('bad_link', 404, 'This consent link has expired or was replaced. Ask the learner for a new one.');
    return { learnerId, r };
  }

  /** What the guardian sees: the notice and the learner's age band (no other learner data). */
  async linkView(token: unknown, lang: 'en' | 'bn') {
    const { r } = await this.byToken(token, 'withdraw');
    return { version: CONSENT_VERSION, ageBand: r.ageBand, notice: NOTICE[lang], relations: RELATIONS, alreadyGiven: Boolean(r.guardian && !r.withdrawnAt) };
  }

  async give(token: unknown, input: { name?: unknown; relation?: unknown; agree?: unknown }) {
    const { learnerId, r } = await this.byToken(token);
    const name = typeof input.name === 'string' ? input.name.trim().replace(/\s+/g, ' ') : '';
    if (name.length < 2 || name.length > 80) throw new AppError('bad_input', 400, 'Please write your full name.');
    if (!RELATIONS.includes(input.relation as typeof RELATIONS[number])) throw new AppError('bad_input', 400, 'Please choose your relation to the learner.');
    if (input.agree !== true) throw new AppError('bad_input', 400, 'Please tick the box to give consent.');
    const at = this.now().toISOString();
    r.guardian = { name, relation: input.relation as string, consentedAt: at, notice: CONSENT_VERSION };
    r.withdrawnAt = null;
    r.guardianLink = r.pending!.tokenHash;
    r.pending = null;
    r.history.push({ at, event: `guardian_consent:${input.relation}` });
    await this.save(learnerId, r);
    return { ok: true };
  }

  async withdraw(learnerId: string) {
    const r = await this.load(learnerId);
    const at = this.now().toISOString();
    r.withdrawnAt = at;
    r.pending = null;
    r.history.push({ at, event: 'withdrawn_by_learner' });
    await this.save(learnerId, r);
    return this.status(learnerId);
  }

  async withdrawByToken(token: unknown) {
    const { learnerId, r } = await this.byToken(token, 'withdraw');
    const at = this.now().toISOString();
    r.withdrawnAt = at;
    r.history.push({ at, event: 'withdrawn_by_guardian' });
    await this.save(learnerId, r);
    return { ok: true };
  }

  /** For data export. */
  async export(learnerId: string) { const r = await this.load(learnerId); const { guardianLink: _g, ...rest } = r; return { ...rest, pending: r.pending ? { expiresAt: r.pending.expiresAt } : null }; }
}
