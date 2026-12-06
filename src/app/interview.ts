// ML interview and exam practice: practise by topic, take a timed mock exam, and rehearse
// "explain it" answers. Multiple-choice answers stay on the server and are checked here.
// The first questions of every topic are free; the full bank comes with a premium course that
// includes interview practice (set in Admin → Courses), and staff can always open it.

import { createHash } from 'node:crypto';
import type { Store } from '../store/store.ts';
import { INTERVIEW_QUESTIONS, TOPICS, type InterviewQuestion, type InterviewTopic, type McqQuestion } from '../content/interview/index.ts';
import { AppError } from './service.ts';

type Lang = 'en' | 'bn';
export interface InterviewAccess { full: boolean; unlock: { id: string; price: number | null } | null }

const FREE_MCQ_PER_TOPIC = 3;
const FREE_OPEN_PER_TOPIC = 1;
export const MOCK_SIZE = 20;
export const MOCK_SECONDS = 20 * 60;

/** The same option order for everyone, different for each question (so the answer is not always in one place). */
export function order(id: string): number[] {
  const h = createHash('sha256').update(`interview:${id}`).digest();
  const idx = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { const j = h[i]! % (i + 1); [idx[i], idx[j]] = [idx[j]!, idx[i]!]; }
  return idx; // idx[shown position] = original option index
}

const FREE = (() => {
  const free = new Set<string>();
  const seen = new Map<string, { mcq: number; open: number }>();
  for (const q of INTERVIEW_QUESTIONS) {
    const s = seen.get(q.topic) ?? { mcq: 0, open: 0 };
    if (q.kind === 'mcq' && s.mcq < FREE_MCQ_PER_TOPIC) { free.add(q.id); s.mcq++; }
    if (q.kind === 'open' && s.open < FREE_OPEN_PER_TOPIC) { free.add(q.id); s.open++; }
    seen.set(q.topic, s);
  }
  return free;
})();
const BY_ID = new Map(INTERVIEW_QUESTIONS.map((q) => [q.id, q]));

export class InterviewService {
  private readonly store: Store;
  private readonly now: () => Date;
  constructor(store: Store, now: () => Date = () => new Date()) { this.store = store; this.now = now; }

  isFree(id: string) { return FREE.has(id); }

  private question(id: string, access: InterviewAccess, lang: Lang): InterviewQuestion {
    const q = BY_ID.get(String(id));
    if (!q) throw new AppError('not_found', 404, lang === 'bn' ? 'এমন কোনো প্রশ্ন নেই।' : 'No such question.');
    if (!access.full && !FREE.has(q.id)) throw new AppError('locked', 403, lang === 'bn' ? 'পুরো প্রশ্নব্যাংক খুলতে ইন্টারভিউ প্র্যাকটিসসহ কোর্সটি কেনো।' : 'Buy the course that includes interview practice to open the full question bank.');
    return q;
  }

  private shown(q: InterviewQuestion, lang: Lang) {
    const base = { id: q.id, topic: q.topic, level: q.level, kind: q.kind, prompt: q.prompt[lang], free: FREE.has(q.id) };
    if (q.kind === 'mcq') return { ...base, options: order(q.id).map((i) => q.options[lang][i]) };
    return base;
  }

  private async progressDoc(learnerId: string) {
    return (await this.store.getDoc('interview_progress', learnerId))?.data ?? { answered: {}, mocks: [], rehearsed: {} };
  }
  private async saveProgress(learnerId: string, data: Record<string, unknown>) {
    await this.store.putDoc({ kind: 'interview_progress', id: learnerId, data, updatedAt: this.now().toISOString() });
  }

  /** Topics, the questions this learner can open (answers left out) and their progress. */
  async list(learnerId: string, lang: Lang, access: InterviewAccess) {
    const p = await this.progressDoc(learnerId);
    const open = INTERVIEW_QUESTIONS.filter((q) => access.full || FREE.has(q.id));
    const topics = (Object.keys(TOPICS) as InterviewTopic[]).map((t) => {
      const all = INTERVIEW_QUESTIONS.filter((q) => q.topic === t);
      const mcqs = all.filter((q) => q.kind === 'mcq');
      const done = mcqs.filter((q) => q.id in p.answered);
      return { id: t, name: TOPICS[t][lang], total: all.length, available: all.filter((q) => access.full || FREE.has(q.id)).length, answered: done.length, correct: done.filter((q) => p.answered[q.id] === true).length, mcq: mcqs.length };
    });
    return {
      access: { full: access.full, unlock: access.unlock },
      counts: { total: INTERVIEW_QUESTIONS.length, mcq: INTERVIEW_QUESTIONS.filter((q) => q.kind === 'mcq').length, open: INTERVIEW_QUESTIONS.filter((q) => q.kind === 'open').length, free: FREE.size },
      topics,
      questions: open.map((q) => this.shown(q, lang)),
      mock: { size: MOCK_SIZE, seconds: MOCK_SECONDS, available: access.full },
      progress: { answered: Object.keys(p.answered).length, correct: Object.values(p.answered).filter((v) => v === true).length, mocks: (p.mocks ?? []).slice(-5), rehearsed: Object.keys(p.rehearsed ?? {}).length },
    };
  }

