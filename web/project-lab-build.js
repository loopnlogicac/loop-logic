// Project Lab: hands-on briefs, file upload and AI review results. Used for course
// projects (a full brief page) and for the deliverable that closes each scripted
// simulation. Files are read in the browser and sent as base64; the server runs the
// automatic checks and the AI review, and returns the review shown here.
import { api, getLang, el, num, toast } from './common.js';

const T = {
  en: {
    from: 'Brief from', goal: 'What you will build', reqs: 'Requirements', examples: 'Examples and expected output', starter: 'Starter files',
    copy: 'Copy', copied: 'Copied', download: 'Download', submitWhat: 'What to upload', required: 'Required', optional: 'Optional',
    patternNote: '* stands for any characters, so screenshot* matches screenshot-1.png.', uiExp: 'User interface expectations',
    rubric: 'How it is marked', criterion: 'Criterion', area: 'Area', weight: 'Weight', autoChecks: 'Automatic checks run on your upload',
    autoNote: 'These are checked by code. Each failed check lowers the highest score you can get, so fix them first.',
    selfTest: 'Before you submit', stretch: 'Stretch goals (optional)', tools: 'Tools', topics: 'Course topics this project uses', more: 'More projects in this subject',
    openCourse: 'Open the course', jump: 'Jump to upload ↓', hrs: (n) => `${n} h`,
    submitTitle: 'Submit for review', drop: 'Drop files here, or', browse: 'choose files', dropHint: (mb) => `Source code, text, notebooks (.ipynb), screenshots (PNG/JPG) or a .zip, up to ${mb} MB in total.`,
    note: 'Note to the reviewer (optional)', notePh: 'Anything the reviewer should know, e.g. which language you used.', submit: 'Submit for AI review', submitChecks: 'Run automatic checks',
    reviewing: 'Reviewing your files… this can take up to a minute.', remove: 'Remove', noFiles: 'Choose at least one file.',
    tooMany: (n) => `At most ${n} files: put the rest in one .zip.`, tooBig: (name, mb) => `${name} is larger than ${mb} MB.`, totalBig: (mb) => `The files add up to more than ${mb} MB.`,
    quota: (l, p) => `AI reviews left today: ${l} of ${p}. Automatic checks are always available.`, noAi: 'AI review isn’t set up on this server, so you’ll get the automatic checks only.',
    quotaOut: 'You’ve used today’s AI reviews. You can still run the automatic checks; AI review comes back tomorrow.',
    yourReview: 'Your review', history: 'Earlier submissions', best: (n) => `Best: ${n}`, view: 'View',
    modeAi: 'AI review', modeChecks: 'Automatic checks only', capped: 'Score capped', strengths: 'What you did well',
    improveResult: 'Improve the result', improveUi: 'Improve the user interface', nothing: 'Nothing to add here.', nextStep: 'Next step',
    rubricScores: 'Rubric', notScored: 'not scored', checks: 'Automatic checks', missing: 'Missing required files', skipped: 'Files not reviewed',
    skipReason: { type: 'file type not reviewed', binary: 'not readable as text or image', too_large: 'too large', too_many: 'over the limit', encrypted: 'encrypted', zip_error: 'could not unzip', empty: 'empty file' },
    priority: { high: 'High', medium: 'Medium', low: 'Low' },
    band: { excellent: 'Excellent: ready for your portfolio', good: 'Good: a few fixes away', fair: 'Getting there', weak: 'Needs more work' },
    injection: 'Some text in your files looked like instructions to the reviewer. It was ignored.', imagesUnseen: 'Your screenshots were not seen by this reviewer; image-based criteria may score lower.',
    files: (n) => `${n} file(s)`, aiNote: 'AI feedback can be wrong. The automatic checks are exact; use the AI’s points as a second opinion.',
    hands: 'Hands-on deliverable', handsIntro: 'You made the decisions; now build it for real. Upload your work for automatic checks and an AI review.',
    handsLocked: 'Finish the simulation to unlock its hands-on deliverable.',
  },
  bn: {
    from: 'ব্রিফ পাঠিয়েছেন', goal: 'তুমি কী বানাবে', reqs: 'চাহিদা', examples: 'উদাহরণ আর প্রত্যাশিত আউটপুট', starter: 'স্টার্টার ফাইল',
    copy: 'কপি', copied: 'কপি হয়েছে', download: 'ডাউনলোড', submitWhat: 'কী আপলোড করবে', required: 'লাগবেই', optional: 'ঐচ্ছিক',
    patternNote: '* মানে যেকোনো অক্ষর, তাই screenshot* মেলে screenshot-1.png-এর সঙ্গে।', uiExp: 'ইউজার ইন্টারফেসের প্রত্যাশা',
    rubric: 'কীভাবে নম্বর দেওয়া হয়', criterion: 'মানদণ্ড', area: 'ক্ষেত্র', weight: 'ওজন', autoChecks: 'তোমার আপলোডে যে স্বয়ংক্রিয় যাচাই চলে',
    autoNote: 'এগুলো কোড দিয়ে যাচাই হয়। প্রতিটা ব্যর্থ যাচাই তোমার সর্বোচ্চ পাওয়া যায় এমন স্কোর কমায়, তাই আগে এগুলো ঠিক করো।',
    selfTest: 'জমা দেওয়ার আগে', stretch: 'বাড়তি লক্ষ্য (ঐচ্ছিক)', tools: 'টুল', topics: 'এই প্রজেক্টে কোর্সের যে বিষয়গুলো লাগে', more: 'এই বিষয়ের আরও প্রজেক্ট',
    openCourse: 'কোর্সটা খোলো', jump: 'আপলোডে যাও ↓', hrs: (n) => `${num(n)} ঘণ্টা`,
    submitTitle: 'রিভিউয়ের জন্য জমা দাও', drop: 'ফাইল এখানে ছেড়ে দাও, অথবা', browse: 'ফাইল বেছে নাও', dropHint: (mb) => `সোর্স কোড, টেক্সট, নোটবুক (.ipynb), স্ক্রিনশট (PNG/JPG) বা একটা .zip, মোট সর্বোচ্চ ${num(mb)} MB।`,
    note: 'রিভিউয়ারের জন্য নোট (ঐচ্ছিক)', notePh: 'রিভিউয়ারের যা জানা দরকার, যেমন কোন ভাষায় লিখেছ।', submit: 'এআই রিভিউয়ের জন্য জমা দাও', submitChecks: 'স্বয়ংক্রিয় যাচাই চালাও',
    reviewing: 'তোমার ফাইল রিভিউ হচ্ছে… এক মিনিট পর্যন্ত লাগতে পারে।', remove: 'সরাও', noFiles: 'অন্তত একটা ফাইল বেছে নাও।',
    tooMany: (n) => `সর্বোচ্চ ${num(n)}টা ফাইল: বাকিগুলো একটা .zip-এ ভরো।`, tooBig: (name, mb) => `${name} ${num(mb)} MB-এর চেয়ে বড়।`, totalBig: (mb) => `ফাইলগুলো মিলে ${num(mb)} MB-এর বেশি।`,
    quota: (l, p) => `আজ এআই রিভিউ বাকি: ${num(p)}টার মধ্যে ${num(l)}টা। স্বয়ংক্রিয় যাচাই সবসময় পাওয়া যায়।`, noAi: 'এই সার্ভারে এআই রিভিউ চালু নেই, তাই শুধু স্বয়ংক্রিয় যাচাই পাবে।',
    quotaOut: 'আজকের এআই রিভিউ শেষ। স্বয়ংক্রিয় যাচাই এখনো চালাতে পারবে; এআই রিভিউ আবার কাল পাবে।',
    yourReview: 'তোমার রিভিউ', history: 'আগের জমা', best: (n) => `সেরা: ${num(n)}`, view: 'দেখো',
    modeAi: 'এআই রিভিউ', modeChecks: 'শুধু স্বয়ংক্রিয় যাচাই', capped: 'স্কোরের সীমা', strengths: 'যা ভালো করেছ',
    improveResult: 'ফলাফল আরও ভালো করো', improveUi: 'ইউজার ইন্টারফেস আরও ভালো করো', nothing: 'এখানে যোগ করার কিছু নেই।', nextStep: 'পরের ধাপ',
    rubricScores: 'রুব্রিক', notScored: 'স্কোর হয়নি', checks: 'স্বয়ংক্রিয় যাচাই', missing: 'দরকারি যে ফাইল নেই', skipped: 'যে ফাইল রিভিউ হয়নি',
    skipReason: { type: 'এই ধরনের ফাইল রিভিউ হয় না', binary: 'টেক্সট বা ছবি হিসেবে পড়া যায় না', too_large: 'খুব বড়', too_many: 'সীমার বেশি', encrypted: 'এনক্রিপ্ট করা', zip_error: 'আনজিপ করা যায়নি', empty: 'খালি ফাইল' },
    priority: { high: 'বেশি জরুরি', medium: 'মাঝারি', low: 'কম জরুরি' },
    band: { excellent: 'চমৎকার: পোর্টফোলিওতে রাখার মতো', good: 'ভালো: আর কয়েকটা ঠিক করলেই হবে', fair: 'এগোচ্ছ', weak: 'আরও কাজ লাগবে' },
    injection: 'তোমার ফাইলের কিছু লেখা রিভিউয়ারের জন্য নির্দেশের মতো দেখাচ্ছিল। সেটা উপেক্ষা করা হয়েছে।', imagesUnseen: 'এই রিভিউয়ার তোমার স্ক্রিনশট দেখতে পায়নি; ছবিনির্ভর মানদণ্ডে স্কোর কম আসতে পারে।',
    files: (n) => `${num(n)}টা ফাইল`, aiNote: 'এআই-এর ফিডব্যাক ভুল হতে পারে। স্বয়ংক্রিয় যাচাই নিখুঁত; এআই-এর কথাগুলো দ্বিতীয় মতামত হিসেবে নাও।',
    hands: 'হাতে-কলমে কাজ', handsIntro: 'সিদ্ধান্ত তুমি নিয়েছ; এবার আসলেই বানাও। স্বয়ংক্রিয় যাচাই আর এআই রিভিউয়ের জন্য তোমার কাজ আপলোড করো।',
    handsLocked: 'হাতে-কলমে কাজটা খুলতে সিমুলেশন শেষ করো।',
  },
};
export const tb = () => T[getLang()];
const enc = encodeURIComponent;

