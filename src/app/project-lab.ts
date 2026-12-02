// Project Lab: runs the scripted internship projects in src/content/project-lab.ts.
// (Formerly the "Virtual Office"; the name is now reserved for the planned real office.)
// The browser only ever sees the steps already reached and the current task's
// options; scores, the "right" options and feedback stay on the server until the
// intern answers. Progress lives in the generic docs table (kind 'office_run', kept from
// the old name so existing progress is not lost).

//
// Course projects (src/content/course-projects) are hands-on builds per subject: a precise
// brief, an upload, automatic checks and an AI review (src/app/project-review.ts). Each
// scripted simulation also ends with a hands-on deliverable reviewed the same way; it is
// shown only after the simulation is finished, because it states the decisions the
// simulation asks the intern to reach.

import { randomUUID } from 'node:crypto';
import { AppError } from './service.ts';
import type { Store } from '../store/store.ts';
import type { AiGateway } from '../ai/gateway.ts';
import type { AiBudget } from '../ai/budget.ts';
import { PROJECTS, getProject, ROLES, SKILLS, type Bi, type Msg, type Option, type Project, type Skill, type Step } from '../content/project-lab.ts';
import { COURSE_PROJECTS, SIM_DELIVERABLES, getCourseProject } from '../content/course-projects/index.ts';
import { AREAS, LEVELS, SUBJECT_INFO, type CourseProject, type Deliverable, type SubjectId, type TopicRef } from '../content/course-projects/types.ts';
import { readUploads, LIMITS, type Skipped } from './uploads.ts';
import { reviewSubmission, type NoAiReason, type Review } from './project-review.ts';

type Lang = 'en' | 'bn';
type Verdict = 'best' | 'partial' | 'poor';
interface Run {
  learnerId: string;
  projectId: string;
  answers: Record<string, string[]>;
  startedAt: string;
  completedAt: string | null;
  attempts: number;
  /** Best finished attempt: overall percent and per-skill percents. */
  best: { overall: number; skills: Partial<Record<Skill, number>>; at: string } | null;
}
export interface ProjectLabAccess {
  /** Premium projects are open to this learner. */
  unlocked: boolean;
  /** The premium course that includes Project Lab, if the admin has set one up. */
  course: { id: string; price: number | null } | null;
}

const t = (b: Bi, lang: Lang) => b[lang] || b.en;

interface Attempt {
  id: string;
  at: string;
  lang: Lang;
  files: { path: string; kind: 'text' | 'image'; size: number }[];
  skipped: Skipped[];
  note: string;
  review: Review;
}
interface Submissions { learnerId: string; projectId: string; attempts: Attempt[]; best: { score: number; at: string; attemptId: string; mode: 'ai' | 'checks' } | null }
const KEEP_ATTEMPTS = 8;

const topicHref = (r: TopicRef) => (r.track && r.topic ? `/learn.html?track=${encodeURIComponent(r.track)}&topic=${encodeURIComponent(r.topic)}` : r.lesson ? `/lesson.html?id=${encodeURIComponent(r.lesson)}` : null);

/** A brief as the learner sees it. The reviewer's rubric guidance and the check patterns stay on the server. */
export function briefView(d: Deliverable, lang: Lang) {
  return {
    goal: t(d.goal, lang),
    requirements: d.requirements.map((r) => t(r, lang)),
    examples: d.examples.map((e) => ({ title: t(e.title, lang), text: e.text })),
    starter: d.starter.map((s) => ({ name: s.name, lang: s.lang, code: s.code, note: s.note ? t(s.note, lang) : null })),
    files: d.files.map((f) => ({ name: f.name, what: t(f.what, lang), required: f.required })),
    ui: d.ui.map((u) => t(u, lang)),
    selfTest: d.selfTest.map((x) => t(x, lang)),
    stretch: d.stretch.map((x) => t(x, lang)),
    rubric: d.rubric.map((r) => ({ id: r.id, title: t(r.title, lang), area: r.area, areaTitle: t(AREAS[r.area], lang), weight: r.weight })),
    checks: d.checks.map((c) => ({ id: c.id, label: t(c.label, lang) })),
    tools: t(d.tools, lang),
  };
}
const SKILL_ORDER: Skill[] = ['clarify', 'conflict', 'verify', 'quality', 'communicate'];

