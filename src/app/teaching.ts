// Instructor panel: the Premium courses an instructor teaches (Admin → Courses → "Instructor accounts").
//
// - An instructor sees their course's students (email, when they joined, videos watched), seats in the
//   batch, how many payments are waiting for an admin, the reviews (without reviewers' emails) and
//   certificates. Payment details (transaction ids, phone digits) stay with admins.
// - On a "manual" certificate course, the instructor issues certificates to the course's own students.
// - "Needs attention" gathers what wants a decision today: join requests, assignments due soon,
//   new reviews, finished students waiting for a certificate.

import { AppError } from './service.ts';
import type { Store } from '../store/store.ts';
import type { AdminService } from './admin.ts';
import type { WatchService } from './watch.ts';
import type { OrderService } from './orders.ts';
import type { CertificateService } from './certificates.ts';
import type { ClassService, Staff } from './classes.ts';
import { getCourse } from '../content/courses.ts';

type Lang = 'en' | 'bn';
type Json = Record<string, any>;
const DAY = 86_400_000;
/** A review this new, or this low, is shown under "Needs attention". */
const NEW_REVIEW_DAYS = 14;
const LOW_STARS = 2;

export interface TeachingDeps {
  store: Store;
  admin: AdminService;
  watch: WatchService;
  orders: OrderService;
  certificates: CertificateService;
  classes: ClassService;
  now?: () => Date;
}

export class TeachingService {
  private readonly d: TeachingDeps;
  private readonly now: () => Date;
  constructor(d: TeachingDeps) { this.d = d; this.now = d.now ?? (() => new Date()); }

  private taught(staff: Staff) { return this.d.admin.coursesTaughtBy(staff.email, staff.role === 'admin'); }
  private check(staff: Staff, courseId: string) {
    if (!this.d.admin.teaches(staff.email, courseId)) throw new AppError('forbidden', 403, 'You do not teach this course. An admin adds instructors in Admin → Courses.', undefined, 'তুমি এই কোর্স পড়াও না। অ্যাডমিন সাইটে Admin → Courses থেকে ইনস্ট্রাক্টর যোগ করা যায়।');
    const c = getCourse(courseId);
    if (!c) throw new AppError('not_found', 404, 'No such course.');
    return c;
  }
  private title(courseId: string, lang: Lang) { const c = getCourse(courseId); return c ? c.title[lang] || c.title.en : courseId; }
  private active(g: Json) { return !g.until || Date.parse(g.until) > this.now().getTime(); }

  private async rows() {
    const [grants, orders, reviews, certs] = await Promise.all(['grant', 'order', 'review', 'certificate'].map((k) => this.d.store.listDocs(k)));
    return { grants: this.d.admin.withBonusStudents(grants!.map((d) => d.data)), orders: orders!.map((d) => d.data), reviews: reviews!.map((d) => d.data), certs: certs!.map((d): Json => ({ ...d.data, code: d.id })) };
  }
  private rating(reviews: Json[]) {
    return { count: reviews.length, avg: reviews.length ? Math.round((reviews.reduce((n, r) => n + Number(r.stars), 0) / reviews.length) * 10) / 10 : null };
  }

  /** The instructor's Premium courses with a few numbers each. */
  async myCourses(staff: Staff, lang: Lang = 'en') {
    const courses = this.taught(staff);
    if (!courses.length) return { courses: [] };
    const r = await this.rows();
    const seats = await this.d.orders.seatMap(courses.map((c) => c.id));
    return {
      courses: courses.map((c: Json) => ({
        id: c.id, title: this.title(c.id, lang), batch: c.batch || null, published: c.published === true, batchStart: c.batchStart ?? null,
        students: r.grants.filter((g) => g.courseId === c.id && this.active(g)).length,
        waiting: r.orders.filter((o) => o.courseId === c.id && o.status === 'pending').length,
        seats: seats[c.id] ?? null, rating: this.rating(r.reviews.filter((x) => x.courseId === c.id)),
        certificate: this.d.admin.certificateRule(c.id) ?? 'watch',
        certificates: r.certs.filter((x) => x.courseId === c.id && x.status === 'valid').length,
      })),
    };
  }