  /** Checks one practice answer (the index the learner saw). */
  async check(learnerId: string, idIn: unknown, choiceIn: unknown, lang: Lang, access: InterviewAccess) {
    const q = this.question(String(idIn ?? ''), access, lang);
    if (q.kind !== 'mcq') throw new AppError('bad_request', 400, 'This question has a model answer, not options.');
    const choice = Number(choiceIn);
    if (!Number.isInteger(choice) || choice < 0 || choice > 3) throw new AppError('bad_request', 400, lang === 'bn' ? 'একটি অপশন বেছে নাও।' : 'Choose one option.');
    const result = this.mark(q, choice, lang);
    const p = await this.progressDoc(learnerId);
    p.answered = { ...p.answered, [q.id]: result.correct };
    await this.saveProgress(learnerId, p);
    return result;
  }

  private mark(q: McqQuestion, choice: number, lang: Lang) {
    const ord = order(q.id);
    const answer = ord.indexOf(q.answer);
    return { id: q.id, correct: choice === answer, answer, explanation: q.explanation[lang] };
  }

  /** A timed mock exam: the learner sends the questions they were given and their answers. */
  async mock(learnerId: string, body: Record<string, any>, lang: Lang, access: InterviewAccess) {
    if (!access.full) throw new AppError('locked', 403, lang === 'bn' ? 'মক পরীক্ষা পুরো প্রশ্নব্যাংকের অংশ।' : 'The mock exam is part of the full question bank.');
    const answers = body?.answers && typeof body.answers === 'object' ? body.answers as Record<string, unknown> : {};
    const ids = Array.isArray(body?.ids) ? [...new Set(body.ids.map(String))].slice(0, MOCK_SIZE) : Object.keys(answers).slice(0, MOCK_SIZE);
    if (!ids.length) throw new AppError('bad_request', 400, 'No questions were sent.');
    const results = ids.map((id) => {
      const q = this.question(id, access, lang);
      if (q.kind !== 'mcq') throw new AppError('bad_request', 400, 'Mock exams use multiple-choice questions only.');
      const raw = answers[id];
      const choice = raw === null || raw === undefined || raw === '' ? -1 : Number(raw);
      return { ...this.mark(q, choice, lang), topic: q.topic, choice: Number.isInteger(choice) ? choice : -1 };
    });
    const score = results.filter((r) => r.correct).length;
    const seconds = Math.max(0, Math.min(MOCK_SECONDS * 2, Math.round(Number(body?.seconds) || 0)));
    const byTopic = (Object.keys(TOPICS) as InterviewTopic[]).map((t) => {
      const r = results.filter((x) => x.topic === t);
      return r.length ? { id: t, name: TOPICS[t][lang], correct: r.filter((x) => x.correct).length, total: r.length } : null;
    }).filter(Boolean);
    const p = await this.progressDoc(learnerId);
    p.mocks = [...(p.mocks ?? []), { at: this.now().toISOString(), score, total: results.length, seconds }].slice(-20);
    p.answered = { ...p.answered, ...Object.fromEntries(results.map((r) => [r.id, r.correct])) };
    await this.saveProgress(learnerId, p);
    return { score, total: results.length, percent: Math.round((score / results.length) * 100), seconds, byTopic, results };
  }

  /** The model answer and key points for an "explain it" question. */
  async answer(learnerId: string, idIn: string, lang: Lang, access: InterviewAccess) {
    const q = this.question(idIn, access, lang);
    if (q.kind !== 'open') throw new AppError('bad_request', 400, 'This is a multiple-choice question.');
    const p = await this.progressDoc(learnerId);
    p.rehearsed = { ...(p.rehearsed ?? {}), [q.id]: this.now().toISOString() };
    await this.saveProgress(learnerId, p);
    return { id: q.id, modelAnswer: q.modelAnswer[lang], points: q.points[lang] };
  }
}
