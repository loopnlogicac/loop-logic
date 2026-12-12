// Online, self-serve learning pilot (protocol: pilot/README.md, "Online mode").
//
// A signed-in learner aged 18+ opens /pilot.html, agrees to the participant information,
// takes a 10-item pre-test, and is then placed at random in one of two groups:
//   adaptive  – the site as it is (lesson adaptation, learner model, Ask AI with citations)
//   standard  – the same content without personalisation (scripts/pilot-assign.ts's switch,
//               here set automatically through the "pilot_arm" doc)
// Randomisation: permuted blocks of 2 inside strata (pre-test score ≥ 5 or not × form order),
// so the groups stay balanced as people join. Form order (A then B, or B then A) alternates
// with the participant number. The post-test opens POST_AFTER_DAYS after joining.
//
// Only a participant code, scores and timestamps are kept for the study; the admin export
// carries codes only. Withdrawal removes the scores and switches personalisation back on.

import { randomInt } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Store } from '../store/store.ts';
import { AppError } from './service.ts';

export const PILOT_VERSION = 'pilot-online@1.0.0';
type Lang = 'en' | 'bn';
type Arm = 'adaptive' | 'standard';
type Form = 'A' | 'B';

interface Item { n: number; skill: string; en: string; bn: string; options: string[]; options_bn?: string[]; answer: number }
interface Items { topic: string; max_score: number; forms: Record<Form, Item[]> }

interface Participant {
  code: string;
  enrolledAt: string;
  consent: string;
  formOrder: 'AB' | 'BA';
  pre: { score: number; at: string; answers: number[] } | null;
  arm: Arm | null;
  stratum: string | null;
  post: { score: number; at: string; answers: number[] } | null;
  withdrawnAt: string | null;
}

export const STUDY_TOPICS = [
  { track: 'machine-learning', topic: 'ml-confusion-matrix' },
  { track: 'machine-learning', topic: 'ml-precision-recall' },
  { track: 'machine-learning', topic: 'ml-roc-auc' },
  { track: 'machine-learning', topic: 'ml-evaluation-practice-sheet' },
];

export class PilotService {
  private readonly store: Store;
  private readonly items: Items;
  private readonly now: () => Date;
  readonly open: boolean;
  readonly enrollUntil: string | null;
  readonly closesAt: string | null;
  readonly postAfterDays: number;
  readonly allowGuests: boolean;

  constructor(store: Store, itemsFile: string, opts: { open?: boolean; enrollUntil?: string | null; closesAt?: string | null; postAfterDays?: number; allowGuests?: boolean; now?: () => Date } = {}) {
    this.store = store;
    this.items = JSON.parse(readFileSync(itemsFile, 'utf8'));
    this.open = opts.open ?? false;
    this.enrollUntil = opts.enrollUntil ?? null;
    this.closesAt = opts.closesAt ?? null;
    this.postAfterDays = opts.postAfterDays ?? 5;
    this.allowGuests = opts.allowGuests ?? false;
    this.now = opts.now ?? (() => new Date());
  }

  private async get(learnerId: string): Promise<Participant | null> {
    const d = await this.store.getDoc('pilot_participant', learnerId);
    return (d?.data as Participant | undefined) ?? null;
  }
  private async put(learnerId: string, p: Participant) {
    await this.store.putDoc({ kind: 'pilot_participant', id: learnerId, data: p, updatedAt: this.now().toISOString() });
  }

  private form(p: Participant, which: 'pre' | 'post'): Form { return (which === 'pre' ? p.formOrder[0] : p.formOrder[1]) as Form; }
  private publicItems(form: Form, lang: Lang) {
    return this.items.forms[form].map((i) => ({ n: i.n, text: lang === 'bn' ? i.bn : i.en, options: lang === 'bn' && i.options_bn ? i.options_bn : i.options }));
  }
  private postOpensAt(p: Participant) { return new Date(new Date(p.enrolledAt).getTime() + this.postAfterDays * 864e5).toISOString(); }
  private ensureSignedIn(signedIn: boolean) { if (!signedIn && !this.allowGuests) throw new AppError('sign_in', 401, 'Sign in to join the study, so your answers stay with your account.'); }

