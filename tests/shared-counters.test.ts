import test from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore, type Store } from '../src/store/store.ts';
import { AiBudget } from '../src/ai/budget.ts';
import { PgVectorIndex } from '../src/library/pgvector.ts';
import { HybridSearch } from '../src/library/hybrid.ts';
import { SupabaseStore } from '../src/store/supabase.ts';

test('two server instances sharing one store share one AI allowance', async () => {
  const store = new MemoryStore();
  const a = new AiBudget(store, { perLearner: 3, globalDaily: 5, shared: true });
  const b = new AiBudget(store, { perLearner: 3, globalDaily: 5, shared: true });
  assert.equal(a.mode, 'shared');
  await a.spend('u1'); await b.spend('u1'); await a.spend('u1');
  assert.equal(await b.blocked('u1'), 'learner', 'instance b sees the answers counted on instance a');
  assert.equal(await a.left('u2'), 3);
  for (let i = 0; i < 5; i++) await (i % 2 ? a : b).countCall();
  assert.equal(await a.globalAllows(), false);
  assert.equal(await b.blocked('u2'), 'global');
  assert.equal((await b.today()).calls, 5);
});

test('per-process mode is unchanged, and a broken shared counter falls back to it', async () => {
  const store = new MemoryStore();
  const local = new AiBudget(store, { perLearner: 1 });
  assert.equal(local.mode, 'per_process');
  await local.spend('u');
  assert.equal(await local.blocked('u'), 'learner');

  const broken = Object.assign(new MemoryStore(), { incr: async () => { throw new Error('function ll_incr does not exist'); } }) as Store;
  const warn = console.warn; console.warn = () => {};
  try {
    const f = new AiBudget(broken, { perLearner: 1, shared: true });
    await f.spend('u');
    assert.equal(f.mode, 'per_process');
    assert.equal(await f.blocked('u'), 'learner');
  } finally { console.warn = warn; }
});

test('Supabase incr calls the ll_incr function with a whole-second window', async () => {
  const calls: { url: string; body?: string }[] = [];
  const db = new SupabaseStore('https://x.supabase.co', 'sb_secret_test', async (url, init) => { calls.push({ url, body: init.body }); return { ok: true, status: 200, text: async () => '4' }; });
  assert.equal(await db.incr('ai:2026-12-12:total', 172800.4, 0), 4);
  assert.equal(calls[0]!.url, 'https://x.supabase.co/rest/v1/rpc/ll_incr');
  assert.deepEqual(JSON.parse(calls[0]!.body!), { p_key: 'ai:2026-12-12:total', p_window_seconds: 172800, p_by: 0 });
});

test('pgvector searcher feeds hybrid search (RRF) and respects the id filter', async () => {
  const seen: Record<string, unknown>[] = [];
  const pg = new PgVectorIndex(async <T>(name: string, args: Record<string, unknown>) => { seen.push({ name, ...args }); return [{ id: 'b', similarity: 0.9 }, { id: 'x', similarity: 0.8 }, { id: 'c', similarity: 0.7 }] as T; }, { model: 'm', dim: 2 });
  const docs: Record<string, string> = { a: 'A', b: 'B', c: 'C', x: 'X' };
  const h = new HybridSearch<string>({
    keyword: () => [{ id: 'a', item: 'A', score: 3 }, { id: 'b', item: 'B', score: 2 }],
    lookup: (id) => docs[id],
    index: pg,
    embedder: { model: 'm', dim: 2, embed: async () => [[1, 0]] },
  });
  assert.equal(h.mode, 'hybrid');
  const hits = await h.search('q', { limit: 3, filter: (id) => id !== 'x' });
  assert.equal(hits[0]!.id, 'b', 'found by both rankings, so first after fusion');
  assert.ok(!hits.some((x) => x.id === 'x'));
  assert.equal(seen[0]!.name, 'll_match_sections');
  assert.equal(seen[0]!.p_query, '[1,0]');
  // A failing database falls back to the keyword ranking.
  const down = new HybridSearch<string>({ keyword: () => [{ id: 'a', item: 'A' }], lookup: (id) => docs[id], index: new PgVectorIndex(async () => { throw new Error('down'); }, { model: 'm', dim: 2 }), embedder: { model: 'm', dim: 2, embed: async () => [[1, 0]] } });
  assert.deepEqual((await down.search('q')).map((x) => x.id), ['a']);
});
