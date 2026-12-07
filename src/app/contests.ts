// Contests: an admin picks problems and a time window (e.g. the monthly contest, Saturday 8–10 pm).
//
// - Problems are listed only once the contest starts. A contest-only problem joins the practice
//   list when every contest that uses it is over, so students can solve it afterwards.
// - Submissions count only inside the window, from students with a public name (the standings show
//   that name, never an email). Hidden cases are never shown during a contest.
// - Ranking: more points first; on a tie, less penalty time. Penalty = minutes from the start to each
//   accepted problem + `penalty` minutes for every wrong try before it (compile errors are free).

import { AppError } from './service.ts';
import type { DocRow, Store } from '../store/store.ts';
import type { ContestGate, JudgeService, Verdict } from './judge.ts';
import type { Bi } from '../content/problems.ts';

type Lang = 'en' | 'bn';
type Json = Record<string, any>;
const pick = (b: Bi | null | undefined, lang: Lang) => (b ? (lang === 'bn' && b.bn) || b.en : '');
const bad = (msg: string, bn?: string) => new AppError('bad_input', 400, msg, undefined, bn);
interface Contest { id: string; title: Bi; about: Bi; start: string; end: string; problems: string[]; published: boolean; penalty: number; createdAt: string }
interface Entry { learnerId: string; handle: string; problemId: string; verdict: Verdict; at: string; minute: number }

export class ContestService implements ContestGate {
  private readonly store: Store;
  private readonly judge: JudgeService;
  private readonly now: () => Date;
  private readonly audit: (actor: string, action: string, target: string, detail: Json) => Promise<void>;
  private contests = new Map<string, Contest>();
  private logs = new Map<string, Entry[]>();
  private locks = new Map<string, Promise<unknown>>();
  private ready: Promise<void> | null = null;

  constructor(store: Store, judge: JudgeService, opts: { now?: () => Date; audit?: (actor: string, action: string, target: string, detail: Json) => Promise<void> } = {}) {
    this.store = store;
    this.judge = judge;
    this.now = opts.now ?? (() => new Date());
    this.audit = opts.audit ?? (async () => {});
    judge.setContestGate(this);
  }

  init() {
    this.ready ??= (async () => {
      for (const d of await this.store.listDocs('contest')) this.contests.set(d.id, { id: d.id, ...(d.data as Omit<Contest, 'id'>) });
    })();
    return this.ready;
  }

  private t() { return this.now().getTime(); }
  private state(c: Contest) { const n = this.t(); return n < Date.parse(c.start) ? 'upcoming' : n < Date.parse(c.end) ? 'running' : 'ended'; }
  private live(id: string) { const c = this.contests.get(id); return c && c.published ? c : undefined; }

  // ── what the judge asks ──
  enter(contestId: string, problemId: string) {
    const c = this.live(contestId);
    if (!c || !c.problems.includes(problemId)) throw new AppError('not_found', 404, 'This problem is not in that contest.');
    const s = this.state(c);
    if (s === 'upcoming') throw bad('The contest has not started yet.', 'কনটেস্ট এখনো শুরু হয়নি।');
    if (s === 'ended') throw new AppError('contest_over', 409, 'The contest is over. You can still solve the problem as practice.', undefined, 'কনটেস্ট শেষ। চাইলে প্রবলেমটা প্র্যাকটিস হিসেবে সমাধান করতে পারো।');
    return { minute: Math.floor((this.t() - Date.parse(c.start)) / 60_000) };
  }
  released(problemId: string) {
    const using = [...this.contests.values()].filter((c) => c.published && c.problems.includes(problemId));
    return using.length > 0 && using.every((c) => this.state(c) === 'ended');
  }
  open(problemId: string, contestId: string) {
    const c = this.live(contestId);
    return Boolean(c && c.problems.includes(problemId) && this.state(c) !== 'upcoming');
  }
  private async log(id: string) {
    let l = this.logs.get(id);
    if (!l) {
      const d = await this.store.getDoc('contest_log', id);
      l = Array.isArray(d?.data.items) ? d!.data.items as Entry[] : [];
      this.logs.set(id, l);
    }
    return l;
  }
  async record(contestId: string, entry: Entry) {
    const prev = this.locks.get(contestId) ?? Promise.resolve();
    const run = prev.catch(() => {}).then(async () => {
      const items = [...(await this.log(contestId)), entry];
      await this.store.putDoc({ kind: 'contest_log', id: contestId, data: { items }, updatedAt: entry.at });
      this.logs.set(contestId, items);
    });
    this.locks.set(contestId, run);
    try { await run; } finally { if (this.locks.get(contestId) === run) this.locks.delete(contestId); }
  }