/** Points an answer earns per skill, out of 2 per skill the step trains. */
export function gradeStep(step: Step, picked: string[]): { points: Partial<Record<Skill, number>>; verdict: Verdict } {
  const points: Partial<Record<Skill, number>> = {};
  if (step.kind === 'choose') {
    const o = step.options.find((x) => x.id === picked[0]);
    for (const s of step.skills) points[s] = o?.score?.[s] ?? 0;
  } else {
    const correct = step.options.filter((o) => o.correct).map((o) => o.id);
    const hits = picked.filter((id) => correct.includes(id)).length;
    const wrong = picked.filter((id) => !correct.includes(id)).length;
    // A false alarm costs half a finding: careful reviewers are rewarded, guessing everything is not.
    const p = Math.max(0, hits - 0.5 * wrong) / Math.max(1, correct.length) * 2;
    for (const s of step.skills) points[s] = Math.round(p * 100) / 100;
  }
  const got = step.skills.reduce((n, s) => n + (points[s] ?? 0), 0);
  const max = step.skills.length * 2;
  return { points, verdict: got >= max ? 'best' : got > 0 ? 'partial' : 'poor' };
}

/** The best option of a choose step (highest total score). */
const bestOption = (step: Step) => [...step.options].sort((a, b) => total(b) - total(a))[0]!;
const total = (o: Option) => Object.values(o.score ?? {}).reduce((n, v) => n + (v ?? 0), 0);

function scoreRun(project: Project, answers: Record<string, string[]>) {
  const got: Partial<Record<Skill, number>> = {}, max: Partial<Record<Skill, number>> = {};
  for (const step of project.steps) {
    const a = answers[step.id];
    if (!a) continue;
    const { points } = gradeStep(step, a);
    for (const s of step.skills) { got[s] = (got[s] ?? 0) + (points[s] ?? 0); max[s] = (max[s] ?? 0) + 2; }
  }
  const skills: Partial<Record<Skill, number>> = {};
  for (const s of SKILL_ORDER) if (max[s]) skills[s] = Math.round((100 * got[s]!) / max[s]!);
  const sumGot = Object.values(got).reduce((n, v) => n + (v ?? 0), 0), sumMax = Object.values(max).reduce((n, v) => n + (v ?? 0), 0);
  return { overall: sumMax ? Math.round((100 * sumGot) / sumMax) : 0, skills };
}

export class ProjectLabService {
  private readonly store: Store;
  private readonly now: () => Date;
  private readonly gateway: AiGateway | null;
  private readonly budget: AiBudget | null;
  /** AI project reviews per learner per day. */
  readonly dailyReviews: number;
  constructor(store: Store, opts: { now?: () => Date; gateway?: AiGateway | null; budget?: AiBudget | null; dailyReviews?: number } = {}) {
    this.store = store;
    this.now = opts.now ?? (() => new Date());
    this.gateway = opts.gateway ?? null;
    this.budget = opts.budget ?? null;
    this.dailyReviews = Math.max(0, Math.floor(opts.dailyReviews ?? 6));
  }

  private key(learnerId: string, projectId: string) { return `${learnerId}:${projectId}`; }
  private async getRun(learnerId: string, projectId: string): Promise<Run | null> {
    const d = await this.store.getDoc('office_run', this.key(learnerId, projectId));
    return d && d.data.learnerId === learnerId ? (d.data as Run) : null;
  }
  private async saveRun(run: Run) {
    await this.store.putDoc({ kind: 'office_run', id: this.key(run.learnerId, run.projectId), data: run, updatedAt: this.now().toISOString() });
  }
  private project(id: string, lang: Lang) {
    const p = getProject(id);
    if (!p) throw new AppError('not_found', 404, 'No such project.', undefined, 'এমন কোনো প্রজেক্ট নেই।');
    return p;
  }
  private assertOpen(p: Project, access: ProjectLabAccess) {
    if (!p.free && !access.unlocked) throw new AppError('premium', 403, 'This project is part of Premium Project Lab.', undefined, 'এই প্রজেক্টটা প্রিমিয়াম প্রজেক্ট ল্যাবের অংশ।');
  }

