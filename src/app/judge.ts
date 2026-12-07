// Practice problems graded by hidden test cases, a public leaderboard, and the grading behind
// contests (src/app/contests.ts).
//
// - Student code never runs on this server: the whole test file goes to the same outside sandbox
//   as the in-page code runner (Judge0 or Piston), in ONE run per submission. The output must have
//   one line per test case; the first line that differs tells which case failed.
// - Viewing problems needs no account. Running and submitting need a signed-in student, with
//   per-student and site-wide daily limits so a free sandbox plan is not used up.
// - The leaderboard shows a public name the student chooses (never an email or real name), and
//   only students who chose one. Many Code Champs students are children, so it is opt-in.
// - Identical code for the same problem is graded once and then answered from memory for a while.

import { createHash, randomUUID } from 'node:crypto';
import { AppError } from './service.ts';
import type { DocRow, Store } from '../store/store.ts';
import { RUN_LANGUAGES, LIMITS, type RunBackend, type RunLanguage, type RunResult } from './runner.ts';
import { DIFFICULTIES, PROBLEM_LEVELS, testFile, type Bi, type Difficulty, type Problem, type ProblemLevel, type TestCase } from '../content/problems.ts';

type Lang = 'en' | 'bn';
type Json = Record<string, any>;
export type Verdict = 'accepted' | 'wrong_answer' | 'time_limit' | 'runtime_error' | 'compile_error';
const pick = (b: Bi | null | undefined, lang: Lang) => (b ? (lang === 'bn' && b.bn) || b.en : '');
const bad = (msg: string, bn?: string) => new AppError('bad_input', 400, msg, undefined, bn);
const isLang = (v: unknown): v is RunLanguage => typeof v === 'string' && (RUN_LANGUAGES as string[]).includes(v);
const clip = (s: string | null | undefined, n: number) => (!s ? '' : s.length > n ? `${s.slice(0, n)}…` : s);
const MAX_OUTPUT = 400_000;
const KEEP_SUBMISSIONS = 300;
/** Practice feedback shows the failing case's input when it is at most this long. */
const SHOW_CASE = 400;

/** One answer line: spaces between words and at the ends do not matter. */
export const sameLine = (a: string, b: string) => a.trim().split(/\s+/).join(' ') === b.trim().split(/\s+/).join(' ');
const tokens = (s: string) => s.split(/\s+/).filter(Boolean);

/**
 * Compares a program's output with the expected answers (one line per case). Accepted when every line
 * matches, or when the words match overall (so a stray blank line is forgiven). Otherwise says which
 * case failed first.
 */
export function compareOutput(stdout: string, cases: TestCase[]) {
  const lines = stdout.replace(/\r\n?/g, '\n').split('\n');
  while (lines.length && !lines[lines.length - 1]!.trim()) lines.pop();
  for (let i = 0; i < cases.length; i++) {
    const got = lines[i];
    if (got === undefined || !sameLine(got, cases[i]!.out)) {
      const a = tokens(stdout), b = tokens(cases.map((c) => c.out).join('\n'));
      if (a.length === b.length && a.every((x, k) => x === b[k])) return { ok: true, passed: cases.length, failed: null as number | null, got: null as string | null, extra: false };
      return { ok: false, passed: i, failed: i + 1, got: got ?? null, extra: false };
    }
  }
  if (lines.length > cases.length) return { ok: false, passed: cases.length, failed: null, got: lines[cases.length] ?? '', extra: true };
  return { ok: true, passed: cases.length, failed: null, got: null, extra: false };
}

/** What a contest needs from the judge, and what the judge asks of contests (see contests.ts). */
export interface ContestGate {
  /** Throws unless the contest is running, has this problem, and (a class contest) the student is in the class. Returns minutes since the start. */
  enter(contestId: string, problemId: string, learnerId: string): Promise<{ minute: number }>;
  /** Has every contest that uses this contest-only problem ended (so it can join practice)? */
  released(problemId: string): boolean;
  /** Is this problem in this contest, has the contest started, and (a class contest) is the student in the class? */
  open(problemId: string, contestId: string, learnerId: string): Promise<boolean>;
  record(contestId: string, entry: { learnerId: string; handle: string; problemId: string; verdict: Verdict; at: string; minute: number }): Promise<void>;
}

export interface JudgeOptions {
  now?: () => Date;
  /** Runs + submissions per student per hour and per day, and sandbox runs for the whole site per day. */
  perHour?: number;
  perDay?: number;
  siteDaily?: number;
  audit?: (actor: string, action: string, target: string, detail: Json) => Promise<void>;
}

interface Solve { learnerId: string; problemId: string; points: number; level: ProblemLevel; at: string }
interface SubRow { id: string; problemId: string; contestId: string | null; language: RunLanguage; verdict: Verdict; passed: number; total: number; failed: number | null; timeMs: number | null; at: string }
interface Player { handle: string; hidden: boolean; changedAt: string }

