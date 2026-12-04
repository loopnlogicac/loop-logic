// Virtual Office (/virtual-office.html): a simulated working day at a fictional company.
// The intern logs in to a desktop with the apps a new hire uses: Relay (team chat),
// Mail, CodeDesk (code editor) with Clowd AI, Tasks, Wiki and Calendar. Everything
// happens on an office clock that runs faster than real time; people reply when they
// are free. The server decides what people say and grades the day; this page only
// draws it. The editor is a demo: "Run tests" checks code structure, nothing runs.
import { api, getLang, applyI18n, mountNav, el, toast } from './common.js';

const T = {
  en: {
    tagline: 'Learn with purpose', foot: 'Loop & Logic · people, companies and apps in the Virtual Office are fictional',
    kicker: 'Virtual Office · beta', title: 'Your first day at a software company',
    intro: 'Log in to an intern’s desktop: team chat, mail, a code editor with an AI assistant, a ticket board and a wiki. You get a real ticket on an existing codebase. Colleagues go into meetings, go on leave, disagree and sometimes don’t answer. At the end of the day you get a debrief built from what you actually did.',
    how: [['Ongoing project', 'You build one piece of a system that is already live, so read the code before you write any.'], ['Real people', 'Ask the right person. Some are busy, one is on leave and two disagree.'], ['Clowd AI', 'A coding assistant in the editor: fast, confident and sometimes wrong on purpose.'], ['Judged on evidence', 'Code checks, your messages and your pull request decide the debrief.']],
    start: 'Log in and start the day', resume: 'Continue the day', again: 'Try the day again', minutes: (n) => `About ${n} minutes of real time`, best: (n) => `Best: ${n}%`, at: (c) => `Office time ${c}`, soon: 'Coming soon', soonTitle: 'More departments are on the way', practises: 'You will practise',
    apps: { relay: 'Relay', mail: 'Mail', code: 'CodeDesk', tasks: 'Tasks', wiki: 'Wiki', calendar: 'Calendar' },
    appHint: { relay: 'Team chat', mail: 'Email', code: 'Code editor with Clowd AI', tasks: 'Ticket board', wiki: 'Team docs', calendar: 'Who is busy when' },
    wait: 'Wait', waitFor: (m) => `Wait ${m} minutes`, waitNote: 'The office clock jumps ahead. Use it when you are waiting for someone.', endDay: 'End day', endConfirm: 'End your working day now? You will get your debrief.', leave: 'Leave office', clockTitle: 'Office time (runs 6× faster than real time)',
    send: 'Send', teamPh: (g) => `Message #${g} (tag people with @name)`, dmPh: (n) => `Message ${n}`, typing: (n) => `${n} is typing…`, you: 'You', noMessages: 'No messages yet.',
    leaveNote: (n) => `${n} is on leave today and won’t reply here. Check the wiki for who covers.`, awayNote: (n) => `${n} is in the field and replies slowly. Mail may be faster.`, busyNote: (n, l) => `${n}: ${l}. Expect a slow reply.`,
    compose: 'New mail', inbox: 'Inbox', sent: 'Sent', to: 'To', subject: 'Subject', reply: 'Reply', cancel: 'Cancel', noMail: 'Select a message.', team: (g) => `${g} team`, chooseTo: 'Choose at least one person.', noSubject: '(no subject)',
    save: 'Save', saved: 'Saved', run: 'Run tests', pr: 'Create pull request', readOnly: 'Read-only: this file is outside your ticket. If it needs to change, ask the team first.', terminal: 'Terminal', demoRunner: 'demo runner: checks the code’s structure, nothing is executed', explorer: 'Explorer', unsaved: 'Unsaved changes',
    clowdTitle: 'Clowd AI', clowdNote: 'Can be wrong. Check its answers against the code and the ticket.', ask: 'Ask', clowdPh: 'Ask Clowd about the code…', insert: 'Insert at cursor', copy: 'Copy', copied: 'Copied', thinking: 'Clowd is thinking…', openEditable: 'Open a file you can edit first (one without 🔒).',
    prTitle: 'New pull request', prTicket: 'Ticket', prDesc: 'Description', prOpen: 'Open pull request', prTemplate: '## What changed\n\n\n## Why (ticket; decisions: who decided and when)\n\n\n## How I tested it\n\n\n## Open questions\n', prDone: 'Pull request opened. Your reviewer will answer when they are free.', ciTitle: 'CI on your pull request',
    cols: { todo: 'To do', doing: 'In progress', review: 'In review', changes: 'Changes requested', done: 'Done' }, acceptance: 'Acceptance criteria', files: 'Files', reviewer: 'Reviewer', ci: 'CI checks (last pull request)', comments: 'Review comments', noTicket: 'Select a ticket.', points: (n) => `${n} points`,
    free: 'Free all day', nowLine: 'Now',
    debriefTitle: 'End of day', overall: 'Overall', reqs: 'Hidden requirements', foundAt: (w) => `Found ${w}`, notFound: 'Not found', timeline: 'Your day', lesson: 'What strong interns do', notScored: 'Not scored', evidence: 'Evidence',
    many: (n, who) => `${n} new messages · ${who}`, yesterday: 'Yesterday', dayOver: 'The working day is over. Here is your debrief.', retry: 'Reconnecting…', loadFail: 'Could not load the office.',
    mailOnly: 'Mail only', directory: 'Team', minimize: 'Minimize', maximize: 'Maximize', close: 'Close',
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', foot: 'লুপ অ্যান্ড লজিক · ভার্চুয়াল অফিসের মানুষ, প্রতিষ্ঠান আর অ্যাপ কাল্পনিক',
    kicker: 'ভার্চুয়াল অফিস · বেটা', title: 'সফটওয়্যার কোম্পানিতে তোমার প্রথম দিন',
    intro: 'একজন ইন্টার্নের ডেস্কটপে লগ ইন করো: টিম চ্যাট, মেইল, এআই সহকারীসহ কোড এডিটর, টিকিট বোর্ড আর উইকি। চলমান একটা কোডবেসে তুমি সত্যিকারের একটা টিকিট পাবে। সহকর্মীরা মিটিংয়ে যান, ছুটিতে থাকেন, একমত হন না, কখনো উত্তরই দেন না। দিনের শেষে তুমি আসলে যা করেছ, তা থেকে বানানো একটা ডিব্রিফ পাবে।',
    how: [['চলমান প্রজেক্ট', 'আগে থেকে চালু একটা সিস্টেমের একটা অংশ তুমি বানাবে, তাই লেখার আগে কোড পড়ো।'], ['আসল মানুষ', 'ঠিক মানুষকে জিজ্ঞেস করো। কেউ ব্যস্ত, একজন ছুটিতে, আর দুজন একমত নন।'], ['Clowd AI', 'এডিটরের ভেতরে কোডিং সহকারী: দ্রুত, আত্মবিশ্বাসী, আর ইচ্ছে করেই মাঝে মাঝে ভুল।'], ['প্রমাণ দিয়ে মূল্যায়ন', 'কোড যাচাই, তোমার মেসেজ আর pull request দিয়ে ডিব্রিফ ঠিক হয়।']],
    start: 'লগ ইন করে দিন শুরু করো', resume: 'দিনটা চালিয়ে যাও', again: 'দিনটা আবার করো', minutes: (n) => `বাস্তবে প্রায় ${n} মিনিট`, best: (n) => `সেরা: ${n}%`, at: (c) => `অফিসের সময় ${c}`, soon: 'শিগগিরই আসছে', soonTitle: 'আরও বিভাগ আসছে', practises: 'যা অনুশীলন করবে',
    apps: { relay: 'Relay', mail: 'মেইল', code: 'CodeDesk', tasks: 'টাস্ক', wiki: 'উইকি', calendar: 'ক্যালেন্ডার' },
    appHint: { relay: 'টিম চ্যাট', mail: 'ইমেইল', code: 'Clowd AI-সহ কোড এডিটর', tasks: 'টিকিট বোর্ড', wiki: 'টিমের ডকুমেন্ট', calendar: 'কে কখন ব্যস্ত' },
    wait: 'অপেক্ষা', waitFor: (m) => `${m} মিনিট অপেক্ষা`, waitNote: 'অফিসের ঘড়ি সামনে এগিয়ে যাবে। কারও উত্তরের অপেক্ষায় থাকলে ব্যবহার করো।', endDay: 'দিন শেষ', endConfirm: 'এখনই কর্মদিবস শেষ করবে? তুমি ডিব্রিফ পাবে।', leave: 'অফিস থেকে বের হও', clockTitle: 'অফিসের সময় (বাস্তবের চেয়ে ৬ গুণ দ্রুত চলে)',
    send: 'পাঠাও', teamPh: (g) => `#${g}-এ মেসেজ লেখো (@নাম দিয়ে ট্যাগ করো)`, dmPh: (n) => `${n}-কে মেসেজ লেখো`, typing: (n) => `${n} লিখছেন…`, you: 'তুমি', noMessages: 'এখনো কোনো মেসেজ নেই।',
    leaveNote: (n) => `${n} আজ ছুটিতে, এখানে উত্তর দেবেন না। কে তাঁর কাজ দেখছেন, উইকিতে দেখো।`, awayNote: (n) => `${n} মাঠে আছেন, দেরিতে উত্তর দেন। মেইলে হয়তো দ্রুত পাবে।`, busyNote: (n, l) => `${n}: ${l}। উত্তর আসতে দেরি হবে।`,
    compose: 'নতুন মেইল', inbox: 'ইনবক্স', sent: 'পাঠানো', to: 'প্রাপক', subject: 'বিষয়', reply: 'উত্তর দাও', cancel: 'বাতিল', noMail: 'একটা মেসেজ বেছে নাও।', team: (g) => `${g} টিম`, chooseTo: 'অন্তত একজনকে বেছে নাও।', noSubject: '(বিষয় নেই)',
    save: 'সেভ', saved: 'সেভ হয়েছে', run: 'টেস্ট চালাও', pr: 'Pull request খোলো', readOnly: 'শুধু পড়া যাবে: ফাইলটা তোমার টিকিটের বাইরে। বদলাতে হলে আগে টিমকে জিজ্ঞেস করো।', terminal: 'টার্মিনাল', demoRunner: 'ডেমো রানার: কোডের গঠন যাচাই করে, কিছুই চালায় না', explorer: 'এক্সপ্লোরার', unsaved: 'সেভ হয়নি',
    clowdTitle: 'Clowd AI', clowdNote: 'ভুল হতে পারে। উত্তর কোড আর টিকিটের সঙ্গে মিলিয়ে দেখো।', ask: 'জিজ্ঞেস করো', clowdPh: 'কোড নিয়ে Clowd-কে জিজ্ঞেস করো…', insert: 'কার্সরে বসাও', copy: 'কপি', copied: 'কপি হয়েছে', thinking: 'Clowd ভাবছে…', openEditable: 'আগে এমন একটা ফাইল খোলো যেটা বদলানো যায় (🔒 ছাড়া)।',
    prTitle: 'নতুন pull request', prTicket: 'টিকিট', prDesc: 'বর্ণনা', prOpen: 'Pull request খোলো', prTemplate: '## What changed\n\n\n## Why (ticket; decisions: who decided and when)\n\n\n## How I tested it\n\n\n## Open questions\n', prDone: 'Pull request খোলা হয়েছে। রিভিউয়ার ফ্রি হলে উত্তর দেবেন।', ciTitle: 'তোমার pull request-এ CI',
    cols: { todo: 'করা বাকি', doing: 'চলছে', review: 'রিভিউতে', changes: 'বদল চাওয়া হয়েছে', done: 'শেষ' }, acceptance: 'গ্রহণযোগ্যতার শর্ত', files: 'ফাইল', reviewer: 'রিভিউয়ার', ci: 'CI যাচাই (শেষ pull request)', comments: 'রিভিউ মন্তব্য', noTicket: 'একটা টিকিট বেছে নাও।', points: (n) => `${n} পয়েন্ট`,
    free: 'সারা দিন ফ্রি', nowLine: 'এখন',
    debriefTitle: 'দিনের শেষ', overall: 'সামগ্রিক', reqs: 'লুকানো চাহিদা', foundAt: (w) => `পাওয়া গেছে ${w}`, notFound: 'পাওয়া যায়নি', timeline: 'তোমার দিন', lesson: 'ভালো ইন্টার্নরা যা করেন', notScored: 'মূল্যায়ন হয়নি', evidence: 'প্রমাণ',
    many: (n, who) => `${n}টি নতুন মেসেজ · ${who}`, yesterday: 'গতকাল', dayOver: 'কর্মদিবস শেষ। এই নাও তোমার ডিব্রিফ।', retry: 'আবার যুক্ত হচ্ছে…', loadFail: 'অফিস লোড করা যায়নি।',
    mailOnly: 'শুধু মেইল', directory: 'টিম', minimize: 'ছোট করো', maximize: 'বড় করো', close: 'বন্ধ করো',
  },
};
const L = () => T[getLang()];
const main = document.getElementById('main');

