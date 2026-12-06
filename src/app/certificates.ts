// Certificates of completion, with a public page anyone can use to check one is real.
//
// - "watch" courses (every built-in course, and admin courses by default): a signed-in learner who
//   has watched every video of a course they can open claims a certificate with the name to print.
// - "manual" courses (live cohorts graded on projects and exams): only an admin issues them.
// - "off": no certificates.
// Each certificate has a random code (LL-XXXX-XXXX). The public page shows the name, course, date
// and status only, never the email. Admins can revoke one; a revoked code shows as revoked.

import { randomBytes } from 'node:crypto';
import type { Store } from '../store/store.ts';
import { getCourse, type Course } from '../content/courses.ts';
import { AppError } from './service.ts';
import type { WatchService } from './watch.ts';

type Lang = 'en' | 'bn';
type Json = Record<string, any>;
export type CertificateRule = 'watch' | 'manual' | 'off';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I
const CODE_RE = /^LL-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;
const bad = (en: string, bn: string, lang: Lang) => new AppError('bad_request', 400, lang === 'bn' ? bn : en, undefined, bn);

export function newCode(): string {
  const b = randomBytes(8);
  const s = [...b].map((x) => ALPHABET[x % ALPHABET.length]).join('');
  return `LL-${s.slice(0, 4)}-${s.slice(4)}`;
}

/** Letters (any script), spaces, dots, hyphens and apostrophes; 2–80 characters. */
export function cleanName(v: unknown): string | null {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim();
  if (s.length < 2 || s.length > 80) return null;
  if (!/^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u.test(s)) return null;
  return s;
}

export interface CertificateDeps {
  store: Store;
  watch: WatchService;
  /** The certificate rule an admin set for an admin-added course; undefined for built-in courses. */
  ruleFor?: (courseId: string) => CertificateRule | undefined;
  now?: () => Date;
}

export class CertificateService {
  private readonly store: Store;
  private readonly watch: WatchService;
  private readonly ruleFor: (courseId: string) => CertificateRule | undefined;
  private readonly now: () => Date;
  constructor(d: CertificateDeps) {
    this.store = d.store; this.watch = d.watch; this.ruleFor = d.ruleFor ?? (() => undefined); this.now = d.now ?? (() => new Date());
  }

  rule(course: Course): CertificateRule {
    return this.ruleFor(course.id) ?? 'watch';
  }

  private course(id: string, lang: Lang): Course {
    const c = getCourse(id);
    if (!c) throw new AppError('not_found', 404, lang === 'bn' ? 'কোর্সটি পাওয়া যায়নি।' : 'Course not found.');
    return c;
  }

  private async all(): Promise<Json[]> { return (await this.store.listDocs('certificate')).map((d) => ({ ...d.data, code: d.id })); }
  /** A learner's certificates: those claimed on this account, and those an admin issued to its email. */
  private async mineFor(learnerId: string, email: string | null = null): Promise<Json[]> {
    const e = (email ?? '').toLowerCase();
    return (await this.all()).filter((c) => c.learnerId === learnerId || (e && c.email === e));
  }

  /** What the course page shows: the rule, progress, and the learner's certificate if they have one. */
  async status(learnerId: string, signedIn: boolean, courseId: string, lang: Lang, email: string | null = null) {
    const c = this.course(courseId, lang);
    const rule = this.rule(c);
    const existing = signedIn ? (await this.mineFor(learnerId, email)).find((x) => x.courseId === courseId && x.status === 'valid') ?? null : null;
    const v = await this.watch.view(courseId, learnerId, lang);
    const complete = v.course.owned && v.progress.total > 0 && v.progress.watched >= v.progress.total;
    const lastName = signedIn ? (await this.mineFor(learnerId, email)).sort((a, b) => String(b.issuedAt).localeCompare(String(a.issuedAt)))[0]?.name ?? null : null;
    return {
      rule, signedIn, owned: v.course.owned, watched: v.progress.watched, total: v.progress.total,
      eligible: rule === 'watch' && signedIn && complete && !existing,
      certificate: existing ? this.publicView(existing, lang) : null,
      suggestedName: lastName,
    };
  }

  /** A learner claims a certificate for a course they finished. */
  async claim(learnerId: string, email: string | null, signedIn: boolean, courseId: string, nameIn: unknown, lang: Lang) {
    if (!signedIn || !email) throw new AppError('unauthenticated', 401, lang === 'bn' ? 'সার্টিফিকেট পেতে আগে সাইন ইন করো।' : 'Sign in first, so the certificate is linked to your account.');
    const c = this.course(courseId, lang);
    const rule = this.rule(c);
    if (rule === 'off') throw bad('This course does not give certificates.', 'এই কোর্সে সার্টিফিকেট নেই।', lang);
    if (rule === 'manual') throw bad('For this course, certificates are issued by the instructors after the final assessment.', 'এই কোর্সের সার্টিফিকেট শেষ মূল্যায়নের পর শিক্ষকেরা দেন।', lang);
    const name = cleanName(nameIn);
    if (!name) throw bad('Type your name as it should appear (2–80 letters).', 'সার্টিফিকেটে যে নাম থাকবে তা লেখো (২–৮০ অক্ষর)।', lang);
    const st = await this.status(learnerId, true, courseId, lang, email);
    if (st.certificate) return st.certificate;
    if (!st.owned || st.watched < st.total || st.total === 0) throw bad(`Watch every video first (${st.watched} of ${st.total} watched).`, `আগে সব ভিডিও দেখো (${st.total}টির মধ্যে ${st.watched}টি দেখা হয়েছে)।`, lang);
    return this.publicView(await this.create({ learnerId, email, name, course: c, issuedBy: 'auto', rule: 'watch', note: null }), lang);
  }

