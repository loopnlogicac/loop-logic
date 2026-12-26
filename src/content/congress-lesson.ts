// Content for the seven-level "stack-queue" lesson and its demo (/congress.html).
// Levels 1, 4 and 7 are the lesson's own three versions (src/content/lessons-more.ts,
// "stack-queue"); levels 2, 3, 5 and 6 sit between them and are written here.
// `bangla` lists, for each English version, the phrases that readers whose English is
// weaker usually find hard, hardest first. All of it is written in advance: no AI call.

import { getLesson } from './lessons.ts';
import type { Bi } from './pricing-pack.ts';

export type Level = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type IdeaId = 'stack' | 'queue' | 'array';

export interface Term {
  id: string;
  /** How the word appears in the text; the first match is used. */
  match: Bi;
  meaning: Bi;
  /** Levels at which it is explained without being asked, unless the reader knows it. */
  explain?: [Level, Level];
}
export interface Hard { phrase: string; bn: string; term?: string }
export interface Idea {
  id: IdeaId;
  block: string;
  title: Bi;
  topic: string;
  text: Record<Level, Bi>;
  /** Words a right answer to this idea's question shows the reader can use. */
  core: string[];
  bangla: Record<Level, [Hard, Hard]>;
  /** Shown after a mistake. */
  steps: Bi[];
  /** Explains this idea through one the reader already knows. */
  link?: { from: IdeaId[]; text: Bi };
}

const lesson = getLesson('stack-queue')!;
const own = (block: string, between: Record<2 | 3 | 5 | 6, Bi>): Record<Level, Bi> => {
  const t = lesson.blocks.find((b) => b.id === block)!.text;
  return { 1: t[1], 2: between[2], 3: between[3], 4: t[2], 5: between[5], 6: between[6], 7: t[3] };
};

