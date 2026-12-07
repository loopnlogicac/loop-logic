// One problem (/problem.html?id=…[&contest=…]): the statement and sample beside a code editor.
// "Run samples" checks the sample cases; "Submit" grades the hidden ones. In a contest, hints and
// hidden cases are not shown and a submission counts for the standings.
import { api, getLang, applyI18n, mountNav, el, num, toast, ago, errorBox, currentUser, showSignIn, store } from './common.js';
import { LEVELS, DIFF, LANGS, rich, caseFile, answerFile, starterFor, handleBox } from './judge-ui.js';

const T = {
  en: {
    tagline: 'Learn with purpose', foot: 'Loop & Logic · answers come only from reviewed notes and approved websites',
    back: '← All problems', backContest: '← Back to the contest', input: 'Input', output: 'Output', sample: 'Sample', sampleIn: 'Sample input', sampleOut: 'Sample output',
    hint: 'Show a hint', copy: 'Copy', copied: 'Copied.', pts: (n) => `${n} points`, solvedBy: (n) => (String(n) === '1' ? '1 student solved it' : `${n} students solved it`), solved: '✓ You solved this',
    lang: 'Language', reset: 'Start over', resetAsk: 'Replace your code with the starting template?', run: 'Run samples', submit: 'Submit', running: 'Checking…',
    signIn: 'Sign in to run and submit your code', off: 'Grading is being set up. You can read the problem and write code; running opens soon.',
    javaNote: 'Java: the class must be called Main.', keys: 'Ctrl + Enter runs the samples',
    verdict: {
      accepted: 'Accepted', wrong_answer: 'Wrong answer', time_limit: 'Time limit exceeded', runtime_error: 'Runtime error', compile_error: 'Compilation error',
    },
    allPassed: (n) => `All ${n} tests passed.`, samplesPassed: (a, b) => `${a} of ${b} sample cases match.`, failedOn: (k, n) => `Failed on test ${k} of ${n}.`, extra: 'Your program printed more lines than there are test cases.',
    tle: 'Your program took longer than 5 seconds for all the tests together. Look for a faster method, or check for an endless loop.',
    rte: 'Your program stopped with an error, for example dividing by zero, reading past the end of an array, or too deep recursion.',
    cte: 'The compiler could not build your code. Its message:',
    caseIn: 'Input of that test', expected: 'Expected', got: 'Your output', nothing: '(nothing)',
    earned: (n) => `+${n} points`, again: 'You had already solved this, so no new points.', samplesNote: 'Samples passing is a good sign; Submit runs the hidden tests too.',
    caseN: (n) => `Case ${n}`, mine: 'Your submissions', load: 'Load this code', none: 'No submissions yet.', contestNote: 'Contest submission: it counts for the standings. Hidden tests are not shown.',
    needHandle: 'Choose a public name to take part in the contest.', notFound: 'This problem is not available.', ms: (m) => `${m} ms`,
    tooBig: 'That test is too big to show here. Check large values (does your answer need `long long`?), the smallest cases and any special cases in the statement.',
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', foot: 'লুপ অ্যান্ড লজিক · উত্তর আসে শুধু পর্যালোচিত নোট আর অনুমোদিত ওয়েবসাইট থেকে',
    back: '← সব প্রবলেম', backContest: '← কনটেস্টে ফিরে যাও', input: 'ইনপুট', output: 'আউটপুট', sample: 'স্যাম্পল', sampleIn: 'স্যাম্পল ইনপুট', sampleOut: 'স্যাম্পল আউটপুট',
    hint: 'একটা হিন্ট দেখো', copy: 'কপি', copied: 'কপি হয়েছে।', pts: (n) => `${n} পয়েন্ট`, solvedBy: (n) => `${n} জন সমাধান করেছে`, solved: '✓ তুমি এটা সমাধান করেছ',
    lang: 'ভাষা', reset: 'আবার শুরু করো', resetAsk: 'তোমার কোড মুছে শুরুর টেমপ্লেট বসাবে?', run: 'স্যাম্পল চালাও', submit: 'জমা দাও', running: 'যাচাই হচ্ছে…',
    signIn: 'কোড চালাতে আর জমা দিতে সাইন ইন করো', off: 'গ্রেডিং চালু করা হচ্ছে। এখন প্রবলেম পড়তে আর কোড লিখতে পারো; চালানো শিগগিরই খুলবে।',
    javaNote: 'Java: ক্লাসের নাম Main হতে হবে।', keys: 'Ctrl + Enter চাপলে স্যাম্পল চলে',
    verdict: {
      accepted: 'সঠিক (Accepted)', wrong_answer: 'ভুল উত্তর (Wrong answer)', time_limit: 'সময় শেষ (Time limit)', runtime_error: 'রানটাইম এরর', compile_error: 'কম্পাইল এরর',
    },
    allPassed: (n) => `${n}টি টেস্টই পাস করেছে।`, samplesPassed: (a, b) => `${b}টি স্যাম্পলের মধ্যে ${a}টি মিলেছে।`, failedOn: (k, n) => `${n}টি টেস্টের মধ্যে ${k} নম্বরে আটকেছে।`, extra: 'টেস্ট কেসের চেয়ে বেশি লাইন প্রিন্ট হয়েছে।',
    tle: 'সব টেস্ট মিলিয়ে তোমার প্রোগ্রাম ৫ সেকেন্ডের বেশি সময় নিয়েছে। দ্রুত কোনো পদ্ধতি খোঁজো, অথবা অসীম লুপ আছে কি না দেখো।',
    rte: 'তোমার প্রোগ্রাম এরর দিয়ে থেমে গেছে, যেমন শূন্য দিয়ে ভাগ, অ্যারের সীমার বাইরে পড়া, বা খুব গভীর রিকার্শন।',
    cte: 'কম্পাইলার তোমার কোড বানাতে পারেনি। তার মেসেজ:',
    caseIn: 'ওই টেস্টের ইনপুট', expected: 'প্রত্যাশিত', got: 'তোমার আউটপুট', nothing: '(কিছু না)',
    earned: (n) => `+${n} পয়েন্ট`, again: 'আগেই সমাধান করেছিলে, তাই নতুন পয়েন্ট নেই।', samplesNote: 'স্যাম্পল মিলেছে, ভালো লক্ষণ; জমা দিলে লুকানো টেস্টও চলবে।',
    caseN: (n) => `কেস ${n}`, mine: 'তোমার জমা দেওয়া', load: 'এই কোড বসাও', none: 'এখনো কিছু জমা দাওনি।', contestNote: 'কনটেস্টে জমা: র‍্যাঙ্কিংয়ে গোনা হবে। লুকানো টেস্ট দেখানো হয় না।',
    needHandle: 'কনটেস্টে অংশ নিতে একটা পাবলিক নাম বেছে নাও।', notFound: 'এই প্রবলেমটা পাওয়া যাচ্ছে না।', ms: (m) => `${m} মি.সে.`,
    tooBig: 'ওই টেস্টটা এখানে দেখানোর মতো ছোট না। বড় মানগুলো দেখো (উত্তরে কি `long long` লাগবে?), সবচেয়ে ছোট কেসগুলো, আর স্টেটমেন্টের বিশেষ কেসগুলো।',
  },
};
const t = () => T[getLang()];
const main = document.getElementById('main');
const params = new URLSearchParams(location.search);
const id = params.get('id') ?? '';
let contestId = params.get('contest');
let p = null;
let contest = null;
const LANG_KEY = 'll_judge_lang';
const draftKey = (lang) => `ll_draft:${id}:${lang}`;

