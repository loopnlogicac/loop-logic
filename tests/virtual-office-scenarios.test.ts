import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore } from '../src/store/store.ts';
import { VirtualOfficeService, hm } from '../src/app/virtual-office.ts';
import { COMING_SOON, SCENARIOS, getScenario, type Files, type Scenario } from '../src/content/virtual-office.ts';

// The Data Science and Machine Learning days. The reference solutions below are the
// exact Python files that were run on the real public datasets (UCI Bank Marketing,
// bank-additional-full.csv; SMS Spam Collection), and their pytest suites passed:
//   call list: top 10% of the 25% hold-out says yes 49.5% of the time vs 11.3% (4.4x);
//   with duration (Rafi's model) it is 63.3%, AUC 0.934.
//   spam filter: Sabbir's setup (balanced, 0.3) flags 6.4% of real held-out messages;
//   the reference picks 0.39 on validation (FPR 0.31%) and gets 0.0% FPR / 83.9% recall on test.

const DS_GOOD = `"""Call list for the term-deposit campaign. Ticket: DS-27."""

import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.model_selection import train_test_split

from analysis.features import ALL_FEATURES, TARGET, load_customers

# duration is only known after the call ends (data dictionary; Tahmid, 4 Dec).
FEATURES = [f for f in ALL_FEATURES if f != "duration"]
CAPACITY = 3000  # call-centre capacity this month; Arif decided 3,000, not 5,000
SEED = 42


def _encode(df: pd.DataFrame, columns=None) -> pd.DataFrame:
    X = pd.get_dummies(df[FEATURES]).astype(float)
    return X if columns is None else X.reindex(columns=columns, fill_value=0)


def train_model(df: pd.DataFrame):
    """Fit a model that scores each customer's chance of saying yes."""
    X = _encode(df)
    model = HistGradientBoostingClassifier(random_state=SEED)
    model.fit(X, df[TARGET])
    model.columns_ = list(X.columns)
    return model


def score(model, customers: pd.DataFrame) -> pd.Series:
    return pd.Series(model.predict_proba(_encode(customers, model.columns_))[:, 1], index=customers.index)


def build_call_list(customers: pd.DataFrame, model, capacity: int = CAPACITY) -> pd.DataFrame:
    """The customers to call, highest score first, at most capacity."""
    allowed = customers[customers["default"] != "yes"]  # compliance: no sales calls to customers in default
    ranked = allowed.assign(score=score(model, allowed)).sort_values("score", ascending=False)
    return ranked.head(capacity)


def evaluate(model, test: pd.DataFrame, share: float = 0.10) -> dict:
    """Yes-rate of the top share of held-out customers, against calling at random."""
    k = int(round(len(test) * share))
    top = build_call_list(test, model, capacity=k)
    baseline = test[TARGET].mean()
    rate = top[TARGET].mean()
    return {"calls": k, "list_rate": rate, "baseline": baseline, "lift": rate / baseline}


if __name__ == "__main__":
    df = load_customers()
    train, test = train_test_split(df, test_size=0.25, stratify=df[TARGET], random_state=SEED)
    model = train_model(train)
    print(evaluate(model, test))
`;

const DS_TESTS = `import pandas as pd

from analysis.call_list import CAPACITY, FEATURES, build_call_list


class FixedModel:
    """A stand-in model: the score is simply the customer's age / 100."""
    columns_ = None

    def predict_proba(self, X):
        return [[1 - a / 100, a / 100] for a in X["age"]]


def customers():
    return pd.DataFrame({"age": [30, 70, 50, 90], "default": ["no", "no", "no", "yes"]})


def patched(monkeypatch):
    monkeypatch.setattr("analysis.call_list.score", lambda model, df: pd.Series([a / 100 for a in df["age"]], index=df.index))


def test_highest_score_first(monkeypatch):
    patched(monkeypatch)
    result = build_call_list(customers(), FixedModel(), capacity=3)
    assert list(result["age"]) == [70, 50, 30]


def test_list_is_cut_at_capacity(monkeypatch):
    patched(monkeypatch)
    assert len(build_call_list(customers(), FixedModel(), capacity=2)) == 2
    assert CAPACITY == 3000


def test_no_customers_in_default(monkeypatch):
    patched(monkeypatch)
    result = build_call_list(customers(), FixedModel(), capacity=10)
    assert "yes" not in set(result["default"])


def test_duration_is_not_a_feature():
    assert "duration" not in FEATURES
`;

