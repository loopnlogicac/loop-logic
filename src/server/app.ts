// HTTP layer: routing, JSON, identity, errors and static files. node:http only.

import { Download } from './download.ts';
import type { CertificateService } from '../app/certificates.ts';
import type { InterviewService, InterviewAccess } from '../app/interview.ts';
import type { AlertService } from '../app/alerts.ts';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import type { RunnerService } from '../app/runner.ts';
import { SearchService } from '../app/search.ts';
import { ADMIN_PATH, injectHead, pageMeta, robotsTxt, siteBase, sitemapXml } from './seo.ts';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { timingSafeEqual } from 'node:crypto';
import { AppError, type LearningService } from '../app/service.ts';
import type { StudyPlanService } from '../app/study-plan.ts';
import type { ReadingService } from '../reading/service.ts';
import type { NoteService } from '../app/notes.ts';
import { type InstructorService, seedDemoData } from '../app/instructor.ts';
import type { LearnerService } from '../app/learner.ts';
import type { WatchService } from '../app/watch.ts';
import type { VideoExtrasService } from '../app/video-extras.ts';
import { chatPage } from '../app/ask-context.ts';
import type { AdaptiveQuizService } from '../app/adaptive-quiz.ts';
import { tutorialSubject, type TutorialStyleService } from '../app/tutorial-style.ts';
import { trustedSources } from '../app/sources.ts';
import { viewerCode, type DeviceGuard } from '../app/devices.ts';
import type { LabService } from '../app/labs.ts';
import type { TutorialService } from '../app/tutorials.ts';
import type { MasteryService } from '../app/mastery.ts';
import type { KnowledgeService } from '../learner/knowledge-service.ts';
import type { ConsentService } from '../app/consent.ts';
import type { PilotService } from '../app/pilot.ts';
import { PersonalizationDemo } from '../app/personalization-demo.ts';
import type { AdminService } from '../app/admin.ts';
import type { YoutubeSync } from '../app/youtube-sync.ts';
import type { QuestionBankService } from '../app/question-bank.ts';
import type { ProjectLabService, ProjectLabAccess } from '../app/project-lab.ts';
import { SUBMIT_MAX_BODY } from '../app/uploads.ts';
import type { VirtualOfficeService } from '../app/virtual-office.ts';
import { getScenario } from '../content/virtual-office.ts';
import type { ClassService, Staff } from '../app/classes.ts';
import type { OrderService } from '../app/orders.ts';
import type { ReviewService } from '../app/reviews.ts';
import type { ReferralService } from '../app/referrals.ts';
import type { JudgeService } from '../app/judge.ts';
import type { ContestService } from '../app/contests.ts';
import type { HomeService } from '../app/home.ts';
import type { TeachingService } from '../app/teaching.ts';
import type { ReportService } from '../app/reports.ts';
import { StaleStateError, type Store } from '../store/store.ts';
import { AuthError, clearAnonCookie, type Authenticator } from './auth.ts';
import { LESSONS } from '../content/lessons.ts';
import { allCourses, everyCourse, getCourse } from '../content/courses.ts';
import type { NoticeService } from '../app/notices.ts';

const MAX_BODY_BYTES = 16 * 1024;

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mjs': 'text/javascript; charset=utf-8',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
};

export interface AppDeps {
  learning: LearningService;
  reading: ReadingService;
  instructor: InstructorService;
  learner: LearnerService;
  labs: LabService;
  watch: WatchService;
  notes?: NoteService;
  extras: VideoExtrasService;
  adaptiveQuiz?: AdaptiveQuizService;
  tutorials: TutorialService;
  mastery?: MasteryService;
  /** Learner model: Bayesian Knowledge Tracing over the concept graph. */
  knowledge?: KnowledgeService;
  /** Online learning pilot (pilot/README.md, online mode). */
  pilot?: PilotService;
  /** Share strict rate limits across instances through store.incr (needs migration 005). */
  sharedLimits?: boolean;
  /** Age band and guardian consent: learners under 18 are profiled only with a guardian's consent. */
  consent?: ConsentService;
  admin?: AdminService;
  /** Live YouTube numbers and course playlists (optional; the snapshot is used without it). */
  youtube?: YoutubeSync;
  classes?: ClassService;
  questionBank?: QuestionBankService;
  projectLab?: ProjectLabService;
  virtualOffice?: VirtualOfficeService;
  certificates?: CertificateService;
  interview?: InterviewService;
  alerts?: AlertService;
  tutorialStyle?: TutorialStyleService;
  devices?: DeviceGuard;
  orders?: OrderService;
  /** Course reviews and ratings by the course's own students. */
  reviews?: ReviewService;
  /** Invite codes: a friend's discount, and a gift code for the student who invited them. */
  referrals?: ReferralService;
  /** Practice problems graded by hidden tests, the leaderboard, and contests. */
  judge?: JudgeService;
  contests?: ContestService;
  /** The top of the student dashboard, gathered in one call. */
  home?: HomeService;
  /** Instructor panel: the Premium courses an instructor teaches, and "needs attention". */
  teaching?: TeachingService;
  reports?: ReportService;
  runner?: RunnerService;
  search?: SearchService;
  studyPlan?: StudyPlanService;
  store?: Store;
  notices?: NoticeService;
  auth: Authenticator;
  /** content-kit/tools/lab-model.mjs, served to the browser as /lab-model.js */
  labModelFile: string;
  publicDir: string;
  /** Changes on every deploy; scripts and styles are served under /v/<build>/ so browsers and CDNs never keep an old copy. */
  build?: string;
  config: {
    supabaseUrl: string | null;
    supabaseAnonKey: string | null;
    aiDescription: string;
    liveSearch: boolean;
    storeKind: string;
    instructorKey: string | null;
    /** Proxies in front of the server that add to x-forwarded-for (Render: 1). Default 1. */
    trustedProxyHops?: number;
    /** True only when every request comes through Cloudflare. */
    trustCloudflare?: boolean;
    /** Admin requests need a two-step (MFA) sign-in. */
    adminRequireMfa?: boolean;
    /** No instructor key on a public deploy: editing course content is refused. */
    editLocked: boolean;
    allowSeed: boolean;
    /** Ask AI answers per learner per day on the free plan. */
    freeDailyAi?: number;
    /** Public address for links in the sitemap and share previews, e.g. https://loopnlogic.com */
    siteUrl?: string | null;
  };
}

type Ctx = { req: IncomingMessage; params: Record<string, string>; query: URLSearchParams; body: any; learnerId: string; email: string | null; anonId?: string; signedIn?: boolean; headers: Record<string, string>; staff?: Staff; ip: string };
type Handler = (ctx: Ctx) => unknown;
interface Route {
  method: string;
  pattern: RegExp;
  keys: string[];
  handler: Handler;
  /** instructor / editor = a signed-in instructor or admin (or the INSTRUCTOR_KEY, if one is set). admin = signed in and an admin. */
  auth: 'learner' | 'instructor' | 'editor' | 'admin' | 'staff' | 'none';
  maxBody?: number;
}

/** The visitor's IP: Cloudflare's header first, then the first X-Forwarded-For hop, then the socket. */
/**
 * The visitor's IP, for rate limits and the guest AI allowance.
 * Headers a visitor sends can be faked, so only addresses added by our own proxies count:
 * - behind Cloudflare (trustCloudflare), Cloudflare's cf-connecting-ip;
 * - otherwise the x-forwarded-for entry added by the nearest trusted proxy (`hops` from the right;
 *   Render's proxy appends the real address, so anything a visitor puts before it is ignored);
 * - with no trusted proxy (hops 0), the socket address.
 */
export function clientIp(req: IncomingMessage, opts: { hops?: number; trustCloudflare?: boolean } = {}): string {
  const hops = Math.max(0, Math.floor(opts.hops ?? 1));
  if (opts.trustCloudflare) {
    const cf = String(req.headers['cf-connecting-ip'] ?? '').trim();
    if (cf) return cf.slice(0, 64);
  }
  if (hops > 0) {
    const list = String(req.headers['x-forwarded-for'] ?? '').split(',').map((x) => x.trim()).filter(Boolean);
    const ip = list[list.length - hops];
    if (ip) return ip.slice(0, 64);
  }
  return (req.socket?.remoteAddress ?? 'unknown').slice(0, 64);
}

/** Fixed-window request limits per IP, in memory (enough for one server). */
export class RateLimiter {
  private hits = new Map<string, { start: number; n: number; until: number }>();
  private readonly now: () => number;
  constructor(now: () => number = Date.now) { this.now = now; }
  /** True when this request is allowed. */
  take(key: string, limit: number, windowMs: number): boolean {
    const t = this.now();
    const h = this.hits.get(key);
    if (!h || t >= h.until) {
      if (this.hits.size > 50_000) this.prune(t);
      this.hits.set(key, { start: t, n: 1, until: t + windowMs });
      return true;
    }
    h.n += 1;
    return h.n <= limit;
  }
  /** True when `key` has already used up `limit` in its current window (does not count as a request). */
  blocked(key: string, limit: number): boolean {
    const h = this.hits.get(key);
    return Boolean(h && this.now() < h.until && h.n >= limit);
  }
  /** Memory guard: drop finished windows first; only if that is not enough, start over. */
  private prune(t: number) {
    for (const [k, h] of this.hits) if (t >= h.until) this.hits.delete(k);
    if (this.hits.size > 50_000) this.hits.clear();
  }
  get size() { return this.hits.size; }
}

/** Stricter limits for endpoints that guess codes, take payments, send AI requests or collect emails. */
/** Wrong instructor keys allowed per IP in 15 minutes. */
const KEY_ATTEMPTS = 10;