// ── icons: original simple glyphs (no product logos) ──
const SVG = {
  relay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h.01M12 10h.01M16 10h.01"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/></svg>',
  tasks: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="10" rx="1"/><rect x="17" y="4" width="4" height="7" rx="1"/></svg>',
  wiki: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7M8 11h5"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  clowd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-1 9z"/><path d="M10 14h.01M14 14h.01"/></svg>',
};
const icon = (name, cls = '') => { const s = el('span', { class: `ico ${cls}`, 'aria-hidden': 'true' }); s.innerHTML = SVG[name]; return s; };
const APP_IDS = ['relay', 'mail', 'code', 'tasks', 'wiki', 'calendar'];

// ── state ──
let SID = null; // scenario id
let S = null; // last state from the server
let fetchedAt = 0;
let pollTimer = null, clockTimer = null, polling = false;
const ui = { wins: {}, z: 30, chat: 'team', mailFolder: 'inbox', mailSel: null, compose: null, ticket: null, doc: null, file: null, tabs: [], files: {}, dirty: new Set(), seen: new Set(), clowdBusy: false, term: [], prDraft: null, debriefShown: false, readSent: new Set() };

const person = (id) => S?.people.find((p) => p.id === id);
const first = (id) => (id === 'me' ? L().you : (person(id)?.name.split(' ')[0] ?? id));
const nameOf = (id) => (id === 'me' ? L().you : (person(id)?.name ?? id));
const avatar = (id, size = 'm') => {
  const p = person(id);
  return el('span', { class: `av av-${size}`, style: `background:${p?.color ?? '#475569'}`, 'aria-hidden': 'true', text: id === 'me' ? '★' : (p?.initials ?? '?') });
};
const dot = (state) => el('span', { class: `st-dot st-${state}`, 'aria-hidden': 'true' });
const paras = (text) => String(text).split('\n').map((line) => (line ? el('span', { class: 'line', text: line }) : el('br')));

// ── boot ──
async function boot() {
  applyI18n(L());
  mountNav('office', () => { applyI18n(L()); if (S && document.querySelector('.desk')) drawDesktop(true); else showLobby(); });
  const want = new URLSearchParams(location.search).get('s');
  if (want) { SID = want; try { await load(true); return drawDesktop(); } catch { SID = null; } }
  showLobby();
}

