// Wires everything from environment variables. With no variables set, the app
// runs fully offline: in-memory data, anonymous learners, reviewed content only.

import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { LearningService } from '../app/service.ts';
import { InstructorService } from '../app/instructor.ts';
import { LearnerService } from '../app/learner.ts';
import { WatchService } from '../app/watch.ts';
import { VideoExtrasService } from '../app/video-extras.ts';
import { AdaptiveQuizService } from '../app/adaptive-quiz.ts';
import { LabService } from '../app/labs.ts';
import { NoteService } from '../app/notes.ts';
import { TutorialService } from '../app/tutorials.ts';
import { ReadingService } from '../reading/service.ts';
import { MasteryService } from '../app/mastery.ts';
import { MemoryStore, type Store } from '../store/store.ts';
import { SupabaseStore } from '../store/supabase.ts';
import { gatewayFromEnv, type FetchLike } from '../ai/gateway.ts';
import { SiteSearch } from '../library/site-search.ts';
import { KnowledgeService } from '../learner/knowledge-service.ts';
import { ConsentService } from '../app/consent.ts';
import { PilotService } from '../app/pilot.ts';
import { VectorIndex, cachedEmbedder, geminiEmbedder, type VectorSearcher } from '../library/hybrid.ts';
import { PgVectorIndex } from '../library/pgvector.ts';
import { AiBudget } from '../ai/budget.ts';
import { AlertService, msUntilDhaka } from '../app/alerts.ts';
import { CertificateService } from '../app/certificates.ts';
import { InterviewService } from '../app/interview.ts';
import { AiPracticeTutor } from '../ai/tutor.ts';
import { CoworkerWriter } from '../ai/coworker.ts';
import { LiveSearch } from '../library/live.ts';
import { anonymousAuth, hybridAuth, supabaseAuth } from './auth.ts';
import { createApp } from './app.ts';
import { AdminService } from '../app/admin.ts';
import { YoutubeSync } from '../app/youtube-sync.ts';
import { NoticeService } from '../app/notices.ts';
import { ClassService } from '../app/classes.ts';
import { QuestionBankService } from '../app/question-bank.ts';
import { ProjectLabService } from '../app/project-lab.ts';
import { VirtualOfficeService } from '../app/virtual-office.ts';
import { TutorialStyleService } from '../app/tutorial-style.ts';
import { DeviceGuard } from '../app/devices.ts';
import { OrderService, PREVIEW_WHILE_PENDING } from '../app/orders.ts';
import { ReviewService } from '../app/reviews.ts';
import { ReferralService } from '../app/referrals.ts';
import { JudgeService } from '../app/judge.ts';
import { ContestService } from '../app/contests.ts';
import { loadBuiltInProblems } from '../content/problems.ts';
import { HomeService } from '../app/home.ts';
import { TeachingService } from '../app/teaching.ts';
import { ReportService } from '../app/reports.ts';
import { RunnerService, judge0Backend, pistonBackend, type FetchLike as RunFetch } from '../app/runner.ts';
import { StudyPlanService } from '../app/study-plan.ts';
import { SearchService } from '../app/search.ts';

const here = dirname(fileURLToPath(import.meta.url));

// Minimal .env loader (no dependency). Real environment variables win.
const envFile = join(here, '../../.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && !(m[1]! in process.env)) process.env[m[1]!] = m[2]!.replace(/^["']|["']$/g, '');
  }
}
const env = process.env;

