// Course catalog built from the Loop & Logic YouTube playlists.
// A course groups related playlists. Courses with adaptive lessons open in
// the reader; the rest link to the videos until lessons are written.

import type { Bi } from './pricing-pack.ts';
import type { CourseOutline } from './course-outline.ts';
import { getPlaylist } from './videos.ts';

export const CHANNEL = {
  name: 'Loop & Logic',
  url: 'https://www.youtube.com/@loopNlogic',
  site: 'https://loopnlogic.com',
  // Snapshot read from the channel page on 15 Nov 2026. With YOUTUBE_API_KEY set, channelInfo() gives
  // the live numbers instead (src/app/youtube-sync.ts refreshes them every few hours).
  subscribers: 6340,
  videos: 501,
  playlists: 30,
  checkedOn: '2026-11-15',
};

export interface LiveChannel { subscribers: number | null; videos: number; playlists: number; at: string }
let liveChannel: LiveChannel | null = null;
export function setLiveChannel(c: LiveChannel | null) { liveChannel = c; }
/** The channel with the latest numbers: live from YouTube when synced, otherwise the snapshot above. */
export function channelInfo() {
  return {
    name: CHANNEL.name, url: CHANNEL.url, site: CHANNEL.site,
    // A channel can hide its subscriber count; then the snapshot is kept.
    subscribers: liveChannel?.subscribers ?? CHANNEL.subscribers,
    videos: liveChannel?.videos ?? CHANNEL.videos,
    playlists: liveChannel?.playlists ?? CHANNEL.playlists,
    checkedOn: liveChannel?.at ?? CHANNEL.checkedOn,
    live: Boolean(liveChannel),
  };
}

export type CourseSubject = 'cse' | 'math' | 'physics' | 'eee' | 'business' | 'science';

export const SUBJECTS: Record<CourseSubject, Bi> = {
  cse: { en: 'Computer science', bn: 'কম্পিউটার সায়েন্স' },
  math: { en: 'Mathematics', bn: 'গণিত' },
  physics: { en: 'Physics', bn: 'পদার্থবিজ্ঞান' },
  eee: { en: 'Electrical & electronics', bn: 'ইলেকট্রিক্যাল ও ইলেকট্রনিক্স' },
  business: { en: 'Business', bn: 'ব্যবসা' },
  science: { en: 'General science', bn: 'সাধারণ বিজ্ঞান' },
};

export interface Playlist { id: string; title: string; videos: number; /** the real YouTube playlist, when id is an internal one */ youtubeId?: string }

export interface Course {
  id: string;
  code: string | null;
  subject: CourseSubject;
  title: Bi;
  blurb: Bi;
  playlists: Playlist[];
  lessons: string[]; // adaptive lesson ids
  practice: boolean; // has the "judge the AI coworker" practice
  /** Courses added from the admin site. Built-in courses leave these out (free). */
  access?: 'free' | 'paid';
  /** Display price, e.g. "৳ 499" (paid courses). */
  price?: string | null;
  /** Regular price before the offer, e.g. "৳ 2,500", shown struck through. */
  listPrice?: string | null;
  /** Percent saved against listPrice. */
  percentOff?: number | null;
  /** Months of access after buying (0 = for ever). */
  accessMonths?: number | null;
  /** Course outline (paid courses): modules, objectives, assessment. */
  outline?: CourseOutline | null;
  /** Videos anyone can watch in a paid course. */
  sampleIds?: string[];
  tint?: string | null;
  dynamic?: boolean;
  /** Left out of every list (off sale for now, or a pass): its page still opens by id for people who have it. */
  unlisted?: boolean;
  /** Opens practice areas (Project Lab, interview bank) and has no classes. */
  pass?: boolean;
  /** The written tutorial that goes with this course (a track id, e.g. "algorithms"). */
  track?: string | null;
  /** Premium courses moved to a new batch playlist: new video id → the ids it replaced (progress carries over). */
  aliases?: Record<string, string[]>;
  /** Premium page section: University CSE core, AI/ML and data careers, Juniors (Class 3–12), Research, or other. */
  group?: PremiumGroup | null;
  /** The course that comes free with this one (every Premium course except that one). */
  bonus?: { id: string; title: Bi; price: string } | null;
  /** True for the course that comes free with every other Premium course. */
  freeWithOthers?: boolean;
  /** Next batch: first class (YYYY-MM-DD) and the class days and time, e.g. "Fri & Sat, 8 pm". */
  batchStart?: string | null;
  batchDays?: Bi | null;
  /** Last day of the launch price (YYYY-MM-DD); none = the offer has no set end. */
  offerEnds?: string | null;
  instructor?: string | null;
  /** Served by the app (/api/courses/:id/instructor-photo?v=…); uploaded in the admin site. */
  instructorPhoto?: string | null;
}