async function showLobby() {
  stopTimers();
  S = null;
  let data;
  try { data = await api('GET', '/api/office'); } catch (e) { main.replaceChildren(el('div', { class: 'wrap' }, el('p', { class: 'vo-err', text: `${L().loadFail} ${e.message}` }))); return; }
  const t = L();
  const card = (s) => {
    const p = s.progress;
    const go = async (restart) => { SID = s.id; try { setState(await api('POST', `/api/office/${encodeURIComponent(s.id)}/start`, { restart }), true); history.replaceState(null, '', `?s=${encodeURIComponent(s.id)}`); drawDesktop(); } catch (e) { toast(e.message); } };
    return el('article', { class: 'lg-card main' },
      el('div', {},
        el('div', { class: 'lg-dept', text: `${s.department} · ${s.company}` }),
        el('h2', { text: s.title }),
        el('p', { class: 'lg-role', text: s.role }),
        el('p', { text: s.summary })),
      el('div', { class: 'lg-side' },
        el('div', { class: 'lg-sub', text: t.practises }),
        el('ul', { class: 'lg-chips' }, s.practises.map((x) => el('li', { text: x }))),
        el('div', { class: 'lg-foot' },
        el('span', { class: 'lg-meta', text: [t.minutes(s.minutes), p?.best != null ? t.best(p.best) : null, p?.status === 'active' ? t.at(p.clock) : null].filter(Boolean).join(' · ') }),
        el('div', { class: 'lg-btns' },
          p?.status === 'active' ? el('button', { class: 'vo-btn', type: 'button', text: t.resume, onclick: async () => { SID = s.id; try { await load(true); history.replaceState(null, '', `?s=${encodeURIComponent(s.id)}`); drawDesktop(); } catch (e) { toast(e.message); } } }) : null,
          el('button', { class: p?.status === 'active' ? 'vo-btn ghost' : 'vo-btn', type: 'button', text: p ? t.again : t.start, onclick: () => go(Boolean(p)) })))));
  };
  main.replaceChildren(el('div', { class: 'lg' },
    el('div', { class: 'lg-inner' },
      el('p', { class: 'lg-kicker', text: t.kicker }),
      el('h1', { text: t.title }),
      el('p', { class: 'lg-intro', text: t.intro }),
      el('div', { class: 'lg-how' }, t.how.map(([h, p]) => el('div', { class: 'lg-how-item' }, el('strong', { text: h }), el('p', { text: p })))),
      el('div', { class: 'lg-grid' }, data.scenarios.map(card)),
      el('h2', { class: 'lg-h', text: t.soonTitle }),
      el('div', { class: 'lg-soon' }, data.comingSoon.map((c) => el('article', { class: 'lg-card soon' }, el('div', { class: 'lg-dept', text: `${c.department} · ${t.soon}` }), el('h3', { text: c.title }), el('p', { text: c.summary })))))));
}

// ── talking to the server ──
async function load(full = false) {
  const next = await api('GET', `/api/office/${encodeURIComponent(SID)}${full ? '?full=1' : ''}`);
  setState(next, full);
}
function setState(next, full = false) {
  const prev = S;
  if (!full && prev) for (const k of ['repo', 'docs', 'calendar', 'clowdWelcome']) next[k] = prev[k];
  S = next;
  fetchedAt = Date.now();
  if (full) for (const f of S.repo.files) if (!(f.path in ui.files) || !ui.dirty.has(f.path)) ui.files[f.path] = f.content;
  if (prev) notifyNew(); else for (const m of allMessages()) ui.seen.add(m.id);
  if (document.querySelector('.desk')) refresh();
}
const allMessages = () => [...S.chats.flatMap((c) => c.messages.map((m) => ({ ...m, ch: c.id }))), ...S.mail.messages.map((m) => ({ ...m, ch: 'mail' }))];
async function post(path, body) {
  return api('POST', `/api/office/${encodeURIComponent(SID)}/${path}`, body ?? {});
}
function markRead(kind, id) {
  const key = `${kind}:${id}`;
  if (kind !== 'chat' && kind !== 'mail' && ui.readSent.has(key)) return;
  ui.readSent.add(key);
  post('read', { kind, id }).catch(() => {});
}

function startTimers() {
  stopTimers();
  pollTimer = setInterval(async () => {
    if (document.hidden || polling || !SID || S?.ended && ui.debriefShown) return;
    polling = true;
    try { await load(); } catch { /* next tick */ } finally { polling = false; }
  }, 4000);
  clockTimer = setInterval(drawClock, 1000);
}
function stopTimers() { clearInterval(pollTimer); clearInterval(clockTimer); pollTimer = clockTimer = null; }

// ── notifications for new messages from colleagues ──
function notifyNew() {
  const fresh = allMessages().filter((m) => !ui.seen.has(m.id));
  for (const m of fresh) ui.seen.add(m.id);
  const box = document.querySelector('.desk-notifs');
  const show = fresh.filter((m) => m.from !== 'me' && !(m.ch === 'mail' ? isFront('mail') : isFront('relay') && ui.chat === m.ch));
  if (!box || !show.length) return;
  if (show.length > 2) {
    const last = show.at(-1);
    const card = el('button', { class: 'notif', type: 'button', onclick: () => { card.remove(); if (last.ch === 'mail') openApp('mail'); else { ui.chat = last.ch; openApp('relay'); } } },
      el('span', { class: 'notif-count', text: String(show.length) }),
      el('span', { class: 'notif-body' }, el('strong', { text: L().many(show.length, [...new Set(show.map((m) => first(m.from)))].join(', ')) }), el('span', { text: `${first(last.from)}: ${last.text.slice(0, 90)}` })));
    box.prepend(card);
    while (box.children.length > 3) box.lastChild.remove();
    setTimeout(() => card.remove(), 7000);
    return;
  }
  for (const m of show) {
    const card = el('button', { class: 'notif', type: 'button', onclick: () => { card.remove(); if (m.ch === 'mail') { ui.mailFolder = 'inbox'; ui.mailSel = m.id; ui.compose = null; openApp('mail'); mail.markAll(); } else { ui.chat = m.ch; openApp('relay'); } } },
      avatar(m.from, 's'),
      el('span', { class: 'notif-body' }, el('strong', { text: `${nameOf(m.from)}${m.ch === 'mail' ? ' · ' + L().apps.mail : m.ch === 'team' ? ' · #' + S.scenario.group : ''}` }), el('span', { text: (m.subject ? `${m.subject}: ` : '') + m.text.slice(0, 110) })));
    box.prepend(card);
    while (box.children.length > 3) box.lastChild.remove();
    setTimeout(() => card.remove(), 7000);
  }
}