// SUPABASE_SECRET_KEY (sb_secret_…) is the current name; SUPABASE_SERVICE_ROLE_KEY (legacy JWT) still works.
const serverKey = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const store: Store = env.SUPABASE_URL && serverKey ? new SupabaseStore(env.SUPABASE_URL, serverKey) : new MemoryStore();
// Sign-in: with SUPABASE_URL and SUPABASE_ANON_KEY (the public "publishable" key) sign-in is optional
// (hybrid, also when AUTH_MODE is the old default "anonymous"); AUTH_MODE=supabase makes it required;
// AUTH_MODE=off turns sign-in off.
const publicKey = env.SUPABASE_ANON_KEY || env.SUPABASE_PUBLISHABLE_KEY;
const auth = !env.SUPABASE_URL || !publicKey || env.AUTH_MODE === 'off' ? anonymousAuth()
  : env.AUTH_MODE === 'supabase' ? supabaseAuth(env.SUPABASE_URL, publicKey) : hybridAuth(env.SUPABASE_URL, publicKey);
const gateway = gatewayFromEnv(env, store);
const live = new LiveSearch({ apiKey: env.TAVILY_API_KEY || null, store });

// Practice: the coworker's advice is model-written and verified by code (COWORKER_AI=off keeps the reviewed templates).
const learning = new LearningService(store, { tutor: new AiPracticeTutor(gateway), coworker: env.COWORKER_AI === 'off' ? null : new CoworkerWriter(gateway, store) });
// AI allowances (kept per day in the database, so restarts and cleared cookies don't reset them):
// FREE_DAILY_AI_CALLS per learner, AI_GUEST_DAILY per network for guests, AI_DAILY_CAP model calls site-wide.
// SHARED_COUNTERS=on (needs db/migrations/005_ai_core.sql) makes allowances and strict limits shared by every instance.
const sharedCounters = env.SHARED_COUNTERS === 'on' && store.kind === 'supabase';
const aiBudget = new AiBudget(store, { perLearner: Number(env.FREE_DAILY_AI_CALLS ?? 10), perGuestIp: Number(env.AI_GUEST_DAILY ?? 40), globalDaily: Number(env.AI_DAILY_CAP ?? 3000), shared: sharedCounters });
gateway.setBudget(aiBudget);
const tutorials = new TutorialService(store, join(here, '../../content-kit'));
// Hybrid retrieval: embeddings of every reviewed tutorial section (built by scripts/build-embeddings.ts)
// plus a Gemini embedder for questions. Without the index file or the key, search is keyword-only.
// VECTOR_STORE=pgvector reads the vectors from Supabase (migration 005; load them with
// `npm run embeddings -- --pgvector`) so every instance shares one index without the file.
const vectorIndex: VectorSearcher | null = env.VECTOR_STORE === 'pgvector' && store instanceof SupabaseStore
  ? new PgVectorIndex((name, args) => store.rpc(name, args), { model: env.EMBEDDING_MODEL || 'gemini-embedding-001', dim: Number(env.EMBEDDING_DIM ?? 768), size: Number(env.EMBEDDING_COUNT ?? 0) })
  : VectorIndex.load(env.EMBEDDINGS_INDEX || join(here, '../../data/embeddings/sections.json'));
const embedder = env.GEMINI_API_KEY && vectorIndex
  ? cachedEmbedder(geminiEmbedder(env.GEMINI_API_KEY, fetch as unknown as FetchLike, { model: vectorIndex.model, dim: vectorIndex.dim }))
  : null;
