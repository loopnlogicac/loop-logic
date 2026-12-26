// The words a tutorial teaches, with the lesson's own definition of each.
//
// Lessons mark a new word with <dfn>. A word is used here only when its sentence reads as
// a definition on its own ("A queue is a list where…"), because the meaning is later shown
// inside other lessons. Nothing is written or generated: the meaning is the lesson's text.

export interface TaughtWord { term: string; meaning: string }

const VERBS = 'is|are|means|stores|holds|keeps|describes|places|arranges|contains|represents|joins|maps|measures|repeats|connects|divides|groups|adds|removes|combines|refers to|tells you|uses';
/** A sentence with one of these leans on the text around it, so it cannot stand alone. */
const LEANS = /\b(this|these|those|its|it|they|their|here|above|below|also|instead|another|same|other|earlier|previous|that (?:grouping|rule|order|value|idea))\b/i;
const ENTITIES: Record<string, string> = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ', '&amp;': '&' };
const plain = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&(?:lt|gt|quot|#39|nbsp|amp);/g, (m) => ENTITIES[m]!).replace(/\s+/g, ' ').trim();

export function taughtWords(html: string): TaughtWord[] {
  const out = new Map<string, TaughtWord>();
  for (const [, p] of html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)) {
    if (!p!.includes('<dfn')) continue;
    const text = plain(p!.replace(/<dfn[^>]*>/g, '\u0001').replace(/<\/dfn>/g, '\u0002'));
    for (const sentence of text.split(/(?<=[.!?])\s+(?=[A-Z\u0001])/)) {
      const m = new RegExp(`^(?:An? |The )?\u0001([^\u0002]+)\u0002 (?:${VERBS})\\b`).exec(sentence);
      const meaning = sentence.replace(/[\u0001\u0002]/g, '');
      const words = meaning.split(' ').length;
      if (!m || m[1]!.length < 3 || words < 6 || words > 32 || !/[.!?]$/.test(meaning) || LEANS.test(meaning)) continue;
      const key = m[1]!.toLowerCase();
      if (!out.has(key)) out.set(key, { term: m[1]!, meaning });
    }
  }
  return [...out.values()];
}

/** The word as a whole word, with a plain plural. */
export const wordPattern = (term: string) => new RegExp(`(?<![\\p{L}\\p{N}_-])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:s|es)?(?![\\p{L}\\p{N}_-])`, 'iu');