export const TERMS: Term[] = [
  { id: 'stack', match: { en: 'stack', bn: 'স্ট্যাক' }, explain: [1, 2], meaning: { en: 'a list where you add and remove only at the top', bn: 'এমন তালিকা, যেখানে যোগ ও সরানো হয় শুধু ওপরে' } },
  { id: 'lifo', match: { en: 'LIFO', bn: 'LIFO' }, explain: [1, 3], meaning: { en: 'short for Last In, First Out', bn: 'Last In, First Out: শেষে ঢোকে, আগে বের হয়' } },
  { id: 'push', match: { en: 'push', bn: 'push' }, meaning: { en: 'add an item on top', bn: 'ওপরে একটি আইটেম রাখা' } },
  { id: 'pop', match: { en: 'pop', bn: 'pop' }, meaning: { en: 'take the top item off', bn: 'ওপরের আইটেম তুলে নেওয়া' } },
  { id: 'queue', match: { en: 'queue', bn: 'কিউ' }, explain: [1, 2], meaning: { en: 'a list where you add at the back and remove from the front', bn: 'এমন তালিকা, যেখানে যোগ হয় পেছনে আর বের হয় সামনে থেকে' } },
  { id: 'fifo', match: { en: 'FIFO', bn: 'FIFO' }, explain: [1, 3], meaning: { en: 'short for First In, First Out', bn: 'First In, First Out: আগে ঢোকে, আগে বের হয়' } },
  { id: 'enqueue', match: { en: 'enqueue', bn: 'enqueue' }, meaning: { en: 'add an item at the back', bn: 'পেছনে একটি আইটেম যোগ করা' } },
  { id: 'dequeue', match: { en: 'dequeue', bn: 'dequeue' }, meaning: { en: 'take the front item out', bn: 'সামনের আইটেম বের করা' } },
  { id: 'overflow', match: { en: 'overflow', bn: 'ওভারফ্লো' }, meaning: { en: 'trying to add when it is already full', bn: 'ভরা থাকার পরও যোগ করার চেষ্টা' } },
  { id: 'underflow', match: { en: 'underflow', bn: 'আন্ডারফ্লো' }, meaning: { en: 'trying to remove when it is empty', bn: 'খালি থাকার পরও সরানোর চেষ্টা' } },
  { id: 'bracket-matching', match: { en: 'bracket matching', bn: 'ব্র্যাকেট মেলানো' }, explain: [4, 5], meaning: { en: 'checking that every opened bracket is closed', bn: 'খোলা প্রতিটি ব্র্যাকেট বন্ধ হয়েছে কি না দেখা' } },
  { id: 'call-stack', match: { en: 'call stack', bn: 'কল স্ট্যাক' }, explain: [5, 6], meaning: { en: 'the stack of functions that have not finished yet', bn: 'এখনো শেষ হয়নি এমন ফাংশনগুলোর স্ট্যাক' } },
  { id: 'adt', match: { en: 'abstract data type', bn: 'অ্যাবস্ট্র্যাক্ট ডেটা টাইপ' }, explain: [5, 6], meaning: { en: 'defined by what it does, not by how it is stored', bn: 'কী কাজ করে তা দিয়ে চেনা যায়, কীভাবে রাখা হয় তা দিয়ে নয়' } },
  { id: 'dfs', match: { en: 'depth-first search', bn: 'ডেপথ-ফার্স্ট সার্চ' }, meaning: { en: 'follows one path to its end before trying another', bn: 'একটি পথের শেষ পর্যন্ত গিয়ে তবে আরেকটি ধরে' } },
  { id: 'bfs', match: { en: 'breadth-first search', bn: 'ব্রেডথ-ফার্স্ট সার্চ' }, explain: [4, 5], meaning: { en: 'visits the nearest points first', bn: 'কাছের বিন্দুগুলো আগে দেখে' } },
  { id: 'ready-queue', match: { en: 'ready queue', bn: 'রেডি কিউ' }, explain: [4, 5], meaning: { en: 'programs waiting for their turn on the processor', bn: 'প্রসেসরে পালার অপেক্ষায় থাকা প্রোগ্রামের লাইন' } },
  { id: 'constant-time', match: { en: 'constant time', bn: 'ধ্রুব সময়ে' }, explain: [3, 5], meaning: { en: 'the same time however many items there are', bn: 'আইটেম যত বেশিই হোক, সময় একই লাগে' } },
  { id: 'circular-queue', match: { en: 'circular queue', bn: 'সার্কুলার কিউ' }, explain: [6, 6], meaning: { en: 'after the last slot it continues at the first', bn: 'শেষ ঘরের পর আবার প্রথম ঘর থেকে চলে' } },
  { id: 'o1', match: { en: 'O(1)', bn: 'O(1)' }, explain: [6, 6], meaning: { en: 'constant time', bn: 'ধ্রুব সময়: আইটেম বাড়লেও সময় বাড়ে না' } },
];

