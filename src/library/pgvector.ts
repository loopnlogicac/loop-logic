// Vector search in Postgres (pgvector) for several server instances or a corpus too large to
// keep in memory. Same interface as the in-memory VectorIndex; the server still fuses the result
// with its BM25 ranking (RRF). Schema and function: db/migrations/005_ai_core.sql.

import type { VectorSearcher } from './hybrid.ts';

export type Rpc = <T>(name: string, args: Record<string, unknown>) => Promise<T>;

export class PgVectorIndex implements VectorSearcher {
  readonly model: string;
  readonly dim: number;
  size: number;
  private readonly rpc: Rpc;
  constructor(rpc: Rpc, opts: { model: string; dim: number; size?: number }) {
    this.rpc = rpc;
    this.model = opts.model;
    this.dim = opts.dim;
    this.size = opts.size ?? 0;
  }

  async search(query: number[], limit = 20, filter?: (id: string) => boolean) {
    // Fetch extra rows when a filter will drop some (the filter is a server-side function).
    const want = filter ? Math.min(200, limit * 3) : limit;
    const rows = await this.rpc<{ id: string; similarity: number }[]>('ll_match_sections', { p_query: `[${query.join(',')}]`, p_model: this.model, p_limit: want });
    return rows.filter((r) => !filter || filter(r.id)).slice(0, limit).map((r) => ({ id: r.id, score: r.similarity }));
  }
}
