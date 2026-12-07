// Practice problems graded by hidden tests, public names and the leaderboard, and contests.
// The sandbox is faked: a "program" here is a JavaScript function body that gets the input text.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { MemoryStore } from '../src/store/store.ts';
import { JudgeService, compareOutput } from '../src/app/judge.ts';
import { ContestService } from '../src/app/contests.ts';
import { loadBuiltInProblems, testFile } from '../src/content/problems.ts';
import type { RunBackend } from '../src/app/runner.ts';

const kit = join(import.meta.dirname, '..', 'content-kit');
const BOSS = 'boss@example.com';

function fakeSandbox() {
  const calls: { stdin: string; maxOutput?: number }[] = [];
  const backend: RunBackend = {
    name: 'fake',
    async run(_lang, code, stdin, _signal, opts) {
      calls.push({ stdin, maxOutput: opts?.maxOutput });
      const base = { stderr: '', compileOutput: '', exitCode: 0, timeMs: 12, memoryKb: 1000 };
      if (code.includes('SYNTAX')) return { ...base, status: 'compile_error', stdout: '', compileOutput: 'main.cpp:1: error: expected ;' };
      if (code.includes('LOOP')) return { ...base, status: 'timeout', stdout: '' };
      if (code.includes('CRASH')) return { ...base, status: 'runtime_error', stdout: '1\n', stderr: 'Segmentation fault', exitCode: 139 };
      return { ...base, status: 'ok', stdout: String(new Function('input', code)(stdin)) };
    },
  };
  return { backend, calls };
}

// "Programs" for taka-total (a + b per case).
const SUM = "const [, ...l] = input.trim().split('\\n'); return l.map((x) => x.split(' ').map(BigInt).reduce((a, b) => a + b)).join('\\n');";
const SUM_INT32 = "const [, ...l] = input.trim().split('\\n'); return l.map((x) => x.split(' ').map(Number).reduce((a, b) => (a + b) | 0)).join('\\n');";

async function setup() {
  const store = new MemoryStore();
  let clock = Date.parse('2026-12-07T10:00:00Z');
  const now = () => new Date(clock);
  const tick = (ms: number) => { clock += ms; };
  const { backend, calls } = fakeSandbox();
  const audit: string[] = [];
  const judge = new JudgeService(store, backend, loadBuiltInProblems(kit), { now, perHour: 30, perDay: 100, siteDaily: 1000, audit: async (_a, action, target) => { audit.push(`${action}:${target}`); } });
  const contests = new ContestService(store, judge, { now });
  await judge.init();
  await contests.init();
  return { store, judge, contests, calls, tick, now, audit };
}

test('output is compared line by line, forgiving spacing, and the first wrong case is named', () => {
  const cases = [{ in: '1 2', out: '3' }, { in: '2 2', out: '4' }, { in: '5 5', out: '10' }];
  assert.equal(compareOutput('3\n4\n10\n', cases).ok, true);
  assert.equal(compareOutput('3  \r\n 4\n10', cases).ok, true);
  assert.equal(compareOutput('3 4 10', cases).ok, true, 'same words on fewer lines is accepted');
  assert.deepEqual(compareOutput('3\n5\n10', cases), { ok: false, passed: 1, failed: 2, got: '5', extra: false });
  assert.equal(compareOutput('3\n4', cases).failed, 3);
  assert.equal(compareOutput('3\n4\n10\n11', cases).extra, true);
});

test('the built-in problem set loads with statements in both languages and hidden tests', () => {
  const all = loadBuiltInProblems(kit);
  assert.equal(all.length, 24);
  for (const p of all) {
    assert.ok(p.title.en && p.title.bn && p.statement.en && p.statement.bn && p.input.bn && p.output.bn, p.id);
    assert.ok(p.sample.length >= 1 && p.tests.length >= 20, p.id);
    assert.ok(testFile(p.tests).length <= 300_000, p.id);
    assert.ok(p.tests.every((c) => c.out && !c.out.includes('\n')), `${p.id}: one answer line per case`);
  }
  assert.deepEqual([...new Set(all.map((p) => p.level))], ['cc2', 'cc3', 'cc4']);
});