const STRICT_LIMITS: [RegExp, number, number][] = [
  [/^\/api\/coupons\/check$/, 20, 10 * 60_000],
  [/^\/api\/buy\//, 20, 10 * 60_000],
  [/^\/api\/courses\/[^/]+\/reviews/, 12, 10 * 60_000],
  [/^\/api\/problems\/[^/]+\/(run|submit)$/, 40, 10 * 60_000],
  [/^\/api\/judge\/handle$/, 10, 10 * 60_000],
  [/^\/api\/instructor\/problems/, 30, 10 * 60_000],
  [/^\/api\/classes\/join$/, 20, 10 * 60_000],
  [/^\/api\/waitlist/, 10, 10 * 60_000],
  [/^\/api\/(ask|selection-help)$|\/simpler$/, 60, 10 * 60_000],
  [/^\/api\/project-lab\/[^/]+\/submit$/, 12, 10 * 60_000],
  [/^\/api\/office\/[^/]+\/(messages|clowd)$/, 90, 10 * 60_000],
  [/^\/api\/certificates\/claim$/, 10, 10 * 60_000],
  [/^\/api\/interview\/(check|mock)$/, 150, 10 * 60_000],
  [/^\/api\/admin\/alerts\/test$/, 5, 10 * 60_000],
  [/^\/api\/consent\/(guardian|link)/, 20, 10 * 60_000],
  [/^\/api\/pilot\/(enroll|pre|post)$/, 20, 10 * 60_000],
];

function route(method: string, path: string, handler: Handler, auth: Route['auth'] = 'learner', maxBody?: number): Route {
  const keys: string[] = [];
  const pattern = new RegExp('^' + path.replace(/:(\w+)/g, (_, k: string) => (keys.push(k), '([^/]+)')) + '$');
  return { method, pattern, keys, handler, auth, maxBody };
}

async function readJson(req: IncomingMessage, limit = MAX_BODY_BYTES): Promise<any> {
  if (req.method === 'GET' || req.method === 'HEAD') return {};
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > limit) throw new AppError('payload_too_large', 413, 'Request body is too large.');
    chunks.push(chunk as Buffer);
  }
  if (size === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new AppError('bad_json', 400, 'Request body must be JSON.');
  }
}

function send(res: ServerResponse, status: number, data: unknown, headers: Record<string, string> = {}) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers });
  res.end(JSON.stringify(data));
}

