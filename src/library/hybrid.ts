// Hybrid retrieval for the AI Teacher: keyword (BM25) + meaning (embeddings),
// fused with Reciprocal Rank Fusion (RRF).
//
// - Keyword search finds exact terms, code names and formulas.
// - Vector search finds paraphrases and mixed Bangla–English questions
//   ("stack ar queue er difference ki") that share few words with the notes.
// - RRF adds 1 / (k + rank) from each list, so neither score scale dominates.
//
// Embeddings come from gemini-embedding-001 (multilingual, Bengali included).
// Section vectors are built offline (scripts/build-embeddings.ts) into a local
// file and, for multi-instance production, into Supabase pgvector
// (db/migrations/005_ai_core.sql). Without a key or an index file, search is
// keyword-only, exactly as before.

import { existsSync, readFileSync } from 'node:fs';
import type { FetchLike } from '../ai/gateway.ts';

export type EmbedTask = 'query' | 'document';

export interface Embedder {
  readonly model: string;
  readonly dim: number;
  /** Unit-length vectors, one per text, or null when the provider is unavailable. */
  embed(texts: string[], task: EmbedTask): Promise<number[][] | null>;
}

export function cosine(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i]! * b[i]!; na += a[i]! * a[i]!; nb += b[i]! * b[i]!; }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

function unit(v: number[]): number[] {
  const n = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / n);
}

/**
 * gemini-embedding-001 through the Gemini API (batchEmbedContents, up to 100 texts a call).
 * Smaller output sizes (768 here) must be normalised by the caller, which this does.
 */