test('a student runs the samples, gets a wrong answer with the failing case, then solves it once', async () => {
  const { judge, calls } = await setup();
  const list = await judge.list('s-1', true, 'en');
  assert.equal(list.problems.length, 24);
  assert.equal(list.problems[0]!.id, 'taka-total');
  const view = await judge.problem('taka-total', 's-1', true, 'bn');
  assert.equal(view.title, 'মোট কত টাকা');
  assert.equal('tests' in view && typeof view.tests, 'number', 'hidden cases are never sent, only how many there are');
  await assert.rejects(judge.run('taka-total', 'anon', false, { language: 'python', code: SUM }), /Sign in/);
  await assert.rejects(judge.run('taka-total', 's-1', true, { language: 'ruby', code: SUM }), /Choose a language/);
  const run = await judge.run('taka-total', 's-1', true, { language: 'python', code: SUM });
  assert.equal(run.verdict, 'accepted');
  assert.deepEqual(run.cases.map((c) => c.got), ['12', '12', '4000000000']);
  // An int overflow passes the small samples but fails a hidden case, and that case is shown.
  const wrong = await judge.submit('taka-total', 's-1', true, { language: 'cpp', code: SUM_INT32 });
  assert.equal(wrong.verdict, 'wrong_answer');
  assert.ok(wrong.failed! >= 1);
  assert.ok(BigInt(wrong.case!.expected) > 2147483647n, 'the failing case is one that overflows an int');
  assert.equal(calls.at(-1)!.maxOutput, 400_000, 'grading keeps long outputs');
  assert.ok(calls.at(-1)!.stdin.startsWith('86\n'), 'the whole hidden file goes in one run');
  const ok = await judge.submit('taka-total', 's-1', true, { language: 'python', code: SUM });
  assert.equal(ok.verdict, 'accepted');
  assert.equal(ok.points, 10);
  assert.equal(ok.firstSolve, true);
  // The same code again is answered from memory, and earns nothing new.
  const before = calls.length;
  const again = await judge.submit('taka-total', 's-1', true, { language: 'python', code: SUM });
  assert.equal(calls.length, before);
  assert.equal(again.points, 0);
  assert.equal((await judge.list('s-1', true, 'en')).problems[0]!.mine, 'solved');
  assert.equal((await judge.list('s-1', true, 'en')).me!.points, 10);
  const subs = await judge.mySubmissions('s-1', true);
  assert.deepEqual(subs.submissions.map((s) => s.verdict), ['accepted', 'accepted', 'wrong_answer']);
  assert.equal((await judge.submissionCode('s-1', subs.submissions[2]!.id)).code, SUM_INT32);
  await assert.rejects(judge.submissionCode('s-2', subs.submissions[2]!.id), /No such submission/);
});

test('compile errors, time limits and crashes get their own verdicts', async () => {
  const { judge } = await setup();
  const c = await judge.submit('even-or-odd', 's-1', true, { language: 'cpp', code: 'SYNTAX' });
  assert.equal(c.verdict, 'compile_error');
  assert.match(c.compileOutput, /expected ;/);
  assert.equal((await judge.submit('even-or-odd', 's-1', true, { language: 'cpp', code: 'LOOP' })).verdict, 'time_limit');
  const crash = await judge.submit('even-or-odd', 's-1', true, { language: 'cpp', code: 'CRASH' });
  assert.equal(crash.verdict, 'runtime_error');
  assert.match(crash.stderr, /Segmentation/);
});

test('runs and submissions are limited per student per hour', async () => {
  const { store } = await setup();
  const { backend } = fakeSandbox();
  const judge = new JudgeService(store, backend, loadBuiltInProblems(kit), { perHour: 2, perDay: 10 });
  await judge.submit('taka-total', 's-1', true, { language: 'python', code: SUM + '//1' });
  await judge.submit('taka-total', 's-1', true, { language: 'python', code: SUM + '//2' });
  await assert.rejects(judge.submit('taka-total', 's-1', true, { language: 'python', code: SUM + '//3' }), /2 times an hour/);
  // Identical code is answered from memory and does not count.
  assert.equal((await judge.submit('taka-total', 's-1', true, { language: 'python', code: SUM + '//2' })).verdict, 'accepted');
  const off = new JudgeService(store, null, loadBuiltInProblems(kit));
  await assert.rejects(off.submit('taka-total', 's-1', true, { language: 'python', code: SUM }), /not switched on/);
});