const siteSearch = new SiteSearch(tutorials, { index: vectorIndex, embedder });
// Grounding check after the validator: words (IDF-weighted) by default; GROUNDING_MODE=embedding or judge adds more.
const groundingMode = env.GROUNDING_MODE === 'judge' || env.GROUNDING_MODE === 'embedding' || env.GROUNDING_MODE === 'lexical' ? env.GROUNDING_MODE : undefined;
// Learner model: BKT over the concept graph (tutorial prerequisites + lesson concepts).
// BKT_PARAMS points at parameters fitted on real logs (scripts/fit_bkt.py); defaults otherwise.
const knowledge = new KnowledgeService(store, tutorials, { paramsFile: env.BKT_PARAMS || join(here, '../../data/bkt-params.json') });
const adaptiveQuiz = new AdaptiveQuizService(store, tutorials);
adaptiveQuiz.setKnowledge(knowledge);
// Guardian consent: learners under 18 are profiled (lesson adaptation, learner model) only with a
// guardian's consent. CONSENT_DEFAULT=deny also treats "age not stated" as a minor (school deployments).
const consent = new ConsentService(store, { unknownAge: env.CONSENT_DEFAULT === 'deny' ? 'deny' : 'allow' });
// Pilot study (pilot/README.md): learners assigned to the "standard" arm get the same content
// without personalisation (no lesson adaptation, no learner model). Set by scripts/pilot-assign.ts.
const profilingAllowed = async (id: string) => {
  const c = await consent.profilingAllowed(id);
  if (!c.allowed) return c;
  const arm = await store.getDoc('pilot_arm', id).catch(() => undefined);
  return arm?.data?.arm === 'standard' ? { allowed: false, reason: 'pilot_standard_arm' } : c;
};
knowledge.setConsentCheck(profilingAllowed);
// Online learning pilot: PILOT_OPEN=on opens /pilot.html (PILOT_ENROLL_UNTIL, PILOT_CLOSES_AT as ISO
// times; PILOT_POST_AFTER_DAYS, default 5). Off by default.
const pilotItems = join(here, '../../pilot/tests/items.json');
const pilot = existsSync(pilotItems) ? new PilotService(store, pilotItems, {
  open: env.PILOT_OPEN === 'on',
  enrollUntil: env.PILOT_ENROLL_UNTIL || null,
  closesAt: env.PILOT_CLOSES_AT || null,
  postAfterDays: Number(env.PILOT_POST_AFTER_DAYS ?? 5),
  allowGuests: auth.mode === 'anonymous',
}) : undefined;
const reading = new ReadingService(store, gateway, live, {
  dailyAiLimit: Number(env.FREE_DAILY_AI_CALLS ?? 10),
  budget: aiBudget,
  siteSearch,
  grounding: { mode: groundingMode, embedder, weight: (t) => tutorials.termWeight(t) },
});
reading.setConsentCheck(profilingAllowed);
const instructor = new InstructorService(store, { minGroup: Number(env.MIN_GROUP_SIZE ?? 3) });
const learner = new LearnerService(store, reading, learning);
const labs = new LabService(store);
const extras = new VideoExtrasService(store);
const watch = new WatchService(store, extras);
// Premium videos play on at most MAX_DEVICES devices per account (default 2).
const devices = new DeviceGuard(store, { max: Number(env.MAX_DEVICES ?? 2) || 2 });
watch.setDeviceGuard(devices);
// Admins: everyone in ADMIN_EMAILS, plus people an admin gives the role in the admin site.
const admin = new AdminService(store, tutorials, watch, { adminEmails: (env.ADMIN_EMAILS ?? '').split(','), youtubeKey: env.YOUTUBE_API_KEY || null, seedPlannedCourses: env.SEED_PLANNED_COURSES !== 'false' });
const notices = new NoticeService(store);
const classes = new ClassService(store, tutorials, extras, { minGroup: Number(env.MIN_GROUP_SIZE ?? 3), notices });
// Alerts to the team's phone (Telegram and/or a webhook); off until the variables are set.
const alerts = new AlertService({ telegramToken: env.TELEGRAM_BOT_TOKEN || null, telegramChatId: env.TELEGRAM_CHAT_ID || null, webhookUrl: env.ALERT_WEBHOOK_URL || null, site: env.SITE_NAME || 'Loop & Logic' });
const referrals = new ReferralService(store, admin, { notices });
const orders = new OrderService(store, admin, { notices, referrals, onSubmit: (o) => alerts.payment(o) });
const reviews = new ReviewService(store, {
  access: (learnerId, courseId) => admin.hasAccess(learnerId, courseId),
  watched: (learnerId, courseId) => watch.watchedCount(courseId, learnerId),
  onNew: (r) => void alerts.send(`⭐ New review, ${r.stars}/5 for “${r.courseTitle}” by ${r.name}${r.text ? `: ${r.text.slice(0, 160)}` : ''}`),
});
watch.setPendingPreview((learnerId, courseId) => orders.previewWhilePending(learnerId, courseId), PREVIEW_WHILE_PENDING);
const certificates = new CertificateService({ store, watch, ruleFor: (id) => admin.certificateRule(id) });
const interview = new InterviewService(store);
// Code runner (an outside sandbox; student code never runs on this server):
// - JUDGE0_RAPIDAPI_KEY alone → Judge0 CE on RapidAPI
// - RUNNER_URL (+ RUNNER_KEY) → a self-hosted Judge0, or Piston with RUNNER_KIND=piston
const runFetch = fetch as unknown as RunFetch;
const rapidKey = env.JUDGE0_RAPIDAPI_KEY || '';
const runnerUrl = env.RUNNER_URL || (rapidKey ? 'https://judge0-ce.p.rapidapi.com' : '');
const runBackend = !runnerUrl ? null
  : env.RUNNER_KIND === 'piston' ? pistonBackend({ url: runnerUrl, key: env.RUNNER_KEY || undefined, fetchImpl: runFetch })
  : judge0Backend({ url: runnerUrl, key: rapidKey || env.RUNNER_KEY || undefined, host: rapidKey ? new URL(runnerUrl).host : undefined, fetchImpl: runFetch });