// ── desktop ──
function drawDesktop(keep = false) {
  const t = L();
  const reopen = keep ? Object.entries(ui.wins).filter(([, w]) => !w.el.hidden).map(([id]) => id) : [];
  ui.wins = {};
  ui.debriefShown = false;
  const desk = el('div', { class: 'desk', role: 'application', 'aria-label': `${S.scenario.company} desktop` },
    el('div', { class: 'desk-top' },
      el('div', { class: 'desk-brand' }, el('span', { class: 'desk-logo', 'aria-hidden': 'true', text: S.scenario.company.slice(0, 1) }), el('strong', { text: S.scenario.company }), el('span', { class: 'desk-sub', text: S.scenario.title })),
      el('div', { class: 'desk-actions' },
        el('span', { class: 'desk-clock', title: t.clockTitle }, el('span', { class: 'desk-date', text: S.scenario.date }), el('strong', { id: 'clock', text: S.clockText })),
        waitMenu(),
        el('button', { class: 'desk-btn', type: 'button', text: t.endDay, onclick: endDay }),
        el('button', { class: 'desk-btn ghost', type: 'button', text: t.leave, onclick: () => { history.replaceState(null, '', location.pathname); showLobby(); } }))),
    el('div', { class: 'desk-area' },
      el('div', { class: 'desk-icons' }, APP_IDS.map((id) => el('button', { class: 'desk-icon', type: 'button', 'data-app': id, onclick: () => openApp(id) },
        el('span', { class: `tile tile-${id}` }, icon(id), el('span', { class: 'badge', hidden: true })), el('span', { class: 'tile-label', text: t.apps[id] })))),
      el('div', { class: 'desk-layer' }),
      el('div', { class: 'desk-notifs', 'aria-live': 'polite' })),
    el('nav', { class: 'dock', 'aria-label': 'Apps' }, APP_IDS.map((id) => el('button', { class: 'dock-btn', type: 'button', 'data-app': id, title: `${t.apps[id]}: ${t.appHint[id]}`, 'aria-label': t.apps[id], onclick: () => dockClick(id) },
      el('span', { class: `tile tile-${id}` }, icon(id), el('span', { class: 'badge', hidden: true })), el('span', { class: 'dock-dot', hidden: true })))));
  main.replaceChildren(desk);
  fitDesk();
  scrollTo(0, 0);
  startTimers();
  refresh();
  if (S.ended) showDebrief();
  else if (reopen.length) for (const id of reopen) openApp(id);
  else {
    const area = document.querySelector('.desk-layer').getBoundingClientRect();
    openApp('mail', { x: 110, y: 10 });
    openApp('relay', { x: Math.max(130, area.width - SIZES.relay[0] - 16), y: Math.min(70, Math.max(10, area.height - SIZES.relay[1] - 10)) });
    const first = S.mail.messages.filter((m) => m.from !== 'me').at(-1);
    if (first && !ui.mailSel) { ui.mailSel = first.id; mail.markAll(); APPS.mail.refresh(); }
  }
}

/** The desktop fills the window below the site header. */
function fitDesk() {
  const top = document.querySelector('header.top');
  document.documentElement.style.setProperty('--top-h', `${top ? top.offsetHeight : 70}px`);
}
addEventListener('resize', fitDesk);