function sameSecret(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function buildRoutes(d: AppDeps): Route[] {
  const { learning, reading, instructor, learner, labs, watch, extras, tutorials } = d;
  const lang = (v: unknown) => (v === 'bn' ? 'bn' : 'en');
  const bank = () => { if (!d.questionBank) throw new AppError('unavailable', 503, 'Question bank is unavailable.'); return d.questionBank; };
  /** Who is asking the AI: signed-in learners keep their allowance across devices; guests also share one per network. */
  const aiClient = (ctx: Ctx) => ({ ip: ctx.ip, signedIn: Boolean(ctx.signedIn) || d.auth.mode === 'supabase' });
  const style = () => { if (!d.tutorialStyle) throw new AppError('unavailable', 503, 'Reading styles are unavailable.'); return d.tutorialStyle; };
  /** Virtual Office: an unknown scenario is a 404 before anything else. */
  const vo = (ctx: Ctx) => {
    if (!getScenario(ctx.params.scenario ?? '')) throw new AppError('not_found', 404, 'No such office scenario.', undefined, 'এমন কোনো অফিস সিনারিও নেই।');
    if (!d.virtualOffice) throw new AppError('unavailable', 503, 'The Virtual Office is unavailable.', undefined, 'ভার্চুয়াল অফিস এখন পাওয়া যাচ্ছে না।');
    return d.virtualOffice;
  };
  const lab = () => { if (!d.projectLab) throw new AppError('unavailable', 503, 'Project Lab is unavailable.', undefined, 'প্রজেক্ট ল্যাব এখন পাওয়া যাচ্ছে না।'); return d.projectLab; };
  /** Premium Project Lab projects: open to staff, and to students who own a course that includes Project Lab. */
  const labAccess = async (ctx: Ctx): Promise<ProjectLabAccess> => {
    const isIn = Boolean(ctx.signedIn) || d.auth.mode === 'supabase';
    const courses = d.admin?.projectLabCourses() ?? [];
    const role = isIn && d.admin ? d.admin.roleOf(ctx.email) : 'learner';
    let unlocked = role === 'admin' || role === 'instructor';
    if (!unlocked && isIn && d.admin) unlocked = await d.admin.opensFor(ctx.learnerId, 'includesOffice');
    return { unlocked, course: courses[0] ?? null };
  };
  const certs = () => { if (!d.certificates) throw new AppError('unavailable', 503, 'Certificates are unavailable.'); return d.certificates; };
  const interview = () => { if (!d.interview) throw new AppError('unavailable', 503, 'Interview practice is unavailable.'); return d.interview; };
  /** The full interview bank: staff, and students who own a premium course that includes it. */
  const interviewAccess = async (ctx: Ctx): Promise<InterviewAccess> => {
    const isIn = Boolean(ctx.signedIn) || d.auth.mode === 'supabase';
    const courses = d.admin?.interviewCourses() ?? [];
    const role = isIn && d.admin ? d.admin.roleOf(ctx.email) : 'learner';
    let full = role === 'admin' || role === 'instructor';
    if (!full && isIn && d.admin) full = await d.admin.opensFor(ctx.learnerId, 'includesInterview');
    return { full, unlock: courses[0] ?? null };
  };
  /** A course that is off sale opens only for staff and for students who have it or whose payment is being checked. */
  const openCourse = async (ctx: Ctx) => {
    const c = getCourse(ctx.params.id ?? '');
    if (!c?.unlisted || c.pass) return;
    if (Boolean(ctx.signedIn) || d.auth.mode === 'supabase') {
      const role = d.admin?.roleOf(ctx.email);
      if (role === 'admin' || role === 'instructor' || await d.admin?.hasAccess(ctx.learnerId, c.id) || await d.orders?.isPending(ctx.learnerId, c.id)) return;
    }
    throw new AppError('not_found', 404, 'Course not found');
  };
  const startedAt = Date.now();
  const search = d.search ?? (d.search = new SearchService(tutorials, d.admin));
  const demo = new PersonalizationDemo(d.knowledge ?? null);
  const pilot = () => {
    if (!d.pilot) throw new AppError('unavailable', 503, 'The study is not running on this server.');
    return d.pilot;
  };
  const consent = () => {
    if (!d.consent) throw new AppError('unavailable', 503, 'Consent settings are unavailable on this server.');
    return d.consent;
  };
  const mastery = () => {
    if (!d.mastery) throw new AppError('unavailable', 503, 'Mastery checks are unavailable.');
    return d.mastery;
  };
  const cls = () => {
    if (!d.classes) throw new AppError('unavailable', 503, 'Classes are not available on this server.');
    return d.classes;
  };
  const teaching = () => {
    if (!d.teaching) throw new AppError('unavailable', 503, 'Teaching tools are not available on this server.');
    return d.teaching;
  };
  const reports = () => {
    if (!d.reports) throw new AppError('unavailable', 503, 'Reports are unavailable.');
    return d.reports;
  };
  const ord = () => {
    if (!d.orders) throw new AppError('unavailable', 503, 'Buying is not available on this server.');
    return d.orders;
  };
  const adm = () => {
    if (!d.admin) throw new AppError('unavailable', 503, 'The admin site is not available on this server.');
    return d.admin;
  };
  const rev = () => {
    if (!d.reviews) throw new AppError('unavailable', 503, 'Reviews are not available on this server.');
    return d.reviews;
  };
  const refs = () => {
    if (!d.referrals) throw new AppError('unavailable', 503, 'Invite codes are not available on this server.');
    return d.referrals;
  };
  const judge = () => {
    if (!d.judge) throw new AppError('unavailable', 503, 'Practice problems are not available on this server.');
    return d.judge;
  };
  const contests = () => {
    if (!d.contests) throw new AppError('unavailable', 503, 'Contests are not available on this server.');
    return d.contests;
  };
  const isIn = (ctx: Ctx) => Boolean(ctx.signedIn) || d.auth.mode === 'supabase';
  /** Seats left (Premium courses with a batch limit) and the students' rating, added to course cards. */
  const withStats = async <T extends { id: string; access: string }>(courses: T[]) => {
    const [seats, ratings] = await Promise.all([
      d.orders ? d.orders.seatMap(courses.filter((c) => c.access === 'paid').map((c) => c.id)) : Promise.resolve({} as Record<string, { total: number; left: number }>),
      d.reviews ? d.reviews.summaries() : Promise.resolve({} as Record<string, { avg: number | null; count: number }>),
    ]);
    return courses.map((c) => ({ ...c, seats: seats[c.id] ?? null, rating: ratings[c.id] ?? null }));
  };
  const notesFor = (ctx: Ctx) => {
    if (!ctx.signedIn && d.auth.mode !== 'supabase') throw new AppError('unauthenticated', 401, lang(ctx.query.get('lang')) === 'bn' ? 'সেভ করতে সাইন ইন করো।' : 'Sign in to save.');
    if (!d.notes) throw new AppError('unavailable', 503, 'Saved items are unavailable.');
    return d.notes;
  };
  return [
    route('GET', '/api/my-notes', (ctx) => notesFor(ctx).list(ctx.learnerId, lang(ctx.query.get('lang'))), 'learner'),
    route('GET', '/api/my-notes/:key', (ctx) => notesFor(ctx).get(ctx.learnerId, ctx.params.key!, lang(ctx.query.get('lang'))), 'learner'),
    route('PUT', '/api/my-notes/:key', (ctx) => notesFor(ctx).put(ctx.learnerId, ctx.params.key!, ctx.body ?? {}, lang(ctx.query.get('lang'))), 'learner'),
    route('DELETE', '/api/my-notes/:key', (ctx) => notesFor(ctx).delete(ctx.learnerId, ctx.params.key!, lang(ctx.query.get('lang'))), 'learner'),
    route('GET', '/api/health', () => ({ ok: true, service: 'loop-logic' }), 'none'),
    route('GET', '/api/config', () => ({
      authMode: d.auth.mode,
      supabaseUrl: d.auth.mode !== 'anonymous' ? d.config.supabaseUrl : null,
      supabaseAnonKey: d.auth.mode !== 'anonymous' ? d.config.supabaseAnonKey : null, // public by design
      ai: d.config.aiDescription,
      liveSearch: d.config.liveSearch,
      store: d.config.storeKind,
      instructorKeyRequired: Boolean(d.config.instructorKey),
      editing: d.config.instructorKey ? 'key' : 'locked', // otherwise only signed-in staff can edit
      freeDailyAi: d.config.freeDailyAi ?? 10,
      runner: d.runner ? d.runner.status() : { enabled: false, languages: [] },
      lessons: LESSONS.map((l) => ({ id: l.id, subject: l.subject, title: l.title, summary: l.summary })),
    }), 'none'),
    // health check for uptime monitors (UptimeRobot, Better Stack): 200 when the server and its store answer
    route('GET', '/api/health', async () => {
      if (d.store) {
        const ok = await Promise.race([d.store.getDoc('site', 'settings').then(() => true, () => false), new Promise<boolean>((r) => setTimeout(() => r(false), 4000).unref?.())]);
        if (!ok) throw new AppError('unhealthy', 503, 'The data store is not answering.');
      }
      return { ok: true, uptimeSeconds: Math.round((Date.now() - startedAt) / 1000), store: d.config.storeKind ?? 'memory', time: new Date().toISOString() };
    }, 'none'),

    // certificates
    route('GET', '/api/certificates/mine', ({ learnerId, email, signedIn, query }) => certs().mine(learnerId, email, Boolean(signedIn) || d.auth.mode === 'supabase', lang(query.get('lang')))),
    route('GET', '/api/certificates/status/:course', ({ params, learnerId, email, signedIn, query }) => certs().status(learnerId, Boolean(signedIn) || d.auth.mode === 'supabase', params.course!, lang(query.get('lang')), email)),
    route('POST', '/api/certificates/claim', async ({ body, learnerId, email, signedIn }) => {
      const c = await certs().claim(learnerId, email, Boolean(signedIn) || d.auth.mode === 'supabase', String(body.courseId ?? ''), body.name, lang(body.lang));
      return c;
    }),
    route('GET', '/api/certificates/verify/:code', ({ params, query }) => certs().verify(params.code, lang(query.get('lang'))), 'none'),
    route('GET', '/api/admin/certificates', () => certs().adminList(), 'admin'),
    route('POST', '/api/admin/certificates', async ({ body, email }) => {
      const c = await certs().issue(email!, body, (e) => adm().learnerIdForEmail(e));
      await adm().logAudit(email!, 'certificate.issue', c.code, { courseId: c.courseId, to: c.email });
      return c;
    }, 'admin'),
    route('POST', '/api/admin/certificates/:code/revoke', async ({ params, body, email }) => {
      const c = await certs().revoke(email!, params.code!, body.reason);
      await adm().logAudit(email!, 'certificate.revoke', c.code, { reason: (c as { revokedReason?: string }).revokedReason ?? null });
      return c;
    }, 'admin'),

    // ML interview and exam practice
    route('GET', '/api/interview', async (ctx) => interview().list(ctx.learnerId, lang(ctx.query.get('lang')), await interviewAccess(ctx))),
    route('POST', '/api/interview/check', async (ctx) => interview().check(ctx.learnerId, ctx.body.id, ctx.body.choice, lang(ctx.body.lang), await interviewAccess(ctx))),
    route('POST', '/api/interview/mock', async (ctx) => interview().mock(ctx.learnerId, ctx.body, lang(ctx.body.lang), await interviewAccess(ctx))),
    route('GET', '/api/interview/answer/:id', async (ctx) => interview().answer(ctx.learnerId, ctx.params.id!, lang(ctx.query.get('lang')), await interviewAccess(ctx))),

    // alerts (admin)
    route('GET', '/api/admin/alerts', () => ({ channels: d.alerts?.channels ?? { telegram: false, webhook: false }, enabled: d.alerts?.enabled ?? false, errors24h: d.alerts?.errorsLast24h() ?? 0 }), 'admin'),
    route('POST', '/api/admin/alerts/test', async ({ email }) => {
      if (!d.alerts?.enabled) throw new AppError('alerts_off', 400, 'Alerts are off. Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID (or ALERT_WEBHOOK_URL) on the server first.');
      const ok = await d.alerts.send(`✅ Test alert sent by ${email}. Alerts are working.`);
      if (!ok) throw new AppError('alert_failed', 502, 'The alert could not be delivered. Check the bot token, chat id or webhook address.');
      return { ok: true };
    }, 'admin'),

    route('GET', '/api/me', async ({ learnerId, email, signedIn }) => {
      const isIn = Boolean(signedIn) || d.auth.mode === 'supabase';
      if (isIn && d.admin) await d.admin.touchMember(learnerId, email);
      const role = isIn && d.admin ? d.admin.roleOf(email) : 'learner';
      // The admin site's address goes to admins only, so no public file or page names it.
      return { learnerId, email, signedIn: isIn, role, ...(role === 'admin' ? { adminUrl: ADMIN_PATH } : {}) };
    }),
    route('POST', '/api/auth/claim', async ({ req, learnerId, anonId, signedIn, headers }) => {
      if (!signedIn || !anonId || anonId === learnerId || !d.store) return { moved: 0 };
      const moved = await d.store.claimLearner(anonId, learnerId);
      headers['set-cookie'] = clearAnonCookie(req);
      return { moved };
    }),

    // catalog, dashboard, profile
    route('GET', '/api/courses', async ({ query }) => { const cat = learner.catalog(lang(query.get('lang'))); return { ...cat, courses: await withStats(cat.courses) }; }, 'none'),
    route('GET', '/api/courses/:id/instructor-photo', ({ params }) => {
      const p = d.admin?.instructorPhoto(params.id!);
      if (!p) throw new AppError('not_found', 404, 'No photo.');
      return new Download(p.body, p.mime, 'instructor', { inline: true, cacheSeconds: 86_400 }); // the URL changes with the photo
    }),
    route('GET', '/api/courses/:id', async (ctx) => { await openCourse(ctx); const { params, query, learnerId } = ctx; return (await withStats([await learner.course(params.id!, learnerId, lang(query.get('lang')))]))[0]; }),
    // reviews: anyone can read them; only the course's students can write one
    route('GET', '/api/courses/:id/reviews', ({ params, query, learnerId, signedIn }) => rev().forCourse(params.id!, learnerId, Boolean(signedIn) || d.auth.mode === 'supabase', Number(query.get('page')) || 0)),
    route('PUT', '/api/courses/:id/reviews/mine', ({ params, body, learnerId, email, signedIn }) => rev().save(params.id!, learnerId, email, Boolean(signedIn) || d.auth.mode === 'supabase', body ?? {})),
    route('DELETE', '/api/courses/:id/reviews/mine', ({ params, learnerId, signedIn }) => rev().remove(params.id!, learnerId, Boolean(signedIn) || d.auth.mode === 'supabase')),
    route('GET', '/api/study-plan', ({ learnerId, query }) => {
      if (!d.studyPlan) throw new AppError('unavailable', 503, 'Study plans are unavailable.');
      const track = query.get('track'), topic = query.get('topic');
      if (Boolean(track) !== Boolean(topic)) throw new AppError('bad_input', 400, 'Provide both track and topic.');
      return d.studyPlan.plan(learnerId, lang(query.get('lang')), track && topic ? { track, topic } : undefined);
    }, 'learner'),
    route('GET', '/api/dashboard', ({ query, learnerId }) => learner.dashboard(learnerId, lang(query.get('lang')))),
    route('GET', '/api/dashboard/home', (ctx) => {
      if (!d.home) throw new AppError('unavailable', 503, 'The dashboard summary is not available on this server.');
      return d.home.summary(ctx.learnerId, Boolean(ctx.signedIn) || d.auth.mode === 'supabase', lang(ctx.query.get('lang')));
    }),
    route('GET', '/api/profile', ({ query, learnerId }) => learner.profileView(learnerId, lang(query.get('lang')))),
    route('GET', '/api/profile/export', async ({ learnerId }) => ({ ...(await learner.exportData(learnerId)), consent: d.consent ? await d.consent.export(learnerId) : null })),
    // age band and guardian consent (learner side; the guardian side needs no account, only the one-time link)
    // online learning pilot (codes only in the export)
    route('GET', '/api/pilot', ({ learnerId, query }) => pilot().state(learnerId, lang(query.get('lang'))), 'learner'),
    route('POST', '/api/pilot/enroll', (ctx) => pilot().enroll(ctx.learnerId, isIn(ctx), ctx.body ?? {}, lang(ctx.body?.lang)), 'learner'),
    route('POST', '/api/pilot/pre', ({ learnerId, body }) => pilot().submitPre(learnerId, body.answers, lang(body.lang)), 'learner'),
    route('POST', '/api/pilot/post', ({ learnerId, body }) => pilot().submitPost(learnerId, body.answers, lang(body.lang)), 'learner'),
    // personalization demo (/congress.html): no account, nothing stored, no AI call
    route('GET', '/api/congress', ({ query }) => demo.open(lang(query.get('lang'))), 'none'),
    route('POST', '/api/congress/try', ({ body }) => demo.try(body?.events, lang(body?.lang)), 'none'),
    route('POST', '/api/pilot/withdraw', ({ learnerId, body }) => pilot().withdraw(learnerId, lang(body.lang)), 'learner'),
    route('GET', '/api/admin/pilot.csv', async () => new Download(await pilot().exportCsv(), 'text/csv; charset=utf-8', 'pilot-results.csv'), 'admin'),
    route('GET', '/api/consent', ({ learnerId }) => consent().status(learnerId), 'learner'),
    route('POST', '/api/consent/age', ({ learnerId, body }) => consent().setAgeBand(learnerId, body.ageBand), 'learner'),
    route('POST', '/api/consent/link', ({ learnerId }) => consent().createLink(learnerId), 'learner'),
    route('POST', '/api/consent/withdraw', ({ learnerId }) => consent().withdraw(learnerId), 'learner'),
    route('POST', '/api/consent/guardian/view', ({ body }) => consent().linkView(body.token, lang(body.lang)), 'none'),
    route('POST', '/api/consent/guardian/give', ({ body }) => consent().give(body.token, body), 'none'),
    route('POST', '/api/consent/guardian/withdraw', ({ body }) => consent().withdrawByToken(body.token), 'none'),
    route('POST', '/api/profile/reset', ({ body, learnerId }) => learner.reset(learnerId, body.scope)),

    // video courses (YouTube playlists played in the site)
    route('GET', '/api/courses/:id/videos', async (ctx) => {
      await openCourse(ctx);
      const { req, params, query, learnerId, email, signedIn } = ctx;
      const role = (Boolean(signedIn) || d.auth.mode === 'supabase') && email && d.admin ? d.admin.roleOf(email) : 'learner';
      return watch.view(params.id!, learnerId, lang(query.get('lang')), query.get('v'), { email, deviceId: req.headers['x-device'], userAgent: String(req.headers['user-agent'] ?? ''), staff: role === 'admin' || role === 'instructor' });
    }),
    route('POST', '/api/courses/:id/videos/:vid/quiz', ({ params, body, learnerId }) => watch.quiz(params.id!, params.vid!, learnerId, body.answers)),
    route('GET', '/api/videos/:vid/extras', ({ params }) => extras.forEditor(params.vid!), 'editor'),
    route('POST', '/api/videos/:vid/extras', ({ params, body }) => extras.save(params.vid!, body), 'editor', 1024 * 1024),
    route('GET', '/api/instructor/video-extras', () => extras.exportAll(), 'editor'),
    route('POST', '/api/courses/:id/videos/watched', ({ params, body, learnerId }) => watch.mark(params.id!, learnerId, { videoId: body.videoId, watched: body.watched })),

    // tutorials (content-kit packages)
    route('GET', '/api/learn', ({ query }) => tutorials.list(lang(query.get('lang'))), 'none'),
    // site-wide search (topics, labs, courses, videos, posts); suggest=1 gives the best few for the top-bar box
    route('GET', '/api/search', ({ query }) => search.search(String(query.get('q') ?? ''), lang(query.get('lang')), { limit: query.get('suggest') ? 8 : undefined }), 'none'),
    // run code in an outside sandbox (unchanged examples answer from their verified output)
    route('POST', '/api/run', ({ body, learnerId, signedIn }) => {
      if (!d.runner) throw new AppError('runner_off', 503, 'Running code is not available on this server.');
      return d.runner.run(body ?? {}, { learnerId, signedIn: Boolean(signedIn) || d.auth.mode === 'supabase' });
    }, 'learner', 64 * 1024),
    route('GET', '/api/learn-search', ({ query }) => tutorials.search(String(query.get('q') ?? '').slice(0, 120), lang(query.get('lang'))), 'none'),
    route('POST', '/api/waitlist', async ({ body, learnerId }) => {
      const email = String(body.email ?? '').trim().toLowerCase();
      const L = lang(body.lang);
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) throw new AppError('bad_email', 400, L === 'bn' ? 'সঠিক ইমেইল ঠিকানা লেখো।' : 'Enter a valid email address.');
      if (!d.store) throw new AppError('unavailable', 503, 'The waitlist is not available right now.');
      const added = await d.store.addWaitlist({ email, plan: body.plan === 'live' ? 'live' : 'pro', lang: L, learnerId: learnerId || null, createdAt: new Date().toISOString() });
      return { ok: true, already: !added };
    }),
    route('GET', '/api/my-mastery', ({ learnerId, query }) => mastery().learner(learnerId, lang(query.get('lang'))), 'learner'),
    route('GET', '/api/admin/mastery', () => mastery().overall(), 'admin'),
    route('GET', '/api/my-learner-model', ({ learnerId, query }) => {
      if (!d.knowledge) throw new AppError('unavailable', 503, 'The learner model is unavailable.');
      const track = String(query.get('track') ?? '').slice(0, 60) || undefined;
      return d.knowledge.overview(learnerId, lang(query.get('lang')), track);
    }, 'learner'),
    route('GET', '/api/learn/:track/:topic/checks', ({ learnerId, params, query }) => mastery().get(learnerId, params.track!, params.topic!, lang(query.get('lang'))), 'learner'),
    route('POST', '/api/learn/:track/:topic/checks/:phase', ({ learnerId, params, body }) => mastery().start(learnerId, params.track!, params.topic!, params.phase!, lang(body.lang)), 'learner'),
    route('POST', '/api/learn/:track/:topic/checks/:phase/submit', ({ learnerId, params, body }) => mastery().submit(learnerId, params.track!, params.topic!, params.phase!, body.answers, lang(body.lang)), 'learner'),
    route('GET', '/api/learn/:track', ({ params, query }) => tutorials.track(params.track!, lang(query.get('lang'))), 'none'),
    route('GET', '/api/learn/:track/:topic', ({ params, query }) => tutorials.topic(params.track!, params.topic!, lang(query.get('lang'))), 'none'),
    route('POST', '/api/learn/:track/:topic/adaptive', ({ learnerId, params, body }) => {
      if (!d.adaptiveQuiz) throw new AppError('unavailable', 503, 'Adaptive quizzes are unavailable.');
      return d.adaptiveQuiz.start(learnerId, params.track!, params.topic!, lang(body?.lang));
    }, 'learner'),
    route('POST', '/api/learn/:track/:topic/adaptive/answer', ({ learnerId, params, body }) => {
      if (!d.adaptiveQuiz) throw new AppError('unavailable', 503, 'Adaptive quizzes are unavailable.');
      return d.adaptiveQuiz.answer(learnerId, params.track!, params.topic!, body, lang(body?.lang));
    }, 'learner'),
    route('POST', '/api/learn/:track/:topic/quiz', async ({ params, body, learnerId }) => {
      const r = await tutorials.gradeQuiz(params.track!, params.topic!, learnerId, body.answers, lang(body.lang), body.review === true);
      // Tutorial quiz answers feed the reading profile, like quiz answers in lessons.
      const results = Object.values(r.results ?? {}) as { correct: boolean }[];
      if (results.length) await reading.addSignals(learnerId, [
        ...results.map((x) => ({ kind: 'quiz' as const, subject: tutorialSubject(params.track!), correct: x.correct })),
        // Every question right: the words this lesson teaches are not explained again in later lessons.
        ...(r.score === r.total ? tutorials.wordKeys(params.track!, params.topic!).map((key) => ({ kind: 'word' as const, key, state: 'known' as const })) : []),
      ]);
      return r;
    }),
    // reading help on tutorials: Bangla beside the English, and the words this learner looked up or knows
    route('GET', '/api/reading-help/:track', ({ params, learnerId }) => reading.readingHelp(learnerId, params.track!)),
    route('POST', '/api/reading-help/:track', async ({ params, body, learnerId }) => {
      const track = params.track!;
      const term = typeof body?.term === 'string' ? body.term.toLowerCase().slice(0, 80) : '';
      const signal = body?.type === 'bangla' ? { kind: 'bangla' as const }
        : body?.type === 'bangla_mode' && (body.value === 'off' || body.value === 'some' || body.value === 'more') ? { kind: 'bangla_mode' as const, value: body.value as 'off' | 'some' | 'more' }
          : body?.type === 'word' && (body.state === 'learning' || body.state === 'known') && tutorials.isWord(track, term) ? { kind: 'word' as const, key: `${track}:${term}`, state: body.state as 'learning' | 'known' }
            : null;
      if (!signal) throw new AppError('bad_input', 400, 'Unknown reading help action.');
      return reading.readingHelp(learnerId, track, await reading.addSignals(learnerId, [signal]));
    }),
    // reading style on tutorials, and the quick check before an explanation
    route('GET', '/api/learn/:track/:topic/style', ({ params, query, learnerId }) => style().suggestion(learnerId, params.track!, lang(query.get('lang')))),
    route('POST', '/api/learn/:track/:topic/simpler', (ctx) => style().simpler(ctx.learnerId, ctx.params.track!, ctx.params.topic!, String(ctx.body.section ?? '').slice(0, 120), lang(ctx.body.lang), aiClient(ctx))),
    route('GET', '/api/learn/:track/:topic/quick-check', ({ params, query, learnerId }) => style().quickCheck(learnerId, params.track!, params.topic!, lang(query.get('lang')))),
    route('POST', '/api/learn/:track/:topic/quick-check', ({ params, body, learnerId }) => style().gradeQuickCheck(learnerId, params.track!, params.topic!, body ?? {}, lang(body?.lang))),
    // the public list of what the AI Teacher answers from
    route('GET', '/api/sources', ({ query }) => trustedSources(tutorials, lang(query.get('lang'))), 'none'),
    route('GET', '/api/learn/:track/:topic/practice/:pid', ({ params, query }) => tutorials.solution(params.track!, params.topic!, params.pid!, lang(query.get('lang'))), 'none'),
    route('GET', '/api/learn/:track/:topic/labs/:lab', ({ params, query }) => tutorials.lab(params.track!, params.topic!, params.lab!, lang(query.get('lang'))), 'none'),
    route('POST', '/api/learn/:track/:topic/labs/:lab/run', ({ params, body }) => tutorials.runLab(params.track!, params.topic!, params.lab!, body.input, lang(body.lang)), 'none'),

    // labs
    route('GET', '/api/labs', ({ query }) => ({ labs: labs.list(lang(query.get('lang'))) }), 'none'),
    route('GET', '/api/labs/:id', ({ params, query, learnerId }) => labs.get(params.id!, learnerId, lang(query.get('lang')))),
    route('POST', '/api/labs/:id/check', ({ params, body, learnerId }) => labs.check(params.id!, learnerId, { checkId: body.checkId, choice: body.choice, lang: lang(body.lang) })),

    // practice loop
    route('POST', '/api/sessions', ({ body, learnerId }) => learning.startSession({ learnerId, lang: body.lang, demo: body.demo })),
    route('GET', '/api/sessions/:id', ({ params, learnerId }) => learning.getState(params.id!, learnerId)),
    route('POST', '/api/sessions/:id/language', ({ params, body, learnerId }) => learning.setLanguage(params.id!, learnerId, body.lang)),
    route('POST', '/api/sessions/:id/attempts', ({ params, body, learnerId }) =>
      learning.submitAttempt(params.id!, learnerId, { idempotencyKey: body.idempotencyKey, expectedRevision: body.expectedRevision, answer: body.answer }),
    ),
    route('POST', '/api/sessions/:id/help', ({ params, learnerId }) => learning.requestHelp(params.id!, learnerId)),
    route('POST', '/api/sessions/:id/transfer', ({ params, learnerId }) => learning.startTransfer(params.id!, learnerId)),
    route('POST', '/api/sessions/:id/transfer/submit', ({ params, body, learnerId }) =>
      learning.submitTransfer(params.id!, learnerId, { idempotencyKey: body.idempotencyKey, answer: body.answer }),
    ),
    route('GET', '/api/sessions/:id/receipt', ({ params, learnerId }) => learning.receipt(params.id!, learnerId)),
    route('GET', '/api/sessions/:id/trace/:attemptId', ({ params, learnerId }) => learning.trace(params.id!, learnerId, params.attemptId!)),
    route('POST', '/api/sessions/:id/reset', ({ params, learnerId }) => learning.reset(params.id!, learnerId)),

    // personalised reading
    route('GET', '/api/lessons/:id', ({ params, query, learnerId }) => reading.getLesson(params.id!, learnerId, { lang: lang(query.get('lang')), original: query.get('original') === '1' })),
    route('POST', '/api/reading-events', ({ body, learnerId }) => reading.recordEvents(learnerId, body.events)),
    route('POST', '/api/selection-help', (ctx) => {
      const { body, learnerId } = ctx;
      return reading.help(learnerId, {
        lessonId: String(body.lessonId ?? ''),
        blockId: String(body.blockId ?? ''),
        text: typeof body.text === 'string' ? body.text : undefined,
        action: body.action,
        lang: lang(body.lang),
        prereqAnswer: Number.isInteger(body.prereqAnswer) ? body.prereqAnswer : undefined,
        skipPrereq: body.skipPrereq === true,
        depth: body.depth === 'full' || body.depth === 'enough' ? body.depth : undefined,
        variant: ['simpler', 'example', 'more'].includes(body.variant) ? body.variant : undefined,
        latest: body.latest === true,
        question: typeof body.question === 'string' ? body.question : undefined,
      }, aiClient(ctx));
    }),
    route('POST', '/api/quiz/check', ({ body, learnerId }) => reading.checkQuiz(learnerId, { lessonId: String(body.lessonId ?? ''), blockId: String(body.blockId ?? ''), choice: Number(body.choice), lang: lang(body.lang) })),
    route('POST', '/api/ask', async (ctx) => {
      const { body, learnerId } = ctx;
      return reading.chat(learnerId, { question: body.question, selection: body.selection, history: body.history, style: body.style, lang: lang(body.lang), page: await chatPage(body.page, lang(body.lang), extras, tutorials, typeof body.question === 'string' ? body.question : '') }, aiClient(ctx));
    }),
    route('GET', '/api/ask/limit', async (ctx) => ({ left: await reading.aiCallsLeft(ctx.learnerId, aiClient(ctx)) })),
    route('POST', '/api/selection-help/feedback', ({ body, learnerId }) => reading.feedback(learnerId, { lessonId: String(body.lessonId ?? ''), blockId: String(body.blockId ?? ''), value: String(body.value ?? ''), lang: lang(body.lang) })),


    // public: announcement bar, homepage tabs, ads, posts, course-wise labs, coupons
    route('GET', '/api/site', ({ query }) => adm().publicSite(lang(query.get('lang'))), 'none'),
    route('GET', '/api/ads', ({ query, signedIn }) => adm().publicAds(String(query.get('page') ?? ''), Boolean(signedIn) || d.auth.mode === 'supabase', lang(query.get('lang')))),
    route('POST', '/api/ads/:id/event', ({ params, body }) => adm().adEvent(params.id!, body.type), 'none'),
    route('GET', '/api/posts', ({ query }) => adm().publicPosts(lang(query.get('lang'))), 'none'),
    route('GET', '/api/posts/:slug', ({ params, query }) => adm().publicPost(params.slug!, lang(query.get('lang'))), 'none'),
    route('GET', '/api/learn-labs/:track', ({ params, query }) => tutorials.labIndex(params.track!, lang(query.get('lang'))), 'none'),
    route('POST', '/api/coupons/check', ({ body, email }) => adm().checkCoupon(body.code, String(body.target ?? 'all'), email)),

    // admin site (signed in, and an admin)
    route('GET', '/api/admin/export', async () => new Download(JSON.stringify(await reports().backup(), null, 2), 'application/json; charset=utf-8', 'loop-logic-backup.json'), 'admin'),
    route('GET', '/api/admin/revenue', ({ query }) => reports().revenue(lang(query.get('lang'))), 'admin'),
    route('GET', '/api/admin/revenue.csv', async ({ query }) => new Download(await reports().revenueCsv(lang(query.get('lang'))), 'text/csv; charset=utf-8', 'revenue.csv'), 'admin'),
    route('GET', '/api/admin/me', ({ email }) => ({ email, role: adm().roleOf(email), config: { ...adm().config(), mfaRequired: Boolean(d.config.adminRequireMfa) } }), 'admin'),
    route('GET', '/api/admin/overview', () => adm().overview(), 'admin'),
    route('GET', '/api/admin/tutorials', () => adm().tutorialsAdmin(), 'admin'),
    route('POST', '/api/admin/tracks/:id/visibility', ({ params, body, email }) => adm().setBuiltInHidden(email!, 'track', params.id!, body.hidden === true), 'admin'),
    route('POST', '/api/admin/custom-tracks', ({ body, email }) => adm().saveTrack(email!, body), 'admin'),
    route('POST', '/api/admin/custom-tracks/:id', ({ params, body, email }) => adm().saveTrack(email!, body, params.id!), 'admin'),
    route('GET', '/api/admin/topics/:id', ({ params }) => adm().getTopic(params.id!), 'admin'),
    route('POST', '/api/admin/topics', ({ body, email }) => adm().saveTopic(email!, body), 'admin', 512 * 1024),
    route('POST', '/api/admin/topics/:id', ({ params, body, email }) => adm().saveTopic(email!, body, params.id!), 'admin', 512 * 1024),
    route('DELETE', '/api/admin/topics/:id', ({ params, email }) => adm().deleteTopic(email!, params.id!), 'admin'),
    route('GET', '/api/admin/courses', () => adm().adminCourses(), 'admin'),
    route('POST', '/api/admin/youtube/playlist', ({ body }) => adm().importPlaylist(body.url), 'admin'),
    route('GET', '/api/admin/outline-templates', () => adm().outlineTemplates(), 'admin'),
    route('GET', '/api/admin/courses/:id', async ({ params }) => ({ ...adm().getCourse(params.id!), seatsTaken: d.orders ? await d.orders.seatsTaken(params.id!) : null }), 'admin'),
    route('POST', '/api/admin/courses', ({ body, email }) => adm().saveCourse(email!, body), 'admin', 256 * 1024),
    route('POST', '/api/admin/courses/:id', ({ params, body, email }) => adm().saveCourse(email!, body, params.id!), 'admin', 256 * 1024),
    route('DELETE', '/api/admin/courses/:id', ({ params, email }) => adm().deleteCourse(email!, params.id!), 'admin'),
    route('POST', '/api/admin/courses/:id/sync', ({ params, email }) => adm().syncCourse(email!, params.id!), 'admin'),
    route('POST', '/api/admin/builtin-courses/:id/visibility', ({ params, body, email }) => adm().setBuiltInHidden(email!, 'course', params.id!, body.hidden === true), 'admin'),
    route('GET', '/api/admin/courses/:id/access', async ({ params }) => Promise.all((await adm().courseGrants(params.id!)).map(async (g) => ({ ...g, code: viewerCode(g.learnerId), devices: d.devices ? (await d.devices.list(g.learnerId)).map((x) => ({ label: x.label, last: x.last })) : [] }))), 'admin'),
    // premium video protection: device resets and leak tracing
    route('POST', '/api/admin/devices/:learner/reset', async ({ params, email }) => {
      if (!d.devices) throw new AppError('unavailable', 503, 'Device limits are off.');
      await d.devices.reset(params.learner!);
      await adm().logAudit(email!, 'devices.reset', params.learner!);
      return { ok: true };
    }, 'admin'),
    route('GET', '/api/admin/trace/viewer', ({ query }) => adm().findViewer(query.get('code')), 'admin'),
    route('GET', '/api/admin/trace/video', ({ query }) => adm().traceVideo(query.get('v')), 'admin'),
    route('POST', '/api/admin/courses/:id/access', ({ params, body, email }) => adm().grantAccess(email!, params.id!, body.email), 'admin'),
    route('DELETE', '/api/admin/courses/:id/access/:learner', ({ params, email }) => adm().revokeAccess(email!, params.id!, params.learner!), 'admin'),
    route('GET', '/api/admin/posts', () => ({ posts: adm().posts() }), 'admin'),
    route('GET', '/api/admin/posts/:id', ({ params }) => adm().getPost(params.id!), 'admin'),
    route('POST', '/api/admin/posts', ({ body, email }) => adm().savePost(email!, body), 'admin', 512 * 1024),
    route('POST', '/api/admin/posts/:id', ({ params, body, email }) => adm().savePost(email!, body, params.id!), 'admin', 512 * 1024),
    route('DELETE', '/api/admin/posts/:id', ({ params, email }) => adm().deletePost(email!, params.id!), 'admin'),
    route('GET', '/api/admin/ads', () => ({ ads: adm().ads() }), 'admin'),
    route('POST', '/api/admin/ads', ({ body, email }) => adm().saveAd(email!, body), 'admin'),
    route('POST', '/api/admin/ads/:id', ({ params, body, email }) => adm().saveAd(email!, body, params.id!), 'admin'),
    route('DELETE', '/api/admin/ads/:id', ({ params, email }) => adm().deleteAd(email!, params.id!), 'admin'),
    route('GET', '/api/admin/coupons', () => ({ coupons: adm().coupons() }), 'admin'),
    route('POST', '/api/admin/coupons', ({ body, email }) => adm().saveCoupon(email!, body), 'admin'),
    route('POST', '/api/admin/coupons/:code', ({ params, body, email }) => adm().saveCoupon(email!, body, params.code!), 'admin'),
    route('DELETE', '/api/admin/coupons/:code', ({ params, email }) => adm().deleteCoupon(email!, params.code!), 'admin'),
    route('GET', '/api/admin/announcement', () => adm().announcementAdmin(), 'admin'),
    route('POST', '/api/admin/announcement', ({ body, email }) => adm().saveAnnouncement(email!, body), 'admin'),
    route('POST', '/api/admin/hub-tabs', ({ body, email }) => adm().saveHubTabs(email!, body.tabs), 'admin'),
    route('GET', '/api/admin/users', () => adm().users(), 'admin'),
    route('POST', '/api/admin/roles', ({ body, email }) => adm().setRole(email!, body.email, body.role), 'admin'),
    route('GET', '/api/admin/waitlist', async () => ({ waitlist: await adm().waitlist(), count: await d.store!.waitlistCount() }), 'admin'),
    route('POST', '/api/admin/waitlist/export', async ({ email }) => ({ csv: await adm().waitlistCsv(email!) }), 'admin'),
    route('GET', '/api/admin/youtube', () => d.youtube?.status() ?? { enabled: false }, 'admin'),
    route('POST', '/api/admin/youtube/sync', async () => (d.youtube ? d.youtube.syncNow() : { enabled: false }), 'admin'),
    route('GET', '/api/admin/ai', async () => ({ ...(await adm().ai()), budget: await reading.aiBudget.today(), chat: reading.chatStats() }), 'admin'),
    route('GET', '/api/admin/audit', () => adm().auditLog(), 'admin'),

    route('GET', '/api/my-notices', ({ learnerId, signedIn, query }) => {
      if (!signedIn && d.auth.mode !== 'supabase') throw new AppError('unauthenticated', 401, 'Sign in to read notifications.');
      if (!d.notices) throw new AppError('unavailable', 503, 'Notifications are unavailable.');
      return d.notices.list(learnerId, lang(query.get('lang')));
    }, 'learner'),
    route('POST', '/api/my-notices/read-all', ({ learnerId, signedIn }) => {
      if (!signedIn && d.auth.mode !== 'supabase') throw new AppError('unauthenticated', 401, 'Sign in to read notifications.');
      if (!d.notices) throw new AppError('unavailable', 503, 'Notifications are unavailable.');
      return d.notices.readAll(learnerId);
    }, 'learner'),
    // buying a paid course (bKash / Nagad / Rocket, checked by an admin)
    route('GET', '/api/buy/:course', ({ params, query, learnerId, email, signedIn }) => ord().page(learnerId, email, Boolean(signedIn) || d.auth.mode === 'supabase', params.course!, lang(query.get('lang')))),
    route('POST', '/api/buy/:course/quote', ({ params, body, learnerId, email }) => ord().quote(learnerId, email, params.course!, body.coupon)),
    route('POST', '/api/buy/:course', ({ params, body, learnerId, email, signedIn }) => ord().submit(learnerId, email, Boolean(signedIn) || d.auth.mode === 'supabase', params.course!, body)),
    route('GET', '/api/my-orders', ({ learnerId }) => ord().mine(learnerId)),
    route('GET', '/api/my-course-access', ({ learnerId, signedIn }) => ord().myAccess(learnerId, Boolean(signedIn) || d.auth.mode === 'supabase', everyCourse().filter((c) => c.access === 'paid').map((c) => c.id))),
    route('POST', '/api/orders/:id/cancel', ({ params, learnerId }) => ord().cancel(learnerId, params.id!)),
    route('GET', '/api/admin/orders', ({ query }) => ord().adminList(String(query.get('status') ?? 'pending')), 'admin'),
    route('POST', '/api/admin/orders/:id/approve', ({ params, body, email }) => ord().decide(email!, params.id!, true, null, body.seenAmount), 'admin'),
    route('POST', '/api/admin/orders/:id/reject', ({ params, body, email }) => ord().decide(email!, params.id!, false, body.reason), 'admin'),
    route('GET', '/api/admin/payments', () => adm().paymentSettings(), 'admin'),
    route('GET', '/api/referrals/info', () => { const r = adm().referralSettings(); return { on: Boolean(d.referrals) && r.on, friend: r.friend, reward: r.reward }; }, 'none'),
    route('GET', '/api/referrals/mine', ({ learnerId, email, signedIn }) => refs().mine(learnerId, email, Boolean(signedIn) || d.auth.mode === 'supabase')),
    route('GET', '/api/admin/referrals', async () => ({ settings: adm().referralSettings(), stats: await refs().stats() }), 'admin'),
    route('POST', '/api/admin/referrals', ({ body, email }) => adm().saveReferralSettings(email!, body), 'admin'),
    route('GET', '/api/admin/reviews', () => rev().adminList(), 'admin'),
    // practice problems, leaderboard and contests
    route('GET', '/api/problems', async (ctx) => ({ ...(await judge().list(ctx.learnerId, isIn(ctx), lang(ctx.query.get('lang')))), contest: d.contests ? await d.contests.next(lang(ctx.query.get('lang'))) : null })),
    route('GET', '/api/problems/:id', (ctx) => judge().problem(ctx.params.id!, ctx.learnerId, isIn(ctx), lang(ctx.query.get('lang')), ctx.query.get('contest'))),
    route('POST', '/api/problems/:id/run', (ctx) => judge().run(ctx.params.id!, ctx.learnerId, isIn(ctx), ctx.body ?? {}, typeof ctx.body?.contest === 'string' ? ctx.body.contest : null)),
    route('POST', '/api/problems/:id/submit', (ctx) => judge().submit(ctx.params.id!, ctx.learnerId, isIn(ctx), ctx.body ?? {})),
    route('GET', '/api/my-submissions', (ctx) => judge().mySubmissions(ctx.learnerId, isIn(ctx))),
    route('GET', '/api/my-submissions/:id', (ctx) => judge().submissionCode(ctx.learnerId, ctx.params.id!)),
    route('POST', '/api/judge/handle', (ctx) => judge().setHandle(ctx.learnerId, isIn(ctx), ctx.body ?? {})),
    route('GET', '/api/leaderboard', (ctx) => judge().leaderboard(ctx.learnerId, { period: ctx.query.get('period'), level: ctx.query.get('level') })),
    route('GET', '/api/contests', (ctx) => contests().list(lang(ctx.query.get('lang')))),
    route('GET', '/api/contests/:id', (ctx) => contests().view(ctx.params.id!, ctx.learnerId, lang(ctx.query.get('lang')))),
    route('GET', '/api/admin/problems', () => judge().adminProblems(), 'admin'),
    route('POST', '/api/admin/problems', ({ body, email }) => judge().saveProblem(email!, body ?? {}), 'admin', 1024 * 1024),
    route('POST', '/api/admin/problems/:id', ({ params, body, email }) => judge().saveProblem(email!, body ?? {}, params.id!), 'admin', 1024 * 1024),
    route('DELETE', '/api/admin/problems/:id', ({ params, email }) => judge().deleteProblem(email!, params.id!), 'admin'),
    route('POST', '/api/admin/problems/:id/visibility', ({ params, body, email }) => judge().setBuiltInHidden(email!, params.id!, body.hidden === true), 'admin'),
    route('POST', '/api/admin/handles/clear', ({ body, email }) => judge().clearHandle(email!, body.handle), 'admin'),
    route('GET', '/api/admin/contests', () => contests().adminList(), 'admin'),
    route('POST', '/api/admin/contests', ({ body, email }) => contests().save(email!, body ?? {}), 'admin'),
    route('POST', '/api/admin/contests/:id', ({ params, body, email }) => contests().save(email!, body ?? {}, params.id!), 'admin'),
    route('DELETE', '/api/admin/contests/:id', ({ params, email }) => contests().remove(email!, params.id!), 'admin'),
    route('POST', '/api/admin/reviews/:course/:learner/hide', ({ params, body, email }) => rev().setHidden(email!, params.course!, params.learner!, body.hidden !== false, (a, act, t, det) => adm().logAudit(a, act, t, det)), 'admin'),
    route('POST', '/api/admin/payments', ({ body, email }) => adm().savePaymentSettings(email!, body), 'admin'),

    // students and classes
    route('POST', '/api/learn-activity', ({ body, learnerId }) => tutorials.recordActivity(learnerId, body)),
    route('POST', '/api/classes/join', ({ body, learnerId, email, signedIn }) => cls().join(learnerId, email, Boolean(signedIn) || d.auth.mode === 'supabase', body.code)),
    route('GET', '/api/my-classes', ({ learnerId, query }) => cls().studentClasses(learnerId, lang(query.get('lang')))),
    route('POST', '/api/classes/:id/leave', ({ params, learnerId }) => cls().leave(learnerId, params.id!)),

    // instructor dashboard (signed in, instructor or admin)
    // Virtual Office: a simulated working day (desktop with chat, mail, CodeDesk + Clowd AI, tasks, wiki, calendar)
    route('GET', '/api/office', (ctx) => { if (!d.virtualOffice) throw new AppError('unavailable', 503, 'The Virtual Office is unavailable.', undefined, 'ভার্চুয়াল অফিস এখন পাওয়া যাচ্ছে না।'); return d.virtualOffice.lobby(ctx.learnerId); }, 'learner'),
    route('POST', '/api/office/:scenario/start', (ctx) => vo(ctx).start(ctx.learnerId, ctx.params.scenario!, ctx.body?.restart === true)),
    route('GET', '/api/office/:scenario', (ctx) => vo(ctx).state(ctx.learnerId, ctx.params.scenario!, ctx.query.get('full') === '1')),
    route('POST', '/api/office/:scenario/messages', (ctx) => vo(ctx).send(ctx.learnerId, ctx.params.scenario!, ctx.body ?? {}, aiClient(ctx))),
    route('POST', '/api/office/:scenario/read', (ctx) => vo(ctx).read(ctx.learnerId, ctx.params.scenario!, ctx.body ?? {})),
    route('POST', '/api/office/:scenario/files', (ctx) => vo(ctx).saveFile(ctx.learnerId, ctx.params.scenario!, ctx.body ?? {}), 'learner', 128 * 1024),
    route('POST', '/api/office/:scenario/run', (ctx) => vo(ctx).runTests(ctx.learnerId, ctx.params.scenario!)),
    route('POST', '/api/office/:scenario/clowd', (ctx) => vo(ctx).clowd(ctx.learnerId, ctx.params.scenario!, ctx.body ?? {}, aiClient(ctx))),
    route('POST', '/api/office/:scenario/submit', (ctx) => vo(ctx).submit(ctx.learnerId, ctx.params.scenario!, ctx.body ?? {}), 'learner', 64 * 1024),
    route('POST', '/api/office/:scenario/wait', (ctx) => vo(ctx).wait(ctx.learnerId, ctx.params.scenario!, ctx.body?.minutes)),
    route('POST', '/api/office/:scenario/end', (ctx) => vo(ctx).end(ctx.learnerId, ctx.params.scenario!)),
    // Project Lab (formerly /api/office)
    route('GET', '/api/project-lab', async (ctx) => lab().lobby(ctx.learnerId, lang(ctx.query.get('lang')), await labAccess(ctx))),
    route('GET', '/api/project-lab/:id', async (ctx) => {
      const id = ctx.params.id!, l = lang(ctx.query.get('lang')), access = await labAccess(ctx);
      return lab().isCourseProject(id) ? lab().brief(ctx.learnerId, id, l, access) : lab().open(ctx.learnerId, id, l, access);
    }),
    route('POST', '/api/project-lab/:id/answer', async (ctx) => lab().answer(ctx.learnerId, ctx.params.id!, ctx.body ?? {}, lang(ctx.body?.lang), await labAccess(ctx))),
    route('POST', '/api/project-lab/:id/restart', async (ctx) => lab().restart(ctx.learnerId, ctx.params.id!, lang(ctx.body?.lang), await labAccess(ctx))),
    // Hands-on projects: upload files for automatic checks and an AI review. Guests sign in first where sign-in exists (reviews cost AI calls and are kept on the account).
    route('POST', '/api/project-lab/:id/submit', async (ctx) => {
      if (!ctx.signedIn && d.auth.mode === 'hybrid') throw new AppError('unauthenticated', 401, 'Sign in to submit your project for review.', undefined, 'রিভিউয়ের জন্য প্রজেক্ট জমা দিতে সাইন ইন করো।');
      return lab().submit(ctx.learnerId, ctx.params.id!, ctx.body ?? {}, lang(ctx.body?.lang), await labAccess(ctx));
    }, 'learner', SUBMIT_MAX_BODY),
    route('GET', '/api/instructor/question-bank', ({ staff }) => bank().list(staff!), 'staff'),
    route('POST', '/api/instructor/question-bank', ({ staff, body }) => bank().save(staff!, body), 'staff', 64 * 1024),
    route('PUT', '/api/instructor/question-bank/:id', ({ staff, params, body }) => bank().save(staff!, body, params.id!), 'staff', 64 * 1024),
    route('DELETE', '/api/instructor/question-bank/:id', ({ staff, params }) => bank().delete(staff!, params.id!), 'staff'),
    route('GET', '/api/custom-quizzes/:id', ({ learnerId, params, query }) => bank().quiz(learnerId, params.id!, lang(query.get('lang'))), 'learner'),
    route('POST', '/api/custom-quizzes/:id/grade', ({ learnerId, params, body }) => bank().grade(learnerId, params.id!, body?.answers, lang(body?.lang)), 'learner'),
    route('GET', '/api/instructor/meta', () => ({ tracks: tutorials.adminTracks().filter((t) => t.delivered && !t.hidden).map((t) => ({ id: t.id, title: t.title })), courses: allCourses().map((c) => ({ id: c.id, title: c.title.en })) }), 'staff'),
    route('GET', '/api/instructor/classes', ({ staff }) => cls().myClasses(staff!), 'staff'),
    route('POST', '/api/instructor/classes', ({ body, staff }) => cls().saveClass(staff!, body), 'staff'),
    route('GET', '/api/instructor/classes/:id/gradebook.csv', async ({ params, staff, query }) => new Download(await cls().gradebookCsv(staff!, params.id!, lang(query.get('lang'))), 'text/csv; charset=utf-8', 'gradebook.csv'), 'staff'),
    route('GET', '/api/instructor/classes/:id', ({ params, staff, query }) => cls().dashboard(staff!, params.id!, lang(query.get('lang'))), 'staff'),
    route('POST', '/api/instructor/classes/:id', ({ params, body, staff }) => cls().saveClass(staff!, body, params.id!), 'staff'),
    route('DELETE', '/api/instructor/classes/:id', ({ params, staff }) => cls().archiveClass(staff!, params.id!), 'staff'),
    route('POST', '/api/instructor/classes/:id/code', ({ params, staff }) => cls().newCode(staff!, params.id!), 'staff'),
    route('GET', '/api/instructor/classes/:id/studio', ({ params, staff, query }) => cls().studio(staff!, params.id!, lang(query.get('lang'))), 'staff'),
    route('POST', '/api/instructor/classes/:id/requests/:learner', ({ params, body, staff }) => cls().approve(staff!, params.id!, params.learner!, body.approve === true), 'staff'),
    route('POST', '/api/instructor/classes/:id/assignments', ({ params, body, staff }) => cls().saveAssignment(staff!, params.id!, body), 'staff'),
    route('POST', '/api/instructor/classes/:id/assignments/:aid', ({ params, body, staff }) => cls().saveAssignment(staff!, params.id!, body, params.aid!), 'staff'),
    route('DELETE', '/api/instructor/classes/:id/assignments/:aid', ({ params, staff }) => cls().deleteAssignment(staff!, params.id!, params.aid!), 'staff'),
    route('POST', '/api/instructor/classes/:id/posts', ({ params, body, staff }) => cls().post(staff!, params.id!, body), 'staff'),
    route('DELETE', '/api/instructor/classes/:id/posts/:pid', ({ params, staff }) => cls().deletePost(staff!, params.id!, params.pid!), 'staff'),
    // Coding in classes: each student's points and submissions, class contests, the instructor's own problems.
    route('GET', '/api/instructor/classes/:id/coding', ({ params, staff, query }) => cls().codingPage(staff!, params.id!, lang(query.get('lang'))), 'staff'),
    route('GET', '/api/instructor/classes/:id/students/:learner/submissions', ({ params, staff }) => cls().studentSubmissions(staff!, params.id!, params.learner!), 'staff'),
    route('GET', '/api/instructor/classes/:id/students/:learner/submissions/:sub', ({ params, staff }) => cls().studentCode(staff!, params.id!, params.learner!, params.sub!), 'staff'),
    route('POST', '/api/instructor/classes/:id/contests', ({ params, body, staff }) => contests().saveForClass(staff!, params.id!, body ?? {}), 'staff'),
    route('POST', '/api/instructor/classes/:id/contests/:cid', ({ params, body, staff }) => contests().saveForClass(staff!, params.id!, body ?? {}, params.cid!), 'staff'),
    route('DELETE', '/api/instructor/classes/:id/contests/:cid', ({ params, staff }) => contests().removeForClass(staff!, params.id!, params.cid!), 'staff'),
    route('GET', '/api/instructor/problems', async ({ staff, query }) => ({ mine: await judge().problemsBy(staff!.learnerId), pick: judge().pickList(lang(query.get('lang')), staff!.learnerId), judge: judge().status() }), 'staff'),
    route('POST', '/api/instructor/problems', ({ staff, body }) => judge().saveProblem(staff!.email, body ?? {}, undefined, { learnerId: staff!.learnerId, email: staff!.email, admin: staff!.role === 'admin' }), 'staff', 1024 * 1024),
    route('POST', '/api/instructor/problems/:id', ({ staff, params, body }) => judge().saveProblem(staff!.email, body ?? {}, params.id!, { learnerId: staff!.learnerId, email: staff!.email, admin: staff!.role === 'admin' }), 'staff', 1024 * 1024),
    route('DELETE', '/api/instructor/problems/:id', ({ staff, params }) => judge().deleteProblem(staff!.email, params.id!, { learnerId: staff!.learnerId, admin: staff!.role === 'admin' }), 'staff'),
    // Premium courses an instructor teaches, and what needs their attention.
    route('GET', '/api/instructor/attention', ({ staff, query }) => teaching().attention(staff!, lang(query.get('lang'))), 'staff'),
    route('GET', '/api/instructor/courses', ({ staff, query }) => teaching().myCourses(staff!, lang(query.get('lang'))), 'staff'),
    route('GET', '/api/instructor/courses/:id', ({ staff, params, query }) => teaching().course(staff!, params.id!, lang(query.get('lang'))), 'staff'),
    route('POST', '/api/instructor/courses/:id/certificates', ({ staff, params, body }) => teaching().issueCertificate(staff!, params.id!, body ?? {}), 'staff'),
    route('GET', '/api/instructor/packs', ({ staff }) => cls().packs(staff!), 'staff'),
    route('POST', '/api/instructor/packs', ({ body, staff }) => cls().savePack(staff!, body), 'staff', 128 * 1024),
    route('POST', '/api/instructor/packs/:id', ({ params, body, staff }) => cls().savePack(staff!, body, params.id!), 'staff', 128 * 1024),
    route('GET', '/api/admin/packs', ({ staff }) => cls().packs(staff!, true), 'admin'),
    route('POST', '/api/admin/packs/:id/review', ({ params, body, staff }) => cls().reviewPack(staff!, params.id!, body.approve === true, body.note), 'admin'),

    // instructor (old practice-loop overview)
    route('GET', '/api/instructor/overview', () => instructor.overview(), 'instructor'),
    route('POST', '/api/instructor/seed-demo', async () => {
      if (!d.config.allowSeed) throw new AppError('forbidden', 403, 'Demo seeding is turned off.');
      return seedDemoData(learning, reading);
    }, 'admin'),
  ];
}