// Practice problems use the same sandbox: one run per submission (the whole test file at once).
// JUDGE_DAILY_LIMIT caps grading runs for the whole site per day; on the free RapidAPI plan, keep
// RUNNER_DAILY_LIMIT + JUDGE_DAILY_LIMIT within the plan's daily quota.
const judge = new JudgeService(store, runBackend, loadBuiltInProblems(join(here, '../../content-kit')), {
  siteDaily: Number(env.JUDGE_DAILY_LIMIT ?? (rapidKey ? 40 : 3000)), perHour: Number(env.JUDGE_PER_HOUR ?? 30), perDay: Number(env.JUDGE_PER_DAY ?? 100),
  audit: (actor, action, target, detail) => admin.logAudit(actor, action, target, detail),
});
const contests = new ContestService(store, judge, { audit: (actor, action, target, detail) => admin.logAudit(actor, action, target, detail) });
await Promise.all([judge.init(), contests.init()]).catch((e) => console.warn(`practice problems: ${(e as Error).message}`));
// Classes: coding problems in assignments, class leaderboards and class-only contests.
classes.setCoding(judge, contests);
contests.setClassLink(classes);
judge.setClassAccess((problemId, learnerId) => classes.problemSetFor(problemId, learnerId));
const runner = new RunnerService(runBackend, tutorials, { dailyLimit: Number(env.RUNNER_DAILY_LIMIT ?? (rapidKey ? 45 : 2000)), perHour: Number(env.RUNNER_PER_HOUR ?? 30), perDay: Number(env.RUNNER_PER_DAY ?? 80) });
const search = new SearchService(tutorials, admin);
await admin.init().catch((e) => console.warn(`admin: could not load admin content: ${(e as Error).message}`));
// Subscribers, video and playlist counts, and the built-in course playlists, kept live from YouTube.
const youtube = new YoutubeSync(store, { youtubeKey: env.YOUTUBE_API_KEY || null, notify: (text) => alerts.send(text) });
await youtube.init().catch((e) => console.warn(`youtube sync: ${(e as Error).message}`));

