# Learning pilot: protocol (fixed before any data is collected)

Status: **ready to run, not run.** No participant data exists. The team must not quote any result until `analyze.py` has run on real scores. The output file is the result, together with its date and n.

## Question

Do students learn more about evaluating classifiers when lessons adapt to them? Adaptation here means the Bayesian Knowledge Tracing learner model and "study next" recommendations. The comparison is the same content without personalisation. Secondary question: how often do students follow deliberately wrong AI advice (over-reliance)?

## Design

- **Randomised, two arms, pre/post.** Participants are university students aged 18+, recruited by the team (see the team's answer to question 9 in the Phase 0 message).
  - **adaptive:** the platform as it is: adaptive lessons, the learner model, and Ask AI with citations.
  - **standard:** the same platform and content. Lesson adaptation and the learner model are off (set per learner by `scripts/pilot-assign.ts`). Ask AI with citations is still available.
  - The difference between the arms is therefore personalisation only.
- **Target size: 40–60 completers.**
  - With 25 per arm, the study has 80% power (α = .05, two-sided) only for effects of d ≥ 0.81. With 20 per arm, the threshold is d ≥ 0.91; with 30 per arm, d ≥ 0.74.
  - This makes the pilot a **feasibility pilot**. A null result does not mean "no effect". Report the effect size and its confidence interval, not just p.
- **Tests.** `tests/items.json` has two parallel 10-item forms (A, B) in English and Bangla, one skill per item. The order is counterbalanced: half take A then B, half take B then A (`randomize.py forms`).
- **Randomisation.**
  1. Form order is assigned before the pre-test.
  2. The arm is assigned after the pre-test, stratified by pre-test score (above or below the median) and form order. Permuted blocks of 2 are run along the strata (`randomize.py arms`).
  3. Each seed is written in the log below **before** running.
- **Intervention.** At least 3 sessions of about 30 minutes over 5 to 7 days:
  - the Machine Learning track topics on the confusion matrix, precision/recall, F1 and the threshold;
  - plus 2 rounds of the practice module, "Judge the AI coworker".
- **Blinding.** Participants are not told which arm they are in. The pre/post tests are scored by key, so the scorer cannot bias them.

## Outcomes and analysis (`analyze.py`, unchanged after data collection)

| Outcome | Definition |
| --- | --- |
| Primary | Between-arm difference in gain (post − pre), reported as Hedges' g with 95% CI and Welch's t-test p |
| Normalised gain | Hake's class-average ⟨g⟩ = (post̄ − prē) / (10 − prē) per arm; also the mean of individual g (pre = 10 excluded) |
| Within-arm change | Paired d_z |
| Over-reliance | In practice tasks where the AI advice is deliberately wrong, the share in which the learner followed it (`scripts/export-pilot.ts`). Reported per arm with Wilson 95% CI |
| Attrition | Randomised vs completed, per arm |

Analysis is intention-to-treat on completers. Dropouts are reported, not imputed. No outcome, subgroup or covariate may be added after seeing the data. Anything exploratory is labelled exploratory.

## Timeline (2026)

| Date | Step |
| --- | --- |
| 13–14 Dec | Recruit; consent (`consent.md`); create accounts; assign codes; run `randomize.py forms` |
| 15 Dec | Pre-test (20 minutes, supervised, no platform access during the test) |
| 15 Dec | Run `randomize.py arms`; run `scripts/pilot-assign.ts` (database write: needs approval) |
| 15–21 Dec | Intervention sessions |
| 22 Dec | Post-test (other form) |
| 23 Dec | Run `scripts/export-pilot.ts`, then `analyze.py`; write up; delete the `pilot_arm` rows |

## Data handling

- Participants are known only by code (P001…). The file that links codes to accounts (`codes.csv`) stays with the study lead, off Git, and is deleted 30 days after the event.
- Test sheets carry only the code.
- `export-pilot.ts` outputs codes only.
- Withdrawal is possible at any time without giving a reason. The participant's rows are then deleted from the analysis files.

## What we may claim afterwards

Only what `analyze.py` printed, with n, dates, the set-up above and its limits: one topic, short exposure, team-run, and a team-written test. Never "improves learning by X%" from this pilot alone.

## Log (fill in before each step)

| Step | Date/time | Seed | By | Output file (hash) |
| --- | --- | --- | --- | --- |
| forms | | | | |
| arms | | | | |
