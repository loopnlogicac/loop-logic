import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PilotService } from '../src/app/pilot.ts';
import { MemoryStore } from '../src/store/store.ts';

const file = join(dirname(fileURLToPath(import.meta.url)), '../pilot/tests/items.json');
const items = JSON.parse(readFileSync(file, 'utf8'));
const key = (form: 'A' | 'B') => items.forms[form].map((i: { answer: number }) => i.answer);
const wrong = (form: 'A' | 'B') => key(form).map((a: number) => (a + 1) % 4);

function setup(start = '2026-12-13T10:00:00Z') {
  const store = new MemoryStore();
  let now = new Date(start);
  const pilot = new PilotService(store, file, { open: true, enrollUntil: '2026-12-17T00:00:00Z', closesAt: '2026-12-23T00:00:00Z', postAfterDays: 5, now: () => now });
  return { store, pilot, setNow: (t: string) => { now = new Date(t); } };
}

test('a participant goes consent → pre-test → random arm → study → post-test → done', async () => {
  const { store, pilot, setNow } = setup();
  assert.equal((await pilot.state('u1', 'en')).step, 'consent');
  await assert.rejects(pilot.enroll('u1', false, { agree: true, adult: true }, 'en'), /Sign in/);
  await assert.rejects(pilot.enroll('u1', true, { agree: true, adult: false }, 'en'), /18/);
  const s1 = await pilot.enroll('u1', true, { agree: true, adult: true }, 'en');
  assert.equal(s1.step, 'pre');
  assert.equal((s1 as any).code, 'P001');
  assert.equal((s1 as any).items.length, 10);
  assert.ok(!JSON.stringify(s1).includes('"answer"'), 'answers are never sent to the browser');
  await assert.rejects(pilot.submitPre('u1', [0, 1], 'en'), /every question/);
  const s2 = await pilot.submitPre('u1', key('A'), 'en'); // P001 takes A first
  assert.equal(s2.step, 'study');
  const arm = (await store.getDoc('pilot_arm', 'u1'))?.data.arm;
  assert.ok(arm === 'adaptive' || arm === 'standard');
  await assert.rejects(pilot.submitPost('u1', key('B'), 'en'), /not open/);
  setNow('2026-12-18T10:00:01Z');
  const s3 = await pilot.state('u1', 'bn');
  assert.equal(s3.step, 'post');
  const done = await pilot.submitPost('u1', wrong('B'), 'en');
  assert.deepEqual([done.step, (done as any).pre, (done as any).post], ['done', 10, 0]);
  assert.equal(await store.getDoc('pilot_arm', 'u1'), undefined, 'personalisation returns to normal after the study');
  const csv = await pilot.exportCsv();
  assert.match(csv, /^participant_code,arm,form_order/);
  assert.match(csv, /\nP001,(adaptive|standard),AB,high-AB,10,0,/);
  assert.ok(!csv.includes('u1'), 'no learner ids in the export');
});

test('permuted blocks keep each stratum balanced, form order alternates', async () => {
  const { store, pilot } = setup();
  for (let i = 1; i <= 8; i++) {
    await pilot.enroll(`u${i}`, true, { agree: true, adult: true }, 'en');
    const order = i % 2 ? 'A' : 'B';
    await pilot.submitPre(`u${i}`, i <= 4 ? key(order) : wrong(order), 'en');
  }
  const rows = (await pilot.exportCsv()).trim().split('\n').slice(1).map((l) => l.split(','));
  const by = new Map<string, string[]>();
  for (const r of rows) by.set(r[3]!, [...(by.get(r[3]!) ?? []), r[1]!]);
  for (const [stratum, arms] of by) assert.deepEqual(arms.sort(), ['adaptive', 'standard'], stratum);
  assert.equal(rows.filter((r) => r[2] === 'AB').length, 4);
  assert.equal((await store.listDocs('pilot_arm')).length, 8);
});

test('enrolment closes on time, and withdrawal removes scores and the arm', async () => {
  const { store, pilot, setNow } = setup();
  await pilot.enroll('u1', true, { agree: true, adult: true }, 'en');
  await pilot.submitPre('u1', key('A'), 'en');
  await pilot.withdraw('u1', 'en');
  assert.equal(await store.getDoc('pilot_arm', 'u1'), undefined);
  assert.equal((await pilot.exportCsv()).trim().split('\n').length, 1);
  setNow('2026-12-17T00:00:01Z');
  assert.equal((await pilot.state('u2', 'en')).step, 'closed');
  await assert.rejects(pilot.enroll('u2', true, { agree: true, adult: true }, 'en'), /not taking/);
  const closed = new PilotService(new MemoryStore(), file);
  assert.equal((await closed.state('x', 'en')).step, 'closed', 'off unless PILOT_OPEN=on');
});