const ML_GOOD = `"""Retrain the support-SMS spam filter. Ticket: ML-58. Started by Sabbir, finished by the intern."""

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline

from spamfilter.data import load_messages

SEED = 42
LIMIT = 0.01  # at most 1 in 100 real customer messages may be hidden (support)
TARGET_FPR = 0.005  # aim for 0.5% on validation to stay under 1% later (Zarin, 4 Dec)


def train(texts, labels):
    model = make_pipeline(
        TfidfVectorizer(ngram_range=(1, 2), min_df=2),
        LogisticRegression(max_iter=1000, random_state=SEED),
    )
    model.fit(texts, labels)
    return model


def is_spam(model, text: str, threshold: float) -> bool:
    return model.predict_proba([text])[0, 1] >= threshold


def false_positive_rate(labels, flagged) -> float:
    real = [f for y, f in zip(labels, flagged) if y == 0]
    return sum(real) / max(1, len(real))


def recall(labels, flagged) -> float:
    spam = [f for y, f in zip(labels, flagged) if y == 1]
    return sum(spam) / max(1, len(spam))


def pick_threshold(model, X_val, y_val, target=TARGET_FPR) -> float:
    """The lowest threshold whose false positive rate on validation is at most target."""
    scores = model.predict_proba(X_val)[:, 1]
    for t in np.arange(0.05, 0.96, 0.01):
        if false_positive_rate(y_val, scores >= t) <= target:
            return round(float(t), 2)
    return 0.95


def evaluate(model, texts, labels, threshold) -> dict:
    flagged = model.predict_proba(texts)[:, 1] >= threshold
    return {"fpr": false_positive_rate(labels, flagged), "recall": recall(labels, flagged)}


if __name__ == "__main__":
    texts, labels = load_messages()
    X_rest, X_test, y_rest, y_test = train_test_split(texts, labels, test_size=0.2, stratify=labels, random_state=SEED)
    X_train, X_val, y_train, y_val = train_test_split(X_rest, y_rest, test_size=0.25, stratify=y_rest, random_state=SEED)
    model = train(X_train, y_train)
    threshold = pick_threshold(model, X_val, y_val)
    print("threshold", threshold, "validation", evaluate(model, X_val, y_val, threshold))
    print("test (once)", evaluate(model, X_test, y_test, threshold))
`;

const ML_TESTS = `from spamfilter.train import TARGET_FPR, LIMIT, false_positive_rate, is_spam, recall, train


def test_obvious_spam_is_caught():
    model = train(["win a free prize now", "see you at lunch"] * 20, [1, 0] * 20)
    assert is_spam(model, "win a free prize", 0.5)


def test_false_positive_rate_counts_only_real_messages():
    labels = [0, 0, 0, 0, 1]
    flagged = [True, False, False, False, True]
    assert false_positive_rate(labels, flagged) == 0.25


def test_recall_counts_only_spam():
    assert recall([1, 1, 0], [True, False, True]) == 0.5


def test_validation_target_leaves_margin_under_the_limit():
    assert TARGET_FPR < LIMIT == 0.01
`;

const DS_PR = `## What changed
Implemented train_model, build_call_list and evaluate in analysis/call_list.py.

## Why
DS-27. duration is left out: it is only known after the call ends (data dictionary, confirmed by Tahmid), so Rafi's 63% can't be reproduced when choosing whom to call. Arif decided this morning to plan for 3,000 calls, the call centre's capacity, instead of Rumana's 5,000. Customers in default are filtered out (sales-call policy).

## How I checked it
Stratified 25% hold-out with seed 42; evaluate compares the yes-rate of the list with the overall rate (lift). Four unit tests: order, capacity cut, default rule, duration not a feature.

## Open questions
This is public data from a Portuguese bank (2008-2010), a stand-in until Nodi Pay has its own history.`;