test('public names are checked, and only students with one appear on the leaderboard', async () => {
  const { judge, tick } = await setup();
  await assert.rejects(judge.setHandle('s-1', true, { handle: 'ab' }), /3–20/);
  await assert.rejects(judge.setHandle('s-1', true, { handle: 'admin' }), /another name/);
  await assert.rejects(judge.setHandle('s-1', true, { handle: 'rafi01712345678' }), /phone number/);
  await judge.setHandle('s-1', true, { handle: 'Rafi_CP' });
  await assert.rejects(judge.setHandle('s-2', true, { handle: 'rafi_cp' }), /taken/);
  await assert.rejects(judge.setHandle('s-1', true, { handle: 'RafiNew' }), /once a week/);
  for (const [who, ids] of [['s-1', ['taka-total', 'even-or-odd']], ['s-2', ['taka-total']], ['s-3', ['taka-total', 'even-or-odd', 'exam-grade']]] as const) {
    for (const id of ids) {
      const p = judge.find(id)!;
      const answers = JSON.stringify(p.tests.map((c) => c.out).join('\n'));
      await judge.submit(id, who, true, { language: 'python', code: `return ${answers}; // ${who}` });
    }
  }
  await judge.setHandle('s-2', true, { handle: 'Nusrat' });
  let lb = await judge.leaderboard('s-1', { period: 'month' });
  assert.deepEqual(lb.rows.map((r) => [r.handle, r.points]), [['Rafi_CP', 20], ['Nusrat', 10]], 's-3 has no public name, so is not listed');
  assert.equal(lb.me!.rank, 1);
  await judge.setHandle('s-2', true, { handle: 'Nusrat', hidden: true });
  lb = await judge.leaderboard('s-1', { period: 'month' });
  assert.equal(lb.rows.length, 1, 'a student can hide from the leaderboard');
  tick(40 * 86_400_000);
  assert.equal((await judge.leaderboard('s-1', { period: 'month' })).rows.length, 0, 'a new month starts at zero');
  assert.equal((await judge.leaderboard('s-1', { period: 'all' })).rows[0]!.points, 20);
  assert.equal((await judge.leaderboard('s-1', { period: 'all', level: 'cc3' })).rows.length, 0);
  await judge.setHandle('s-1', true, { handle: 'RafiNew' });
  assert.equal(judge.handleOf('s-1'), 'RafiNew');
  await judge.clearHandle(BOSS, 'rafinew');
  assert.equal(judge.handleOf('s-1'), null);
});

test('admins add problems; answers can come from a reference solution run in the sandbox', async () => {
  const { judge, audit } = await setup();
  const base = {
    title: { en: 'Double it' }, statement: { en: 'Print 2n.' }, input: { en: 'T, then n per case.' }, output: { en: '2n' }, level: 'open', difficulty: 'easy',
    sampleInputs: '3\n---\n5', testInputs: '1\n---\n2\n---\n-4\n---\n0',
  };
  await assert.rejects(judge.saveProblem(BOSS, { ...base, sampleAnswers: '6', testAnswers: '2\n4' }), /2 cases but 1 answer|cases but/);
  await assert.rejects(judge.saveProblem(BOSS, { ...base, testInputs: '1\n---\n2' }), /at least 3 hidden/);
  const ref = "const [, ...l] = input.trim().split('\\n'); return l.map((x) => 2 * Number(x)).join('\\n');";
  const p = await judge.saveProblem(BOSS, { ...base, reference: { language: 'python', code: ref }, published: false });
  assert.deepEqual(p.tests.map((c) => c.out), ['2', '4', '-8', '0']);
  assert.deepEqual(p.sample.map((c) => c.out), ['6', '10']);
  assert.equal((await judge.list('s-1', true, 'en')).problems.some((x) => x.id === p.id), false, 'a draft is not listed');
  await judge.saveProblem(BOSS, { ...base, sampleAnswers: '6\n10', testAnswers: '2\n4\n-8\n0', published: true }, p.id);
  assert.equal((await judge.list('s-1', true, 'en')).problems.some((x) => x.id === p.id), true);
  await judge.setBuiltInHidden(BOSS, 'palindrome', true);
  assert.equal((await judge.list('s-1', true, 'en')).problems.some((x) => x.id === 'palindrome'), false);
  assert.deepEqual(audit, [`problem.create:${p.id}`, `problem.update:${p.id}`, 'problem.hide:palindrome']);
});

