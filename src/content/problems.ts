// Practice problems graded by hidden test cases (see src/app/judge.ts).
//
// Built-in problems are made by content-kit/problems/build.py, which answers every case with a
// reference solution and cross-checks it with a slower one. Admins can add their own problems.
//
// Every problem uses the contest format: the first line of the input is T, the number of test
// cases, then T cases; the program prints exactly one line per case. A whole test file is graded
// in ONE sandbox run, and the line that differs tells which case failed.

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { RunLanguage } from '../app/runner.ts';

export type Bi = { en: string; bn: string };
export type ProblemLevel = 'cc2' | 'cc3' | 'cc4' | 'open';
export type Difficulty = 'easy' | 'medium' | 'hard';
export const PROBLEM_LEVELS: ProblemLevel[] = ['cc2', 'cc3', 'cc4', 'open'];
export const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];
export interface TestCase { in: string; out: string }

export interface Problem {
  id: string;
  level: ProblemLevel;
  difficulty: Difficulty;
  points: number;
  tags: string[];
  title: Bi;
  statement: Bi;
  input: Bi;
  output: Bi;
  hint: Bi | null;
  starter: Partial<Record<RunLanguage, string>>;
  sample: TestCase[];
  /** The hidden cases, graded together in one file. */
  tests: TestCase[];
  /** Added in the admin site (built-in problems come from content-kit/problems). */
  custom: boolean;
  /** Kept out of practice until the contests that use it are over. */
  contestOnly: boolean;
  /** An admin's draft, or a built-in problem an admin turned off. */
  hidden: boolean;
}

/** The text a program reads for these cases: T, then each case. */
export const testFile = (cases: TestCase[]) => `${cases.length}\n${cases.map((c) => `${c.in.replace(/\n+$/, '')}\n`).join('')}`;

/** Loads the built-in problems from content-kit/problems/data, in index order. */
export function loadBuiltInProblems(kitDir: string): Problem[] {
  const dir = join(kitDir, 'problems', 'data');
  if (!existsSync(join(dir, 'index.json'))) return [];
  const { order } = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) as { order: string[] };
  return order.map((id) => {
    const d = JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8'));
    return {
      id: d.id, level: d.level, difficulty: d.difficulty, points: d.points, tags: d.tags ?? [],
      title: d.title, statement: d.statement, input: d.input, output: d.output, hint: d.hint ?? null,
      starter: d.starter ?? {}, sample: d.sample, tests: d.hidden, custom: false, contestOnly: false, hidden: false,
    } satisfies Problem;
  });
}