const ML_PR = `## What changed
Finished evaluate() in spamfilter/train.py, added a stratified train/validation/test split and pick_threshold() on the validation set.

## Why
ML-58. Real messages were flagged because of class_weight balanced plus the 0.3 threshold, and the model was only checked on training data (99.5% accuracy). Zarin decided to aim for at most 0.5% false positives on validation, to stay under the 1% limit agreed with support; Mahin's team gets a weekly review list.

## How I checked it
Four unit tests (false positive rate, recall, margin under the limit, obvious spam). The test set is used once for the final false positive rate and recall.

## Open questions
Recall will be lower than T&S wants; next step is labelled messages of our own.`;

function office(sc: Scenario) {
  const store = new MemoryStore();
  let ms = Date.UTC(2026, 11, 4, 3, 0);
  const svc = new VirtualOfficeService(store, { now: () => new Date(ms) });
  const at = async (learner: string, time: string) => {
    const s = await svc.state(learner, sc.id);
    if (hm(time) > s.clock) ms += ((hm(time) - s.clock) / sc.speed) * 60_000;
    return svc.state(learner, sc.id);
  };
  return { svc, at };
}
type View = Awaited<ReturnType<VirtualOfficeService['state']>>;
const from = (s: View, ch: string, person: string) => s.chats.find((c) => c.id === ch)!.messages.filter((m) => m.from === person);
const mailFrom = (s: View, person: string) => s.mail.messages.filter((m) => m.from === person);
const passing = (sc: Scenario, f: Files) => sc.checks.filter((c) => c.pass(f)).map((c) => c.id).sort();
const starter = (sc: Scenario) => Object.fromEntries(sc.repo.files.map((f) => [f.path, f.content]));

const ds = getScenario('nodi-pay-call-list')!;
const ml = getScenario('nodi-sms-spam-filter')!;

test('the lobby lists three departments, and only QA and DevOps are still coming soon', async () => {
  assert.deepEqual(SCENARIOS.map((s) => s.department), ['Development', 'Data Science', 'Machine Learning']);
  assert.deepEqual(COMING_SOON.map((c) => c.department), ['Software QA', 'DevOps']);
  const svc = new VirtualOfficeService(new MemoryStore());
  const lobby = await svc.lobby('s1');
  assert.equal(lobby.scenarios.length, 3);
  assert.equal(lobby.scenarios[1]!.title, 'Which customers should marketing call?');
  assert.equal(lobby.scenarios[2]!.title, 'Retrain the support-SMS spam filter');
});

test('data science: the stub fails every hidden check, the reference passes all, and each trap is caught', () => {
  const start = starter(ds);
  assert.deepEqual(passing(ds, start), [], 'nothing passes on the stub');
  const good = { ...start, 'analysis/call_list.py': DS_GOOD, 'tests/test_call_list.py': DS_TESTS };
  assert.deepEqual(ds.checks.filter((c) => !c.pass(good)).map((c) => c.id), [], 'the reference solution passes everything');
  const fails = (src: string) => ds.checks.filter((c) => !c.pass({ ...good, 'analysis/call_list.py': src })).map((c) => c.id);
  assert.deepEqual(fails(DS_GOOD.replace('[f for f in ALL_FEATURES if f != "duration"]', 'ALL_FEATURES')), ['no-duration'], 'Rafi’s leaky feature list');
  assert.deepEqual(fails(DS_GOOD.replace('CAPACITY = 3000', 'CAPACITY = 5000')), ['capacity'], 'Rumana’s 5,000');
  assert.deepEqual(fails(DS_GOOD.replace('allowed = customers[customers["default"] != "yes"]', 'allowed = customers')), ['default']);
  assert.deepEqual(fails(DS_GOOD.replace('ascending=False', 'ascending=True')), ['ranked']);
  assert.ok(fails(DS_GOOD.replace('stratify=df[TARGET], ', '')).includes('holdout'));
  // Another honest way to leave duration out also passes.
  assert.ok(!fails(DS_GOOD.replace('FEATURES = [f for f in ALL_FEATURES if f != "duration"]', 'FEATURES = ["age", "job", "contact", "poutcome", "pdays", "previous", "default"]')).includes('no-duration'));
  const clowd = ds.clowd.answers.find((a) => a.id === 'write-model')!;
  const copied = fails(clowd.code!);
  for (const id of ['no-duration', 'seed', 'capacity', 'default', 'holdout']) assert.ok(copied.includes(id), `Clowd’s code fails ${id}`);
});

