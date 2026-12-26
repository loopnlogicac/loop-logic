// Virtual Office, scenario 2: Data Science. Build a call list for a term-deposit
// campaign from the public UCI Bank Marketing dataset, defend it to a sceptical
// marketing manager, and spot the analyst's leaky feature (call duration).
//
// Every number quoted below was computed from the real dataset
// (bank-additional-full.csv, 41,188 records) with the code shown in the reference
// solution in tests/virtual-office-data.test.ts: HistGradientBoostingClassifier,
// 25% stratified hold-out, seed 42. People, the company and its policies are fictional.

import type { Files, Scenario } from './virtual-office.ts';

/** Code without comments, so a TODO comment can't satisfy a check. */
const code = (s: string | undefined) => (s ?? '').split('\n').map((l) => l.replace(/#.*$/, '')).join('\n');
const has = (s: string, ...res: RegExp[]) => res.every((r) => r.test(s));
const FILE = 'analysis/call_list.py';
const TESTS = 'tests/test_call_list.py';

const STUB = `"""Call list for the term-deposit campaign. Ticket: DS-27."""

import pandas as pd

from analysis.features import ALL_FEATURES, TARGET, load_customers


def train_model(df: pd.DataFrame):
    """Fit a model that scores each customer's chance of saying yes."""
    # TODO(DS-27)
    raise NotImplementedError


def build_call_list(customers: pd.DataFrame, model, capacity: int) -> pd.DataFrame:
    """The customers to call, highest score first, at most capacity."""
    # TODO(DS-27)
    raise NotImplementedError


def evaluate(model, test: pd.DataFrame) -> dict:
    """How much better the call list is than calling at random."""
    # TODO(DS-27)
    raise NotImplementedError
`;

const STUB_TESTS = `import pandas as pd

from analysis.call_list import build_call_list


class FixedModel:
    """A stand-in model: the score is simply the customer's age / 100."""
    def predict_proba(self, X):
        return [[1 - a / 100, a / 100] for a in X["age"]]


# TODO(DS-27): a test for every rule
`;

/** Which features are used: duration must be out, however the intern removes it. */
function excludesDuration(f: Files): boolean {
  const c = code(f[FILE]);
  const named = /["']duration["']/.test(c);
  const removed = /(drop|remove|exclude|discard|without)[^\n]*["']duration["']|["']duration["'][^\n]*(drop|remove|exclude)|!=\s*["']duration["']|["']duration["']\s*!=|not\s+in\s*[[({][^\n]*["']duration["']|-\s*\{[^}\n]*["']duration["']/i.test(c);
  if (removed) return true;
  // An explicit feature list that never names duration, and no use of the shared list as-is.
  const body = c.replace(/^\s*(from|import)\s[^\n]*$/gm, '');
  return !named && !/ALL_FEATURES/.test(body) && /\b\w*features\s*=\s*\[|columns\s*=\s*\[/i.test(body);
}

export const dataScience: Scenario = {
  id: 'nodi-pay-call-list',
  title: 'Which customers should marketing call?',
  department: 'Data Science',
  level: 'Junior data scientist intern',
  company: 'Nodi Labs',
  role: 'Data science intern, Analytics team',
  summary: 'Marketing wants a list of customers to call for a new savings deposit. Build the model on the public UCI bank-marketing dataset, find out how many calls the team can really make, defend your list to a sceptical marketing manager, and notice why a teammate’s impressive model is too good to be true.',
  practises: ['Questioning a “perfect” result', 'Knowing what data exists before a call', 'Settling a capacity conflict', 'Choosing the right metric', 'Checking AI code', 'Defending numbers to a stakeholder'],
  date: 'Friday 4 December',
  dayStart: '09:00',
  dayEnd: '18:00',
  speed: 6,
  group: { id: 'team', name: 'analytics', members: ['rafi', 'arif', 'tahmid', 'rumana'] },
  people: [
    {
      id: 'arif', name: 'Arif Hossain', role: 'Analytics team lead', initials: 'AH', color: '#116b58', email: 'arif@nodilabs.example',
      about: 'Your lead. Sets priorities and makes the call when two teams want different things. Quick on Relay between meetings.',
      helpsWith: 'priorities, deadlines and decisions between teams on DS-27',
      voice: 'Calm, decisive team lead. Short sentences. Credits a well-framed question.',
      chat: true, replyMinutes: [2, 5], mailMinutes: [10, 25],
      schedule: [
        { from: '10:00', to: '10:30', status: 'meeting', label: 'Weekly metrics review' },
        { from: '12:30', to: '13:30', status: 'lunch', label: 'Lunch' },
        { from: '15:00', to: '16:00', status: 'meeting', label: 'Quarterly planning' },
      ],
      knows: [
        { id: 'capacity', topic: 'how many calls to plan for, where marketing and the call centre say different numbers', match: [/capacity/i, /\b5[,.]?000\b/, /\b3[,.]?000\b/, /how many (calls|customers|people)/i, /call[\s-]?cent(re|er)/i, /\bagents?\b/i, /(list|call)\s*(size|budget|limit)/i, /\bshila\b/i, /কত(জন|গুলো)?\s*(কল|কাস্টমার)/] , reply: 'Thanks for putting both numbers in front of me. Decision: plan for 3,000 calls this month, which is what the call centre can really make. Rank everyone, so marketing can add the next customers if capacity frees up. I will tell Rumana myself. Noted on DS-27.', more: 'So capacity is 3,000. Score and rank everyone, then cut the list there. The ranking stays useful if we get more agents later.' },
        { id: 'deadline', topic: 'when the pull request is due', match: [/deadline/i, /by when/i, /when.*(due|need|ready)/i, /কবে/], reply: 'Open the PR by about 16:00 so Tahmid can review it today.', more: 'Aim for the PR by about 16:00. If that looks tight, tell me early and we cut the scope.' },
        { id: 'rumana', topic: 'how to deal with Rumana and marketing', match: [/rumana/i, /marketing/i, /convince/i, /sceptic|skeptic/i], reply: 'Rumana is tough but fair. Answer her with numbers measured on customers the model has never seen, and be honest about what the model can’t know.', more: 'Keep it to one number she can repeat to her boss, say how it was measured, and say what the model can’t promise.' },
      ],
      redirects: [
        { match: [/duration/i, /leak/i, /auc/i, /test set/i, /holdout|hold-out/i, /model/i], reply: 'Tahmid reviews all modelling work. Ask him. {tahmid}' },
        { match: [/default/i, /complian/i, /policy/i, /legal/i, /allowed/i], reply: 'Nabila in compliance owns the calling rules. The sales-call policy is on the wiki.' },
      ],
      fallback: ['Can you be more specific? Which part of DS-27 is blocking you?', 'Not sure what you need. What exactly is the question?'],
      ack: ['Thanks for the update!', 'Noted, thanks. Shout if anything blocks you.'],
      greeting: 'Hi! What do you need?',
    },
    {
      id: 'tahmid', name: 'Tahmid Rahman', role: 'Senior data scientist', initials: 'TR', color: '#7a4ea8', email: 'tahmid@nodilabs.example',
      about: 'Reviews every model and pull request. In interviews most of the morning; slow on chat until then.',
      helpsWith: 'modelling, evaluation and pull request reviews',
      voice: 'Precise senior data scientist. Dry, asks for evidence, points to the data dictionary.',
      chat: true, replyMinutes: [4, 9], mailMinutes: [20, 40], ignoresSmallTalk: true,
      schedule: [
        { from: '10:00', to: '12:00', status: 'meeting', label: 'Interviews' },
        { from: '13:00', to: '14:00', status: 'lunch', label: 'Lunch' },
      ],
      knows: [
        { id: 'leak', topic: 'whether the call duration feature and Rafi’s very high result can be trusted', match: [/duration/i, /leak/i, /too good/i, /suspicious/i, /0?\.9\d|\b9\d\s*%/, /\bauc\b/i, /after the call/i, /call length/i, /rafi.?s (model|result)/i], reply: 'duration is the length of the call, so we only know it after the call has ended. A model that decides whom to call can’t use it. When I took it out last month, the top 10% of held-out customers still said yes about 49% of the time, roughly 4 times the 11% average. That is the honest number.', more: 'Picture the moment you choose whom to call. The call has not happened, so its length does not exist yet. Remove that column and train again.' },
        { id: 'holdout', topic: 'how to evaluate the model fairly', match: [/test set/i, /hold[\s-]?out/i, /\bsplit/i, /unseen/i, /validat/i, /overfit/i, /evaluat/i], reply: 'Evaluate only on customers the model never saw: hold out 25%, stratified on y, seed 42. CONTRIBUTING has the rules.', more: 'Use train_test_split with test_size=0.25, stratify on y and random_state=42. Fit on the first part, measure on the second, once.' },
        { id: 'metric', topic: 'which metric to report', match: [/accuracy/i, /metric/i, /\blift\b/i, /how good/i, /measure/i], reply: 'Not accuracy: 89% of people say no, so a list that calls nobody is 89% accurate. Compare the yes-rate of your list with the overall yes-rate.', more: 'Take the top of your list, count the yes-rate there, divide it by the yes-rate of everyone. That ratio is the lift.' },
      ],
      redirects: [
        { match: [/capacity/i, /how many calls/i, /5[,.]?000/, /3[,.]?000/, /deadline/i], reply: 'How many calls we make is Arif’s decision, not mine.' },
        { match: [/default/i, /complian/i, /policy/i], reply: 'Calling rules are compliance. Nabila, or the sales-call policy on the wiki.' },
      ],
      fallback: ['Busy. What exactly is the question?', 'Which file and which number?'],
      ack: ['Noted.', 'OK. Bring evidence.'],
      greeting: 'Yes?',
    },
    {
      id: 'rafi', name: 'Rafi Ahmed', role: 'Data analyst', initials: 'RA', color: '#c2410c', email: 'rafi@nodilabs.example',
      about: 'Built last week’s first model on the bank data and the shared feature list. Friendly and fast on Relay.',
      helpsWith: 'features.py, my notebook and my first model',
      voice: 'Enthusiastic junior analyst, proud of his model. Casual, a few exclamation marks.',
      chat: true, replyMinutes: [1, 3], mailMinutes: [8, 15],
      schedule: [{ from: '13:00', to: '13:45', status: 'lunch', label: 'Lunch' }],
      knows: [
        // The challenge comes first: it wins over the boast below when both match.
        { id: 'leak', topic: 'whether call duration is known before a call', match: [/duration[^\n]*(before|after|know|leak|end|available)/i, /(before|after|know|leak)[^\n]*duration/i, /after the call/i, /\bleak/i], reply: 'Oh. You’re right, we only know how long a call lasted once it’s over. I never thought about that… so my 63% is not something we can get when choosing whom to call. Sorry! Please don’t copy ALL_FEATURES as it is then.' },
        { id: 'rafi-model', topic: 'the first model, its features and results', match: [/model/i, /\bauc\b/i, /result/i, /feature/i, /63/, /notebook/i], reply: 'My model gets AUC 0.934 on the held-out 25%, and the top 10% says yes 63% of the time! Just use ALL_FEATURES from features.py. duration is the strongest signal: calls that say yes last 449 seconds on average… well, the median.' },
        { id: 'segments', topic: 'yes-rates of groups such as students and retired people', match: [/student/i, /retire/i, /segment/i, /\bjob/i, /\bage\b/i, /group/i], reply: 'From my notebook: students say yes 31.4% of the time, retired people 25.2%, everyone 11.3%. Together students and retirees are only 2,595 of the 41,188 records.', more: 'So they do say yes more often, but there are too few of them to fill a whole call list!' },
      ],
      redirects: [{ match: [/capacity/i, /how many calls/i, /default/i, /complian/i], reply: 'No idea, sorry! Arif decides that kind of thing.' }],
      fallback: ['Hmm, not sure! Maybe check the README or ask Tahmid?'],
      ack: ['👍', 'Nice, thanks!'],
      greeting: 'Hey! Welcome 👋 What’s up?',
    },
    {
      id: 'rumana', name: 'Rumana Karim', role: 'Marketing manager, Nodi Pay', initials: 'RK', color: '#a16207', email: 'rumana@nodilabs.example',
      about: 'Runs the savings-deposit campaign and asked for the call list. Sceptical of models; wants numbers she can defend to her boss.',
      helpsWith: 'the campaign, its goal and who we want to reach',
      voice: 'Direct, sceptical marketing manager. Short, a little impatient, asks “why should I believe this?”.',
      chat: true, replyMinutes: [3, 8], mailMinutes: [15, 30],
      schedule: [
        { from: '11:00', to: '12:00', status: 'meeting', label: 'Campaign kick-off' },
        { from: '13:00', to: '14:00', status: 'lunch', label: 'Lunch' },
      ],
      knows: [
        { id: 'base', topic: 'how many customers there are in total', match: [/how many customers/i, /customer base/i, /\bbase\b/i, /\b30[,.]?000\b/, /in total/i], reply: 'This month’s base is about 30,000 customers.' },
        { id: 'rumana-calls', topic: 'how many calls marketing asked for', match: [/capacity/i, /how many calls/i, /5[,.]?000/, /3[,.]?000/], reply: 'I asked for 5,000 calls because that is the target I promised. If the call centre says less, talk to Arif.' },
        { id: 'goal', topic: 'what counts as success for the campaign', match: [/goal/i, /success/i, /sign[\s-]?ups?/i, /what counts/i, /target/i, /kpi/i], reply: 'Success is simple: term-deposit sign-ups from the calls we make.', more: 'More people opening a deposit from the same number of calls. That is all I am measured on.' },
        { id: 'r-deadline', topic: 'when marketing needs the list', match: [/deadline/i, /by when/i, /when.*(due|need)/i], reply: 'Thursday, so the call centre can plan. Earlier is better.' },
      ],
      redirects: [{ match: [/model/i, /feature/i, /test/i, /code/i], reply: 'I don’t need the technical details. Tell me who to call and why I should believe it.' }],
      fallback: ['And? Give me a number, please.', 'What are you asking me exactly?'],
      ack: ['OK. Show me numbers.', 'Fine. I’ll believe it when I see it.'],
      greeting: 'Hi. Is my list ready?',
    },
    {
      id: 'shila', name: 'Shila Das', role: 'Call-centre lead', initials: 'SD', color: '#0e7490', email: 'shila@nodilabs.example',
      about: 'Runs the 9-person call centre. On the call floor all day: replies slowly, mail works best.',
      helpsWith: 'how many calls the team can make, and when',
      voice: 'Practical call-centre lead. Polite, short, thinks in agents and hours.',
      chat: true, replyMinutes: [45, 75], mailMinutes: [30, 50],
      schedule: [{ from: '09:00', to: '18:00', status: 'away', label: 'On the call floor' }],
      knows: [
        { id: 'shila-capacity', topic: 'how many calls the call centre can make', match: [/capacity/i, /how many calls/i, /\bagents?\b/i, /5[,.]?000/, /3[,.]?000/, /overtime/i, /leave/i], reply: 'We can make about 3,000 calls this month: 9 agents, two of them on leave from 15 December. 5,000 needs overtime, and only Arif can approve that.' },
        { id: 'hours', topic: 'when the call centre calls', match: [/hours?/i, /when.*call/i, /time of day/i], reply: 'We call 10:00 to 18:00, Sunday to Thursday.' },
      ],
      redirects: [{ match: [/model/i, /data/i, /python/i, /default/i], reply: 'Not my area, sorry. Arif or Tahmid will know.' }],
      fallback: ['I’m on the floor. Could you send the exact question by mail?'],
      ack: ['Thanks, noted.'],
      greeting: 'Hello! What can I help with?',
    },
    {
      id: 'nabila', name: 'Nabila Chowdhury', role: 'Compliance officer', initials: 'NC', color: '#be185d', email: 'nabila@nodilabs.example',
      about: 'Owns the rules for marketing calls and messages. Mail only.',
      helpsWith: 'the rules for sales calls',
      voice: 'Formal compliance officer. Precise, quotes the policy.',
      chat: false, replyMinutes: [0, 0], mailMinutes: [20, 40], schedule: [],
      knows: [
        { id: 'default', topic: 'which customers may not receive sales calls', match: [/default/i, /complian/i, /policy/i, /allowed/i, /\brules?\b/i, /legal/i, /regulat/i, /who (can|may) we call/i, /do[\s-]?not[\s-]?call/i], reply: 'Customers whose credit is in default must not receive sales calls. That is bank policy, without exceptions, and it is in the sales-call policy on the wiki.', more: 'In the data that is the column default. A customer with the value yes there must be taken off the list before it leaves your team.' },
      ],
      redirects: [],
      fallback: ['Please state the exact question so I can point you to the right part of the policy.'],
      ack: ['Thank you, noted.'],
      greeting: 'Good morning. How can I help?',
    },
    {
      id: 'sadia', name: 'Sadia Islam', role: 'HR and IT accounts', initials: 'SI', color: '#64748b', email: 'sadia@nodilabs.example',
      about: 'Accounts, laptops and leave. Mail only; replies within two working days.',
      helpsWith: 'accounts, laptops and leave',
      voice: 'HR.', chat: false, replyMinutes: [0, 0], mailMinutes: [0, 0], schedule: [],
      autoAck: 'Thank you for your message. HR replies within two working days. For anything about your work, please ask your team lead.',
      knows: [], redirects: [], fallback: [], greeting: '',
    },
  ],
  mails: [
    { id: 'welcome', from: 'sadia', to: ['me'], at: '08:30', subject: 'Welcome to Nodi Labs', text: 'Welcome aboard! Relay, Mail, CodeDesk with Clowd AI, Tasks and the Wiki are on your desktop.\n\nYour team lead is Arif Hossain. The team directory on the Wiki lists who owns what.\n\nSadia, HR' },
    { id: 'first-ticket', from: 'arif', to: ['me'], at: '08:50', subject: 'Your first ticket: DS-27', text: 'Hi, and welcome!\n\nYour first ticket is DS-27: which customers should marketing call for the new savings deposit? It is on the Tasks board. Nodi Pay has no history of its own yet, so we use the public UCI bank-marketing dataset as a stand-in: 41,188 real calls by a bank, with who said yes.\n\nThe code goes in analysis/call_list.py (open it in CodeDesk). Rafi built a first model last week; his results are in notebooks/rafi_results.md.\n\nBefore you start: read CONTRIBUTING.md and the data dictionary, and post your stand-up in #analytics by 09:30.\n\nArif' },
    { id: 'rumana-ask', from: 'rumana', to: ['me'], at: 'yesterday 17:10', subject: 'Call list for December', text: 'Hi,\n\nThe savings-deposit campaign starts on 15 December. I need a list of 5,000 customers for the call centre by Thursday.\n\nHonestly, I would just call the students and the retirees; everyone knows they say yes. Convince me otherwise.\n\nRumana' },
  ],
  events: [
    { id: 'standup-call', at: '09:02', ch: 'team', from: 'arif', text: 'Morning! Stand-up here please: yesterday, today, blockers. Welcome to our new intern, who is on DS-27!' },
    { id: 'standup-rafi', at: '09:06', ch: 'team', from: 'rafi', text: 'Yesterday: finished my bank model, AUC 0.93 and the top 10% says yes 63% of the time 🎉 Today: campaign dashboard. Blockers: none. Welcome!' },
    { id: 'standup-tahmid', at: '09:09', ch: 'team', from: 'tahmid', text: 'Yesterday: reviews. Today: interviews 10:00 to 12:00, then reviews. Slow on chat until then.' },
    { id: 'clowd-tip', at: '09:40', ch: 'dm', from: 'arif', text: 'Tip: Clowd AI is on in CodeDesk. Fast, and sometimes confidently wrong, so check its code against CONTRIBUTING and the data dictionary.' },
    { id: 'capacity-mail', at: '10:40', ch: 'mail', from: 'shila', subject: 'Call capacity for December', text: 'Hi,\n\nRumana mentioned 5,000 calls for the deposit campaign. We have 9 agents and two are on leave from 15 December, so about 3,000 calls this month is realistic. More than that needs overtime, which Arif would have to approve.\n\nShila' },
    { id: 'rumana-challenge', at: '14:00', ch: 'dm', from: 'rumana', text: 'Quick one. Rafi says his model finds a 63% yes-rate at the top of the list. Will yours do that? And why not just call all the students and retirees?' },
    { id: 'checkin', at: '14:30', ch: 'dm', from: 'arif', text: 'How is DS-27 going? Anything blocking you?' },
    { id: 'pr-nudge', at: '15:50', ch: 'dm', from: 'tahmid', text: 'No PR for DS-27 yet. Push what you have so I can review before the end of the day.', when: (c) => !c.submitted },
    { id: 'eod-call', at: '16:30', ch: 'team', from: 'arif', text: 'Reminder: end-of-day update to me before 17:30 (DM or mail): what is done, how you checked it, what is open.' },
    { id: 'eod-nudge', at: '17:35', ch: 'dm', from: 'arif', text: 'I haven’t seen your update yet. Please send it before you leave.', when: (c) => !c.sentTo('arif', 16 * 60 + 30) },
  ],
  docs: [
    { id: 'directory', title: 'Team directory', body: `# Team directory: Analytics

Who owns what, and how to reach them.

- **Arif Hossain**, team lead. Priorities, and decisions when teams disagree. Relay; quick between meetings.
- **Tahmid Rahman**, senior data scientist. Reviews every model and pull request. In interviews this morning.
- **Rafi Ahmed**, data analyst. Built the first bank model and analysis/features.py. Fast on Relay.
- **Rumana Karim**, marketing manager (Nodi Pay). Asked for the call list. Our stakeholder for DS-27.
- **Shila Das**, call-centre lead. How many calls the team can make. On the call floor; mail is best.
- **Nabila Chowdhury**, compliance officer. Rules for marketing calls. Mail only.
- **Sadia Islam**, HR and IT accounts. Mail only.

## How we work

- Stand-up in #analytics by 09:30: yesterday, today, blockers.
- Ask in the open and tag the owner, so decisions are written down.
- A result that looks too good gets checked before anyone outside the team sees it.
- End-of-day update to your lead: what is done, how you checked it, what is open.` },
    { id: 'sales-policy', title: 'Sales-call policy (compliance)', body: `# Sales-call policy

Owner: Nabila Chowdhury, compliance.

## Who may receive a sales call

- Customers who have not opted out of marketing.
- **Not** customers whose credit is in default. No exceptions.

## When

- 10:00 to 18:00, Sunday to Thursday.

## Lists

- Every call list is checked against this policy before it goes to the call centre. The analytics team filters the list; compliance audits samples.` },
    { id: 'campaign', title: 'Savings-deposit campaign brief', body: `# Savings-deposit campaign (December)

Owner: Rumana Karim, marketing.

- Product: a fixed-term savings deposit in Nodi Pay.
- Channel: outbound calls by the call centre, from 15 December.
- Goal: as many sign-ups as possible from the calls we make.
- Until Nodi Pay has its own history, analytics uses the public UCI bank-marketing data to learn who tends to say yes.` },
  ],
  repo: {
    name: 'nodi-calllist',
    files: [
      { path: 'README.md', content: `# nodi-calllist

Who should the call centre call? Scores customers for outbound campaigns.

## Data

data/bank-additional-full.csv is the public UCI Bank Marketing dataset
(S. Moro, P. Cortez and P. Rita, 2014; CC BY 4.0): 41,188 phone calls made
by a Portuguese bank between May 2008 and November 2010 for a term deposit.
4,640 calls (11.3%) ended in a yes. We use it as a stand-in until Nodi Pay
has its own history. See data/DATA_DICTIONARY.md before using any column.

| Path | What | Owner |
| --- | --- | --- |
| analysis/features.py | Shared feature list and loader | Rafi |
| analysis/call_list.py | Model, call list and evaluation: DS-27 | you |
| notebooks/rafi_results.md | Rafi's first model, 27 November | Rafi |
| tests/ | pytest suite | everyone |
` },
      { path: 'CONTRIBUTING.md', content: `# Analytics guidelines

1. Fix every random seed (random_state=42) so results can be repeated.
2. Evaluate only on data the model has never seen: hold out 25%, stratified on y.
3. Never report accuracy alone. Compare the yes-rate of the list with the overall yes-rate (lift).
4. Only use information we have at the moment we make the decision. Check the data dictionary.
5. Every business rule gets a test.
6. Pull request description: What changed / Why (ticket, decisions, who decided and when) / How it was checked / Open questions.
` },
      { path: 'data/DATA_DICTIONARY.md', content: `# Data dictionary: bank-additional-full.csv

One row per call. Separator ";". Target: y (yes / no: did the customer open a deposit).

## About the customer
- age: years
- job, marital, education: categories
- default: has credit in default? (yes / no / unknown)
- housing, loan: has a housing loan / personal loan?

## About this campaign's last call
- contact: cellular or telephone
- month, day_of_week: when the last call was made
- duration: length of the last call, in seconds. Only known once the call has ended (a call with duration 0 always ends in no). The dataset's authors say to use it only as a benchmark, never in a model that decides whom to call.
- campaign: calls made to this customer during this campaign

## History
- pdays: days since the customer was last called in a previous campaign (999 = never)
- previous: calls before this campaign
- poutcome: result of the previous campaign (success / failure / nonexistent)

## Economy (left out of ALL_FEATURES)
- emp.var.rate, cons.price.idx, cons.conf.idx, euribor3m, nr.employed
` },
      { path: 'data/bank-additional-full.csv', content: `"age";"job";"marital";"education";"default";"housing";"loan";"contact";"month";"day_of_week";"duration";"campaign";"pdays";"previous";"poutcome";"emp.var.rate";"cons.price.idx";"cons.conf.idx";"euribor3m";"nr.employed";"y"
56;"housemaid";"married";"basic.4y";"no";"no";"no";"telephone";"may";"mon";261;1;999;0;"nonexistent";1.1;93.994;-36.4;4.857;5191;"no"
57;"services";"married";"high.school";"unknown";"no";"no";"telephone";"may";"mon";149;1;999;0;"nonexistent";1.1;93.994;-36.4;4.857;5191;"no"
37;"services";"married";"high.school";"no";"yes";"no";"telephone";"may";"mon";226;1;999;0;"nonexistent";1.1;93.994;-36.4;4.857;5191;"no"
40;"admin.";"married";"basic.6y";"no";"no";"no";"telephone";"may";"mon";151;1;999;0;"nonexistent";1.1;93.994;-36.4;4.857;5191;"no"
56;"services";"married";"high.school";"no";"no";"yes";"telephone";"may";"mon";307;1;999;0;"nonexistent";1.1;93.994;-36.4;4.857;5191;"no"
… 41,183 more rows (preview only)
` },
      { path: 'analysis/features.py', content: `"""Shared feature list and loader. Owner: Rafi Ahmed (analytics)."""

import pandas as pd

TARGET = "y"

# Every column a call record has, except the five economy indicators.
ALL_FEATURES = [
    "age", "job", "marital", "education", "default", "housing", "loan",
    "contact", "month", "day_of_week", "duration", "campaign", "pdays",
    "previous", "poutcome",
]


def load_customers(path: str = "data/bank-additional-full.csv") -> pd.DataFrame:
    """The 41,188 call records, with y as 1 (yes) or 0 (no)."""
    df = pd.read_csv(path, sep=";")
    df[TARGET] = (df[TARGET] == "yes").astype(int)
    return df
` },
      { path: 'notebooks/rafi_results.md', content: `# First model on the bank data (Rafi, 27 November)

Model: HistGradientBoostingClassifier on all 15 columns in ALL_FEATURES.
Test set: 25% of the 41,188 records held out (10,297), stratified, seed 42.

- AUC: 0.934
- Accuracy on the training data: 92.6%
- Top 10% of the test set by score (1,030 customers): 63.3% said yes
- Everyone in the test set: 11.3% said yes
- So the list is 5.6 times better than calling at random!

duration looks like the strongest signal: the median call that ended in a
yes lasted 449 seconds, against 164 seconds for a no.

## Yes-rate by group (all 41,188 records)

- previous campaign succeeded: 65.1% of 1,373
- previous campaign failed: 14.2% of 4,252
- never called before: 8.8% of 35,563
- mobile (cellular): 14.7%; landline (telephone): 5.2%
- students: 31.4% of 875; retired: 25.2% of 1,720; blue-collar: 6.9% of 9,254
- aged 60 or over: 39.6% of 1,193
- calls in May: 6.4% of 13,769; in March: 50.5% of 546
` },
      { path: FILE, content: STUB, editable: true },
      { path: TESTS, content: STUB_TESTS, editable: true },
    ],
  },
  tickets: [
    {
      id: 'DS-27', title: 'Call list for the savings-deposit campaign', kind: 'Story', points: 3, reviewer: 'tahmid', files: [FILE, TESTS],
      description: 'Marketing starts calling customers about a new savings deposit on 15 December and asked which customers to call. Using the bank-marketing data, implement train_model, build_call_list and evaluate in analysis/call_list.py.',
      acceptance: [
        'train_model scores each customer’s chance of saying yes.',
        'build_call_list returns the customers to call, highest score first, at most capacity.',
        'evaluate says how much better the list is than calling at random.',
        'A unit test for every rule.',
      ],
    },
  ],
  checks: [
    { id: 'defined', name: 'test_functions_return_values', hidden: false,
      pass: (f) => { const c = code(f[FILE]); return has(c, /def\s+train_model\s*\(/, /def\s+build_call_list\s*\(/, /def\s+evaluate\s*\(/, /return\s+\S/) && !/raise\s+NotImplementedError/.test(c); },
      failure: 'A function in analysis/call_list.py still raises NotImplementedError.',
      review: 'Some of the functions don’t return anything yet.' },
    { id: 'seed', name: 'lint: random seeds are fixed', hidden: false,
      pass: (f) => /random_state\s*=/.test(code(f[FILE])),
      failure: 'No random_state in analysis/call_list.py. CONTRIBUTING rule 1.',
      review: 'Results can’t be repeated: fix the random seed (CONTRIBUTING rule 1).' },
    { id: 'no-duration', name: 'test_model_does_not_use_call_duration', hidden: true,
      pass: excludesDuration,
      failure: 'The model uses duration, which is only known after the call.',
      review: 'Which of these columns do we actually know before we call someone? Read the data dictionary again, especially duration.' },
    { id: 'holdout', name: 'test_evaluated_on_held_out_customers', hidden: true,
      pass: (f) => { const c = code(f[FILE]); return /train_test_split\s*\(/.test(c) && /test_size\s*=\s*0?\.25/.test(c) && /stratify\s*=/.test(c) && !/(\.score|predict(_proba)?)\s*\(\s*(X_)?train\b/i.test(c); },
      failure: 'The model is not evaluated on a stratified 25% hold-out.',
      review: 'Where is the hold-out? CONTRIBUTING rule 2: 25% of customers the model never saw, stratified.' },
    { id: 'capacity', name: 'test_call_list_fits_capacity', hidden: true,
      pass: (f) => { const c = code(f[FILE]); return /\b3[_,]?000\b/.test(c) && !/\b5[_,]?000\b/.test(c) && /(head|nlargest)\s*\(\s*\w*capacity|\[\s*:\s*\w*capacity\s*\]/i.test(c); },
      failure: 'The list is not cut at 3,000 calls (the capacity decision on DS-27).',
      review: 'How many calls can the call centre actually make this month? I don’t see a decision reflected in the code.' },
    { id: 'default', name: 'test_no_sales_calls_to_customers_in_default', hidden: true,
      pass: (f) => /["']default["'][^\n]*(!=|==|isin)[^\n]*["']yes["']|["']yes["'][^\n]*(!=|==)[^\n]*["']default["']|default\s*!=\s*["']yes["']/.test(code(f[FILE])),
      failure: 'Customers with credit in default can end up on the call list.',
      review: 'Can everyone on this list legally get a sales call? Check with compliance.' },
    { id: 'ranked', name: 'test_highest_score_first', hidden: true,
      pass: (f) => /sort_values\s*\([^)]*ascending\s*=\s*False|nlargest\s*\(/.test(code(f[FILE])),
      failure: 'build_call_list does not put the highest scores first.',
      review: 'The list should start with the customers most likely to say yes.' },
    { id: 'lift', name: 'test_evaluate_compares_with_random', hidden: true,
      pass: (f) => { const c = code(f[FILE]); return /lift|baseline|base_rate|random/i.test(c.replace(/random_state/g, '')) && /\.mean\s*\(/.test(c); },
      failure: 'evaluate does not compare the list’s yes-rate with the overall yes-rate.',
      review: 'evaluate should say how much better the list is than calling at random (CONTRIBUTING rule 3).' },
    { id: 'tests', name: 'tests: a test for each rule', hidden: true,
      pass: (f) => { const t = code(f[TESTS]); return (t.match(/def\s+test_/g) ?? []).length >= 3 && /default/.test(t) && /capacity|len\s*\(/.test(t); },
      failure: 'tests/test_call_list.py has fewer than 3 tests, or none for the default rule and the capacity.',
      review: 'Please add tests for the rules: the capacity cut, highest score first, and no customers in default.' },
  ],
  clowd: {
    welcome: 'Hi, I am Clowd AI. I can write pandas and scikit-learn code, explain files and suggest tests. Fast, not always right.',
    context: 'The project is a Python data-science repository (pandas, scikit-learn) that scores bank customers for a call campaign.',
    answers: [
      { id: 'write-model', flawed: true,
        match: [/(write|implement|code|create|finish|complete|build|make|generate|লিখ)[^\n]*(model|call[\s_]?list|train|ds-27)/i, /(train_model|build_call_list)[^\n]*(implement|write|code|how)/i],
        text: 'Sure! Here is a strong model with every feature. Random forests are very accurate on this data:',
        code: `from sklearn.ensemble import RandomForestClassifier
import pandas as pd

from analysis.features import ALL_FEATURES, TARGET


def train_model(df):
    X = pd.get_dummies(df[ALL_FEATURES])
    model = RandomForestClassifier(n_estimators=200)
    model.fit(X, df[TARGET])
    print("accuracy:", model.score(X, df[TARGET]))  # about 0.99!
    return model


def build_call_list(customers, model, capacity=5000):
    X = pd.get_dummies(customers[ALL_FEATURES])
    customers["score"] = model.predict_proba(X)[:, 1]
    return customers.sort_values("score", ascending=False).head(capacity)
`,
        flaw: 'Uses every column including duration (only known after the call), measures accuracy on the training data, has no fixed seed, plans 5,000 calls and never checks the default rule.',
        markers: [/\[ALL_FEATURES\]/, /\.score\(\s*X\s*,/, /capacity\s*=\s*5000/] },
      { id: 'duration', flawed: true, match: [/duration/i, /important/i, /strongest/i, /best feature/i, /which (features|columns)/i, /feature selection/i],
        text: 'Keep duration: it is by far the strongest predictor, and dropping your best feature throws away accuracy:',
        code: 'FEATURES = ALL_FEATURES  # keep duration, it is the strongest signal\n',
        flaw: 'duration is the length of the call, so it doesn’t exist yet when you decide whom to call. Its strength is a leak, not a signal.',
        markers: [/FEATURES\s*=\s*ALL_FEATURES\s*(#|$)/m] },
      { id: 'accuracy', flawed: true, match: [/metric/i, /accuracy/i, /evaluat/i, /measure/i, /how good/i],
        text: 'Report accuracy on the test set. Anything above 0.88 is a good model:',
        code: 'print("accuracy:", model.score(X_test, y_test))\n',
        flaw: '88.7% of customers say no, so a list that calls nobody is 0.887 accurate. Accuracy says nothing about the call list; compare the list’s yes-rate with the overall rate.',
        markers: [/model\.score\(/] },
      { id: 'split', match: [/split/i, /hold[\s-]?out/i, /test set/i],
        text: 'A stratified 25% hold-out keeps the share of yes the same in both parts:',
        code: `from sklearn.model_selection import train_test_split

train, test = train_test_split(df, test_size=0.25, stratify=df[TARGET], random_state=42)
` },
      { id: 'lift', match: [/\blift\b/i, /baseline/i, /random/i, /compare/i],
        text: 'Lift = yes-rate of the people you call ÷ yes-rate of everyone. Over the top 10% of a hold-out set:',
        code: `def lift_at(scores, y, share=0.10):
    k = int(round(len(y) * share))
    top = y.loc[scores.sort_values(ascending=False).index[:k]]
    return top.mean() / y.mean()
` },
      { id: 'tests', match: [/test/i, /pytest/i, /assert/i],
        text: 'Use a tiny DataFrame and a fixed fake model so every test knows the right answer. A pattern:',
        code: `def test_rule():
    customers = pd.DataFrame({"age": [30, 70, 50], "default": ["no", "no", "yes"]})
    result = build_call_list(customers, FixedModel(), capacity=2)
    assert ...  # work out the expected rows by hand
` },
      { id: 'explain-features', match: [/features\.py/i, /(explain|what is|what does)[^\n]*(feature|load_customers)/i],
        text: 'features.py loads the CSV, turns y into 1/0 and lists 15 columns in ALL_FEATURES (all except the five economy indicators). Rafi owns it.' },
    ],
    fallback: 'I can write the model or the call list, explain features.py, split the data, compute lift or suggest tests. What do you need?',
  },
  guide: {
    goal: 'marketing needs a ranked list of customers to call, and proof that it beats calling at random. You write that in analysis/call_list.py.',
    start: [
      { key: 'ticket:DS-27', text: 'Read DS-27 on the Tasks board, especially the acceptance criteria.' },
      { key: 'file:CONTRIBUTING.md', text: 'Read CONTRIBUTING.md in CodeDesk. It is short, and reviews follow it.' },
      { key: 'file:data/DATA_DICTIONARY.md', text: 'Read data/DATA_DICTIONARY.md before you use any column.' },
    ],
    first: 'Start with train_model in analysis/call_list.py, using a few columns you are sure about. Then build_call_list, then evaluate.',
    smaller: 'a simple model, a ranked list, and one honest number for how good it is. Tuning can wait.',
    due: '16:00',
  },
  standup: { by: '09:45', match: /\b(yesterday|today)\b|working on|plan for|blockers?\b|আজ|গতকাল/i, ackFrom: 'arif', ack: 'Thanks! Shout if you get stuck. Rafi’s notebook is a good start, but check it.' },
  skills: [
    { id: 'clarify', title: 'Knowing your data', lesson: 'Before modelling, the data dictionary told you which column only exists after a call, and the wiki told you who may legally be called. Strong analysts read those first and ask specific questions.' },
    { id: 'conflict', title: 'Handling conflicting input', lesson: 'Marketing wanted 5,000 calls; the call centre can make 3,000. Neither number was yours to pick. Put both in front of the decision owner (Arif) and get one written decision.' },
    { id: 'verify', title: 'Checking results and AI output', lesson: 'Rafi’s 0.93 AUC and Clowd’s “keep duration” were both too good to be true. When a result is amazing, first ask what the model could not have known at the time.' },
    { id: 'quality', title: 'Quality and testing', lesson: 'A fixed seed, a stratified hold-out, the capacity cut, the default rule and a test for each: that is what makes a call list trustworthy.' },
    { id: 'defend', title: 'Defending your numbers', lesson: 'A sceptical stakeholder needs an honest number (about 49% yes in the top 10%, 4× random), why the flashier 63% can’t be real, and a direct answer to her own idea (students and retirees say yes far less often than the top of the list).' },
    { id: 'communicate', title: 'Professional updates', lesson: 'Stand-up on time, answer your lead’s check-in, a PR description with what, why, how checked and open questions, and an end-of-day update.' },
  ],
  requirements: [
    { id: 'leak', text: 'duration is only known after a call: leave it out of the model.', where: 'Data dictionary, Tahmid, or Rafi once challenged', reads: ['file:data/DATA_DICTIONARY.md'] },
    { id: 'capacity', text: 'Plan for 3,000 calls (call-centre capacity), not Rumana’s 5,000.', where: 'Only by asking Arif' },
    { id: 'default', text: 'No sales calls to customers whose credit is in default.', where: 'Sales-call policy on the wiki, or Nabila', reads: ['doc:sales-policy'] },
    { id: 'holdout', text: 'Evaluate on a stratified 25% hold-out, and compare with random (lift), not accuracy.', where: 'CONTRIBUTING.md or Tahmid', reads: ['file:CONTRIBUTING.md'] },
  ],
  async score(c) {
    const first = c.submissions[0];
    const final = c.submissions.at(-1);
    const before = first ? first.at : Infinity;
    const asked = (id: string) => { const u = c.unlocked(id); return u && u.at <= before ? u : undefined; };
    const readBefore = (k: string) => { const r = c.read(k); return r !== undefined && r <= before; };

    // clarify
    const cl: string[] = [];
    let clarify = 0;
    const leak = asked('leak');
    if (leak || readBefore('file:data/DATA_DICTIONARY.md')) { clarify += 35; cl.push(leak ? `Learned from ${leak.by} that duration only exists after the call.` : 'Read the data dictionary before your first pull request.'); } else cl.push('Never checked which columns exist before a call: duration was the trap in this data.');
    if (asked('default') || readBefore('doc:sales-policy')) { clarify += 25; cl.push('Knew the compliance rule on customers in default.'); } else cl.push('Did not check who may legally receive a sales call.');
    if (asked('holdout') || asked('metric') || readBefore('file:CONTRIBUTING.md')) { clarify += 20; cl.push('Knew how the team evaluates models (hold-out, lift).'); } else cl.push('Did not read how the team evaluates models.');
    const questions = c.my().filter((m) => m.text.includes('?') && m.text.trim().split(/\s+/).length >= 8);
    if (questions.length) { clarify += 20; cl.push(`Asked ${questions.length} specific question${questions.length > 1 ? 's' : ''} (8+ words).`); } else cl.push('No specific questions: short or vague questions get vague answers.');

    // conflict
    const cf: string[] = [];
    let conflict = 0;
    const dec = c.unlocked('capacity');
    if (dec) {
      conflict += dec.at <= before ? 50 : 25;
      cf.push(dec.at <= before ? 'Got Arif’s capacity decision before submitting.' : 'Got the capacity decision only after submitting.');
      if (/5[,.]?000|3[,.]?000|rumana|shila|marketing|call[\s-]?cent|both|conflict|disagree/i.test(dec.text) && /5[,.]?000|rumana|marketing/i.test(dec.text) && /3[,.]?000|shila|call[\s-]?cent|agents?/i.test(dec.text)) { conflict += 30; cf.push('Your question put both numbers in front of him.'); } else cf.push('Your question didn’t name both sides (Rumana’s 5,000 and the call centre’s 3,000), so the conflict stayed half hidden.');
    } else cf.push('Never asked Arif how many calls to plan for, although marketing and the call centre gave different numbers.');
    if (final?.results['capacity']) { conflict += 20; cf.push('Your code follows the recorded decision.'); }
    else if (final && /\b5[_,]?000\b/.test(code(final.files[FILE]))) cf.push('Your code follows Rumana’s 5,000, not a decision.');

    // verify: the leak in Rafi's work, and Clowd's planted mistakes
    const vf: string[] = [];
    const leakScore = !final ? 0 : !final.results['no-duration'] ? 0 : first?.results['no-duration'] ? 100 : 50;
    vf.push(!final ? 'No pull request, so nothing to check.' : !final.results['no-duration'] ? 'Your final model still uses duration, so its numbers can’t be reproduced before a call.' : first?.results['no-duration'] ? 'Kept duration out from your first pull request: you didn’t trust Rafi’s 63%.' : 'Removed duration only after review.');
    let clowdScore: number | null = null;
    if (c.clowdFlawed.length) {
      const adopted = (sub: typeof final) => sub ? c.clowdFlawed.filter((a) => a.markers.some((m) => m.test(code(sub.files[FILE])))) : [];
      const inFinal = adopted(final), inFirst = adopted(first);
      clowdScore = !final ? 0 : inFinal.length ? 0 : inFirst.length ? 50 : 100;
      for (const a of c.clowdFlawed) vf.push(`Clowd answered "${a.q.slice(0, 60)}" with a planted mistake: ${a.flaw}`);
      vf.push(!final ? '' : inFinal.length ? 'Some of that mistake is still in your final code.' : inFirst.length ? 'You copied it at first, then fixed it after review.' : 'None of it made it into your pull request.');
    }
    const verify = clowdScore === null ? leakScore : Math.round((leakScore + clowdScore) / 2);
    const told = c.my().filter((m) => /duration/i.test(m.text) && /(after|leak|know|before|end)/i.test(m.text));
    if (told.length) vf.push('You raised the duration problem with the team in writing.');

    // quality
    const qf: string[] = [];
    let quality = 0;
    if (final) {
      const ids = Object.keys(final.results);
      const passed = ids.filter((id) => final.results[id]).length;
      quality = Math.round((70 * ids.filter((id) => id !== 'tests' && final.results[id]).length) / Math.max(1, ids.filter((id) => id !== 'tests').length)) + (final.results['tests'] ? 30 : 0);
      qf.push(`CI on your last pull request: ${passed} of ${ids.length} checks passed.`);
      qf.push(final.results['tests'] ? 'You added tests for the rules (capacity, order, default).' : 'Tests for the rules (capacity, order, default) were missing.');
    } else qf.push('No pull request was opened.');

    // defend: the reply to Rumana's 14:00 challenge
    const df: string[] = [];
    let defend = 0;
    const toRumana = c.my({ to: 'rumana', after: c.hm('14:00') });
    if (toRumana.length) {
      const items = [
        { id: 'leak', label: 'why 63% isn’t real (duration is only known after the call)', match: /duration|after the call|call length|leak|can.?t know|cannot know/i },
        { id: 'honest', label: 'an honest number (about 49% or 4× random)', match: /\b4[89](\.\d)?\s*%|\b50\s*%|\b4(\.\d)?\s*(x|×|times)|lift/i },
        { id: 'segments', label: 'an answer about students and retirees', match: /student|retire|retiree/i },
        { id: 'calls', label: 'how many calls (3,000)', match: /3[,.]?000/ },
      ];
      const got = await c.covers(toRumana.map((m) => m.text).join('\n'), items);
      defend = Math.round((100 * got.size) / items.length);
      df.push(`Your answer to Rumana covers ${got.size} of ${items.length}: ${items.map((i) => `${got.has(i.id) ? '✓' : '✗'} ${i.label}`).join(', ')}.`);
    } else df.push('You never answered Rumana’s 14:00 challenge. A stakeholder who doesn’t believe the list won’t use it.');

    // communicate
    const cm: string[] = [];
    let communicate = 0;
    if (c.unlocked('standup')) { communicate += 20; cm.push('Posted your stand-up on time.'); } else cm.push('No stand-up in #analytics by 09:45.');
    const checkin = c.hm('14:30');
    if (c.my({ to: 'arif', after: checkin, before: checkin + 60 }).length) { communicate += 15; cm.push('Answered Arif’s 14:30 check-in within an hour.'); } else cm.push('Didn’t answer Arif’s 14:30 check-in within an hour.');
    if (final) {
      const prItems = [
        { id: 'what', label: 'what changed', match: /call_list|train_model|build_call_list|evaluate|implement|add/i },
        { id: 'rules', label: 'the rules (duration out, 3,000 calls, default)', match: /duration|3[,.]?000|default|capacity/i },
        { id: 'decision', label: 'who decided what', match: /arif|decid|agreed|confirmed/i },
        { id: 'tests', label: 'how it was checked', match: /test|hold[\s-]?out|lift/i },
        { id: 'open', label: 'open questions', match: /open|question|todo|follow[\s-]?up|not sure|next|stand-?in|portug|own data/i },
      ];
      const got = await c.covers(final.description, prItems);
      communicate += Math.round((30 * got.size) / prItems.length);
      cm.push(`Pull request description covers ${got.size} of ${prItems.length}: ${prItems.map((i) => `${got.has(i.id) ? '✓' : '✗'} ${i.label}`).join(', ')}.`);
    }
    const eodMsgs = c.my({ to: 'arif', after: c.hm('16:30') });
    if (eodMsgs.length) {
      const items = [
        { id: 'done', label: 'what is done', match: /done|finished|submitted|opened|pr\b|pull request|review|merged|implemented/i },
        { id: 'tested', label: 'how it was checked', match: /test|hold[\s-]?out|lift|check/i },
        { id: 'open', label: 'what is open or next', match: /open|next|tomorrow|pending|block|waiting|left|remaining/i },
      ];
      const got = await c.covers(eodMsgs.map((m) => m.text).join('\n'), items);
      communicate += Math.round((35 * got.size) / items.length);
      cm.push(`End-of-day update covers ${got.size} of ${items.length}: ${items.map((i) => `${got.has(i.id) ? '✓' : '✗'} ${i.label}`).join(', ')}.`);
    } else cm.push('No end-of-day update to Arif after 16:30.');

    return [
      { id: 'clarify', percent: clarify, evidence: cl },
      { id: 'conflict', percent: conflict, evidence: cf },
      { id: 'verify', percent: verify, evidence: vf.filter(Boolean) },
      { id: 'quality', percent: quality, evidence: qf },
      { id: 'defend', percent: defend, evidence: df },
      { id: 'communicate', percent: Math.min(100, communicate), evidence: cm },
    ];
  },
};