const server = createApp({
  learning,
  reading,
  instructor,
  learner,
  notes: new NoteService(store, tutorials),
  labs,
  watch,
  extras,
  adaptiveQuiz,
  knowledge,
  consent,
  pilot,
  sharedLimits: sharedCounters,
  tutorials,
  mastery: new MasteryService(store, tutorials),
  admin,
  youtube,
  classes,
  questionBank: new QuestionBankService(store, tutorials),
  // PROJECT_REVIEWS_DAILY: AI reviews of uploaded projects per learner per day (default 6); checks-only reviews are unlimited.
  certificates, interview, alerts,
  projectLab: new ProjectLabService(store, { gateway, budget: aiBudget, dailyReviews: Number(env.PROJECT_REVIEWS_DAILY ?? 6) }),
  // AI rewording, Clowd's unscripted answers and rubric judging share each learner's daily AI allowance.
  virtualOffice: new VirtualOfficeService(store, { ai: { gateway, allow: (id, client) => reading.useAi(id, client) } }),
  tutorialStyle: new TutorialStyleService(store, gateway, reading, tutorials),
  devices,
  orders,
  reviews,
  referrals,
  judge,
  contests,
  home: new HomeService({ store, tutorials, watch, orders, judge, contests, classes }),
  teaching: new TeachingService({ store, admin, watch, orders, certificates, classes }),
  reports: new ReportService(store, Object.entries(env).filter(([key]) => /KEY|SECRET|TOKEN|PASSWORD/.test(key)).map(([, value]) => value ?? '').filter((value) => value.length >= 8)),
  runner,
  search,
  studyPlan: new StudyPlanService(store, tutorials),
  store,
  notices,
  auth,
  labModelFile: join(here, '../../content-kit/tools/lab-model.mjs'),
  publicDir: join(here, '../../web'),
  config: {
    supabaseUrl: env.SUPABASE_URL ?? null,
    supabaseAnonKey: publicKey ?? null,
    aiDescription: gateway.describe(),
    liveSearch: live.enabled,
    storeKind: store.kind,
    instructorKey: env.INSTRUCTOR_KEY || null,
    // Rate limits use the visitor's real IP: on Render one proxy adds it to x-forwarded-for.
    trustedProxyHops: env.TRUSTED_PROXY_HOPS !== undefined && env.TRUSTED_PROXY_HOPS !== '' ? Number(env.TRUSTED_PROXY_HOPS) : (env.RENDER ? 1 : 0),
    trustCloudflare: env.TRUST_CLOUDFLARE === 'true',
    adminRequireMfa: env.ADMIN_REQUIRE_MFA === 'true',
    editLocked: !env.INSTRUCTOR_KEY,
    // Fake demo learners only on a local or test server, and only when asked for.
    allowSeed: env.ALLOW_DEMO_SEED === 'true' && !(env.SITE_URL || env.RENDER || env.NODE_ENV === 'production'),
    freeDailyAi: Number(env.FREE_DAILY_AI_CALLS ?? 10),
    siteUrl: env.SITE_URL || null,
  },
});

