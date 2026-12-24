// The top of the student dashboard (My learning), gathered in one call:
// - one "Continue where you left off" card: the most recent of a tutorial topic, a video, or an
//   unfinished coding problem;
// - the student's Premium courses (bought, or with a payment being checked) with progress and next batch;
// - tutorial tracks they are reading: topics read of the total, and the next topic;
// - coding problems: points, solved, rank this month, a next problem to try; and the next contest;
// - class assignments that are not finished, soonest due first.
// Everything comes from what the student did on the site; nothing is made up.

import type { Store, ReadingEventRow } from '../store/store.ts';
import type { TutorialService } from './tutorials.ts';
import type { WatchService } from './watch.ts';
import type { OrderService } from './orders.ts';
import type { JudgeService } from './judge.ts';
import type { ContestService } from './contests.ts';
import type { ClassService } from './classes.ts';
import { premiumFacts } from './learner.ts';
import { everyCourse, getCourse } from '../content/courses.ts';
import { getVideo } from '../content/videos.ts';

type Lang = 'en' | 'bn';
type Json = Record<string, any>;

/** The one "continue where you left off" card. */
export interface ContinueCard {
  kind: 'tutorial' | 'video' | 'premium' | 'problem';
  title: string;
  /** Tutorial track or course name; for a problem, the verdict of the last try. */
  context: string | null;
  href: string;
  percent?: number;
  watched?: number;
  total?: number;
  isNext?: boolean;
  at: string;
}

export interface HomeDeps {
  store: Store;
  tutorials: TutorialService;
  watch: WatchService;
  orders?: OrderService;
  judge?: JudgeService;
  contests?: ContestService;
  classes?: ClassService;
  now?: () => Date;
}

export class HomeService {
  private readonly d: HomeDeps;
  private readonly now: () => Date;
  constructor(deps: HomeDeps) {
    this.d = deps;
    this.now = deps.now ?? (() => new Date());
  }

  async summary(learnerId: string, signedIn: boolean, lang: Lang) {
    const events = await this.d.store.readingEvents(learnerId);
    const [premium, tutorials, coding, contest, assignments] = await Promise.all([
      this.premium(learnerId, signedIn, lang, events),
      Promise.resolve(this.tutorialProgress(events, lang)),
      this.d.judge && signedIn ? this.d.judge.forHome(learnerId, lang) : Promise.resolve(null),
      this.d.contests ? this.d.contests.next(lang) : Promise.resolve(null),
      this.d.classes && signedIn ? this.assignments(learnerId, lang) : Promise.resolve([]),
    ]);
    const card = await this.continueCard(learnerId, events, premium, tutorials, coding, lang);
    return { continue: card, premium, videoCourses: await this.videoCourses(learnerId, events, lang), tutorials, coding, contest, assignments, now: this.now().toISOString() };
  }

  // ── Premium courses ──
  private async premium(learnerId: string, signedIn: boolean, lang: Lang, events: ReadingEventRow[]) {
    if (!this.d.orders || !signedIn) return [];
    const paid = everyCourse().filter((c) => c.access === 'paid');
    const access = await this.d.orders.myAccess(learnerId, true, paid.map((c) => c.id));
    const ids = [...access.owned, ...access.pending];
    const progress = await this.d.watch.progressAll(learnerId, ids, events);
    return ids.map((id) => {
      const c = getCourse(id)!;
      const p = progress[id] ?? { total: 0, watched: 0, percent: 0, nextUp: null, lastAt: null };
      const owned = access.owned.includes(id);
      const facts = premiumFacts(c, lang, this.now());
      return {
        id, title: c.title[lang] || c.title.en, code: c.code ?? null, subject: c.subject, group: facts.group, tint: c.tint ?? null, pass: c.pass === true,
        state: owned ? 'owned' as const : 'pending' as const, preview: access.preview[id] ?? 0,
        total: p.total, watched: p.watched, percent: p.percent, nextUp: owned ? p.nextUp : null, lastAt: p.lastAt,
        batchStart: facts.batchStart, batchDays: facts.batchDays, instructor: facts.instructor,
      };
    }).sort((a, b) => String(b.lastAt ?? '').localeCompare(String(a.lastAt ?? '')));
  }

  // ── free video courses the student has started, most recent first ──
  private async videoCourses(learnerId: string, events: ReadingEventRow[], lang: Lang) {
    const ids = [...new Set(events.filter((e) => e.type === 'video' && e.lessonId?.startsWith('course:')).map((e) => e.lessonId!.slice('course:'.length)))]
      .filter((id) => getCourse(id) && getCourse(id)!.access !== 'paid');
    if (!ids.length) return [];
    const progress = await this.d.watch.progressAll(learnerId, ids, events);
    return ids.map((id) => {
      const c = getCourse(id)!;
      const p = progress[id]!;
      return { id, title: c.title[lang] || c.title.en, code: c.code ?? null, subject: c.subject, tint: c.tint ?? null, total: p.total, watched: p.watched, percent: p.percent, nextUp: p.nextUp, lastAt: p.lastAt };
    }).filter((c) => c.total).sort((a, b) => String(b.lastAt ?? '').localeCompare(String(a.lastAt ?? ''))).slice(0, 12);
  }