  // ── public ──
  private summary(c: Contest, lang: Lang) {
    return { id: c.id, title: pick(c.title, lang), start: c.start, end: c.end, problems: c.problems.length, state: this.state(c) };
  }
  async list(lang: Lang) {
    await this.init();
    const all = [...this.contests.values()].filter((c) => c.published).sort((a, b) => a.start.localeCompare(b.start));
    return {
      running: all.filter((c) => this.state(c) === 'running').map((c) => this.summary(c, lang)),
      upcoming: all.filter((c) => this.state(c) === 'upcoming').map((c) => this.summary(c, lang)),
      past: all.filter((c) => this.state(c) === 'ended').reverse().slice(0, 24).map((c) => this.summary(c, lang)),
      now: this.now().toISOString(),
    };
  }
  /** The contest that is running, or the next one, for a banner. */
  async next(lang: Lang) {
    const l = await this.list(lang);
    return l.running[0] ?? l.upcoming[0] ?? null;
  }

  async view(id: string, learnerId: string, lang: Lang) {
    await this.init();
    const c = this.live(id);
    if (!c) throw new AppError('not_found', 404, 'No such contest.', undefined, 'এমন কোনো কনটেস্ট নেই।');
    const state = this.state(c);
    const standings = state === 'upcoming' ? null : await this.standings(c, learnerId);
    const mine = standings?.rows.find((r) => r.me) ?? null;
    return {
      ...this.summary(c, lang), about: pick(c.about, lang), penalty: c.penalty, now: this.now().toISOString(),
      handle: this.judge.handleOf(learnerId),
      problems: state === 'upcoming' ? [] : c.problems.map((pid, i) => {
        const p = this.judge.find(pid);
        const cell = mine?.cells[i];
        return { id: pid, letter: String.fromCharCode(65 + i), title: p ? pick(p.title, lang) : pid, points: p?.points ?? 0, solved: Boolean(cell?.solved), tries: cell?.tries ?? 0, solvedBy: standings?.solvedBy[i] ?? 0 };
      }),
      standings,
    };
  }

  private async standings(c: Contest, learnerId: string) {
    const entries = [...(await this.log(c.id))].sort((a, b) => a.at.localeCompare(b.at));
    const points = c.problems.map((pid) => this.judge.find(pid)?.points ?? 0);
    const people = new Map<string, { handle: string; cells: { solved: boolean; minute: number | null; tries: number }[]; lastAc: number }>();
    for (const e of entries) {
      const i = c.problems.indexOf(e.problemId);
      if (i < 0 || Date.parse(e.at) >= Date.parse(c.end)) continue;
      const row = people.get(e.learnerId) ?? { handle: e.handle, cells: c.problems.map(() => ({ solved: false, minute: null, tries: 0 })), lastAc: 0 };
      const cell = row.cells[i]!;
      if (!cell.solved) {
        if (e.verdict === 'accepted') { cell.solved = true; cell.minute = e.minute; row.lastAc = Math.max(row.lastAc, e.minute); }
        else if (e.verdict !== 'compile_error') cell.tries += 1;
      }
      people.set(e.learnerId, row);
    }
    const rows = [...people.entries()].map(([id, r]) => {
      const score = r.cells.reduce((n, x, i) => n + (x.solved ? points[i]! : 0), 0);
      const penalty = r.cells.reduce((n, x) => n + (x.solved ? (x.minute ?? 0) + c.penalty * x.tries : 0), 0);
      return { handle: this.judge.handleOf(id) ?? r.handle, score, penalty, solved: r.cells.filter((x) => x.solved).length, lastAc: r.lastAc, cells: r.cells, me: id === learnerId };
    }).sort((a, b) => b.score - a.score || a.penalty - b.penalty || a.lastAc - b.lastAc);
    let rank = 0;
    const ranked = rows.map((r, i) => {
      if (i === 0 || r.score !== rows[i - 1]!.score || r.penalty !== rows[i - 1]!.penalty) rank = i + 1;
      return { rank, handle: r.handle, score: r.score, penalty: r.penalty, solved: r.solved, cells: r.cells, me: r.me };
    });
    return { rows: ranked.slice(0, 300), me: ranked.find((r) => r.me) ?? null, total: ranked.length, solvedBy: c.problems.map((_, i) => rows.filter((r) => r.cells[i]!.solved).length), letters: c.problems.map((_, i) => String.fromCharCode(65 + i)) };
  }