  roles(lang: Lang) {
    return Object.fromEntries(Object.entries(ROLES).map(([id, r]) => [id, { name: r.name, title: t(r.title, lang), kind: r.kind, initials: r.initials }]));
  }
  skills(lang: Lang) {
    return SKILL_ORDER.map((id) => ({ id, title: t(SKILLS[id].title, lang), blurb: t(SKILLS[id].blurb, lang) }));
  }

  /** The Project Lab lobby: projects with progress, and a skills report across finished projects. */
  async lobby(learnerId: string, lang: Lang, access: ProjectLabAccess) {
    const projects = [];
    const sums: Partial<Record<Skill, { n: number; total: number }>> = {};
    for (const p of PROJECTS) {
      const run = await this.getRun(learnerId, p.id);
      const done = run ? p.steps.filter((s) => run.answers[s.id]).length : 0;
      projects.push({
        id: p.id, free: p.free, locked: !p.free && !access.unlocked, track: t(p.track, lang), title: t(p.title, lang), role: t(p.role, lang), company: p.company,
        minutes: p.minutes, summary: t(p.summary, lang), steps: p.steps.length, done, finished: Boolean(run?.completedAt), best: run?.best?.overall ?? null,
        skills: [...new Set(p.steps.flatMap((s) => s.skills))].map((s) => t(SKILLS[s].title, lang)),
      });
      if (run?.best) for (const [s, v] of Object.entries(run.best.skills) as [Skill, number][]) { const x = sums[s] ?? { n: 0, total: 0 }; x.n++; x.total += v; sums[s] = x; }
    }
    const report = SKILL_ORDER.filter((s) => sums[s]).map((s) => ({ id: s, title: t(SKILLS[s].title, lang), blurb: t(SKILLS[s].blurb, lang), percent: Math.round(sums[s]!.total / sums[s]!.n) }));
    for (const x of projects) {
      const sub = await this.getSubs(learnerId, x.id);
      Object.assign(x, { deliverable: Boolean(SIM_DELIVERABLES[x.id]), reviewBest: sub?.best?.score ?? null });
    }
    const courseProjects = [];
    for (const c of COURSE_PROJECTS) {
      const sub = await this.getSubs(learnerId, c.id);
      courseProjects.push({
        id: c.id, subject: c.subject, subjectTitle: t(SUBJECT_INFO[c.subject].title, lang), level: c.level, levelTitle: t(LEVELS[c.level], lang), hours: c.hours,
        title: t(c.title, lang), summary: t(c.summary, lang), free: c.free, locked: !c.free && !access.unlocked,
        topics: c.topics.map((r) => t(r.label, lang)), attempts: sub?.attempts.length ?? 0, best: sub?.best?.score ?? null,
      });
    }
    const subjects = (Object.keys(SUBJECT_INFO) as SubjectId[]).sort((a, b) => SUBJECT_INFO[a].order - SUBJECT_INFO[b].order)
      .map((id) => ({ id, title: t(SUBJECT_INFO[id].title, lang), count: COURSE_PROJECTS.filter((c) => c.subject === id).length })).filter((x) => x.count);
    return { projects, courseProjects, subjects, report, unlocked: access.unlocked, unlock: access.course, skills: this.skills(lang), reviews: await this.reviewQuota(learnerId) };
  }

  /** The project as the intern sees it now. */
  /** Whether an id names a course project (its page is the brief) rather than a simulation. */
  isCourseProject(projectId: string) { return Boolean(getCourseProject(projectId)); }

  /** A course project's brief, with the learner's submissions. */
  async brief(learnerId: string, projectId: string, lang: Lang, access: ProjectLabAccess) {
    const c = getCourseProject(projectId);
    if (!c) throw new AppError('not_found', 404, 'Project not found.', undefined, 'প্রজেক্টটা পাওয়া যায়নি।');
    this.assertOpenCourse(c, access);
    return this.courseView(learnerId, c, lang);
  }

  async open(learnerId: string, projectId: string, lang: Lang, access: ProjectLabAccess) {
    const p = this.project(projectId, lang);
    this.assertOpen(p, access);
    let run = await this.getRun(learnerId, projectId);
    if (!run) {
      run = { learnerId, projectId, answers: {}, startedAt: this.now().toISOString(), completedAt: null, attempts: 1, best: null };
      await this.saveRun(run);
    }
    return this.simView(learnerId, p, run, lang);
  }