function waitMenu() {
  const t = L();
  const menu = el('div', { class: 'wait-menu', hidden: true },
    el('p', { text: t.waitNote }),
    [15, 30, 60].map((m) => el('button', { type: 'button', text: t.waitFor(m), onclick: async () => { menu.hidden = true; try { setState(await post('wait', { minutes: m })); } catch (e) { toast(e.message); } } })));
  const btn = el('button', { class: 'desk-btn', type: 'button', 'aria-expanded': 'false', text: t.wait, onclick: () => { menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden)); } });
  document.addEventListener('click', (e) => { if (!menu.hidden && !e.target.closest('.wait')) { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
  return el('div', { class: 'wait' }, btn, menu);
}

async function endDay() {
  if (!confirm(L().endConfirm)) return;
  try { setState(await post('end')); } catch (e) { toast(e.message); }
}

function drawClock() {
  const c = document.getElementById('clock');
  if (!c || !S) return;
  let m = S.clock;
  if (!S.ended) m = Math.min(S.dayEnd, S.clock + Math.floor(((Date.now() - fetchedAt) / 60000) * S.speed));
  c.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

// ── windows ──
const SIZES = { relay: [760, 520], mail: [780, 520], code: [1040, 640], tasks: [820, 520], wiki: [760, 540], calendar: [760, 420] };
function isFront(id) {
  const w = ui.wins[id];
  if (!w || w.el.hidden) return false;
  return Number(w.el.style.zIndex) === ui.z;
}
function focusWin(w) {
  ui.z += 1;
  w.el.style.zIndex = String(ui.z);
  for (const x of Object.values(ui.wins)) x.el.classList.toggle('front', x === w);
  APPS[w.id].onFocus?.();
  refreshDock();
}
function dockClick(id) {
  const w = ui.wins[id];
  if (w && !w.el.hidden && isFront(id)) { w.el.hidden = true; refreshDock(); }
  else openApp(id);
}
function openApp(id, pos) {
  const t = L();
  let w = ui.wins[id];
  if (w) { w.el.hidden = false; focusWin(w); APPS[id].refresh(); return w; }
  const layer = document.querySelector('.desk-layer');
  const body = el('div', { class: 'win-body' });
  const n = Object.keys(ui.wins).length;
  const [width, height] = SIZES[id];
  const area = layer.getBoundingClientRect();
  const x = Math.max(8, Math.min(pos?.x ?? 120 + n * 34, area.width - width - 8));
  const y = Math.max(8, Math.min(pos?.y ?? 14 + n * 28, area.height - height - 8));
  const win = el('section', { class: `win win-${id}`, role: 'dialog', 'aria-label': t.apps[id], style: `left:${x}px;top:${y}px;width:${Math.min(width, area.width - 16)}px;height:${Math.min(height, area.height - 16)}px` });
  const bar = el('div', { class: 'win-bar' },
    el('span', { class: `tile tile-${id} tile-xs` }, icon(id)),
    el('strong', { text: t.apps[id] }), el('span', { class: 'win-hint', text: t.appHint[id] }),
    el('div', { class: 'win-btns' },
      el('button', { type: 'button', 'aria-label': t.minimize, title: t.minimize, text: '–', onclick: (e) => { e.stopPropagation(); win.hidden = true; refreshDock(); } }),
      el('button', { type: 'button', 'aria-label': t.maximize, title: t.maximize, text: '□', onclick: (e) => { e.stopPropagation(); win.classList.toggle('max'); } }),
      el('button', { type: 'button', 'aria-label': t.close, title: t.close, text: '×', onclick: (e) => { e.stopPropagation(); win.remove(); delete ui.wins[id]; refreshDock(); } })));
  win.append(bar, body);
  win.addEventListener('pointerdown', () => focusWin(w));
  drag(bar, win, layer);
  layer.append(win);
  w = { id, el: win, body };
  ui.wins[id] = w;
  APPS[id].mount(body);
  APPS[id].refresh();
  focusWin(w);
  return w;
}
function drag(handle, win, layer) {
  handle.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || win.classList.contains('max') || matchMedia('(max-width: 760px)').matches) return;
    const r = win.getBoundingClientRect(), a = layer.getBoundingClientRect();
    const dx = e.clientX - r.left, dy = e.clientY - r.top;
    handle.setPointerCapture(e.pointerId);
    const move = (ev) => {
      win.style.left = `${Math.max(0, Math.min(ev.clientX - a.left - dx, a.width - 120))}px`;
      win.style.top = `${Math.max(0, Math.min(ev.clientY - a.top - dy, a.height - 40))}px`;
    };
    const up = () => { handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', up); };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
  });
}

// ── badges and refresh ──
function counts() {
  return {
    relay: S.chats.reduce((n, c) => n + c.unread, 0),
    mail: S.mail.unread,
    tasks: S.tickets.filter((x) => x.state === 'changes').length,
  };
}
function refreshDock() {
  const c = counts();
  for (const b of document.querySelectorAll('.desk-icon, .dock-btn')) {
    const id = b.dataset.app;
    const badge = b.querySelector('.badge');
    badge.hidden = !c[id];
    badge.textContent = c[id] ? String(c[id]) : '';
    const d = b.querySelector('.dock-dot');
    if (d) d.hidden = !ui.wins[id];
  }
}
function refresh() {
  drawClock();
  for (const id of Object.keys(ui.wins)) if (!ui.wins[id].el.hidden) APPS[id].refresh();
  refreshDock();
  if (S.ended && !ui.debriefShown) showDebrief();
}

// ── Relay (team chat) ──
const relay = {
  r: null,
  mount(body) {
    const t = L();
    const list = el('nav', { class: 'rl-list' });
    const head = el('header', { class: 'rl-head' });
    const note = el('p', { class: 'rl-note', hidden: true });
    const msgs = el('div', { class: 'rl-msgs', 'aria-live': 'polite' });
    const typing = el('p', { class: 'rl-typing' });
    const ta = el('textarea', { rows: 2, 'aria-label': t.send });
    const form = el('form', { class: 'rl-compose', onsubmit: async (e) => {
      e.preventDefault();
      const text = ta.value.trim();
      if (!text) return;
      const c = S.chats.find((x) => x.id === ui.chat);
      ta.disabled = true;
      try { setState(await post('messages', c.kind === 'group' ? { ch: 'team', text } : { ch: 'dm', to: c.person, text })); ta.value = ''; } catch (err) { toast(err.message); } finally { ta.disabled = false; ta.focus(); }
    } }, ta, el('button', { class: 'vo-btn', type: 'submit', text: t.send }));
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
    body.append(el('div', { class: 'rl' }, list, el('section', { class: 'rl-main' }, head, note, msgs, typing, form)));
    this.r = { list, head, note, msgs, typing, ta, last: '' };
  },
  onFocus() { this.markSeen(); },
  markSeen() { const c = S.chats.find((x) => x.id === ui.chat); if (c?.unread && isFront('relay')) { c.unread = 0; markRead('chat', c.id); refreshDock(); } },
  refresh() {
    const t = L(), r = this.r;
    if (!r) return;
    const listSig = `${ui.chat}:${getLang()}:${S.chats.map((c) => `${c.id}${c.unread}${c.typing.join()}${c.messages.at(-1)?.id ?? ''}`).join()}:${S.people.map((p) => p.status.state).join()}`;
    if (listSig !== r.listSig) { r.listSig = listSig; this.drawList(); }
    this.drawChat();
  },
  drawList() {
    const t = L(), r = this.r;
    const focused = document.activeElement?.closest?.('.rl-item')?.dataset.chat;
    r.list.replaceChildren(...S.chats.map((c) => {
      const p = c.person ? person(c.person) : null;
      const last = c.messages.at(-1);
      return el('button', { type: 'button', 'data-chat': c.id, 'aria-current': c.id === ui.chat ? 'true' : undefined, class: `rl-item${c.id === ui.chat ? ' on' : ''}`, onclick: () => { ui.chat = c.id; this.refresh(); r.ta.focus(); } },
        c.kind === 'group' ? el('span', { class: 'av av-m av-group', 'aria-hidden': 'true', text: '#' }) : el('span', { class: 'av-wrap' }, avatar(c.person), dot(p.status.state)),
        el('span', { class: 'rl-item-text' }, el('strong', { text: c.kind === 'group' ? `#${c.title}` : c.title }), el('span', { class: 'rl-last', text: c.typing.length ? t.typing(c.typing[0]) : last ? `${first(last.from)}: ${last.text}` : (p?.status.label ?? '') })),
        c.unread ? el('span', { class: 'rl-unread', text: String(c.unread) }) : null);
    }));
    if (focused) r.list.querySelector(`[data-chat="${CSS.escape(focused)}"]`)?.focus();
  },
  drawChat() {
    const t = L(), r = this.r;
    const c = S.chats.find((x) => x.id === ui.chat) ?? S.chats[0];
    ui.chat = c.id;
    const p = c.person ? person(c.person) : null;
    r.head.replaceChildren(
      c.kind === 'group' ? el('span', { class: 'av av-m av-group', text: '#' }) : avatar(c.person),
      el('div', {}, el('strong', { text: c.kind === 'group' ? `#${c.title}` : c.title }),
        el('span', { class: 'rl-status' }, c.kind === 'group' ? c.members.map((id) => first(id)).join(', ') : [dot(p.status.state), ` ${p.role} · ${p.status.label}`])));
    const st = p?.status.state;
    r.note.hidden = !(st === 'leave' || st === 'away' || st === 'meeting' || st === 'lunch' || st === 'focus');
    if (!r.note.hidden) r.note.textContent = st === 'leave' ? t.leaveNote(p.name) : st === 'away' ? t.awayNote(first(p.id)) : t.busyNote(first(p.id), p.status.label);
    const sig = `${c.id}:${c.messages.length}:${getLang()}`;
    if (sig !== r.last) {
      const atBottom = r.msgs.scrollHeight - r.msgs.scrollTop - r.msgs.clientHeight < 60;
      r.msgs.replaceChildren(...(c.messages.length ? c.messages.map((m) => el('div', { class: `bubble${m.from === 'me' ? ' mine' : ''}` },
        m.from !== 'me' ? avatar(m.from, 's') : null,
        el('div', { class: 'bubble-body' }, el('div', { class: 'bubble-head' }, el('strong', { text: nameOf(m.from) }), el('time', { text: m.yesterday ? `${t.yesterday} ${m.at}` : m.at })), el('div', { class: 'bubble-text' }, paras(m.text))))) : [el('p', { class: 'muted', text: t.noMessages })]));
      if (atBottom || r.last.split(':')[0] !== c.id) r.msgs.scrollTop = r.msgs.scrollHeight;
      r.last = sig;
    }
    r.typing.textContent = c.typing.length ? t.typing(c.typing.join(', ')) : '';
    r.ta.placeholder = c.kind === 'group' ? t.teamPh(c.title) : t.dmPh(first(c.person));
    this.markSeen();
  },
};

// ── Mail ──
const mail = {
  r: null,
  mount(body) {
    const list = el('div', { class: 'ml-list' });
    const read = el('div', { class: 'ml-read' });
    const tabs = el('div', { class: 'ml-tabs' });
    body.append(el('div', { class: 'ml' }, el('aside', { class: 'ml-side' }, el('button', { class: 'vo-btn', type: 'button', text: L().compose, onclick: () => this.startCompose({ to: [], subject: '', text: '', replyTo: null }) }), tabs, list), read));
    this.r = { list, read, tabs, sig: '' };
  },
  startCompose(c) { ui.compose = c; this.r.sig = ''; this.r.read.replaceChildren(); this.refresh(); },
  markAll() { if (S.mail.unread) { S.mail.unread = 0; markRead('mail', 'inbox'); refreshDock(); } },
  refresh() {
    const t = L(), r = this.r;
    if (!r) return;
    const all = S.mail.messages;
    const incoming = all.filter((m) => m.from !== 'me');
    const unreadIds = new Set(S.mail.unread ? incoming.slice(-S.mail.unread).map((m) => m.id) : []);
    const items = all.filter((m) => (ui.mailFolder === 'sent' ? m.from === 'me' : m.from !== 'me')).slice().reverse();
    const listSig = `${ui.mailFolder}:${ui.mailSel}:${getLang()}:${all.length}:${S.mail.unread}`;
    if (listSig !== r.listSig) r.listSig = listSig, r.tabs.replaceChildren(...['inbox', 'sent'].map((f) => el('button', { type: 'button', class: ui.mailFolder === f ? 'on' : '', text: t[f], onclick: () => { ui.mailFolder = f; ui.mailSel = null; ui.compose = null; this.refresh(); } }))), r.list.replaceChildren(...items.map((m) => el('button', { type: 'button', class: `ml-item${m.id === ui.mailSel ? ' on' : ''}${unreadIds.has(m.id) ? ' unread' : ''}`, onclick: () => { ui.mailSel = m.id; ui.compose = null; if (unreadIds.has(m.id)) this.markAll(); this.refresh(); } },
      el('span', { class: 'ml-from', text: ui.mailFolder === 'sent' ? `${t.to}: ${m.to.map(nameOf).join(', ')}` : nameOf(m.from) }),
      el('span', { class: 'ml-time', text: m.yesterday ? t.yesterday : m.at }),
      el('span', { class: 'ml-subj', text: m.subject || t.noSubject }),
      el('span', { class: 'ml-snip', text: m.text.slice(0, 80) }))));
    if (ui.compose) { if (!r.read.querySelector('.ml-compose')) this.drawCompose(); return; }
    const m = all.find((x) => x.id === ui.mailSel);
    const sig = `${m?.id ?? ''}:${getLang()}`;
    if (sig === r.sig) return;
    r.sig = sig;
    if (!m) { r.read.replaceChildren(el('p', { class: 'muted ml-empty', text: t.noMail })); return; }
    const recipients = m.to.map((x) => (x === 'team' ? t.team(S.scenario.group) : x === 'me' ? t.you : nameOf(x))).join(', ');
    r.read.replaceChildren(
      el('h3', { text: m.subject || t.noSubject }),
      el('div', { class: 'ml-meta' }, avatar(m.from), el('div', {}, el('strong', { text: nameOf(m.from) }), el('span', { text: `${person(m.from)?.email ?? ''}` }), el('span', { text: `${t.to}: ${recipients} · ${m.yesterday ? t.yesterday + ' ' : ''}${m.at}` }))),
      el('div', { class: 'ml-body' }, paras(m.text)),
      m.from !== 'me' ? el('button', { class: 'vo-btn ghost', type: 'button', text: t.reply, onclick: () => this.startCompose({ to: [m.from], subject: m.subject?.startsWith('Re: ') ? m.subject : `Re: ${m.subject ?? ''}`, text: '', replyTo: m.id }) }) : null);
  },
  drawCompose() {
    const t = L(), c = ui.compose;
    const boxes = S.people.map((p) => el('label', { class: 'ml-to' }, el('input', { type: 'checkbox', value: p.id, checked: c.to.includes(p.id) || undefined, onchange: (e) => { c.to = e.target.checked ? [...c.to, p.id] : c.to.filter((x) => x !== p.id); } }), ` ${p.name}`, el('small', { text: ` · ${p.role}` })));
    const subject = el('input', { type: 'text', value: c.subject, 'aria-label': t.subject, oninput: (e) => { c.subject = e.target.value; } });
    const text = el('textarea', { rows: 10, 'aria-label': t.compose, oninput: (e) => { c.text = e.target.value; } });
    text.value = c.text;
    this.r.read.replaceChildren(el('form', { class: 'ml-compose', onsubmit: async (e) => {
      e.preventDefault();
      if (!c.to.length) return toast(t.chooseTo);
      try { setState(await post('messages', { ch: 'mail', to: c.to, subject: c.subject, text: c.text, replyTo: c.replyTo })); ui.compose = null; ui.mailFolder = 'sent'; ui.mailSel = null; this.r.sig = ''; this.refresh(); } catch (err) { toast(err.message); }
    } },
    el('h3', { text: t.compose }),
    el('fieldset', {}, el('legend', { text: t.to }), boxes),
    el('label', { class: 'fld' }, el('span', { text: t.subject }), subject),
    text,
    el('div', { class: 'row' }, el('button', { class: 'vo-btn', type: 'submit', text: t.send }), el('button', { class: 'vo-btn ghost', type: 'button', text: t.cancel, onclick: () => { ui.compose = null; this.r.sig = ''; this.refresh(); } }))));
  },
};

// ── CodeDesk with Clowd AI (demo editor) ──
const code = {
  r: null,
  mount(body) {
    const t = L();
    const tree = el('div', { class: 'cd-tree' });
    const tabs = el('div', { class: 'cd-tabs' });
    const banner = el('p', { class: 'cd-banner', hidden: true });
    const gutter = el('pre', { class: 'cd-gutter', 'aria-hidden': 'true' });
    const ta = el('textarea', { class: 'cd-text', spellcheck: 'false', wrap: 'off', 'aria-label': 'Code editor' });
    const term = el('pre', { class: 'cd-term', 'aria-live': 'polite' });
    const chat = el('div', { class: 'cd-clowd-log' });
    const ask = el('textarea', { rows: 3, placeholder: t.clowdPh, 'aria-label': t.clowdPh });
    const askBtn = el('button', { class: 'vo-btn', type: 'submit', text: t.ask });
    ta.addEventListener('input', () => { if (!ui.file) return; ui.files[ui.file] = ta.value; ui.dirty.add(ui.file); this.drawGutter(); this.drawTabs(); });
    ta.addEventListener('scroll', () => { gutter.scrollTop = ta.scrollTop; });
    ta.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); this.save(); }
      else if (e.key === 'Tab' && !ta.readOnly) { e.preventDefault(); ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
    });
    ask.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask.form.requestSubmit(); } });
    body.append(el('div', { class: 'cd' },
      el('div', { class: 'cd-tools' },
        el('span', { class: 'cd-repo', text: S.scenario.repo }),
        el('button', { class: 'vo-btn ghost', type: 'button', text: t.save, onclick: () => this.save() }),
        el('button', { class: 'vo-btn ghost', type: 'button', text: t.run, onclick: () => this.run() }),
        el('button', { class: 'vo-btn', type: 'button', text: t.pr, onclick: () => this.prDialog() })),
      el('aside', { class: 'cd-side' }, el('div', { class: 'cd-h', text: t.explorer }), tree),
      el('section', { class: 'cd-main' }, tabs, banner, el('div', { class: 'cd-editor' }, gutter, ta), el('div', { class: 'cd-h', text: `${t.terminal} · ${t.demoRunner}` }), term),
      el('aside', { class: 'cd-clowd' },
        el('div', { class: 'cd-clowd-h' }, icon('clowd'), el('strong', { text: t.clowdTitle }), el('span', { text: t.clowdNote })),
        chat,
        el('form', { class: 'cd-ask', onsubmit: (e) => { e.preventDefault(); this.ask(ask, askBtn); } }, ask, askBtn))));
    this.r = { tree, tabs, banner, gutter, ta, term, chat, body };
    this.drawTree();
    if (!ui.file) this.open(S.repo.files.find((f) => f.editable)?.path ?? S.repo.files[0].path);
    else this.open(ui.file);
    this.drawTerm();
  },
  drawTree() {
    const groups = {};
    for (const f of S.repo.files) { const dir = f.path.includes('/') ? f.path.split('/')[0] : ''; (groups[dir] ??= []).push(f); }
    this.r.tree.replaceChildren(...Object.entries(groups).sort(([a], [b]) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b))).flatMap(([dir, files]) => [
      dir ? el('div', { class: 'cd-dir', text: `${dir}/` }) : null,
      ...files.map((f) => el('button', { type: 'button', class: `cd-file${f.path === ui.file ? ' on' : ''}${dir ? ' in' : ''}`, onclick: () => this.open(f.path) },
        el('span', { text: f.path.split('/').pop() }), f.editable ? null : el('span', { class: 'cd-lock', 'aria-label': 'read-only', text: '🔒' }), ui.dirty.has(f.path) ? el('span', { class: 'cd-dirty', text: '●' }) : null)),
    ].filter(Boolean)));
  },
  drawTabs() {
    this.r.tabs.replaceChildren(...ui.tabs.map((p) => el('span', { class: `cd-tab${p === ui.file ? ' on' : ''}` },
      el('button', { type: 'button', text: `${p.split('/').pop()}${ui.dirty.has(p) ? ' ●' : ''}`, onclick: () => this.open(p) }),
      el('button', { type: 'button', class: 'cd-x', 'aria-label': L().close, text: '×', onclick: () => { ui.tabs = ui.tabs.filter((x) => x !== p); if (ui.file === p) this.open(ui.tabs.at(-1) ?? S.repo.files[0].path); else this.drawTabs(); } }))));
    this.drawTree();
  },
  drawGutter() {
    const n = this.r.ta.value.split('\n').length;
    this.r.gutter.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
    this.r.gutter.scrollTop = this.r.ta.scrollTop;
  },
  open(path) {
    const f = S.repo.files.find((x) => x.path === path);
    if (!f) return;
    ui.file = path;
    if (!ui.tabs.includes(path)) ui.tabs.push(path);
    const r = this.r;
    r.ta.value = ui.files[path] ?? f.content;
    r.ta.readOnly = !f.editable;
    r.banner.hidden = f.editable;
    r.banner.textContent = f.editable ? '' : L().readOnly;
    r.ta.scrollTop = 0;
    this.drawGutter();
    this.drawTabs();
    markRead('file', path);
  },
  async save(quiet = false) {
    const t = L();
    for (const p of [...ui.dirty]) {
      try { await post('files', { path: p, content: ui.files[p] }); ui.dirty.delete(p); } catch (e) { toast(e.message); return false; }
    }
    if (!quiet) toast(t.saved);
    this.drawTabs();
    return true;
  },
  drawTerm() { this.r.term.textContent = ui.term.join('\n'); this.r.term.scrollTop = this.r.term.scrollHeight; },
  async run() {
    if (!(await this.save(true))) return;
    try {
      const res = await post('run');
      ui.term.push('$ pytest -q', ...res.collected, ...res.results.flatMap((x) => [`${x.pass ? 'PASSED' : 'FAILED'}  ${x.name}`, ...(x.failure ? [`        ${x.failure}`] : [])]), `${res.passed} passed, ${res.failed} failed`, '');
      this.drawTerm();
    } catch (e) { toast(e.message); }
  },
  prDialog() {
    const t = L();
    const r = this.r;
    r.body.querySelector('.cd-modal')?.remove();
    const open = S.tickets.filter((x) => x.state !== 'done');
    ui.prDraft ??= t.prTemplate;
    const sel = el('select', { 'aria-label': t.prTicket }, open.map((x) => el('option', { value: x.id, text: `${x.id} · ${x.title}` })));
    const desc = el('textarea', { rows: 12, 'aria-label': t.prDesc, oninput: (e) => { ui.prDraft = e.target.value; } });
    desc.value = ui.prDraft;
    const modal = el('div', { class: 'cd-modal' }, el('form', { class: 'cd-modal-box', onsubmit: async (e) => {
      e.preventDefault();
      if (!(await this.save(true))) return;
      try {
        const res = await post('submit', { ticket: sel.value, description: desc.value });
        ui.term.push(`$ git push origin ${sel.value.toLowerCase()}  &&  open pull request`, `${t.ciTitle}:`, ...res.ci.map((c) => `  ${c.pass ? '✓' : '✗'} ${c.name}`), '');
        this.drawTerm();
        modal.remove();
        ui.prDraft = null;
        toast(t.prDone);
        await load();
      } catch (err) { toast(err.message); }
    } },
    el('h3', { text: t.prTitle }),
    el('label', { class: 'fld' }, el('span', { text: t.prTicket }), sel),
    el('label', { class: 'fld' }, el('span', { text: t.prDesc }), desc),
    el('div', { class: 'row' }, el('button', { class: 'vo-btn', type: 'submit', disabled: open.length ? undefined : true, text: t.prOpen }), el('button', { class: 'vo-btn ghost', type: 'button', text: t.cancel, onclick: () => modal.remove() }))));
    r.body.append(modal);
    desc.focus();
  },
  async ask(box, btn) {
    const q = box.value.trim();
    if (!q || ui.clowdBusy) return;
    ui.clowdBusy = true;
    btn.disabled = true;
    const pending = el('p', { class: 'cd-thinking', text: L().thinking });
    this.r.chat.append(el('div', { class: 'cq', text: q }), pending);
    this.r.chat.scrollTop = this.r.chat.scrollHeight;
    try { await post('clowd', { question: q, file: ui.file }); box.value = ''; await load(); } catch (e) { toast(e.message); pending.remove(); } finally { ui.clowdBusy = false; btn.disabled = false; }
  },
  insert(text) {
    const f = S.repo.files.find((x) => x.path === ui.file);
    if (!f?.editable) return toast(L().openEditable);
    const ta = this.r.ta;
    ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
    ta.dispatchEvent(new Event('input'));
    ta.focus();
  },
  refresh() {
    const t = L(), r = this.r;
    if (!r) return;
    const sig = `${S.clowd.length}:${getLang()}`;
    if (r.chatSig === sig) return;
    r.chatSig = sig;
    r.chat.replaceChildren(
      el('div', { class: 'ca' }, el('p', { text: S.clowdWelcome })),
      ...S.clowd.flatMap((c) => [
        el('div', { class: 'cq', text: c.q }),
        el('div', { class: 'ca' }, el('p', { text: c.text }), c.code ? el('pre', { class: 'ca-code' }, el('code', { text: c.code })) : null,
          c.code ? el('div', { class: 'row' }, el('button', { type: 'button', class: 'mini', text: t.insert, onclick: () => this.insert(c.code) }), el('button', { type: 'button', class: 'mini', text: t.copy, onclick: () => navigator.clipboard?.writeText(c.code).then(() => toast(t.copied)) })) : null),
      ]));
    r.chat.scrollTop = r.chat.scrollHeight;
  },
};

