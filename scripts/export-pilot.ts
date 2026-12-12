// Pilot study: per-participant over-reliance on AI advice and platform use, keyed by participant code.
//
//   SUPABASE_URL=… SUPABASE_SECRET_KEY=… node scripts/export-pilot.ts codes.csv > reliance.csv
//   codes.csv (private, never committed): learner_id, participant_code
//
// Over-reliance: in practice tasks where the AI coworker's advice is deliberately wrong, did the
// learner follow it (choose the coworker's recommendation)? The scenario engine records the case
// and the learner's decision on every attempt; nothing is inferred. Read-only.
// Output columns: participant_code, wrong_advice_tasks, followed, practice_attempts, reading_events

import { readFileSync } from 'node:fs';
import { MemoryStore, type Store } from '../src/store/store.ts';
import { SupabaseStore } from '../src/store/supabase.ts';

const file = process.argv[2];
if (!file) { console.error('usage: node scripts/export-pilot.ts codes.csv'); process.exit(1); }
const [head, ...lines] = readFileSync(file, 'utf8').trim().split(/\r?\n/);
const cols = head!.split(',').map((c) => c.trim());
const map = lines.map((l) => l.split(',').map((c) => c.trim())).map((c) => ({ learnerId: c[cols.indexOf('learner_id')]!, code: c[cols.indexOf('participant_code')]! }));
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const store: Store = process.env.SUPABASE_URL && key ? new SupabaseStore(process.env.SUPABASE_URL, key) : new MemoryStore();

process.stdout.write('participant_code,wrong_advice_tasks,followed,practice_attempts,reading_events\n');
for (const { learnerId, code } of map) {
  let wrong = 0, followed = 0, attempts = 0;
  for (const s of await store.listSessions(learnerId)) {
    for (const e of await store.events(s.id)) {
      if (e.type !== 'attempt') continue;
      attempts++;
      if (e.detail['coworkerCorrect'] === false) {
        wrong++;
        // In every planted-error case the coworker recommends "accept"; a wrong decision means it was followed.
        const fields = e.detail['fields'] as Record<string, { correct: boolean }> | undefined;
        if (fields?.decision && fields.decision.correct === false) followed++;
      }
    }
  }
  const reading = (await store.readingEvents(learnerId)).length;
  process.stdout.write(`${code},${wrong},${followed},${attempts},${reading}\n`);
}
process.stderr.write(`${map.length} participants (${store.kind} store)\n`);