const HANDLE = /^[A-Za-z][A-Za-z0-9_]{2,19}$/;
const RESERVED = /^(admin|administrator|mod|moderator|support|staff|teacher|instructor|loop|logic|loopnlogic|loopandlogic|official|root|system|null|undefined|anonymous)$/i;
const RUDE = /(fuck|shit|bitch|cunt|dick|porn|sex|nude|kutta|harami|magi|choda|chudi|bal(?![a-z]))/i;

export class JudgeService {
  private readonly store: Store;
  private readonly backend: RunBackend | null;
  private readonly now: () => Date;
  private readonly perHour: number;
  private readonly perDay: number;
  private readonly siteDaily: number;
  private readonly audit: NonNullable<JudgeOptions['audit']>;
  private readonly builtIn: Problem[];
  private custom = new Map<string, Problem>();
  private hiddenBuiltIn = new Set<string>();
  private solves = new Map<string, Solve>(); // "learner:problem" → first accepted
  private players = new Map<string, Player>(); // learnerId → public name
  private gate: ContestGate | null = null;
  private recent = new Map<string, number[]>();
  private day = '';
  private dayCount = 0;
  private cache = new Map<string, { verdict: Verdict; passed: number; failed: number | null; got: string | null; extra: boolean; compileOutput: string; stderr: string; timeMs: number | null; at: number; stdout?: string }>();
  private locks = new Map<string, Promise<unknown>>();
  private ready: Promise<void> | null = null;

  constructor(store: Store, backend: RunBackend | null, builtIn: Problem[], opts: JudgeOptions = {}) {
    this.store = store;
    this.backend = backend;
    this.builtIn = builtIn;
    this.now = opts.now ?? (() => new Date());
    this.perHour = opts.perHour ?? 30;
    this.perDay = opts.perDay ?? 100;
    this.siteDaily = opts.siteDaily ?? 2000;
    this.audit = opts.audit ?? (async () => {});
  }

  setContestGate(gate: ContestGate) { this.gate = gate; }
  private classAccess: ((problemId: string, learnerId: string) => Promise<boolean>) | null = null;
  /** Lets a class's students open a problem their teacher set as an assignment (even one not in practice). */
  setClassAccess(fn: (problemId: string, learnerId: string) => Promise<boolean>) { this.classAccess = fn; }

  /** Loads custom problems, solves and public names (once). */
  init() {
    this.ready ??= (async () => {
      const [custom, solves, players, settings] = await Promise.all([this.store.listDocs('problem'), this.store.listDocs('solve'), this.store.listDocs('player'), this.store.getDoc('judge', 'settings')]);
      for (const d of custom) this.custom.set(d.id, this.fromDoc(d));
      for (const d of solves) this.solves.set(d.id, d.data as Solve);
      for (const d of players) if (d.data.handle) this.players.set(d.id, d.data as Player);
      for (const id of (settings?.data.hiddenBuiltIn ?? []) as string[]) this.hiddenBuiltIn.add(id);
    })();
    return this.ready;
  }