  // ── admin ──
  async adminList() {
    await this.init();
    return [...this.contests.values()].sort((a, b) => b.start.localeCompare(a.start)).map((c) => ({ ...c, state: this.state(c), entries: this.logs.get(c.id)?.length ?? null }));
  }
  async save(actor: string, body: Json, existingId?: string) {
    await this.init();
    const bi = (v: Json, max: number): Bi => ({ en: String(v?.en ?? '').trim().slice(0, max), bn: String(v?.bn ?? '').trim().slice(0, max) });
    const title = bi(body.title, 100);
    if (!title.en) throw bad('Give the contest an English name.');
    const start = Date.parse(String(body.start ?? ''));
    const minutes = Math.round(Number(body.minutes));
    if (!Number.isFinite(start)) throw bad('Choose when the contest starts.');
    if (!Number.isFinite(minutes) || minutes < 15 || minutes > 7 * 24 * 60) throw bad('A contest lasts from 15 minutes to 7 days.');
    const problems = (Array.isArray(body.problems) ? body.problems : []).map(String).filter((id: string, i: number, all: string[]) => all.indexOf(id) === i);
    if (!problems.length || problems.length > 12) throw bad('Choose 1 to 12 problems.');
    const missing = problems.filter((id: string) => !this.judge.find(id));
    if (missing.length) throw bad(`Unknown problems: ${missing.join(', ')}`);
    const prev = existingId ? this.contests.get(existingId) : undefined;
    if (existingId && !prev) throw new AppError('not_found', 404, 'No such contest.');
    const id = existingId ?? this.newId(title.en, new Date(start));
    const c: Contest = {
      id, title, about: bi(body.about, 2000), start: new Date(start).toISOString(), end: new Date(start + minutes * 60_000).toISOString(),
      problems, published: body.published === true, penalty: Math.max(0, Math.min(60, Math.round(Number(body.penalty ?? 10)) || 0)), createdAt: prev?.createdAt ?? this.now().toISOString(),
    };
    const { id: _id, ...data } = c;
    await this.store.putDoc({ kind: 'contest', id, data, updatedAt: this.now().toISOString() } satisfies DocRow);
    this.contests.set(id, c);
    await this.audit(actor, existingId ? 'contest.update' : 'contest.create', id, { start: c.start, minutes, problems: problems.length, published: c.published });
    return { ...c, state: this.state(c) };
  }
  private newId(title: string, start: Date) {
    const base = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'contest'}-${start.toISOString().slice(0, 10)}`;
    let id = base, n = 2;
    while (this.contests.has(id)) id = `${base}-${n++}`;
    return id;
  }
  async remove(actor: string, id: string) {
    await this.init();
    if (!this.contests.has(id)) throw new AppError('not_found', 404, 'No such contest.');
    await this.store.deleteDoc('contest', id);
    this.contests.delete(id);
    await this.audit(actor, 'contest.delete', id, {});
    return { ok: true };
  }
}