// ── Tasks ──
const tasks = {
  r: null,
  mount(body) {
    const board = el('div', { class: 'tk-board' });
    const detail = el('div', { class: 'tk-detail' });
    body.append(el('div', { class: 'tk' }, board, detail));
    this.r = { board, detail };
    ui.ticket ??= S.tickets[0]?.id ?? null;
  },
  refresh() {
    const t = L(), r = this.r;
    if (!r) return;
    const sig = `${ui.ticket}:${getLang()}:${S.tickets.map((x) => `${x.state}${x.comments.length}${x.submissions}`).join()}`;
    if (sig === r.sig) return;
    r.sig = sig;
    r.board.replaceChildren(...Object.keys(t.cols).map((col) => el('div', { class: 'tk-col' },
      el('div', { class: 'tk-col-h', text: t.cols[col] }),
      ...S.tickets.filter((x) => x.state === col).map((x) => el('button', { type: 'button', class: `tk-card${x.id === ui.ticket ? ' on' : ''}`, onclick: () => { ui.ticket = x.id; markRead('ticket', x.id); this.refresh(); } },
        el('span', { class: 'tk-id', text: `${x.id} · ${x.kind}` }), el('span', { text: x.title }), el('span', { class: 'tk-meta', text: `${t.points(x.points)} · ${t.reviewer}: ${first(x.reviewer)}` }))))));
    const x = S.tickets.find((k) => k.id === ui.ticket);
    if (!x) { r.detail.replaceChildren(el('p', { class: 'muted', text: t.noTicket })); return; }
    markRead('ticket', x.id);
    r.detail.replaceChildren(
      el('span', { class: 'tk-id', text: `${x.id} · ${x.kind} · ${t.cols[x.state]}` }),
      el('h3', { text: x.title }),
      el('p', { text: x.description }),
      el('h4', { text: t.acceptance }), el('ul', {}, x.acceptance.map((a) => el('li', { text: a }))),
      el('h4', { text: t.files }), el('p', { class: 'mono', text: x.files.join(', ') }),
      el('p', { class: 'muted', text: `${t.reviewer}: ${nameOf(x.reviewer)}` }),
      x.ci ? el('div', {}, el('h4', { text: t.ci }), el('ul', { class: 'tk-ci' }, x.ci.map((c) => el('li', { class: c.pass ? 'ok' : 'no', text: `${c.pass ? '✓' : '✗'} ${c.name}` })))) : null,
      x.comments.length ? el('div', {}, el('h4', { text: t.comments }), x.comments.map((c) => el('div', { class: 'tk-comment' }, el('strong', { text: `${nameOf(c.from)} · ${c.at}` }), el('div', {}, paras(c.text))))) : null);
  },
};

