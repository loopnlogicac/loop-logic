// Offline AI evaluation: no model calls, no network, no API keys. Runs in CI.
//
//   node eval/offline.ts            → prints a report and writes eval/results/offline-<date>.json
//
// Part 1, retrieval: for the 120 answerable questions in eval/questions.jsonl (60 English,
//   60 Bangla or mixed Bangla–English), does site-wide search put a section of the gold
//   tutorial topic in the top 1 / top 3? Keyword (BM25) always; hybrid too when a vector
//   index (data/embeddings/sections.json) and GEMINI_API_KEY are present.
// Part 2, grounding: on eval/grounding-calibration.jsonl (44 hand-written answer/source
//   pairs: faithful, wrong-topic citation, invented claims), how often does the grounding
//   check flag the unsupported ones and pass the supported ones?
//
// Both sets were written by the team (with AI help) for this harness. They are NOT real
// learner questions or real model answers; see eval/README.md for what that means.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { MemoryStore } from '../src/store/store.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { SiteSearch } from '../src/library/site-search.ts';
import { VectorIndex, cachedEmbedder, geminiEmbedder } from '../src/library/hybrid.ts';
import { lexicalGrounding, embeddingGrounding, type GroundingOptions } from '../src/ai/grounding.ts';
import type { FetchLike } from '../src/ai/gateway.ts';

const root = join(import.meta.dirname, '..');
const read = (f: string) => readFileSync(join(root, f), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const pct = (n: number, d: number) => (d ? Math.round((1000 * n) / d) / 10 : null);

const tutorials = new TutorialService(new MemoryStore(), join(root, 'content-kit'));
const index = VectorIndex.load(join(root, 'data/embeddings/sections.json'));
const key = process.env.GEMINI_API_KEY;
const embedder = key && index ? cachedEmbedder(geminiEmbedder(key, globalThis.fetch as unknown as FetchLike, { dim: index.dim, model: index.model })) : null;

// ── Part 1: retrieval ────────────────────────────────────────────────────
type Q = { id: string; lang: 'en' | 'bn'; kind: string; question: string; gold_topic: string | null };
const questions = read('eval/questions.jsonl') as Q[];
const answerable = questions.filter((q) => q.kind === 'answerable');

async function retrieval(search: SiteSearch) {
  const rows: { id: string; lang: string; rank: number | null; sufficient: boolean }[] = [];
  for (const q of answerable) {
    const { hits, sufficient } = await search.search(q.question, q.lang, 10);
    const rank = hits.findIndex((h) => h.id.startsWith(`tutorial:${q.gold_topic}#`));
    rows.push({ id: q.id, lang: q.lang, rank: rank < 0 ? null : rank + 1, sufficient });
  }
  const summarise = (rs: typeof rows) => ({
    n: rs.length,
    hitAt1: pct(rs.filter((r) => r.rank === 1).length, rs.length),
    hitAt3: pct(rs.filter((r) => r.rank !== null && r.rank <= 3).length, rs.length),
    mrrAt10: rs.length ? Math.round((1000 * rs.reduce((s, r) => s + (r.rank ? 1 / r.rank : 0), 0)) / rs.length) / 1000 : null,
    sufficient: pct(rs.filter((r) => r.sufficient).length, rs.length),
  });
  return {
    all: summarise(rows),
    en: summarise(rows.filter((r) => r.lang === 'en')),
    bn: summarise(rows.filter((r) => r.lang === 'bn')),
    misses: rows.filter((r) => r.rank === null || r.rank > 3).map((r) => r.id),
  };
}

// ── Part 2: grounding calibration ───────────────────────────────────────
type G = { id: string; lang: string; question: string; answer: string; cited: string[]; label: 'supported' | 'unsupported'; kind: string };
const pairs = read('eval/grounding-calibration.jsonl') as G[];
const evidenceFor = (g: G) => g.cited.map((id) => {
  const bn = tutorials.sectionEvidence(id, 'bn');
  const en = tutorials.sectionEvidence(id, 'en');
  return { id, text: [g.lang === 'bn' ? bn?.text : '', en?.text].filter(Boolean).join(' ') };
});

async function grounding(name: string, check: (g: G) => Promise<boolean>) {
  const rows: { id: string; lang: string; kind: string; label: string; flagged: boolean }[] = [];
  for (const g of pairs) rows.push({ id: g.id, lang: g.lang, kind: g.kind, label: g.label, flagged: !(await check(g)) });
  const pos = rows.filter((r) => r.label === 'unsupported');
  const tp = pos.filter((r) => r.flagged).length;
  const fp = rows.filter((r) => r.label === 'supported' && r.flagged).length;
  const by = (k: string) => { const rs = rows.filter((r) => r.kind === k); return { n: rs.length, correct: pct(rs.filter((r) => r.flagged === (r.label === 'unsupported')).length, rs.length) }; };
  return {
    name,
    n: rows.length,
    // "Positive" = the check flags an unsupported answer.
    unsupportedCaught: pct(tp, pos.length), // recall
    flaggedThatWereUnsupported: pct(tp, tp + fp), // precision
    supportedPassed: pct(rows.filter((r) => r.label === 'supported' && !r.flagged).length, rows.filter((r) => r.label === 'supported').length),
    accuracy: pct(rows.filter((r) => r.flagged === (r.label === 'unsupported')).length, rows.length),
    byKind: { faithful: by('faithful'), wrong_topic: by('wrong_topic'), invented: by('invented') },
    byLang: Object.fromEntries(['en', 'bn'].map((l) => { const rs = rows.filter((r) => r.lang === l); return [l, pct(rs.filter((r) => r.flagged === (r.label === 'unsupported')).length, rs.length)]; })),
    errors: rows.filter((r) => r.flagged !== (r.label === 'unsupported')).map((r) => `${r.id}:${r.kind}:${r.lang}`),
  };
}

const idf = (t: string) => tutorials.termWeight(t);
const lex = (opts: GroundingOptions) => async (g: G) => lexicalGrounding({ answer: g.answer, question: g.question, cited: evidenceFor(g) }, opts).supported;

const report: Record<string, unknown> = {
  ranAt: new Date().toISOString(),
  note: 'Team-authored evaluation sets (not real learner questions or real model answers). No model calls in this run.',
  corpus: tutorials.sourceStats('en'),
  retrieval: {
    keyword: await retrieval(new SiteSearch(tutorials)),
    hybrid: embedder ? await retrieval(new SiteSearch(tutorials, { index, embedder })) : 'not run: needs data/embeddings/sections.json and GEMINI_API_KEY (scripts/build-embeddings.ts)',
    before: 'Ask AI outside tutorial pages searched only the 33 library passages, then the web; tutorial sections were never retrieved there, so topic hit@3 was 0 by construction.',
  },
  grounding: [
    await grounding('validator only (before: syntactic citation check)', async () => true),
    await grounding('lexical, uniform word weights', lex({})),
    await grounding('lexical, IDF word weights (shipped default)', lex({ weight: idf })),
    ...(embedder ? [await grounding('embedding rescue on top of lexical (IDF)', async (g) => (await embeddingGrounding({ answer: g.answer, question: g.question, cited: evidenceFor(g) }, embedder, { weight: idf })).supported)] : []),
  ],
};

const day = new Date().toISOString().slice(0, 10);
mkdirSync(join(root, 'eval/results'), { recursive: true });
writeFileSync(join(root, `eval/results/offline-${day}.json`), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