const port = Number(env.PORT ?? 8787);
// Hosting platforms set PORT and need the app reachable from outside; locally stay on 127.0.0.1.
const host = env.HOST ?? (env.RENDER || env.PORT ? '0.0.0.0' : '127.0.0.1');
server.listen(port, host, () => {
  console.log(`Loop & Logic running at http://${host}:${port}`);
  console.log(`  data:        ${store.kind}${store.kind === 'memory' ? ' (resets on restart)' : ''}`);
  console.log(`  sign-in:     ${auth.mode}`);
  console.log(`  AI:          ${gateway.describe()}`);
  console.log(`  run code:    ${runBackend ? `${runBackend.name} at ${new URL(runnerUrl).host} (site limit ${Number(env.RUNNER_DAILY_LIMIT ?? (rapidKey ? 45 : 2000))}/day)` : 'off (set JUDGE0_RAPIDAPI_KEY or RUNNER_URL); unchanged examples still show their output'}`);
  console.log(`  tutorials:   ${tutorials.list('en').totals.topics} topics, ${tutorials.list('en').totals.labs} labs`);
  console.log(`  live search: ${live.enabled ? 'on (approved sites only)' : 'off'}`);
  console.log(`  retrieval:   ${siteSearch.mode}${vectorIndex ? ` (${vectorIndex instanceof PgVectorIndex ? 'pgvector' : `${vectorIndex.size} section vectors`}, ${vectorIndex.model})` : ' (no vector index: run scripts/build-embeddings.ts)'}; grounding check ${groundingMode ?? (embedder ? 'embedding' : 'lexical')}`);
  console.log(`  pilot:       ${pilot?.open ? `open (post-test after ${pilot.postAfterDays} days${pilot.enrollUntil ? `, joins until ${pilot.enrollUntil}` : ''})` : 'closed (PILOT_OPEN=on to open /pilot.html)'}`);
  console.log(`  counters:    ${sharedCounters ? 'shared across instances (database)' : 'per process (set SHARED_COUNTERS=on after migration 005 for several instances)'}`);
  console.log(`  learner model: ${knowledge.graph.size} concepts, ${knowledge.graph.edges} prerequisite edges (BKT)`);
  console.log(`  instructor:  ${env.INSTRUCTOR_KEY ? 'key required' : 'open (set INSTRUCTOR_KEY before sharing)'}`);
  console.log(`  admin:       ${(env.ADMIN_EMAILS ?? '').split(',').filter((e) => e.trim()).length} email(s) in ADMIN_EMAILS; YouTube import and live numbers ${env.YOUTUBE_API_KEY ? 'on' : 'off (set YOUTUBE_API_KEY)'}`);
  console.log(`  alerts:      ${alerts.enabled ? [alerts.channels.telegram ? 'Telegram' : null, alerts.channels.webhook ? 'webhook' : null].filter(Boolean).join(' + ') : 'off (set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID, or ALERT_WEBHOOK_URL)'}`);
  if (alerts.enabled) void alerts.send(`✅ Server started (${store.kind} data, ${auth.mode} sign-in).`);
  // Build the AI Teacher's search index now, so the first question doesn't wait for it.
  setTimeout(() => { const t = Date.now(); tutorials.searchSections(''); console.log(`  AI search:   tutorial index ready in ${Date.now() - t} ms`); }, 0);
});

// Every 5 minutes: send grouped error alerts and warn when the site-wide AI allowance runs low.
setInterval(async () => {
  alerts.flushErrors();
  const t = await aiBudget.today().catch(() => null);
  if (t) alerts.aiUsage(t.calls, t.cap);
}, 5 * 60_000).unref();

// Daily summary at 21:00 Bangladesh time.
async function dailySummary() {
  try {
    const today = new Date(Date.now() + 6 * 3_600_000).toISOString().slice(0, 10); // Bangladesh date
    const since = new Date(`${today}T00:00:00+06:00`).toISOString();
    const [ai, list, issued, users] = await Promise.all([aiBudget.today(), orders.adminList('all'), certificates.issuedSince(since), admin.users().then((u) => u.users).catch(() => [] as { firstSeen: string | null }[])]);
    const all = list.orders as unknown as { createdAt: string; decidedAt?: string; status: string; total: number }[];
    await alerts.daily({
      aiCalls: ai.calls, aiCap: ai.cap, pendingOrders: list.counts.pending ?? 0,
      newOrders: all.filter((o) => o.createdAt >= since).length,
      revenueToday: all.filter((o) => o.status === 'approved' && (o.decidedAt ?? '') >= since).reduce((n, o) => n + (o.total || 0), 0),
      certificates: issued, newMembers: users.filter((u) => u.firstSeen && u.firstSeen >= since).length,
    });
  } catch (e) { console.error('daily summary failed', e); }
  setTimeout(dailySummary, msUntilDhaka(21, 0)).unref();
}
if (alerts.enabled) setTimeout(dailySummary, msUntilDhaka(21, 0)).unref();