export const IDEAS: Idea[] = [
  {
    id: 'stack', block: 'sq-1', topic: 'ds-stack-array', title: { en: 'Stack', bn: 'স্ট্যাক' }, core: ['stack', 'lifo', 'push', 'pop'],
    text: own('sq-1', {
      2: {
        en: 'A stack works like a pile of plates. You add a new item on top, and you also take items from the top. So the last item you put in is the first one you take out, which is called LIFO. Adding an item is called push, and removing one is called pop.',
        bn: 'স্ট্যাক থালার স্তূপের মতো কাজ করে। নতুন আইটেম ওপরে রাখো, আর নেওয়ার সময়ও ওপর থেকেই নাও। তাই যেটা সবার শেষে রাখো, সেটাই সবার আগে বের হয়; একে বলে LIFO। আইটেম ঢোকানোকে বলে push, আর বের করাকে বলে pop।',
      },
      3: {
        en: 'A stack is a list where you can reach only the top item. push puts a new item on top, and pop takes the top item away. Because of this, the last item in is the first one out, an order called LIFO. The undo button in an editor works this way.',
        bn: 'স্ট্যাক এমন একটি তালিকা, যার শুধু ওপরের আইটেমটি ধরা যায়। push নতুন আইটেম ওপরে রাখে, আর pop ওপরের আইটেম তুলে নেয়। তাই শেষে ঢোকা আইটেম সবার আগে বের হয়; এই ক্রমের নাম LIFO। এডিটরের আনডু বোতাম এভাবেই কাজ করে।',
      },
      5: {
        en: 'A stack is a collection that allows access at one end only, called the top. push inserts an item there and pop deletes it, which produces LIFO order. Compilers use a stack for bracket matching, and running programs use a call stack to remember where each function returns.',
        bn: 'স্ট্যাক এমন একটি সংগ্রহ, যার শুধু এক প্রান্তে কাজ করা যায়; সেই প্রান্তের নাম টপ। push সেখানে আইটেম ঢোকায়, pop সেখান থেকে মুছে দেয়, ফলে ক্রম হয় LIFO। কম্পাইলারে ব্র্যাকেট মেলানো হয় স্ট্যাক দিয়ে, আর চলমান প্রোগ্রাম কল স্ট্যাক দিয়ে মনে রাখে কোন ফাংশন কোথায় ফিরবে।',
      },
      6: {
        en: 'A stack is an abstract data type whose insertions and deletions both happen at the top. push and pop therefore give LIFO order. The call stack, expression evaluation and backtracking are standard uses, because each one must return to the most recent unfinished step.',
        bn: 'স্ট্যাক একটি অ্যাবস্ট্র্যাক্ট ডেটা টাইপ, যার ইনসার্শন ও ডিলিশন দুটোই হয় টপে। তাই push ও pop মিলে LIFO ক্রম দেয়। কল স্ট্যাক, এক্সপ্রেশন ইভ্যালুয়েশন আর ব্যাকট্র্যাকিং এর প্রচলিত ব্যবহার, কারণ প্রতিটিতেই সবচেয়ে সাম্প্রতিক অসমাপ্ত ধাপে ফিরতে হয়।',
      },
    }),
    bangla: {
      1: [{ phrase: 'The last one in is the first one out', bn: 'যেটা শেষে ঢোকে, সেটাই আগে বের হয়', term: 'lifo' }, { phrase: 'pile of plates', bn: 'থালার স্তূপ' }],
      2: [{ phrase: 'the last item you put in is the first one you take out', bn: 'যেটা শেষে রাখো, সেটাই আগে বের হয়', term: 'lifo' }, { phrase: 'pile of plates', bn: 'থালার স্তূপ' }],
      3: [{ phrase: 'you can reach only the top item', bn: 'শুধু ওপরের আইটেমটি ধরা যায়' }, { phrase: 'the last item in is the first one out', bn: 'যেটা শেষে ঢোকে, সেটাই আগে বের হয়', term: 'lifo' }],
      4: [{ phrase: 'only the top is accessible', bn: 'শুধু ওপরেরটাই ধরা যায়' }, { phrase: 'the last item in is the first out', bn: 'যেটা শেষে ঢোকে, সেটাই আগে বের হয়', term: 'lifo' }],
      5: [{ phrase: 'allows access at one end only', bn: 'শুধু এক প্রান্তে কাজ করা যায়' }, { phrase: 'remember where each function returns', bn: 'কোন ফাংশন কোথায় ফিরবে তা মনে রাখে' }],
      6: [{ phrase: 'the most recent unfinished step', bn: 'সবচেয়ে সাম্প্রতিক অসমাপ্ত ধাপ' }, { phrase: 'insertions and deletions', bn: 'ঢোকানো আর বের করা' }],
      7: [{ phrase: 'restricted to one end', bn: 'শুধু এক প্রান্তে সীমাবদ্ধ' }, { phrase: 'rely on this discipline', bn: 'এই নিয়মের ওপর নির্ভর করে' }],
    },
    steps: [
      { en: 'push 5: the stack is 5', bn: 'push 5: স্ট্যাকে আছে ৫' },
      { en: 'push 8: the stack is 5, 8 (8 is on top)', bn: 'push 8: স্ট্যাকে আছে ৫, ৮ (৮ ওপরে)' },
      { en: 'push 3: the stack is 5, 8, 3 (3 is on top)', bn: 'push 3: স্ট্যাকে আছে ৫, ৮, ৩ (৩ ওপরে)' },
      { en: 'pop: the top item, 3, comes out', bn: 'pop: ওপরের আইটেম ৩ বের হয়' },
    ],
  },
  {
    id: 'queue', block: 'sq-2', topic: 'ds-queue-array', title: { en: 'Queue', bn: 'কিউ' }, core: ['queue', 'fifo', 'enqueue', 'dequeue'],
    text: own('sq-2', {
      2: {
        en: 'A queue works like a line at a shop counter. New items join at the back, and items leave from the front. So the first item in is the first one out, which is called FIFO. Adding an item is called enqueue, and removing one is called dequeue.',
        bn: 'কিউ দোকানের কাউন্টারের লাইনের মতো কাজ করে। নতুন আইটেম পেছনে দাঁড়ায়, আর আইটেম বের হয় সামনে থেকে। তাই যেটা আগে ঢোকে, সেটাই আগে বের হয়; একে বলে FIFO। আইটেম ঢোকানোকে বলে enqueue, আর বের করাকে বলে dequeue।',
      },
      3: {
        en: 'A queue is a list with two open ends. enqueue adds a new item at the rear, which means the back, and dequeue takes the item at the front. The item that has waited longest leaves first, an order called FIFO. A printer handles its documents this way.',
        bn: 'কিউ এমন একটি তালিকা, যার দুই প্রান্তই খোলা। enqueue নতুন আইটেম যোগ করে পেছনে (rear), আর dequeue সামনের (front) আইটেম নিয়ে নেয়। যে আইটেম সবচেয়ে বেশি সময় অপেক্ষা করেছে, সে আগে বের হয়; এই ক্রমের নাম FIFO। প্রিন্টার তার ডকুমেন্টগুলো এভাবেই ছাপে।',
      },
      5: {
        en: 'A queue is a collection that inserts at the rear and deletes at the front, which produces FIFO order. enqueue and dequeue are its two main operations. An operating system keeps waiting processes in a ready queue, and breadth-first search uses a queue to visit nearby nodes first.',
        bn: 'কিউ এমন একটি সংগ্রহ, যেখানে আইটেম ঢোকে rear-এ আর মোছা হয় front থেকে, ফলে ক্রম হয় FIFO। enqueue ও dequeue এর প্রধান দুটি অপারেশন। অপারেটিং সিস্টেমে অপেক্ষমাণ প্রসেসগুলোর লাইনকে বলে রেডি কিউ, আর ব্রেডথ-ফার্স্ট সার্চ কাছের নোড আগে দেখতে কিউ ব্যবহার করে।',
      },
      6: {
        en: 'A queue is an abstract data type with insertion at the rear and deletion at the front. enqueue and dequeue therefore preserve arrival order, known as FIFO. It suits buffering, scheduling and breadth-first search, where work must be handled in the order it was discovered.',
        bn: 'কিউ একটি অ্যাবস্ট্র্যাক্ট ডেটা টাইপ, যার ইনসার্শন হয় rear-এ আর ডিলিশন হয় front-এ। তাই enqueue ও dequeue আসার ক্রম ঠিক রাখে, যাকে বলে FIFO। বাফারিং, শিডিউলিং আর ব্রেডথ-ফার্স্ট সার্চে এটি মানানসই, কারণ সেখানে কাজ যে ক্রমে আসে সে ক্রমেই সারতে হয়।',
      },
    }),
    bangla: {
      1: [{ phrase: 'First in, first out', bn: 'যে আগে ঢোকে, সে আগে বের হয়', term: 'fifo' }, { phrase: 'join at the back', bn: 'পেছনে গিয়ে দাঁড়াও' }],
      2: [{ phrase: 'the first item in is the first one out', bn: 'যেটা আগে ঢোকে, সেটাই আগে বের হয়', term: 'fifo' }, { phrase: 'join at the back', bn: 'পেছনে দাঁড়ায়' }],
      3: [{ phrase: 'The item that has waited longest leaves first', bn: 'যে সবচেয়ে বেশি অপেক্ষা করেছে, সে আগে বের হয়', term: 'fifo' }, { phrase: 'two open ends', bn: 'দুই প্রান্তই খোলা' }],
      4: [{ phrase: 'adds items at the rear and removes them from the front', bn: 'পেছনে যোগ করে আর সামনে থেকে বের করে' }, { phrase: 'the first item in is the first out', bn: 'যেটা আগে ঢোকে, সেটাই আগে বের হয়', term: 'fifo' }],
      5: [{ phrase: 'inserts at the rear and deletes at the front', bn: 'পেছনে ঢোকায় আর সামনে থেকে মোছে' }, { phrase: 'waiting processes', bn: 'অপেক্ষায় থাকা প্রসেস' }],
      6: [{ phrase: 'preserve arrival order', bn: 'আসার ক্রম ঠিক রাখে' }, { phrase: 'in the order it was discovered', bn: 'যে ক্রমে পাওয়া গেছে, সে ক্রমে' }],
      7: [{ phrase: 'insertion at the rear and deletion at the front', bn: 'পেছনে ঢোকানো আর সামনে থেকে বের করা' }, { phrase: 'depend on it', bn: 'এর ওপর নির্ভর করে' }],
    },
    steps: [
      { en: 'enqueue 5: the queue is 5', bn: 'enqueue 5: কিউতে আছে ৫' },
      { en: 'enqueue 8: the queue is 5, 8 (5 is at the front)', bn: 'enqueue 8: কিউতে আছে ৫, ৮ (৫ সামনে)' },
      { en: 'enqueue 3: the queue is 5, 8, 3 (5 is still at the front)', bn: 'enqueue 3: কিউতে আছে ৫, ৮, ৩ (এখনো ৫ সামনে)' },
      { en: 'dequeue: the front item, 5, comes out', bn: 'dequeue: সামনের আইটেম ৫ বের হয়' },
    ],
    link: { from: ['stack'], text: { en: 'You already know the stack. A queue changes one thing: items leave from the front, not from the end where they were added.', bn: 'স্ট্যাক তুমি আগেই জানো। কিউতে বদলায় একটাই জিনিস: আইটেম যে প্রান্তে ঢোকে সেখান থেকে নয়, বের হয় সামনে থেকে।' } },
  },
  {
    id: 'array', block: 'sq-4', topic: 'ds-circular-queue', title: { en: 'Building both with an array', bn: 'অ্যারে দিয়ে দুটোই বানানো' }, core: ['overflow', 'underflow'],
    text: own('sq-4', {
      2: {
        en: 'You can build both with a plain array. A stack keeps one number, called top, which tells you where the last item is. If the array is full and you push, you get overflow. If it is empty and you pop, you get underflow. So check for full or empty before each step.',
        bn: 'দুটোই সাধারণ অ্যারে দিয়ে বানানো যায়। স্ট্যাকে একটি সংখ্যা থাকে, নাম top, যা বলে দেয় শেষ আইটেমটি কোথায়। অ্যারে ভরা থাকতে push করলে হয় ওভারফ্লো। খালি থাকতে pop করলে হয় আন্ডারফ্লো। তাই প্রতিবার আগে দেখে নাও অ্যারে ভরা না খালি।',
      },
      3: {
        en: 'Both structures fit in a normal array. A stack remembers one position, top. A queue remembers two positions, front and rear. Adding to a full array causes overflow, and removing from an empty one causes underflow, so the code checks for these first.',
        bn: 'দুটো কাঠামোই সাধারণ অ্যারেতে রাখা যায়। স্ট্যাক মনে রাখে একটি অবস্থান, top। কিউ মনে রাখে দুটি অবস্থান, front ও rear। ভরা অ্যারেতে যোগ করলে হয় ওভারফ্লো, আর খালি অ্যারে থেকে সরাতে গেলে হয় আন্ডারফ্লো; তাই কোড আগে এগুলো যাচাই করে।',
      },
      5: {
        en: 'When a stack is stored in an array, only the index top has to be tracked. A queue needs two indexes, front and rear. Every operation first tests for overflow or underflow, then moves one index, so push, pop, enqueue and dequeue all take constant time.',
        bn: 'স্ট্যাক অ্যারেতে রাখলে শুধু top ইনডেক্সটি মনে রাখতে হয়। কিউয়ের লাগে দুটি ইনডেক্স, front ও rear। প্রতিটি অপারেশন আগে ওভারফ্লো বা আন্ডারফ্লো যাচাই করে, তারপর একটি ইনডেক্স সরায়; তাই push, pop, enqueue ও dequeue সবই ধ্রুব সময়ে হয়।',
      },
      6: {
        en: 'In a fixed-size array, a stack is managed by the index top and a queue by front and rear. A simple queue wastes the slots freed at the front, so a circular queue wraps the indexes around to reuse them. With overflow and underflow checks, all four operations run in O(1).',
        bn: 'নির্দিষ্ট আকারের অ্যারেতে স্ট্যাক চলে top ইনডেক্স দিয়ে, আর কিউ চলে front ও rear দিয়ে। সাধারণ কিউতে সামনের খালি হওয়া ঘরগুলো নষ্ট হয়, তাই সার্কুলার কিউ ইনডেক্স ঘুরিয়ে এনে সেগুলো আবার ব্যবহার করে। ওভারফ্লো ও আন্ডারফ্লো যাচাইসহ চারটি অপারেশনই O(1)।',
      },
    }),
    bangla: {
      1: [{ phrase: 'points to the last item', bn: 'শেষ আইটেমটি দেখায়' }, { phrase: 'Always check first', bn: 'আগে সবসময় যাচাই করো' }],
      2: [{ phrase: 'tells you where the last item is', bn: 'শেষ আইটেমটি কোথায় তা বলে দেয়' }, { phrase: 'check for full or empty', bn: 'ভরা না খালি, তা দেখে নাও' }],
      3: [{ phrase: 'removing from an empty one causes underflow', bn: 'খালি অ্যারে থেকে সরাতে গেলে আন্ডারফ্লো হয়', term: 'underflow' }, { phrase: 'remembers two positions', bn: 'দুটি অবস্থান মনে রাখে' }],
      4: [{ phrase: 'Pushing onto a full stack is overflow', bn: 'ভরা স্ট্যাকে push করলে ওভারফ্লো হয়', term: 'overflow' }, { phrase: 'each operation checks first', bn: 'প্রতিটি অপারেশন আগে যাচাই করে' }],
      5: [{ phrase: 'first tests for overflow or underflow', bn: 'আগে দেখে নেয় ওভারফ্লো বা আন্ডারফ্লো হবে কি না' }, { phrase: 'has to be tracked', bn: 'মনে রাখতে হয়' }],
      6: [{ phrase: 'wraps the indexes around', bn: 'ইনডেক্স ঘুরিয়ে আবার শুরুতে আনে' }, { phrase: 'wastes the slots freed at the front', bn: 'সামনের খালি হওয়া ঘরগুলো নষ্ট করে' }],
      7: [{ phrase: 'advanced modulo the capacity', bn: 'শেষ ঘরের পর আবার প্রথম ঘর থেকে গোনা হয়' }, { phrase: 'freed slots are reused', bn: 'খালি হওয়া ঘর আবার ব্যবহার হয়' }],
    },
    steps: [
      { en: 'Before pop, look at the stack: is anything in it?', bn: 'pop করার আগে স্ট্যাকটি দেখো: কিছু আছে কি?' },
      { en: 'It is empty, so there is nothing to take out', bn: 'খালি, তাই বের করার মতো কিছু নেই' },
      { en: 'Taking from empty is underflow (under = below the minimum)', bn: 'খালি থেকে নিতে গেলে হয় আন্ডারফ্লো (under মানে নিচে)' },
      { en: 'Adding to full is the opposite: overflow (over = above the maximum)', bn: 'ভরা অবস্থায় যোগ করা এর উল্টো: ওভারফ্লো (over মানে ওপরে)' },
    ],
    link: { from: ['stack', 'queue'], text: { en: 'You already know what stacks and queues do. This part is only about where the items sit in memory.', bn: 'স্ট্যাক আর কিউ কী করে তা তুমি আগেই জানো। এই অংশে শুধু দেখবে আইটেমগুলো মেমরিতে কোথায় থাকে।' } },
  },
];