// ── Wiki (a small Markdown reader: headings, lists, bold, inline code) ──
function inline(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).filter(Boolean).map((p) => (p.startsWith('**') ? el('strong', { text: p.slice(2, -2) }) : p.startsWith('`') ? el('code', { text: p.slice(1, -1) }) : p));
}
function markdown(src) {
  const out = [];
  let list = null;
  for (const line of src.split('\n')) {
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    const li = /^\s*(?:-|\d+\.)\s+(.*)$/.exec(line);
    if (li) { if (!list) { list = el(/^\s*\d/.test(line) ? 'ol' : 'ul'); out.push(list); } list.append(el('li', {}, inline(li[1]))); continue; }
    list = null;
    if (h) out.push(el(`h${Math.min(4, h[1].length + 1)}`, {}, inline(h[2])));
    else if (line.trim()) out.push(el('p', {}, inline(line)));
  }
  return out;
}
const wiki = {
  r: null,
  mount(body) {
    const nav = el('nav', { class: 'wk-nav' });
    const page = el('article', { class: 'wk-page' });
    body.append(el('div', { class: 'wk' }, nav, page));
    this.r = { nav, page };
    ui.doc ??= S.docs[0]?.id;
  },
  refresh() {
    const r = this.r;
    if (!r) return;
    if (r.navSig !== `${ui.doc}`) { r.navSig = `${ui.doc}`; r.nav.replaceChildren(el('div', { class: 'cd-h', text: S.scenario.company }), ...S.docs.map((d) => el('button', { type: 'button', class: d.id === ui.doc ? 'on' : '', 'aria-current': d.id === ui.doc ? 'page' : undefined, text: d.title, onclick: () => { ui.doc = d.id; this.refresh(); } }))); }
    const d = S.docs.find((x) => x.id === ui.doc);
    if (!d) return;
    if (r.page.dataset.doc !== d.id) { r.page.dataset.doc = d.id; r.page.replaceChildren(...markdown(d.body)); r.page.scrollTop = 0; }
    markRead('doc', d.id);
  },
};

