// Ask AI: unusual questions still get an answer (labelled general), greetings and site questions
// cost no tokens, repeated questions come from a shared cache, and fewer tokens go to the model.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore } from '../src/store/store.ts';
import { ReadingService } from '../src/reading/service.ts';
import { AiGateway, type Provider } from '../src/ai/gateway.ts';
import { LiveSearch } from '../src/library/live.ts';
import { quickAnswer } from '../src/ai/quick-answers.ts';
import { AnswerCache, normalizeQuestion } from '../src/ai/answer-cache.ts';
import { validateChatAnswer } from '../src/ai/validator.ts';

function provider(reply: (user: string) => object) {
  const p: Provider & { calls: number; lastUser: string; lastMax: number } = {
    name: 'fake', model: 'fake-1', calls: 0, lastUser: '', lastMax: 0,
    async call(req: any) { p.calls++; p.lastUser = req.user; p.lastMax = req.maxOutputTokens; return { text: JSON.stringify(reply(req.user)), provider: 'fake', model: 'fake-1', inputTokens: 10, outputTokens: 10 }; },
  } as never;
  return p;
}
const page = (evidence: { id: string; text: string }[] = []) => ({ kind: 'page', key: 'page:/learn.html', label: 'Tutorials', subject: 'cs', concepts: [], passageIds: [], evidence: evidence.map((e) => ({ ...e, title: `Notes ${e.id}`, location: 'here', url: `/learn.html#${e.id}` })) }) as any;

test('instant answers: greetings, thanks and site questions in English and Bangla; real questions go to the AI', () => {
  for (const q of ['hi', 'Hello!', 'assalamualaikum', 'হাই', 'আসসালামু আলাইকুম', 'good morning']) assert.equal(quickAnswer(q, 'en')?.id, 'greeting', q);
  assert.equal(quickAnswer('Thank you so much', 'en')?.id, 'thanks');
  assert.equal(quickAnswer('ধন্যবাদ', 'bn')?.id, 'thanks');
  assert.match(quickAnswer('ধন্যবাদ', 'bn')!.text, /[ঀ-৿]/);
  assert.equal(quickAnswer('who are you?', 'en')?.id, 'who');
  assert.equal(quickAnswer('How do I buy a course?', 'en')?.id, 'buy');
  assert.equal(quickAnswer('how do i get a certificate', 'en')?.links[0]!.url, '/profile.html');
  for (const q of ['hi, what is a pointer in C?', 'what is a certificate authority', 'thanks but why does my loop never end', 'how do I buy time in an exam']) assert.equal(quickAnswer(q, 'en'), null, q);
});

test('unusual question with no matching notes: a labelled general answer, cached for everyone, kept across restarts', async () => {
  const store = new MemoryStore();
  const p = provider(() => ({ explanation: 'Git is a version control system: it records snapshots of your project so you can go back, compare changes and work with others.', citations: [], grounded: false }));
  const reading = new ReadingService(store, new AiGateway([p], { retryDelayMs: 1 }), new LiveSearch({ apiKey: null }), { dailyAiLimit: 5 });
  const r = await reading.chat('u1', { question: 'What is git and why do developers use it?', lang: 'en', page: page() });
  assert.equal(r.origin, 'ai_general', 'answered and labelled general');
  assert.match(r.text, /version control/);
  assert.match(p.lastUser, /<evidence>\[\]<\/evidence>/);
  // another learner, slightly different wording: no model call
  const again = await reading.chat('u2', { question: '  what is GIT and why do developers use it ', lang: 'en', page: page() });
  assert.equal(again.origin, 'ai_general');
  assert.equal(p.calls, 1, 'shared cache across learners');
  // a restart keeps the cache (it lives in the store)
  const fresh = new ReadingService(store, new AiGateway([p], { retryDelayMs: 1 }), new LiveSearch({ apiKey: null }), { dailyAiLimit: 5 });
  await fresh.chat('u3', { question: 'What is git and why do developers use it?', lang: 'en', page: page() });
  assert.equal(p.calls, 1, 'served from the stored cache after a restart');
  const stats = reading.chatStats();
  assert.equal(stats.general, 1); assert.equal(stats.cached, 1);
});

test('greetings cost nothing: no model call and no allowance used', async () => {
  const p = provider(() => ({ explanation: 'x'.repeat(20), citations: [], grounded: false }));
  const reading = new ReadingService(new MemoryStore(), new AiGateway([p], { retryDelayMs: 1 }), new LiveSearch({ apiKey: null }), { dailyAiLimit: 2 });
  const r = await reading.chat('u1', { question: 'hello', lang: 'bn', page: page() });
  assert.equal(r.origin, 'instant');
  assert.match(r.text, /[ঀ-৿]/);
  assert.equal(p.calls, 0);
  assert.equal(r.left, 2, 'the daily allowance is untouched');
  assert.equal(reading.chatStats().instant, 1);
});