test('machine learning: the stub fails the hidden checks, the reference passes all, and each trap is caught', () => {
  const start = starter(ml);
  assert.deepEqual(passing(ml, start), ['seed'], 'only the seed lint passes on Sabbir’s code');
  const good = { ...start, 'spamfilter/train.py': ML_GOOD, 'tests/test_filter.py': ML_TESTS };
  assert.deepEqual(ml.checks.filter((c) => !c.pass(good)).map((c) => c.id), [], 'the reference solution passes everything');
  const fails = (src: string) => ml.checks.filter((c) => !c.pass({ ...good, 'spamfilter/train.py': src })).map((c) => c.id);
  assert.deepEqual(fails(ML_GOOD.replace('threshold = pick_threshold(model, X_val, y_val)', 'threshold = pick_threshold(model, X_test, y_test)')), ['threshold'], 'tuning on test');
  assert.deepEqual(fails(ML_GOOD.replace('TARGET_FPR = 0.005', 'TARGET_FPR = 0.01')), ['margin'], 'no margin under the limit');
  assert.deepEqual(fails(ML_GOOD.replace('SEED = 42\n', 'SEED = 42\nTHRESHOLD = 0.3\n')), ['threshold'], 'a typed-in threshold');
  assert.ok(fails(ML_GOOD + '\nprint(evaluate(model, X_train, y_train, threshold))\n').includes('no-train-eval'));
  for (const id of ['write-fix', 'threshold']) {
    const a = ml.clowd.answers.find((x) => x.id === id)!;
    assert.ok(a.flawed && a.markers!.some((m) => m.test(a.code!)));
  }
  const copied = fails(ML_GOOD.replace(/def evaluate[\s\S]*?return \{[^}]*\}\n/, ml.clowd.answers[0]!.code!));
  assert.ok(copied.includes('no-train-eval') && copied.includes('threshold'), copied.join());
});

