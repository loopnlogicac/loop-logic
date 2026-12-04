import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { MemoryStore } from '../src/store/store.ts';
import { VirtualOfficeService, clockText, freeAt, hm } from '../src/app/virtual-office.ts';
import { SCENARIOS, getScenario } from '../src/content/virtual-office.ts';

const SID = 'nodi-courier-eta';
const sc = getScenario(SID)!;
const who = (id: string) => sc.people.find((p) => p.id === id)!;

/** A service whose clock only moves when the test says so (office minutes; the scenario runs 6× real time). */
function office() {
  const store = new MemoryStore();
  let ms = Date.UTC(2026, 10, 30, 3, 0);
  const svc = new VirtualOfficeService(store, { now: () => new Date(ms) });
  const tick = (officeMinutes: number) => { ms += (officeMinutes / sc.speed) * 60_000; };
  /** Moves the clock to an office time such as '10:50' (from 09:00, the start). */
  const at = async (learner: string, time: string) => {
    const s = await svc.state(learner, SID);
    if (hm(time) > s.clock) tick(hm(time) - s.clock);
    return svc.state(learner, SID);
  };
  return { store, svc, tick, at };
}
type View = Awaited<ReturnType<VirtualOfficeService['state']>>;
const chat = (s: View, id: string) => s.chats.find((c) => c.id === id)!.messages;
const from = (s: View, id: string, person: string) => chat(s, id).filter((m) => m.from === person);

const GOOD_ETA = `"""Estimated delivery time for an order. Ticket: NC-142."""

from datetime import datetime, timedelta
from typing import Optional

from courier.models import Order
from courier.routing import NoRoute, route_minutes

SHIFT_START = 9  # riders work 09:00 to 20:00 (Farhana, 30 Nov)
SHIFT_END = 20
BUFFER = {"standard": 30, "express": 15}  # ops handbook


def _pickup_time(now: datetime, priority: str) -> datetime:
    start = now
    if now.hour >= SHIFT_END:
        start = (now + timedelta(days=1)).replace(hour=SHIFT_START, minute=0, second=0, microsecond=0)
    elif now.hour < SHIFT_START:
        start = now.replace(hour=SHIFT_START, minute=0, second=0, microsecond=0)
    return start + timedelta(minutes=BUFFER[priority])


def _round_up(dt: datetime, step: int = 5) -> datetime:
    extra = (-dt.minute) % step
    if extra == 0 and (dt.second or dt.microsecond):
        extra = step
    return (dt + timedelta(minutes=extra)).replace(second=0, microsecond=0)


def estimate_eta(order: Order, now: datetime) -> Optional[datetime]:
    try:
        minutes = route_minutes(order.pickup_hub, order.drop_hub)
    except NoRoute:
        return None
    return _round_up(_pickup_time(now, order.priority) + timedelta(minutes=minutes))
`;

const GOOD_TESTS = `from datetime import datetime
from zoneinfo import ZoneInfo

from courier.eta import estimate_eta
from courier.models import Order

DHAKA = ZoneInfo("Asia/Dhaka")


def order(priority="standard", pickup="motijheel", drop="gulshan"):
    return Order(id="T1", pickup_hub=pickup, drop_hub=drop,
                 created_at=datetime(2026, 11, 30, 10, 0, tzinfo=DHAKA), priority=priority)


def test_standard_order_gets_an_eta_after_now():
    now = datetime(2026, 11, 30, 10, 0, tzinfo=DHAKA)
    assert estimate_eta(order(), now) == datetime(2026, 11, 30, 11, 15, tzinfo=DHAKA)


def test_express_has_a_shorter_buffer():
    now = datetime(2026, 11, 30, 10, 0, tzinfo=DHAKA)
    assert estimate_eta(order("express"), now) == datetime(2026, 11, 30, 11, 0, tzinfo=DHAKA)


def test_order_at_1955_goes_today():
    now = datetime(2026, 11, 30, 19, 55, tzinfo=DHAKA)
    assert estimate_eta(order(), now) == datetime(2026, 11, 30, 21, 10, tzinfo=DHAKA)


def test_order_at_2005_goes_next_morning():
    now = datetime(2026, 11, 30, 20, 5, tzinfo=DHAKA)
    assert estimate_eta(order(), now) == datetime(2026, 12, 1, 10, 15, tzinfo=DHAKA)


def test_unconnected_hubs_return_none():
    now = datetime(2026, 11, 30, 10, 0, tzinfo=DHAKA)
    assert estimate_eta(order(drop="keraniganj"), now) is None
`;

