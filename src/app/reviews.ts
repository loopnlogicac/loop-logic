// Course reviews and ratings, written only by real students of that course.
//
// - A Premium course can be reviewed by students who have it (bought or given access).
//   A free course can be reviewed by signed-in students who watched a few of its videos.
// - One review per student per course (1–5 stars, optional words). They can change or delete it.
// - Nobody else can add a review, admins included. An admin can hide the words of a review
//   (abuse, spam), but its stars still count, so hiding cannot raise a course's average.
// - The average is shown once MIN_SHOWN students have rated, so one rating is not a "5.0".

import { createHash } from 'node:crypto';
import { AppError } from './service.ts';
import type { DocRow, Store } from '../store/store.ts';
import { getCourse } from '../content/courses.ts';
import { courseVideoOrder } from './watch.ts';

type Json = Record<string, any>;
/** The average and star count appear once this many students have rated a course. */
export const MIN_SHOWN = 3;
/** A free course can be reviewed after watching this many of its videos (or all of them, if it has fewer). */
export const WATCH_TO_REVIEW = 3;
const PAGE = 6;
const bad = (msg: string, bn?: string) => new AppError('bad_input', 400, msg, undefined, bn);
const clean = (v: unknown, max: number, keepLines = false) => (typeof v === 'string' ? v : '')
  .replace(keepLines ? /[\u0000-\u0009\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g, ' ')
  .replace(keepLines ? /[ \t]+/g : /\s+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
const publicId = (courseId: string, learnerId: string) => createHash('sha256').update(`review:${courseId}:${learnerId}`).digest('hex').slice(0, 12);

export interface ReviewDeps {
  /** Does this student have the Premium course? */
  access: (learnerId: string, courseId: string) => Promise<boolean>;
  /** How many of the course's videos this student has watched. */
  watched: (learnerId: string, courseId: string) => Promise<number>;
  now?: () => Date;
  /** Told about each new review (not edits), e.g. to alert the admins. */
  onNew?: (r: { courseTitle: string; stars: number; name: string; text: string }) => void;
}

export class ReviewService {
  private readonly store: Store;
  private readonly d: ReviewDeps;
  private readonly now: () => Date;
  private rows: DocRow[] | null = null;
  constructor(store: Store, deps: ReviewDeps) {
    this.store = store;
    this.d = deps;
    this.now = deps.now ?? (() => new Date());
  }

  private async all() {
    this.rows ??= await this.store.listDocs('review').catch(() => []);
    return this.rows;
  }
  private async put(id: string, data: Json) {
    const row: DocRow = { kind: 'review', id, data, updatedAt: this.now().toISOString() };
    await this.store.putDoc(row);
    this.rows = [row, ...(await this.all()).filter((r) => r.id !== id)];
  }
  private key = (courseId: string, learnerId: string) => `${courseId}:${learnerId}`;

  private summaryOf(rows: DocRow[]) {
    const dist = [0, 0, 0, 0, 0];
    for (const r of rows) dist[r.data.stars - 1]! += 1;
    const count = rows.length;
    const avg = count ? Math.round((rows.reduce((n, r) => n + r.data.stars, 0) / count) * 10) / 10 : null;
    return { count, avg: count >= MIN_SHOWN ? avg : null, dist };
  }

  /** Every course's average and number of ratings (all ratings count, hidden words or not). */
  async summaries() {
    const by = new Map<string, DocRow[]>();
    for (const r of await this.all()) by.set(r.data.courseId, [...(by.get(r.data.courseId) ?? []), r]);
    const out: Record<string, { avg: number | null; count: number }> = {};
    for (const [id, rows] of by) { const s = this.summaryOf(rows); out[id] = { avg: s.avg, count: s.count }; }
    return out;
  }

  /** Can this student review the course? */
  private async can(courseId: string, learnerId: string, signedIn: boolean) {
    const c = getCourse(courseId);
    if (!c) throw new AppError('not_found', 404, 'Course not found');
    if (!signedIn) return { ok: false, reason: 'signin' as const };
    if (c.access === 'paid') return (await this.d.access(learnerId, courseId)) ? { ok: true } : { ok: false, reason: 'buy' as const };
    const need = Math.max(1, Math.min(WATCH_TO_REVIEW, courseVideoOrder(c).length));
    const watched = await this.d.watched(learnerId, courseId);
    return watched >= need ? { ok: true } : { ok: false, reason: 'watch' as const, need, watched };
  }

  private out(r: DocRow) {
    const x = r.data;
    return { id: publicId(x.courseId, x.learnerId), stars: x.stars, text: x.hidden ? '' : x.text, name: x.name, about: x.about || null, at: x.createdAt, edited: x.updatedAt !== x.createdAt, verified: x.verified === true };
  }

  /** The course page: summary, a page of written reviews (newest first), and the student's own. */
  async forCourse(courseId: string, learnerId: string, signedIn: boolean, pageIn = 0) {
    const rows = (await this.all()).filter((r) => r.data.courseId === courseId);
    const can = await this.can(courseId, learnerId, signedIn);
    const written = rows.filter((r) => r.data.text && !r.data.hidden).sort((a, b) => String(b.data.createdAt).localeCompare(String(a.data.createdAt)));
    const page = Math.max(0, Math.min(1000, Math.floor(pageIn) || 0));
    const mine = signedIn ? rows.find((r) => r.data.learnerId === learnerId) : undefined;
    return {
      summary: this.summaryOf(rows), minShown: MIN_SHOWN,
      reviews: written.slice(page * PAGE, (page + 1) * PAGE).map((r) => this.out(r)),
      more: written.length > (page + 1) * PAGE,
      mine: mine ? { ...this.out(mine), text: mine.data.text, hidden: mine.data.hidden === true } : null,
      can,
    };
  }

  async save(courseId: string, learnerId: string, email: string | null, signedIn: boolean, body: Json) {
    const can = await this.can(courseId, learnerId, signedIn);
    if (!can.ok) {
      if (can.reason === 'signin') throw new AppError('unauthenticated', 401, 'Sign in to write a review.', undefined, 'রিভিউ লিখতে সাইন ইন করো।');
      if (can.reason === 'buy') throw new AppError('forbidden', 403, 'Only students of this course can review it.', undefined, 'শুধু এই কোর্সের শিক্ষার্থীরাই রিভিউ দিতে পারে।');
      throw new AppError('forbidden', 403, `Watch at least ${can.need} videos of this course first.`, undefined, `আগে এই কোর্সের অন্তত ${can.need}টি ভিডিও দেখো।`);
    }
    const stars = Number(body.stars);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw bad('Choose from 1 to 5 stars.', '১ থেকে ৫ স্টারের মধ্যে বেছে নাও।');
    const name = clean(body.name, 40);
    if (name.length < 2) throw bad('Write the name to show with your review.', 'রিভিউয়ের সাথে যে নাম দেখাবে সেটা লেখো।');
    const about = clean(body.about, 50);
    const text = clean(body.text, 600, true);
    if (text && text.length < 10) throw bad('Write a little more, or leave the words empty.', 'আরেকটু লেখো, অথবা লেখা ফাঁকা রাখো।');
    if (/https?:\/\/|www\.|<[a-z/]/i.test(`${name} ${about} ${text}`)) throw bad('Links are not allowed in reviews.', 'রিভিউতে লিংক দেওয়া যাবে না।');
    const id = this.key(courseId, learnerId);
    const prev = (await this.all()).find((r) => r.id === id);
    const at = this.now().toISOString();
    const c = getCourse(courseId)!;
    await this.put(id, {
      courseId, learnerId, email: (email ?? '').toLowerCase(), stars, name, about, text,
      verified: c.access === 'paid', hidden: prev?.data.hidden === true, hiddenBy: prev?.data.hiddenBy ?? null,
      createdAt: prev?.data.createdAt ?? at, updatedAt: at,
    });
    if (!prev) try { this.d.onNew?.({ courseTitle: c.title.en, stars, name, text }); } catch { /* alerts never block a review */ }
    return this.forCourse(courseId, learnerId, signedIn);
  }

  async remove(courseId: string, learnerId: string, signedIn: boolean) {
    const id = this.key(courseId, learnerId);
    if (!(await this.all()).some((r) => r.id === id)) throw new AppError('not_found', 404, 'You have not reviewed this course.');
    await this.store.deleteDoc('review', id);
    this.rows = (await this.all()).filter((r) => r.id !== id);
    return this.forCourse(courseId, learnerId, signedIn);
  }

  // ── admin ──
  async adminList() {
    const rows = [...(await this.all())].sort((a, b) => String(b.data.updatedAt).localeCompare(String(a.data.updatedAt)));
    const s = await this.summaries();
    return {
      reviews: rows.slice(0, 300).map((r) => ({ courseId: r.data.courseId, learnerId: r.data.learnerId, courseTitle: getCourse(r.data.courseId)?.title.en ?? r.data.courseId, email: r.data.email, name: r.data.name, about: r.data.about || null, stars: r.data.stars, text: r.data.text, hidden: r.data.hidden === true, verified: r.data.verified === true, at: r.data.updatedAt })),
      courses: Object.entries(s).map(([id, x]) => ({ id, title: getCourse(id)?.title.en ?? id, ...x })).sort((a, b) => b.count - a.count),
      total: rows.length,
    };
  }
  /** Hides or shows the words of a review. Its stars always count. */
  async setHidden(actor: string, courseId: string, learnerId: string, hidden: boolean, audit?: (actor: string, action: string, target: string, detail: Json) => Promise<void>) {
    const id = this.key(courseId, learnerId);
    const r = (await this.all()).find((x) => x.id === id);
    if (!r) throw new AppError('not_found', 404, 'No such review.');
    await this.put(id, { ...r.data, hidden, hiddenBy: hidden ? actor : null });
    await audit?.(actor, hidden ? 'review.hide' : 'review.show', courseId, { name: r.data.name, stars: r.data.stars });
    return { ok: true, hidden };
  }
}
