// Shared cache of Ask-AI answers: the same question on the same page in the same language and
// style is answered once, then served to everyone for a while with no model call.
// Bounded in memory (least recently used dropped first) and kept in the store, so answers
// survive restarts. Questions are normalised so small differences in spacing, case,
// punctuation or digits still hit the cache.

import { createHash } from 'node:crypto';
import type { Store } from '../store/store.ts';

export interface CachedAnswer { text: string; sources: unknown[]; origin: string; at: string }

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
export function normalizeQuestion(q: string): string {
  return q.toLowerCase()
    .replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)))
    .replace(/[!?.,;:।؟'"“”‘’()[\]{}*_`~]+/g, ' ')
    .replace(/\b(please|pls|plz|can you|could you|tell me|explain to me)\b/g, ' ')
    .replace(/\s+/g, ' ').trim().slice(0, 200);
}

export class AnswerCache {
  private readonly mem = new Map<string, CachedAnswer>();
  private readonly store: Store | null;
  private readonly max: number;
  private readonly ttlMs: number;
  private readonly now: () => number;
  hits = 0;
  misses = 0;
  constructor(store: Store | null, opts: { max?: number; ttlDays?: number; now?: () => number } = {}) {
    this.store = store; this.max = opts.max ?? 2000; this.ttlMs = (opts.ttlDays ?? 14) * 86_400_000; this.now = opts.now ?? Date.now;
  }
  static key(parts: string[]): string { return createHash('sha256').update(parts.join('\u0001')).digest('hex').slice(0, 40); }

  private fresh(a: CachedAnswer | undefined) { return a && this.now() - Date.parse(a.at) < this.ttlMs ? a : undefined; }

  async get(key: string): Promise<CachedAnswer | undefined> {
    let a = this.fresh(this.mem.get(key));
    if (!a && this.store) {
      const d = await this.store.getDoc('ai_answer', key).catch(() => undefined);
      a = this.fresh(d?.data as CachedAnswer | undefined);
      if (d && !a) void this.store.deleteDoc('ai_answer', key).catch(() => undefined); // expired: tidy up
    }
    if (a) { this.mem.delete(key); this.mem.set(key, a); this.hits++; } else this.misses++;
    return a;
  }

  async set(key: string, value: Omit<CachedAnswer, 'at'>) {
    const a = { ...value, at: new Date(this.now()).toISOString() };
    this.mem.delete(key); this.mem.set(key, a);
    while (this.mem.size > this.max) this.mem.delete(this.mem.keys().next().value!);
    await this.store?.putDoc({ kind: 'ai_answer', id: key, data: a, updatedAt: a.at }).catch(() => undefined);
  }

  get size() { return this.mem.size; }
}