export function geminiEmbedder(apiKey: string, fetchImpl: FetchLike, opts: { model?: string; dim?: number; timeoutMs?: number; onCall?: (texts: number, ok: boolean) => void } = {}): Embedder {
  const model = opts.model ?? 'gemini-embedding-001';
  const dim = opts.dim ?? 768;
  return {
    model,
    dim,
    async embed(texts, task) {
      if (!texts.length) return [];
      const out: number[][] = [];
      for (let i = 0; i < texts.length; i += 100) {
        const batch = texts.slice(i, i + 100);
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 8000);
        try {
          const res = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:batchEmbedContents`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
            body: JSON.stringify({
              requests: batch.map((text) => ({
                model: `models/${model}`,
                content: { parts: [{ text: text.slice(0, 8000) }] },
                taskType: task === 'query' ? 'RETRIEVAL_QUERY' : 'RETRIEVAL_DOCUMENT',
                outputDimensionality: dim,
              })),
            }),
            signal: controller.signal,
          });
          if (!res.ok) { opts.onCall?.(batch.length, false); return null; }
          const data = await res.json();
          const vecs: number[][] = (data?.embeddings ?? []).map((e: { values?: number[] }) => unit(e.values ?? []));
          if (vecs.length !== batch.length || vecs.some((v) => v.length !== dim)) { opts.onCall?.(batch.length, false); return null; }
          opts.onCall?.(batch.length, true);
          out.push(...vecs);
        } catch {
          opts.onCall?.(batch.length, false);
          return null;
        } finally {
          clearTimeout(timer);
        }
      }
      return out;
    },
  };
}

/** Remembers recent query vectors so a repeated question costs no embedding call. */
export function cachedEmbedder(inner: Embedder, max = 2000): Embedder {
  const cache = new Map<string, number[]>();
  return {
    model: inner.model,
    dim: inner.dim,
    async embed(texts, task) {
      const key = (t: string) => `${task}\u0001${t}`;
      const missing = [...new Set(texts.filter((t) => !cache.has(key(t))))];
      if (missing.length) {
        const vecs = await inner.embed(missing, task);
        if (!vecs) return null;
        missing.forEach((t, i) => cache.set(key(t), vecs[i]!));
        while (cache.size > max) cache.delete(cache.keys().next().value!);
      }
      return texts.map((t) => cache.get(key(t))!);
    },
  };
}

/** On-disk index format written by scripts/build-embeddings.ts. */
export interface IndexFile { model: string; dim: number; builtAt: string; ids: string[]; hashes: string[]; vectors: string /* base64 Float32Array */ }

/** Exact nearest-neighbour search over a few thousand unit vectors (well under 10 ms). */
export class VectorIndex {
  readonly model: string;
  readonly dim: number;
  readonly ids: string[];
  readonly hashes: string[];
  private readonly data: Float32Array;

  constructor(file: IndexFile) {
    this.model = file.model;
    this.dim = file.dim;
    this.ids = file.ids;
    this.hashes = file.hashes;
    const buf = Buffer.from(file.vectors, 'base64');
    this.data = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
    if (this.data.length !== this.ids.length * this.dim) throw new Error('vector index: size does not match ids × dim');
  }

  static load(path: string): VectorIndex | null {
    if (!existsSync(path)) return null;
    try { return new VectorIndex(JSON.parse(readFileSync(path, 'utf8')) as IndexFile); } catch (e) { console.warn(`vector index: ${(e as Error).message}`); return null; }
  }

  static build(model: string, dim: number, rows: { id: string; hash: string; vector: number[] }[]): IndexFile {
    const data = new Float32Array(rows.length * dim);
    rows.forEach((r, i) => data.set(r.vector, i * dim));
    return { model, dim, builtAt: new Date().toISOString(), ids: rows.map((r) => r.id), hashes: rows.map((r) => r.hash), vectors: Buffer.from(data.buffer).toString('base64') };
  }

  get size() { return this.ids.length; }

  search(query: number[], limit = 20, filter?: (id: string) => boolean): { id: string; score: number }[] {
    const scores: { id: string; score: number }[] = [];
    for (let i = 0; i < this.ids.length; i++) {
      const id = this.ids[i]!;
      if (filter && !filter(id)) continue;
      let dot = 0;
      const off = i * this.dim;
      for (let j = 0; j < this.dim; j++) dot += query[j]! * this.data[off + j]!; // both unit length
      scores.push({ id, score: dot });
    }
    return scores.sort((a, b) => b.score - a.score).slice(0, limit);
  }
}

/** Reciprocal Rank Fusion: score(d) = Σ 1 / (k + rank_i(d)), ranks from 1. */
export function rrf(lists: string[][], k = 60): { id: string; score: number }[] {
  const scores = new Map<string, number>();
  for (const list of lists) list.forEach((id, i) => scores.set(id, (scores.get(id) ?? 0) + 1 / (k + i + 1)));
  return [...scores].map(([id, score]) => ({ id, score })).sort((a, b) => b.score - a.score);
}

export interface RetrievalHit<T> { id: string; item: T; score: number; via: ('keyword' | 'vector')[]; /** BM25 score when the keyword search found it. */ keywordScore?: number }

/** Anything that ranks document ids by similarity to a query vector (in memory or pgvector). */
export interface VectorSearcher {
  readonly model: string;
  readonly dim: number;
  readonly size: number;
  search(query: number[], limit?: number, filter?: (id: string) => boolean): { id: string; score: number }[] | Promise<{ id: string; score: number }[]>;
}

/**
 * Keyword + vector search over the same documents. `keyword` returns the BM25
 * ranking; `lookup` turns an id into its document (for ids only the vector search
 * found). Falls back to keyword-only when the index or the embedder is missing.
 */
export class HybridSearch<T> {
  private readonly keyword: (query: string, limit: number) => { id: string; item: T; score?: number }[];
  private readonly lookup: (id: string) => T | undefined;
  readonly index: VectorSearcher | null;
  readonly embedder: Embedder | null;

  constructor(opts: { keyword: (query: string, limit: number) => { id: string; item: T; score?: number }[]; lookup: (id: string) => T | undefined; index?: VectorSearcher | null; embedder?: Embedder | null }) {
    this.keyword = opts.keyword;
    this.lookup = opts.lookup;
    this.index = opts.index ?? null;
    this.embedder = opts.embedder && opts.index && opts.embedder.model === opts.index.model && opts.embedder.dim === opts.index.dim ? opts.embedder : null;
  }

  get mode(): 'hybrid' | 'keyword' { return this.index && this.embedder ? 'hybrid' : 'keyword'; }

  async search(query: string, opts: { limit?: number; depth?: number; filter?: (id: string) => boolean } = {}): Promise<RetrievalHit<T>[]> {
    const limit = opts.limit ?? 5;
    const depth = opts.depth ?? 20;
    const kw = this.keyword(query, depth).filter((h) => !opts.filter || opts.filter(h.id));
    const items = new Map(kw.map((h) => [h.id, h.item]));
    const kwScore = new Map(kw.map((h) => [h.id, h.score]));
    let vec: string[] = [];
    if (this.mode === 'hybrid' && query.trim()) {
      const q = await this.embedder!.embed([query.slice(0, 1000)], 'query');
      if (q) vec = (await Promise.resolve(this.index!.search(q[0]!, depth, opts.filter)).catch(() => [])).map((h) => h.id);
    }
    const via = (id: string) => [...(items.has(id) ? ['keyword' as const] : []), ...(vec.includes(id) ? ['vector' as const] : [])];
    const fused = vec.length ? rrf([kw.map((h) => h.id), vec]) : kw.map((h, i) => ({ id: h.id, score: 1 / (60 + i + 1) }));
    const out: RetrievalHit<T>[] = [];
    for (const f of fused) {
      const item = items.get(f.id) ?? this.lookup(f.id);
      if (item === undefined) continue;
      out.push({ id: f.id, item, score: f.score, via: via(f.id), keywordScore: kwScore.get(f.id) });
      if (out.length >= limit) break;
    }
    return out;
  }
}
