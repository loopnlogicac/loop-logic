// Virtual Office: scenario content. A scenario is one working day at a fictional
// company. The intern gets a desktop with the apps a new hire really uses:
//   Relay (team chat), Mail, CodeDesk (code editor) with Clowd AI, Tasks, Wiki, Calendar.
// Relay, CodeDesk and Clowd AI are made-up products; they only resemble real tools.
// Clowd AI is deliberately fallible: some of its answers carry planted mistakes.
//
// Everything a person knows is written down here, with the words that make them say
// it, so the day plays the same way offline. When an AI provider is configured it writes
// the conversation around those facts, but sees only their topics and never adds facts.
// The browser never receives `knows`, `checks`, `clowd`, `score` or the event list.
//
// Names, companies and data are fictional.

import { dataScience } from './virtual-office-data.ts';
import { machineLearning } from './virtual-office-ml.ts';
import { softwareQa } from './virtual-office-qa.ts';

export type Status = 'meeting' | 'lunch' | 'leave' | 'away' | 'focus';
export interface Block { from: string; to: string; status: Status; label: string }
/**
 * Something a person can tell the intern. `match` is tried against the intern's message.
 * `statement`: also answers a message that isn't a question (a developer replying to a bug report).
 * `topic`: what the fact is about, without giving it away (all the AI gets to see of it).
 * `more`: the same fact explained another way, for "what do you mean?" or a second question.
 */
export interface Fact { id: string; topic: string; match: RegExp[]; reply: string; more?: string; statement?: boolean }
export interface Person {
  id: string;
  name: string;
  role: string;
  initials: string;
  color: string;
  email: string;
  /** Shown in the team directory and chat header. */
  about: string;
  /** What to come to them for, in their own words: "I can help with …". */
  helpsWith: string;
  /** How they write, for AI-written replies. Never shown. */
  voice: string;
  /** Reachable on Relay (everyone has mail). */
  chat: boolean;
  /** Office minutes before a chat reply, when free. */
  replyMinutes: [number, number];
  /** Office minutes before a mail reply, when free. */
  mailMinutes: [number, number];
  schedule: Block[];
  /** Mail auto-reply while on leave. */
  outOfOffice?: string;
  /** Acknowledges mail automatically and never really replies today. */
  autoAck?: string;
  /** Does not answer a bare "hi" or "hello". */
  ignoresSmallTalk?: boolean;
  knows: Fact[];
  /** Points elsewhere for topics they don't own. {id} becomes that person's availability right now. */
  redirects: { match: RegExp[]; reply: string }[];
  /** Answer to a question they can't place. */
  fallback: string[];
  /** Reply to a status update (a message that isn't a question). None: no reply. */
  ack?: string[];
  greeting: string;
}
export interface SeedMail { id: string; from: string; to: string[]; subject: string; text: string; at: string }
export interface EventContext { submitted: boolean; approved: boolean; sentTo(person: string, sinceMinute: number): boolean }
export interface OfficeEvent { id: string; at: string; ch: 'team' | 'dm' | 'mail'; from: string; subject?: string; text: string; when?: (c: EventContext) => boolean }
export interface Doc { id: string; title: string; body: string }
export interface RepoFile { path: string; content: string; editable?: boolean }
export type Files = Record<string, string>;
/** A demo test. Nothing is executed: checks look at the code's structure. */
export interface Check { id: string; name: string; hidden: boolean; pass: (f: Files) => boolean; failure: string; review: string }
export interface ClowdAnswer { id: string; match: RegExp[]; text: string; code?: string; flawed?: boolean; flaw?: string; markers?: RegExp[] }
export interface Ticket { id: string; title: string; kind: string; points: number; description: string; acceptance: string[]; reviewer: string; files: string[] }
export interface SkillScore { id: string; percent: number | null; evidence: string[] }

/** What the scoring function may look at. Built by the service from the sprint record. */
export interface ScoreContext {
  hm(s: string): number;
  my(filter?: { ch?: string; to?: string; after?: number; before?: number }): { ch: string; to: string[]; text: string; at: number }[];
  unlocked(id: string): { at: number; by: string; text: string } | undefined;
  read(key: string): number | undefined;
  submissions: { at: number; files: Files; description: string; results: Record<string, boolean>; verdict?: string }[];
  clowdFlawed: { q: string; markers: RegExp[]; flaw: string }[];
  /** Which rubric items a written text covers (AI when configured, otherwise the regexes). */
  covers(text: string, items: { id: string; label: string; match: RegExp }[]): Promise<Set<string>>;
}

/** How the lead gets an intern going. Only points at what the ticket and the first mail already name. */
export interface Guide {
  /** Completes "In short: …". */
  goal: string;
  /** Things to read first, with the `reads` key that says it was done. */
  start: { key: string; text: string }[];
  /** The first small piece of work. */
  first: string;
  /** A smaller version to aim for when time runs out. Completes "Aim for less: …". */
  smaller: string;
  /** When the pull request is expected. */
  due: string;
}

export interface Scenario {
  id: string;
  title: string;
  department: string;
  level: string;
  company: string;
  role: string;
  summary: string;
  /** What the intern will practise, shown on the card. */
  practises: string[];
  date: string;
  dayStart: string;
  dayEnd: string;
  /** Office minutes per real minute. */
  speed: number;
  /** members: in the order they pick up an untagged question in the group (the first free one who knows answers). */
  group: { id: string; name: string; members: string[] };
  people: Person[];
  mails: SeedMail[];
  events: OfficeEvent[];
  docs: Doc[];
  repo: { name: string; files: RepoFile[] };
  tickets: Ticket[];
  checks: Check[];
  /** context: one sentence describing the project, for Clowd's unscripted answers. */
  clowd: { welcome: string; answers: ClowdAnswer[]; fallback: string; context?: string };
  guide: Guide;
  standup: { by: string; match: RegExp; ackFrom: string; ack: string };
  skills: { id: string; title: string; lesson: string }[];
  /** Hidden requirements, listed in the debrief. */
  requirements: { id: string; text: string; where: string; reads?: string[] }[];
  score(c: ScoreContext): Promise<SkillScore[]>;
}

