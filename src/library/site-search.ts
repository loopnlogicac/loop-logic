// Site-wide retrieval for Ask AI on every page (course, video, home), not only on
// tutorial pages: hybrid keyword + vector search over all reviewed tutorial sections.
//
// Before this, a question asked outside a tutorial page could only use 33 library
// passages and then the open web; the 4,600+ reviewed tutorial sections were never
// searched. (That is how "precision vs recall" ended up citing a web page about
// regression tests, although the site has a reviewed precision-and-recall topic.)

import type { TutorialService } from '../app/tutorials.ts';
import type { Lang } from '../content/pricing-pack.ts';
import { HybridSearch, type Embedder, type VectorSearcher } from './hybrid.ts';

export interface SiteEvidence { id: string; title: string; location: string; url: string; text: string; textEn: string; via: ('keyword' | 'vector')[] }

/** A BM25 score at or above this means the reviewed notes clearly cover the question (no web search needed). */
export const KEYWORD_SUFFICIENT = 8;

export class SiteSearch {
  private readonly tutorials: TutorialService;
  private readonly hybrid: HybridSearch<string>;

  constructor(tutorials: TutorialService, opts: { index?: VectorSearcher | null; embedder?: Embedder | null } = {}) {
    this.tutorials = tutorials;
    this.hybrid = new HybridSearch<string>({
      keyword: (q, limit) => {
        return tutorials.keywordSections(q, limit).map((h) => ({ id: h.id, item: h.id, score: h.score }));
      },
      lookup: (id) => id,
      index: opts.index ?? null,
      embedder: opts.embedder ?? null,
    });
  }

  get mode() { return this.hybrid.mode; }

  async search(query: string, lang: Lang, limit = 3): Promise<{ hits: SiteEvidence[]; sufficient: boolean; mode: 'hybrid' | 'keyword' }> {
    const found = await this.hybrid.search(query, { limit, filter: (id) => id.startsWith('tutorial:') });
    const keywordTop = Math.max(0, ...found.map((f) => f.keywordScore ?? 0));
    const hits: SiteEvidence[] = [];
    for (const f of found) {
      const ev = this.tutorials.sectionEvidence(f.id, lang);
      if (ev) hits.push({ id: ev.id, title: ev.title, location: ev.location, url: ev.url, text: ev.text, textEn: ev.textEn, via: f.via });
    }
    // Sufficient: a strong keyword match, or keyword and meaning search agree on a section.
    const sufficient = hits.length > 0 && (keywordTop >= KEYWORD_SUFFICIENT || hits.some((h) => h.via.length === 2));
    return { hits, sufficient, mode: this.mode };
  }
}