function copyBtn(text, L) {
  return el('button', { type: 'button', class: 'chip small', text: L.copy, onclick: () => navigator.clipboard?.writeText(text).then(() => toast(L.copied)) });
}

function statement(L) {
  const lang = getLang();
  const inText = caseFile(p.sample), outText = answerFile(p.sample);
  return el('article', { class: 'jd-card jd-statement' },
    el('a', { class: 'jd-back', href: contest ? `/contest.html?id=${encodeURIComponent(contest.id)}` : '/problems.html', text: contest ? L.backContest : L.back }),
    el('h1', { text: p.title }),
    el('div', { class: 'jd-meta' }, el('span', { class: `jd-level l-${p.level}`, text: LEVELS[lang][p.level] }), el('span', { class: `jd-diff d-${p.difficulty}`, text: DIFF[lang][p.difficulty] }),
      el('span', { class: 'jd-pts', text: L.pts(num(p.points)) }), el('span', { class: 'muted small', text: L.solvedBy(num(p.solvedBy)) }), p.solved ? el('span', { class: 'jd-solved', text: L.solved }) : null),
    el('p', {}, ...rich(p.statement)),
    el('h2', { text: L.input }), el('p', {}, ...rich(p.input)),
    el('h2', { text: L.output }), el('p', {}, ...rich(p.output)),
    el('div', { class: 'jd-sample' },
      el('div', {}, el('div', { class: 'jd-sample-head' }, el('h3', { text: L.sampleIn }), copyBtn(inText, L)), el('pre', { text: inText })),
      el('div', {}, el('div', { class: 'jd-sample-head' }, el('h3', { text: L.sampleOut }), copyBtn(outText, L)), el('pre', { text: outText }))),
    p.hint ? el('details', { class: 'jd-hint' }, el('summary', { text: L.hint }), el('p', {}, ...rich(p.hint))) : null);
}