  /** One course: students with their progress, payments waiting, reviews and certificates. */
  async course(staff: Staff, courseId: string, lang: Lang = 'en') {
    const c = this.check(staff, courseId);
    const r = await this.rows();
    const grants = r.grants.filter((g) => g.courseId === courseId);
    const certs = r.certs.filter((x) => x.courseId === courseId && x.status === 'valid');
    const students = await Promise.all(grants.map(async (g) => {
      const p = (await this.d.watch.progressAll(g.learnerId, [courseId]))[courseId];
      const cert = certs.find((x) => x.learnerId === g.learnerId || x.email === String(g.email).toLowerCase());
      return {
        learnerId: g.learnerId, email: g.email, since: g.at, until: g.until ?? null, active: this.active(g),
        watched: p?.watched ?? 0, total: p?.total ?? 0, percent: p?.percent ?? 0, lastWatched: p?.lastAt ?? null,
        certificate: cert ? { code: cert.code, name: cert.name, issuedAt: cert.issuedAt } : null,
      };
    }));
    students.sort((a, b) => Number(b.active) - Number(a.active) || b.percent - a.percent || String(a.email).localeCompare(String(b.email)));
    const reviews = r.reviews.filter((x) => x.courseId === courseId).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    const doc = this.d.admin.courseDoc(courseId) ?? {};
    return {
      course: {
        id: c.id, title: this.title(c.id, lang), batch: doc.batch || null, published: doc.published === true, batchStart: doc.batchStart ?? null,
        seats: await this.d.orders.seats(courseId), certificate: this.d.admin.certificateRule(courseId) ?? 'watch', videos: students[0]?.total ?? null,
      },
      students,
      // Who is waiting and since when; the payment itself is checked by an admin.
      waiting: r.orders.filter((o) => o.courseId === courseId && o.status === 'pending').map((o) => ({ email: o.email, at: o.createdAt })),
      rating: this.rating(reviews),
      reviews: reviews.slice(0, 100).map((x) => ({ stars: x.stars, name: x.name, about: x.about || null, text: x.hidden ? '' : x.text, hidden: x.hidden === true, at: x.updatedAt })),
      certificates: certs.map((x) => ({ code: x.code, name: x.name, email: x.email, issuedAt: x.issuedAt, by: x.issuedBy === 'auto' ? 'auto' : x.issuedBy })),
    };
  }

  /** The instructor issues a certificate to one of the course's students (e.g. after the final exam). */
  async issueCertificate(staff: Staff, courseId: string, body: Json) {
    this.check(staff, courseId);
    if ((this.d.admin.certificateRule(courseId) ?? 'watch') === 'off') throw new AppError('bad_input', 400, 'This course does not give certificates (Admin → Courses).', undefined, 'এই কোর্সে সার্টিফিকেট নেই।');
    const email = String(body.email ?? '').trim().toLowerCase();
    const grant = this.d.admin.withBonusStudents((await this.d.store.listDocs('grant')).map((g) => g.data)).find((g) => g.courseId === courseId && String(g.email).toLowerCase() === email);
    if (!grant) throw new AppError('bad_input', 400, 'Only students of this course can get its certificate.', undefined, 'শুধু এই কোর্সের শিক্ষার্থীরাই সার্টিফিকেট পেতে পারে।');
    return this.d.certificates.issue(staff.email, { courseId, email, name: body.name, note: body.note }, async () => grant.learnerId);
  }

  /** What wants the instructor's attention, across their classes and courses. */
  async attention(staff: Staff, lang: Lang = 'en') {
    const fromClasses = await this.d.classes.attention(staff, lang);
    const courses = this.taught(staff);
    const ids = new Set(courses.map((c) => c.id));
    const now = this.now().getTime();
    const out: Json = { ...fromClasses, courses: courses.length, reviews: [], certificates: [], waiting: [] };
    if (!ids.size) return out;
    const r = await this.rows();
    out.reviews = r.reviews.filter((x) => ids.has(x.courseId) && (now - Date.parse(x.updatedAt) < NEW_REVIEW_DAYS * DAY))
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, 8)
      .map((x) => ({ courseId: x.courseId, course: this.title(x.courseId, lang), stars: x.stars, name: x.name, text: x.hidden ? '' : String(x.text ?? '').slice(0, 160), at: x.updatedAt, low: x.stars <= LOW_STARS }));
    out.waiting = courses.map((c) => ({ courseId: c.id, course: this.title(c.id, lang), count: r.orders.filter((o) => o.courseId === c.id && o.status === 'pending').length })).filter((x) => x.count);
    // On "manual" courses, students who watched every video and have no certificate yet.
    for (const c of courses.filter((x) => this.d.admin.certificateRule(x.id) === 'manual')) {
      const grants = r.grants.filter((g) => g.courseId === c.id && this.active(g));
      const has = (g: Json) => r.certs.some((x) => x.courseId === c.id && x.status === 'valid' && (x.learnerId === g.learnerId || x.email === String(g.email).toLowerCase()));
      let ready = 0;
      for (const g of grants.filter((g) => !has(g))) {
        const p = (await this.d.watch.progressAll(g.learnerId, [c.id]))[c.id];
        if (p && p.total && p.watched >= p.total) ready++;
      }
      if (ready) out.certificates.push({ courseId: c.id, course: this.title(c.id, lang), count: ready });
    }
    return out;
  }
}