export type PremiumGroup = 'cse' | 'career' | 'juniors' | 'research' | 'other';
export const PREMIUM_GROUPS: PremiumGroup[] = ['cse', 'career', 'juniors', 'research', 'other'];

/** The Premium page section for a paid course: the one an admin chose, else worked out from its ready-made outline or subject. */
export function premiumGroup(c: { group?: unknown; outlineTemplate?: unknown; subject?: unknown }): PremiumGroup {
  if (PREMIUM_GROUPS.includes(c.group as PremiumGroup)) return c.group as PremiumGroup;
  const t = String(c.outlineTemplate ?? '');
  if (t.startsWith('cse-')) return 'cse';
  if (t.startsWith('junior-')) return 'juniors';
  if (t.startsWith('research')) return 'research';
  if (/^(ml-|data-|prompts-|deep-)/.test(t)) return 'career';
  return c.subject === 'cse' ? 'cse' : 'other';
}

const pl = (id: string, title: string, videos: number): Playlist => ({ id, title, videos });

export const COURSES: Course[] = [
  {
    id: 'c-programming', code: null, subject: 'cse',
    title: { en: 'C Programming', bn: 'সি প্রোগ্রামিং' },
    blurb: { en: 'From your first program to loops, arrays and 2D arrays, plus solved PPS midterm and final papers. For SPL, PPS and HSC ICT Chapter 5.', bn: 'প্রথম প্রোগ্রাম থেকে লুপ, অ্যারে আর টু-ডি অ্যারে, সঙ্গে PPS মিডটার্ম ও ফাইনালের সমাধান। SPL, PPS ও এইচএসসি আইসিটি পঞ্চম অধ্যায়ের জন্য।' },
    playlists: [pl('PL66eeXZhO4z6o42wWTvMZZpwSAgxsQR5V', 'C Programming in Bangla | SPL, PPS & HSC ICT Chapter 5', 27), pl('PLdy3tDZmQLoc', 'Array in C', 2), pl('PLCrDUY95Hws4', 'C Programming Revision', 4)],
    lessons: [], practice: false,
  },
  {
    id: 'machine-learning', code: null, subject: 'cse',
    title: { en: 'Machine Learning', bn: 'মেশিন লার্নিং' },
    blurb: { en: 'Concepts, maths and examples in Bangla, from data to model decisions.', bn: 'বাংলায় ধারণা, গণিত আর উদাহরণ — ডেটা থেকে মডেলের সিদ্ধান্ত পর্যন্ত।' },
    playlists: [pl('PLZrRnQlMJw08', 'Machine Learning in Bangla | Concepts, Math & Examples', 13), pl('PL66eeXZhO4z4j8fCZd7x0MWL08pitnH4Q', 'Data Science & Machine Learning Bangla Tutorial | Full Course', 11)],
    lessons: ['classification-threshold', 'confusion-matrix'], practice: false,
  },
  {
    id: 'basic-accounting', code: null, subject: 'business',
    title: { en: 'Basic Accounting', bn: 'বেসিক অ্যাকাউন্টিং' },
    blurb: { en: 'Cost, price and profit — and how to check an AI’s pricing advice.', bn: 'খরচ, দাম আর লাভ — আর কীভাবে এআই-এর দামের পরামর্শ যাচাই করবে।' },
    playlists: [pl('PL66eeXZhO4z6egM60wj2oDm8WzMY4v1Lw', 'Basic Accounting', 3)],
    lessons: ['margin-basics'], practice: true,
  },
  {
    id: 'artificial-intelligence', code: null, subject: 'cse',
    title: { en: 'Artificial Intelligence', bn: 'আর্টিফিশিয়াল ইন্টেলিজেন্স' },
    blurb: { en: 'Search, reasoning and agents — the full course plus final-exam preparation.', bn: 'সার্চ, রিজনিং আর এজেন্ট — পূর্ণ কোর্স আর ফাইনাল প্রস্তুতি।' },
    playlists: [pl('PL66eeXZhO4z694xbE6GvcQqqJLX_N8cza', 'Artificial Intelligence (AI) Bangla Tutorial | Full Course', 21), pl('PL66eeXZhO4z4gwINt6SRVFFp-xhMyCs_N', 'Artificial Intelligence Final', 14)],
    lessons: [], practice: false,
  },
  {
    id: 'operating-systems', code: null, subject: 'cse',
    title: { en: 'Operating Systems', bn: 'অপারেটিং সিস্টেম' },
    blurb: { en: 'Processes, scheduling, memory and deadlocks, with final-exam solutions.', bn: 'প্রসেস, শিডিউলিং, মেমোরি আর ডেডলক — ফাইনালের সমাধানসহ।' },
    playlists: [pl('PL66eeXZhO4z6069rHpvH3j7sKsi42-lac', 'Operating System (OS) Full Course in Bangla', 20), pl('PL66eeXZhO4z4SaL9H1v_FOjsI3zz92P89', 'OS Final', 12)],
    lessons: ['cpu-scheduling'], practice: false,
  },
  {
    id: 'data-structures', code: null, subject: 'cse',
    title: { en: 'Data Structures', bn: 'ডেটা স্ট্রাকচার' },
    blurb: { en: 'Live classes from Spring 2026: structures, linked lists, stacks, queues and expression evaluation.', bn: 'স্প্রিং ২০২৬-এর লাইভ ক্লাস: স্ট্রাকচার, লিংকড লিস্ট, স্ট্যাক, কিউ আর এক্সপ্রেশন ইভ্যালুয়েশন।' },
    playlists: [pl('PL66eeXZhO4z4Alloq0LhOoXnov8_mvEz0', 'Data Structures Live Class Spring - 2026', 10)],
    lessons: ['stack-queue'], practice: false,
  },
  {
    id: 'algorithms', code: null, subject: 'cse',
    title: { en: 'Algorithms', bn: 'অ্যালগরিদম' },
    blurb: { en: 'Sorting, searching, graphs and complexity.', bn: 'সর্টিং, সার্চিং, গ্রাফ আর কমপ্লেক্সিটি।' },
    playlists: [pl('PL66eeXZhO4z6y7NDo_jAEd9RYy8TfYgB7', 'Algorithm', 11)],
    lessons: ['euclid-gcd'], practice: false,
  },
  {
    id: 'discrete-math', code: null, subject: 'math',
    title: { en: 'Discrete Mathematics', bn: 'ডিসক্রিট ম্যাথমেটিক্স' },
    blurb: { en: 'Logic, sets, relations and counting, in two series.', bn: 'লজিক, সেট, রিলেশন আর গণনা — দুই সিরিজে।' },
    playlists: [pl('PL66eeXZhO4z6epJkdJnHNY6swkIZG7sRH', 'Discrete Mathematics', 10), pl('PLRxmKODZHZdY', 'Discrete Mathematics 2.0', 11)],
    lessons: ['propositional-logic'], practice: false,
  },
  {
    id: 'theory-of-computation', code: null, subject: 'cse',
    title: { en: 'Theory of Computation', bn: 'থিওরি অব কম্পিউটেশন' },
    blurb: { en: 'Automata and languages for the mid-term.', bn: 'মিড-টার্মের জন্য অটোমাটা আর ল্যাঙ্গুয়েজ।' },
    playlists: [pl('PLaneiiW1yIwA', 'TOC MID TERM', 7)],
    lessons: [], practice: false,
  },
  {
    id: 'software-engineering', code: null, subject: 'cse',
    title: { en: 'Software Engineering', bn: 'সফটওয়্যার ইঞ্জিনিয়ারিং' },
    blurb: { en: 'Process models, requirements and design.', bn: 'প্রসেস মডেল, রিকোয়ারমেন্ট আর ডিজাইন।' },
    playlists: [pl('PL66eeXZhO4z7F__j9fnTgOajGUmo8nzuu', 'SWE', 7)],
    lessons: [], practice: false,
  },
  {
    id: 'computer-fundamentals', code: null, subject: 'cse',
    title: { en: 'Computer Fundamentals', bn: 'কম্পিউটার ফান্ডামেন্টালস' },
    blurb: { en: 'Number systems, hardware and the basics every CSE student needs.', bn: 'সংখ্যা পদ্ধতি, হার্ডওয়্যার আর প্রতিটি সিএসই শিক্ষার্থীর দরকারি মূল বিষয়।' },
    playlists: [pl('PL66eeXZhO4z6_OfsZzit4MHDnZFEYsvRP', 'Computer Fundamental', 24)],
    lessons: [], practice: false,
  },
  {
    id: 'problem-solving', code: null, subject: 'cse',
    title: { en: 'Problem Solving (Beecrowd)', bn: 'প্রবলেম সলভিং (বিক্রাউড)' },
    blurb: { en: 'Worked Beecrowd problems, step by step.', bn: 'ধাপে ধাপে বিক্রাউড সমস্যার সমাধান।' },
    playlists: [pl('PLUYyHYU-qzUU', 'Beecrowd Problem Solving', 8)],
    lessons: [], practice: false,
  },
  {
    id: 'digital-logic', code: null, subject: 'cse',
    title: { en: 'Digital Logic Design', bn: 'ডিজিটাল লজিক ডিজাইন' },
    blurb: { en: 'Gates, Boolean algebra and simplification.', bn: 'গেট, বুলিয়ান অ্যালজেবরা আর সরলীকরণ।' },
    playlists: [pl('PLDrZyglXC0_I', 'Digital Logic Design', 4)],
    lessons: ['logic-gates'], practice: false,
  },
  {
    id: 'mat-101', code: 'MAT-101', subject: 'math',
    title: { en: 'Mathematics I', bn: 'গণিত ১' },
    blurb: { en: 'The DIU first-semester maths course.', bn: 'ডিআইইউ প্রথম সেমিস্টারের গণিত কোর্স।' },
    playlists: [pl('PLKI11uRhyWyo', 'MAT-101', 12)],
    lessons: [], practice: false,
  },
  {
    id: 'mat-102', code: 'MAT-102', subject: 'math',
    title: { en: 'Mathematics II', bn: 'গণিত ২' },
    blurb: { en: 'The DIU second maths course.', bn: 'ডিআইইউ দ্বিতীয় গণিত কোর্স।' },
    playlists: [pl('PL66eeXZhO4z7a-pM3YV38JP5f5U1rofBw', 'MAT-102 (MAT102) | DIU', 17)],
    lessons: [], practice: false,
  },
  {
    id: 'engineering-math', code: null, subject: 'math',
    title: { en: 'Engineering Mathematics', bn: 'ইঞ্জিনিয়ারিং ম্যাথমেটিক্স' },
    blurb: { en: 'Core methods for engineering courses.', bn: 'ইঞ্জিনিয়ারিং কোর্সের মূল পদ্ধতি।' },
    playlists: [pl('PL66eeXZhO4z40zsmGF1svBVHtvCVSJUZL', 'Engineering Mathematics', 5)],
    lessons: [], practice: false,
  },
  {
    id: 'phy-101', code: 'PHY-101', subject: 'physics',
    title: { en: 'Physics I', bn: 'পদার্থবিজ্ঞান ১' },
    blurb: { en: 'The DIU first physics course.', bn: 'ডিআইইউ প্রথম পদার্থবিজ্ঞান কোর্স।' },
    playlists: [pl('PL66eeXZhO4z4wFFpXCW6vbegJxBcaYz-n', 'PHY-101 (PHY101) | DIU', 12)],
    lessons: [], practice: false,
  },
  {
    id: 'phy-102', code: 'PHY-102', subject: 'physics',
    title: { en: 'Physics II', bn: 'পদার্থবিজ্ঞান ২' },
    blurb: { en: 'The DIU second physics course.', bn: 'ডিআইইউ দ্বিতীয় পদার্থবিজ্ঞান কোর্স।' },
    playlists: [pl('PL66eeXZhO4z6V0_URcjkELL-J-8GZTjfJ', 'PHY-102', 14)],
    lessons: [], practice: false,
  },
  {
    id: 'electric-circuits', code: null, subject: 'eee',
    title: { en: 'Electric Circuits', bn: 'ইলেকট্রিক সার্কিট' },
    blurb: { en: 'DC and AC circuit analysis, lab work and final preparation.', bn: 'ডিসি ও এসি সার্কিট বিশ্লেষণ, ল্যাব আর ফাইনাল প্রস্তুতি।' },
    playlists: [pl('PL66eeXZhO4z7zxrEROpPg7HvBrQ-afEHs', 'Electric Circuits Bangla Tutorial | DC & AC', 26), pl('PLeWFoKcHbhAg', 'EC Final', 8), pl('PL66eeXZhO4z7DqidWoQjJpd-QC7DoO2xD', 'Electric Circuits Lab', 2)],
    lessons: ['ohms-law'], practice: false,
  },
  {
    id: 'electronic-devices', code: null, subject: 'eee',
    title: { en: 'Electronic Devices and Circuits', bn: 'ইলেকট্রনিক ডিভাইস ও সার্কিট' },
    blurb: { en: 'Diodes, transistors and question solutions.', bn: 'ডায়োড, ট্রানজিস্টর আর প্রশ্নের সমাধান।' },
    playlists: [pl('PLLpPXGmhoSA0', 'Electronic Devices and Circuits Bangla | EDC', 7)],
    lessons: [], practice: false,
  },
  {
    id: 'instrumentation-control', code: null, subject: 'eee',
    title: { en: 'Instrumentation and Control', bn: 'ইনস্ট্রুমেন্টেশন ও কন্ট্রোল' },
    blurb: { en: 'Measurement and control systems, with final preparation.', bn: 'পরিমাপ ও নিয়ন্ত্রণ ব্যবস্থা — ফাইনাল প্রস্তুতিসহ।' },
    playlists: [pl('PL66eeXZhO4z7sZtR9PMHy41ipvrUp5jSD', 'Instrumental and Control', 19), pl('PLJ_Ql24cr4dw', 'IC Final', 6)],
    lessons: [], practice: false,
  },
  {
    id: 'biology-chemistry', code: null, subject: 'science',
    title: { en: 'Introduction to Biology and Chemistry', bn: 'জীববিজ্ঞান ও রসায়নের ভূমিকা' },
    blurb: { en: 'Foundations for non-major science courses.', bn: 'নন-মেজর বিজ্ঞান কোর্সের ভিত্তি।' },
    playlists: [pl('PL66eeXZhO4z65dn52igceukP7BfnG6PZV', 'Introduction to Biology and Chemistry', 7)],
    lessons: [], practice: false,
  },
];