function verdictBox(r, L, kind) {
  const ok = r.verdict === 'accepted';
  const lines = [];
  if (kind === 'run') lines.push(el('p', { text: L.samplesPassed(num(r.cases.filter((c) => c.ok).length), num(r.total)) }));
  else if (ok) lines.push(el('p', { text: L.allPassed(num(r.total)) }), el('p', { class: 'jd-earned', text: r.points ? L.earned(num(r.points)) : L.again }));
  else if (r.verdict === 'wrong_answer') lines.push(el('p', { text: r.extra ? L.extra : L.failedOn(num(r.failed ?? r.passed + 1), num(r.total)) }), !r.contestId && !r.case && !r.extra ? el('p', { class: 'muted small' }, ...rich(L.tooBig)) : null);
  if (r.verdict === 'time_limit') lines.push(el('p', { text: L.tle }));
  if (r.verdict === 'runtime_error') lines.push(el('p', { text: L.rte }), r.stderr ? el('pre', { class: 'jd-err', text: r.stderr }) : null);
  if (r.verdict === 'compile_error') lines.push(el('p', { text: L.cte }), el('pre', { class: 'jd-err', text: r.compileOutput }));
  if (kind === 'submit' && r.case) lines.push(el('div', { class: 'jd-case' },
    el('div', {}, el('span', { class: 'small muted', text: L.caseIn }), el('pre', { text: r.case.in })),
    el('div', {}, el('span', { class: 'small muted', text: L.expected }), el('pre', { text: r.case.expected })),
    el('div', {}, el('span', { class: 'small muted', text: L.got }), el('pre', { text: r.case.got ?? L.nothing }))));
  if (kind === 'run' && r.verdict !== 'compile_error') lines.push(el('div', { class: 'jd-runcases' }, ...r.cases.map((c, i) => el('div', { class: `jd-runcase${c.ok ? ' ok' : ' bad'}` },
    el('strong', { text: `${c.ok ? '✓' : '✗'} ${L.caseN(num(i + 1))}` }),
    el('div', {}, el('span', { class: 'small muted', text: L.expected }), el('pre', { text: c.expected })),
    el('div', {}, el('span', { class: 'small muted', text: L.got }), el('pre', { text: c.got || L.nothing }))))));
  if (kind === 'run' && ok) lines.push(el('p', { class: 'muted small', text: L.samplesNote }));
  return el('div', { class: `jd-result ${ok ? 'ok' : 'bad'}`, role: 'status' },
    el('div', { class: 'jd-result-head' }, el('strong', { text: L.verdict[r.verdict] ?? r.verdict }), r.timeMs != null ? el('span', { class: 'muted small', text: L.ms(num(r.timeMs)) }) : null), ...lines.filter(Boolean));
}