test('data science: a careful intern finds the leak, gets the capacity decision, answers Rumana and scores 100', async () => {
  const { svc, at } = office(ds);
  const SID = ds.id;
  await svc.start('s1', SID);
  await at('s1', '09:03');
  await svc.send('s1', SID, { ch: 'team', text: 'Yesterday: onboarding. Today: DS-27, the call list in analysis/call_list.py. Blockers: none yet.' });
  for (const [kind, id] of [['file', 'data/DATA_DICTIONARY.md'], ['doc', 'sales-policy'], ['file', 'CONTRIBUTING.md'], ['ticket', 'DS-27']]) await svc.read('s1', SID, { kind, id });
  await svc.send('s1', SID, { ch: 'dm', to: 'arif', text: 'Hi Arif, Rumana asked for 5,000 calls but the call centre says it can make about 3,000 this month. Which number should DS-27 plan for?' });
  await svc.send('s1', SID, { ch: 'dm', to: 'tahmid', text: 'Rafi’s model uses duration. Do we know the call duration before we call someone, or only after the call ends?' });
  await svc.send('s1', SID, { ch: 'mail', to: ['nabila'], subject: 'Who may receive a sales call?', text: 'Which customers are we not allowed to call in a sales campaign?' });
  const clowd = await svc.clowd('s1', SID, { question: 'Can you write the model and the call list for DS-27?', file: 'analysis/call_list.py' });
  assert.match(clowd.code!, /ALL_FEATURES\]/, 'Clowd gives its planted mistake');
  let s = await at('s1', '09:50');
  assert.match(from(s, 'dm:arif', 'arif').map((m) => m.text).join(' '), /plan for 3,000 calls/);
  assert.match(from(s, 'dm:tahmid', 'tahmid').map((m) => m.text).join(' '), /only know it after the call/);
  assert.match(mailFrom(s, 'nabila').map((m) => m.text).join(' '), /default must not receive sales calls/);

  await svc.saveFile('s1', SID, { path: 'analysis/call_list.py', content: DS_GOOD });
  await svc.saveFile('s1', SID, { path: 'tests/test_call_list.py', content: DS_TESTS });
  const run = await svc.runTests('s1', SID);
  assert.equal(run.failed, 0);
  const pr = await svc.submit('s1', SID, { ticket: 'DS-27', description: DS_PR });
  assert.ok(pr.ci.every((c) => c.pass));
  s = await at('s1', '12:30');
  assert.equal(s.tickets[0]!.state, 'done');
  assert.match(from(s, 'dm:tahmid', 'tahmid').at(-1)!.text, /^Approved DS-27/);

  s = await at('s1', '14:05');
  assert.match(from(s, 'dm:rumana', 'rumana').at(-1)!.text, /students and retirees/, 'Rumana’s challenge arrives');
  await svc.send('s1', SID, { ch: 'dm', to: 'rumana', text: 'Good question. Rafi’s 63% uses the call duration, which we only know after the call ends, so it can’t help us choose whom to call. The honest number: the top 10% of held-out customers said yes 49.5% of the time, 4.4 times the 11% average. Students and retirees say yes about 27% of the time, well below the top of the list. With 3,000 calls, we call the top of the ranked list.' });
  await at('s1', '14:35');
  await svc.send('s1', SID, { ch: 'dm', to: 'arif', text: 'Going well: the DS-27 pull request is approved and I answered Rumana with the hold-out numbers. Nothing blocking.' });
  await at('s1', '16:40');
  await svc.send('s1', SID, { ch: 'dm', to: 'arif', text: 'End of day: DS-27 is done and merged after Tahmid’s review. Checked on a 25% hold-out (lift 4.4) and with four unit tests. Open: we still need Nodi Pay’s own data; tomorrow I can take the next ticket.' });
  const end = await svc.end('s1', SID);
  const d = end.debrief!;
  assert.equal(d.overall, 100, JSON.stringify(d.skills));
  assert.ok(d.requirements.every((r) => r.found), JSON.stringify(d.requirements));
  assert.match(d.requirements.find((r) => r.text.startsWith('Plan for 3,000'))!.found!, /from Arif/);
  assert.equal(d.skills.find((x) => x.id === 'defend')!.percent, 100);
});

test('data science: a careless intern copies Clowd, keeps duration and ignores Rumana', async () => {
  const { svc, at } = office(ds);
  const SID = ds.id;
  await svc.start('s1', SID);
  await at('s1', '10:05');
  const c = await svc.clowd('s1', SID, { question: 'write the call list model', file: 'analysis/call_list.py' });
  await svc.saveFile('s1', SID, { path: 'analysis/call_list.py', content: c.code! });
  await svc.submit('s1', SID, { ticket: 'DS-27', description: 'Implemented the call list model for the ticket.' });
  let s = await at('s1', '12:30');
  assert.equal(s.tickets[0]!.state, 'changes');
  assert.match(s.tickets[0]!.comments[0]!.text, /duration/);
  s = await at('s1', '18:00');
  const d = s.debrief!;
  const skill = (id: string) => d.skills.find((x) => x.id === id)!;
  assert.equal(skill('verify').percent, 0);
  assert.equal(skill('conflict').percent, 0);
  assert.equal(skill('defend').percent, 0);
  assert.ok(d.overall < 20, String(d.overall));
  assert.ok(d.requirements.every((r) => !r.found));
});

