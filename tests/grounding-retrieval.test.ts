// Semantic grounding check, hybrid retrieval (RRF) and site-wide Ask-AI evidence.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { MemoryStore } from '../src/store/store.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { ReadingService } from '../src/reading/service.ts';
import { AiGateway, type Provider } from '../src/ai/gateway.ts';
import { LiveSearch } from '../src/library/live.ts';
import { lexicalGrounding, parseJudge, embeddingGrounding } from '../src/ai/grounding.ts';
import { HybridSearch, VectorIndex, rrf, cosine, type Embedder } from '../src/library/hybrid.ts';
import { SiteSearch } from '../src/library/site-search.ts';

const tutorials = new TutorialService(new MemoryStore(), join(import.meta.dirname, '..', 'content-kit'));
const weight = (t: string) => tutorials.termWeight(t);

test('grounding: an answer about precision and recall that cites a page on another topic is flagged', () => {
  const wrong = lexicalGrounding({
    question: 'What is the difference between precision and recall?',
    answer: 'Precision measures how many predicted positives are correct, and recall measures how many actual positives are found.',
    cited: [{ id: 'x', text: 'Automatic generation of unit regression tests records the outputs of a program and checks later versions against them.' }],
  }, { weight });
  assert.equal(wrong.supported, false);
  assert.equal(wrong.reason, 'key_terms_missing');
  const ev = tutorials.sectionEvidence('tutorial:ml-precision-recall#@key-points', 'en')!;
  const right = lexicalGrounding({
    question: 'What is the difference between precision and recall?',
    answer: 'Precision uses the predicted positives, while recall uses the actual positives. F1 balances precision and recall and ignores true negatives.',
    cited: [{ id: ev.id, text: ev.text }],
  }, { weight });
  assert.equal(right.supported, true, JSON.stringify(right));
});

test('grounding: invented claims on the right topic fail; no citations fail; Bangla over English evidence checks key terms only', () => {
  const ev = tutorials.sectionEvidence('tutorial:c-malloc-calloc#@key-points', 'en')!;
  const invented = lexicalGrounding({ question: 'malloc vs calloc?', answer: 'calloc is faster than malloc on every operating system because it uses the GPU to clear memory. malloc was removed from C23 and replaced by calloc.', cited: [{ id: ev.id, text: ev.text }] }, { weight });
  assert.equal(invented.supported, false);
  assert.equal(lexicalGrounding({ question: 'q', answer: 'Some answer with several words in it.', cited: [] }).reason, 'no_citations');
  const cross = lexicalGrounding({ question: 'malloc আর calloc এর পার্থক্য কী?', answer: 'malloc মেমরি দেয় কিন্তু মান বসায় না, আর calloc সব বিট শূন্য করে দেয়।', cited: [{ id: ev.id, text: ev.text }] }, { weight });
  assert.equal(cross.method, 'keyterms_only');
  assert.equal(cross.supported, true);
});

test('grounding: the LLM judge fails closed on malformed replies', () => {
  assert.deepEqual(parseJudge('{"supported": true, "unsupported_claims": []}'), { supported: true, unsupported: [] });
  assert.equal(parseJudge('{"supported": true, "unsupported_claims": ["x"]}').supported, false);
  assert.equal(parseJudge('not json').supported, false);
});

test('hybrid: RRF fuses rankings; vector search finds what keywords miss; falls back to keyword-only', async () => {
  const fused = rrf([['a', 'b', 'c'], ['c', 'd']]);
  assert.equal(fused[0]!.id, 'c', 'in both lists beats first in one');
  assert.ok(Math.abs(cosine([1, 0], [0, 1])) < 1e-9);
  const vecs: Record<string, number[]> = { a: [1, 0, 0], b: [0, 1, 0], c: [0, 0, 1] };
  const index = new VectorIndex(VectorIndex.build('fake', 3, Object.entries(vecs).map(([id, vector]) => ({ id, hash: id, vector }))));
  const embedder: Embedder = { model: 'fake', dim: 3, async embed(texts) { return texts.map((t) => (t.includes('queue') ? [0, 0, 1] : [1, 0, 0])); } };
  const items: Record<string, string> = { a: 'about stacks', b: 'about heaps', c: 'about queues' };
  const keyword = (q: string) => Object.entries(items).filter(([, v]) => q.split(' ').some((w) => v.includes(w))).map(([id, item]) => ({ id, item, score: 1 }));
  const hybrid = new HybridSearch({ keyword, lookup: (id) => items[id], index, embedder });
  assert.equal(hybrid.mode, 'hybrid');
  const hits = await hybrid.search('kiu queue er kaj ki', { limit: 2 });
  assert.equal(hits[0]!.id, 'c');
  assert.deepEqual(hits[0]!.via, ['keyword', 'vector']);
  const vectorOnly = await hybrid.search('line for the bank queue', { limit: 3 });
  assert.ok(vectorOnly.some((h) => h.id === 'c'));
  const wrongModel = new HybridSearch({ keyword, lookup: (id) => items[id], index, embedder: { ...embedder, model: 'other' } });
  assert.equal(wrongModel.mode, 'keyword', 'an embedder for a different model is never mixed with the index');
  const down = new HybridSearch({ keyword, lookup: (id) => items[id], index, embedder: { ...embedder, async embed() { return null; } } });
  assert.equal((await down.search('stacks')).map((h) => h.id).join(), 'a', 'embedder outage: keyword results still come back');
});

