// Admin site: who is an admin, and everything admins create — courses (free from a
// YouTube playlist, or paid with free samples), posts, ad banners, coupon codes,
// the announcement bar, hidden tracks and admin-written tutorial topics.
// Everything lives in the store as one JSON document per item (ll_docs), cached
// here so public pages never wait on the database. Every change is audited.

import { parseOutline } from '../content/course-outline.ts';
import { OUTLINE_TEMPLATES, getOutlineTemplate } from '../content/outline-templates.ts';
import { BONUS_TEMPLATE, OFF_SALE_UPDATE, OUTLINE_UPDATE, PLANNED_COURSES, PRICE_UPDATE, TEMPLATE_TRACKS } from '../content/planned-courses.ts';
import { PAY_METHODS, cleanPayNumber, payNumberOk, type PayMethod } from '../core/payments.ts';
import { randomUUID, createHash } from 'node:crypto';
import { AppError } from './service.ts';
import { viewerCode } from './devices.ts';
import type { DocRow, Store } from '../store/store.ts';
import type { TutorialService, CustomTopicDef, CustomTrackDef } from './tutorials.ts';
import type { WatchService } from './watch.ts';
import { COURSES, allCourses, isBuiltInCourse, setExtraCourses, SUBJECTS, PREMIUM_GROUPS, premiumGroup, type Course, type CourseSubject, type PremiumGroup } from '../content/courses.ts';
import { setExtraVideos, formatDuration, VIDEOS, type ChannelPlaylist, type ChannelVideo } from '../content/videos.ts';
import { markdownToHtml, markdownText, slugify } from './markdown.ts';
import { cleanHtml } from './tutorials.ts';
import { courseVideoOrder } from './watch.ts';

type Lang = 'en' | 'bn';
type Bi = { en: string; bn: string };
type Json = Record<string, any>;
export type Role = 'admin' | 'instructor' | 'learner';

export type YtFetch = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<any> }>;

export interface AdminOptions {
  /** Comma-separated in ADMIN_EMAILS. These people are always admins. */
  adminEmails: string[];
  /** YOUTUBE_API_KEY: reads playlists when a course is added or synced. */
  youtubeKey: string | null;
  fetchImpl?: YtFetch;
  now?: () => Date;
  /** Background work (nightly sync, counter flushing). Off in tests. */
  timers?: boolean;
  /** Put the course plan's premium courses on the Premium page once (see planned-courses.ts). */
  seedPlannedCourses?: boolean;
}

// ── input helpers ──
/** "৳ 2,500" */
const taka = (n: unknown) => `৳ ${Number(n).toLocaleString('en-US')}`;
const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const bi = (v: unknown, max = 200): Bi => {
  const o = (v && typeof v === 'object' ? v : {}) as Json;
  return { en: str(o.en, max), bn: str(o.bn, max) };
};
const int = (v: unknown, min: number, max: number, dflt: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : dflt;
};
const bool = (v: unknown) => v === true;
/** Up to 5 email addresses, from a list or a comma/space separated text. Unusable entries are refused. */
const emailList = (v: unknown) => {
  const raw = (Array.isArray(v) ? v : String(v ?? '').split(/[\s,;]+/)).map((x) => String(x).trim().toLowerCase()).filter(Boolean);
  const bad1 = raw.find((x) => !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(x) || x.length > 200);
  if (bad1) throw bad(`"${bad1}" is not an email address.`);
  return [...new Set(raw)].slice(0, 5);
};
/** Invite codes (REF-…) and the gift codes they earn (GIFT-…) are made by the site, never typed in as coupons. */
const RESERVED_PREFIX = /^(REF|GIFT)-/;
const isoOrNull = (v: unknown) => {
  const s = str(v, 40);
  if (!s) return null;
  const t = Date.parse(s);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
};
const bad = (msg: string) => new AppError('bad_input', 400, msg);
/** "2027-01-15" or null. */
const dayOrNull = (v: unknown) => {
  const s = str(v, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(`${s}T00:00:00Z`)) ? s : null;
};
/** An instructor photo from the admin site: a small JPEG, PNG or WebP as a data URL (the page shrinks it to 160 px first). */
const PHOTO = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/;
const photoOrNull = (v: unknown) => {
  if (typeof v !== 'string' || !v) return null;
  if (v.length > 90_000 || !PHOTO.test(v)) throw bad('The instructor photo must be a JPEG, PNG or WebP picture under 60 KB.');
  return v;
};
const TINTS = ['#e6efb5', '#d9ecf2', '#f4e3c8', '#e5e0f4', '#f3dcd6', '#dcefe4'];
const mask = (email: string) => {
  const [u, d] = email.split('@');
  return u && d ? `${u[0]}${'•'.repeat(Math.max(2, Math.min(6, u.length - 1)))}@${d}` : email;
};

