# Model card: Loop & Logic AI teacher

*Version 1.0, 12 December 2026. Covers the code on branch `competition-90-upgrade`.*

## System overview

Loop & Logic does not train its own large language model. It combines hosted models with code that decides what a learner sees.

| Component | What it is | Version / setting |
| --- | --- | --- |
| Answer model | Google Gemini via the Gemini API | `GEMINI_MODEL` (default `gemini-3.5-flash-lite`) |
| Fallback model | `gpt-oss-120b` via Groq | `GROQ_MODEL` (default `openai/gpt-oss-120b`) |
| Retrieval | BM25 over 4,679 reviewed tutorial sections and 33 library passages. With an index, hybrid search: `gemini-embedding-001` (768 dimensions), fused by Reciprocal Rank Fusion (k = 60) | `src/library/site-search.ts`, `hybrid.ts` |
| Validator | Code: JSON schema, numbers must appear in the evidence, language, citations must be ids that were shown | `src/ai/validator.ts` |
| Grounding check | Code: IDF-weighted sentence support plus key-term coverage. An embedding or LLM-judge mode is optional | `grounding@1.0.0`, `src/ai/grounding.ts` |
| Learner model | Bayesian Knowledge Tracing per concept over a prerequisite graph (482 nodes, 525 edges) | `bkt@1.0.0`. **Default parameters** (prior .25, learn .12, guess .25, slip .10), not yet fitted on real logs |
| Coworker writer | The answer model words the advice; code verifies the case, numbers, recommendation and language | `coworker-writer@1.0.0` |

## Intended use

- Explaining computer-science and machine-learning topics to Bangladeshi university and school learners, in Bangla and English, from reviewed course material.
- Choosing easier or harder material and suggesting what to study next, with a visible reason.
- Training learners to check AI advice: a pricing task where the AI advice may be deliberately wrong.

## Not intended for

- High-stakes decisions about a learner, such as admission or grading for credit. The estimates are for the learner's own use.
- Questions outside the course library. These get a labelled general answer or a pointer to the reviewed text, never a "checked" badge.
- Medical, legal or financial advice.

## How an answer reaches a learner

1. Retrieve evidence: the page's own sources, then site-wide sections, then web search only if both are insufficient.
2. The model answers in JSON with citations.
3. The validator checks the answer; failure means reviewed text is shown.
4. The grounding check runs; failure means the answer is shown as a labelled "general answer".
5. Only an answer that passes every step carries "AI, checked against the library".

## Evaluation (all on team-written sets; see `eval/README.md`)

| What | Result | Status |
| --- | --- | --- |
| Keyword retrieval on 120 answerable questions | Hit@1 77.5%, Hit@3 85.0%, MRR@10 0.804 (EN 85% / BN 70% Hit@1) | Measured 2026-12-12, offline |
| Hybrid retrieval | — | Not run: needs the index (a paid embedding run) |
| Grounding check on 44 answer/source pairs | Caught 95.8% of unsupported, passed 90% of supported, 93.2% accuracy (validator alone: 0% caught) | Measured 2026-12-12, offline |
| End-to-end faithfulness, injection resistance, EN/BN gap, latency, cost | — | Harness ready (`eval/online.ts`). Not run: needs approval for model spend |
| BKT predictive accuracy | — | Needs real logs (`scripts/export-observations.ts` → `scripts/fit_bkt.py`). A synthetic pipeline check is not evidence |
| Learning gain, over-reliance | — | Pilot protocol ready (`pilot/`). Not run |

## Known limitations

- Bangla retrieval is weaker than English (15 points lower Hit@1 in the offline set). 220 of 447 topics have no Bangla text yet.
- The lexical grounding check can pass a paraphrase that changes meaning, and can fail a correct answer that uses different words. It is a filter, not proof.
- The BKT parameters are defaults until they are fitted on at least 30 answers per concept.
- The guardian's identity is declared, not verified.
- The evaluation sets were written by the team. Real learner questions may be harder.

## Ethical considerations

- Minors are profiled only with a guardian's consent.
- No personality or learning-style labels.
- Every inference can be seen and reset by the learner.
- No learner identifiers are sent to model providers.
- See `data-sheet.md`.