  async answer(learnerId: string, projectId: string, body: { step?: unknown; choices?: unknown }, lang: Lang, access: ProjectLabAccess) {
    const p = this.project(projectId, lang);
    this.assertOpen(p, access);
    const run = await this.getRun(learnerId, projectId);
    if (!run) throw new AppError('not_started', 409, 'Open the project first.', undefined, 'আগে প্রজেক্টটা খোলো।');
    const current = p.steps.find((s) => !run.answers[s.id]);
    if (!current) throw new AppError('finished', 409, 'This project is finished. Start again to retry.', undefined, 'প্রজেক্টটা শেষ। আবার চেষ্টা করতে নতুন করে শুরু করো।');
    if (body.step !== current.id) throw new AppError('stale_step', 409, 'This task has already been answered. Reload the project.', undefined, 'এই কাজের উত্তর আগেই দেওয়া হয়েছে। প্রজেক্টটা আবার লোড করো।');
    const ids = new Set(current.options.map((o) => o.id));
    const picked = [...new Set((Array.isArray(body.choices) ? body.choices : []).map(String))].filter((id) => ids.has(id));
    if (!picked.length || (current.kind === 'choose' && picked.length !== 1)) {
      throw new AppError('bad_choice', 400, current.kind === 'choose' ? 'Choose one option.' : 'Select at least one option.', undefined, current.kind === 'choose' ? 'একটা অপশন বেছে নাও।' : 'অন্তত একটা অপশন বেছে নাও।');
    }
    run.answers[current.id] = picked;
    if (p.steps.every((s) => run.answers[s.id])) {
      run.completedAt = this.now().toISOString();
      const score = scoreRun(p, run.answers);
      if (!run.best || score.overall >= run.best.overall) run.best = { ...score, at: run.completedAt };
    }
    await this.saveRun(run);
    return this.simView(learnerId, p, run, lang);
  }

  async restart(learnerId: string, projectId: string, lang: Lang, access: ProjectLabAccess) {
    const p = this.project(projectId, lang);
    this.assertOpen(p, access);
    const prev = await this.getRun(learnerId, projectId);
    const run: Run = { learnerId, projectId, answers: {}, startedAt: this.now().toISOString(), completedAt: null, attempts: (prev?.attempts ?? 0) + 1, best: prev?.best ?? null };
    await this.saveRun(run);
    return this.simView(learnerId, p, run, lang);
  }

  // ── hands-on projects: briefs, uploads and reviews ──

  private assertOpenCourse(c: CourseProject, access: ProjectLabAccess) {
    if (!c.free && !access.unlocked) throw new AppError('premium', 403, 'This project is part of Premium Project Lab.', undefined, 'এই প্রজেক্টটা প্রিমিয়াম প্রজেক্ট ল্যাবের অংশ।');
  }
  private subsKey(learnerId: string, projectId: string) { return `${learnerId}:${projectId}`; }
  private async getSubs(learnerId: string, projectId: string): Promise<Submissions | null> {
    const d = await this.store.getDoc('project_review', this.subsKey(learnerId, projectId));
    return d && d.data.learnerId === learnerId ? (d.data as Submissions) : null;
  }
  private day() { return this.now().toISOString().slice(0, 10); }
  /** AI reviews used today (counted per learner per UTC day, so a restart doesn't reset it). */
  async reviewQuota(learnerId: string) {
    const d = await this.store.getDoc('project_review_use', `${this.day()}:${learnerId}`);
    const used = Number(d?.data.n) || 0;
    return { perDay: this.dailyReviews, left: Math.max(0, this.dailyReviews - used), ai: Boolean(this.gateway?.enabled) };
  }
  private async useReview(learnerId: string) {
    const id = `${this.day()}:${learnerId}`;
    const d = await this.store.getDoc('project_review_use', id);
    await this.store.putDoc({ kind: 'project_review_use', id, data: { learnerId, n: (Number(d?.data.n) || 0) + 1 }, updatedAt: this.now().toISOString() });
  }
  private submissionsView(sub: Submissions | null) {
    return { attempts: sub?.attempts ?? [], best: sub?.best ?? null };
  }

