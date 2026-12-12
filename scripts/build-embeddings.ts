// Builds the vector index for hybrid retrieval: one embedding per reviewed tutorial section.
//
//   GEMINI_API_KEY=… node scripts/build-embeddings.ts [--dim 768] [--out data/embeddings/sections.json] [--dry-run]
//   … --pgvector   also upserts the vectors into ll_section_embeddings (needs SUPABASE_URL and
//                  SUPABASE_SERVICE_ROLE_KEY; run against a scratch/staging project first)
//
// - Model: gemini-embedding-001 (multilingual, Bengali included), RETRIEVAL_DOCUMENT task.
// - Every section is embedded each run (about 4,700 today); each vector stores a hash of its
//   text so a stale index can be detected.
// - --dry-run prints the section count and an input-token estimate (about 4 characters per
//   token for English; Bangla uses more tokens per character) without calling the API.
// - Costs money (a few cents for the whole site at the time of writing). Check the current
//   price on Google's pricing page before running, and set a spend cap on the key.
// - The output file is git-ignored; for multi-instance production load the same vectors
//   into Supabase with db/migrations/005_ai_core.sql (ll_section_embeddings).

import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { MemoryStore } from '../src/store/store.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { VectorIndex, geminiEmbedder } from '../src/library/hybrid.ts';
import type { FetchLike } from '../src/ai/gateway.ts';

const root = join(import.meta.dirname, '..');
const arg = (name: string, fallback: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1]! : fallback; };
const dim = Number(arg('--dim', '768'));
const out = join(root, arg('--out', 'data/embeddings/sections.json'));
const dry = process.argv.includes('--dry-run');
const toPg = process.argv.includes('--pgvector');

const tutorials = new TutorialService(new MemoryStore(), join(root, 'content-kit'));
const corpus = tutorials.embeddingCorpus().map((s) => ({ ...s, hash: createHash('sha256').update(s.text).digest('hex').slice(0, 16) }));
const chars = corpus.reduce((n, s) => n + s.text.length, 0);
console.log(`${corpus.length} sections, ${chars.toLocaleString()} characters (rough estimate ${Math.round(chars / 4).toLocaleString()}–${Math.round(chars / 2).toLocaleString()} input tokens)`);
if (dry) process.exit(0);

const key = process.env.GEMINI_API_KEY;
if (!key) { console.error('Set GEMINI_API_KEY (or use --dry-run).'); process.exit(1); }

const embedder = geminiEmbedder(key, globalThis.fetch as unknown as FetchLike, { dim, timeoutMs: 60_000 });
const rows: { id: string; hash: string; vector: number[] }[] = [];
const todo = corpus;
for (let i = 0; i < todo.length; i += 100) {
  const batch = todo.slice(i, i + 100);
  const vecs = await embedder.embed(batch.map((b) => b.text), 'document');
  if (!vecs) { console.error(`embedding failed at batch starting ${i}; nothing written`); process.exit(1); }
  batch.forEach((b, j) => rows.push({ id: b.id, hash: b.hash, vector: vecs[j]! }));
  process.stdout.write(`\r${rows.length}/${todo.length}`);
}
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(VectorIndex.build(embedder.model, dim, rows)));
console.log(`\nwrote ${out} (${rows.length} vectors, ${dim} dims)`);

if (toPg) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) { console.error('--pgvector needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY'); process.exit(1); }
  const { SupabaseStore } = await import('../src/store/supabase.ts');
  const db = new SupabaseStore(url, key);
  for (let i = 0; i < rows.length; i += 200) {
    await db.upsert('ll_section_embeddings', rows.slice(i, i + 200).map((r) => ({ id: r.id, model: embedder.model, hash: r.hash, embedding: `[${r.vector.join(',')}]`, updated_at: new Date().toISOString() })));
    process.stdout.write(`\rpgvector ${Math.min(i + 200, rows.length)}/${rows.length}`);
  }
  console.log(`\nloaded ${rows.length} vectors into ll_section_embeddings; set VECTOR_STORE=pgvector EMBEDDING_COUNT=${rows.length}`);
}
