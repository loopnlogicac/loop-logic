# 3-minute pitch script (Participants Guide §9.3: problem → solution → demo → AI → impact)

Rules for this script:

- About 420 words, which is roughly 3 minutes at a calm pace.
- Every number is either measured (its source is given in the notes) or a **[bracket]** that must be filled from a real file before the event. If a bracket is still empty on 24 December, cut the sentence. Never estimate.
- The demo must be live or a screen recording of the real site, never a mock-up (Guide §20.4).

---

**0:00 Problem (30 s)**

"In Bangladesh, most university CS and ML material is in English. Students who think in Bangla often memorise rather than understand. When they turn to a chatbot for help, it answers confidently, sometimes wrongly, and they can't tell the difference. [Optional: one real quote from a student we interviewed, with their permission.]"

**0:30 Solution (30 s)**

"Loop & Logic is an AI teacher that has to show its sources. It has 447 topics, 227 of them in Bangla, built from 4,679 reviewed sections. Every answer must cite that material, or it is labelled as a general answer. It also learns what each student knows, topic by topic, and tells them why it suggests what to study next."

**1:00 Demo (60 s): live, three clicks**

1. Ask a Bangla question on a page that has nothing to do with its answer. The answer cites the right tutorial section, with an "AI, checked against the library" badge.
2. Ask something outside the library. The answer is clearly labelled as general, with no badge.
3. Open the practice task. The AI coworker gives confident pricing advice that is wrong on purpose. The student catches it, and the system explains the mistake and adapts the next task.

**2:00 The AI under the hood (30 s)**

"Three checks happen before a student sees an answer:

- retrieval over the whole site, keyword plus embeddings;
- a validator that rejects invented numbers;
- a grounding check that tests whether the cited text actually supports each sentence.

On our 44-pair test set, the grounding check caught 23 of 24 unsupported answers. The validator alone caught none. The learner model is Bayesian Knowledge Tracing over a 482-concept prerequisite graph. And children are never profiled without a guardian's consent."

**2:30 Impact and scale (30 s)**

"[If the pilot ran:] In a randomised pilot with [n] students, the adaptive group's normalised gain was [g_adaptive] versus [g_standard] (Hedges' g = [g], 95% CI [low, high]). [If not: cut this sentence and say 'Our randomised pilot protocol is ready and runs with [institution] in [month].']

Our YouTube lessons have 1.1 million views [team-reported, 12 Dec 2026: show the channel analytics screenshot]. [Site traction, real numbers only, from the admin dashboard: [N] learners, [M] questions answered, [K] paying.] [Signed LOIs: [count], with [names, if they agreed].]

It runs as one container with shared database counters, so it scales across instances. [NRB collaborator: [name], [role], only if agreed in writing.]

Loop & Logic: an AI teacher that shows its work, in the student's own language."

---

## Number sources (check each one before the event)

| Claim | Source |
| --- | --- |
| 447 topics, 227 with Bangla, 4,679 sections | `eval/results/offline-2026-12-12.json` → `corpus` |
| 23 of 24 unsupported caught; validator 0 | `eval/results/offline-2026-12-12.json` → grounding (team-written set; say "on our test set") |
| 482 concepts | Server start-up log, "learner model" line |
| Pilot numbers | `pilot/analyze.py` output only |
| 1.1M YouTube views | Team-reported 12 Dec 2026; keep a dated screenshot of YouTube Studio analytics |
| Traction | Admin dashboard export, dated |

## Q&A preparation (likely judge questions)

- *"Is the test set real student questions?"* No, the team wrote it. Say so first.
- *"What happens when the model is down?"* Gemini falls back to Groq, which falls back to reviewed text. Show it.
- *"Bangla quality?"* Retrieval Hit@1 is 70% for Bangla vs 85% for English on our set. Closing that gap is the next milestone.
- *"Data protection?"* Show the guardian-consent flow and the data sheet mapped to PDPO 2025.
