// Exports every graded answer as one row per observation, for fitting BKT parameters.
//
//   SUPABASE_URL=… SUPABASE_SECRET_KEY=… node scripts/export-observations.ts > data/observations.csv
//
// Columns (pyBKT's defaults): order_id, user_id, skill_name, correct, source.
// user_id is a salted hash, never the raw learner id or an email. Read-only: nothing is written
// to the database. Run it against production only with the data owner's approval.

import { createHash, randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { MemoryStore, type Store } from '../src/store/store.ts';
import { SupabaseStore } from '../src/store/supabase.ts';
import { getLesson } from '../src/content/lessons.ts';
import { observations } from '../src/learner/knowledge.ts';

const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const store: Store = process.env.SUPABASE_URL && key ? new SupabaseStore(process.env.SUPABASE_URL, key) : new MemoryStore();
const salt = process.env.EXPORT_SALT || randomBytes(16).toString('hex');
const anon = (id: string) => createHash('sha256').update(salt + id).digest('hex').slice(0, 12);

const events = await store.readingEvents();
const byLearner = new Map<string, typeof events>();
for (const e of events) byLearner.set(e.learnerId, [...(byLearner.get(e.learnerId) ?? []), e]);
const map = {
  blockConcepts: (lessonId: string, blockId: string) => getLesson(lessonId)?.blocks.find((b) => b.id === blockId)?.concepts ?? [],
  labConcepts: (lessonId: string) => [...new Set(getLesson(lessonId)?.blocks.flatMap((b) => b.concepts) ?? [])],
};
let order = 0;
process.stdout.write('order_id,user_id,skill_name,correct,source\n');
for (const [learner, evs] of byLearner) {
  for (const o of observations(evs, map)) process.stdout.write(`${++order},${anon(learner)},${o.concept},${o.correct ? 1 : 0},${o.source}\n`);
}
process.stderr.write(`${order} observations from ${byLearner.size} learners (${store.kind} store)${join('', '')}\n`);
