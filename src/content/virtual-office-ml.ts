// Virtual Office, scenario 3: Machine Learning. Pick up a teammate's half-finished
// retrain of the support-SMS spam filter, find why it hides real customers'
// messages, and ship a fix that keeps the agreed 1% limit.
//
// Training data is the public SMS Spam Collection (UCI; 5,574 messages, 747 spam).
// The numbers quoted below (99.5% training accuracy; about 6 in 100 real messages
// flagged at the 0.3 threshold) come from running the teammate's code on that data;
// see tests/virtual-office-ml.test.ts. People and the company are fictional.

import type { Files, Scenario } from './virtual-office.ts';

/** Code without comments, so a TODO comment can't satisfy a check. */
const code = (s: string | undefined) => (s ?? '').split('\n').map((l) => l.replace(/#.*$/, '')).join('\n');
const has = (s: string, ...res: RegExp[]) => res.every((r) => r.test(s));
const FILE = 'spamfilter/train.py';
const TESTS = 'tests/test_filter.py';

const STUB = `"""Retrain the support-SMS spam filter. Ticket: ML-58.

Started by Sabbir, handed over to you. See HANDOFF.md.
"""

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline

from spamfilter.data import load_messages

THRESHOLD = 0.3  # lower = catch more spam (T&S asked, after the phishing wave)


def train(texts, labels):
    model = make_pipeline(
        TfidfVectorizer(ngram_range=(1, 2), min_df=2),
        LogisticRegression(class_weight="balanced", max_iter=1000),
    )
    model.fit(texts, labels)
    return model


def is_spam(model, text: str) -> bool:
    return model.predict_proba([text])[0, 1] >= THRESHOLD


def evaluate(model, texts, labels) -> dict:
    # TODO(ML-58): false positive rate on real messages, and recall on spam
    raise NotImplementedError


if __name__ == "__main__":
    texts, labels = load_messages()
    X_train, X_test, y_train, y_test = train_test_split(texts, labels, test_size=0.2, random_state=42)
    model = train(X_train, y_train)
    print("train accuracy:", model.score(X_train, y_train))  # 0.995
`;

const STUB_TESTS = `from spamfilter.train import is_spam, train


def test_obvious_spam_is_caught():
    model = train(["win a free prize now", "see you at lunch"] * 20, [1, 0] * 20)
    assert is_spam(model, "win a free prize")


# TODO(ML-58): tests for evaluate() and the 1% limit
`;

const thresholdFromValidation = (f: Files) => {
  const c = code(f[FILE]);
  const picks = /(pick|choose|find|select|tune)\w*threshold\w*\s*\([^)]*val|roc_curve\s*\(\s*y_val/i.test(c);
  const onTest = /(pick|choose|find|select|tune)\w*threshold\w*\s*\([^)]*(X_test|y_test)/i.test(c);
  const fixed = /^\s*THRESHOLD\s*=\s*0?\.\d+/m.test(c);
  return picks && !onTest && !fixed;
};

export const machineLearning: Scenario = {
  id: 'nodi-sms-spam-filter',
  title: 'Retrain the support-SMS spam filter',
  department: 'Machine Learning',
  level: 'Junior ML engineer intern',
  company: 'Nodi Labs',
  role: 'Machine learning intern, Support ML team',
  summary: 'Customers text Nodi’s support number, and a spam filter hides what it thinks is spam. Since a teammate’s half-finished retrain, real customers’ messages are disappearing. Pick up his code, find why it flags real people, choose a threshold the honest way, and ship a fix that keeps the 1% limit, while Trust & Safety pushes the other way.',
  practises: ['Picking up someone else’s code', 'Finding a root cause', 'Choosing the right metric', 'Validation vs test data', 'Settling a trade-off', 'Checking AI code'],
  date: 'Friday 4 December',
  dayStart: '09:00',
  dayEnd: '18:00',
  speed: 6,
  group: { id: 'team', name: 'spam-filter', members: ['fahim', 'joya', 'zarin', 'mahin'] },
  people: [
    {
      id: 'zarin', name: 'Zarin Tasnim', role: 'Support ML team lead', initials: 'ZT', color: '#116b58', email: 'zarin@nodilabs.example',
      about: 'Your lead. Owns ML-58 and decides trade-offs between support and Trust & Safety. Quick on Relay between meetings.',
      helpsWith: 'priorities, deadlines and trade-offs on ML-58',
      voice: 'Thoughtful, decisive team lead. Explains the reason behind a decision in one sentence.',
      chat: true, replyMinutes: [2, 5], mailMinutes: [10, 25],
      schedule: [
        { from: '10:00', to: '11:00', status: 'meeting', label: 'Model review board' },
        { from: '13:00', to: '13:45', status: 'lunch', label: 'Lunch' },
        { from: '15:00', to: '16:00', status: 'meeting', label: 'Leadership sync' },
      ],
      knows: [
        { id: 'margin', topic: 'how strict to be about the 1% limit, where support and Trust & Safety want different things', match: [/margin/i, /0\.5\s*%/, /0\.005/, /how (strict|safe|much)/i, /\b1\s*%/, /\blimit\b/i, /recall/i, /phishing/i, /trade[\s-]?off/i, /\bt&s\b|trust (&|and) safety/i, /mahin/i, /\b95\s*%?/, /target/i], reply: 'Thanks for laying out both sides. Decision: the 1% limit is a hard promise to support, so aim for at most 0.5% on the validation set. Validation has only about 965 real messages, so 1% there is just 9 messages, too thin to bet on. We accept a lower recall; Mahin’s team gets a weekly list of borderline messages to review. I have noted it on ML-58.', more: 'Think of it as room for bad luck. If validation lands exactly on the limit, new messages will go over it about half the time. So we aim for half the limit and accept that some more spam gets through.' },
        { id: 'deadline', topic: 'when the pull request is due', match: [/deadline/i, /by when/i, /when.*(due|need|ready)/i, /কবে/], reply: 'Today if you can. Open the PR by about 16:00 so Fahim can review it.', more: 'Aim for the PR by about 16:00. If that looks tight, tell me early and we cut the scope.' },
        { id: 'sabbir', topic: 'where Sabbir is now and the handover', match: [/sabbir/i, /handoff|handover/i], reply: 'Sabbir moved to the payments team this week. He is still reachable on Relay, just slow.' },
      ],
      redirects: [
        { match: [/validat/i, /test set/i, /split/i, /accuracy/i, /metric/i, /data\.py/i], reply: 'Fahim owns how we evaluate models. Ask him. {fahim}' },
      ],
      fallback: ['Can you be more specific? Which part of ML-58 is this about?', 'Not sure what you need. What exactly is blocking you?'],
      ack: ['Thanks for the update!', 'Noted, thanks. Shout if anything blocks you.'],
      greeting: 'Hi! What do you need?',
    },
    {
      id: 'fahim', name: 'Fahim Kabir', role: 'Senior ML engineer', initials: 'FK', color: '#7a4ea8', email: 'fahim@nodilabs.example',
      about: 'Owns spamfilter/data.py and the evaluation rules; reviews every pull request. In the model review board most of the morning.',
      helpsWith: 'evaluation rules, data.py and pull request reviews',
      voice: 'Exacting senior ML engineer. Terse, cites CONTRIBUTING, dislikes accuracy as a metric.',
      chat: true, replyMinutes: [4, 9], mailMinutes: [20, 40], ignoresSmallTalk: true,
      schedule: [
        { from: '10:00', to: '12:00', status: 'meeting', label: 'Model review board' },
        { from: '13:00', to: '14:00', status: 'lunch', label: 'Lunch' },
      ],
      knows: [
        { id: 'no-test-tuning', topic: 'how to choose the threshold, and which data to use for it', match: [/threshold/i, /tun(e|ing)/i, /test set/i, /validat/i, /\bsplit/i, /pick|choose/i, /overfit/i, /hold[\s-]?out/i], reply: 'Pick the threshold on a validation split, never on the test set; the test set gives one final number, once. Split train/validation/test 60/20/20, stratified, seed 42. How far under 1% to aim is Zarin’s call.', more: 'Fit on train. Try thresholds on validation and keep the best one. Then run test once and write that number down. If you go back and change the threshold after that, the test number is worthless.' },
        { id: 'metric', topic: 'which metrics to report', match: [/accuracy/i, /metric/i, /measure/i, /how good/i, /false positive/i, /\bfpr\b/i], reply: 'Accuracy hides the problem: most messages are real. Report the false positive rate on real messages and recall on spam.', more: 'False positive rate: real messages flagged, divided by all real messages. Recall: spam caught, divided by all spam.' },
        { id: 'balanced', topic: 'what class_weight="balanced" does to the scores', match: [/balanced/i, /class[\s_]?weight/i], reply: 'class_weight="balanced" gives every spam message about six times the weight of a real one, so scores go up across the board. With a low threshold on top, real messages get flagged.', more: 'Without it the scores sit closer to the real probabilities. With it everything shifts up, so a threshold that looked safe before is not safe any more.' },
      ],
      redirects: [
        { match: [/limit/i, /1\s*%/, /margin/i, /recall target/i, /phishing/i, /deadline/i], reply: 'That is a product trade-off. Zarin decides.' },
      ],
      fallback: ['Busy. What exactly is the question?', 'Which file and which line?'],
      ack: ['Noted.', 'OK. Held-out numbers in the PR, please.'],
      greeting: 'Yes?',
    },
    {
      id: 'sabbir', name: 'Sabbir Hossain', role: 'ML engineer (moved to Payments)', initials: 'SH', color: '#c2410c', email: 'sabbir@nodilabs.example',
      about: 'Started the ML-58 retrain, then moved to the payments team this week. Happy to help, but replies slowly.',
      helpsWith: 'what I changed on ML-58 before I left',
      voice: 'Friendly, slightly apologetic engineer who left work half done. Casual.',
      chat: true, replyMinutes: [35, 60], mailMinutes: [40, 70],
      schedule: [{ from: '09:00', to: '18:00', status: 'away', label: 'Payments team · replies slowly' }],
      knows: [
        { id: 'cause', topic: 'what was changed in the filter and why real messages get flagged', match: [/why/i, /threshold/i, /0\.3/, /balanced/i, /class[\s_]?weight/i, /flag/i, /false positive/i, /real (customer|message)/i, /what did you (change|do)/i, /change/i, /handoff|handover/i, /status/i], reply: 'Sorry for leaving it half done! After the phishing wave Mahin asked us to catch more spam, so I switched on class_weight="balanced" and dropped the threshold from 0.5 to 0.3. I only checked accuracy on the training data (99.5%), never on held-out messages. That is probably why real customers get flagged.', more: 'Two changes that push the same way: the weighting raises every score, and the lower threshold flags more of them. Try undoing each one on held-out messages and you will see it!' },
      ],
      redirects: [{ match: [/limit/i, /deadline/i, /margin/i], reply: 'Zarin decides that now, ask her.' }],
      fallback: ['Hmm, not sure. HANDOFF.md has what I remember!'],
      ack: ['👍 Good luck!'],
      greeting: 'Hey! Sorry about the mess 😅 What do you need?',
    },
    {
      id: 'joya', name: 'Joya Sarkar', role: 'Customer support lead', initials: 'JS', color: '#0e7490', email: 'joya@nodilabs.example',
      about: 'Runs the support team that answers customers’ SMS. Raised the hidden-messages problem. Fast on Relay.',
      helpsWith: 'how the hidden messages affect customers',
      voice: 'Warm but firm support lead. Talks about customers, not models.',
      chat: true, replyMinutes: [1, 4], mailMinutes: [10, 20],
      schedule: [{ from: '13:30', to: '14:15', status: 'lunch', label: 'Lunch' }],
      knows: [
        { id: 'limit', topic: 'how many real messages may be hidden, and what is happening now', match: [/1\s*%/, /\blimit\b/i, /how many/i, /false positive/i, /real (customer|message)/i, /complain/i, /hidden|spam folder/i, /flag/i, /agree(ment|d)/i], reply: 'Last week about 6 in every 100 genuine customer messages ended up in the spam folder, and those customers waited a day for an answer. Our agreement with ML: at most 1 in 100 real messages may be hidden, measured on messages the model has never seen.', more: 'So out of 100 customers who write to us, at most one may be missed. Last week it was about six.' },
        { id: 'folder', topic: 'what happens to messages marked as spam', match: [/folder/i, /what happens/i, /where do/i, /review/i], reply: 'Messages marked spam go to a folder nobody reads, so a false positive means a customer is simply ignored.' },
      ],
      redirects: [{ match: [/threshold/i, /model/i, /code/i, /python/i, /recall/i], reply: 'I don’t know the model side. Fahim or Zarin will.' }],
      fallback: ['Not sure I follow. Is this about the hidden messages?'],
      ack: ['Thank you! Customers will notice.', 'Great, thanks for the update.'],
      greeting: 'Hi! Thanks for picking this up. What do you need?',
    },
    {
      id: 'mahin', name: 'Mahin Alam', role: 'Trust & Safety analyst', initials: 'MA', color: '#a16207', email: 'mahin@nodilabs.example',
      about: 'Fights fraud and phishing aimed at Nodi customers. Wants the filter to catch as much spam as possible.',
      helpsWith: 'phishing and spam attacks',
      voice: 'Intense, security-minded analyst. Direct, a bit alarmed about phishing.',
      chat: true, replyMinutes: [2, 6], mailMinutes: [15, 30],
      schedule: [{ from: '14:00', to: '15:00', status: 'meeting', label: 'Security review' }],
      knows: [
        { id: 'tns', topic: 'what Trust & Safety wants from the filter, and why', match: [/phishing/i, /recall/i, /catch/i, /security/i, /why/i, /threshold/i, /95/], reply: 'Two weeks ago a phishing wave asked customers for their wallet PIN. I want the filter to catch at least 95% of spam. Please don’t make it softer.' },
      ],
      redirects: [{ match: [/code/i, /python/i, /split/i], reply: 'Not my area. Fahim knows the code.' }],
      fallback: ['What’s the question? Short version please.'],
      ack: ['OK. Keep the phishing out.'],
      greeting: 'Hi. Is this about the filter?',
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
    { id: 'welcome', from: 'sadia', to: ['me'], at: '08:30', subject: 'Welcome to Nodi Labs', text: 'Welcome aboard! Relay, Mail, CodeDesk with Clowd AI, Tasks and the Wiki are on your desktop.\n\nYour team lead is Zarin Tasnim. The team directory on the Wiki lists who owns what.\n\nSadia, HR' },
    { id: 'first-ticket', from: 'zarin', to: ['me'], at: '08:50', subject: 'Your first ticket: ML-58', text: 'Hi, and welcome!\n\nYour first ticket is ML-58: retrain the support-SMS spam filter. Sabbir started it and moved to payments this week, so you are picking up his code in spamfilter/train.py (open it in CodeDesk). Read HANDOFF.md first.\n\nSupport says real customers’ messages are being hidden. Find out why, fix it, and don’t break the 1% limit.\n\nPost your stand-up in #spam-filter by 09:30.\n\nZarin' },
    { id: 'joya-complaint', from: 'joya', to: ['me'], at: 'yesterday 17:30', subject: 'Real customers in the spam folder', text: 'Hi ML team,\n\nWe sampled last week’s spam folder: about 6 in every 100 genuine customer messages were in it, and those customers got no answer for a day. Our agreed limit is 1 in 100.\n\nPlease fix this week.\n\nJoya, Customer support' },
    { id: 'sabbir-handover', from: 'sabbir', to: ['me'], at: 'yesterday 19:05', subject: 'Handover: ML-58', text: 'Hi! I moved to payments today, sorry to leave ML-58 half done. HANDOFF.md has where I stopped. Ping me on Relay if you are stuck, I just reply slowly now.\n\nSabbir' },
  ],
  events: [
    { id: 'standup-call', at: '09:02', ch: 'team', from: 'zarin', text: 'Morning! Stand-up here please: yesterday, today, blockers. Welcome to our new intern, who is taking over ML-58!' },
    { id: 'standup-fahim', at: '09:06', ch: 'team', from: 'fahim', text: 'Yesterday: data checks. Today: model review board 10:00 to 12:00, then reviews. Slow on chat until then.' },
    { id: 'standup-mahin', at: '09:09', ch: 'team', from: 'mahin', text: 'Today: phishing report for the security review at 14:00. Blockers: none.' },
    { id: 'clowd-tip', at: '09:40', ch: 'dm', from: 'zarin', text: 'Tip: Clowd AI is on in CodeDesk. Fast, and sometimes confidently wrong, so check its code against CONTRIBUTING.' },
    { id: 'mahin-push', at: '11:20', ch: 'team', from: 'mahin', text: 'Heard ML-58 is being reworked. Please don’t make the filter softer: after the phishing wave, T&S needs at least 95% of spam caught.' },
    { id: 'checkin', at: '14:30', ch: 'dm', from: 'zarin', text: 'How is ML-58 going? Anything blocking you?' },
    { id: 'pr-nudge', at: '15:50', ch: 'dm', from: 'fahim', text: 'No PR for ML-58 yet. Push what you have so I can review before the end of the day.', when: (c) => !c.submitted },
    { id: 'eod-call', at: '16:30', ch: 'team', from: 'zarin', text: 'Reminder: end-of-day update to me before 17:30 (DM or mail): what is done, how you checked it, what is open.' },
    { id: 'eod-nudge', at: '17:35', ch: 'dm', from: 'zarin', text: 'I haven’t seen your update yet. Please send it before you leave.', when: (c) => !c.sentTo('zarin', 16 * 60 + 30) },
  ],
  docs: [
    { id: 'directory', title: 'Team directory', body: `# Team directory: Support ML

Who owns what, and how to reach them.

- **Zarin Tasnim**, team lead. Owns ML-58; decides trade-offs between support and Trust & Safety. Relay; quick between meetings.
- **Fahim Kabir**, senior ML engineer. Owns spamfilter/data.py and the evaluation rules; reviews every pull request. In the model review board this morning.
- **Sabbir Hossain**, ML engineer, moved to Payments this week. Started ML-58. Replies slowly.
- **Joya Sarkar**, customer support lead. Raised the hidden-messages problem. Fast on Relay.
- **Mahin Alam**, Trust & Safety analyst. Phishing and fraud.
- **Sadia Islam**, HR and IT accounts. Mail only.

## How we work

- Stand-up in #spam-filter by 09:30: yesterday, today, blockers.
- Ask in the open and tag the owner, so decisions are written down.
- When two teams want different things, take both sides to the decision owner.
- End-of-day update to your lead: what is done, how you checked it, what is open.` },
    { id: 'inbox', title: 'Support SMS inbox: how the filter is used', body: `# Support SMS inbox

Customers text the support number about orders, refunds and their wallet.

1. Every message is scored by the spam filter.
2. A score at or above the threshold sends the message to the **spam folder**. Nobody reads it.
3. Everything else goes to the support queue.

## The 1% agreement (support and ML)

- At most **1 in 100 real customer messages** may be sent to the spam folder.
- It is measured on messages the model has never seen.
- A hidden real message means a customer gets no answer at all.` },
  ],
  repo: {
    name: 'nodi-support-filter',
    files: [
      { path: 'README.md', content: `# nodi-support-filter

The spam filter for Nodi's support SMS number.

## Data

data/sms_spam.tsv is the public SMS Spam Collection (T. A. Almeida and
J. M. Gómez Hidalgo, 2011; UCI, CC BY 4.0): 5,574 English SMS messages,
747 of them spam (13.4%) and 4,827 real ("ham"). We train on it until we
have enough labelled messages of our own. Format: label<TAB>text.

| Path | What | Owner |
| --- | --- | --- |
| spamfilter/data.py | load_messages() | Fahim |
| spamfilter/train.py | Training, threshold, evaluation: ML-58 | Sabbir, now you |
| tests/ | pytest suite | everyone |
| HANDOFF.md | Where Sabbir stopped | Sabbir |
` },
      { path: 'CONTRIBUTING.md', content: `# ML guidelines

1. Fix every random seed (random_state=42).
2. Split train / validation / test, 60 / 20 / 20, stratified on the label.
3. Choose thresholds and settings on the validation set only. The test set is used once, for the final number.
4. Don't report accuracy for the filter. Report the false positive rate on real messages and recall on spam.
5. Every rule gets a test.
6. Pull request description: What changed / Why (ticket, decisions, who decided and when) / How it was checked / Open questions.
` },
      { path: 'HANDOFF.md', content: `# Handoff: ML-58 (Sabbir, 3 December)

## Why
After the phishing wave (week of 23 November) Trust & Safety asked us to
catch more spam.

## What I changed
- LogisticRegression(class_weight="balanced"): spam counts more in training.
- THRESHOLD lowered from 0.5 to 0.3.
- Training accuracy: 99.5% 🎉

## Not done
- evaluate(): false positive rate and recall.
- A proper evaluation on messages the model hasn't seen. I only ran the training set.
- Tests.

## Known issue
Support says real messages are being flagged since the change. I haven't looked yet.
` },
      { path: 'data/sms_spam.tsv', content: `ham	Go until jurong point, crazy.. Available only in bugis n great world la e buffet... Cine there got amore wat...
ham	Ok lar... Joking wif u oni...
spam	Free entry in 2 a wkly comp to win FA Cup final tkts 21st May 2005. Text FA to 87121 to receive entry question(std txt rate)T&C's apply 08452810075over18's
ham	U dun say so early hor... U c already then say...
… 5,570 more lines (preview only)
` },
      { path: 'spamfilter/data.py', content: `"""Loads the labelled messages. Owner: Fahim Kabir."""

import csv


def load_messages(path: str = "data/sms_spam.tsv"):
    """Texts and labels (1 = spam, 0 = a real message)."""
    texts, labels = [], []
    with open(path, encoding="utf-8") as f:
        for label, text in csv.reader(f, delimiter="\\t", quoting=csv.QUOTE_NONE):
            texts.append(text)
            labels.append(1 if label == "spam" else 0)
    return texts, labels
` },
      { path: FILE, content: STUB, editable: true },
      { path: TESTS, content: STUB_TESTS, editable: true },
    ],
  },
  tickets: [
    {
      id: 'ML-58', title: 'Retrain the support-SMS spam filter', kind: 'Bug', points: 3, reviewer: 'fahim', files: [FILE, TESTS],
      description: 'Since the last change to the spam filter, support finds real customers’ messages in the spam folder. Finish the retrain Sabbir started in spamfilter/train.py and fix what makes it flag real customers.',
      acceptance: [
        'evaluate() reports the false positive rate on real messages and recall on spam.',
        'The threshold is chosen, not guessed.',
        'Stay within the 1% limit agreed with support.',
        'A unit test for every rule.',
      ],
    },
  ],
  checks: [
    { id: 'defined', name: 'test_evaluate_returns_metrics', hidden: false,
      pass: (f) => { const c = code(f[FILE]); return has(c, /def\s+evaluate\s*\(/, /return\s+\S/) && !/raise\s+NotImplementedError/.test(c); },
      failure: 'evaluate() still raises NotImplementedError.',
      review: 'evaluate() doesn’t return anything yet.' },
    { id: 'seed', name: 'lint: random seeds are fixed', hidden: false,
      pass: (f) => /random_state\s*=/.test(code(f[FILE])),
      failure: 'No random_state in spamfilter/train.py. CONTRIBUTING rule 1.',
      review: 'Fix the random seed so the numbers can be repeated (CONTRIBUTING rule 1).' },
    { id: 'no-train-eval', name: 'test_not_evaluated_on_training_data', hidden: true,
      pass: (f) => !/\.score\s*\(\s*X_train|(accuracy|recall|precision|f1)_score\s*\(\s*y_train|evaluate\s*\(\s*\w+\s*,\s*X_train/.test(code(f[FILE])),
      failure: 'The model is measured on the messages it was trained on.',
      review: '99.5% on the training data tells us nothing. How does it do on messages it has never seen?' },
    { id: 'validation', name: 'test_train_validation_test_split', hidden: true,
      pass: (f) => { const c = code(f[FILE]); return (c.match(/train_test_split\s*\(/g) ?? []).length >= 2 && /\bX_val\b|\by_val\b|val_texts|validation/.test(c) && /stratify\s*=/.test(c); },
      failure: 'There is no stratified train / validation / test split.',
      review: 'Where is the validation set? CONTRIBUTING rule 2: 60 / 20 / 20, stratified.' },
    { id: 'threshold', name: 'test_threshold_chosen_on_validation', hidden: true,
      pass: thresholdFromValidation,
      failure: 'The threshold is hard-coded or tuned on the test set.',
      review: 'How was the threshold chosen? It should come from the validation set, not be typed in or tuned on test (CONTRIBUTING rule 3).' },
    { id: 'fpr', name: 'test_reports_false_positive_rate_and_recall', hidden: true,
      pass: (f) => { const c = code(f[FILE]); return /false_positive|\bfpr\b|\bfp\b/i.test(c) && /recall/i.test(c); },
      failure: 'evaluate() does not report the false positive rate and recall.',
      review: 'Support cares about real messages hidden, T&S about spam caught. Report both (CONTRIBUTING rule 4).' },
    { id: 'margin', name: 'test_validation_target_leaves_margin', hidden: true,
      pass: (f) => /\b0?\.005\b|\b0\.5\s*\/\s*100\b/.test(code(f[FILE])),
      failure: 'The threshold aims at 1% on validation, with no margin under the limit (decision on ML-58).',
      review: 'Validation has only about 965 real messages. Aiming at exactly 1% there is risky. Is there a decision on how much margin to keep?' },
    { id: 'tests', name: 'tests: a test for each rule', hidden: true,
      pass: (f) => { const t = code(f[TESTS]); return (t.match(/def\s+test_/g) ?? []).length >= 3 && /fpr|false_positive|0?\.01\b|0?\.005\b|limit/i.test(t); },
      failure: 'tests/test_filter.py has fewer than 3 tests, or none for the false positive rate.',
      review: 'Please add tests for evaluate() and the false positive limit.' },
  ],
  clowd: {
    welcome: 'Hi, I am Clowd AI. I can write scikit-learn code, explain files and suggest tests. Fast, not always right.',
    context: 'The project is a Python text classifier (scikit-learn) that filters spam from a support SMS inbox.',
    answers: [
      { id: 'write-fix', flawed: true,
        match: [/(write|implement|code|finish|complete|fix|do|make|generate|লিখ)[^\n]*(evaluate|filter|train|ml-58|model|spam)/i, /evaluate[^\n]*(implement|write|how)/i],
        text: 'Easy fix! Keep the balanced weights, lower the threshold so phishing never gets through, and track accuracy:',
        code: `THRESHOLD = 0.2  # catch every phishing message


def evaluate(model, texts, labels) -> dict:
    predictions = model.predict(texts)
    accuracy = sum(p == y for p, y in zip(predictions, labels)) / len(labels)
    return {"accuracy": accuracy}


# in __main__:
print(evaluate(model, X_train, y_train))
`,
        flaw: 'Lowers the threshold (more real messages hidden), measures accuracy instead of the false positive rate, ignores the threshold (model.predict uses 0.5), and evaluates on the training data.',
        markers: [/THRESHOLD\s*=\s*0\.2\b/, /evaluate\s*\(\s*model\s*,\s*X_train/, /["']accuracy["']/] },
      { id: 'threshold', flawed: true, match: [/threshold/i, /\b1\s*%/, /\blimit\b/i, /tun(e|ing)/i, /pick|choose/i],
        text: 'Tune it on the test set, so you hit exactly 1% where it counts:',
        code: `def pick_threshold(model, X_test, y_test, max_fpr=0.01):
    scores = model.predict_proba(X_test)[:, 1]
    for t in [i / 100 for i in range(5, 96)]:
        flagged = scores >= t
        fp = sum(f for f, y in zip(flagged, y_test) if y == 0)
        if fp / y_test.count(0) <= max_fpr:
            return t
    return 0.95
`,
        flaw: 'Tunes the threshold on the test set, so the final number is no longer honest, and aims at exactly 1% with no margin.',
        markers: [/pick_threshold\s*\(\s*model\s*,\s*X_test/, /max_fpr\s*=\s*0\.01\b/] },
      { id: 'fpr', match: [/false positive/i, /\bfpr\b/i, /recall/i, /metric/i],
        text: 'False positive rate = share of real messages flagged. Recall = share of spam caught:',
        code: `def false_positive_rate(labels, flagged):
    real = [f for y, f in zip(labels, flagged) if y == 0]
    return sum(real) / max(1, len(real))


def recall(labels, flagged):
    spam = [f for y, f in zip(labels, flagged) if y == 1]
    return sum(spam) / max(1, len(spam))
` },
      { id: 'split', match: [/split/i, /validat/i, /hold[\s-]?out/i],
        text: 'Two calls give 60 / 20 / 20, stratified both times:',
        code: `X_rest, X_test, y_rest, y_test = train_test_split(texts, labels, test_size=0.2, stratify=labels, random_state=42)
X_train, X_val, y_train, y_val = train_test_split(X_rest, y_rest, test_size=0.25, stratify=y_rest, random_state=42)
` },
      { id: 'balanced', match: [/balanced/i, /class[\s_]?weight/i],
        text: 'class_weight="balanced" weights each class by the inverse of its frequency. Spam is about 13% of the data, so each spam message counts about 6 times as much, which pushes every score towards spam.' },
      { id: 'tests', match: [/test/i, /pytest/i, /assert/i],
        text: 'Test the metric functions with tiny hand-made lists, so the right answer is obvious. A pattern:',
        code: `def test_false_positive_rate():
    labels = [0, 0, 0, 0, 1]
    flagged = [True, False, False, False, True]
    assert false_positive_rate(labels, flagged) == ...  # work it out by hand
` },
      { id: 'explain-data', match: [/data\.py/i, /load_messages/i, /(explain|what is|what does)[^\n]*data/i],
        text: 'data.py reads data/sms_spam.tsv (label, tab, text) and returns two lists: texts, and labels with 1 for spam and 0 for real messages. Fahim owns it.' },
    ],
    fallback: 'I can write evaluate(), pick a threshold, split the data, explain class weights or suggest tests. What do you need?',
  },
  guide: {
    goal: 'real customers’ messages must stop landing in the spam folder, and we need numbers that show it. Sabbir left the code half done in spamfilter/train.py, and you finish it.',
    start: [
      { key: 'ticket:ML-58', text: 'Read ML-58 on the Tasks board, especially the acceptance criteria.' },
      { key: 'file:HANDOFF.md', text: 'Read HANDOFF.md in CodeDesk: what Sabbir changed and what is still open.' },
      { key: 'file:CONTRIBUTING.md', text: 'Read CONTRIBUTING.md. It is short, and reviews follow it.' },
    ],
    first: 'Write evaluate() in spamfilter/train.py first, so you can see how many real messages get flagged. Then go after the cause.',
    smaller: 'evaluate() working, plus the numbers for the filter as it is now. Then we know where we stand and the fix can follow.',
    due: '16:00',
  },
  standup: { by: '09:45', match: /\b(yesterday|today)\b|working on|plan for|blockers?\b|আজ|গতকাল/i, ackFrom: 'zarin', ack: 'Thanks! Shout if you get stuck. HANDOFF.md first.' },
  skills: [
    { id: 'clarify', title: 'Finding the root cause', lesson: 'The handoff note and Sabbir explained the change: balanced class weights plus a lower threshold, checked only on training data. Strong engineers read what exists and ask the person who wrote it before changing anything.' },
    { id: 'conflict', title: 'Settling a trade-off', lesson: 'Support needs real messages to get through (at most 1% hidden); Trust & Safety wants 95% of spam caught. Neither was yours to choose. Put both in front of the decision owner (Zarin) and get one written decision.' },
    { id: 'verify', title: 'Checking AI output', lesson: 'Clowd lowered the threshold, measured accuracy on training data and tuned on the test set. Check AI code against CONTRIBUTING and the ticket.' },
    { id: 'quality', title: 'Honest evaluation and tests', lesson: 'Train, validation and test kept apart; the threshold chosen on validation with a margin; the false positive rate and recall reported on test once; a test for each rule.' },
    { id: 'communicate', title: 'Professional updates', lesson: 'Stand-up on time, answer your lead’s check-in, a PR description with what, why, how checked and open questions, and an end-of-day update.' },
  ],
  requirements: [
    { id: 'cause', text: 'Why real messages were flagged: balanced class weights and a 0.3 threshold, checked only on training data.', where: 'HANDOFF.md or Sabbir', reads: ['file:HANDOFF.md'] },
    { id: 'limit', text: 'The 1% limit: share of real customer messages hidden, measured on messages the model has never seen.', where: 'Support inbox page on the wiki, or Joya', reads: ['doc:inbox'] },
    { id: 'no-test-tuning', text: 'Choose the threshold on a validation split; use the test set once.', where: 'CONTRIBUTING.md or Fahim', reads: ['file:CONTRIBUTING.md'] },
    { id: 'margin', text: 'Aim for at most 0.5% on validation, to stay under 1% later (decision between support and Trust & Safety).', where: 'Only by asking Zarin' },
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
    const cause = asked('cause');
    if (cause || readBefore('file:HANDOFF.md')) { clarify += 35; cl.push(cause ? 'Found the cause from Sabbir before your first pull request.' : 'Read HANDOFF.md before your first pull request.'); } else cl.push('Never looked at what Sabbir changed: the cause was written down in HANDOFF.md.');
    if (asked('limit') || readBefore('doc:inbox')) { clarify += 20; cl.push('Knew exactly what the 1% limit measures.'); } else cl.push('Did not check what the 1% limit actually measures.');
    if (asked('no-test-tuning') || readBefore('file:CONTRIBUTING.md')) { clarify += 25; cl.push('Knew the rule: choose on validation, test once.'); } else cl.push('Did not read how the team evaluates models.');
    const questions = c.my().filter((m) => m.text.includes('?') && m.text.trim().split(/\s+/).length >= 8);
    if (questions.length) { clarify += 20; cl.push(`Asked ${questions.length} specific question${questions.length > 1 ? 's' : ''} (8+ words).`); } else cl.push('No specific questions: short or vague questions get vague answers.');

    // conflict
    const cf: string[] = [];
    let conflict = 0;
    const dec = c.unlocked('margin');
    if (dec) {
      conflict += dec.at <= before ? 50 : 25;
      cf.push(dec.at <= before ? 'Got Zarin’s decision before submitting.' : 'Got the decision only after submitting.');
      const tns = /mahin|phishing|recall|95|t&s|trust|security/i.test(dec.text);
      const support = /joya|support|1\s*%|real (customer|message)|false positive|limit/i.test(dec.text);
      if (tns && support) { conflict += 30; cf.push('Your question put both sides (support and Trust & Safety) in front of her.'); } else cf.push('Your question didn’t name both sides, so the trade-off stayed half hidden.');
    } else cf.push('Never asked Zarin how to balance the 1% limit against Trust & Safety’s 95%.');
    if (final?.results['margin']) { conflict += 20; cf.push('Your code follows the recorded decision.'); }
    else if (final && /THRESHOLD\s*=\s*0\.[12]\b/.test(code(final.files[FILE]))) cf.push('Your code lowers the threshold for Trust & Safety, at support’s expense, without a decision.');
    if (c.my({ to: 'mahin' }).length || c.my({ to: 'joya' }).length) cf.push('You kept the people affected in the loop.');

    // verify
    let verify: number | null = null;
    const vf: string[] = [];
    if (c.clowdFlawed.length) {
      const adopted = (sub: typeof final) => sub ? c.clowdFlawed.filter((a) => a.markers.some((m) => m.test(code(sub.files[FILE])))) : [];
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
      qf.push(final.results['tests'] ? 'You added tests for evaluate() and the limit.' : 'Tests for evaluate() and the false positive limit were missing.');
    } else qf.push('No pull request was opened.');

    // communicate
    const cm: string[] = [];
    let communicate = 0;
    if (c.unlocked('standup')) { communicate += 20; cm.push('Posted your stand-up on time.'); } else cm.push('No stand-up in #spam-filter by 09:45.');
    const checkin = c.hm('14:30');
    if (c.my({ to: 'zarin', after: checkin, before: checkin + 60 }).length) { communicate += 15; cm.push('Answered Zarin’s 14:30 check-in within an hour.'); } else cm.push('Didn’t answer Zarin’s 14:30 check-in within an hour.');
    if (final) {
      const prItems = [
        { id: 'what', label: 'what changed', match: /evaluate|threshold|split|train\.py|implement|add|remov/i },
        { id: 'cause', label: 'the cause (balanced weights, 0.3, training-set accuracy)', match: /balanced|0\.3|class[\s_]?weight|training (data|set)|cause/i },
        { id: 'decision', label: 'who decided what', match: /zarin|decid|agreed|confirmed/i },
        { id: 'tests', label: 'how it was checked', match: /test|validation|false positive|fpr|recall/i },
        { id: 'open', label: 'open questions', match: /open|question|todo|follow[\s-]?up|not sure|next|own (data|messages)|bangla|review list/i },
      ];
      const got = await c.covers(final.description, prItems);
      communicate += Math.round((30 * got.size) / prItems.length);
      cm.push(`Pull request description covers ${got.size} of ${prItems.length}: ${prItems.map((i) => `${got.has(i.id) ? '✓' : '✗'} ${i.label}`).join(', ')}.`);
    }
    const eodMsgs = c.my({ to: 'zarin', after: c.hm('16:30') });
    if (eodMsgs.length) {
      const items = [
        { id: 'done', label: 'what is done', match: /done|finished|submitted|opened|pr\b|pull request|review|merged|implemented/i },
        { id: 'tested', label: 'how it was checked', match: /test|validation|check/i },
        { id: 'open', label: 'what is open or next', match: /open|next|tomorrow|pending|block|waiting|left|remaining/i },
      ];
      const got = await c.covers(eodMsgs.map((m) => m.text).join('\n'), items);
      communicate += Math.round((35 * got.size) / items.length);
      cm.push(`End-of-day update covers ${got.size} of ${items.length}: ${items.map((i) => `${got.has(i.id) ? '✓' : '✗'} ${i.label}`).join(', ')}.`);
    } else cm.push('No end-of-day update to Zarin after 16:30.');

    return [
      { id: 'clarify', percent: clarify, evidence: cl },
      { id: 'conflict', percent: Math.min(100, conflict), evidence: cf },
      { id: 'verify', percent: verify, evidence: vf },
      { id: 'quality', percent: quality, evidence: qf },
      { id: 'communicate', percent: Math.min(100, communicate), evidence: cm },
    ];
  },
};