function rich(text) {
  return String(text).split(/(`[^`]+`)/).map((part) => (part.startsWith('`') && part.endsWith('`') && part.length > 2 ? el('code', { text: part.slice(1, -1) }) : part));
}
const kb = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } } };

function codeBlock(name, lang, code, L) {
  const copy = el('button', { type: 'button', class: 'btn ghost small', text: L.copy });
  copy.onclick = async () => { try { await navigator.clipboard.writeText(code); copy.textContent = L.copied; setTimeout(() => { copy.textContent = L.copy; }, 1500); } catch { toast(L.copy); } };
  const dl = el('button', { type: 'button', class: 'btn ghost small', text: L.download });
  dl.onclick = () => {
    const a = el('a', { href: URL.createObjectURL(new Blob([code], { type: 'text/plain' })), download: name });
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  };
  return el('div', { class: 'pl-code' }, el('div', { class: 'pl-code-head' }, el('strong', { text: name }), el('span', { class: 'muted small', text: lang }), el('span', { class: 'pl-spacer' }), copy, dl),
    el('pre', { class: 'vo-code' }, el('code', { text: code })));
}

/** The brief: everything the learner needs to build the project. */
export function briefSections(brief, L, keyPrefix) {
  const checklistKey = `pl-self:${keyPrefix}`;
  const ticked = new Set(store.get(checklistKey) ?? []);
  const sec = (title, ...kids) => el('section', { class: 'card pl-sec' }, el('h2', { text: title }), ...kids);
  return [
    sec(L.goal, el('p', { class: 'pl-goal' }, ...rich(brief.goal))),
    sec(L.reqs, el('ol', { class: 'pl-reqs' }, ...brief.requirements.map((x) => el('li', {}, ...rich(x))))),
    brief.examples.length ? sec(L.examples, ...brief.examples.map((x) => el('div', { class: 'pl-example' }, el('h3', { text: x.title }), el('pre', { class: 'vo-code' }, el('code', { text: x.text }))))) : null,
    brief.starter.length ? sec(L.starter, ...brief.starter.map((s) => el('div', {}, s.note ? el('p', { class: 'muted small', text: s.note }) : null, codeBlock(s.name, s.lang, s.code, L)))) : null,
    sec(L.submitWhat,
      el('table', { class: 'pl-table' }, el('tbody', {}, ...brief.files.map((f) => el('tr', {}, el('td', {}, el('code', { text: f.name })), el('td', {}, ...rich(f.what)),
        el('td', {}, el('span', { class: `access-tag ${f.required ? 'paid' : 'free'}`, text: f.required ? L.required : L.optional })))))),
      brief.files.some((f) => f.name.includes('*')) ? el('p', { class: 'muted small', text: L.patternNote }) : null),
    sec(L.uiExp, el('ul', { class: 'pl-list' }, ...brief.ui.map((x) => el('li', {}, ...rich(x))))),
    sec(L.rubric,
      el('table', { class: 'pl-table' }, el('thead', {}, el('tr', {}, el('th', { text: L.criterion }), el('th', { text: L.area }), el('th', { text: L.weight }))),
        el('tbody', {}, ...brief.rubric.map((r) => el('tr', {}, el('td', { text: r.title }), el('td', {}, el('span', { class: `pl-area a-${r.area}`, text: r.areaTitle })), el('td', { text: `${num(r.weight)}%` }))))),
      el('h3', { text: L.autoChecks }), el('p', { class: 'muted small', text: L.autoNote }),
      el('ul', { class: 'pl-list' }, ...brief.checks.map((c) => el('li', { text: c.label })))),
    sec(L.selfTest, el('div', { class: 'pl-checklist' }, ...brief.selfTest.map((x, i) => {
      const box = el('input', { type: 'checkbox' });
      box.checked = ticked.has(i);
      box.onchange = () => { box.checked ? ticked.add(i) : ticked.delete(i); store.set(checklistKey, [...ticked]); };
      return el('label', { class: 'pl-check' }, box, el('span', {}, ...rich(x)));
    }))),
    brief.stretch.length ? sec(L.stretch, el('ul', { class: 'pl-list' }, ...brief.stretch.map((x) => el('li', {}, ...rich(x))))) : null,
    sec(L.tools, el('p', {}, ...rich(brief.tools))),
  ].filter(Boolean);
}

// ── upload ──
function readFile(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).replace(/^data:[^,]*,/, ''));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

/** The upload form plus the latest review and history. `onDone` gets the server's reply. */
export function submitPanel({ projectId, limits, reviews, submissions }, L) {
  const files = [];
  const list = el('ul', { class: 'pl-files' });
  const status = el('p', { class: 'small', role: 'status' });
  const input = el('input', { type: 'file', multiple: 'multiple', class: 'sr-only', id: `pl-file-${projectId}` });
  const totalMb = Math.round(limits.totalBytes / 1048576);
  const zone = el('label', { class: 'pl-drop', for: input.id },
    el('span', { class: 'pl-drop-ico', 'aria-hidden': 'true', text: '⇪' }),
    el('span', {}, `${L.drop} `, el('u', { text: L.browse })),
    el('span', { class: 'muted small', text: L.dropHint(totalMb) }));
  const note = el('textarea', { rows: '3', maxlength: '600', placeholder: L.notePh, class: 'pl-note' });
  const aiOk = reviews.ai && reviews.left > 0;
  const send = el('button', { type: 'submit', class: 'btn primary', text: aiOk ? L.submit : L.submitChecks });
  const quota = el('p', { class: 'muted small', text: !reviews.ai ? L.noAi : reviews.left > 0 ? L.quota(num(reviews.left), num(reviews.perDay)) : L.quotaOut });
  const results = el('div', { class: 'pl-results' });
  const historyBox = el('div');

  const draw = () => {
    list.replaceChildren(...files.map((f, i) => {
      const rm = el('button', { type: 'button', class: 'pl-x', 'aria-label': `${L.remove} ${f.name}`, text: '×' });
      rm.onclick = () => { files.splice(i, 1); draw(); };
      return el('li', {}, el('span', { class: 'pl-fname', text: f.name }), el('span', { class: 'muted small', text: kb(f.size) }), rm);
    }));
  };
  const add = (picked) => {
    for (const f of picked) {
      if (files.some((x) => x.name === f.name && x.size === f.size)) continue;
      if (f.size > limits.fileBytes) { status.textContent = L.tooBig(f.name, Math.round(limits.fileBytes / 1048576)); continue; }
      files.push(f);
    }
    if (files.length > limits.uploads) { files.length = limits.uploads; status.textContent = L.tooMany(limits.uploads); }
    draw();
  };
  input.onchange = () => { add([...input.files]); input.value = ''; };
  zone.ondragover = (e) => { e.preventDefault(); zone.classList.add('over'); };
  zone.ondragleave = () => zone.classList.remove('over');
  zone.ondrop = (e) => { e.preventDefault(); zone.classList.remove('over'); add([...(e.dataTransfer?.files ?? [])]); };

  const showHistory = (subs) => {
    const attempts = subs?.attempts ?? [];
    if (!attempts.length) return historyBox.replaceChildren();
    historyBox.replaceChildren(el('h3', {}, L.history, subs.best ? el('span', { class: 'muted small', text: ` · ${L.best(subs.best.score)}` }) : null),
      el('ul', { class: 'pl-history' }, ...attempts.map((a) => {
        const b = el('button', { type: 'button', class: 'btn ghost small', text: L.view });
        b.onclick = () => { results.replaceChildren(reviewCard(a, L)); results.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
        return el('li', {}, el('strong', { text: num(a.review.score) }), el('span', { class: 'muted small', text: ` · ${new Date(a.at).toLocaleString(getLang() === 'bn' ? 'bn-BD' : 'en-GB')} · ${a.review.mode === 'ai' ? L.modeAi : L.modeChecks} · ${L.files(a.files.length)}` }), b);
      })));
  };

  const form = el('form', { class: 'card pl-submit', id: 'pl-submit' },
    el('h2', { text: L.submitTitle }), zone, input, list,
    el('label', { class: 'pl-label', text: L.note }), note,
    el('div', { class: 'row' }, send), quota, status);
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!files.length) { status.textContent = L.noFiles; return; }
    const total = files.reduce((n, f) => n + f.size, 0);
    if (total > limits.totalBytes) { status.textContent = L.totalBig(totalMb); return; }
    send.disabled = true; status.textContent = L.reviewing; form.setAttribute('aria-busy', 'true');
    try {
      const payload = await Promise.all(files.map(async (f) => ({ name: f.name, data: await readFile(f) })));
      const res = await api('POST', `/api/project-lab/${enc(projectId)}/submit`, { files: payload, note: note.value, lang: getLang() });
      status.textContent = '';
      results.replaceChildren(reviewCard(res.attempt, L));
      const left = res.reviews;
      quota.textContent = !left.ai ? L.noAi : left.left > 0 ? L.quota(num(left.left), num(left.perDay)) : L.quotaOut;
      send.textContent = left.ai && left.left > 0 ? L.submit : L.submitChecks;
      const prev = submissions?.attempts ?? [];
      submissions = { attempts: [res.attempt, ...prev].slice(0, 8), best: res.best };
      showHistory(submissions);
      results.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      status.textContent = err.message;
    } finally { send.disabled = false; form.removeAttribute('aria-busy'); }
  };
  if (submissions?.attempts?.length) results.replaceChildren(reviewCard(submissions.attempts[0], L));
  showHistory(submissions);
  return { form, results, history: historyBox };
}

// ── the review ──
function recList(title, items, L, cls) {
  return el('section', { class: `pl-recs ${cls}` }, el('h3', { text: title }),
    items.length ? el('ol', {}, ...items.map((r) => el('li', {},
      el('div', { class: 'pl-rec-head' }, el('span', { class: `pl-pri p-${r.priority}`, text: L.priority[r.priority] }), el('strong', {}, ...rich(r.title))),
      r.detail ? el('p', { class: 'small' }, ...rich(r.detail)) : null))) : el('p', { class: 'muted small', text: L.nothing }));
}

export function reviewCard(attempt, L) {
  const v = attempt.review;
  const hasImages = attempt.files.some((f) => f.kind === 'image');
  return el('section', { class: `card pl-review band-${v.band}`, 'aria-labelledby': `rv-${attempt.id}` },
    el('div', { class: 'pl-review-top' },
      el('div', { class: 'pl-score', role: 'img', 'aria-label': `${v.score} / 100` }, el('span', { class: 'pl-score-n', text: num(v.score) }), el('span', { class: 'pl-score-of', text: '/100' })),
      el('div', {},
        el('h2', { id: `rv-${attempt.id}`, text: L.yourReview }),
        el('p', { class: 'pl-band', text: L.band[v.band] }),
        el('span', { class: `pl-mode m-${v.mode}`, text: v.mode === 'ai' ? L.modeAi : L.modeChecks }))),
    v.capReasons.length ? el('div', { class: 'pl-warn' }, el('strong', { text: `${L.capped}: ` }), v.capReasons.join(' ')) : null,
    v.flags.includes('instructions_in_files') ? el('p', { class: 'pl-warn', text: L.injection }) : null,
    hasImages && v.mode === 'ai' && !v.imagesSeen ? el('p', { class: 'muted small', text: L.imagesUnseen }) : null,
    el('p', { class: 'pl-summary', text: v.summary }),
    el('div', { class: 'pl-recs-grid' }, recList(L.improveResult, v.improveResult, L, 'r-result'), recList(L.improveUi, v.improveUi, L, 'r-ui')),
    v.strengths.length ? el('section', { class: 'pl-strengths' }, el('h3', { text: L.strengths }), el('ul', {}, ...v.strengths.map((s) => el('li', { text: s })))) : null,
    v.nextStep ? el('p', { class: 'pl-next' }, el('strong', { text: `${L.nextStep}: ` }), ...rich(v.nextStep)) : null,
    el('details', { class: 'pl-details', open: 'open' }, el('summary', { text: L.rubricScores }),
      el('div', { class: 'vo-bars' }, ...v.rubric.map((r) => el('div', { class: 'vo-bar' },
        el('div', { class: 'vo-bar-head' }, el('strong', {}, r.title, ' ', el('span', { class: `pl-area a-${r.area}`, text: r.areaTitle })), el('span', { text: r.score === null ? L.notScored : `${num(r.score)} · ${num(r.weight)}%` })),
        el('div', { class: 'vo-meter', role: 'img', 'aria-label': `${r.title}: ${r.score ?? 0}` }, el('i', { style: `width:${r.score ?? 0}%` })),
        r.evidence ? el('p', { class: 'muted small', text: r.evidence }) : null)))),
    el('details', { class: 'pl-details' }, el('summary', { text: `${L.checks} (${num(v.checks.filter((c) => c.pass).length)}/${num(v.checks.length)})` }),
      el('ul', { class: 'pl-checks' }, ...v.checks.map((c) => el('li', { class: c.pass ? 'ok' : 'bad' }, el('span', { 'aria-hidden': 'true', text: c.pass ? '✓' : '✗' }),
        el('div', {}, el('span', { text: c.label }), c.pass ? null : el('p', { class: 'muted small', text: c.hint })))))),
    v.missing.length ? el('div', { class: 'pl-warn' }, el('strong', { text: `${L.missing}: ` }), v.missing.map((m) => m.name).join(', ')) : null,
    attempt.skipped.length ? el('p', { class: 'muted small' }, `${L.skipped}: `, attempt.skipped.map((s) => `${s.name} (${L.skipReason[s.reason] ?? s.reason})`).join(', ')) : null,
    v.mode === 'ai' ? el('p', { class: 'muted small', text: L.aiNote }) : null);
}

/** A full course-project page. */
export function buildPage(v, L, main) {
  const p = v.project;
  const panel = submitPanel({ projectId: p.id, limits: v.limits, reviews: v.reviews, submissions: v.submissions }, L);
  const jump = el('a', { class: 'btn ghost small pl-jump', href: '#pl-submit', text: L.jump });
  const side = el('aside', { class: 'vo-side pl-side' },
    panel.form,
    el('section', { class: 'card vo-panel' }, el('h2', { text: L.topics }),
      el('ul', { class: 'pl-topics' }, ...p.topics.map((x) => el('li', {}, x.href ? el('a', { href: x.href, text: x.label }) : el('span', { text: x.label })))),
      p.course ? el('a', { class: 'small', href: p.course, text: L.openCourse }) : null),
    p.siblings.length ? el('section', { class: 'card vo-panel' }, el('h2', { text: L.more }),
      el('ul', { class: 'pl-topics' }, ...p.siblings.map((s) => el('li', {}, el('a', { href: `/project-lab.html?p=${enc(s.id)}`, text: s.title }), el('span', { class: 'muted small', text: ` · ${s.level}` }))))) : null);
  main.replaceChildren(
    el('div', { class: 'vo-head' },
      el('p', { class: 'vo-kicker', text: `${p.subjectTitle} · ${p.levelTitle} · ${L.hrs(p.hours)}` }),
      el('h1', { text: p.title }), el('p', { class: 'vo-intro', text: p.summary }), jump),
    el('div', { class: 'vo-layout pl-layout' },
      el('div', { class: 'vo-main' },
        el('section', { class: 'card pl-brief-msg' }, el('p', { class: 'vo-meta' }, el('strong', { text: `${L.from}: ` }), p.scenario.from), el('p', {}, ...rich(p.scenario.text))),
        ...briefSections(v.brief, L, p.id),
        panel.results, panel.history),
      side));
}

/** The hands-on deliverable shown under a finished simulation. */
export function deliverableSection(v, L) {
  if (!v.deliverable) return v.deliverableLocked ? el('p', { class: 'card muted pl-locked', text: `🔒 ${L.handsLocked}` }) : null;
  const panel = submitPanel({ projectId: v.project.id, limits: v.limits, reviews: v.reviews, submissions: v.submissions }, L);
  return el('section', { class: 'pl-hands', 'aria-labelledby': 'pl-hands-h' },
    el('h2', { id: 'pl-hands-h', class: 'vo-h2', text: L.hands }), el('p', { class: 'muted', text: L.handsIntro }),
    ...briefSections(v.deliverable, L, `${v.project.id}:sim`), panel.form, panel.results, panel.history);
}