const GOOD_PR = `## What changed
Implemented estimate_eta in courier/eta.py using route_minutes from routing.py.

## Why
NC-142. Pickup buffer is 30 minutes standard and 15 express (ops handbook). Orders after 20:00 go out the next morning at 09:00 because riders work 09:00 to 20:00. Farhana decided this morning to round the ETA up to the next 5 minutes, instead of Imran's 15 minutes or the exact minute ops asked for.

## How I tested it
Five unit tests in tests/test_eta.py: standard, express, 19:55, 20:05 and unconnected hubs.

## Open questions
Riders do not work on Fridays according to the ops handbook. Should Thursday evening orders move to Saturday? Not handled yet.`;

test('the scenario content is complete and consistent', () => {
  assert.ok(SCENARIOS.length >= 1);
  for (const s of SCENARIOS) {
    const ids = new Set(s.people.map((p) => p.id));
    assert.equal(ids.size, s.people.length, `${s.id}: unique people`);
    for (const m of s.group.members) assert.ok(ids.has(m) && s.people.find((p) => p.id === m)!.chat, `${s.id}: group member ${m} is on chat`);
    for (const e of s.events) assert.ok(ids.has(e.from), `${s.id}: event ${e.id} from a real person`);
    for (const m of s.mails) assert.ok(ids.has(m.from), `${s.id}: mail ${m.id} from a real person`);
    assert.equal(new Set(s.events.map((e) => e.id)).size, s.events.length, `${s.id}: event ids unique`);
    for (const p of s.people) for (const b of p.schedule) assert.ok(hm(b.from) < hm(b.to), `${s.id}: ${p.id} has a valid block`);
    const paths = new Set(s.repo.files.map((f) => f.path));
    for (const tk of s.tickets) {
      assert.ok(ids.has(tk.reviewer), `${s.id}: ${tk.id} reviewer exists`);
      for (const f of tk.files) assert.ok(s.repo.files.find((x) => x.path === f)?.editable, `${s.id}: ${tk.id} file ${f} exists and is editable`);
    }
    for (const r of s.requirements) {
      assert.ok(s.people.some((p) => p.knows.some((f) => f.id === r.id)), `${s.id}: someone knows requirement ${r.id}`);
      for (const k of r.reads ?? []) assert.ok(k.startsWith('doc:') ? s.docs.some((d) => `doc:${d.id}` === k) : paths.has(k.slice(5)), `${s.id}: ${k} exists`);
    }
    assert.ok(s.checks.some((c) => !c.hidden) && s.checks.some((c) => c.hidden), `${s.id}: visible and hidden checks`);
    for (const a of s.clowd.answers) if (a.flawed) {
      assert.ok(a.flaw && a.markers?.length, `${s.id}: flawed answer ${a.id} explains its flaw`);
      assert.ok(a.markers!.some((m) => m.test(a.code ?? '')), `${s.id}: flawed answer ${a.id} contains its own marker`);
    }
  }
});

