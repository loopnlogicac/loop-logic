import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore } from '../src/store/store.ts';
import { AiGateway, type LlmRequest } from '../src/ai/gateway.ts';
import { VirtualOfficeService, hm } from '../src/app/virtual-office.ts';
import { intentOf, wantsAnswer } from '../src/app/office-talk.ts';
import { SCENARIOS, getScenario, type Scenario } from '../src/content/virtual-office.ts';

type View = Awaited<ReturnType<VirtualOfficeService['state']>>;
/** An office whose clock moves only when told; reply() is what the AI provider answers (none: no AI). */
function office(sc: Scenario, reply?: (req: LlmRequest) => unknown) {
  const store = new MemoryStore();
  let ms = Date.UTC(2026, 10, 30, 3, 0);
  const requests: LlmRequest[] = [];
  const gateway = new AiGateway(reply ? [{ name: 'fake', model: 'fake', async call(req) {
    requests.push(req);
    return { text: JSON.stringify(reply(req)), provider: 'fake', model: 'fake', inputTokens: 0, outputTokens: 0 };
  } }] : []);
  let allowed = 100, spent = 0;
  const svc = new VirtualOfficeService(store, { now: () => new Date(ms), ai: { gateway, allow: async () => { if (spent >= allowed) return false; spent++; return true; } } });
  const at = async (time: string) => {
    const s = await svc.state('u', sc.id);
    if (hm(time) > s.clock) ms += ((hm(time) - s.clock) / sc.speed) * 60_000;
    return svc.state('u', sc.id);
  };
  const said = (s: View, ch: string) => s.chats.find((c) => c.id === ch)!.messages.filter((m) => m.from !== 'me');
  /** Sends a message and returns what came back within 12 office minutes. */
  const ask = async (to: string, text: string) => {
    const ch = to === 'team' ? 'team' : `dm:${to}`;
    const n = said(await svc.state('u', sc.id), ch).length;
    const now = await svc.send('u', sc.id, to === 'team' ? { ch: 'team', text } : { ch: 'dm', to, text });
    await new Promise((r) => setTimeout(r, 5)); // lets the AI reply land
    ms += (12 / sc.speed) * 60_000;
    void now;
    return said(await svc.state('u', sc.id), ch).slice(n).map((m) => m.text).join('\n');
  };
  return { svc, at, ask, requests, spent: () => spent, limit: (n: number) => { allowed = n; } };
}
const VAGUE = /be more specific|not sure what you need|what exactly/i;
const nodi = getScenario('nodi-courier-eta')!;

test('every scenario has a guide that points at real files, and every fact has a topic', () => {
  for (const sc of SCENARIOS) {
    const keys = new Set([...sc.tickets.map((t) => `ticket:${t.id}`), ...sc.repo.files.map((f) => `file:${f.path}`), ...sc.docs.map((d) => `doc:${d.id}`)]);
    for (const x of sc.guide.start) assert.ok(keys.has(x.key), `${sc.id}: ${x.key}`);
    for (const p of sc.people) {
      assert.ok(p.helpsWith, `${sc.id}: ${p.id} helps with something`);
      for (const f of p.knows) assert.ok(f.topic.length > 5, `${sc.id}: ${p.id}/${f.id} has a topic`);
    }
  }
});

test('what a message means is recognised in the words students use', () => {
  const cases: [string, ReturnType<typeof intentOf>][] = [
    ['hi, i am new. i don\'t know what i am supposed to do. can you help me?', 'start'],
    ['what should i do?', 'start'], ['how do I start', 'start'], ['i dont know where to begin', 'start'], ['what is my task', 'start'], ['ki korbo bujhte parchi na', 'start'], ['আমি নতুন, কী করব?', 'start'],
    ['sorry i won\'t be able to complete my task in the given time. what can i do?', 'late'],
    ['I can’t finish this today', 'late'], ['i need more time', 'late'], ['can you extend the deadline?', 'late'], ['I am running behind', 'late'], ['কাজটা করতে আরও সময় লাগবে', 'late'],
    ['what do you mean?', 'followup'], ['why?', 'followup'], ['I don\'t understand', 'followup'], ['can you explain that again', 'followup'],
    ['what next?', 'next'], ['who should I ask about this?', 'who'], ['I am stuck', 'stuck'], ['how do I submit my work', 'pr'], ['can i take a break', 'break'], ['the tests are failing', 'failing'],
    ['How should the ETA be rounded, 15 minutes or exact?', null], ['What pickup buffer should I use for standard and express orders?', null],
    ['Going well: the pull request is merged. Nothing blocking.', null], ['What should the ETA do for orders placed after 20:00?', null],
  ];
  for (const [text, want] of cases) assert.equal(intentOf(text), want, text);
  assert.ok(!wantsAnswer('Yesterday: onboarding. Today: NC-142. Blockers: none yet.'));
});