  private async create(x: { learnerId: string | null; email: string; name: string; course: Course; issuedBy: string; rule: CertificateRule | 'admin'; note: string | null }) {
    let code = newCode();
    while (await this.store.getDoc('certificate', code)) code = newCode();
    const data = {
      learnerId: x.learnerId, email: x.email.toLowerCase(), name: x.name, courseId: x.course.id, courseTitle: x.course.title,
      issuedAt: this.now().toISOString(), issuedBy: x.issuedBy, rule: x.rule, note: x.note, status: 'valid', revokedAt: null, revokedReason: null,
    };
    await this.store.putDoc({ kind: 'certificate', id: code, data, updatedAt: data.issuedAt });
    return { ...data, code };
  }

  publicView(c: Json, lang: Lang) {
    return {
      code: c.code, name: c.name, course: c.courseTitle?.[lang] ?? c.courseTitle?.en ?? c.courseId, courseId: c.courseId,
      issuedAt: c.issuedAt, status: c.status, revokedAt: c.revokedAt ?? null, note: c.note ?? null,
      url: `/certificate.html?code=${encodeURIComponent(c.code)}`,
    };
  }

  /** The public check page. Unknown or badly formed codes are simply not found. */
  async verify(codeIn: unknown, lang: Lang) {
    const code = String(codeIn ?? '').trim().toUpperCase();
    const d = CODE_RE.test(code) ? await this.store.getDoc('certificate', code) : null;
    if (!d) throw new AppError('not_found', 404, lang === 'bn' ? 'এই কোডের কোনো সার্টিফিকেট নেই। কোডটি আবার মিলিয়ে দেখো।' : 'No certificate has this code. Check the code and try again.');
    return this.publicView({ ...d.data, code }, lang);
  }

  async mine(learnerId: string, email: string | null, signedIn: boolean, lang: Lang) {
    if (!signedIn) return { certificates: [] };
    return { certificates: (await this.mineFor(learnerId, email)).sort((a, b) => String(b.issuedAt).localeCompare(String(a.issuedAt))).map((c) => this.publicView(c, lang)) };
  }

  // ── admin ──
  async adminList() {
    return { certificates: (await this.all()).sort((a, b) => String(b.issuedAt).localeCompare(String(a.issuedAt))).slice(0, 500).map((c) => ({ ...this.publicView(c, 'en'), email: c.email, issuedBy: c.issuedBy, rule: c.rule, revokedReason: c.revokedReason ?? null })) };
  }

  /** An admin issues a certificate (e.g. after a live course's final assessment). */
  async issue(actor: string, body: Json, learnerIdFor: (email: string) => Promise<string | null>) {
    const c = this.course(String(body.courseId ?? ''), 'en');
    const email = String(body.email ?? '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) throw bad('Enter the student’s email address.', 'শিক্ষার্থীর ইমেইল লেখো।', 'en');
    const name = cleanName(body.name);
    if (!name) throw bad('Type the name to print on the certificate (2–80 letters).', 'সার্টিফিকেটের নাম লেখো।', 'en');
    const dup = (await this.all()).find((x) => x.courseId === c.id && x.email === email && x.status === 'valid');
    if (dup) throw bad(`${email} already has a certificate for this course (${dup.code}).`, 'এই শিক্ষার্থীর সার্টিফিকেট আগেই দেওয়া হয়েছে।', 'en');
    const note = String(body.note ?? '').trim().slice(0, 120) || null;
    return this.create({ learnerId: await learnerIdFor(email), email, name, course: c, issuedBy: actor, rule: this.rule(c) === 'manual' ? 'manual' : 'admin', note });
  }

  async revoke(actor: string, codeIn: string, reasonIn: unknown) {
    const code = String(codeIn).toUpperCase();
    const d = await this.store.getDoc('certificate', code);
    if (!d) throw new AppError('not_found', 404, 'No such certificate.');
    if (d.data.status === 'revoked') return { ...d.data, code };
    const reason = String(reasonIn ?? '').trim().slice(0, 200);
    if (!reason) throw bad('Say why it is revoked (kept in the audit log, not shown publicly).', 'কেন বাতিল করা হচ্ছে লেখো।', 'en');
    const data = { ...d.data, status: 'revoked', revokedAt: this.now().toISOString(), revokedReason: reason, revokedBy: actor };
    await this.store.putDoc({ kind: 'certificate', id: code, data, updatedAt: data.revokedAt });
    return { ...data, code };
  }

  async issuedSince(sinceIso: string) { return (await this.all()).filter((c) => String(c.issuedAt) >= sinceIso).length; }
}