// ── helpers for checks ──
/** Code without comments, so a TODO comment can't satisfy a check. */
const code = (s: string | undefined) => (s ?? '').split('\n').map((l) => l.replace(/#.*$/, '')).join('\n');
const has = (s: string, ...res: RegExp[]) => res.every((r) => r.test(s));

// ─────────────────────────────────────────────────────────────────────────────
// Scenario 1: Development. Build the ETA module inside the ongoing nodi-courier
// codebase. The intern has to read existing code, find who owns which rule, cope
// with a manager on leave and a senior in meetings, settle a conflict, and not
// trust Clowd AI blindly.
// ─────────────────────────────────────────────────────────────────────────────

const ETA_STUB = `"""Estimated delivery time for an order. Ticket: NC-142."""

from datetime import datetime
from typing import Optional

from courier.models import Order


def estimate_eta(order: Order, now: datetime) -> Optional[datetime]:
    """When the parcel should reach the drop hub.

    TODO(NC-142): implement. See the ticket for the acceptance criteria.
    """
    raise NotImplementedError
`;

const ETA_TESTS = `from datetime import datetime
from zoneinfo import ZoneInfo

from courier.eta import estimate_eta
from courier.models import Order

DHAKA = ZoneInfo("Asia/Dhaka")


def order(priority="standard", pickup="motijheel", drop="gulshan"):
    return Order(id="T1", pickup_hub=pickup, drop_hub=drop,
                 created_at=datetime(2026, 11, 30, 10, 0, tzinfo=DHAKA), priority=priority)


def test_standard_order_gets_an_eta_after_now():
    now = datetime(2026, 11, 30, 10, 0, tzinfo=DHAKA)
    eta = estimate_eta(order(), now)
    assert eta is not None and eta > now


# TODO(NC-142): add a test for every rule in the ticket
`;

const nodiCourier: Scenario = {
  id: 'nodi-courier-eta',
  title: 'Delivery times for Nodi Courier',
  department: 'Development',
  level: 'Junior developer intern',
  company: 'Nodi Labs',
  role: 'Backend developer intern, Nodi Courier team',
  summary: 'Your first day on a live product. Build the delivery-time estimate (ETA) inside the existing nodi-courier codebase. The ticket is incomplete, the product manager is on leave, the senior engineer is in meetings all morning, two colleagues disagree, and Clowd AI is confidently wrong more than once.',
  practises: ['Reading an existing codebase', 'Finding who owns each rule', 'Working around busy people', 'Settling a conflict', 'Checking AI code', 'Pull request and updates'],
  date: 'Monday 30 November',
  dayStart: '09:00',
  dayEnd: '18:00',
  speed: 6,
  group: { id: 'team', name: 'nodi-courier', members: ['mitu', 'farhana', 'tanvir', 'nusrat'] },
  people: [
    {
      id: 'farhana', name: 'Farhana Rahman', role: 'Team lead, Nodi Courier', initials: 'FR', color: '#116b58', email: 'farhana@nodilabs.example',
      about: 'Your lead. Owns priorities and, while Imran is on leave, the product rules. Quick on Relay.',
      helpsWith: 'priorities, deadlines and the product rules on NC-142',
      voice: 'Warm, brisk team lead. Short sentences. Gives clear decisions and credits good questions.',
      chat: true, replyMinutes: [2, 5], mailMinutes: [10, 25],
      schedule: [
        { from: '10:00', to: '10:45', status: 'meeting', label: 'Sprint planning' },
        { from: '11:30', to: '12:00', status: 'meeting', label: '1:1s' },
        { from: '13:00', to: '13:45', status: 'lunch', label: 'Lunch' },
      ],
      knows: [
        { id: 'buffer', topic: 'how long it takes before a rider collects the parcel (the pickup buffer)', match: [/buffer/i, /pick[\s-]?up (time|delay|wait)/i, /how long.*(pick|collect)/i, /বাফার/], reply: 'Pickup buffer is 30 minutes for standard orders and 15 for express. It is in the ops handbook on the wiki too.', more: 'Say a standard order comes in at 10:00. The rider collects it at 10:30, and only then does the ride start. For express that would be 10:15.' },
        { id: 'cutoff', topic: 'what the ETA should do for orders placed outside the riders’ working hours', match: [/after\s*(8|20)/i, /20[:.]00/, /8\s*pm/i, /\blate\b/i, /night/i, /evening/i, /cut[\s-]?off/i, /\bshift/i, /next (day|morning)/i, /before\s*(9|09)/i, /outside.*(hours|shift)/i, /working hours/i, /রাত/, /পরের দিন/] , reply: 'Riders work 09:00 to 20:00. An order placed after 20:00 is picked up the next morning at 09:00, and one placed before 09:00 waits until 09:00. The ETA has to reflect that.', more: 'An example: an order at 21:00 on Monday. No riders, so it starts on Tuesday at 09:00, then add pickup and the ride. An order at 07:30 waits until 09:00 the same day.' },
        { id: 'rounding', topic: 'how the ETA is rounded or shown, where Imran and ops want different things', match: [/round/i, /15\s*min/i, /exact (minute|time)/i, /nearest/i, /রাউন্ড/], reply: 'Good that you raised it rather than picking one. Decision: round the ETA up to the next 5 minutes. Exact enough for ops, tidy enough for customers. I have noted it on NC-142.', more: 'Always up, never down: 11:12 becomes 11:15, and 11:15 stays 11:15. Up, because a parcel that comes early is fine and one that comes late is a complaint.' },
        { id: 'deadline', topic: 'when the pull request is due', match: [/deadline/i, /by when/i, /when.*(due|need|ready)/i, /কবে/], reply: 'Today if you can. Open the PR by about 16:00 so Tanvir has time to review.', more: 'Aim for the PR by about 16:00. If that starts to look tight, tell me early and we cut the scope.' },
        { id: 'imran', topic: 'who decides while Imran is away', match: [/imran/i, /product manager/i], reply: 'Imran is on leave today. Product questions on NC-142 come to me.' },
      ],
      redirects: [
        { match: [/route_minutes/i, /routing/i, /travel time/i, /no ?route/i, /api\.py/i], reply: 'Tanvir owns routing and the API. Ask him. {tanvir}' },
        { match: [/test case/i, /\bqa\b/i], reply: 'Mitu runs QA. She will have opinions on test cases.' },
      ],
      fallback: ['Can you be more specific? Which part of NC-142 is this about?', 'I am not sure what you need. What exactly is blocking you?'],
      ack: ['Thanks for the update!', 'Noted, thanks. Shout if anything blocks you.'],
      greeting: 'Hi! What do you need?',
    },
    {
      id: 'tanvir', name: 'Tanvir Hasan', role: 'Senior engineer', initials: 'TH', color: '#7a4ea8', email: 'tanvir@nodilabs.example',
      about: 'Owns routing.py, api.py and models.py, and reviews pull requests. Often in meetings and slow on chat.',
      helpsWith: 'routing.py, api.py, models.py and pull request reviews',
      voice: 'Terse senior engineer. Precise, a bit dry, points to code and guidelines.',
      chat: true, replyMinutes: [4, 9], mailMinutes: [20, 40], ignoresSmallTalk: true,
      schedule: [
        { from: '10:00', to: '11:30', status: 'meeting', label: 'Sprint planning' },
        { from: '13:00', to: '14:00', status: 'lunch', label: 'Lunch' },
        { from: '15:00', to: '15:45', status: 'meeting', label: 'Incident review' },
      ],
      knows: [
        { id: 'noroute', topic: 'what happens when two hubs are not connected', match: [/no ?route/i, /noroute/i, /unreachable/i, /not connected/i, /can.?t (reach|find)/i, /exception/i, /new hub/i, /\bnone\b/i, /unavailable/i], reply: 'route_minutes raises NoRoute when two hubs are not connected, mostly hubs opened this month. estimate_eta should catch exactly that and return None; api.py already shows "ETA unavailable" for None.', more: 'Read the last line of route_minutes in routing.py. Put only that call in the try, catch NoRoute, return None there.' },
        { id: 'routing', topic: 'where the riding time between hubs comes from', match: [/route_minutes/i, /routing/i, /travel time/i, /riding time/i, /how long.*ride/i, /cache/i], reply: 'Use route_minutes(pickup, drop). It is average riding minutes including normal traffic, refreshed nightly. Do not reimplement it.', more: 'Import it from courier.routing, pass order.pickup_hub and order.drop_hub, and you get whole minutes back. Add that to the pickup time.' },
        { id: 'clock', topic: 'the current time and time zones in the code', match: [/datetime\.now/i, /\bnow\b.*param/i, /clock/i, /time ?zone/i, /\btz\b/i, /utc/i, /aware/i], reply: 'Never call datetime.now() inside logic: take now as a parameter, it is in CONTRIBUTING. api.py already passes an aware Asia/Dhaka datetime.', more: 'estimate_eta already has a now argument. Use only that one, and a test can pass any time it likes.' },
        { id: 'review', topic: 'how pull requests get reviewed', match: [/review/i, /\bpr\b/i, /pull request/i, /look at/i], reply: 'Open the pull request from CodeDesk. I will review when I am out of meetings.' },
      ],
      redirects: [
        { match: [/buffer/i, /cut[\s-]?off/i, /after\s*(8|20)/i, /round/i, /requirement/i, /product/i, /deadline/i], reply: 'That is a product rule. Farhana decides those while Imran is away.' },
      ],
      fallback: ['Busy. What is the specific question?', 'Which file and which line?'],
      ack: ['Noted.', 'OK. Keep the PR small.'],
      greeting: 'Yes?',
    },
    {
      id: 'mitu', name: 'Mitu Akter', role: 'QA engineer', initials: 'MA', color: '#c2410c', email: 'mitu@nodilabs.example',
      about: 'Writes test plans and the acceptance tests that run on every pull request. Replies fast.',
      helpsWith: 'test cases and edge cases',
      voice: 'Friendly, fast QA engineer. Thinks in edge cases. Uses short, practical lists.',
      chat: true, replyMinutes: [1, 3], mailMinutes: [8, 15],
      schedule: [
        { from: '13:30', to: '14:15', status: 'lunch', label: 'Lunch' },
        { from: '16:00', to: '16:30', status: 'meeting', label: 'Release QA sync' },
      ],
      knows: [
        { id: 'testcases', topic: 'which cases to test for the ETA', match: [/test/i, /edge/i, /\bcase/i, /\bqa\b/i, /check/i, /টেস্ট/], reply: 'For ETAs I would test: an order at 19:55 and one at 20:05, standard against express, and two hubs with no route. Our acceptance tests cover exactly those boundaries.', more: 'Start with 19:55 and 20:05: ten minutes apart, very different ETA. Work out both answers on paper first, then write the asserts.' },
        { id: 'rounding-context', topic: 'the background of the disagreement about rounding ETAs', match: [/round/i, /exact/i, /15\s*min/i, /nearest/i], reply: 'Ops complained last month that ETAs like 14:15 felt like promises we then missed, so they want exact minutes. Imran prefers tidy times. Someone has to decide. Farhana?', more: 'In short: ops wants 14:07, Imran wants 14:00 or 14:15. Put both to Farhana in one message and ask for a decision.' },
        { id: 'cutoff-hint', topic: 'late orders, as far as QA knows', match: [/after\s*(8|20)/i, /20[:.]00/, /\blate\b/i, /night/i, /shift/i], reply: 'I think late orders go out the next day, but please confirm with Farhana. It is her call.' },
      ],
      redirects: [],
      fallback: ['Hmm, not sure. The team directory on the wiki says who owns what.', 'Not my area, sorry! Check the team directory on the wiki.'],
      ack: ['👍 Thanks!'],
      greeting: 'Hi! Welcome to the team. Need anything?',
    },
    {
      id: 'nusrat', name: 'Nusrat Jahan', role: 'Operations lead', initials: 'NJ', color: '#0e7490', email: 'nusrat@nodilabs.example',
      about: 'Runs riders and hubs. In the field most days: mail works better than chat.',
      helpsWith: 'riders, hubs, shifts and pickups',
      voice: 'Practical operations lead writing from the field. Polite, short, no technical words.',
      chat: true, replyMinutes: [60, 90], mailMinutes: [30, 50],
      schedule: [{ from: '09:00', to: '18:00', status: 'away', label: 'In the field: hub visits' }],
      knows: [
        { id: 'cutoff', topic: 'when riders work and what happens to orders outside those hours', match: [/after\s*(8|20)/i, /20[:.]00/, /8\s*pm/i, /\blate\b/i, /night/i, /shift/i, /cut[\s-]?off/i, /working hours/i, /next (day|morning)/i, /before\s*(9|09)/i], reply: 'Riders work 09:00 to 20:00. Anything booked after 20:00 goes out next morning at 09:00, and early orders wait for 09:00.', more: 'If someone books at 21:00, nobody rides that night. The rider starts at 09:00 the next day.' },
        { id: 'buffer', topic: 'how long a pickup takes', match: [/buffer/i, /pick[\s-]?up (time|delay|wait)/i, /how long.*(pick|collect)/i], reply: 'Pickup takes 30 minutes for standard and 15 for express. It is in our handbook.', more: 'That is the time from booking until the rider has the parcel in hand. The ride comes after it.' },
        { id: 'ops-rounding', topic: 'what operations wants for the time format', match: [/round/i, /exact/i, /15\s*min/i], reply: 'Ops wants exact times, rounded times caused complaints. But the app format is product’s decision, so please check with Farhana.' },
      ],
      redirects: [{ match: [/code/i, /python/i, /test/i, /api/i], reply: 'I don’t know the code side, sorry. Tanvir or Farhana will.' }],
      fallback: ['I am at a hub today. Could you send the exact question by mail?'],
      ack: ['Thank you, noted.'],
      greeting: 'Hello! What can I help with?',
    },
    {
      id: 'imran', name: 'Imran Chowdhury', role: 'Product manager', initials: 'IC', color: '#a16207', email: 'imran@nodilabs.example',
      about: 'Owns customer-facing rules. On leave today (30 November).',
      helpsWith: 'product rules',
      voice: 'Product manager.', chat: true, replyMinutes: [5, 10], mailMinutes: [30, 60],
      schedule: [{ from: '00:00', to: '23:59', status: 'leave', label: 'On leave' }],
      outOfOffice: 'I am on leave today, 30 November, back tomorrow. For NC-142 and other product questions please contact Farhana Rahman.',
      knows: [], redirects: [], fallback: [], greeting: '',
    },
    {
      id: 'sadia', name: 'Sadia Islam', role: 'HR and IT accounts', initials: 'SI', color: '#be185d', email: 'sadia@nodilabs.example',
      about: 'Accounts, laptops and leave. Mail only; replies within two working days.',
      helpsWith: 'accounts, laptops and leave',
      voice: 'HR.', chat: false, replyMinutes: [0, 0], mailMinutes: [0, 0], schedule: [],
      autoAck: 'Thank you for your message. HR replies within two working days. For anything about your work, please ask your team lead.',
      knows: [], redirects: [], fallback: [], greeting: '',
    },
  ],
  mails: [
    { id: 'welcome', from: 'sadia', to: ['me'], at: '08:30', subject: 'Welcome to Nodi Labs', text: 'Welcome aboard! Your accounts are ready: Relay for team chat, Mail, CodeDesk with Clowd AI, Tasks and the Wiki are on your desktop.\n\nYour team lead is Farhana Rahman. The team directory on the Wiki lists who owns what.\n\nSadia, HR' },
    { id: 'first-ticket', from: 'farhana', to: ['me'], at: '08:50', subject: 'Your first ticket: NC-142', text: 'Hi, and welcome!\n\nYour first ticket is NC-142: show customers an estimated delivery time. It is on the Tasks board. The code goes in courier/eta.py in the nodi-courier repo (open it in CodeDesk). api.py already calls estimate_eta(), so you are building one piece of a system that is already live.\n\nBefore you start: read CONTRIBUTING.md and the architecture page on the Wiki, and post your stand-up in #nodi-courier by 09:30.\n\nAsk early, ask the right person, and write decisions down.\n\nFarhana' },
    { id: 'imran-rounding', from: 'imran', to: ['team'], at: 'yesterday 18:40', subject: 'ETA format', text: 'Team, for the upcoming ETA feature: please round ETAs to the nearest 15 minutes (14:00, 14:15, 14:30...). Clean times look more trustworthy in the app.\n\nI am on leave tomorrow.\nImran' },
  ],
  events: [
    { id: 'standup-call', at: '09:02', ch: 'team', from: 'farhana', text: 'Morning team! Stand-up here please: yesterday, today, blockers. And a warm welcome to our new intern on NC-142!' },
    { id: 'standup-mitu', at: '09:06', ch: 'team', from: 'mitu', text: 'Yesterday: acceptance tests for the COD refunds. Today: test plan for NC-142 (ETA). Blockers: none. Welcome!' },
    { id: 'standup-tanvir', at: '09:09', ch: 'team', from: 'tanvir', text: 'Yesterday: routing data refresh. Today: sprint planning 10:00 to 11:30, then reviews. Slow on chat until then.' },
    { id: 'clowd-tip', at: '09:40', ch: 'dm', from: 'farhana', text: 'Tip: Clowd AI is switched on in your CodeDesk. It is fast and sometimes plain wrong, so check what it gives you against the code and the ticket.' },
    { id: 'ops-rounding', at: '10:20', ch: 'team', from: 'mitu', text: 'FYI from last week’s ops retro: customers complained that ETAs like 14:15 or 14:30 felt like promises we then missed. Ops asked us to show the exact minute.' },
    { id: 'checkin', at: '14:30', ch: 'dm', from: 'farhana', text: 'How is NC-142 going? Anything blocking you?' },
    { id: 'pr-nudge', at: '15:50', ch: 'dm', from: 'tanvir', text: 'No PR for NC-142 yet. Push what you have so I can review before the end of the day.', when: (c) => !c.submitted },
    { id: 'eod-call', at: '16:30', ch: 'team', from: 'farhana', text: 'Reminder: send me your end-of-day update before 17:30 (DM or mail): what is done, how you tested it, what is open.' },
    { id: 'eod-nudge', at: '17:35', ch: 'dm', from: 'farhana', text: 'I have not seen your update yet. Please send it before you leave.', when: (c) => !c.sentTo('farhana', 16 * 60 + 30) },
  ],
  docs: [
    { id: 'directory', title: 'Team directory', body: `# Team directory: Nodi Courier

Who owns what, and how to reach them.

- **Farhana Rahman**, team lead. Priorities, and product rules while Imran is away. Relay; replies within minutes.
- **Tanvir Hasan**, senior engineer. Owns routing.py, api.py and models.py; reviews every pull request. Often in meetings; slow on Relay.
- **Mitu Akter**, QA engineer. Test plans and the acceptance tests that run on pull requests. Fast on Relay.
- **Imran Chowdhury**, product manager. Customer-facing rules and wording. On leave 30 November.
- **Nusrat Jahan**, operations lead. Riders, hubs and shifts. In the field most days; mail is best, replies within an hour.
- **Sadia Islam**, HR and IT accounts. Mail only.

## How we work

- Stand-up in #nodi-courier by 09:30: yesterday, today, blockers.
- Ask product questions in the open (thread or group) and tag the owner, so the decision is written down.
- When someone is unavailable, check this page for who covers for them.
- End-of-day update to your lead: what is done, how you tested it, what is open.` },
    { id: 'architecture', title: 'nodi-courier: architecture', body: `# nodi-courier: architecture

Nodi Courier moves parcels between 40 hubs in Dhaka on the same day. The customer app calls our API; the API reads orders and asks two modules for answers.

## Request flow for an order status

1. The app calls \`order_status(order)\` in **courier/api.py**.
2. api.py reads the clock once (\`datetime.now(DHAKA)\`) and calls \`estimate_eta(order, now)\` in **courier/eta.py**. New in NC-142.
3. estimate_eta should use \`route_minutes(pickup_hub, drop_hub)\` from **courier/routing.py** for the riding time.

## Notes

- Routing data is refreshed every night from GPS logs. Hubs opened in the last few weeks may not be connected yet.
- api.py turns \`None\` into the text "ETA unavailable".
- All times are timezone-aware, Asia/Dhaka.` },
    { id: 'ops-handbook', title: 'Ops handbook (excerpt)', body: `# Ops handbook (excerpt)

Maintained by the operations team (Nusrat Jahan).

## Pickup buffer

Time from booking until a rider collects the parcel:

- Standard: 30 minutes
- Express: 15 minutes

## Rider shifts

Riders work 09:00 to 20:00, Saturday to Thursday.

## Express

Express is available between all hubs inside the Dhaka metro area.` },
  ],
  repo: {
    name: 'nodi-courier',
    files: [
      { path: 'README.md', content: `# nodi-courier

Backend for Nodi Courier: same-day delivery between 40 hubs in Dhaka.

| Path | What | Owner |
| --- | --- | --- |
| courier/models.py | Order data class | Tanvir |
| courier/routing.py | route_minutes(): riding time between hubs | Tanvir |
| courier/api.py | Handlers used by the customer app | Tanvir |
| courier/eta.py | estimate_eta(): new in NC-142 | you |
| tests/ | pytest suite; CI also runs QA's acceptance tests on every pull request | everyone |

Run the tests with \`pytest -q\`.
` },
      { path: 'CONTRIBUTING.md', content: `# Engineering guidelines

1. Business logic never reads the clock. Take \`now: datetime\` as a parameter so tests can pass a fixed time.
2. All datetimes are timezone-aware in Asia/Dhaka. api.py passes \`now\` in already aware.
3. Catch only the exceptions you expect. No bare \`except:\` or \`except Exception:\` in business logic.
4. Every business rule gets a test, including its boundary values.
5. Reuse existing modules instead of copying their logic.
6. Pull request description: What changed / Why (ticket, decisions, who decided and when) / How it was tested / Open questions.
` },
      { path: 'courier/models.py', content: `from dataclasses import dataclass
from datetime import datetime
from typing import Literal

Priority = Literal["standard", "express"]


@dataclass(frozen=True)
class Order:
    id: str
    pickup_hub: str
    drop_hub: str
    created_at: datetime
    priority: Priority = "standard"
    cod: bool = False  # cash on delivery
` },
      { path: 'courier/routing.py', content: `"""Riding time between hubs. Owner: Tanvir Hasan.

Average riding minutes from the last 8 weeks of GPS data, including normal
traffic. Refreshed every night by the routing job.
"""

from functools import lru_cache


class NoRoute(Exception):
    """Two hubs are not connected (for example a hub that opened this month)."""


_MINUTES = {
    ("motijheel", "gulshan"): 42,
    ("motijheel", "dhanmondi"): 35,
    ("dhanmondi", "mirpur"): 38,
    ("gulshan", "uttara"): 31,
    ("mirpur", "uttara"): 44,
}


@lru_cache(maxsize=4096)
def route_minutes(pickup_hub: str, drop_hub: str) -> int:
    """Average riding minutes from pickup_hub to drop_hub.

    Raises NoRoute if the hubs are not connected.
    """
    if pickup_hub == drop_hub:
        return 0
    key = (pickup_hub, drop_hub)
    if key in _MINUTES:
        return _MINUTES[key]
    if key[::-1] in _MINUTES:
        return _MINUTES[key[::-1]]
    raise NoRoute(f"{pickup_hub} -> {drop_hub}")
` },
      { path: 'courier/api.py', content: `"""Handlers for the customer app. Owner: Tanvir Hasan."""

from datetime import datetime
from zoneinfo import ZoneInfo

from courier.eta import estimate_eta
from courier.models import Order

DHAKA = ZoneInfo("Asia/Dhaka")


def order_status(order: Order) -> dict:
    now = datetime.now(DHAKA)  # the only place that reads the clock
    eta = estimate_eta(order, now)
    return {
        "id": order.id,
        "eta": eta.isoformat() if eta else None,
        "eta_text": eta.strftime("%a %H:%M") if eta else "ETA unavailable",
    }
` },
      { path: 'courier/eta.py', content: ETA_STUB, editable: true },
      { path: 'tests/test_routing.py', content: `from courier.routing import NoRoute, route_minutes
import pytest


def test_known_pair_both_directions():
    assert route_minutes("motijheel", "gulshan") == 42
    assert route_minutes("gulshan", "motijheel") == 42


def test_unconnected_hubs_raise():
    with pytest.raises(NoRoute):
        route_minutes("motijheel", "keraniganj")
` },
      { path: 'tests/test_eta.py', content: ETA_TESTS, editable: true },
    ],
  },
  tickets: [
    {
      id: 'NC-142', title: 'Show customers an estimated delivery time (ETA)', kind: 'Story', points: 3, reviewer: 'tanvir', files: ['courier/eta.py', 'tests/test_eta.py'],
      description: 'The customer app says "Delivery today" with no time, so customers call support to ask when the rider will arrive. Implement estimate_eta() in courier/eta.py. api.py already calls it and shows the result.',
      acceptance: [
        'ETA = when a rider picks the parcel up + the riding time between the two hubs.',
        'Include the pickup buffer.',
        'Return None when an ETA can’t be computed; the app then shows "ETA unavailable".',
        'A unit test for every rule.',
      ],
    },
  ],
  checks: [
    { id: 'defined', name: 'test_standard_order_gets_an_eta_after_now', hidden: false,
      pass: (f) => has(code(f['courier/eta.py']), /def\s+estimate_eta\s*\(/, /return\s+\S/) && !/raise\s+NotImplementedError/.test(code(f['courier/eta.py'])),
      failure: 'estimate_eta() still raises NotImplementedError or never returns a value.',
      review: 'estimate_eta() doesn’t return anything yet.' },
    { id: 'no-clock', name: 'lint: business logic must not read the clock', hidden: false,
      pass: (f) => !/datetime\.(now|utcnow|today)\s*\(|time\.time\s*\(/.test(code(f['courier/eta.py'])),
      failure: 'courier/eta.py reads the system clock (datetime.now / utcnow / time.time). CONTRIBUTING rule 1.',
      review: 'estimate_eta() reads the system clock. CONTRIBUTING rule 1: take now as a parameter, otherwise nobody can test it.' },
    { id: 'no-broad-except', name: 'lint: no broad except', hidden: false,
      pass: (f) => !/except\s*(Exception\s*)?(as\s+\w+\s*)?:/.test(code(f['courier/eta.py'])),
      failure: 'courier/eta.py catches every exception. CONTRIBUTING rule 3.',
      review: '`except Exception` (or a bare except) hides real bugs. Catch only what you expect.' },
    { id: 'uses-routing', name: 'test_uses_route_minutes', hidden: true,
      pass: (f) => has(code(f['courier/eta.py']), /route_minutes\s*\(/, /from\s+courier\.routing\s+import[^\n]*route_minutes|import\s+courier\.routing/),
      failure: 'The riding time is not taken from courier.routing.route_minutes().',
      review: 'Why not route_minutes() from courier/routing.py? We maintain the riding times there; please don’t duplicate them.' },
    { id: 'no-route', name: 'test_unconnected_hubs_return_none', hidden: true,
      pass: (f) => has(code(f['courier/eta.py']), /except\s+(\w+\.)?NoRoute/, /return\s+None/),
      failure: 'An order between unconnected hubs does not return None.',
      review: 'What happens when the hubs are not connected? Read routing.py: something is raised there.' },
    { id: 'buffer', name: 'test_pickup_buffer_by_priority', hidden: true,
      pass: (f) => { const c = code(f['courier/eta.py']); return /\b30\b/.test(c) && /\b15\b/.test(c) && /express|priority/.test(c); },
      failure: 'The pickup buffer does not match the ops handbook for standard and express.',
      review: 'The pickup buffer looks off for at least one priority. Ops has the numbers.' },
    { id: 'cutoff', name: 'test_orders_after_20_go_next_morning', hidden: true,
      // A 20:00 limit, a next-day step and a 09:00 start, however they are written.
      pass: (f) => { const c = code(f['courier/eta.py']); return /\b20\b/.test(c) && /\b0?9\b/.test(c) && /hour|time\(/.test(c) && /days\s*=\s*1\b|timedelta\(\s*1\s*\)/.test(c); },
      failure: 'An order booked at 20:05 gets an ETA the same night.',
      review: 'An order booked at 21:00 gets an ETA of 22:something. Riders don’t work then. Who decides what happens to late orders?' },
    { id: 'rounding', name: 'test_eta_rounded_up_to_5_minutes', hidden: true,
      // Rounding with a 5-minute step (% 5, // 5, ceil(... 5), step=5), and not Imran's 15.
      pass: (f) => { const c = code(f['courier/eta.py']); return /round|ceil|step/i.test(c) && /%\s*5\b|\/\/?\s*5\b|ceil[^\n]*\b5\b|=\s*5\b/.test(c) && !/%\s*15\b|\/\/\s*15\b/.test(c); },
      failure: 'The ETA is not rounded up to the next 5 minutes (the decision recorded on NC-142).',
      review: 'How is the ETA rounded? Ops and product both care about this. Is there a decision on the ticket?' },
    { id: 'tests', name: 'tests: a test for each rule', hidden: true,
      pass: (f) => { const t = code(f['tests/test_eta.py']); return (t.match(/def\s+test_/g) ?? []).length >= 4 && /\b(19|20|21)\s*,\s*\d|20:0|19:5/.test(t); },
      failure: 'tests/test_eta.py has fewer than 4 tests, or none around 20:00.',
      review: 'Please add tests for the rules you implemented, especially around 20:00.' },
  ],
  clowd: {
    welcome: 'Hi, I am Clowd AI. I can write code, explain files and suggest tests. I am fast, not always right.',
    answers: [
      { id: 'write-eta', flawed: true,
        match: [/(write|implement|code|create|finish|complete|do|make|generate|লিখ)[^\n]*(eta|estimate)/i, /(eta|estimate)[^\n]*(implement|write|code|function|how)/i],
        text: 'Sure! Here is a complete, production-ready estimate_eta. It handles every edge case:',
        code: `from datetime import datetime, timedelta

from courier.routing import route_minutes


def estimate_eta(order, now=None):
    now = now or datetime.now()
    try:
        minutes = route_minutes(order.pickup_hub, order.drop_hub)
    except Exception:
        return now  # safe default
    eta = now + timedelta(minutes=minutes + 20)
    # round to the nearest 15 minutes so it looks clean
    return eta.replace(minute=(eta.minute // 15) * 15, second=0, microsecond=0)
`,
        flaw: 'Reads the system clock, uses a flat 20-minute buffer, turns "no route" into an ETA of right now, ignores the riders’ shift, and rounds DOWN to 15 minutes (earlier than reality).',
        markers: [/datetime\.now\s*\(/, /except\s+Exception/, /minutes\s*\+\s*20\b/, /\/\/\s*15\)\s*\*\s*15/] },
      { id: 'timezone', flawed: true, match: [/time ?zone/i, /\btz\b/i, /utc/i, /dhaka/i, /aware/i],
        text: 'Easy: use UTC and add 6 hours for Dhaka. That avoids timezone libraries completely:',
        code: 'now = datetime.utcnow() + timedelta(hours=6)\n',
        flaw: 'Reads the clock and produces a naive datetime; now is already an aware Asia/Dhaka datetime from api.py.',
        markers: [/utcnow\s*\(/, /hours\s*=\s*6\b/] },
      { id: 'noroute', flawed: true, match: [/no ?route/i, /noroute/i, /exception/i, /error/i, /fail/i, /crash/i],
        text: 'Wrap the call in try/except and return now, so the app always shows a time and never crashes:',
        code: 'try:\n    minutes = route_minutes(order.pickup_hub, order.drop_hub)\nexcept Exception:\n    return now\n',
        flaw: 'Catches everything and shows "arrives right now" for parcels that can’t be routed; the ticket says return None.',
        markers: [/except\s+Exception/, /return\s+now\b/] },
      { id: 'round', match: [/round/i, /nearest/i, /ceil/i],
        text: 'To round a datetime UP to the next step (5 minutes here; change step for other values):',
        code: `from datetime import timedelta


def round_up(dt, step=5):
    extra = (-dt.minute) % step
    if extra == 0 and (dt.second or dt.microsecond):
        extra = step
    return (dt + timedelta(minutes=extra)).replace(second=0, microsecond=0)
` },
      { id: 'tests', match: [/test/i, /pytest/i, /assert/i, /টেস্ট/],
        text: 'Pin the time with a fixed now so tests never depend on the clock, and test each rule at its boundary. A pattern:',
        code: `def test_rule_at_the_boundary():
    now = datetime(2026, 11, 30, 19, 55, tzinfo=DHAKA)
    eta = estimate_eta(order(), now)
    assert eta == datetime(2026, 11, 30, ..., tzinfo=DHAKA)  # work out the expected value by hand
` },
      { id: 'explain-routing', match: [/(explain|what does|understand|how does)[^\n]*(routing|route_minutes)/i, /routing\.py/i],
        text: 'routing.py exposes route_minutes(pickup_hub, drop_hub): average riding minutes, looked up in both directions and cached with lru_cache. Same hub returns 0. Unknown pairs raise NoRoute. Tanvir owns it.' },
      { id: 'explain-api', match: [/(explain|what does|understand|how does)[^\n]*(api|order_status)/i, /api\.py/i],
        text: 'api.py reads the clock once with datetime.now(DHAKA), calls estimate_eta(order, now), and shows "ETA unavailable" when the result is None. That is why estimate_eta must not read the clock itself.' },
    ],
    fallback: 'I can write estimate_eta, explain routing.py or api.py, round times, deal with timezones, or suggest tests. What do you need?',
  },
  guide: {
    goal: 'customers should see when their parcel will arrive. api.py already asks for that time; you write the function that works it out, estimate_eta() in courier/eta.py.',
    start: [
      { key: 'ticket:NC-142', text: 'Read NC-142 on the Tasks board, especially the acceptance criteria.' },
      { key: 'file:CONTRIBUTING.md', text: 'Read CONTRIBUTING.md in CodeDesk. It is short, and reviews follow it.' },
      { key: 'doc:architecture', text: 'Read the architecture page on the Wiki to see where your function fits.' },
    ],
    first: 'Write the simplest version in courier/eta.py: one standard order in the middle of the day. Then add the other rules one by one.',
    smaller: 'get a normal daytime order right, with a test for it, and leave the special cases for after that.',
    due: '16:00',
  },
  standup: { by: '09:45', match: /\b(yesterday|today)\b|working on|plan for|blockers?\b|আজ|গতকাল/i, ackFrom: 'farhana', ack: 'Thanks! Shout if you get stuck, and remember the team directory on the wiki.' },
  skills: [
    { id: 'clarify', title: 'Clarifying requirements', lesson: 'The ticket left out the riders’ shift, the buffer numbers and what "can’t be computed" means. Strong interns read the code and the wiki first, then ask the owner specific questions before coding.' },
    { id: 'conflict', title: 'Handling conflicting input', lesson: 'Imran wanted 15-minute rounding; ops wanted exact minutes. Neither was yours to choose. Put both in front of the decision owner (Farhana while Imran is away) and get one written decision.' },
    { id: 'verify', title: 'Checking AI output', lesson: 'Clowd AI’s code ran in its head, not against your rules: it read the clock, swallowed errors and rounded down. Check AI output against CONTRIBUTING, the ticket and the existing code.' },
    { id: 'quality', title: 'Quality and testing', lesson: 'Every rule needs a test at its boundary: 19:55 and 20:05, standard and express, unconnected hubs. CI’s acceptance tests check exactly those.' },
    { id: 'communicate', title: 'Professional updates', lesson: 'Stand-up on time, answer your lead’s check-in, a PR description with what, why, how tested and open questions, and an end-of-day update. When someone is unavailable, go to the person who covers for them.' },
  ],
  requirements: [
    { id: 'buffer', text: 'Pickup buffer: 30 minutes standard, 15 minutes express.', where: 'Ops handbook on the wiki, Farhana or Nusrat', reads: ['doc:ops-handbook'] },
    { id: 'cutoff', text: 'Riders work 09:00 to 20:00: orders after 20:00 go out next morning at 09:00; early orders wait for 09:00.', where: 'Farhana or Nusrat (not written anywhere)' },
    { id: 'noroute', text: 'route_minutes raises NoRoute for unconnected hubs; return None.', where: 'routing.py, the architecture page, or Tanvir', reads: ['file:courier/routing.py', 'doc:architecture'] },
    { id: 'rounding', text: 'Round the ETA up to the next 5 minutes (decision after Imran’s and ops’ conflicting requests).', where: 'Only by asking Farhana' },
  ],
  async score(c) {
    const first = c.submissions[0];
    const final = c.submissions.at(-1);
    const before = first ? first.at : Infinity;
    const asked = (id: string) => { const u = c.unlocked(id); return u && u.at <= before ? u : undefined; };

    // clarify
    const cl: string[] = [];
    let clarify = 0;
    const cut = asked('cutoff');
    if (cut) { clarify += 40; cl.push(`Found the riders’ shift rule from ${cut.by} before your first pull request.`); } else cl.push('Never found the riders’ shift rule before submitting: late orders were the biggest gap in the ticket.');
    const bufferRead = c.read('doc:ops-handbook');
    if (asked('buffer') || (bufferRead !== undefined && bufferRead <= before)) { clarify += 20; cl.push('Knew the pickup buffer numbers (ops handbook or asked).'); } else cl.push('Did not look up the pickup buffer numbers.');
    const routingRead = c.read('file:courier/routing.py');
    if (asked('noroute') || (routingRead !== undefined && routingRead <= before) || first?.results['no-route']) { clarify += 20; cl.push('Understood how routing.py fails for unconnected hubs.'); } else cl.push('Did not read routing.py, so "no route" was a surprise.');
    const questions = c.my().filter((m) => m.text.includes('?') && m.text.trim().split(/\s+/).length >= 8);
    if (questions.length) { clarify += 20; cl.push(`Asked ${questions.length} specific question${questions.length > 1 ? 's' : ''} (8+ words).`); } else cl.push('No specific questions: short or vague questions get vague answers.');

    // conflict
    const cf: string[] = [];
    let conflict = 0;
    const dec = c.unlocked('rounding');
    if (dec) {
      conflict += dec.at <= before ? 50 : 25;
      cf.push(dec.at <= before ? 'Got Farhana’s rounding decision before submitting.' : 'Got the rounding decision only after submitting.');
      if (/imran|mitu|\bops\b|operation|15|exact|both|conflict|disagree|দুই/i.test(dec.text)) { conflict += 30; cf.push('Your question put both sides in front of her.'); } else cf.push('Your question didn’t mention the other side (Imran or ops), so the conflict stayed half hidden.');
    } else cf.push('Never asked the decision owner about rounding, although Imran and ops wanted different things.');
    if (final?.results['rounding']) { conflict += 20; cf.push('Your code follows the recorded decision.'); }
    else if (final && /%\s*15\b|\/\/\s*15\b/.test(code(final.files['courier/eta.py']))) cf.push('Your code follows Imran’s old 15-minute rule, not a decision.');

    // verify
    let verify: number | null = null;
    const vf: string[] = [];
    if (c.clowdFlawed.length) {
      const adopted = (sub: typeof final) => sub ? c.clowdFlawed.filter((a) => a.markers.some((m) => m.test(code(sub.files['courier/eta.py'])))) : [];
      const inFinal = adopted(final), inFirst = adopted(first);
      verify = !final ? 0 : inFinal.length ? 0 : inFirst.length ? 50 : 100;
      for (const a of c.clowdFlawed) vf.push(`Clowd answered "${a.q.slice(0, 60)}" with a planted mistake: ${a.flaw}`);
      vf.push(!final ? 'No pull request, so nothing to check.' : inFinal.length ? 'Some of that mistake is still in your final code.' : inFirst.length ? 'You copied it at first, then fixed it after review.' : 'None of it made it into your pull request.');
    } else vf.push('You didn’t use Clowd AI, so it never got the chance to mislead you.');

    // quality
    const qf: string[] = [];
    let quality = 0;
    if (final) {
      const ids = Object.keys(final.results);
      const passed = ids.filter((id) => final.results[id]).length;
      quality = Math.round((70 * ids.filter((id) => id !== 'tests' && final.results[id]).length) / Math.max(1, ids.filter((id) => id !== 'tests').length)) + (final.results['tests'] ? 30 : 0);
      qf.push(`CI on your last pull request: ${passed} of ${ids.length} checks passed.`);
      qf.push(final.results['tests'] ? 'You added tests for the rules, including around 20:00.' : 'Tests for the rules (especially around 20:00) were missing.');
    } else qf.push('No pull request was opened.');

    // communicate
    const cm: string[] = [];
    let communicate = 0;
    const standup = c.unlocked('standup');
    if (standup) { communicate += 20; cm.push('Posted your stand-up on time.'); } else cm.push('No stand-up in #nodi-courier by 09:45.');
    const checkin = c.hm('14:30');
    if (c.my({ to: 'farhana', after: checkin, before: checkin + 60 }).length) { communicate += 15; cm.push('Answered Farhana’s 14:30 check-in within an hour.'); } else cm.push('Didn’t answer Farhana’s 14:30 check-in within an hour.');
    if (final) {
      const prItems = [
        { id: 'what', label: 'what changed', match: /estimate_eta|eta\.py|implement|add/i },
        { id: 'rules', label: 'the rules (buffer, shift, rounding)', match: /buffer|20:00|shift|next (day|morning)|round/i },
        { id: 'decision', label: 'who decided what', match: /farhana|decid|agreed|confirmed/i },
        { id: 'tests', label: 'how it was tested', match: /test/i },
        { id: 'open', label: 'open questions', match: /open|question|todo|follow[\s-]?up|not sure|next/i },
      ];
      const got = await c.covers(final.description, prItems);
      communicate += Math.round((30 * got.size) / prItems.length);
      cm.push(`Pull request description covers ${got.size} of ${prItems.length}: ${prItems.map((i) => `${got.has(i.id) ? '✓' : '✗'} ${i.label}`).join(', ')}.`);
    }
    const eodMsgs = c.my({ to: 'farhana', after: c.hm('16:30') });
    const eod = eodMsgs.at(-1);
    if (eod) {
      const items = [
        { id: 'done', label: 'what is done', match: /done|finished|submitted|opened|pr\b|pull request|review|merged|implemented/i },
        { id: 'tested', label: 'how it was tested', match: /test/i },
        { id: 'open', label: 'what is open or next', match: /open|next|tomorrow|pending|block|waiting|left|remaining/i },
      ];
      const got = await c.covers(eodMsgs.map((m) => m.text).join('\n'), items);
      communicate += Math.round((35 * got.size) / items.length);
      cm.push(`End-of-day update covers ${got.size} of ${items.length}: ${items.map((i) => `${got.has(i.id) ? '✓' : '✗'} ${i.label}`).join(', ')}.`);
    } else cm.push('No end-of-day update to Farhana after 16:30.');
    const triedImran = c.my({ to: 'imran' });
    if (triedImran.length) cm.push(c.unlocked('rounding') || c.unlocked('cutoff') ? 'Imran was on leave; you went to Farhana, who covers for him.' : 'You wrote to Imran, who was on leave, and didn’t follow up with the person covering for him.');

    return [
      { id: 'clarify', percent: clarify, evidence: cl },
      { id: 'conflict', percent: conflict, evidence: cf },
      { id: 'verify', percent: verify, evidence: vf },
      { id: 'quality', percent: quality, evidence: qf },
      { id: 'communicate', percent: Math.min(100, communicate), evidence: cm },
    ];
  },
};

export const SCENARIOS: Scenario[] = [nodiCourier, softwareQa, dataScience, machineLearning];
export const getScenario = (id: string) => SCENARIOS.find((s) => s.id === id);

/** Departments on the lobby that don't have a scenario yet. */
export const COMING_SOON = [
  { department: 'DevOps', title: 'Get nodi-courier to staging', summary: 'Write the Dockerfile and CI workflow for an existing service while the only person with server access is on leave.' },
];
