// The one real lesson with seven levels (/lesson.html?id=stack-queue): a separate level for
// each part, a memory of the student's words, and Bangla in brackets. Fixed rules, no AI
// (src/app/personalization-demo.ts). Each student's actions are saved in their reading
// profile, so the lesson is as they left it when they come back.

import type { Lang } from '../content/pricing-pack.ts';
import type { Level } from '../content/congress-lesson.ts';
import { getLesson } from '../content/lessons.ts';
import type { ReadingService } from '../reading/service.ts';
import type { ReadingProfile } from '../reading/profile.ts';
import { LEVELS, MAX_SAVED, type PersonalizationDemo } from './personalization-demo.ts';
import { AppError } from './service.ts';

const LESSON = 'stack-queue';
/** The three versions every lesson has are levels 1, 4 and 7 here, so nobody's page changes until they act. */
const START: Record<number, Level> = { 1: 1, 2: 4, 3: 7 };

export class LessonLevels {
  private readonly rules: PersonalizationDemo;
  private readonly reading: ReadingService;
  constructor(rules: PersonalizationDemo, reading: ReadingService) { this.rules = rules; this.reading = reading; }

  private check(id: string) {
    if (id !== LESSON) throw new AppError('not_found', 404, 'This lesson does not have seven levels yet.', undefined, 'এই পাঠে এখনো সাতটি স্তর নেই।');
  }

  private saved(p: ReadingProfile) {
    return p.lessonActions[LESSON] ?? { start: START[p.level[getLesson(LESSON)!.subject]] ?? 4, events: [] };
  }

  private page(a: { start: number; events: unknown[] }, lang: Lang) {
    return { enabled: true as const, levels: LEVELS, start: a.start, ...this.rules.saved(a.events, a.start as Level, lang) };
  }

  /** The lesson as this student should see it. Off when they switched adapting off, or a guardian has not agreed. */
  async view(learnerId: string, id: string, lang: Lang) {
    this.check(id);
    const p = await this.reading.profile(learnerId);
    return p.enabled ? this.page(this.saved(p), lang) : { enabled: false as const };
  }

  async act(learnerId: string, id: string, event: unknown, lang: Lang) {
    this.check(id);
    const p = await this.reading.profile(learnerId);
    if (!p.enabled) throw new AppError('not_adapted', 409, 'This page is not being adapted to you.', undefined, 'এই পাতা এখন তোমার মতো করে সাজানো হচ্ছে না।');
    let page!: ReturnType<LessonLevels['page']>;
    await this.reading.saveLessonActions(learnerId, LESSON, (stored) => {
      const before = this.saved(stored);
      if (before.events.length >= MAX_SAVED) throw new AppError('lesson_full', 409, 'This lesson has a very long history. Press “Start again” to continue.', undefined, 'এই পাঠে অনেক কাজ জমে গেছে। চালিয়ে যেতে “আবার শুরু করো” চাপো।');
      const after = { start: before.start, events: [...before.events, event] };
      page = this.page(after, lang); // refuses anything that is not an action of this lesson
      return after;
    });
    const e = event as { type: string; idea: string; choice: number };
    // An answer also counts as this lesson's quiz answer: progress, mastery and study advice use it.
    if (e.type === 'answer') await this.reading.checkQuiz(learnerId, { lessonId: LESSON, blockId: page.ideas.find((i) => i.id === e.idea)!.block, choice: e.choice, lang });
    return page;
  }

  /** Forgets this lesson's actions. Quiz answers already counted stay in the student's progress. */
  async restart(learnerId: string, id: string, lang: Lang) {
    this.check(id);
    await this.reading.saveLessonActions(learnerId, LESSON, () => null);
    return this.view(learnerId, id, lang);
  }
}
