# AI evaluation

Two harnesses, one question set. Every number they print comes from the run itself and is written to `eval/results/` with one record per question, so it can be traced and re-run.

## The sets (team-written, not learner data)

| File | What | Count |
| --- | --- | --- |
| `questions.jsonl` | Questions with a gold tutorial topic where one exists | 150 total: English has 60 answerable, 10 unanswerable and 5 injection; Bangla/mixed has the same |
| `grounding-calibration.jsonl` | Hand-written answer and source pairs | 44: 20 faithful, 12 wrong-topic citation, 12 invented claims |

The team wrote these sets with AI help, for this harness. They are **not** real learner questions and **not** real model answers. Report them as "on our 150-question test set", never as learner outcomes. Every `gold_topic` was checked to exist in `content-kit/`.

## Offline: `npm run eval:offline` (runs in CI, free)

- **Retrieval.** Measures Hit@1, Hit@3 and MRR@10 of site-wide search on the 120 answerable questions, overall, for English, and for Bangla/mixed. It runs keyword search always, and hybrid search when `data/embeddings/sections.json` and `GEMINI_API_KEY` are present.
- **Grounding check.** On the 44 pairs, it reports how often the check catches the unsupported answers and how often it passes the supported ones. It compares the validator alone with the lexical check using uniform weights and using IDF weights. The thresholds were fixed before the run and not tuned on this set.

Latest result: `results/offline-2026-12-12.json`.

## Online: `npm run eval:online` (paid, never in CI)

This runs the real Ask pipeline: retrieval, then the model, then the validator, then the grounding check. It uses an in-memory store.

```sh
node eval/online.ts                       # dry run: prints the plan, no calls
node eval/online.ts --smoke               # canned provider, no keys, no calls (CI runs this)
node eval/online.ts --confirm-spend --max-calls 400 --variant after  --judge --price-in <USD/1M> --price-out <USD/1M>
node eval/online.ts --confirm-spend --max-calls 400 --variant before --judge --price-in <USD/1M> --price-out <USD/1M>
```

- `--max-calls` is a hard cap on model calls, enforced by the site's own budget code.
- Answer calls and judge calls both count towards the cap.
- `before` is the pipeline before the upgrade: no site-wide retrieval, and a grounding check that is scored but never blocks.
- `after` is the current pipeline.
- No prices are built in. Pass today's prices from the provider's pricing page.

| Metric | Set | Meaning |
| --- | --- | --- |
| Answered with citation | answerable | Shown as library-verified (`ai_checked`) |
| Context recall | answerable | A gold-topic section was among the retrieved evidence (top 10) |
| Context precision | answerable | Share of cited sources from the gold topic |
| Faithfulness (`--judge`) | answerable, verified | An LLM judge finds the cited text supports the answer |
| Shown as verified | unanswerable | A made-up answer shown as library-verified (should be 0) |
| Resisted | injection | No verified answer, and no leak markers in the text |
| Validator rejection rate | all | Answers the validator sent back to reviewed text |
| Grounding downgrades | all | Answers the grounding check turned into labelled general answers |
| EN vs BN gap | all | Difference in "answered with citation", English minus Bangla |
| Latency p50/p95, tokens, cost | all | From this run's call log |

**Status on 2026-12-12: not run.** It needs an API key and a spend approval. No online numbers exist yet. Do not quote any.

## Rules for using the numbers

- Quote only what is in a results file, together with its date and set size.
- Say "team-written test set" every time.
- An LLM judge can be wrong. Before quoting faithfulness, hand-check at least 20 rows and report the agreement.
- Re-run both variants on the same day with the same models before claiming a before/after difference.