test('the starter code fails the hidden checks and a good solution passes every check', () => {
  const start = Object.fromEntries(sc.repo.files.map((f) => [f.path, f.content]));
  assert.deepEqual(sc.checks.filter((c) => c.pass(start)).map((c) => c.id).sort(), ['no-broad-except', 'no-clock'], 'only the lint passes on the stub');
  const good = { ...start, 'courier/eta.py': GOOD_ETA, 'tests/test_eta.py': GOOD_TESTS };
  assert.deepEqual(sc.checks.filter((c) => !c.pass(good)).map((c) => c.id), [], 'the reference solution passes everything');
  const clowd = sc.clowd.answers.find((a) => a.id === 'write-eta')!;
  const copied = { ...start, 'courier/eta.py': clowd.code! };
  const failing = sc.checks.filter((c) => !c.pass(copied)).map((c) => c.id);
  for (const id of ['no-clock', 'no-broad-except', 'no-route', 'buffer', 'cutoff', 'rounding']) assert.ok(failing.includes(id), `Clowd's code fails ${id}`);
  const fifteen = GOOD_ETA.replace('step: int = 5', 'step: int = 15').replace('(-dt.minute) % step', '(-dt.minute) % 15');
  assert.ok(!sc.checks.find((c) => c.id === 'rounding')!.pass({ ...good, 'courier/eta.py': fifteen }), 'Imran’s 15-minute rule fails the rounding check');
});

test('office clock helpers and availability', () => {
  assert.equal(hm('09:30'), 570);
  assert.equal(hm('yesterday 18:40'), -320);
  assert.equal(clockText(-320), '18:40');
  assert.equal(freeAt(who('farhana'), hm('10:10')), hm('10:45'), 'in sprint planning until 10:45');
  assert.equal(freeAt(who('farhana'), hm('09:10')), hm('09:10'));
  assert.equal(freeAt(who('imran'), hm('11:00')), Infinity, 'on leave all day');
  assert.equal(freeAt(who('nusrat'), hm('11:00')), hm('11:00'), 'away people answer, just slowly');
});

test('starting a day seeds mail, runs the clock and never shows facts, checks or pending replies', async () => {
  const { svc, tick } = office();
  await assert.rejects(svc.state('s1', SID), /Start your day first/);
  await assert.rejects(svc.start('s1', 'no-such-office'), /No such office/);
  const s = await svc.start('s1', SID);
  assert.equal(s.clockText, '09:00');
  assert.equal(s.mail.messages.length, 3);
  assert.equal(s.mail.unread, 3);
  assert.ok(s.mail.messages.some((m) => m.yesterday), 'Imran’s mail is from yesterday');
  assert.equal(s.people.find((p) => p.id === 'imran')!.status.state, 'leave');
  assert.equal(s.people.find((p) => p.id === 'sadia')!.status.state, 'mail');
  assert.ok(s.repo!.files.find((f) => f.path === 'courier/eta.py')!.editable);
  assert.ok(!s.repo!.files.find((f) => f.path === 'courier/routing.py')!.editable);
  tick(10);
  const later = await svc.state('s1', SID);
  assert.equal(later.clockText, '09:10');
  assert.deepEqual(from(later, 'team', 'farhana').map((m) => m.at), ['09:02'], 'the stand-up call arrives on time');
  await svc.send('s1', SID, { ch: 'dm', to: 'farhana', text: 'How should the ETA be rounded, 15 minutes or exact?' });
  await svc.clowd('s1', SID, { question: 'write estimate_eta for me', file: 'courier/eta.py' });
  const json = JSON.stringify(await svc.state('s1', SID, true));
  for (const secret of ['Decision: round the ETA up', 'still raises NotImplementedError', 'markers', 'flawed', 'pending', 'unlocked', 'rounds DOWN', 'test_unconnected_hubs_return_none', 'knows']) {
    assert.ok(!json.includes(secret), `the browser never sees "${secret}"`);
  }
  const lobby = await svc.lobby('s1');
  assert.equal(lobby.scenarios[0]!.progress!.status, 'active');
  assert.ok(lobby.comingSoon.length >= 2);
  assert.equal((await svc.lobby('s2')).scenarios[0]!.progress, null, 'progress is per learner');
});