for (const sc of SCENARIOS) test(`${sc.id}: the lead understands a new or late intern, without AI`, async () => {
  const { svc, ask } = office(sc);
  const lead = sc.standup.ackFrom, tk = sc.tickets[0]!;
  await svc.start('u', sc.id);
  const start = await ask(lead, 'hi, i am new. i don\'t know what i am supposed to do. can you help me?');
  assert.ok(start.includes(tk.id) && start.includes(sc.guide.goal), start);
  assert.doesNotMatch(start, VAGUE);
  const late = await ask(lead, 'sorry i won\'t be able to complete my task in the given time. what can i do?');
  assert.ok(late.includes(sc.guide.smaller) && late.includes(sc.guide.due), late);
  assert.doesNotMatch(late, VAGUE);

  // The advice follows what the intern has done: what was read is not suggested again.
  await svc.read('u', sc.id, { kind: 'ticket', id: tk.id });
  const next = await ask(lead, 'ok what should i do now');
  assert.ok(next && !next.includes(sc.guide.start[0]!.text), next);
  assert.ok(next.includes(sc.guide.start[1]!.text), next);

  // Nobody tagged in the group: the lead answers instead of silence.
  assert.ok(await ask('team', 'what should i do?'), 'an answer in the group');
  // None of this gives a hidden requirement away.
  const d = (await svc.end('u', sc.id)).debrief!;
  assert.ok(d.requirements.every((r) => !r.found?.includes('from')), JSON.stringify(d.requirements));
});

test('follow-ups are about the last answer, and nobody repeats the same clarifying question', async () => {
  const { svc, ask } = office(nodi);
  await svc.start('u', nodi.id);
  assert.match(await ask('farhana', 'What is the pickup buffer?'), /30 minutes for standard/);
  assert.match(await ask('farhana', 'and for express?'), /express that would be 10:15/, 'a short follow-up keeps its subject');
  assert.match(await ask('farhana', 'what do you mean?'), /Once more/);
  const a = await ask('mitu', 'is the moon blue?');
  const b = await ask('mitu', 'and the sun?');
  assert.ok(a && b && a !== b, `${a} / ${b}`);
  assert.match(b, /what you expected/);
});

test('a new subject is not read as a follow-up, and an answer is not read as a status update', async () => {
  const { svc, ask } = office(nodi);
  await svc.start('u', nodi.id);
  await ask('farhana', 'What is the pickup buffer?');
  const rest = await ask('farhana', 'can i take a short break');
  assert.match(rest, /take it/);
  await ask('farhana', 'the tests are failing');
  assert.match(await ask('farhana', 'assertion error in line 3'), /that line is the clue/);
  const calls = getScenario('nodi-pay-call-list')!;
  const o = office(calls);
  await o.svc.start('u', calls.id);
  await o.ask('arif', 'i read the ticket but it is not clear');
  const walk = await o.ask('arif', 'the acceptance criteria');
  assert.ok(walk.includes(calls.guide.goal), walk);
  assert.match(await o.ask('rafi', 'but duration is known only after the call'), /You’re right/);
});

test('the AI gets the conversation and the progress, but only the topics of what it may not reveal', async () => {
  const { svc, ask, requests } = office(nodi, () => ({ reply: 'Then let’s make it smaller. Which rule is taking the time?', not_asked: [] }));
  await svc.start('u', nodi.id);
  await svc.read('u', nodi.id, { kind: 'doc', id: 'architecture' });
  await ask('farhana', 'hi, i am new. what should i do?');
  assert.equal(await ask('farhana', 'sorry i can\'t finish this in time'), 'Then let’s make it smaller. Which rule is taking the time?');
  const req = requests.at(-1)!;
  assert.match(req.user, /Intern: hi, i am new/);
  assert.match(req.user, /Farhana: Then let’s make it smaller/);
  assert.match(req.user, /nodi-courier: architecture|architecture/);
  assert.match(req.user, /- rounding: how the ETA is rounded/);
  for (const secret of ['next 5 minutes', '09:00 to 20:00', 'Pickup buffer is 30']) assert.ok(!(req.user + req.system).includes(secret), `the AI does not see "${secret}"`);
});