  // ── tutorials: topics read (opened) of the topics written so far, and what comes next ──
  private tutorialProgress(events: ReadingEventRow[], lang: Lang) {
    const read = new Map<string, Map<string, string>>(); // track → topic → last opened
    for (const e of events) {
      if (e.type !== 'view' || !e.lessonId?.startsWith('tutorial:')) continue;
      const [, track, topic] = e.lessonId.split(':');
      if (!track || !topic) continue;
      const m = read.get(track) ?? new Map<string, string>();
      if ((m.get(topic) ?? '') < e.at) m.set(topic, e.at);
      read.set(track, m);
    }
    const out = [];
    for (const [trackId, topics] of read) {
      let t;
      try { t = this.d.tutorials.track(trackId, lang); } catch { continue; } // hidden or removed track
      const all = t.modules.flatMap((m: Json) => m.topics.filter((x: Json) => x.available).map((x: Json) => ({ id: x.id as string, title: x.title as string })));
      if (!all.length) continue;
      const lastTopic = [...topics.entries()].sort((a, b) => b[1].localeCompare(a[1]))[0]!;
      const idx = all.findIndex((x: { id: string }) => x.id === lastTopic[0]);
      const next = all.slice(idx + 1).find((x: { id: string }) => !topics.has(x.id)) ?? all.find((x: { id: string }) => !topics.has(x.id)) ?? null;
      const done = all.filter((x: { id: string }) => topics.has(x.id)).length;
      out.push({
        track: trackId, title: t.title, read: done, total: all.length, percent: Math.round((done / all.length) * 100),
        last: { topic: lastTopic[0], title: all[idx]?.title ?? lastTopic[0], at: lastTopic[1] }, next,
      });
    }
    return out.sort((a, b) => b.last.at.localeCompare(a.last.at)).slice(0, 6);
  }

  // ── class assignments that are not finished ──
  private async assignments(learnerId: string, lang: Lang) {
    const { classes } = await this.d.classes!.studentClasses(learnerId, lang, false);
    const now = this.now().getTime();
    const out = [];
    for (const c of classes) {
      if (c.status !== 'active') continue;
      for (const a of c.assignments) {
        const done = a.items.filter((i: Json) => i.done).length;
        if (done === a.items.length) continue;
        const due = a.due ? Date.parse(a.due) : null;
        const next = a.items.find((i: Json) => !i.done) as Json | undefined;
        out.push({
          classId: c.id, className: c.name, id: a.id, title: a.title, due: a.due ?? null, done, total: a.items.length,
          overdue: due !== null && due < now, soon: due !== null && due >= now && due - now < 3 * 86_400_000,
          next: next ? { kind: next.kind, title: next.title, track: next.track ?? null, topic: next.topic ?? null, lab: next.lab ?? null, quizId: next.quizId ?? null, problem: next.problem ?? null } : null,
        });
      }
    }
    return out.sort((a, b) => String(a.due ?? '9999').localeCompare(String(b.due ?? '9999'))).slice(0, 8);
  }

  // ── one card: the most recent thing to pick up again ──
  private async continueCard(learnerId: string, events: ReadingEventRow[], premium: { id: string; state: string }[], tutorials: ReturnType<HomeService['tutorialProgress']>, coding: Json | null, lang: Lang): Promise<ContinueCard | null> {
    const options: { at: string; card: Omit<ContinueCard, 'at'> }[] = [];
    const t = tutorials[0];
    if (t) {
      const target = t.next ?? { id: t.last.topic, title: t.last.title };
      options.push({ at: t.last.at, card: { kind: 'tutorial', title: target.title, context: t.title, percent: t.percent, isNext: Boolean(t.next), href: `/learn.html?track=${encodeURIComponent(t.track)}&topic=${encodeURIComponent(target.id)}` } });
    }
    // The most recently watched course, free or Premium (a Premium one only while the student has it).
    let lastVideo: ReadingEventRow | null = null;
    for (const e of events) if (e.type === 'video' && e.lessonId?.startsWith('course:') && (!lastVideo || e.at > lastVideo.at)) lastVideo = e;
    if (lastVideo) {
      const courseId = lastVideo.lessonId!.slice('course:'.length);
      const c = getCourse(courseId);
      if (c && (c.access !== 'paid' || premium.some((x) => x.id === courseId && x.state === 'owned'))) {
        const p = (await this.d.watch.progressAll(learnerId, [courseId], events))[courseId];
        if (p?.nextUp && p.watched < p.total) {
          options.push({ at: lastVideo.at, card: {
            kind: c.access === 'paid' ? 'premium' : 'video', title: getVideo(p.nextUp)?.title ?? c.title.en, context: c.title[lang] || c.title.en,
            percent: p.percent, watched: p.watched, total: p.total, href: `/watch.html?course=${encodeURIComponent(courseId)}&v=${encodeURIComponent(p.nextUp)}`,
          } });
        }
      }
    }
    // A practice problem tried but not solved yet.
    if (coding?.last && !coding.last.solved && !coding.last.contestId) {
      options.push({ at: coding.last.at, card: { kind: 'problem', title: coding.last.title, context: coding.last.verdict, href: `/problem.html?id=${encodeURIComponent(coding.last.problemId)}` } });
    }
    options.sort((a, b) => b.at.localeCompare(a.at));
    return options[0] ? { ...options[0].card, at: options[0].at } : null;
  }
}