/** "PL…" from a playlist link or a bare id. */
export function playlistIdFrom(input: string): string | null {
  const s = input.trim();
  let id = s;
  try {
    const u = new URL(s);
    if (!/(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(u.hostname)) return null;
    id = u.searchParams.get('list') ?? '';
  } catch { /* a bare id */ }
  return /^[A-Za-z0-9_-]{10,64}$/.test(id) ? id : null;
}

/** ISO 8601 duration (PT1H2M3S) → seconds. */
export function isoSeconds(d: string): number {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(d ?? '');
  if (!m) return 0;
  return (Number(m[1] ?? 0) * 86400) + (Number(m[2] ?? 0) * 3600) + (Number(m[3] ?? 0) * 60) + Number(m[4] ?? 0);
}

interface ImportedVideo { id: string; title: string; seconds: number; duration: string; by: string | null }
interface Imported { playlistId: string; title: string; channel: string; videos: ImportedVideo[]; at: number }

/** The page key every public page sends with ad requests, e.g. "learn/data-structures/ds-stack". */
const pageMatches = (key: string, targets: string[]) => targets.some((t) => t === '*' || key === t || key.startsWith(t.replace(/\/$/, '') + '/'));

export class AdminService {
  private readonly store: Store;
  private readonly tutorials: TutorialService;
  private readonly watch: WatchService;
  private readonly opts: AdminOptions;
  private readonly fetchImpl: YtFetch;
  private readonly now: () => Date;
  private cache = new Map<string, DocRow[]>();
  private imports = new Map<string, Imported>();
  private grants = new Map<string, boolean>();
  private touched = new Map<string, number>();
  private counters = new Map<string, Json>(); // "ad:<id>" / "post:<id>" → pending counter increments
  private lastSync = 0;

  constructor(store: Store, tutorials: TutorialService, watch: WatchService, opts: AdminOptions) {
    this.store = store;
    this.tutorials = tutorials;
    this.watch = watch;
    this.opts = { ...opts, adminEmails: opts.adminEmails.map((e) => e.trim().toLowerCase()).filter(Boolean) };
    this.fetchImpl = opts.fetchImpl ?? (globalThis.fetch as unknown as YtFetch);
    this.now = opts.now ?? (() => new Date());
    watch.setAccessCheck((learnerId, courseId) => this.hasAccess(learnerId, courseId));
  }

  static readonly KINDS = ['course', 'post', 'ad', 'coupon', 'site', 'track', 'topic', 'role'] as const;

  async init() {
    for (const k of AdminService.KINDS) this.cache.set(k, await this.store.listDocs(k).catch(() => []));
    if (this.opts.seedPlannedCourses) await this.seedPlannedCourses().catch((e) => console.error('planned courses:', e));
    this.apply();
    if (this.opts.timers !== false) {
      setInterval(() => void this.flushCounters(), 60_000).unref();
      setInterval(() => void this.nightlySync(), 60 * 60_000).unref();
    }
  }

  private docs(kind: string) { return this.cache.get(kind) ?? []; }
  private doc(kind: string, id: string) { return this.docs(kind).find((d) => d.id === id); }
  private async put(kind: string, id: string, data: Json) {
    const row: DocRow = { kind, id, data, updatedAt: this.now().toISOString() };
    await this.store.putDoc(row);
    this.cache.set(kind, [row, ...this.docs(kind).filter((d) => d.id !== id)]);
    return row;
  }
  private async remove(kind: string, id: string) {
    await this.store.deleteDoc(kind, id);
    this.cache.set(kind, this.docs(kind).filter((d) => d.id !== id));
  }
  private async audit(actor: string, action: string, target: string, detail: Json = {}) {
    await this.store.addAudit({ at: this.now().toISOString(), actor, action, target, detail }).catch((e) => console.warn('audit:', (e as Error).message));
  }
  private settings(): Json { return this.doc('site', 'settings')?.data ?? {}; }

  /** Pushes admin content into the catalogs the public pages read. */
  private apply() {
    const s = this.settings();
    const playlists: ChannelPlaylist[] = [];
    const videos: ChannelVideo[] = [];
    const courses: Course[] = [];
    const bonusDoc = this.bonusCourse();
    const bonus = bonusDoc?.data.offSale ? undefined : bonusDoc;
    // Order: courses an admin added by hand, newest first; then the course plan's courses in plan order.
    const ranked = [...this.docs('course')].sort((a, b) => {
      const ra = typeof a.data.planRank === 'number' ? a.data.planRank : -1, rb = typeof b.data.planRank === 'number' ? b.data.planRank : -1;
      return ra !== rb ? ra - rb : String(b.data.createdAt ?? '').localeCompare(String(a.data.createdAt ?? ''));
    });
    for (const d of ranked) {
      const c = d.data;
      if (!c.published) continue;
      const shown = (c.videos ?? []).filter((v: Json) => !v.hidden);
      const plId = `admin-${d.id}`;
      playlists.push({ id: plId, title: c.playlistTitle || c.title.en, videoIds: shown.map((v: Json) => v.id) });
      for (const v of shown) if (!VIDEOS.has(v.id) && !videos.some((x) => x.id === v.id)) videos.push({ id: v.id, title: v.title, duration: v.duration, seconds: v.seconds, by: v.by ?? null });
      courses.push({
        id: d.id, code: c.code || null, subject: c.subject as CourseSubject, title: c.title, blurb: c.blurb,
        playlists: [{ id: plId, title: c.playlistTitle || c.title.en, videos: shown.length, youtubeId: c.access === 'paid' ? undefined : c.playlistId }],
        lessons: [], practice: false, access: c.access, price: c.access === 'paid' ? taka(c.price) : null,
        listPrice: c.access === 'paid' && c.listPrice > c.price ? taka(c.listPrice) : null,
        percentOff: c.access === 'paid' && c.listPrice > c.price ? Math.round((1 - c.price / c.listPrice) * 100) : null,
        outline: c.access === 'paid' ? c.outline ?? null : null,
        accessMonths: c.access === 'paid' ? c.accessMonths ?? 0 : null,
        sampleIds: shown.filter((v: Json) => v.sample).map((v: Json) => v.id), tint: c.tint ?? null, dynamic: true, track: c.linkedTrack || null,
        ...(c.access === 'paid' && (c.offSale || c.pass) ? { unlisted: true, pass: c.pass === true } : {}),
        aliases: c.access === 'paid' && c.aliases ? c.aliases : undefined,
        ...(c.access === 'paid' ? {
          bonus: bonus && bonus.id !== d.id && !c.pass ? { id: bonus.id, title: bonus.data.title, price: taka(bonus.data.price) } : null, freeWithOthers: bonus?.id === d.id,
          group: premiumGroup(c), batchStart: c.batchStart ?? null, batchDays: c.batchDays ?? null, offerEnds: c.offerEnds ?? null,
          instructor: c.instructor || null,
          instructorPhoto: c.instructorPhoto ? `/api/courses/${encodeURIComponent(d.id)}/instructor-photo?v=${createHash('sha256').update(c.instructorPhoto).digest('hex').slice(0, 10)}` : null,
        } : {}),
      });
    }
    setExtraVideos(playlists, videos);
    setExtraCourses(courses, (s.hiddenCourses ?? []) as string[]);
    this.tutorials.setHiddenTracks((s.hiddenTracks ?? []) as string[]);
    const tracks = this.docs('track').filter((d) => d.data.published !== false).map((d) => ({ ...d.data, id: d.id }) as CustomTrackDef);
    const topics = this.docs('topic').filter((d) => d.data.status === 'published').map((d) => ({ ...d.data, id: d.id }) as CustomTopicDef);
    this.tutorials.applyCustom(tracks, topics);
  }

  // ── people ──
  roleOf(email: string | null | undefined): Role {
    const e = (email ?? '').toLowerCase();
    if (!e) return 'learner';
    if (this.opts.adminEmails.includes(e)) return 'admin';
    const r = this.doc('role', e)?.data.role;
    return r === 'admin' || r === 'instructor' ? r : 'learner';
  }
  isAdmin(email: string | null | undefined) { return this.roleOf(email) === 'admin'; }

  /** Remembers signed-in people for the Users list (at most once an hour per person). */
  async touchMember(learnerId: string, email: string | null) {
    if (!email) return;
    const last = this.touched.get(learnerId) ?? 0;
    if (Date.now() - last < 3_600_000) return;
    this.touched.set(learnerId, Date.now());
    const now = this.now().toISOString();
    const prev = await this.store.getDoc('member', learnerId).catch(() => undefined);
    await this.store.putDoc({ kind: 'member', id: learnerId, data: { email: email.toLowerCase(), firstSeen: prev?.data.firstSeen ?? now, lastSeen: now }, updatedAt: now }).catch(() => undefined);
  }

  async users() {
    const members = await this.store.listDocs('member');
    const rows = members.map((m) => ({ id: m.id, email: m.data.email as string, role: this.roleOf(m.data.email), firstSeen: m.data.firstSeen, lastSeen: m.data.lastSeen, fixed: this.opts.adminEmails.includes(m.data.email) }));
    for (const r of this.docs('role')) if (!rows.some((x) => x.email === r.id)) rows.push({ id: '', email: r.id, role: this.roleOf(r.id), firstSeen: null, lastSeen: null, fixed: false });
    for (const e of this.opts.adminEmails) if (!rows.some((x) => x.email === e)) rows.push({ id: '', email: e, role: 'admin', firstSeen: null, lastSeen: null, fixed: true });
    rows.sort((a, b) => String(b.lastSeen ?? '').localeCompare(String(a.lastSeen ?? '')));
    return { users: rows, counts: { total: members.length, admins: rows.filter((r) => r.role === 'admin').length, instructors: rows.filter((r) => r.role === 'instructor').length } };
  }

  async setRole(actor: string, emailIn: unknown, roleIn: unknown) {
    const email = str(emailIn, 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) throw bad('Enter a valid email address.');
    const role = roleIn === 'admin' || roleIn === 'instructor' ? roleIn : 'learner';
    if (this.opts.adminEmails.includes(email)) throw bad('This person is an admin in the server settings (ADMIN_EMAILS) and cannot be changed here.');
    if (email === actor.toLowerCase() && role !== 'admin') throw bad('You cannot remove your own admin role.');
    if (role === 'learner') await this.remove('role', email); else await this.put('role', email, { role });
    await this.audit(actor, 'role.set', email, { role });
    return { email, role };
  }

  // ── paid course access ──
  private grantKey = (courseId: string, learnerId: string) => `${courseId}:${learnerId}`;
  /** The published course that comes free with every other Premium course (Python), if there is one. */
  bonusCourse() { return this.docs('course').find((d) => d.data.outlineTemplate === BONUS_TEMPLATE && d.data.access === 'paid' && d.data.published); }
  /** Bought or given access; the bonus course is also open to anyone with access to another Premium course. */
  async hasAccess(learnerId: string, courseId: string) {
    if (await this.hasGrant(learnerId, courseId)) return true;
    if (this.bonusCourse()?.id !== courseId) return false;
    const others = this.docs('course').filter((d) => d.data.access === 'paid' && !d.data.pass && d.id !== courseId);
    return (await Promise.all(others.map((d) => this.hasGrant(learnerId, d.id)))).includes(true);
  }
  /** Adds the students who have the bonus course through another Premium course to a list of grants. */
  withBonusStudents(grants: Json[]): Json[] {
    const bonus = this.bonusCourse();
    if (!bonus) return grants;
    const end = (g: Json) => (g.until ? Date.parse(g.until) : Infinity);
    const best = new Map<string, Json>();
    for (const g of grants) {
      const from = this.doc('course', g.courseId)?.data;
      if (from?.access !== 'paid' || from.pass) continue;
      const seen = best.get(g.learnerId);
      if (!seen || end(g) > end(seen)) best.set(g.learnerId, g);
    }
    return [...grants.filter((g) => g.courseId !== bonus.id), ...[...best.values()].map((g) => ({ ...g, courseId: bonus.id }))];
  }
  private async hasGrant(learnerId: string, courseId: string) {
    const key = this.grantKey(courseId, learnerId);
    if (this.grants.has(key)) return this.grants.get(key)!;
    const d = await this.store.getDoc('grant', key).catch(() => undefined);
    const ok = Boolean(d && (!d.data.until || Date.parse(d.data.until) > Date.now()));
    this.grants.set(key, ok);
    return ok;
  }
  async grantAccess(actor: string, courseId: string, emailIn: unknown) {
    const course = this.doc('course', courseId);
    if (!course || course.data.access !== 'paid') throw bad('Access can only be given for a paid course.');
    const email = str(emailIn, 254).toLowerCase();
    const member = (await this.store.listDocs('member')).find((m) => m.data.email === email);
    if (!member) throw bad('Nobody with this email has signed in yet. Ask them to sign in once, then try again.');
    return this.grantLearner(actor, courseId, member.id, email);
  }
  /** Gives one learner access to a paid course for the course's access period. */
  async grantLearner(actor: string, courseId: string, learnerId: string, email: string, detail: Json = {}) {
    const course = this.doc('course', courseId);
    if (!course || course.data.access !== 'paid') throw bad('Access can only be given for a paid course.');
    const months = Number(course.data.accessMonths) || 0;
    const until = months ? new Date(this.now().getTime() + months * 30 * 86400_000).toISOString() : null;
    await this.store.putDoc({ kind: 'grant', id: this.grantKey(courseId, learnerId), data: { courseId, learnerId, email, until, by: actor, at: this.now().toISOString(), ...detail }, updatedAt: this.now().toISOString() });
    this.grants.delete(this.grantKey(courseId, learnerId));
    await this.audit(actor, 'course.grant', courseId, { email, until, ...detail });
    return { ok: true, email, until };
  }
  /** A paid or free course added in the admin site (for checkout). */
  courseDoc(id: string) { return this.doc('course', id)?.data; }
  /** Premium courses this account teaches (an admin: every Premium course). */
  coursesTaughtBy(email: string, isAdmin: boolean) {
    const e = email.toLowerCase();
    return this.docs('course').filter((d) => d.data.access === 'paid' && (isAdmin || (d.data.instructorEmails ?? []).includes(e))).map((d) => ({ id: d.id, ...d.data }));
  }
  teaches(email: string | null | undefined, courseId: string) {
    const d = this.doc('course', courseId);
    return Boolean(email && d && d.data.access === 'paid' && (this.isAdmin(email) || (d.data.instructorEmails ?? []).includes(email.toLowerCase())));
  }
  private opening(field: 'includesInterview' | 'includesOffice') { return this.docs('course').filter((d) => d.data.access === 'paid' && d.data.published && d.data[field]); }
  /** Those of them on sale now, the pass first (it is the cheapest way in). */
  private onSale(rows: DocRow[]) { return rows.filter((d) => !d.data.offSale).sort((a, b) => Number(b.data.pass === true) - Number(a.data.pass === true)).map((d) => ({ id: d.id, price: Number(d.data.price) || null })); }
  /** Premium courses on sale that also unlock the full ML interview practice bank. */
  interviewCourses() { return this.onSale(this.opening('includesInterview')); }
  /** Premium courses on sale that also unlock Project Lab (set in Admin → Courses; the field keeps its old name, includesOffice). */
  projectLabCourses() { return this.onSale(this.opening('includesOffice')); }
  /** True when the learner has a course that opens this practice area, on sale or not. */
  async opensFor(learnerId: string, field: 'includesInterview' | 'includesOffice') {
    for (const d of this.opening(field)) if (await this.hasAccess(learnerId, d.id)) return true;
    return false;
  }
  /** The certificate rule an admin chose for one of their courses (built-in courses: undefined). */
  certificateRule(id: string): 'watch' | 'manual' | 'off' | undefined { const r = this.doc('course', id)?.data.certificate; return r === 'watch' || r === 'manual' || r === 'off' ? r : this.doc('course', id) ? 'watch' : undefined; }
  /** The learner id of a signed-in member with this email, if they have signed in before. */
  async learnerIdForEmail(email: string) { return (await this.store.listDocs('member').catch(() => [])).find((m) => m.data.email === email.toLowerCase())?.id ?? null; }
  couponDoc(code: string) { return this.doc('coupon', code.toUpperCase())?.data; }
  async useCoupon(code: string) {
    const d = this.doc('coupon', code.toUpperCase());
    if (d) await this.put('coupon', d.id, { ...d.data, used: (d.data.used ?? 0) + 1 });
  }
  async logAudit(actor: string, action: string, target: string, detail: Json = {}) { await this.audit(actor, action, target, detail); }

  // ── payment details shown on the buy page (bKash / Nagad / Rocket numbers) ──
  paymentSettings(): Json {
    const off = () => ({ number: '', type: 'personal', on: false });
    return { bkash: off(), nagad: off(), rocket: off(), note: { en: '', bn: '' }, ...this.doc('site', 'payments')?.data };
  }
  async savePaymentSettings(actor: string, body: Json) {
    const one = (m: PayMethod) => {
      const v = body[m];
      const number = cleanPayNumber(v?.number);
      if (v?.on === true && !payNumberOk(m, number)) throw bad(m === 'rocket' ? 'Enter the 12-digit Rocket account number: the mobile number and its last extra digit.' : 'Enter an 11-digit Bangladeshi mobile number starting with 01.');
      return { number, type: v?.type === 'merchant' ? 'merchant' : v?.type === 'agent' ? 'agent' : 'personal', on: v?.on === true };
    };
    const support = str(body.support, 200);
    if (support && !/^https:\/\/(wa\.me|api\.whatsapp\.com|m\.me|www\.facebook\.com|facebook\.com|t\.me)\/[\w./?=&%-]+$/.test(support)) throw bad('The help link must be a WhatsApp (https://wa.me/…), Messenger (https://m.me/…), Facebook or Telegram link.');
    const data = { bkash: one('bkash'), nagad: one('nagad'), rocket: one('rocket'), note: bi(body.note, 500), support };
    await this.put('site', 'payments', data);
    await this.audit(actor, 'payments.save', 'payments', Object.fromEntries(PAY_METHODS.map((m) => [m, data[m].on])));
    return data;
  }
  async revokeAccess(actor: string, courseId: string, learnerId: string) {
    await this.store.deleteDoc('grant', this.grantKey(courseId, learnerId));
    this.grants.delete(this.grantKey(courseId, learnerId));
    await this.audit(actor, 'course.revoke', courseId, { learnerId });
    return { ok: true };
  }
  /** Finds the account behind a watermark code (from a leaked screen recording). */
  async findViewer(codeIn: unknown) {
    const code = str(codeIn, 10).toUpperCase().replace(/[^0-9A-F]/g, '');
    if (code.length !== 6) throw bad('Enter the 6-character code from the watermark.');
    const grants = await this.store.listDocs('grant');
    const ids = new Set<string>([...(await this.store.listDocs('member')).map((m) => m.id), ...grants.map((g) => g.data.learnerId as string)]);
    const id = [...ids].find((x) => viewerCode(x) === code);
    if (!id) return { found: false };
    const member = await this.store.getDoc('member', id).catch(() => undefined);
    return {
      found: true, learnerId: id, email: member?.data.email ?? grants.find((g) => g.data.learnerId === id)?.data.email ?? null,
      courses: grants.filter((g) => g.data.learnerId === id).map((g) => ({ id: g.data.courseId, title: this.doc('course', g.data.courseId)?.data.title?.en ?? g.data.courseId, until: g.data.until })),
    };
  }

  /** Which paid course and batch a YouTube video belongs to (for a leaked link). */
  traceVideo(input: unknown) {
    const raw = str(input, 300);
    const id = /(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/.exec(raw)?.[1] ?? (/^[A-Za-z0-9_-]{11}$/.test(raw) ? raw : '');
    if (!id) throw bad('Paste a YouTube video link or its 11-character id.');
    const hits: { course: string; title: string; batch: string; current: boolean; until: string | null }[] = [];
    for (const d of this.docs('course')) {
      if ((d.data.videos ?? []).some((v: Json) => v.id === id)) hits.push({ course: d.id, title: d.data.title?.en ?? d.id, batch: d.data.batch || 'Current batch', current: true, until: null });
      for (const b of (d.data.batches ?? []) as Json[]) if ((b.ids ?? []).includes(id)) hits.push({ course: d.id, title: d.data.title?.en ?? d.id, batch: b.label, current: false, until: b.until ?? null });
    }
    return { videoId: id, hits };
  }

  async courseGrants(courseId: string) {
    return (await this.store.listDocs('grant')).filter((g) => g.data.courseId === courseId).map((g) => ({ learnerId: g.data.learnerId, email: g.data.email, until: g.data.until, at: g.data.at }));
  }

  // ── YouTube ──
  async importPlaylist(input: unknown): Promise<Imported> {
    const playlistId = playlistIdFrom(str(input, 300));
    if (!playlistId) throw bad('Paste a YouTube playlist link (it contains "list=").');
    const hit = this.imports.get(playlistId);
    if (hit && Date.now() - hit.at < 10 * 60_000) return hit;
    const key = this.opts.youtubeKey;
    if (!key) throw new AppError('youtube_key_missing', 503, 'Reading playlists needs a YouTube Data API key. Add YOUTUBE_API_KEY in the server settings, then try again.');
    const api = (path: string) => `https://www.googleapis.com/youtube/v3/${path}&key=${encodeURIComponent(key)}`;
    const get = async (url: string) => {
      const r = await this.fetchImpl(url);
      if (!r.ok) {
        const body = await r.json().catch(() => ({}));
        const reason = body?.error?.errors?.[0]?.reason ?? body?.error?.message ?? r.status;
        throw new AppError('youtube_error', 502, r.status === 404 || reason === 'playlistNotFound' ? 'YouTube could not find this playlist. Check the link, and make sure the playlist is public or unlisted (not private).' : `YouTube refused the request (${reason}).`);
      }
      return r.json();
    };
    const meta = await get(api(`playlists?part=snippet&id=${encodeURIComponent(playlistId)}`));
    const pl = meta.items?.[0];
    if (!pl) throw new AppError('youtube_error', 404, 'YouTube could not find this playlist. Check the link, and make sure the playlist is public or unlisted (not private).');
    const ids: string[] = [];
    let page = '';
    for (let i = 0; i < 20; i++) { // at most 1,000 videos
      const r = await get(api(`playlistItems?part=contentDetails,status&maxResults=50&playlistId=${encodeURIComponent(playlistId)}${page ? `&pageToken=${encodeURIComponent(page)}` : ''}`));
      for (const it of r.items ?? []) {
        const vid = it.contentDetails?.videoId;
        if (vid && it.status?.privacyStatus !== 'private' && !ids.includes(vid)) ids.push(vid);
      }
      page = r.nextPageToken ?? '';
      if (!page) break;
    }
    const videos: ImportedVideo[] = [];
    for (let i = 0; i < ids.length; i += 50) {
      const r = await get(api(`videos?part=snippet,contentDetails&id=${ids.slice(i, i + 50).map(encodeURIComponent).join(',')}`));
      const byId = new Map((r.items ?? []).map((v: Json) => [v.id, v]));
      for (const id of ids.slice(i, i + 50)) {
        const v = byId.get(id) as Json | undefined;
        if (!v) continue; // deleted or private
        const seconds = isoSeconds(v.contentDetails?.duration ?? '');
        videos.push({ id, title: str(v.snippet?.title, 200) || id, seconds, duration: formatDuration(seconds), by: v.snippet?.channelId && v.snippet.channelId !== pl.snippet?.channelId ? str(v.snippet?.channelTitle, 80) || null : null });
      }
    }
    if (!videos.length) throw bad('This playlist has no videos that can be shown (they may be private or deleted).');
    const out: Imported = { playlistId, title: str(pl.snippet?.title, 200), channel: str(pl.snippet?.channelTitle, 120), videos, at: Date.now() };
    this.imports.set(playlistId, out);
    return out;
  }

  // ── courses ──
  adminCourses() {
    const hidden = new Set((this.settings().hiddenCourses ?? []) as string[]);
    return {
      builtIn: COURSES.map((c) => ({ id: c.id, title: c.title.en, code: c.code, videos: courseVideoOrder(c).length, hidden: hidden.has(c.id) })),
      added: this.docs('course').map((d) => this.courseOut(d)),
      youtubeKey: Boolean(this.opts.youtubeKey),
    };
  }
  /**
   * Puts the course plan's premium courses on the Premium page, once: published, with their outline and
   * launch price, ready for videos later. Courses that already exist (same outline or name) are left alone,
   * and a course an admin deletes is never created again. Price, outline and off-sale updates in the plan
   * (PRICE_UPDATE, OUTLINE_UPDATE, OFF_SALE_UPDATE) are applied to the existing courses once each.
   */
  async seedPlannedCourses(actor = 'system (course plan)') {
    const record = this.doc('site', 'planned-courses')?.data ?? {};
    const done = new Set<string>((record.seeded ?? []) as string[]);
    const norm = (s: unknown) => String(s ?? '').trim().toLowerCase();
    const existing = (template: string) => {
      const title = norm(getOutlineTemplate(template)?.title.en);
      return this.docs('course').find((d) => d.data.access === 'paid' && (d.data.outlineTemplate === template || norm(d.data.title?.en) === title));
    };
    const added: string[] = [], repriced: string[] = [], outlined: string[] = [], offSale: string[] = [];
    if (record.priceUpdate !== PRICE_UPDATE.id) {
      for (const p of PLANNED_COURSES.filter((x) => PRICE_UPDATE.templates.includes(x.template))) {
        const row = existing(p.template);
        if (!row || (row.data.price === p.price && row.data.listPrice === p.listPrice)) continue;
        await this.put('course', row.id, { ...row.data, price: p.price, listPrice: p.listPrice });
        await this.audit(actor, 'course.price', row.id, { from: row.data.price, to: p.price, listPrice: p.listPrice });
        repriced.push(row.id);
      }
    }
    if (record.outlineUpdate !== OUTLINE_UPDATE.id) {
      for (const id of OUTLINE_UPDATE.templates) {
        const row = existing(id), t = getOutlineTemplate(id);
        if (!row || !t || row.data.outlineText === t.text) continue;
        await this.put('course', row.id, { ...row.data, blurb: t.blurb, outlineText: t.text, outline: parseOutline(t.text), linkedTrack: row.data.linkedTrack || TEMPLATE_TRACKS[id] || null });
        await this.audit(actor, 'course.outline', row.id, { template: id });
        outlined.push(row.id);
      }
    }
    for (const p of PLANNED_COURSES) {
      const t = getOutlineTemplate(p.template);
      if (!t || done.has(p.template)) continue;
      const exists = this.docs('course').some((d) => d.data.outlineTemplate === t.id || norm(d.data.title?.en) === norm(t.title.en));
      if (!exists) {
        await this.saveCourse(actor, {
          access: 'paid', title: t.title, blurb: t.blurb, subject: t.subject, price: p.price, listPrice: p.listPrice, accessMonths: p.accessMonths,
          includesInterview: p.includesInterview === true, includesOffice: p.includesOffice === true, certificate: p.certificate, tint: p.tint,
          outlineText: t.text, outlineTemplate: t.id, linkedTrack: TEMPLATE_TRACKS[t.id], pass: p.pass === true, published: true,
        });
        const row = this.docs('course').find((d) => d.data.outlineTemplate === t.id);
        if (row) await this.put('course', row.id, { ...row.data, planRank: PLANNED_COURSES.indexOf(p) });
        added.push(t.id);
      }
      done.add(p.template);
    }
    if (record.offSaleUpdate !== OFF_SALE_UPDATE.id) {
      for (const id of OFF_SALE_UPDATE.templates) {
        const row = existing(id);
        if (!row || row.data.offSale === true) continue;
        await this.put('course', row.id, { ...row.data, offSale: true });
        await this.audit(actor, 'course.off_sale', row.id, {});
        offSale.push(row.id);
      }
    }
    const updates = { priceUpdate: PRICE_UPDATE.id, outlineUpdate: OUTLINE_UPDATE.id, offSaleUpdate: OFF_SALE_UPDATE.id };
    if (added.length || done.size !== ((record.seeded ?? []) as string[]).length || Object.entries(updates).some(([k, v]) => record[k] !== v)) {
      await this.put('site', 'planned-courses', { seeded: [...done], ...updates, at: this.now().toISOString() });
    }
    if (added.length) await this.audit(actor, 'course.seed_plan', 'premium', { added });
    if (added.length || repriced.length || outlined.length || offSale.length) this.apply();
    return { added, repriced, outlined, offSale };
  }

  /** Ready-made outlines from the course plan, with the course each one is already used by. */
  outlineTemplates() {
    const courses = this.docs('course');
    const norm = (s: unknown) => String(s ?? '').trim().toLowerCase();
    return OUTLINE_TEMPLATES.map((t) => {
      const d = courses.find((x) => x.data.outlineTemplate === t.id) ?? courses.find((x) => norm(x.data.title?.en) === norm(t.title.en));
      return { ...t, usedBy: d ? { id: d.id, title: d.data.title?.en ?? d.id, published: d.data.published === true } : null };
    });
  }
  /** The instructor photo of a published paid course, for /api/courses/:id/instructor-photo. */
  instructorPhoto(id: string): { mime: string; body: Buffer } | null {
    const d = this.doc('course', id);
    const m = d?.data.published && typeof d.data.instructorPhoto === 'string' ? PHOTO.exec(d.data.instructorPhoto) : null;
    return m ? { mime: `image/${m[1]}`, body: Buffer.from(m[2]!, 'base64') } : null;
  }

  private courseOut(d: DocRow) {
    const c = d.data;
    const shown = (c.videos ?? []).filter((v: Json) => !v.hidden);
    return { id: d.id, ...c, counts: { videos: shown.length, samples: shown.filter((v: Json) => v.sample).length, seconds: shown.reduce((n: number, v: Json) => n + (v.seconds || 0), 0) }, updatedAt: d.updatedAt };
  }
  getCourse(id: string) {
    const d = this.doc('course', id);
    if (!d) throw new AppError('not_found', 404, 'No such course.');
    return this.courseOut(d);
  }

  async saveCourse(actor: string, body: Json, existingId?: string) {
    const prev = existingId ? this.doc('course', existingId) : undefined;
    if (existingId && !prev) throw new AppError('not_found', 404, 'No such course.');
    const access = body.access === 'paid' ? 'paid' : body.access === 'free' ? 'free' : null;
    if (!access) throw bad('Choose whether the course is free or paid.');
    const title = bi(body.title, 120);
    if (!title.en) throw bad('Give the course an English name.');
    const subject = (Object.keys(SUBJECTS).includes(body.subject) ? body.subject : 'cse') as CourseSubject;
    let price = 0;
    if (access === 'paid') {
      price = int(body.price, 0, 1_000_000, 0);
      if (!price) throw bad('Enter the price in taka for a paid course.');
    }
    const listPrice = access === 'paid' ? int(body.listPrice, 0, 1_000_000, 0) : 0;
    if (listPrice && listPrice <= price) throw bad('The regular price must be higher than the price students pay.');
    const outlineText = access === 'paid' ? String(body.outlineText ?? '').slice(0, 20_000) : '';
    const link = str(body.playlist, 300) || prev?.data.playlistId || '';
    // A paid course can open for enrolment before its videos exist; they are added when the playlist is.
    if (!link && access === 'free') throw bad('A free course needs its YouTube playlist link.');
    const imported = link ? await this.importPlaylist(link) : { playlistId: '', title: '', channel: '', videos: [] as Json[] };
    // A paid course moved to a new playlist (a new batch, or replacing leaked videos): the new videos take
    // the old ones' places one by one, keeping free samples, hidden videos and learners' progress.
    const newBatch = Boolean(prev && access === 'paid' && prev.data.playlistId && imported.playlistId !== prev.data.playlistId);
    const prevVideos = (prev?.data.videos ?? []) as Json[];
    const flags = new Map<string, Json>();
    for (const v of (Array.isArray(body.videos) ? body.videos : prevVideos) as Json[]) if (v && typeof v.id === 'string') flags.set(v.id, v);
    if (newBatch && !imported.videos.some((v) => flags.has(v.id))) imported.videos.forEach((v, i) => { if (prevVideos[i]) flags.set(v.id, prevVideos[i]!); });
    const order: string[] = Array.isArray(body.videos) ? (body.videos as Json[]).map((v) => String(v.id)).filter((id) => imported.videos.some((x) => x.id === id)) : [];
    const ordered = [...order, ...imported.videos.map((v) => v.id).filter((id) => !order.includes(id))];
    const videos = ordered.map((id): Json => {
      const v = imported.videos.find((x) => x.id === id)!;
      const f = flags.get(id);
      return { ...v, hidden: f?.hidden === true, sample: access === 'paid' && f?.sample === true };
    });
    let batches = (prev?.data.batches ?? []) as Json[];
    let aliases = { ...((prev?.data.aliases ?? {}) as Record<string, string[]>) };
    if (newBatch) {
      batches = [...batches, { label: prev!.data.batch || 'Earlier batch', playlistId: prev!.data.playlistId, ids: prevVideos.map((v) => v.id), until: this.now().toISOString() }].slice(-20);
      const next: Record<string, string[]> = {};
      videos.forEach((v, i) => {
        const old = prevVideos[i]?.id;
        if (old && old !== v.id) next[v.id] = [...new Set([old, ...(aliases[old] ?? [])])].slice(0, 20);
        else if (aliases[v.id]) next[v.id] = aliases[v.id]!;
      });
      aliases = next;
    }
    if (access === 'paid' && !videos.some((v) => v.sample && !v.hidden)) videos.filter((v) => !v.hidden).slice(0, 2).forEach((v) => (v.sample = true));
    const id = existingId ?? this.newCourseId(title.en, str(body.code, 30));
    const data = {
      access, title, blurb: bi(body.blurb, 400), code: str(body.code, 30), subject, instructor: str(body.instructor, 120), linkedTrack: str(body.linkedTrack, 60) || null,
      tint: TINTS.includes(body.tint) ? body.tint : TINTS[1], playlistId: imported.playlistId, playlistTitle: imported.title, channel: imported.channel,
      videos, nightlySync: body.nightlySync !== false, price: access === 'paid' ? price : null, accessMonths: access === 'paid' ? int(body.accessMonths, 0, 120, 6) : null,
      includedInPro: access === 'paid' ? body.includedInPro !== false : null, couponsAllowed: access === 'paid' ? body.couponsAllowed !== false : null,
      includesOffice: access === 'paid' && body.includesOffice === true,
      includesInterview: access === 'paid' && body.includesInterview === true,
      certificate: ['watch', 'manual', 'off'].includes(body.certificate) ? body.certificate : (prev?.data.certificate ?? 'watch'),
      listPrice: listPrice || null, outlineText, outline: outlineText ? parseOutline(outlineText) : null,
      outlineTemplate: access === 'paid' ? (getOutlineTemplate(str(body.outlineTemplate, 60))?.id ?? prev?.data.outlineTemplate ?? null) : null,
      batch: access === 'paid' ? str(body.batch, 40) : '', batches: access === 'paid' ? batches : [], aliases: access === 'paid' ? aliases : {},
      // Premium page: section (null = worked out automatically), next batch, launch-price end and instructor photo
      group: access === 'paid' && PREMIUM_GROUPS.includes(body.group as PremiumGroup) ? body.group : null,
      batchStart: access === 'paid' ? dayOrNull(body.batchStart) : null,
      batchDays: access === 'paid' && (str(body.batchDays?.en, 80) || str(body.batchDays?.bn, 80)) ? bi(body.batchDays, 80) : null,
      offerEnds: access === 'paid' && listPrice ? dayOrNull(body.offerEnds) : null,
      instructorPhoto: access === 'paid' ? (body.instructorPhoto === undefined ? prev?.data.instructorPhoto ?? null : photoOrNull(body.instructorPhoto)) : null,
      // Seats in the current batch (null = no limit). Payments approved or being checked since seatsFrom take a seat;
      // "start counting again" (a new batch) moves seatsFrom to now.
      seats: access === 'paid' ? int(body.seats, 0, 100_000, 0) || null : null,
      // Accounts that teach this course: they see its students, progress and reviews in the instructor panel.
      instructorEmails: access === 'paid' ? emailList(body.instructorEmails) : [],
      seatsFrom: access === 'paid' ? (body.resetSeats === true ? this.now().toISOString() : prev?.data.seatsFrom ?? null) : null,
      // Off sale: left out of every list and not for sale, but open to students who already have it. A pass opens practice areas only.
      offSale: access === 'paid' && (body.offSale === undefined ? prev?.data.offSale === true : body.offSale === true),
      pass: access === 'paid' && (body.pass === undefined ? prev?.data.pass === true : body.pass === true),
      published: body.published === true, syncedAt: this.now().toISOString(), createdAt: prev?.data.createdAt ?? this.now().toISOString(),
      ...(typeof prev?.data.planRank === 'number' ? { planRank: prev.data.planRank } : {}),
    };
    await this.put('course', id, data);
    this.apply();
    // A course's instructors need the instructor role to open the instructor panel.
    for (const e of data.instructorEmails) if (this.roleOf(e) === 'learner') { await this.put('role', e, { role: 'instructor' }); await this.audit(actor, 'role.set', e, { role: 'instructor', because: `teaches ${id}` }); }
    await this.audit(actor, existingId ? 'course.update' : 'course.create', id, { access, published: data.published, videos: videos.length, ...(newBatch ? { newBatch: data.batch || imported.playlistId, replaced: prev!.data.playlistId } : {}) });
    return this.getCourse(id);
  }
  private newCourseId(title: string, code: string) {
    const base = slugify(code ? `${code}-${title}` : title).replace(/[^a-z0-9-]/g, '') || 'course';
    let id = base, n = 2;
    while (isBuiltInCourse(id) || this.doc('course', id)) id = `${base}-${n++}`;
    return id;
  }
  async deleteCourse(actor: string, id: string) {
    if (!this.doc('course', id)) throw new AppError('not_found', 404, 'No such course.');
    await this.remove('course', id);
    this.apply();
    await this.audit(actor, 'course.delete', id);
    return { ok: true };
  }
  async syncCourse(actor: string, id: string) {
    const d = this.doc('course', id);
    if (!d) throw new AppError('not_found', 404, 'No such course.');
    if (!d.data.playlistId) return { ...this.getCourse(id), added: 0 };
    this.imports.delete(d.data.playlistId);
    const before = (d.data.videos ?? []).length;
    const out = await this.saveCourse(actor, { ...d.data, playlist: d.data.playlistId, videos: d.data.videos }, id);
    return { ...out, added: out.videos.length - before };
  }
  private async nightlySync() {
    if (Date.now() - this.lastSync < 23 * 3_600_000 || !this.opts.youtubeKey) return;
    this.lastSync = Date.now();
    for (const d of this.docs('course')) if (d.data.nightlySync && d.data.playlistId) await this.syncCourse('system (nightly sync)', d.id).catch((e) => console.warn(`sync ${d.id}:`, (e as Error).message));
  }
  async setBuiltInHidden(actor: string, kind: 'course' | 'track', id: string, hidden: boolean) {
    const s = { ...this.settings() };
    const key = kind === 'course' ? 'hiddenCourses' : 'hiddenTracks';
    const set = new Set<string>((s[key] ?? []) as string[]);
    if (hidden) set.add(id); else set.delete(id);
    s[key] = [...set];
    await this.put('site', 'settings', s);
    this.apply();
    await this.audit(actor, `${kind}.${hidden ? 'hide' : 'show'}`, id);
    return { id, hidden };
  }

  // ── admin-written tutorials ──
  tutorialsAdmin() {
    return {
      tracks: this.tutorials.adminTracks(),
      customTracks: this.docs('track').map((d) => ({ id: d.id, ...d.data, updatedAt: d.updatedAt })),
      topics: this.docs('topic').map((d) => ({ id: d.id, track: d.data.track, module: d.data.module, title: d.data.title, status: d.data.status, issues: this.topicIssues(d.data), updatedAt: d.updatedAt })),
    };
  }
  getTopic(id: string) {
    const d = this.doc('topic', id);
    if (!d) throw new AppError('not_found', 404, 'No such topic.');
    return { id, ...d.data, issues: this.topicIssues(d.data) };
  }
  /** The admin version of the content checker: errors block publishing, warnings do not. */
  topicIssues(t: Json) {
    const out: { level: 'error' | 'warning' | 'ok'; text: string }[] = [];
    const push = (ok: boolean, level: 'error' | 'warning', good: string, badText: string) => out.push(ok ? { level: 'ok', text: good } : { level, text: badText });
    push(Boolean(t.title?.en), 'error', 'English title', 'Needs an English title');
    push(Boolean(t.title?.bn), 'warning', 'Bangla title', 'No Bangla title yet (the English one will be shown)');
    push(markdownText(t.body?.en ?? '').length >= 150, 'error', 'English text', 'The English text is too short (at least 150 characters)');
    push(Boolean(markdownText(t.body?.bn ?? '')), 'warning', 'Bangla text', 'Bangla text not written yet (the English text will be shown)');
    const quiz: Json[] = t.quiz ?? [];
    push(quiz.length >= 3, 'error', `${quiz.length} quiz questions`, `Needs at least 3 quiz questions (has ${quiz.length})`);
    const badQ = quiz.findIndex((q) => !q.prompt || (q.options ?? []).filter(Boolean).length < 2 || !(q.answer >= 0 && q.answer < (q.options ?? []).length));
    if (badQ >= 0) out.push({ level: 'error', text: `Quiz question ${badQ + 1} needs a question, at least 2 options and a correct answer` });
    const ex: Json[] = t.examples ?? [];
    if (ex.some((e) => e.code && !e.output)) out.push({ level: 'warning', text: 'An example has code but no output' });
    if (!ex.length) out.push({ level: 'warning', text: 'No code example' });
    return out;
  }
  async saveTopic(actor: string, body: Json, existingId?: string) {
    const prev = existingId ? this.doc('topic', existingId) : undefined;
    if (existingId && !prev) throw new AppError('not_found', 404, 'No such topic.');
    const track = str(body.track, 60);
    const tr = this.tutorials.adminTracks().find((t) => t.id === track);
    if (!tr) throw bad('Choose a track.');
    const module = str(body.module, 60);
    if (!tr.modules.some((m: Json) => m.id === module)) throw bad('Choose a module of that track.');
    const title = bi(body.title, 120);
    const data: Json = {
      track, module, title, summary: bi(body.summary, 300), level: ['beginner', 'intermediate', 'advanced'].includes(body.level) ? body.level : 'beginner',
      minutes: int(body.minutes, 1, 240, 10), body: bi(body.body, 60_000),
      examples: (Array.isArray(body.examples) ? body.examples : []).slice(0, 10).map((e: Json) => ({ title: str(e?.title, 120), language: str(e?.language, 20) || tr.language || 'c', code: str(e?.code, 20_000), output: str(e?.output, 20_000) })).filter((e: Json) => e.code),
      quiz: (Array.isArray(body.quiz) ? body.quiz : []).slice(0, 20).map((q: Json) => ({ prompt: str(q?.prompt, 500), options: (Array.isArray(q?.options) ? q.options : []).slice(0, 6).map((o: unknown) => str(o, 300)), answer: int(q?.answer, 0, 5, 0), explanation: str(q?.explanation, 1000) })),
      status: prev?.data.status ?? 'draft', createdAt: prev?.data.createdAt ?? this.now().toISOString(),
    };
    const wantPublish = body.publish === true;
    if (wantPublish) {
      const errors = this.topicIssues(data).filter((i) => i.level === 'error');
      if (errors.length) throw new AppError('not_ready', 400, `Fix these first: ${errors.map((e) => e.text).join('; ')}.`);
      data.status = 'published';
    } else if (body.publish === false) data.status = 'draft';
    const id = existingId ?? this.newTopicId(track, title.en);
    await this.put('topic', id, data);
    this.apply();
    await this.audit(actor, existingId ? 'topic.update' : 'topic.create', id, { track, status: data.status });
    return this.getTopic(id);
  }
  private newTopicId(track: string, title: string) {
    const base = `${track.slice(0, 12)}-${slugify(title).replace(/[^a-z0-9-]/g, '')}`.replace(/-+$/, '') || `${track}-topic`;
    let id = base, n = 2;
    const exists = (x: string) => Boolean(this.doc('topic', x)) || this.tutorials.adminTracks().some((t) => t.id === x);
    while (exists(id)) id = `${base}-${n++}`;
    return id;
  }
  async deleteTopic(actor: string, id: string) {
    if (!this.doc('topic', id)) throw new AppError('not_found', 404, 'No such topic.');
    await this.remove('topic', id);
    this.apply();
    await this.audit(actor, 'topic.delete', id);
    return { ok: true };
  }
  async saveTrack(actor: string, body: Json, existingId?: string) {
    const title = bi(body.title, 120);
    if (!title.en) throw bad('Give the track an English name.');
    const modules = (Array.isArray(body.modules) ? body.modules : []).slice(0, 30).map((m: Json) => ({ id: slugify(str(m?.id, 60) || str(m?.title?.en, 60)).replace(/[^a-z0-9-]/g, ''), title: bi(m?.title, 120) })).filter((m: Json) => m.id && m.title.en);
    if (!modules.length) throw bad('Add at least one module.');
    const id = existingId ?? (() => {
      const base = slugify(title.en).replace(/[^a-z0-9-]/g, '') || 'track';
      let x = base, n = 2;
      while (this.doc('track', x) || this.tutorials.adminTracks().some((t) => t.id === x)) x = `${base}-${n++}`;
      return x;
    })();
    if (existingId && !this.doc('track', existingId)) throw new AppError('not_found', 404, 'No such track.');
    const data: CustomTrackDef & Json = { id, title, blurb: bi(body.blurb, 300), language: ['c', 'python', 'java', 'sql', 'none'].includes(body.language) ? body.language : 'c', course: str(body.course, 60) || null, modules, published: true };
    await this.put('track', id, data);
    this.apply();
    await this.audit(actor, existingId ? 'track.update' : 'track.create', id, { modules: modules.length });
    return data;
  }

  // ── posts ──
  posts() { return this.docs('post').map((d) => ({ id: d.id, ...d.data, updatedAt: d.updatedAt })).sort((a, b) => String(b.publishAt ?? b.createdAt).localeCompare(String(a.publishAt ?? a.createdAt))); }
  getPost(id: string) {
    const d = this.doc('post', id);
    if (!d) throw new AppError('not_found', 404, 'No such post.');
    return { id, ...d.data };
  }
  async savePost(actor: string, body: Json, existingId?: string) {
    const prev = existingId ? this.doc('post', existingId) : undefined;
    if (existingId && !prev) throw new AppError('not_found', 404, 'No such post.');
    const title = bi(body.title, 160);
    if (!title.en) throw bad('Give the post an English title.');
    const slug = slugify(str(body.slug, 80) || title.en).replace(/[^a-z0-9-]/g, '');
    if (!slug) throw bad('The web address can only use letters, numbers and dashes.');
    const clash = this.docs('post').find((d) => d.data.slug === slug && d.id !== existingId);
    if (clash) throw bad('Another post already uses this web address.');
    const status = ['draft', 'published', 'scheduled'].includes(body.status) ? body.status : 'draft';
    const publishAt = status === 'scheduled' ? isoOrNull(body.publishAt) : status === 'published' ? prev?.data.publishAt ?? this.now().toISOString() : null;
    if (status === 'scheduled' && !publishAt) throw bad('Choose when the post should go live.');
    const data = {
      slug, title, body: bi(body.body, 100_000), excerpt: bi(body.excerpt, 300), type: ['blog', 'news', 'changelog', 'exam-notice'].includes(body.type) ? body.type : 'blog',
      tags: (Array.isArray(body.tags) ? body.tags : String(body.tags ?? '').split(',')).map((t: unknown) => str(t, 40)).filter(Boolean).slice(0, 10),
      author: str(body.author, 80) || 'Loop & Logic team', status, publishAt, views: prev?.data.views ?? 0, createdAt: prev?.data.createdAt ?? this.now().toISOString(),
    };
    const id = existingId ?? slug;
    await this.put('post', id, data);
    await this.audit(actor, existingId ? 'post.update' : 'post.create', id, { status });
    return this.getPost(id);
  }
  async deletePost(actor: string, id: string) {
    if (!this.doc('post', id)) throw new AppError('not_found', 404, 'No such post.');
    await this.remove('post', id);
    await this.audit(actor, 'post.delete', id);
    return { ok: true };
  }
  private live(p: Json) { return (p.status === 'published' || p.status === 'scheduled') && p.publishAt && Date.parse(p.publishAt) <= this.now().getTime(); }
  publicPosts(lang: Lang) {
    return {
      posts: this.docs('post').filter((d) => this.live(d.data)).sort((a, b) => String(b.data.publishAt).localeCompare(String(a.data.publishAt))).map((d) => {
        const p = d.data;
        return { slug: p.slug, type: p.type, title: p.title[lang] || p.title.en, excerpt: (p.excerpt[lang] || p.excerpt.en) || markdownText(p.body[lang] || p.body.en).slice(0, 220), author: p.author, publishedAt: p.publishAt, tags: p.tags };
      }),
    };
  }
  publicPost(slug: string, lang: Lang) {
    const d = this.docs('post').find((x) => x.data.slug === slug && this.live(x.data));
    if (!d) throw new AppError('not_found', 404, lang === 'bn' ? 'এই লেখাটি পাওয়া যায়নি।' : 'This post could not be found.');
    const p = d.data;
    const useBn = lang === 'bn' && Boolean(p.body.bn?.trim());
    this.bump(`post:${d.id}`, 'views');
    return { slug: p.slug, type: p.type, title: (useBn ? p.title.bn : '') || p.title.en, author: p.author, publishedAt: p.publishAt, tags: p.tags, bodyLang: useBn ? 'bn' : 'en', bodyHtml: cleanHtml(markdownToHtml(useBn ? p.body.bn : p.body.en)) };
  }

  // ── ad banners ──
  ads() { return this.docs('ad').map((d) => ({ id: d.id, ...d.data, updatedAt: d.updatedAt })); }
  async saveAd(actor: string, body: Json, existingId?: string) {
    const prev = existingId ? this.doc('ad', existingId) : undefined;
    if (existingId && !prev) throw new AppError('not_found', 404, 'No such ad.');
    const head = bi(body.head, 140);
    if (!head.en) throw bad('Write the headline in English.');
    const href = str(body.href, 300);
    if (!/^(\/(?![\/\\])[^\s]*|https:\/\/[^\s]+)$/.test(href)) throw bad('The button must open a page on this site (starting with /) or an https:// link.');
    const pages = (Array.isArray(body.pages) ? body.pages : []).map((p: unknown) => str(p, 120).replace(/^\/+/, '')).filter((p: string) => p === '*' || /^[a-z0-9][a-z0-9/_-]*$/.test(p)).slice(0, 40);
    if (!pages.length) throw bad('Choose at least one page (or "Every page").');
    const data = {
      name: str(body.name, 80) || head.en.slice(0, 60), head, cta: bi(body.cta, 40), href,
      theme: ['ink', 'lime', 'gold', 'teal'].includes(body.theme) ? body.theme : 'ink',
      placement: ['top', 'inline', 'side', 'video'].includes(body.placement) ? body.placement : 'top',
      pages, audience: ['everyone', 'signedIn', 'anonymous'].includes(body.audience) ? body.audience : 'everyone',
      start: isoOrNull(body.start), end: isoOrNull(body.end), priority: ['turns', 'high', 'low'].includes(body.priority) ? body.priority : 'turns',
      reshowDays: int(body.reshowDays, 0, 365, 3), status: ['draft', 'running', 'stopped'].includes(body.status) ? body.status : 'draft',
      stats: prev?.data.stats ?? { views: 0, clicks: 0, closes: 0 }, createdAt: prev?.data.createdAt ?? this.now().toISOString(),
    };
    const id = existingId ?? `ad-${randomUUID().slice(0, 8)}`;
    await this.put('ad', id, data);
    await this.audit(actor, existingId ? 'ad.update' : 'ad.create', id, { status: data.status, placement: data.placement, pages });
    return { id, ...data };
  }
  async deleteAd(actor: string, id: string) {
    if (!this.doc('ad', id)) throw new AppError('not_found', 404, 'No such ad.');
    await this.remove('ad', id);
    await this.audit(actor, 'ad.delete', id);
    return { ok: true };
  }
  /** At most one ad per spot for a page. */
  publicAds(pageKey: string, signedIn: boolean, lang: Lang) {
    const key = str(pageKey, 200).replace(/^\/+/, '') || 'home';
    const now = this.now().getTime();
    const live = this.docs('ad').filter((d) => {
      const a = d.data;
      if (a.status !== 'running') return false;
      if (a.start && Date.parse(a.start) > now) return false;
      if (a.end && Date.parse(a.end) + 86_400_000 <= now) return false;
      if (a.audience === 'signedIn' && !signedIn) return false;
      if (a.audience === 'anonymous' && signedIn) return false;
      return pageMatches(key, a.pages ?? []);
    });
    const out: Record<string, Json | null> = { top: null, inline: null, side: null, video: null };
    for (const place of Object.keys(out)) {
      const here = live.filter((d) => d.data.placement === place);
      if (!here.length) continue;
      const high = here.filter((d) => d.data.priority === 'high');
      const pool = high.length ? high : here.filter((d) => d.data.priority !== 'low').length ? here.filter((d) => d.data.priority !== 'low') : here;
      const d = pool[Math.floor(Math.random() * pool.length)]!;
      const a = d.data;
      out[place] = { id: d.id, head: (lang === 'bn' && a.head.bn) || a.head.en, cta: (lang === 'bn' && a.cta.bn) || a.cta.en || (lang === 'bn' ? 'দেখো' : 'Learn more'), href: a.href, theme: a.theme, reshowDays: a.reshowDays, version: d.updatedAt };
    }
    return out;
  }
  adEvent(id: string, type: unknown) {
    if (!this.doc('ad', id)) return { ok: false };
    const t = type === 'click' ? 'clicks' : type === 'close' ? 'closes' : 'views';
    this.bump(`ad:${id}`, t);
    return { ok: true };
  }
  private bump(key: string, field: string) {
    const c = this.counters.get(key) ?? {};
    c[field] = (c[field] ?? 0) + 1;
    this.counters.set(key, c);
  }
  async flushCounters() {
    const pending = [...this.counters];
    this.counters.clear();
    for (const [key, inc] of pending) {
      const [kind, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
      const d = this.doc(kind, id);
      if (!d) continue;
      const data = { ...d.data };
      if (kind === 'ad') data.stats = { views: (data.stats?.views ?? 0) + (inc.views ?? 0), clicks: (data.stats?.clicks ?? 0) + (inc.clicks ?? 0), closes: (data.stats?.closes ?? 0) + (inc.closes ?? 0) };
      if (kind === 'post') data.views = (data.views ?? 0) + (inc.views ?? 0);
      const row: DocRow = { kind, id, data, updatedAt: d.updatedAt }; // keep updatedAt: stats are not edits
      await this.store.putDoc(row).catch((e) => console.warn('counters:', (e as Error).message));
      this.cache.set(kind, this.docs(kind).map((x) => (x.id === id ? row : x)));
    }
  }

  // ── coupons ──
  /** Codes an admin made (gift codes earned by inviting friends are listed with the referral program). */
  coupons() { return this.docs('coupon').filter((d) => d.data.source !== 'referral').map((d) => ({ code: d.id, ...d.data, updatedAt: d.updatedAt })); }
  async saveCoupon(actor: string, body: Json, existingCode?: string) {
    const code = (existingCode ?? str(body.code, 24)).toUpperCase();
    if (!/^[A-Z0-9_-]{3,24}$/.test(code)) throw bad('A code is 3–24 letters, numbers, dashes or underscores.');
    if (!existingCode && RESERVED_PREFIX.test(code)) throw bad('Codes starting with REF- or GIFT- are kept for invite codes and the gift codes they earn.');
    if (this.doc('coupon', code)?.data.source === 'referral') throw bad('This is a gift code earned by inviting a friend. It cannot be changed here.');
    const prev = this.doc('coupon', code);
    if (!existingCode && prev) throw bad('This code already exists.');
    if (existingCode && !prev) throw new AppError('not_found', 404, 'No such code.');
    const kind = body.kind === 'fixed' ? 'fixed' : 'percent';
    const value = int(body.value, 1, kind === 'percent' ? 100 : 1_000_000, 0);
    if (!value) throw bad(kind === 'percent' ? 'Enter a discount between 1 and 100 percent.' : 'Enter the discount in taka.');
    const appliesTo = str(body.appliesTo, 80) || 'all';
    const maxUses = int(body.maxUses, 0, 1_000_000, 0);
    // A code that makes a course free unlocks it with no payment to check, so it must have a limit.
    if (kind === 'percent' && value === 100 && !maxUses) throw bad('A 100% code makes the course free. Set "Total uses" so it cannot be shared without limit.');
    const data = {
      kind, value, appliesTo, maxUses, perPerson: int(body.perPerson, 1, 100, 1), start: isoOrNull(body.start), end: isoOrNull(body.end),
      waitlistOnly: bool(body.waitlistOnly), eduOnly: bool(body.eduOnly), firstOnly: bool(body.firstOnly), active: body.active !== false, used: prev?.data.used ?? 0,
      createdAt: prev?.data.createdAt ?? this.now().toISOString(),
    };
    await this.put('coupon', code, data);
    await this.audit(actor, existingCode ? 'coupon.update' : 'coupon.create', code, { kind, value, appliesTo });
    return { code, ...data };
  }
  async deleteCoupon(actor: string, code: string) {
    if (!this.doc('coupon', code)) throw new AppError('not_found', 404, 'No such code.');
    await this.remove('coupon', code);
    await this.audit(actor, 'coupon.delete', code);
    return { ok: true };
  }
  /** Is this code valid for this purchase? (Used by checkout.) */
  checkCoupon(codeIn: unknown, target: string, email: string | null) {
    const code = str(codeIn, 24).toUpperCase();
    const d = this.doc('coupon', code);
    const no = (reason: string) => ({ ok: false as const, reason });
    if (!d || !d.data.active) return no('This code does not exist.');
    const c = d.data;
    const now = this.now().getTime();
    if (c.start && Date.parse(c.start) > now) return no('This code is not active yet.');
    if (c.end && Date.parse(c.end) + 86_400_000 <= now) return no('This code has expired.');
    if (c.maxUses && c.used >= c.maxUses) return no('This code has been used up.');
    if (c.appliesTo !== 'all' && c.appliesTo !== target) return no('This code is for something else.');
    if (c.eduOnly && !/\.edu(\.[a-z]{2})?$/i.test((email ?? '').split('@')[1] ?? '')) return no('This code needs a university email address.');
    if (c.forEmail && c.forEmail !== (email ?? '').toLowerCase()) return no('This code belongs to another account.');
    return { ok: true as const, code, kind: c.kind, value: c.value };
  }
  /** A one-time gift code for one account, earned by inviting a friend (see referrals.ts). */
  async addRewardCoupon(code: string, data: { kind: 'percent' | 'fixed'; value: number; forEmail: string; end: string | null; referrer: string; friendOrder: string }) {
    if (this.doc('coupon', code)) throw bad('This code already exists.');
    await this.put('coupon', code, {
      kind: data.kind, value: data.value, appliesTo: 'all', maxUses: 1, perPerson: 1, start: null, end: data.end, waitlistOnly: false, eduOnly: false, firstOnly: false,
      active: true, used: 0, forEmail: data.forEmail.toLowerCase(), source: 'referral', referrer: data.referrer, friendOrder: data.friendOrder, createdAt: this.now().toISOString(),
    });
  }

  // ── referral program: a student's invite code gives a friend money off their first course;
  //    when the friend's payment is approved, the student gets a one-time gift code ──
  static readonly REFERRAL_DEFAULTS = { on: false, friend: { kind: 'percent', value: 10 }, reward: { kind: 'fixed', value: 200 }, maxRewards: 10, rewardDays: 180 };
  referralSettings(): { on: boolean; friend: { kind: 'percent' | 'fixed'; value: number }; reward: { kind: 'percent' | 'fixed'; value: number }; maxRewards: number; rewardDays: number } {
    return { ...AdminService.REFERRAL_DEFAULTS, ...(this.doc('site', 'referrals')?.data ?? {}) } as any;
  }
  async saveReferralSettings(actor: string, body: Json) {
    const money = (v: Json, what: string) => {
      const kind = v?.kind === 'fixed' ? 'fixed' : 'percent';
      const value = Math.round(Number(v?.value));
      if (!Number.isFinite(value) || value < 1 || value > (kind === 'percent' ? 50 : 100_000)) throw bad(kind === 'percent' ? `Enter the ${what} as 1–50 percent.` : `Enter the ${what} in taka.`);
      return { kind, value };
    };
    const data = { on: body.on === true, friend: money(body.friend, "friend's discount"), reward: money(body.reward, 'gift for the inviter'), maxRewards: int(body.maxRewards, 1, 100, 10), rewardDays: int(body.rewardDays, 30, 365, 180) };
    await this.put('site', 'referrals', data);
    await this.audit(actor, 'referrals.save', 'referrals', { on: data.on, friend: `${data.friend.value}${data.friend.kind === 'percent' ? '%' : ' tk'}`, reward: `${data.reward.value}${data.reward.kind === 'percent' ? '%' : ' tk'}` });
    return data;
  }

  // ── site: announcement bar, homepage, settings ──
  /** Until an admin saves one, the bar shows the tutorials launch message ({topics} and {labs} are filled in on the page). */
  static readonly DEFAULT_ANNOUNCEMENT = {
    on: true, everyPage: false, href: '/learn.html', version: 'tut-1',
    text: { en: 'Written tutorials are live: {topics} topics and {labs} interactive labs, free for every student.', bn: 'লিখিত টিউটোরিয়াল চালু হয়েছে: {topics}টি টপিক আর {labs}টি ইন্টারঅ্যাকটিভ ল্যাব, সব শিক্ষার্থীর জন্য ফ্রি।' },
    linkText: { en: 'Start learning', bn: 'শেখা শুরু করো' },
  };
  announcementAdmin() {
    return this.doc('site', 'announcement')?.data ?? AdminService.DEFAULT_ANNOUNCEMENT;
  }
  async saveAnnouncement(actor: string, body: Json) {
    const text = bi(body.text, 220);
    const href = str(body.href, 300);
    if (body.on === true && !text.en) throw bad('Write the announcement in English.');
    if (href && !/^(\/(?![\/\\])[^\s]*|https:\/\/[^\s]+)$/.test(href)) throw bad('The link must start with / or https://.');
    const prev = this.doc('site', 'announcement')?.data ?? {};
    const data = { on: body.on === true, text, linkText: bi(body.linkText, 40), href: href || null, everyPage: body.everyPage === true, version: body.resetClosed === true || !prev.version ? this.now().toISOString() : prev.version };
    await this.put('site', 'announcement', data);
    await this.audit(actor, 'announcement.save', 'announcement', { on: data.on, everyPage: data.everyPage });
    return data;
  }
  publicSite(lang: Lang) {
    const a = this.announcementAdmin() as Json;
    return {
      announcement: a?.on ? { text: (lang === 'bn' && a.text.bn) || a.text.en, linkText: (lang === 'bn' && a.linkText?.bn) || a.linkText?.en || null, href: a.href, everyPage: a.everyPage, version: a.version } : null,
      hubTabs: hubTabList(this.settings().hubTabs)?.length ? hubTabList(this.settings().hubTabs)! : ['tutorials', 'courses', 'labs'], // Premium has its own strip on the home page; an admin can add the tab back
    };
  }
  async saveHubTabs(actor: string, tabs: unknown) {
    const list = hubTabList(tabs) ?? [];
    if (!list.length) throw bad('Keep at least one tab.');
    await this.put('site', 'settings', { ...this.settings(), hubTabs: list });
    await this.audit(actor, 'hub.tabs', 'homepage', { tabs: list });
    return { hubTabs: list };
  }

  // ── overview, AI, waitlist, audit ──
  async overview() {
    const [members, waitlist, events, calls] = await Promise.all([
      this.store.listDocs('member').catch(() => []), this.store.waitlistCount().catch(() => 0), this.store.readingEvents().catch(() => []), this.store.llmCalls().catch(() => []),
    ]);
    const day = (iso: string) => iso.slice(0, 10);
    const today = this.now();
    const days = Array.from({ length: 14 }, (_, i) => day(new Date(today.getTime() - (13 - i) * 86_400_000).toISOString()));
    const perDay = new Map(days.map((d) => [d, new Set<string>()]));
    for (const e of events) perDay.get(day(e.at))?.add(e.learnerId);
    const t = this.tutorials.list('en');
    const weekAgo = today.getTime() - 7 * 86_400_000;
    const attention: { tag: string; text: string; go: string }[] = [];
    const drafts = this.docs('topic').filter((d) => d.data.status !== 'published').length;
    if (drafts) attention.push({ tag: 'Draft', text: `${drafts} tutorial topic${drafts > 1 ? 's are' : ' is'} still a draft`, go: 'content' });
    const scheduled = this.docs('post').filter((d) => d.data.status === 'scheduled' && !this.live(d.data)).length;
    if (scheduled) attention.push({ tag: 'Posts', text: `${scheduled} post${scheduled > 1 ? 's are' : ' is'} scheduled`, go: 'posts' });
    const waiting = (await this.store.listDocs('order').catch(() => [])).filter((o) => o.data.status === 'pending').length;
    if (waiting) attention.unshift({ tag: 'Payments', text: `${waiting} payment${waiting > 1 ? 's are' : ' is'} waiting to be checked`, go: 'orders' });
    if (!this.opts.youtubeKey) attention.push({ tag: 'Setup', text: 'YOUTUBE_API_KEY is not set, so courses cannot be added from playlists yet', go: 'settings' });
    const feedback = events.filter((e) => e.type === 'feedback' && Date.parse(e.at) > weekAgo && /wrong|bad|unclear|not/i.test(String(e.payload.value ?? ''))).length;
    if (feedback) attention.push({ tag: 'Feedback', text: `${feedback} learner${feedback > 1 ? 's' : ''} marked an explanation as unhelpful this week`, go: 'ai' });
    return {
      kpis: {
        activeToday: perDay.get(day(today.toISOString()))?.size ?? 0,
        activeWeek: new Set(events.filter((e) => Date.parse(e.at) > weekAgo).map((e) => e.learnerId)).size,
        members: members.length, newMembersWeek: members.filter((m) => Date.parse(m.data.firstSeen ?? '') > weekAgo).length,
        aiToday: calls.filter((c) => day(c.at) === day(today.toISOString())).length, waitlist,
        topics: t.totals.topics, labs: t.totals.labs, courses: allCourses().length,
      },
      activeByDay: days.map((d) => ({ day: d, learners: perDay.get(d)!.size })),
      tracks: t.tracks.map((x) => ({ id: x.id, title: x.title, delivered: x.delivered, planned: x.planned })),
      attention,
    };
  }
  async ai() {
    const [calls, events] = await Promise.all([this.store.llmCalls().catch(() => []), this.store.readingEvents().catch(() => [])]);
    const monthAgo = this.now().getTime() - 30 * 86_400_000;
    const recent = calls.filter((c) => Date.parse(c.at) > monthAgo);
    const byPurpose = new Map<string, number>();
    for (const c of recent) byPurpose.set(c.purpose, (byPurpose.get(c.purpose) ?? 0) + 1);
    const feedback = events.filter((e) => e.type === 'feedback').slice(-50).reverse().map((e) => ({ at: e.at, where: e.lessonId, block: e.blockId, value: e.payload.value ?? null }));
    const asks = events.filter((e) => e.type === 'ask').slice(-30).reverse().map((e) => ({ at: e.at, where: e.lessonId, question: String(e.payload.question ?? '').slice(0, 300) })).filter((a) => a.question);
    return {
      month: { calls: recent.length, inputTokens: recent.reduce((n, c) => n + c.inputTokens, 0), outputTokens: recent.reduce((n, c) => n + c.outputTokens, 0), cached: recent.filter((c) => c.cached).length, failed: recent.filter((c) => c.outcome !== 'ok').length },
      byPurpose: [...byPurpose].map(([purpose, n]) => ({ purpose, n })).sort((a, b) => b.n - a.n),
      feedback, asks,
    };
  }
  async waitlist(full = false) {
    const rows = await this.store.listWaitlist(full ? 5000 : 200);
    return rows.map((r) => ({ email: full ? r.email : mask(r.email), plan: r.plan, lang: r.lang, at: r.createdAt }));
  }
  async waitlistCsv(actor: string) {
    const rows = await this.waitlist(true);
    await this.audit(actor, 'waitlist.export', 'waitlist', { rows: rows.length });
    return 'email,plan,lang,joined\n' + rows.map((r) => [r.email, r.plan, r.lang, r.at].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  }
  async auditLog() { return { entries: await this.store.listAudit(300) }; }
  config() { return { youtubeKey: Boolean(this.opts.youtubeKey), adminEmails: this.opts.adminEmails.length, store: this.store.kind }; }
}

/** Homepage hub tabs: known ids only, no repeats. 'exam' is the old id of the Premium tab (saved by earlier versions). */
export function hubTabList(tabs: unknown): string[] | null {
  if (!Array.isArray(tabs)) return null;
  const allowed = ['tutorials', 'courses', 'labs', 'premium'];
  return tabs.map((t) => (t === 'exam' ? 'premium' : t)).filter((t): t is string => allowed.includes(t as string)).filter((t, i, a) => a.indexOf(t) === i);
}
