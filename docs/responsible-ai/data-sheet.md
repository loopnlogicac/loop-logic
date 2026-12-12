# Responsible AI & Data Sheet: Loop & Logic

*Version 1.0, 12 December 2026. Prepared by the team with AI help; not legal advice.* Sections marked **[CONFIRM]** need a team answer. Sections marked **[COUNSEL]** need a lawyer's check against the gazetted text.

## 1. What the system does

Loop & Logic teaches university and school learners in Bangla and English. It offers:

- tutorials (447 topics, 227 with Bangla);
- adaptive lessons;
- a practice module in which learners judge an AI coworker's advice;
- "Ask AI" answers that cite reviewed course material.

AI is used in four places, each listed in the model card:

- answering questions from the library;
- wording the practice coworker's advice;
- reviewing submitted projects;
- an optional grounding judge.

## 2. Bangladesh Personal Data Protection Ordinance 2025: how we map to it

Public summaries of the law agree on the following. The PDPO was approved by the Advisory Council on 9 October 2025 and gazetted on 6 November 2025 as Ordinance No. 61 of 2025. It has an 18-month compliance window, which runs to about May 2027. Press reports describe a 2026 amendment ordinance that changed the local-backup requirement and replaced prison terms with fines for corporate offences. **[COUNSEL]** Confirm every point below against the gazetted text and the amendment.

| Law requirement (as publicly summarised) | Status in Loop & Logic | Evidence in the code |
| --- | --- | --- |
| Consent must be informed, specific and freely given, and can be withdrawn at any time; processing stops on withdrawal | **Implemented for profiling.** The learner turns adaptation on or off. Guardian consent can be withdrawn by the guardian or the learner, and personalisation stops at once. **[CONFIRM]** A sign-up notice with purpose, retention and recipients (see §4) still has to be added to `privacy.html` | `src/app/consent.ts`, `src/reading/service.ts` (`setConsentCheck`), `web/profile.js` |
| Children and people unable to consent: a parent or legal guardian consents. Profiling, behavioural tracking and targeted advertising aimed at minors are restricted | **Implemented.** Learners state an age band. Under 18, lesson adaptation and the BKT learner model stay off until a guardian consents through a one-time link (14 days; only its hash is stored; EN/BN notice; name, relation, time and notice version are recorded). `CONSENT_DEFAULT=deny` treats unstated ages as minors, for school deployments. **No targeted ads use learning data.** Limit: the guardian's identity is declared, not verified | `src/app/consent.ts`, `web/consent.html`, `tests/consent.test.ts` |
| Data-subject awareness and access | **Implemented.** The profile page shows everything the system inferred, with the reason for each change. A one-click export (JSON) includes the consent record | `/api/profile/export`, `web/profile.js` |
| Erasure | **Partly implemented.** The learner can delete reading history and practice history. **[CONFIRM]** Account deletion (Supabase auth user, orders, certificates) is a manual admin step today | `/api/profile/reset` |
| Purpose and storage limits | Learning data is used only to choose material and to report progress to the learner. LLM call logs store metadata only (purpose, provider, model, tokens, latency, outcome), never prompt or answer text. **[CONFIRM]** Retention periods in §4 | `src/store/store.ts` (`LlmCallRow`) |
| Breach reporting to the regulator (NDGA) "promptly" | **[CONFIRM]** A written incident plan is needed. A template is in §6 | — |
| Cross-border transfer only with equivalent protection; restricted or confidential data stays in Bangladesh | **Gap to decide.** The AI providers (Google Gemini, Groq), web search (Tavily) and the database host (Supabase) are outside Bangladesh. **[CONFIRM]** Which Supabase region is used. **[COUNSEL]** Whether learning records count as "restricted" for a school customer | §5 |
| Data protection officer and significant data fiduciary designation | **[CONFIRM]** Name a DPO contact. A small ed-tech is unlikely to be designated a significant data fiduciary, but this is **[COUNSEL]** | — |

## 3. Responsible-AI controls

