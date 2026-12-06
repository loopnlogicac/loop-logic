// ML interview and exam practice bank (used by the ML Internship Bootcamp + Interview & Exam Prep).
import { PART1 } from './part1.ts';
import { PART2 } from './part2.ts';
import { PART3 } from './part3.ts';
export { TOPICS, type InterviewQuestion, type InterviewTopic, type McqQuestion, type OpenQuestion } from './types.ts';

export const INTERVIEW_QUESTIONS = [...PART1, ...PART2, ...PART3];