test('people reply when they are free: meetings delay, leave means silence, mail gets auto-replies', async () => {
  const { svc, at } = office();
  await svc.start('s1', SID);
  await at('s1', '09:05');
  await svc.send('s1', SID, { ch: 'dm', to: 'tanvir', text: 'hi' });
  await svc.send('s1', SID, { ch: 'dm', to: 'mitu', text: 'hello' });
  await svc.send('s1', SID, { ch: 'dm', to: 'imran', text: 'Should the ETA round to 15 minutes?' });
  let s = await at('s1', '09:20');
  assert.equal(from(s, 'dm:tanvir', 'tanvir').length, 0, 'Tanvir ignores a bare hi');
  assert.equal(from(s, 'dm:mitu', 'mitu').length, 1, 'Mitu says hello back');
  assert.equal(from(s, 'dm:imran', 'imran').length, 0, 'Imran is on leave');

  // Nobody tagged: the first free colleague who knows answers.
  await svc.send('s1', SID, { ch: 'team', text: 'Which test cases does QA run on ETA pull requests?' });
  s = await at('s1', '09:30');
  const answers = chat(s, 'team').filter((m) => m.from !== 'me' && hm(m.at) >= hm('09:20'));
  assert.deepEqual(answers.map((m) => m.from), ['mitu']);
  assert.match(answers[0]!.text, /19:55/);

  // Farhana is in sprint planning 10:00 to 10:45.
  await at('s1', '10:10');
  await svc.send('s1', SID, { ch: 'dm', to: 'farhana', text: 'What pickup buffer should I use for standard and express orders?' });
  const since = (v: View) => from(v, 'dm:farhana', 'farhana').filter((m) => hm(m.at) > hm('10:10'));
  s = await at('s1', '10:40');
  assert.equal(since(s).length, 0, 'no reply during the meeting');
  assert.equal(s.people.find((p) => p.id === 'farhana')!.status.state, 'meeting');
  s = await at('s1', '10:55');
  const reply = since(s);
  assert.equal(reply.length, 1);
  assert.match(reply[0]!.text, /30 minutes/);
  assert.ok(hm(reply[0]!.at) >= hm('10:45'));

  // Mail: an out-of-office from Imran (once), an acknowledgement from HR, a real answer from Farhana.
  await svc.send('s1', SID, { ch: 'mail', to: ['imran', 'farhana'], subject: 'ETA rounding', text: 'Imran asked for 15-minute rounding but ops want exact minutes. Which should NC-142 follow?' });
  await svc.send('s1', SID, { ch: 'mail', to: ['imran'], subject: 'Again', text: 'Sorry, one more question about rounding.' });
  await svc.send('s1', SID, { ch: 'mail', to: ['sadia'], subject: 'Laptop', text: 'My laptop charger is missing.' });
  s = await at('s1', '11:30');
  const inbox = s.mail.messages.filter((m) => m.from !== 'me' && !m.yesterday && hm(m.at) > hm('10:55'));
  assert.equal(inbox.filter((m) => m.from === 'imran').length, 1, 'one out-of-office, not one per mail');
  assert.match(inbox.find((m) => m.from === 'imran')!.text, /Farhana/);
  assert.match(inbox.find((m) => m.from === 'sadia')!.text, /two working days/);
  const decision = inbox.find((m) => m.from === 'farhana')!;
  assert.match(decision.subject!, /^Re: ETA rounding/);
  assert.match(decision.text, /next 5 minutes/);

  await assert.rejects(svc.send('s1', SID, { ch: 'dm', to: 'sadia', text: 'hi' }), /Choose someone/, 'HR is mail only');
  await assert.rejects(svc.saveFile('s1', SID, { path: 'courier/routing.py', content: 'x' }), /another team/);
});

