// ML interview and exam practice: multiple-choice questions (graded on the server) and
// "explain it" questions with a model answer. Every question is in English and Bangla.
import type { Bi } from '../pricing-pack.ts';

export type InterviewTopic = 'basics' | 'data' | 'regression' | 'classification' | 'trees' | 'evaluation' | 'unsupervised' | 'math' | 'practice';
export type InterviewLevel = 'core' | 'intermediate';

export interface McqQuestion { id: string; kind: 'mcq'; topic: InterviewTopic; level: InterviewLevel; prompt: Bi; options: { en: string[]; bn: string[] }; answer: number; explanation: Bi }
export interface OpenQuestion { id: string; kind: 'open'; topic: InterviewTopic; level: InterviewLevel; prompt: Bi; modelAnswer: Bi; points: { en: string[]; bn: string[] } }
export type InterviewQuestion = McqQuestion | OpenQuestion;

/** A multiple-choice question: options are written [en, bn] pairs; `answer` is the index of the right one. */
export function mcq(id: string, topic: InterviewTopic, level: InterviewLevel, prompt: [string, string], options: [string, string][], answer: number, explanation: [string, string]): McqQuestion {
  return { id, kind: 'mcq', topic, level, prompt: { en: prompt[0], bn: prompt[1] }, options: { en: options.map((o) => o[0]), bn: options.map((o) => o[1]) }, answer, explanation: { en: explanation[0], bn: explanation[1] } };
}

/** An "explain it" question: a model answer and the key points an interviewer listens for. */
export function open(id: string, topic: InterviewTopic, level: InterviewLevel, prompt: [string, string], modelAnswer: [string, string], points: [string, string][]): OpenQuestion {
  return { id, kind: 'open', topic, level, prompt: { en: prompt[0], bn: prompt[1] }, modelAnswer: { en: modelAnswer[0], bn: modelAnswer[1] }, points: { en: points.map((p) => p[0]), bn: points.map((p) => p[1]) } };
}

export const TOPICS: Record<InterviewTopic, Bi> = {
  basics: { en: 'ML basics', bn: 'এমএল-এর মূল ধারণা' },
  data: { en: 'Data preparation', bn: 'ডেটা প্রস্তুতি' },
  regression: { en: 'Regression', bn: 'রিগ্রেশন' },
  classification: { en: 'Classification', bn: 'ক্লাসিফিকেশন' },
  trees: { en: 'Trees and ensembles', bn: 'ট্রি ও এনসেম্বল' },
  evaluation: { en: 'Evaluation and tuning', bn: 'মূল্যায়ন ও টিউনিং' },
  unsupervised: { en: 'Unsupervised learning', bn: 'আনসুপারভাইজড লার্নিং' },
  math: { en: 'Maths and statistics', bn: 'গণিত ও পরিসংখ্যান' },
  practice: { en: 'Case studies and practice', bn: 'কেস স্টাডি ও বাস্তব প্রয়োগ' },
};
