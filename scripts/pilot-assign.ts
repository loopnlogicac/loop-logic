// Pilot study: records each participant's arm so the "standard" arm runs without personalisation.
//
//   SUPABASE_URL=… SUPABASE_SECRET_KEY=… node scripts/pilot-assign.ts assignments.csv [--dry-run]
//   assignments.csv: learner_id, arm   (arm = adaptive | standard; from pilot/randomize.py + the private code map)
//
// Writes one ll_docs row per learner (kind "pilot_arm"). This WRITES to the database: run it
// with --dry-run first, and against production only with the data owner's approval.
// Remove the rows after the pilot (delete kind = 'pilot_arm') so everyone gets the normal site.

import { readFileSync } from 'node:fs';
import { SupabaseStore } from '../src/store/supabase.ts';

const file = process.argv[2];
const dry = process.argv.includes('--dry-run');
if (!file) { console.error('usage: node scripts/pilot-assign.ts assignments.csv [--dry-run]'); process.exit(1); }
const [head, ...lines] = readFileSync(file, 'utf8').trim().split(/\r?\n/);
const cols = head!.split(',').map((c) => c.trim());
const li = cols.indexOf('learner_id'), ai = cols.indexOf('arm');
if (li < 0 || ai < 0) { console.error('need columns learner_id and arm'); process.exit(1); }
const rows = lines.map((l) => l.split(',').map((c) => c.trim())).map((c) => ({ learnerId: c[li]!, arm: c[ai]! }));
const bad = rows.filter((r) => !r.learnerId || (r.arm !== 'adaptive' && r.arm !== 'standard'));
if (bad.length) { console.error(`${bad.length} rows have no learner_id or an arm other than adaptive/standard`); process.exit(1); }
console.log(`${rows.length} learners: ${rows.filter((r) => r.arm === 'adaptive').length} adaptive, ${rows.filter((r) => r.arm === 'standard').length} standard`);
if (dry) process.exit(0);
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!process.env.SUPABASE_URL || !key) { console.error('set SUPABASE_URL and SUPABASE_SECRET_KEY'); process.exit(1); }
const db = new SupabaseStore(process.env.SUPABASE_URL, key);
const at = new Date().toISOString();
for (const r of rows) await db.putDoc({ kind: 'pilot_arm', id: r.learnerId, data: { arm: r.arm, assignedAt: at }, updatedAt: at });
console.log('done');