  /** Where this learner is in the study, and what to show next. */
  async state(learnerId: string, lang: Lang) {
    const p = await this.get(learnerId);
    const now = this.now().toISOString();
    const closed = !this.open || (this.closesAt !== null && now > this.closesAt);
    const base = { version: PILOT_VERSION, topic: this.items.topic, postAfterDays: this.postAfterDays, studyTopics: STUDY_TOPICS };
    if (!p || p.withdrawnAt) {
      const enrolling = !closed && (this.enrollUntil === null || now <= this.enrollUntil);
      return { ...base, step: enrolling ? 'consent' as const : 'closed' as const };
    }
    if (!p.pre) return { ...base, step: closed ? 'closed' as const : 'pre' as const, code: p.code, items: closed ? [] : this.publicItems(this.form(p, 'pre'), lang) };
    if (!p.post) {
      const opensAt = this.postOpensAt(p);
      if (now < opensAt) return { ...base, step: 'study' as const, code: p.code, postOpensAt: opensAt };
      if (closed) return { ...base, step: 'closed' as const, code: p.code };
      return { ...base, step: 'post' as const, code: p.code, items: this.publicItems(this.form(p, 'post'), lang) };
    }
    return { ...base, step: 'done' as const, code: p.code, arm: p.arm, pre: p.pre.score, post: p.post.score, max: this.items.max_score };
  }

  async enroll(learnerId: string, signedIn: boolean, input: { agree?: unknown; adult?: unknown }, lang: Lang) {
    this.ensureSignedIn(signedIn);
    const s = await this.state(learnerId, lang);
    if (s.step !== 'consent') throw new AppError('pilot_state', 409, s.step === 'closed' ? 'The study is not taking new participants.' : 'You have already joined.');
    if (input.adult !== true) throw new AppError('bad_input', 400, 'The study is for learners aged 18 or older.');
    if (input.agree !== true) throw new AppError('bad_input', 400, 'Please tick the box to agree.');
    const n = await this.nextNumber();
    const previous = await this.get(learnerId);
    const p: Participant = {
      code: previous?.code ?? `P${String(n).padStart(3, '0')}`,
      enrolledAt: this.now().toISOString(), consent: PILOT_VERSION,
      formOrder: n % 2 ? 'AB' : 'BA', pre: null, arm: null, stratum: null, post: null, withdrawnAt: null,
    };
    await this.put(learnerId, p);
    return this.state(learnerId, lang);
  }

  private grade(form: Form, answers: unknown): { score: number; answers: number[] } {
    const items = this.items.forms[form];
    if (!Array.isArray(answers) || answers.length !== items.length || answers.some((a) => !Number.isInteger(a) || a < 0 || a > 3)) {
      throw new AppError('bad_input', 400, 'Answer every question.');
    }
    const a = answers as number[];
    return { score: items.reduce((s, it, i) => s + (a[i] === it.answer ? 1 : 0), 0), answers: a };
  }

  /** Participant number: atomic when the store has shared counters (migration 005), else read-then-write. */
  private async nextNumber(): Promise<number> {
    if (this.store.incr) {
      try { return await this.store.incr('pilot:participants', 10 * 365 * 86_400, 1); } catch { /* migration 005 not applied */ }
    }
    const meta = await this.store.getDoc('pilot_meta', 'main');
    const n = Number(meta?.data.count ?? 0) + 1;
    await this.store.putDoc({ kind: 'pilot_meta', id: 'main', data: { ...(meta?.data ?? {}), count: n }, updatedAt: this.now().toISOString() });
    return n;
  }