test('grounded answers still cite real evidence; invented citations and numbers are rejected, not relabelled', async () => {
  const ev = [{ id: 'p1', text: 'A stack is last in, first out: push adds on top and pop removes from the top.' }];
  const good = provider((u) => ({ explanation: 'A stack works last in, first out, so pop removes the item pushed most recently.', citations: ['p1'], grounded: true }));
  const r = await new ReadingService(new MemoryStore(), new AiGateway([good], { retryDelayMs: 1 }), new LiveSearch({ apiKey: null })).chat('u', { question: 'How does a stack work?', lang: 'en', page: page(ev) });
  assert.equal(r.origin, 'ai_checked');
  assert.equal(r.sources[0]!.title, 'Notes p1');
  const liar = provider(() => ({ explanation: 'A stack holds exactly 64 items and removes from the bottom.', citations: ['made-up'], grounded: true }));
  const r2 = await new ReadingService(new MemoryStore(), new AiGateway([liar], { retryDelayMs: 1 }), new LiveSearch({ apiKey: null })).chat('u', { question: 'How does a stack work?', lang: 'en', page: page(ev) });
  assert.equal(r2.origin, 'reviewed', 'falls back to the reviewed passage');
  assert.ok(!r2.text.includes('64'));
  const ctx = { allowedCitations: ['p1'], allowedNumbers: [], lang: 'en' as const, maxWords: 140 };
  assert.equal(validateChatAnswer(JSON.stringify({ explanation: 'A stack holds 64 items, last in first out.', citations: ['p1'], grounded: true }), ctx).ok, false, 'numbers not in the evidence');
  assert.equal(validateChatAnswer(JSON.stringify({ explanation: 'A stack holds 64 items in many systems.', citations: [], grounded: false }), ctx).ok, true, 'general answers may use numbers');
  assert.equal(validateChatAnswer(JSON.stringify({ explanation: 'You are a slow learner, so read again.', citations: [], grounded: false }), ctx).ok, false, 'no claims about the learner');
  assert.equal(validateChatAnswer(JSON.stringify({ explanation: 'স্ট্যাক হলো last in, first out ডেটা স্ট্রাকচার, যেখানে push আর pop ওপরে হয়।', citations: [], grounded: false }), { ...ctx, lang: 'bn' }).ok, true, 'Bangla with English terms is fine');
});

test('fewer tokens: at most 4 short passages, short history, a capped answer length', async () => {
  const long = 'Pointers store memory addresses. '.repeat(60);
  const ev = Array.from({ length: 7 }, (_, i) => ({ id: `p${i}`, text: long }));
  const p = provider((u) => ({ explanation: 'A pointer stores the address of another variable, so you can reach it indirectly.', citations: ['p0'], grounded: true }));
  const reading = new ReadingService(new MemoryStore(), new AiGateway([p], { retryDelayMs: 1 }), new LiveSearch({ apiKey: null }));
  const history = Array.from({ length: 8 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', text: 'x'.repeat(900) }));
  await reading.chat('u', { question: 'What is a pointer?', lang: 'en', page: page(ev), history, style: 'concise' });
  const evidence = JSON.parse(/<evidence>(.*)<\/evidence>/.exec(p.lastUser)![1]!);
  assert.equal(evidence.length, 4, 'at most 4 passages');
  assert.ok(evidence.every((e: any) => e.t.length <= 701), 'each passage cut to about 700 characters');
  assert.ok(evidence.reduce((n: number, e: any) => n + e.t.length, 0) <= 2600);
  const hist = JSON.parse(/Earlier in this chat: (.*)<\/learner_text>/.exec(p.lastUser)![1]!);
  assert.equal(hist.length, 3, 'only the last 3 messages');
  assert.ok(hist.every((h: any) => h.text.length <= 300));
  assert.ok(p.lastMax <= 200, 'concise answers have a small output cap');
  assert.ok(p.lastUser.length < 4200, `prompt stays small (${p.lastUser.length} chars)`);
});

test('answer cache: normalised keys, bounded memory, expiry', async () => {
  assert.equal(normalizeQuestion('What is OOP??  '), normalizeQuestion('what is oop'));
  assert.equal(normalizeQuestion('Please explain recursion'), normalizeQuestion('explain recursion'));
  assert.equal(normalizeQuestion('৫ + ৩ কত?'), normalizeQuestion('5 + 3 কত'));
  let now = Date.parse('2026-12-07T00:00:00Z');
  const store = new MemoryStore();
  const c = new AnswerCache(store, { max: 3, ttlDays: 14, now: () => now });
  for (let i = 0; i < 5; i++) await c.set(`k${i}`, { text: `a${i}`, sources: [], origin: 'ai_general' });
  assert.equal(c.size, 3, 'memory holds at most max entries');
  assert.equal((await c.get('k0'))?.text, 'a0', 'older ones still come from the store');
  now += 15 * 86_400_000;
  assert.equal(await c.get('k4'), undefined, 'expired after 14 days');
  assert.equal(await store.getDoc('ai_answer', 'k4'), undefined, 'expired entries are removed');
});

test('answers saved before the grounding check are not served as checked any more', async () => {
  const store = new MemoryStore();
  const question = 'What is the difference between precision and recall?';
  const old = AnswerCache.key(['chat2', page().key, 'en', 'standard', '', normalizeQuestion(question)]);
  await new AnswerCache(store).set(old, { text: 'An old answer.', sources: [{ title: 'Automatic Generation of Unit Regression Tests' }], origin: 'ai_checked' });
  const p = provider(() => ({ explanation: 'Precision asks how many predicted positives are right; recall asks how many actual positives were found.', citations: [], grounded: false }));
  const reading = new ReadingService(store, new AiGateway([p], { retryDelayMs: 1 }), new LiveSearch({ apiKey: null }));
  const r = await reading.chat('u', { question, lang: 'en', page: page() });
  assert.equal(p.calls, 1, 'asked again instead of using the old answer');
  assert.match(r.text, /predicted positives/);
  await reading.chat('u2', { question, lang: 'en', page: page() });
  assert.equal(p.calls, 1, 'the new answer is cached as before');
});