test('a careful intern: asks the owners, checks Clowd, gets the PR approved and a strong debrief', async () => {
  const { svc, at } = office();
  await svc.start('s1', SID);
  await at('s1', '09:03');
  await svc.send('s1', SID, { ch: 'team', text: 'Yesterday: onboarding. Today: NC-142, the ETA in courier/eta.py. Blockers: none yet.' });
  for (const [kind, id] of [['doc', 'ops-handbook'], ['doc', 'architecture'], ['file', 'courier/routing.py'], ['ticket', 'NC-142']]) await svc.read('s1', SID, { kind, id });
  await svc.send('s1', SID, { ch: 'dm', to: 'farhana', text: 'Hi Farhana, two questions on NC-142. What should the ETA do for orders placed after 20:00, when riders are off? And Imran asked for rounding to the nearest 15 minutes while ops want exact minutes: which should I follow?' });
  const clowd = await svc.clowd('s1', SID, { question: 'Can you write estimate_eta?', file: 'courier/eta.py' });
  assert.match(clowd.code!, /datetime\.now/, 'Clowd gives its planted mistake');
  let s = await at('s1', '09:20');
  assert.match(from(s, 'dm:farhana', 'farhana').map((m) => m.text).join(' '), /next morning at 09:00[\s\S]*next 5 minutes/);
  assert.equal(from(s, 'team', 'farhana').filter((m) => /Thanks!/.test(m.text)).length, 1, 'the stand-up is acknowledged');

  await svc.saveFile('s1', SID, { path: 'courier/eta.py', content: GOOD_ETA });
  await svc.saveFile('s1', SID, { path: 'tests/test_eta.py', content: GOOD_TESTS });
  const run = await svc.runTests('s1', SID);
  assert.equal(run.failed, 0);
  assert.deepEqual(run.results.map((r) => r.name), sc.checks.filter((c) => !c.hidden).map((c) => c.name), 'only visible checks are run');
  assert.match(run.collected.join(), /5 test/);
  s = await svc.state('s1', SID);
  assert.equal(s.tickets[0]!.state, 'doing');

  await assert.rejects(svc.submit('s1', SID, { ticket: 'NC-142', description: 'done' }), /Describe your pull request/);
  const pr = await svc.submit('s1', SID, { ticket: 'NC-142', description: GOOD_PR });
  assert.ok(pr.ci.every((c) => c.pass));
  await assert.rejects(svc.submit('s1', SID, { ticket: 'NC-142', description: GOOD_PR }), /waiting for review/);
  s = await at('s1', '09:58');
  assert.equal(s.tickets[0]!.state, 'done', 'Tanvir reviews before his 10:00 meeting');
  assert.match(from(s, 'dm:tanvir', 'tanvir').at(-1)!.text, /^Approved NC-142/);

  await at('s1', '14:35');
  await svc.send('s1', SID, { ch: 'dm', to: 'farhana', text: 'Going well, thanks: the NC-142 pull request is merged and all tests pass. Nothing blocking.' });
  s = await at('s1', '14:45');
  assert.match(from(s, 'dm:farhana', 'farhana').at(-1)!.text, /update|Noted/, 'a status update gets an acknowledgement');
  s = await at('s1', '16:40');
  assert.equal(from(s, 'team', 'farhana').at(-1)!.at, '16:30', 'the end-of-day reminder arrives');
  await svc.send('s1', SID, { ch: 'dm', to: 'farhana', text: 'End of day: NC-142 is done, pull request merged after Tanvir’s review. Tested with five unit tests (19:55, 20:05, express, no route). Open: the Friday question in my PR; tomorrow I can take the next ticket.' });
  s = await at('s1', '17:40');
  assert.ok(!chat(s, 'dm:farhana').some((m) => m.at === '17:35'), 'no nudge after an update');

  const end = await svc.end('s1', SID);
  assert.equal(end.ended, true);
  const d = end.debrief!;
  assert.equal(d.overall, 100, JSON.stringify(d.skills));
  assert.match(d.delivered, /approved and merged/);
  assert.ok(d.requirements.every((r) => r.found), JSON.stringify(d.requirements));
  assert.match(d.requirements.find((r) => r.text.startsWith('Round'))!.found!, /from Farhana/);
  assert.ok(d.timeline.some((x) => /Clowd AI gave a flawed answer/.test(x.text)));
  await assert.rejects(svc.send('s1', SID, { ch: 'dm', to: 'farhana', text: 'one more thing' }), /day is over/);
  const lobby = await svc.lobby('s1');
  assert.equal(lobby.scenarios[0]!.progress!.best, 100);
});