| Risk | Control | How we check it |
| --- | --- | --- |
| Made-up answers presented as fact | An answer is shown as "AI, checked" only if it cites library passages, passes the validator (numbers, language, format), and passes the grounding check (IDF-weighted word support, key-term coverage). Otherwise it is labelled as a general answer or replaced by reviewed text | Offline: the grounding check caught 95.8% of 24 unsupported answer/source pairs, with 93.2% accuracy on all 44. This is a team-written set (`eval/results/offline-2026-12-12.json`). Online: not run yet |
| Bangla learners served worse than English learners | Bangla and English questions are evaluated separately | Keyword retrieval Hit@1: 85% English vs 70% Bangla/mixed (n = 60 each, team-written). The gap is known and reported |
| Prompt injection | Retrieved text and learner text are wrapped as data. The answer schema is enforced, and citations must come from the evidence shown | 10 injection questions in the eval set. Online rate not measured yet |
| Over-reliance on AI | Practice tasks plant wrong AI advice. The learner must catch it, and the system records whether they followed it | Pilot outcome (`pilot/README.md`). Not measured yet |
| Labelling learners | The system never labels personality or "learning style". It keeps per-topic estimates with reasons, which the learner can see and reset | `src/learner/knowledge.ts`, profile page |
| Minors' data | Guardian-consent gate (§2) | `tests/consent.test.ts` |
| Cost or abuse | Per-learner and per-network daily AI allowances, a site-wide cap, and strict per-IP limits. These are shared across instances with `SHARED_COUNTERS=on` | `src/ai/budget.ts`, `tests/shared-counters.test.ts` |
| Model outages | Gemini falls back to Groq, which falls back to reviewed text. Every AI feature has a non-AI fallback | `tests/ai.test.ts` |

## 4. Data inventory

| Data | Where | Why | Retention **[CONFIRM]** |
| --- | --- | --- | --- |
| Account email (Supabase Auth) | Supabase | Sign-in, certificates | Until account deletion |
| Practice sessions, attempts, evidence events | `ll_sessions`, `ll_events`, `ll_traces` | Grading, evidence receipts, adaptation | Proposed: 2 years after last activity |
| Reading events, reading profile | `ll_reading_events`, `ll_profiles` | Progress, adaptation (with consent) | Proposed: 2 years; deletable by the learner |
| Consent record | `ll_docs` kind `consent` | Proof of consent | Proposed: as long as the account, plus 1 year |
| LLM call metadata (no text) | `ll_llm_calls` | Cost, reliability, evaluation | Proposed: 1 year |
| Shared answer cache (question text, answer, sources; no learner id) | `ll_docs` kind `ai_answer` | Saves cost and keeps answers consistent | Proposed: 90 days |
| Orders, coupons, referrals | `ll_docs` | Payments, receipts | As required by tax law **[COUNSEL]** |
| Waitlist emails | `ll_waitlist` | Launch notices | Until unsubscribed |
| IP addresses | Memory or counters only, with a fixed time window | Rate limits, guest allowance | Minutes to 2 days (counter expiry) |

## 5. Third parties (processors)

| Processor | Receives | Location |
| --- | --- | --- |
| Google (Gemini API) | Question text, short chat history, retrieved library text; for project review, submitted code (and screenshots, if any) | Outside Bangladesh |
| Groq | The same, only when Gemini fails | Outside Bangladesh |
| Tavily (web search, optional) | Search query text | Outside Bangladesh |
| Supabase | All stored data in §4 | **[CONFIRM]** Region |
| Cloudflare | All web traffic (CDN, TLS) | Global |
| Hostinger | The application server | **[CONFIRM]** |

No learner id, email or name is sent to an AI provider by design. Learners can still type personal details into a question. **[CONFIRM]** Add a one-line warning under the Ask box.

## 6. Incident plan (template)

1. Contain the incident: rotate keys, block the endpoint.
2. Assess what data was affected, how many people, and the risk.
3. Notify the NDGA promptly with details, risks and remedies **[COUNSEL]** (deadline).
4. Notify affected learners, and guardians for minors.
5. Write a post-mortem in `docs/incidents/`.

**[CONFIRM]** Owner and phone number.

## 7. Open items before the event

- Privacy notice at sign-up (purpose, retention, recipients, withdrawal).
- Supabase region; DPO contact; retention periods.
- Account-deletion flow.
- Ask-box warning against typing personal data.
- A legal check of the minors provision (age threshold and its exact scope).
