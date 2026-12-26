// Rules behind the reading help on tutorial pages. No AI: which paragraphs are hard is
// worked out from the text itself, and how many get Bangla from how often it was asked for.

/** Automated Readability Index: longer words and longer sentences give a higher number. */
export function hardness(text) {
  const words = text.match(/[\p{L}\p{N}]+/gu) ?? [];
  if (words.length < 12) return 0; // too short to judge, and rarely the hard part
  const sentences = Math.max(1, (text.match(/[.!?](?=\s|$)/g) ?? []).length);
  return 4.71 * (words.join('').length / words.length) + 0.5 * (words.length / sentences) - 21.43;
}

/** Which paragraphs of one section get Bangla: none, the hardest one, or the harder half. */
export function hardParagraphs(texts, amount) {
  if (amount !== 'some' && amount !== 'more') return [];
  const ranked = texts.map((t, i) => ({ i, h: hardness(t) })).filter((x) => x.h > 0).sort((a, b) => b.h - a.h || a.i - b.i);
  return ranked.slice(0, amount === 'some' ? 1 : Math.ceil(texts.length / 2)).map((x) => x.i).sort((a, b) => a - b);
}

/** The word as a whole word, with a plain plural (same rule as the server). */
export const wordPattern = (term) => new RegExp(`(?<![\\p{L}\\p{N}_-])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:s|es)?(?![\\p{L}\\p{N}_-])`, 'iu');