  /** Permuted blocks of 2 within a stratum: the first of a pair is random, the second gets the other arm. */
  private async assignArm(stratum: string): Promise<Arm> {
    const doc = await this.store.getDoc('pilot_meta', 'blocks');
    const blocks = { ...((doc?.data.blocks ?? {}) as Record<string, Arm | null>) };
    let arm: Arm;
    if (blocks[stratum]) { arm = blocks[stratum]!; blocks[stratum] = null; } else {
      arm = randomInt(2) === 0 ? 'adaptive' : 'standard';
      blocks[stratum] = arm === 'adaptive' ? 'standard' : 'adaptive';
    }
    await this.store.putDoc({ kind: 'pilot_meta', id: 'blocks', data: { blocks }, updatedAt: this.now().toISOString() });
    return arm;
  }

  async submitPre(learnerId: string, answers: unknown, lang: Lang) {
    const p = await this.get(learnerId);
    if (!p || p.withdrawnAt || p.pre) throw new AppError('pilot_state', 409, 'The pre-test is not open for you.');
    const g = this.grade(this.form(p, 'pre'), answers);
    p.pre = { ...g, at: this.now().toISOString() };
    p.stratum = `${g.score >= 5 ? 'high' : 'low'}-${p.formOrder}`;
    p.arm = await this.assignArm(p.stratum);
    await this.put(learnerId, p);
    await this.store.putDoc({ kind: 'pilot_arm', id: learnerId, data: { arm: p.arm, assignedAt: p.pre.at, source: PILOT_VERSION }, updatedAt: p.pre.at });
    return this.state(learnerId, lang);
  }

  async submitPost(learnerId: string, answers: unknown, lang: Lang) {
    const p = await this.get(learnerId);
    const s = await this.state(learnerId, lang);
    if (!p || s.step !== 'post') throw new AppError('pilot_state', 409, 'The final test is not open for you yet.');
    p.post = { ...this.grade(this.form(p, 'post'), answers), at: this.now().toISOString() };
    await this.put(learnerId, p);
    // The study is over for this learner: personalisation follows their own settings again.
    await this.store.deleteDoc('pilot_arm', learnerId);
    return this.state(learnerId, lang);
  }

  async withdraw(learnerId: string, lang: Lang) {
    const p = await this.get(learnerId);
    if (p && !p.withdrawnAt) {
      await this.put(learnerId, { ...p, pre: null, post: null, arm: null, stratum: null, withdrawnAt: this.now().toISOString() });
      await this.store.deleteDoc('pilot_arm', learnerId);
    }
    return this.state(learnerId, lang);
  }

  /** Admin export for pilot/analyze.py: participant codes only, never learner ids or emails. */
  async exportCsv(): Promise<string> {
    const rows = ['participant_code,arm,form_order,stratum,pre,post,enrolled_at,pre_at,post_at,wrong_advice_tasks,followed,practice_attempts,reading_events'];
    const docs = (await this.store.listDocs('pilot_participant')).sort((a, b) => String(a.data.code).localeCompare(String(b.data.code)));
    for (const d of docs) {
      const p = d.data as Participant;
      if (p.withdrawnAt || !p.pre || !p.arm) continue;
      let wrong = 0, followed = 0, attempts = 0;
      for (const s of await this.store.listSessions(d.id)) {
        for (const e of await this.store.events(s.id)) {
          if (e.type !== 'attempt') continue;
          attempts++;
          if (e.detail['coworkerCorrect'] === false) {
            wrong++;
            const fields = e.detail['fields'] as Record<string, { correct: boolean }> | undefined;
            if (fields?.decision && fields.decision.correct === false) followed++;
          }
        }
      }
      const reading = (await this.store.readingEvents(d.id)).length;
      rows.push([p.code, p.arm, p.formOrder, p.stratum, p.pre.score, p.post?.score ?? '', p.enrolledAt, p.pre.at, p.post?.at ?? '', wrong, followed, attempts, reading].join(','));
    }
    return rows.join('\n') + '\n';
  }
}