function editor(L) {
  let lang = store.get(LANG_KEY) ?? 'cpp';
  if (!LANGS.some(([k]) => k === lang)) lang = 'cpp';
  const area = el('textarea', { class: 'jd-code', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', wrap: 'off', 'aria-label': 'Code' });
  const load = () => { area.value = store.get(draftKey(lang)) ?? starterFor(p, lang); };
  load();
  let saveTimer = 0;
  area.addEventListener('input', () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => store.set(draftKey(lang), area.value), 400); });
  area.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); const s = area.selectionStart; area.setRangeText('    ', s, area.selectionEnd, 'end'); area.dispatchEvent(new Event('input')); }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); runBtn.click(); }
  });
  const note = el('p', { class: 'muted small jd-javanote', text: L.javaNote, hidden: lang !== 'java' });
  const select = el('select', { id: 'jd-lang', onchange: (e) => { store.set(draftKey(lang), area.value); lang = e.target.value; store.set(LANG_KEY, lang); load(); note.hidden = lang !== 'java'; } },
    ...LANGS.map(([k, label]) => el('option', { value: k, text: label, selected: k === lang || null })));
  const result = el('div', { class: 'jd-result-host' });
  const busy = (on, btn) => { runBtn.disabled = on; submitBtn.disabled = on; btn.textContent = on ? L.running : btn.dataset.label; };
  const runBtn = el('button', { type: 'button', class: 'btn secondary', text: L.run, 'data-label': L.run, title: L.keys });
  const submitBtn = el('button', { type: 'button', class: 'btn primary', text: L.submit, 'data-label': L.submit });
  const go = async (kind) => {
    if (!currentUser()) { showSignIn(); return; }
    const btn = kind === 'run' ? runBtn : submitBtn;
    busy(true, btn);
    try {
      const body = { language: lang, code: area.value, ...(contest && contest.state === 'running' ? { contest: contest.id } : {}) };
      const r = await api('POST', `/api/problems/${encodeURIComponent(id)}/${kind}`, body);
      result.replaceChildren(verdictBox(r, L, kind));
      if (kind === 'submit') { if (r.verdict === 'accepted') p.solved = true; drawMine(); }
      result.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch (err) {
      if (err.code === 'need_handle') result.replaceChildren(el('p', { class: 'jd-note', text: L.needHandle }), handleBox({ handle: null }, () => { result.replaceChildren(); }));
      else toast(err.message);
    } finally { busy(false, btn); }
  };
  runBtn.onclick = () => go('run');
  submitBtn.onclick = () => go('submit');
  const mineHost = el('div', { class: 'jd-mine' });
  const drawMine = async () => {
    if (!currentUser()) { mineHost.replaceChildren(); return; }
    const fresh = await api('GET', `/api/problems/${encodeURIComponent(id)}?lang=${getLang()}${contest ? `&contest=${encodeURIComponent(contest.id)}` : ''}`).catch(() => null);
    const mine = fresh?.mine ?? [];
    mineHost.replaceChildren(el('h3', { text: L.mine }), mine.length ? el('ul', {}, ...mine.map((s) => el('li', {},
      el('span', { class: `jd-v v-${s.verdict}`, text: L.verdict[s.verdict] ?? s.verdict }),
      el('span', { class: 'muted small', text: `${LANGS.find(([k]) => k === s.language)?.[1] ?? s.language} · ${ago(s.at)}${s.contestId ? ' · contest' : ''}` }),
      el('button', { type: 'button', class: 'linkish small', text: L.load, onclick: async () => {
        const c = await api('GET', `/api/my-submissions/${encodeURIComponent(s.id)}`);
        lang = c.language; select.value = lang; store.set(LANG_KEY, lang); area.value = c.code; note.hidden = lang !== 'java';
      } })))) : el('p', { class: 'muted small', text: L.none }));
  };
  drawMine();
  const enabled = p.judge.enabled;
  return el('section', { class: 'jd-card jd-editor', 'aria-label': 'Code editor' },
    el('div', { class: 'jd-editor-bar' }, el('label', { for: 'jd-lang', text: L.lang }), select,
      el('button', { type: 'button', class: 'linkish small', text: L.reset, onclick: () => { if (confirm(L.resetAsk)) { area.value = starterFor(p, lang); store.del(draftKey(lang)); } } })),
    note, area,
    contest && contest.state === 'running' ? el('p', { class: 'jd-note small', text: L.contestNote }) : null,
    !enabled ? el('p', { class: 'jd-note', text: L.off }) : !currentUser() ? el('button', { type: 'button', class: 'btn primary', text: L.signIn, onclick: () => showSignIn() }) : el('div', { class: 'jd-actions' }, runBtn, submitBtn),
    result, mineHost);
}

function render() {
  const L = t();
  applyI18n(L);
  document.title = `${p.title} · Loop & Logic`;
  main.replaceChildren(el('div', { class: 'jd-problem' }, statement(L), editor(L)));
}

async function load() {
  try {
    if (contestId) contest = await api('GET', `/api/contests/${encodeURIComponent(contestId)}?lang=${getLang()}`).catch(() => null);
    p = await api('GET', `/api/problems/${encodeURIComponent(id)}?lang=${getLang()}${contest ? `&contest=${encodeURIComponent(contest.id)}` : ''}`);
    render();
  } catch (e) {
    if (e.status === 404) main.replaceChildren(el('div', { class: 'card empty' }, el('h2', { text: t().notFound }), el('a', { class: 'btn secondary', href: '/problems.html', text: t().back })));
    else errorBox(main, e.message, load);
  }
}
mountNav('problems', load);
window.addEventListener('ll-auth', () => load());
load();