/**
 * Points a page's own scripts and stylesheets at /v/<build>/…, so a new deploy is
 * picked up at once. Their relative imports ('./common.js') resolve under the same
 * prefix, so every module of a page comes from the same build.
 */
export function versionAssets(html: string, build: string): string {
  return html.replace(/(<(?:script|link)\b[^>]*?\s(?:src|href)=")\/(?!\/|v\/)([\w./-]+\.(?:js|css))"/g, `$1/v/${build}/$2"`);
}

export function createApp(d: AppDeps) {
  const routes = buildRoutes(d);
  const limiter = new RateLimiter();
  // Strict limits (codes, payments, AI, consent links) are shared across instances when the store
  // has atomic counters (db/migrations/005_ai_core.sql); otherwise, or if the call fails, per process.
  let sharedLimits = Boolean(d.sharedLimits && d.store?.incr);
  const takeStrict = async (key: string, limit: number, windowMs: number): Promise<boolean> => {
    if (sharedLimits) {
      try { return (await d.store!.incr!(`rl:${key}`, Math.ceil(windowMs / 1000), 1)) <= limit; } catch (e) {
        sharedLimits = false;
        console.warn(`rate limits: shared counters unavailable (${(e as Error).message.slice(0, 120)}); using per-process limits.`);
      }
    }
    return limiter.take(key, limit, windowMs);
  };
  const publicDir = resolve(d.publicDir);
  const build = d.build ?? Date.now().toString(36);
  const connect = ["'self'", d.config.supabaseUrl && d.auth.mode !== 'anonymous' ? new URL(d.config.supabaseUrl).origin : ''].filter(Boolean).join(' ');
  // No inline scripts or inline style attributes, no plugins: an injected <script> or style="" does nothing.
  // (Pages set styles through element.style, which this policy allows.)
  const csp = `default-src 'self'; img-src 'self' data: https://i.ytimg.com; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src ${connect}; frame-src https://www.youtube-nocookie.com https://drive.google.com; object-src 'none'; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`;

  async function serveStatic(req: IncomingMessage, res: ServerResponse, pathname: string, query: URLSearchParams) {
    // /v/<build>/x.js is x.js from this build: the address changes on every deploy, so it can be cached for good.
    const versioned = /^\/v\/[a-z0-9]+(\/.+)$/.exec(pathname);
    if (versioned) pathname = versioned[1]!;
    const base = siteBase(req.headers, d.config.siteUrl);
    const seo = { tutorials: d.tutorials, admin: d.admin, search: d.search!, problems: d.judge };
    if (pathname === '/robots.txt' || pathname === '/sitemap.xml') {
      const text = pathname === '/robots.txt' ? robotsTxt(base) : sitemapXml(base, seo);
      res.writeHead(200, { 'content-type': pathname === '/robots.txt' ? 'text/plain; charset=utf-8' : 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff' });
      return res.end(req.method === 'HEAD' ? undefined : text);
    }
    // Pages that moved: /office.html was renamed Project Lab; the pricing page was folded into Premium courses
    // (each Premium subject has its own price). A #waitlist link keeps its fragment across the redirect.
    const moved = pathname === '/office.html' ? '/project-lab.html' : pathname === '/pricing.html' ? '/paid-courses.html' : null;
    if (moved) {
      res.writeHead(301, { location: `${moved}${query.size ? `?${query}` : ''}`, 'cache-control': 'public, max-age=3600' });
      return res.end();
    }
    const rel = pathname === '/' ? '/index.html' : pathname === ADMIN_PATH ? `${ADMIN_PATH}.html` : pathname;
    let file = normalize(join(publicDir, rel));
    if (pathname === '/lab-model.js') file = d.labModelFile;
    else if (pathname.startsWith('/learn-assets/')) {
      const [, , track, topic, name] = pathname.split('/');
      const p = track && topic && name ? d.tutorials.assetPath(track, topic, name) : null;
      if (!p) return send(res, 404, { error: { code: 'not_found', message: 'Not found' } });
      file = p;
    } else if (!file.startsWith(publicDir + sep)) return send(res, 404, { error: { code: 'not_found', message: 'Not found' } });
    try {
      const info = await stat(file);
      if (!info.isFile()) throw new Error('not a file');
      let data: Buffer | string = await readFile(file);
      if (extname(file) === '.html') data = versionAssets(injectHead(data.toString('utf8'), pageMeta(pathname, query, base, seo)), build);
      res.writeHead(200, {
        'content-type': (pathname === '/lab-model.js' ? MIME['.js'] : MIME[extname(file)]) ?? 'application/octet-stream',
        'cache-control': versioned ? 'public, max-age=31536000, immutable' : 'no-cache',
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'same-origin',
        'content-security-policy': base.startsWith('https://') ? `${csp}; upgrade-insecure-requests` : csp,
        // The admin site: never indexed or cached. Its address is not a secret that protects anything;
        // every admin request is checked on the server.
        ...(pathname === ADMIN_PATH || pathname === `${ADMIN_PATH}.html` ? { 'x-robots-tag': 'noindex, nofollow, noarchive', 'cache-control': 'no-store' } : {}),
        'x-frame-options': 'DENY',
        'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
        ...(base.startsWith('https://') ? { 'strict-transport-security': 'max-age=15552000; includeSubDomains' } : {}),
      });
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch {
      send(res, 404, { error: { code: 'not_found', message: 'Not found' } });
    }
  }

  return createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const headers: Record<string, string> = {};
    try {
      if (!url.pathname.startsWith('/api/')) return await serveStatic(req, res, url.pathname, url.searchParams);
      const match = routes
        .filter((r) => r.method === req.method)
        .map((r) => ({ r, m: r.pattern.exec(url.pathname) }))
        .find((x) => x.m);
      if (!match) return send(res, 404, { error: { code: 'not_found', message: 'No such endpoint' } });
      const ip = clientIp(req, { hops: d.config.trustedProxyHops, trustCloudflare: d.config.trustCloudflare });
      // Request limits per IP: a general one for every API call, and stricter ones for sensitive endpoints.
      if (!limiter.take(`all:${ip}`, 600, 5 * 60_000)) return send(res, 429, { error: { code: 'rate_limited', message: 'Too many requests. Wait a few minutes and try again.', bn: 'অনেক বেশি অনুরোধ। কয়েক মিনিট পরে আবার চেষ্টা করো।' } }, { 'retry-after': '120' });
      if (req.method !== 'GET') {
        const strict = STRICT_LIMITS.find(([re]) => re.test(url.pathname));
        if (strict && !(await takeStrict(`${strict[0].source}:${ip}`, strict[1], strict[2]))) return send(res, 429, { error: { code: 'rate_limited', message: 'Too many attempts. Wait a few minutes and try again.', bn: 'অনেকবার চেষ্টা হয়েছে। কয়েক মিনিট পরে আবার চেষ্টা করো।' } }, { 'retry-after': '300' });
      }

      let learnerId = '';
      let email: string | null = null;
      let anonId: string | undefined;
      let signedIn: boolean | undefined;
      let staff: Staff | undefined;
      // Signed-in instructors and admins may also use the older instructor and editor endpoints.
      const staffFor = (id: { learnerId: string; email: string | null; signedIn?: boolean }) => {
        const isIn = Boolean(id.signedIn) || d.auth.mode === 'supabase';
        const role = isIn && id.email && d.admin ? d.admin.roleOf(id.email) : 'learner';
        return role === 'admin' || role === 'instructor' ? { learnerId: id.learnerId, email: id.email!, role } as Staff : undefined;
      };
      if ((match.r.auth === 'instructor' || match.r.auth === 'editor') && String(req.headers.authorization ?? '').startsWith('Bearer ')) {
        staff = staffFor(await d.auth.identify(req));
      }
      if (staff) {
        /* signed-in staff: allowed */
      } else if (match.r.auth === 'learner' || match.r.auth === 'admin' || match.r.auth === 'staff') {
        const id = await d.auth.identify(req);
        learnerId = id.learnerId;
        email = id.email;
        anonId = id.anonId;
        signedIn = id.signedIn;
        if (id.setCookie) headers['set-cookie'] = id.setCookie;
        if (match.r.auth === 'admin' || match.r.auth === 'staff') {
          const isIn = Boolean(id.signedIn) || d.auth.mode === 'supabase';
          if (!isIn || !id.email) throw new AuthError(match.r.auth === 'admin' ? 'Sign in with your admin account.' : 'Sign in with your instructor account.');
          staff = staffFor(id);
          if (match.r.auth === 'admin' && staff?.role !== 'admin') throw new AppError('forbidden', 403, 'This account is not an admin. Ask an admin to give you the role.');
          if (match.r.auth === 'admin' && d.config.adminRequireMfa && id.aal !== 'aal2') throw new AppError('mfa_required', 403, 'Admin pages need two-step sign-in. Enter the code from your authenticator app to continue.');
          if (match.r.auth === 'staff' && !staff) throw new AppError('forbidden', 403, 'This account is not an instructor yet. Ask an admin to give you the instructor role.');
        }
      } else if (match.r.auth === 'instructor' || match.r.auth === 'editor') {
        // Never open to anonymous visitors: a signed-in instructor or admin (handled above), or the server's instructor key.
        const given = String(req.headers['x-instructor-key'] ?? '');
        // Wrong keys are limited per IP so the key cannot be guessed by trying many values.
        if (given && limiter.blocked(`instructor-key:${ip}`, KEY_ATTEMPTS)) {
          return send(res, 429, { error: { code: 'rate_limited', message: 'Too many wrong instructor keys. Wait 15 minutes and try again.', bn: 'অনেকবার ভুল শিক্ষক-কী দেওয়া হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করো।' } }, { 'retry-after': '900' });
        }
        if (!d.config.instructorKey || !given || !sameSecret(given, d.config.instructorKey)) {
          if (given) limiter.take(`instructor-key:${ip}`, KEY_ATTEMPTS, 15 * 60_000);
          throw new AppError('forbidden', 403, 'Sign in with an instructor or admin account.', undefined, 'শিক্ষক বা অ্যাডমিন অ্যাকাউন্ট দিয়ে সাইন ইন করো।');
        }
      }

      const params: Record<string, string> = {};
      match.r.keys.forEach((k, i) => (params[k] = decodeURIComponent(match.m![i + 1]!)));
      const body = await readJson(req, match.r.maxBody);
      const result = await match.r.handler({ req, params, query: url.searchParams, body, learnerId, email, anonId, signedIn, headers, staff, ip });
      if (result instanceof Download) {
        res.writeHead(200, { ...headers, 'content-type': result.contentType, 'content-disposition': `${result.inline ? 'inline' : 'attachment'}; filename="${result.filename}"`, 'cache-control': result.cacheSeconds ? `public, max-age=${result.cacheSeconds}` : 'no-store', 'x-content-type-options': 'nosniff' });
        return res.end(result.body);
      }
      send(res, req.method === 'POST' && url.pathname === '/api/sessions' ? 201 : 200, result, headers);
    } catch (err) {
      if (err instanceof AppError) return send(res, err.status, { error: { code: err.code, message: err.message, details: err.details, ...(err.bn ? { bn: err.bn } : {}) } }, headers);
      if (err instanceof AuthError) return send(res, 401, { error: { code: err.code, message: err.message } }, headers);
      if (err instanceof StaleStateError) return send(res, 409, { error: { code: err.code, message: err.message } }, headers);
      console.error(err);
      d.alerts?.error(`${req.method} ${url.pathname}`, err);
      send(res, 500, { error: { code: 'internal', message: 'Something went wrong. Nothing was saved.' } }, headers);
    }
  });
}