  private async courseView(learnerId: string, c: CourseProject, lang: Lang) {
    const info = SUBJECT_INFO[c.subject];
    return {
      kind: 'build' as const,
      project: {
        id: c.id, free: c.free, subject: c.subject, subjectTitle: t(info.title, lang), level: c.level, levelTitle: t(LEVELS[c.level], lang), hours: c.hours,
        title: t(c.title, lang), summary: t(c.summary, lang), scenario: { from: t(c.scenario.from, lang), text: t(c.scenario.text, lang) },
        topics: c.topics.map((r) => ({ label: t(r.label, lang), href: topicHref(r) })),
        course: info.course ? `/course.html?id=${encodeURIComponent(info.course)}` : null,
        siblings: COURSE_PROJECTS.filter((x) => x.subject === c.subject && x.id !== c.id).map((x) => ({ id: x.id, title: t(x.title, lang), level: t(LEVELS[x.level], lang) })),
      },
      brief: briefView(c.deliverable, lang),
      submissions: this.submissionsView(await this.getSubs(learnerId, c.id)),
      reviews: await this.reviewQuota(learnerId),
      limits: LIMITS,
    };
  }

  private async simView(learnerId: string, p: Project, run: Run, lang: Lang) {
    const v = this.view(p, run, lang);
    const d = SIM_DELIVERABLES[p.id];
    // The deliverable states the decisions the simulation asks for, so it opens once a run is finished.
    const ready = Boolean(d && (run.completedAt || run.best));
    return {
      kind: 'sim' as const, ...v,
      deliverable: ready ? briefView(d!, lang) : null,
      deliverableLocked: Boolean(d) && !ready,
      submissions: ready ? this.submissionsView(await this.getSubs(learnerId, p.id)) : null,
      reviews: ready ? await this.reviewQuota(learnerId) : null,
      limits: ready ? LIMITS : null,
    };
  }