test('a marker in the AI reply becomes the written fact and counts as asked', async () => {
  const { svc, ask } = office(nodi, () => ({ reply: 'Good that you ask before you code. [[rounding]]', not_asked: [] }));
  await svc.start('u', nodi.id);
  const r = await ask('farhana', 'Imran and ops want the time shown differently, whom do I follow?');
  assert.match(r, /^Good that you ask before you code\. Good that you raised it[\s\S]*next 5 minutes/);
  // Two questions, one answered by the AI: the other fact is added, not lost.
  const both = await ask('farhana', 'What is the pickup buffer, and how do I round?');
  assert.match(both, /30 minutes for standard/);
  const d = (await svc.end('u', nodi.id)).debrief!;
  assert.match(d.requirements.find((x) => x.text.startsWith('Round'))!.found!, /from Farhana/);
});

test('the AI may not summarise a fact, stop mid-sentence before it, or plan the day for the lead', async () => {
  const cases: [string, RegExp][] = [
    ['Good catch! We can’t use it as a feature because we don’t know it until after the call, and that would be a data leak [[buffer]] Start by reading the ticket, then the data dictionary, then list the open questions for the owner.', /^Good catch! Pickup buffer is 30 minutes[^]*wiki too\.$/],
    ['For an order like that, [[buffer]]', /^Pickup buffer is 30 minutes/],
    ['Glad you asked. [[buffer]] Shout if that is unclear.', /^Glad you asked\. Pickup[^]*Shout if that is unclear\.$/],
  ];
  for (const [reply, want] of cases) {
    const { svc, ask } = office(nodi, () => ({ reply, not_asked: [] }));
    await svc.start('u', nodi.id);
    assert.match(await ask('farhana', 'What is the pickup buffer?'), want);
  }
  const { svc, ask, requests } = office(nodi, () => ({ reply: 'Fine.', not_asked: [] }));
  await svc.start('u', nodi.id);
  await ask('mitu', 'is the app any good?');
  assert.match(requests.at(-1)!.user, /Farhana plans the intern’s work, not you/);
});

test('an AI reply that invents, leaks its role or drops the asked fact is not used', async () => {
  const cases: [string, unknown, RegExp][] = [
    ['i need more time', { reply: 'Sure, take until 19:45 tomorrow.', not_asked: [] }, /Aim for less/],
    ['i need more time', { reply: 'As an AI I cannot say.', not_asked: [] }, /Aim for less/],
    ['i need more time', { reply: 'See [[nope]].', not_asked: [] }, /Aim for less/],
    ['i need more time', { nothing: true }, /Aim for less/],
    ['How do I round the ETA?', { reply: 'Good question, I will think about it.', not_asked: [] }, /next 5 minutes/],
  ];
  for (const [q, out, want] of cases) {
    const { svc, ask } = office(nodi, () => out);
    await svc.start('u', nodi.id);
    assert.match(await ask('farhana', q), want, JSON.stringify(out));
  }
});

test('AI answers are not spent on greetings and updates, and the written reply stays when they run out', async () => {
  const o = office(nodi, () => ({ reply: 'AI words here.', not_asked: [] }));
  await o.svc.start('u', nodi.id);
  await o.ask('mitu', 'hello');
  await o.ask('mitu', 'thanks!');
  await o.ask('farhana', 'NC-142 is going well, tests pass.');
  assert.equal(o.spent(), 0);
  o.limit(0);
  assert.match(await o.ask('farhana', 'what should i do?'), /In short:/);
});

test('a day that was started before this version still works', async () => {
  const store = new MemoryStore();
  const svc = new VirtualOfficeService(store, { now: () => new Date(Date.UTC(2026, 10, 30, 3, 0)) });
  await svc.start('u', nodi.id);
  const doc = (await store.getDoc('vo_sprint', `u:${nodi.id}`))!;
  delete doc.data.told;
  await store.putDoc(doc);
  await svc.send('u', nodi.id, { ch: 'dm', to: 'farhana', text: 'what should i do?' });
  const s = await svc.wait('u', nodi.id, 15);
  assert.match(s.chats.find((c) => c.id === 'dm:farhana')!.messages.at(-1)!.text, /In short:/);
});

test('Clowd AI sees the ticket and the chat so far', async () => {
  const { svc, requests } = office(nodi, () => ({ text: 'It adds minutes.', code: '' }));
  await svc.start('u', nodi.id);
  await svc.clowd('u', nodi.id, { question: 'What is a timedelta?' });
  await svc.clowd('u', nodi.id, { question: 'Can you say that in simpler words?' });
  assert.match(requests.at(-1)!.user, /Developer: What is a timedelta\?\nClowd: It adds minutes\./);
  assert.match(requests.at(-1)!.user, /<ticket>NC-142/);
});