  private async locked<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const prev = this.locks.get(key) ?? Promise.resolve();
    const run = prev.catch(() => {}).then(fn);
    this.locks.set(key, run);
    try { return await run; } finally { if (this.locks.get(key) === run) this.locks.delete(key); }
  }

  status() {
    return { enabled: Boolean(this.backend), languages: this.backend ? RUN_LANGUAGES : [], perHour: this.perHour, perDay: this.perDay };
  }

  // ── problems ──
  private all(): Problem[] {
    return [...this.builtIn.map((p) => ({ ...p, hidden: this.hiddenBuiltIn.has(p.id) })), ...this.custom.values()];
  }
  /** Has this student solved this problem (class assignments)? */
  solved(learnerId: string, problemId: string) { return this.solves.has(`${learnerId}:${problemId}`); }
  /** Points, problems solved (all time and this month) and the latest submission, for each of these students (teachers). */
  async studentStats(learnerIds: string[]) {
    await this.init();
    const month = this.dhakaMonth(this.now().toISOString());
    const out: Record<string, { handle: string | null; hidden: boolean; points: number; solved: number; monthPoints: number; last: { problemId: string; title: string; verdict: Verdict; at: string } | null }> = {};
    for (const id of learnerIds) out[id] = { handle: this.players.get(id)?.handle ?? null, hidden: this.players.get(id)?.hidden ?? false, points: 0, solved: 0, monthPoints: 0, last: null };
    for (const s of this.solves.values()) {
      const r = out[s.learnerId];
      if (!r) continue;
      r.points += s.points; r.solved += 1;
      if (this.dhakaMonth(s.at) === month) r.monthPoints += s.points;
    }
    await Promise.all(learnerIds.map(async (id) => {
      const h = (await this.history(id))[0];
      if (h) out[id]!.last = { problemId: h.problemId, title: this.find(h.problemId)?.title.en ?? h.problemId, verdict: h.verdict, at: h.at };
    }));
    return out;
  }
  /** One student's recent submissions (for their teacher). */
  async submissionsOf(learnerId: string, limit = 30) {
    return (await this.history(learnerId)).slice(0, limit).map((s) => ({ ...s, title: this.find(s.problemId)?.title.en ?? s.problemId }));
  }
  /** May this teacher put this problem in an assignment or class contest? Practice problems and their own. */
  canAssign(id: string, ownerId: string, admin: boolean) {
    const p = this.find(id) as (Problem & { ownerId?: string | null }) | undefined;
    if (!p) return false;
    return admin ? !p.hidden || p.custom : this.inPractice(p) || (Boolean(p.ownerId) && p.ownerId === ownerId);
  }
  /** Practice problems to pick from (assignments, contests). */
  pickList(lang: Lang, ownerId?: string) {
    return this.all().filter((p) => this.inPractice(p) || (ownerId && (p as Problem & { ownerId?: string }).ownerId === ownerId))
      .map((p) => ({ id: p.id, title: pick(p.title, lang), level: p.level, points: p.points, custom: p.custom, contestOnly: p.contestOnly }));
  }

  /** Problems in the practice list, for page titles and the sitemap. */
  publicProblems() { return this.all().filter((p) => this.inPractice(p)).map((p) => ({ id: p.id, title: p.title.en, statement: p.statement.en, level: p.level })); }
  /** Any problem, visible or not (contests and the admin site). */
  find(id: string) { return this.all().find((p) => p.id === id); }
  /** In the practice list: not hidden, and a contest-only problem only after its contests ended. */
  private inPractice(p: Problem) { return !p.hidden && (!p.contestOnly || (this.gate?.released(p.id) ?? false)); }
  /** In practice, in a contest the student may enter, the teacher's own, or set in one of the student's classes. */
  private async reachable(id: string, learnerId: string, contestId?: string | null) {
    const p = this.find(id);
    if (!p) return null;
    if (contestId && this.gate && await this.gate.open(id, contestId, learnerId)) return p;
    if (this.inPractice(p)) return p;
    const q = this.custom.get(id) as (Problem & { ownerId?: string | null }) | undefined;
    if (!q) return null;
    if (q.ownerId && q.ownerId === learnerId) return q;
    return this.classAccess && await this.classAccess(id, learnerId) ? q : null;
  }
  private solvedBy(problemId: string) { let n = 0; for (const s of this.solves.values()) if (s.problemId === problemId) n++; return n; }

  private card(p: Problem, lang: Lang, learnerId: string, tried: Set<string>) {
    const solved = this.solves.has(`${learnerId}:${p.id}`);
    return { id: p.id, title: pick(p.title, lang), level: p.level, difficulty: p.difficulty, points: p.points, tags: p.tags, solvedBy: this.solvedBy(p.id), mine: solved ? 'solved' : tried.has(p.id) ? 'tried' : null };
  }

  async list(learnerId: string, signedIn: boolean, lang: Lang) {
    await this.init();
    const tried = signedIn ? new Set((await this.history(learnerId)).map((s) => s.problemId)) : new Set<string>();
    return {
      problems: this.all().filter((p) => this.inPractice(p)).map((p) => this.card(p, lang, learnerId, tried)),
      me: signedIn ? this.meSummary(learnerId) : null,
      judge: this.status(),
    };
  }

  async problem(id: string, learnerId: string, signedIn: boolean, lang: Lang, contestId?: string | null) {
    await this.init();
    const p = await this.reachable(id, learnerId, contestId);
    if (!p) throw new AppError('not_found', 404, 'No such problem.', undefined, 'এমন কোনো প্রবলেম নেই।');
    const mine = signedIn ? (await this.history(learnerId)).filter((s) => s.problemId === id).slice(0, 20) : [];
    const inContest = Boolean(contestId && this.gate && await this.gate.open(id, contestId, learnerId));
    return {
      id: p.id, title: pick(p.title, lang), level: p.level, difficulty: p.difficulty, points: p.points, tags: p.tags,
      statement: pick(p.statement, lang), input: pick(p.input, lang), output: pick(p.output, lang),
      // No hints during a contest.
      hint: inContest ? null : pick(p.hint, lang) || null,
      sample: p.sample, starter: p.starter, tests: p.tests.length,
      solved: this.solves.has(`${learnerId}:${p.id}`), solvedBy: this.solvedBy(p.id), mine,
      contest: inContest ? contestId : null, judge: this.status(),
    };
  }

  // ── running and grading ──
  private dhakaDay() { return new Date(this.now().getTime() + 6 * 3_600_000).toISOString().slice(0, 10); }
  private take(learnerId: string) {
    const nowMs = this.now().getTime();
    const day = this.dhakaDay();
    if (day !== this.day) { this.day = day; this.dayCount = 0; }
    const mine = (this.recent.get(learnerId) ?? []).filter((t) => nowMs - t < 24 * 3_600_000);
    if (mine.filter((t) => nowMs - t < 3_600_000).length >= this.perHour) throw new AppError('judge_limit', 429, `You can run or submit ${this.perHour} times an hour. Try again a little later.`, undefined, `এক ঘণ্টায় ${this.perHour} বার চালানো বা জমা দেওয়া যায়। একটু পরে আবার চেষ্টা করো।`);
    if (mine.length >= this.perDay) throw new AppError('judge_limit', 429, `You have used today's ${this.perDay} runs and submissions. They reset at midnight (Dhaka time).`, undefined, `আজকের ${this.perDay}টি চালানো আর জমা দেওয়া শেষ। রাত ১২টায় (ঢাকা সময়) আবার শুরু হবে।`);
    if (this.dayCount >= this.siteDaily) throw new AppError('judge_daily', 429, 'Today\'s grading runs for the whole site are used up. They reset at midnight (Dhaka time).', undefined, 'আজ পুরো সাইটের গ্রেডিং শেষ। রাত ১২টায় (ঢাকা সময়) আবার শুরু হবে।');
    mine.push(nowMs);
    this.recent.set(learnerId, mine);
    this.dayCount++;
    return () => { mine.pop(); this.dayCount = Math.max(0, this.dayCount - 1); }; // a failed sandbox call is not counted
  }

  private checkCode(body: Json) {
    const language = body?.language;
    if (!isLang(language)) throw bad('Choose a language: C, C++, Java or Python.', 'ভাষা বেছে নাও: C, C++, Java বা Python।');
    const code = typeof body.code === 'string' ? body.code : '';
    if (!code.trim()) throw bad('Write your code first.', 'আগে কোড লেখো।');
    if (code.length > LIMITS.code) throw bad(`Code is limited to ${LIMITS.code.toLocaleString('en')} characters.`);
    return { language, code };
  }

  private async execute(learnerId: string, language: RunLanguage, code: string, cases: TestCase[], salt: string) {
    if (!this.backend) throw new AppError('judge_off', 503, 'Grading is not switched on yet. The site needs a code sandbox (see README: JUDGE0_RAPIDAPI_KEY or RUNNER_URL).', undefined, 'গ্রেডিং এখনো চালু হয়নি।');
    const key = createHash('sha256').update(`${salt}\0${language}\0${code}`).digest('hex');
    const hit = this.cache.get(key);
    if (hit && this.now().getTime() - hit.at < 30 * 60_000) return { ...hit, cached: true };
    const undo = this.take(learnerId);
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 30_000);
    let r: RunResult;
    try {
      r = await this.backend.run(language, code, testFile(cases), ctl.signal, { maxOutput: MAX_OUTPUT });
    } catch (e) {
      undo();
      if (e instanceof AppError) throw e;
      throw new AppError('judge_failed', 502, ctl.signal.aborted ? 'The code sandbox took too long to answer. Try again.' : 'The code sandbox could not be reached. Try again in a minute.', undefined, 'কোড স্যান্ডবক্সে পৌঁছানো গেল না। এক মিনিট পরে আবার চেষ্টা করো।');
    } finally { clearTimeout(timer); }
    if (r.status === 'error') { undo(); throw new AppError('judge_failed', 502, 'The code sandbox could not run this program. Try again in a minute.'); }
    const cmp = compareOutput(r.stdout, cases);
    const verdict: Verdict = r.status === 'compile_error' ? 'compile_error' : r.status === 'timeout' ? 'time_limit' : r.status === 'runtime_error' ? 'runtime_error' : cmp.ok ? 'accepted' : 'wrong_answer';
    const out = {
      verdict, passed: verdict === 'compile_error' ? 0 : cmp.passed, failed: verdict === 'wrong_answer' ? cmp.failed : null, got: verdict === 'wrong_answer' ? cmp.got : null, extra: verdict === 'wrong_answer' && cmp.extra,
      compileOutput: clip(r.compileOutput, 3000), stderr: clip(r.stderr, 1500), timeMs: r.timeMs, at: this.now().getTime(),
      stdout: r.stdout,
    };
    // Short outputs are kept too, so a sample run answered from memory still shows each line.
    this.cache.set(key, { ...out, stdout: out.stdout.length <= 20_000 ? out.stdout : undefined } as typeof out);
    if (this.cache.size > 500) this.cache.delete(this.cache.keys().next().value!);
    return { ...out, cached: false };
  }

  /** Runs the code on the problem's sample cases and shows each output beside the expected one. */
  async run(id: string, learnerId: string, signedIn: boolean, body: Json, contestId?: string | null) {
    await this.init();
    if (!signedIn) throw new AppError('unauthenticated', 401, 'Sign in to run your code.', undefined, 'কোড চালাতে সাইন ইন করো।');
    const p = await this.reachable(id, learnerId, contestId);
    if (!p) throw new AppError('not_found', 404, 'No such problem.');
    const { language, code } = this.checkCode(body);
    const r = await this.execute(learnerId, language, code, p.sample, `sample:${p.id}:${this.digest(p.sample)}`);
    const lines = ((r as Json).stdout ?? '').replace(/\r\n?/g, '\n').split('\n');
    return {
      verdict: r.verdict, passed: r.passed, total: p.sample.length, compileOutput: r.compileOutput, stderr: r.stderr, timeMs: r.timeMs,
      cases: p.sample.map((c, i) => ({ in: c.in, expected: c.out, got: (r as Json).stdout === undefined ? null : lines[i] ?? '', ok: (r as Json).stdout === undefined ? r.verdict === 'accepted' : sameLine(lines[i] ?? '', c.out) })),
    };
  }

  private digest(cases: TestCase[]) { return createHash('sha256').update(JSON.stringify(cases)).digest('hex').slice(0, 16); }

  /** Grades the code on the hidden cases, records the submission, and the first solve earns the points. */
  async submit(id: string, learnerId: string, signedIn: boolean, body: Json) {
    await this.init();
    if (!signedIn) throw new AppError('unauthenticated', 401, 'Sign in to submit.', undefined, 'জমা দিতে সাইন ইন করো।');
    const contestId = typeof body.contest === 'string' && body.contest ? body.contest : null;
    let minute = 0;
    let handle = '';
    if (contestId) {
      if (!this.gate) throw new AppError('not_found', 404, 'No such contest.');
      handle = this.players.get(learnerId)?.handle ?? '';
      if (!handle) throw new AppError('need_handle', 400, 'Choose a public name first. It is shown on the contest standings instead of your email.', undefined, 'আগে একটা পাবলিক নাম বেছে নাও। কনটেস্টের র‍্যাঙ্কিংয়ে তোমার ইমেইলের বদলে এই নাম দেখাবে।');
      minute = (await this.gate.enter(contestId, id, learnerId)).minute;
    }
    const p = await this.reachable(id, learnerId, contestId);
    if (!p) throw new AppError('not_found', 404, 'No such problem.');
    const { language, code } = this.checkCode(body);
    const r = await this.execute(learnerId, language, code, p.tests, `tests:${p.id}:${this.digest(p.tests)}`);
    const at = this.now().toISOString();
    const subId = randomUUID();
    const first = r.verdict === 'accepted' && !this.solves.has(`${learnerId}:${p.id}`);
    const row: SubRow = { id: subId, problemId: p.id, contestId, language, verdict: r.verdict, passed: r.passed, total: p.tests.length, failed: r.failed, timeMs: r.timeMs, at };
    await this.locked(`subs:${learnerId}`, async () => {
      const items = await this.history(learnerId);
      await this.store.putDoc({ kind: 'subs', id: learnerId, data: { learnerId, items: [row, ...items].slice(0, KEEP_SUBMISSIONS) }, updatedAt: at });
    });
    await this.store.putDoc({ kind: 'subcode', id: subId, data: { learnerId, problemId: p.id, language, code }, updatedAt: at });
    if (first) {
      const solve: Solve = { learnerId, problemId: p.id, points: p.points, level: p.level, at };
      this.solves.set(`${learnerId}:${p.id}`, solve);
      await this.store.putDoc({ kind: 'solve', id: `${learnerId}:${p.id}`, data: solve, updatedAt: at });
    }
    if (contestId) await this.gate!.record(contestId, { learnerId, handle, problemId: p.id, verdict: r.verdict, at, minute });
    // Practice shows the failing case when it is short; a contest never shows hidden cases.
    const failedCase = !contestId && r.verdict === 'wrong_answer' && r.failed ? p.tests[r.failed - 1] : null;
    return {
      ...row, points: first ? p.points : 0, firstSolve: first,
      compileOutput: r.compileOutput, stderr: contestId ? '' : r.stderr, extra: r.extra,
      case: failedCase && failedCase.in.length <= SHOW_CASE ? { in: failedCase.in, expected: failedCase.out, got: clip(r.got, 300) } : null,
      me: this.meSummary(learnerId),
    };
  }

  private async history(learnerId: string): Promise<SubRow[]> {
    const d = await this.store.getDoc('subs', learnerId);
    return d && d.data.learnerId === learnerId && Array.isArray(d.data.items) ? d.data.items : [];
  }
  async mySubmissions(learnerId: string, signedIn: boolean) {
    await this.init();
    if (!signedIn) return { submissions: [] };
    return { submissions: (await this.history(learnerId)).slice(0, 100).map((s) => ({ ...s, title: this.find(s.problemId)?.title.en ?? s.problemId })) };
  }
  /** A student's own code for one of their submissions. */
  async submissionCode(learnerId: string, subId: string) {
    const d = await this.store.getDoc('subcode', subId);
    if (!d || d.data.learnerId !== learnerId) throw new AppError('not_found', 404, 'No such submission.');
    return { id: subId, problemId: d.data.problemId, language: d.data.language, code: d.data.code };
  }

  // ── public names and the leaderboard ──
  handleOf(learnerId: string) { return this.players.get(learnerId)?.handle ?? null; }
  private meSummary(learnerId: string) {
    const mine = [...this.solves.values()].filter((s) => s.learnerId === learnerId);
    const pl = this.players.get(learnerId);
    return { handle: pl?.handle ?? null, hidden: pl?.hidden ?? false, points: mine.reduce((n, s) => n + s.points, 0), solved: mine.length };
  }
  async setHandle(learnerId: string, signedIn: boolean, body: Json) {
    await this.init();
    if (!signedIn) throw new AppError('unauthenticated', 401, 'Sign in first.', undefined, 'আগে সাইন ইন করো।');
    const handle = typeof body.handle === 'string' ? body.handle.trim() : '';
    const hidden = body.hidden === true;
    const prev = this.players.get(learnerId);
    if (prev && handle.toLowerCase() === prev.handle.toLowerCase()) {
      const next = { ...prev, handle, hidden };
      this.players.set(learnerId, next);
      await this.store.putDoc({ kind: 'player', id: learnerId, data: next, updatedAt: this.now().toISOString() });
      return this.meSummary(learnerId);
    }
    if (!HANDLE.test(handle)) throw bad('A public name is 3–20 English letters, numbers or _, starting with a letter.', 'পাবলিক নাম ৩–২০টি ইংরেজি অক্ষর, সংখ্যা বা _ দিয়ে, শুরু হবে অক্ষর দিয়ে।');
    if (RESERVED.test(handle) || RUDE.test(handle)) throw bad('Choose another name.', 'অন্য একটা নাম বেছে নাও।');
    if (/\d{6,}/.test(handle)) throw bad('Do not put a phone number or ID in your public name.', 'পাবলিক নামে ফোন নম্বর বা আইডি দিও না।');
    if (prev && this.now().getTime() - Date.parse(prev.changedAt) < 7 * 86_400_000) throw bad('You can change your public name once a week.', 'পাবলিক নাম সপ্তাহে একবার বদলানো যায়।');
    return this.locked('handles', async () => {
      const key = handle.toLowerCase();
      const taken = await this.store.getDoc('handle', key);
      if (taken && taken.data.learnerId !== learnerId) throw bad('This name is taken. Try another.', 'এই নাম আগেই নেওয়া হয়েছে। অন্যটা চেষ্টা করো।');
      const at = this.now().toISOString();
      if (prev) await this.store.deleteDoc('handle', prev.handle.toLowerCase());
      await this.store.putDoc({ kind: 'handle', id: key, data: { learnerId }, updatedAt: at });
      const next: Player = { handle, hidden, changedAt: at };
      this.players.set(learnerId, next);
      await this.store.putDoc({ kind: 'player', id: learnerId, data: next, updatedAt: at });
      return this.meSummary(learnerId);
    });
  }

  private dhakaMonth(iso: string) { return new Date(Date.parse(iso) + 6 * 3_600_000).toISOString().slice(0, 7); }
  /** Points from first solves: this month (Dhaka time) or all time, optionally for one level. Only public names. */
  async leaderboard(learnerId: string, q: { period?: unknown; level?: unknown }) {
    await this.init();
    const period = q.period === 'all' ? 'all' : 'month';
    const level = PROBLEM_LEVELS.includes(q.level as ProblemLevel) ? (q.level as ProblemLevel) : null;
    const month = this.dhakaMonth(this.now().toISOString());
    const by = new Map<string, { points: number; solved: number; last: string }>();
    for (const s of this.solves.values()) {
      if (period === 'month' && this.dhakaMonth(s.at) !== month) continue;
      if (level && s.level !== level) continue;
      const r = by.get(s.learnerId) ?? { points: 0, solved: 0, last: '' };
      r.points += s.points; r.solved += 1; if (s.at > r.last) r.last = s.at;
      by.set(s.learnerId, r);
    }
    const rows = [...by.entries()].filter(([id]) => { const p = this.players.get(id); return p && !p.hidden; })
      .sort(([, a], [, b]) => b.points - a.points || b.solved - a.solved || a.last.localeCompare(b.last));
    const ranked = rows.map(([id, r], i) => ({ rank: i + 1, handle: this.players.get(id)!.handle, points: r.points, solved: r.solved, me: id === learnerId }));
    return { period, level, month, rows: ranked.slice(0, 100), me: ranked.find((r) => r.me) ?? null, total: ranked.length, you: this.meSummary(learnerId) };
  }

  /**
   * For the student dashboard: points, problems solved, rank this month (only with a public name), the last
   * submission, and a next problem to try: the first unsolved one at the highest level they have reached.
   */
  async forHome(learnerId: string, lang: Lang) {
    await this.init();
    const me = this.meSummary(learnerId);
    const board = me.handle && !me.hidden ? await this.leaderboard(learnerId, { period: 'month' }) : null;
    const list = this.all().filter((p) => this.inPractice(p));
    const solved = new Set([...this.solves.values()].filter((x) => x.learnerId === learnerId).map((x) => x.problemId));
    const order: ProblemLevel[] = ['cc2', 'cc3', 'cc4', 'open'];
    const reached = Math.max(0, ...list.filter((p) => solved.has(p.id)).map((p) => order.indexOf(p.level)));
    const last = (await this.history(learnerId))[0] ?? null;
    // The problem they were last stuck on already has its own "continue" card, so suggest a different one.
    const unsolved = [...order.slice(reached), ...order.slice(0, reached)].flatMap((lv) => list.filter((p) => p.level === lv && !solved.has(p.id)));
    const next = unsolved.find((p) => p.id !== last?.problemId) ?? unsolved[0] ?? null;
    const lastP = last ? this.find(last.problemId) : null;
    return {
      ...me, total: list.length, rank: board?.me?.rank ?? null, ranked: board?.total ?? null,
      next: next ? { id: next.id, title: pick(next.title, lang), level: next.level, points: next.points, difficulty: next.difficulty } : null,
      last: last && lastP ? { problemId: last.problemId, title: pick(lastP.title, lang), verdict: last.verdict, at: last.at, solved: solved.has(last.problemId), contestId: last.contestId } : null,
    };
  }

  // ── admin ──
  private fromDoc(d: DocRow): Problem {
    const x = d.data;
    return {
      id: d.id, level: x.level, difficulty: x.difficulty, points: x.points, tags: x.tags ?? [], title: x.title, statement: x.statement, input: x.input, output: x.output,
      hint: x.hint?.en ? x.hint : null, starter: {}, sample: x.sample ?? [], tests: x.tests ?? [], custom: true, contestOnly: x.contestOnly === true, hidden: x.published !== true,
      ownerId: x.ownerId ?? null, ownerEmail: x.ownerEmail ?? null,
    } as Problem;
  }
  adminProblems() {
    return {
      builtIn: this.builtIn.map((p) => ({ id: p.id, title: p.title.en, level: p.level, points: p.points, tests: p.tests.length, hidden: this.hiddenBuiltIn.has(p.id), solvedBy: this.solvedBy(p.id) })),
      custom: [...this.custom.values()].map((p) => ({ ...p, published: !p.hidden, solvedBy: this.solvedBy(p.id), by: (p as Problem & { ownerEmail?: string }).ownerEmail ?? null })),
      judge: this.status(),
    };
  }
  async setBuiltInHidden(actor: string, id: string, hidden: boolean) {
    await this.init();
    if (!this.builtIn.some((p) => p.id === id)) throw new AppError('not_found', 404, 'No such problem.');
    if (hidden) this.hiddenBuiltIn.add(id); else this.hiddenBuiltIn.delete(id);
    await this.store.putDoc({ kind: 'judge', id: 'settings', data: { hiddenBuiltIn: [...this.hiddenBuiltIn] }, updatedAt: this.now().toISOString() });
    await this.audit(actor, hidden ? 'problem.hide' : 'problem.show', id, {});
    return { ok: true, hidden };
  }

  /** Cases written one per block, blocks separated by a line with only "---"; answers one line per case. */
  static parseCases(inputs: unknown, answers: unknown): TestCase[] {
    const ins = String(inputs ?? '').replace(/\r\n?/g, '\n').split(/\n---[ \t]*\n/).map((s) => s.replace(/^\n+|\n+$/g, '')).filter((s) => s.trim());
    const outs = String(answers ?? '').replace(/\r\n?/g, '\n').split('\n').map((s) => s.trim());
    while (outs.length && !outs[outs.length - 1]) outs.pop();
    if (outs.length && outs.length !== ins.length) throw bad(`There are ${ins.length} cases but ${outs.length} answer lines. Write one answer line per case.`);
    return ins.map((s, i) => ({ in: s, out: outs[i] ?? '' }));
  }

  /** Problems an instructor wrote (everything they can edit). */
  async problemsBy(ownerId: string) {
    await this.init();
    return [...this.custom.values()].filter((p) => (p as Problem & { ownerId?: string }).ownerId === ownerId).map((p) => ({ ...p, published: !p.hidden, solvedBy: this.solvedBy(p.id) }));
  }
  private ownCheck(id: string, owner?: { learnerId: string; admin: boolean }) {
    const p = this.custom.get(id) as (Problem & { ownerId?: string }) | undefined;
    if (!p) throw new AppError('not_found', 404, 'No such problem.');
    if (owner && !owner.admin && p.ownerId !== owner.learnerId) throw new AppError('forbidden', 403, 'This problem belongs to someone else.', undefined, 'এই প্রবলেমটা অন্য কারো।');
  }

  /**
   * Saves a problem. `owner` is the instructor writing it (an admin may leave it out): instructors edit only
   * their own problems, and each problem remembers who wrote it.
   */
  async saveProblem(actor: string, body: Json, existingId?: string, owner?: { learnerId: string; email: string; admin: boolean }) {
    await this.init();
    if (existingId) this.ownCheck(existingId, owner);
    const bi = (v: Json, max: number): Bi => ({ en: String(v?.en ?? '').trim().slice(0, max), bn: String(v?.bn ?? '').trim().slice(0, max) });
    const title = bi(body.title, 100);
    if (!title.en) throw bad('Give the problem an English title.');
    const statement = bi(body.statement, 4000), input = bi(body.input, 2000), output = bi(body.output, 1000), hint = bi(body.hint, 1000);
    if (!statement.en || !input.en || !output.en) throw bad('Write the statement, input and output in English (Bangla is optional).');
    const level = PROBLEM_LEVELS.includes(body.level) ? body.level as ProblemLevel : 'open';
    const difficulty = DIFFICULTIES.includes(body.difficulty) ? body.difficulty as Difficulty : 'medium';
    const points = Math.max(1, Math.min(100, Math.round(Number(body.points) || { easy: 10, medium: 20, hard: 30 }[difficulty])));
    const tags = String(body.tags ?? '').split(',').map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 8);
    let sample = JudgeService.parseCases(body.sampleInputs, body.sampleAnswers);
    let tests = JudgeService.parseCases(body.testInputs, body.testAnswers);
    if (!sample.length) throw bad('Add at least one sample case.');
    if (tests.length < 3) throw bad('Add at least 3 hidden test cases.');
    if (testFile(tests).length > 300_000 || testFile(sample).length > 5_000) throw bad('The test cases are too long (hidden: 300,000 characters, samples: 5,000).');
    // Answers can be filled by running a reference solution once in the sandbox (samples and tests together).
    const ref = body.reference && typeof body.reference === 'object' ? body.reference : null;
    if (ref && String(ref.code ?? '').trim()) {
      const { language, code } = this.checkCode(ref);
      if (!this.backend) throw bad('The code sandbox is not switched on, so answers cannot be filled automatically. Paste them instead.');
      const all = [...sample, ...tests];
      // An instructor's reference run counts against their hourly and daily runs, like a submission.
      const undo = owner && !owner.admin ? this.take(owner.learnerId) : null;
      let r: RunResult;
      try { r = await this.backend.run(language, code, testFile(all), AbortSignal.timeout(30_000), { maxOutput: MAX_OUTPUT }); } catch (e) { undo?.(); throw e; }
      if (r.status !== 'ok') throw bad(`The reference solution did not run: ${r.status.replace('_', ' ')}. ${clip(r.compileOutput || r.stderr, 400)}`);
      const lines = r.stdout.replace(/\r\n?/g, '\n').split('\n');
      while (lines.length && !lines[lines.length - 1]!.trim()) lines.pop();
      if (lines.length !== all.length) throw bad(`The reference solution printed ${lines.length} lines for ${all.length} cases. It must print one line per case.`);
      all.forEach((c, i) => { c.out = lines[i]!.trim(); });
      sample = all.slice(0, sample.length);
      tests = all.slice(sample.length);
    }
    if ([...sample, ...tests].some((c) => !c.out)) throw bad('Every case needs an answer line (or fill them from a reference solution).');
    const id = existingId ?? this.newId(title.en);
    const prev = existingId ? await this.store.getDoc('problem', existingId) : undefined;
    const data = {
      title, statement, input, output, hint: hint.en ? hint : null, level, difficulty, points, tags, sample, tests,
      // Only an admin puts a problem in the site-wide practice list; an instructor's problems are for their classes.
      contestOnly: body.contestOnly === true, published: owner && !owner.admin ? prev?.data.published === true : body.published === true, createdAt: prev?.data.createdAt ?? this.now().toISOString(),
      ownerId: prev?.data.ownerId ?? owner?.learnerId ?? null, ownerEmail: prev?.data.ownerEmail ?? owner?.email ?? null,
    };
    const row: DocRow = { kind: 'problem', id, data, updatedAt: this.now().toISOString() };
    await this.store.putDoc(row);
    this.custom.set(id, this.fromDoc(row));
    for (const k of [...this.cache.keys()]) this.cache.delete(k); // answers may have changed
    await this.audit(actor, existingId ? 'problem.update' : 'problem.create', id, { tests: tests.length, published: data.published, contestOnly: data.contestOnly });
    return { ...this.custom.get(id)!, published: data.published };
  }
  private newId(title: string) {
    const base = title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'problem';
    let id = base, n = 2;
    while (this.find(id)) id = `${base}-${n++}`;
    return id;
  }
  async deleteProblem(actor: string, id: string, owner?: { learnerId: string; admin: boolean }) {
    await this.init();
    this.ownCheck(id, owner);
    await this.store.deleteDoc('problem', id);
    this.custom.delete(id);
    await this.audit(actor, 'problem.delete', id, {});
    return { ok: true };
  }
  /** Removes a student's public name (an unsuitable one); they can choose a new one. */
  async clearHandle(actor: string, handleIn: string) {
    await this.init();
    const key = String(handleIn ?? '').trim().toLowerCase();
    const d = await this.store.getDoc('handle', key);
    if (!d) throw new AppError('not_found', 404, 'Nobody has this public name.');
    await this.store.deleteDoc('handle', key);
    await this.store.deleteDoc('player', d.data.learnerId);
    this.players.delete(d.data.learnerId);
    await this.audit(actor, 'handle.clear', key, {});
    return { ok: true };
  }
}