test('a contest: problems appear at the start, standings use points and penalty, and contest problems join practice after', async () => {
  const { judge, contests, tick } = await setup();
  const secret = await judge.saveProblem(BOSS, {
    title: { en: 'Triple it' }, statement: { en: 'Print 3n.' }, input: { en: 'T, then n.' }, output: { en: '3n' }, difficulty: 'medium',
    sampleInputs: '1', sampleAnswers: '3', testInputs: '1\n---\n2\n---\n3', testAnswers: '3\n6\n9', contestOnly: true, published: true,
  });
  assert.equal((await judge.list('s-1', true, 'en')).problems.some((x) => x.id === secret.id), false, 'contest-only: hidden before');
  await assert.rejects(judge.problem(secret.id, 's-1', true, 'en'), /No such problem/);
  const start = new Date(Date.parse('2026-12-07T10:00:00Z') + 60 * 60_000).toISOString();
  await assert.rejects(contests.save(BOSS, { title: { en: 'December Monthly' }, start, minutes: 120, problems: ['nope'] }), /Unknown problems/);
  const c = await contests.save(BOSS, { title: { en: 'December Monthly' }, start, minutes: 120, problems: ['taka-total', secret.id], published: true });
  assert.equal(c.state, 'upcoming');
  assert.equal((await contests.view(c.id, 's-1', 'en')).problems.length, 0, 'no problems before the start');
  await judge.setHandle('s-1', true, { handle: 'Rafi' });
  await judge.setHandle('s-2', true, { handle: 'Mitu' });
  await assert.rejects(judge.submit('taka-total', 's-1', true, { language: 'python', code: SUM, contest: c.id }), /not started/);
  tick(60 * 60_000 + 5 * 60_000); // 5 minutes into the contest
  await assert.rejects(judge.submit('taka-total', 's-3', true, { language: 'python', code: SUM, contest: c.id }), /public name/);
  const triple = "const [, ...l] = input.trim().split('\\n'); return l.map((x) => 3 * Number(x)).join('\\n');";
  // Rafi: a wrong try, then accepted at minute 15 (one 10-minute penalty); a compile error costs nothing.
  const w = await judge.submit(secret.id, 's-1', true, { language: 'python', code: 'return "0\\n0\\n0"', contest: c.id });
  assert.equal(w.verdict, 'wrong_answer');
  assert.equal(w.case, null, 'a contest never shows the hidden case');
  await judge.submit(secret.id, 's-1', true, { language: 'cpp', code: 'SYNTAX', contest: c.id });
  tick(10 * 60_000);
  await judge.submit(secret.id, 's-1', true, { language: 'python', code: triple, contest: c.id });
  // Mitu solves both problems later.
  tick(20 * 60_000);
  await judge.submit('taka-total', 's-2', true, { language: 'python', code: SUM + ' ', contest: c.id });
  await judge.submit(secret.id, 's-2', true, { language: 'python', code: triple + ' ', contest: c.id });
  const v = await contests.view(c.id, 's-1', 'en');
  assert.equal(v.state, 'running');
  assert.deepEqual(v.problems.map((p) => [p.letter, p.solved]), [['A', false], ['B', true]]);
  assert.deepEqual(v.standings!.rows.map((r) => [r.rank, r.handle, r.score, r.penalty]), [[1, 'Mitu', 30, 70], [2, 'Rafi', 20, 25]]);
  assert.equal(v.standings!.me!.handle, 'Rafi');
  // During the contest its problem has no hint and is still out of practice.
  assert.equal((await judge.problem(secret.id, 's-1', true, 'en', c.id)).contest, c.id);
  assert.equal((await judge.list('s-1', true, 'en')).problems.some((x) => x.id === secret.id), false);
  tick(2 * 60 * 60_000);
  await assert.rejects(judge.submit('taka-total', 's-1', true, { language: 'python', code: SUM + '  ', contest: c.id }), /contest is over/);
  assert.equal((await judge.list('s-1', true, 'en')).problems.some((x) => x.id === secret.id), true, 'released to practice after the contest');
  assert.equal((await contests.list('en')).past[0]!.id, c.id);
});