// Video counts come from the playlist data, not from the hand-written numbers above.
for (const course of COURSES) {
  for (const p of course.playlists) {
    const data = getPlaylist(p.id);
    if (data) p.videos = data.videoIds.length;
  }
}

// Courses added from the admin site, and built-in courses an admin has hidden.
let EXTRA_COURSES: Course[] = [];
let HIDDEN_COURSES = new Set<string>();
export function setExtraCourses(courses: Course[], hidden: string[] = []) {
  EXTRA_COURSES = courses;
  HIDDEN_COURSES = new Set(hidden);
}
/** Every course a page can open, unlisted ones included. */
export const everyCourse = (): Course[] => [...COURSES, ...EXTRA_COURSES].filter((c) => !HIDDEN_COURSES.has(c.id));
/** Every course shown in lists: built-in ones first, then admin-added ones. */
export const allCourses = (): Course[] => everyCourse().filter((c) => !c.unlisted);
export const isBuiltInCourse = (id: string) => COURSES.some((c) => c.id === id);
export const getCourse = (id: string) => everyCourse().find((c) => c.id === id);
export const courseForLesson = (lessonId: string) => COURSES.find((c) => c.lessons.includes(lessonId));
export const playlistUrl = (id: string) => `https://www.youtube.com/playlist?list=${encodeURIComponent(id)}`;
/** YouTube link for one of a course's playlists, or null when it has none (paid courses). */
export const coursePlaylistUrl = (c: Course, p: Playlist) => (c.access === 'paid' ? null : playlistUrl(p.youtubeId ?? p.id));
