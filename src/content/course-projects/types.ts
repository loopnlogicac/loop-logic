// Course projects: hands-on build projects for each subject, and the hands-on
// deliverable that closes each scripted Project Lab simulation. A learner reads a
// precise brief, builds the project with free tools, uploads the files, and gets
// an AI review against a fixed rubric, plus automatic checks that code runs on
// the upload. The checks are facts (they also cap the score); the AI scores the
// rubric and recommends how to improve both the result and the user interface.

import type { Bi } from '../project-lab.ts';
export type { Bi };

export const b = (en: string, bn: string): Bi => ({ en, bn });
/** Raw template for regexes and code samples: backslashes stay as written. */
export const r = String.raw;

export type SubjectId =
  | 'networks' | 'compiler' | 'dbms' | 'c' | 'data-structures' | 'algorithms'
  | 'oop-java' | 'python' | 'machine-learning' | 'operating-systems';
export type Level = 'core' | 'intermediate' | 'advanced';
/** What a rubric item judges: the result (correctness, completeness), the user interface, code quality, or the write-up. */
export type Area = 'result' | 'ui' | 'code' | 'docs';

/** A file to upload. `name` is an exact file name ("lexer.py") or a pattern with * ("*.sql", "screenshot*.png"), matched case-insensitively against the file's base name. */
export interface FileSpec { name: string; what: Bi; required: boolean }

/**
 * An automatic check run by code on the upload. `test` is one of:
 * - `{ file: true }`: a file matching `file` was uploaded;
 * - `{ re: '…' }`: some matching text file contains this pattern (case-insensitive, multiline);
 * - `{ all: ['…', '…'] }`: every pattern appears somewhere in the matching files;
 * - `{ not: '…' }`: no matching text file contains this pattern;
 * - `{ lines: n }`: the matching text files have at least n non-empty lines in total;
 * - `{ images: n }`: at least n screenshots were uploaded.
 * `file` defaults to every text file. `rubric` is the rubric item the check counts towards when the AI review is unavailable.
 */
export interface Check {
  id: string;
  rubric: string;
  file?: string;
  test: { file: true } | { re: string } | { all: string[] } | { not: string } | { lines: number } | { images: number };
  label: Bi;
  /** What to do when the check fails. */
  hint: Bi;
}

/** `look` is guidance for the AI reviewer (English): what earns full marks and the usual deductions. Weights in a rubric add up to 100. */
export interface RubricItem { id: string; area: Area; weight: number; title: Bi; look: string }

export interface Deliverable {
  /** One paragraph: what the learner builds and why. */
  goal: Bi;
  /** Numbered, specific, testable requirements. */
  requirements: Bi[];
  /** Exact sample inputs and outputs (code, not translated). */
  examples: { title: Bi; text: string }[];
  /** Starter files and sample data to copy. */
  starter: { name: string; lang: string; code: string; note?: Bi }[];
  /** What to upload. */
  files: FileSpec[];
  /** What a good user interface means for this project. */
  ui: Bi[];
  /** Checklist before submitting. */
  selfTest: Bi[];
  stretch: Bi[];
  rubric: RubricItem[];
  checks: Check[];
  /** Free tools to use. */
  tools: Bi;
}

/** A course topic the project uses. With `track` + `topic` it links to the tutorial page; with `lesson` to an adaptive lesson. */
export interface TopicRef { label: Bi; track?: string; topic?: string; lesson?: string }

export interface CourseProject {
  id: string;
  subject: SubjectId;
  level: Level;
  free: boolean;
  /** Rough hours of work for a student who has finished the topics. */
  hours: number;
  title: Bi;
  summary: Bi;
  /** The brief, as a message from a fictional client or team lead. */
  scenario: { from: Bi; text: Bi };
  topics: TopicRef[];
  deliverable: Deliverable;
}

export const SUBJECT_INFO: Record<SubjectId, { order: number; title: Bi; track?: string; course?: string }> = {
  networks: { order: 1, title: b('Computer Networks', 'কম্পিউটার নেটওয়ার্ক') },
  compiler: { order: 2, title: b('Compiler Design', 'কম্পাইলার ডিজাইন'), track: 'compiler-design' },
  dbms: { order: 3, title: b('Database Management Systems', 'ডেটাবেস ম্যানেজমেন্ট সিস্টেম'), track: 'dbms' },
  c: { order: 4, title: b('C Programming', 'সি প্রোগ্রামিং'), track: 'c', course: 'c-programming' },
  'data-structures': { order: 5, title: b('Data Structures', 'ডেটা স্ট্রাকচার'), track: 'data-structures', course: 'data-structures' },
  algorithms: { order: 6, title: b('Algorithms', 'অ্যালগরিদম'), track: 'algorithms', course: 'algorithms' },
  'oop-java': { order: 7, title: b('Object-Oriented Programming (Java)', 'অবজেক্ট-ওরিয়েন্টেড প্রোগ্রামিং (জাভা)'), track: 'oop-java' },
  python: { order: 8, title: b('Python Programming', 'পাইথন প্রোগ্রামিং'), track: 'python' },
  'machine-learning': { order: 9, title: b('Machine Learning', 'মেশিন লার্নিং'), track: 'machine-learning', course: 'machine-learning' },
  'operating-systems': { order: 10, title: b('Operating Systems', 'অপারেটিং সিস্টেম'), course: 'operating-systems' },
};

export const LEVELS: Record<Level, Bi> = {
  core: b('Core', 'কোর'),
  intermediate: b('Intermediate', 'মাঝারি'),
  advanced: b('Advanced', 'অ্যাডভান্সড'),
};

export const AREAS: Record<Area, Bi> = {
  result: b('Result', 'ফলাফল'),
  ui: b('User interface', 'ইউজার ইন্টারফেস'),
  code: b('Code quality', 'কোডের মান'),
  docs: b('Write-up', 'লিখিত ব্যাখ্যা'),
};