  /** Upload files for review: automatic checks always, plus an AI review while today's allowance lasts. */
  async submit(learnerId: string, projectId: string, body: { files?: unknown; note?: unknown }, lang: Lang, access: ProjectLabAccess) {
    let d: Deliverable, title: string, subject: string;
    const c = getCourseProject(projectId);
    if (c) {
      this.assertOpenCourse(c, access);
      d = c.deliverable; title = c.title.en; subject = SUBJECT_INFO[c.subject].title.en;
    } else {
      const p = this.project(projectId, lang);
      this.assertOpen(p, access);
      const run = await this.getRun(learnerId, projectId);
      if (!SIM_DELIVERABLES[p.id]) throw new AppError('no_deliverable', 404, 'This project has no hands-on deliverable.', undefined, 'এই প্রজেক্টে জমা দেওয়ার মতো কোনো কাজ নেই।');
      if (!run?.completedAt && !run?.best) throw new AppError('finish_first', 409, 'Finish the simulation first: the deliverable builds on the decisions you make in it.', undefined, 'আগে সিমুলেশনটা শেষ করো: জমা দেওয়ার কাজটা সেখানে নেওয়া সিদ্ধান্তের ওপর দাঁড়ানো।');
      d = SIM_DELIVERABLES[p.id]!; title = p.title.en; subject = p.track.en;
    }
    const { files, skipped } = readUploads(body.files);
    const note = typeof body.note === 'string' ? body.note.replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, 600) : '';
    const quota = await this.reviewQuota(learnerId);
    let noAi: NoAiReason | undefined;
    if (!this.gateway?.enabled) noAi = 'no_ai';
    else if (quota.left <= 0) noAi = 'limit';
    else if (this.budget && !(await this.budget.globalAllows())) noAi = 'global_cap';
    const review = await reviewSubmission({ title, subject, d, files, skipped, note, lang, gateway: this.gateway, noAi });
    if (review.mode === 'ai') await this.useReview(learnerId);
    const attempt: Attempt = {
      id: randomUUID(), at: this.now().toISOString(), lang,
      files: files.map((f) => ({ path: f.path, kind: f.kind, size: f.size })), skipped, note, review,
    };
    const prev = await this.getSubs(learnerId, projectId);
    const sub: Submissions = { learnerId, projectId, attempts: [attempt, ...(prev?.attempts ?? [])].slice(0, KEEP_ATTEMPTS), best: prev?.best ?? null };
    // An AI review beats a checks-only one (that leaves rubric items unscored); within a kind, the higher score wins.
    const old = sub.best;
    const better = !old || (review.mode === 'ai' && old.mode !== 'ai') || (review.mode === old.mode && review.score >= old.score);
    if (better) sub.best = { score: review.score, at: attempt.at, attemptId: attempt.id, mode: review.mode };
    await this.store.putDoc({ kind: 'project_review', id: this.subsKey(learnerId, projectId), data: sub, updatedAt: attempt.at });
    return { attempt, best: sub.best, reviews: await this.reviewQuota(learnerId) };
  }

  private msg(m: Msg, lang: Lang) {
    return { from: m.from, at: m.at, text: t(m.text, lang), code: m.code ?? null, codeLang: m.codeLang ?? null };
  }

  private view(p: Project, run: Run, lang: Lang) {
    const thread: Record<string, unknown>[] = [];
    const ai: Record<string, unknown>[] = [];
    let current: Record<string, unknown> | null = null;
    for (const [i, step] of p.steps.entries()) {
      const picked = run.answers[step.id];
      if (!picked && current) break;
      thread.push({ type: 'step', n: i + 1, title: t(step.title, lang) });
      if (step.aiAsk) {
        thread.push({ type: 'ask', text: t(step.aiAsk, lang) });
        ai.push({ ask: t(step.aiAsk, lang), answers: step.messages.filter((m) => m.from === 'ai').map((m) => this.msg(m, lang)) });
      }
      for (const m of step.messages) thread.push({ type: 'msg', ...this.msg(m, lang) });
      if (!picked) {
        current = { id: step.id, n: i + 1, kind: step.kind, prompt: t(step.prompt, lang), options: step.options.map((o) => ({ id: o.id, text: t(o.text, lang) })) };
        break;
      }
      const g = gradeStep(step, picked);
      const result = step.kind === 'choose'
        ? { kind: 'choose', verdict: g.verdict, picked: picked.map((id) => t(step.options.find((o) => o.id === id)!.text, lang)), feedback: t(step.options.find((o) => o.id === picked[0])!.feedback, lang) }
        : { kind: 'multi', verdict: g.verdict, options: step.options.map((o) => ({ text: t(o.text, lang), correct: Boolean(o.correct), picked: picked.includes(o.id), feedback: t(o.feedback, lang) })) };
      thread.push({ type: 'result', ...result });
      const after = step.kind === 'choose' ? step.options.find((o) => o.id === picked[0])!.replies ?? [] : step.after ?? [];
      for (const m of after) thread.push({ type: 'msg', ...this.msg(m, lang) });
    }
    const finished = p.steps.every((s) => run.answers[s.id]);
    const debrief = finished ? {
      ...scoreRun(p, run.answers),
      skills: Object.entries(scoreRun(p, run.answers).skills).map(([id, percent]) => ({ id, title: t(SKILLS[id as Skill].title, lang), percent })),
      steps: p.steps.map((s, i) => {
        const g = gradeStep(s, run.answers[s.id]!);
        return {
          n: i + 1, title: t(s.title, lang), trapKind: s.trap.kind, trap: t(s.trap.text, lang), lesson: t(s.lesson, lang), verdict: g.verdict,
          yours: run.answers[s.id]!.map((id) => t(s.options.find((o) => o.id === id)!.text, lang)),
          best: s.kind === 'choose' ? [t(bestOption(s).text, lang)] : s.options.filter((o) => o.correct).map((o) => t(o.text, lang)),
        };
      }),
    } : null;
    return {
      project: { id: p.id, free: p.free, title: t(p.title, lang), role: t(p.role, lang), company: p.company, track: t(p.track, lang), summary: t(p.summary, lang), minutes: p.minutes, team: p.team, steps: p.steps.map((s) => t(s.title, lang)) },
      roles: this.roles(lang),
      progress: { done: p.steps.filter((s) => run.answers[s.id]).length, total: p.steps.length, attempts: run.attempts, best: run.best?.overall ?? null },
      thread, ai, current, debrief,
    };
  }
}