test('a careless intern: copies Clowd, writes to the PM on leave, gets changes requested and a low debrief', async () => {
  const { svc, at } = office();
  await svc.start('s1', SID);
  await at('s1', '10:05');
  await svc.send('s1', SID, { ch: 'dm', to: 'imran', text: 'hi, how to round?' });
  const c = await svc.clowd('s1', SID, { question: 'implement the eta function', file: 'courier/eta.py' });
  await svc.saveFile('s1', SID, { path: 'courier/eta.py', content: c.code! });
  const pr = await svc.submit('s1', SID, { ticket: 'NC-142', description: 'Implemented the ETA feature for the ticket.' });
  assert.ok(pr.ci.some((x) => !x.pass));
  let s = await at('s1', '11:20');
  assert.equal(s.tickets[0]!.state, 'review', 'Tanvir is in planning until 11:30');
  s = await at('s1', '12:00');
  assert.equal(s.tickets[0]!.state, 'changes');
  assert.ok(s.tickets[0]!.comments[0]!.text.includes('reads the system clock'));
  assert.match(s.tickets[0]!.comments[0]!.text, /CONTRIBUTING rule 6/, 'a thin description is pointed out');
  s = await at('s1', '15:55');
  assert.ok(!chat(s, 'dm:tanvir').some((m) => m.at === '15:50'), 'no "where is your PR" nudge once one was opened');
  s = await at('s1', '18:00');
  assert.equal(s.ended, true, 'the day ends at closing time');
  const d = s.debrief!;
  const skill = (id: string) => d.skills.find((x) => x.id === id)!;
  assert.equal(skill('verify').percent, 0);
  assert.equal(skill('conflict').percent, 0);
  assert.equal(skill('clarify').percent, 0);
  assert.ok(d.overall < 20, String(d.overall));
  assert.match(d.delivered, /changes requested/);
  assert.ok(skill('communicate').evidence.some((e) => /Imran, who was on leave/.test(e)));
  assert.ok(d.requirements.every((r) => !r.found));
});

test('restarting keeps the best score and counts attempts', async () => {
  const { svc } = office();
  await svc.start('s1', SID);
  await svc.end('s1', SID);
  const again = await svc.start('s1', SID, true);
  assert.equal(again.ended, false);
  assert.equal(again.attempts, 2);
  assert.equal(again.chats.find((c) => c.id === 'team')!.messages.length, 0, 'a fresh day');
  const same = await svc.start('s1', SID);
  assert.equal(same.attempts, 2, 'start without restart resumes the open day');
});

test('office routes: learners only, unknown scenarios are 404', async () => {
  const { createApp } = await import('../src/server/app.ts');
  const { svc } = office();
  const auth = { mode: 'hybrid', async identify(req: any) { return { learnerId: req.headers.authorization || 'guest', email: null }; } };
  const app = createApp({ virtualOffice: svc, auth, publicDir: join(import.meta.dirname, '..', 'web'), config: {} } as any);
  await new Promise<void>((r) => app.listen(0, '127.0.0.1', () => r()));
  const base = `http://127.0.0.1:${(app.address() as { port: number }).port}`;
  const call = (method: string, path: string, body?: unknown, who = 'stu') => fetch(base + path, { method, headers: { authorization: who, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  try {
    assert.equal((await call('GET', '/api/office/nope')).status, 404);
    assert.equal((await call('POST', '/api/office/nope/start', {})).status, 404);
    assert.equal((await call('GET', `/api/office/${SID}`)).status, 409, 'not started yet');
    const lobby = await (await call('GET', '/api/office')).json();
    assert.equal(lobby.scenarios[0].id, SID);
    const s = await (await call('POST', `/api/office/${SID}/start`, {})).json();
    assert.equal(s.clockText, '09:00');
    assert.ok(s.repo && s.docs && s.calendar, 'start returns the full desktop');
    const after = await (await call('POST', `/api/office/${SID}/messages`, { ch: 'dm', to: 'mitu', text: 'hello' })).json();
    assert.equal(after.chats.find((c: any) => c.id === 'dm:mitu').messages.length, 1);
    assert.equal(after.repo, undefined, 'light state after an action');
    assert.equal((await call('POST', `/api/office/${SID}/files`, { path: 'courier/api.py', content: 'x' })).status, 403);
    const page = await fetch(`${base}/virtual-office.html`);
    assert.equal(page.status, 200);
  } finally { app.close(); }
});