// ── Calendar ──
const calendar = {
  r: null,
  mount(body) { const box = el('div', { class: 'cal' }); body.append(box); this.r = { box }; },
  refresh() {
    const t = L(), r = this.r;
    if (!r) return;
    const start = S.dayStart, end = S.dayEnd, span = end - start;
    const hm = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
    const pct = (m) => `${Math.max(0, Math.min(100, ((m - start) / span) * 100))}%`;
    const hours = [];
    for (let h = Math.ceil(start / 60); h * 60 <= end; h++) hours.push(h);
    const rows = S.people.map((p) => {
      const blocks = S.calendar.find((c) => c.person === p.id)?.blocks ?? [];
      return el('div', { class: 'cal-row' },
        el('div', { class: 'cal-who' }, avatar(p.id, 's'), el('span', {}, el('strong', { text: p.name.split(' ')[0] }), el('small', { text: p.role }))),
        el('div', { class: 'cal-track' },
          blocks.length ? blocks.map((b) => { const a = Math.max(start, hm(b.from)), z = Math.min(end, hm(b.to)); return el('span', { class: `cal-block st-${b.status}`, style: `left:${pct(a)};width:calc(${pct(z)} - ${pct(a)})`, title: `${b.from}–${b.to} ${b.label}`, text: `${b.label} ${b.status === 'leave' || b.status === 'away' ? '' : `${b.from}–${b.to}`}` }); }) : el('span', { class: 'cal-free', text: p.chat ? t.free : t.mailOnly }),
          el('span', { class: 'cal-now', style: `left:${pct(S.clock)}`, title: t.nowLine })));
    });
    r.box.replaceChildren(
      el('div', { class: 'cal-row cal-hours' }, el('div', { class: 'cal-who', text: S.scenario.date }), el('div', { class: 'cal-track' }, hours.map((h) => el('span', { class: 'cal-hour', style: `left:${pct(h * 60)}`, text: `${String(h).padStart(2, '0')}:00` })))),
      ...rows);
  },
};

const APPS = { relay, mail, code, tasks, wiki, calendar };

// ── debrief at the end of the day ──
function showDebrief() {
  const d = S.debrief;
  if (!d) return;
  ui.debriefShown = true;
  stopTimers();
  const t = L();
  const desk = document.querySelector('.desk');
  desk.querySelector('.db')?.remove();
  const ring = el('div', { class: 'db-ring', style: `--p:${d.overall}` }, el('strong', { text: `${d.overall}%` }), el('span', { text: t.overall }));
  desk.append(el('div', { class: 'db', role: 'dialog', 'aria-label': t.debriefTitle }, el('div', { class: 'db-box' },
    el('div', { class: 'db-head' }, ring, el('div', {}, el('p', { class: 'lg-kicker', text: `${S.scenario.company} · ${S.scenario.date} · ${S.clockText}` }), el('h2', { text: t.debriefTitle }), el('p', { text: d.delivered }))),
    el('div', { class: 'db-skills' }, d.skills.map((s) => el('section', { class: 'db-skill' },
      el('div', { class: 'db-skill-h' }, el('strong', { text: s.title }), el('span', { text: s.percent === null ? t.notScored : `${s.percent}%` })),
      s.percent === null ? null : el('div', { class: 'db-meter' }, el('i', { style: `width:${s.percent}%` })),
      el('ul', {}, s.evidence.map((e) => el('li', { text: e }))),
      el('p', { class: 'db-lesson' }, el('strong', { text: `${t.lesson}: ` }), s.lesson)))),
    el('h3', { text: t.reqs }),
    el('ul', { class: 'db-reqs' }, d.requirements.map((q) => el('li', { class: q.found ? 'ok' : 'no' }, el('span', { text: q.text }), el('small', { text: `${q.found ? t.foundAt(q.found) : t.notFound} · ${q.where}` })))),
    el('h3', { text: t.timeline }),
    el('ol', { class: 'db-time' }, d.timeline.map((x) => el('li', {}, el('time', { text: x.at }), ` ${x.text}`))),
    el('div', { class: 'row' },
      el('button', { class: 'vo-btn', type: 'button', text: t.again, onclick: async () => { try { ui.files = {}; ui.dirty.clear(); ui.tabs = []; ui.file = null; ui.term = []; ui.seen.clear(); ui.readSent.clear(); S = null; setState(await post('start', { restart: true }), true); drawDesktop(); } catch (e) { toast(e.message); } } }),
      el('button', { class: 'vo-btn ghost', type: 'button', text: t.leave, onclick: () => { history.replaceState(null, '', location.pathname); showLobby(); } })))));
}

boot();