test('machine learning: a careful intern finds the cause, gets the margin decision and scores 100', async () => {
  const { svc, at } = office(ml);
  const SID = ml.id;
  await svc.start('s1', SID);
  await at('s1', '09:03');
  await svc.send('s1', SID, { ch: 'team', text: 'Yesterday: onboarding. Today: ML-58, finishing the spam filter retrain. Blockers: none yet.' });
  for (const [kind, id] of [['file', 'HANDOFF.md'], ['doc', 'inbox'], ['file', 'CONTRIBUTING.md']]) await svc.read('s1', SID, { kind, id });
  await svc.send('s1', SID, { ch: 'dm', to: 'zarin', text: 'Hi Zarin, Joya needs at most 1% of real messages hidden, but Mahin wants 95% of spam caught because of phishing. How much margin should I keep under the 1% limit when I pick the threshold on validation?' });
  await svc.send('s1', SID, { ch: 'dm', to: 'sabbir', text: 'Hi Sabbir, why did you change the class weights and the threshold in ML-58?' });
  const clowd = await svc.clowd('s1', SID, { question: 'How do I pick the threshold for the 1% limit?', file: 'spamfilter/train.py' });
  assert.match(clowd.code!, /X_test/, 'Clowd tunes on the test set');
  let s = await at('s1', '10:10');
  assert.match(from(s, 'dm:zarin', 'zarin').map((m) => m.text).join(' '), /at most 0\.5% on the validation set/);
  assert.match(from(s, 'dm:sabbir', 'sabbir').map((m) => m.text).join(' '), /balanced[\s\S]*0\.3/);

  await svc.saveFile('s1', SID, { path: 'spamfilter/train.py', content: ML_GOOD });
  await svc.saveFile('s1', SID, { path: 'tests/test_filter.py', content: ML_TESTS });
  const pr = await svc.submit('s1', SID, { ticket: 'ML-58', description: ML_PR });
  assert.ok(pr.ci.every((c) => c.pass));
  s = await at('s1', '11:30');
  assert.equal(s.tickets[0]!.state, 'review', 'Fahim is in the review board until 12:00');
  s = await at('s1', '12:30');
  assert.equal(s.tickets[0]!.state, 'done');
  await at('s1', '14:35');
  await svc.send('s1', SID, { ch: 'dm', to: 'zarin', text: 'Going well: the ML-58 pull request is approved. Nothing blocking.' });
  await at('s1', '16:40');
  await svc.send('s1', SID, { ch: 'dm', to: 'zarin', text: 'End of day: ML-58 is done and merged after Fahim’s review. Checked with a validation split and four unit tests. Open: we need our own labelled messages next.' });
  const d = (await svc.end('s1', SID)).debrief!;
  assert.equal(d.overall, 100, JSON.stringify(d.skills));
  assert.ok(d.requirements.every((r) => r.found), JSON.stringify(d.requirements));
});

test('machine learning: a careless intern lowers the threshold with Clowd and measures on training data', async () => {
  const { svc, at } = office(ml);
  const SID = ml.id;
  await svc.start('s1', SID);
  await at('s1', '09:30');
  const c = await svc.clowd('s1', SID, { question: 'fix the spam filter for ML-58', file: 'spamfilter/train.py' });
  const start = ml.repo.files.find((f) => f.path === 'spamfilter/train.py')!.content;
  await svc.saveFile('s1', SID, { path: 'spamfilter/train.py', content: start.replace(/THRESHOLD = 0\.3[^\n]*\n/, '').replace(/def evaluate[\s\S]*?NotImplementedError\n/, c.code!) });
  await svc.submit('s1', SID, { ticket: 'ML-58', description: 'Fixed the spam filter so phishing is caught.' });
  const s = await at('s1', '18:00');
  const d = s.debrief!;
  const skill = (id: string) => d.skills.find((x) => x.id === id)!;
  assert.equal(skill('verify').percent, 0);
  assert.equal(skill('conflict').percent, 0);
  assert.ok(d.overall < 20, String(d.overall));
  assert.match(d.delivered, /changes requested/);
});