test('embedding grounding can rescue a paraphrase but never passes missing key terms', async () => {
  const embedder: Embedder = { model: 'fake', dim: 2, async embed(texts) { return texts.map(() => [1, 0]); } };
  const ev = tutorials.sectionEvidence('tutorial:ml-precision-recall#@key-points', 'en')!;
  const off = await embeddingGrounding({ question: 'What is gradient descent?', answer: 'Gradient descent subtracts the learning rate times the gradient from each weight.', cited: [{ id: ev.id, text: ev.text }] }, embedder, { weight });
  assert.equal(off.supported, false);
  assert.equal(off.reason, 'key_terms_missing');
});

test('site search: Ask AI outside tutorial pages finds the reviewed tutorial topic', async () => {
  const site = new SiteSearch(tutorials);
  const r = await site.search('What is the difference between precision and recall?', 'en', 3);
  assert.equal(r.mode, 'keyword');
  assert.ok(r.hits[0]!.id.startsWith('tutorial:ml-precision-recall#'));
  assert.equal(r.sufficient, true);
});

test('chat on a general page: evidence comes from the tutorials, and a wrong-topic citation is downgraded to a general answer', async () => {
  let reply: (user: string) => object = () => ({});
  const provider: Provider = { name: 'fake', model: 'fake-1', async call(req) { return { text: JSON.stringify(reply(req.user)), provider: 'fake', model: 'fake-1', inputTokens: 1, outputTokens: 1 }; } };
  const store = new MemoryStore();
  const reading = new ReadingService(store, new AiGateway([provider], { retryDelayMs: 1, store }), new LiveSearch({ apiKey: null }), { siteSearch: new SiteSearch(tutorials), grounding: { weight } });
  const page = { kind: 'page' as const, key: 'site', label: 'Loop & Logic learning site', subject: 'cs' as const, evidence: [] };
  const ids = (u: string) => [...u.matchAll(/"id":"([^"]+)"/g)].map((m) => m[1]!);

  reply = (u) => ({ explanation: 'Precision uses the predicted positives, while recall uses the actual positives. F1 balances precision and recall and ignores true negatives.', citations: [ids(u).find((i) => i.startsWith('tutorial:ml-precision-recall'))!], grounded: true });
  const ok = await reading.chat('u1', { question: 'What is the difference between precision and recall?', lang: 'en', page });
  assert.equal(ok.origin, 'ai_checked');
  assert.ok(ok.sources[0]!.url?.includes('ml-precision-recall'));
  assert.equal((ok as { grounding?: { supported: boolean } }).grounding?.supported, true);

  // Same question, but the model cites a section about something else: the validator passes it, the grounding check does not.
  // (As seen live: the cited page was about unit regression tests.)
  const pageWithOther = { ...page, kind: 'video' as const, key: 'course:x', evidence: [{ id: 'material:regression', title: 'Regression tests', location: 'video', text: 'Automatic generation of unit regression tests records the outputs of a program and checks later versions against them.' }] };
  reply = () => ({ explanation: 'Precision counts how many predicted positives are correct, and recall counts how many actual positives are found.', citations: ['material:regression'], grounded: true });
  const bad = await reading.chat('u2', { question: 'precision and recall, explain the difference please', lang: 'en', page: pageWithOther });
  assert.equal(bad.origin, 'ai_general', 'relabelled: shown as a general answer to double-check');
  const log = await store.llmCalls();
  assert.ok(log.some((c) => c.outcome.startsWith('downgrade_grounding_')));
});
