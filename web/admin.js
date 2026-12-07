import { downloadFile } from './download.js';
// Admin site (design: "admin site and instructor dashboard" canvas, Admin page).
// Every number shown here is real; nothing is sample data. Pages are chosen by the
// URL hash: #overview, #content, #topic/<id|new>, #track/new, #course/<id|new>,
// #posts, #post/<id|new>, #users, #ai, #pro, #coupons, #reviews, #problems, #problem/<id|new>, #contest/<id|new>,
// #ads, #ad/<id|new>, #site, #settings, #audit.
import { getLang, api, el, toast, currentUser, showSignIn, num, ago, getConfig, mfa } from './common.js';

const T = {
  en: { backup: 'Backup', downloadBackup: 'Download backup (JSON)', backupHelp: 'Download stored documents grouped by kind. API keys and credentials are excluded.', revenue: 'Revenue report', revenueHelp: 'Approved orders only, grouped by approval month in Bangladesh time. Fully discounted orders add ৳0.', month: 'Month', course: 'Course', method: 'Method', orders: 'Approved orders', amount: 'Revenue (BDT)', total: 'Total revenue', downloadCsv: 'Download CSV', noRevenue: 'No approved orders yet.', unknown: 'Unknown date', free: 'Fully discounted', other: 'Other' },
  bn: { backup: 'ব্যাকআপ', downloadBackup: 'ব্যাকআপ ডাউনলোড করো (JSON)', backupHelp: 'ধরন অনুযায়ী সেভ করা ডকুমেন্ট ডাউনলোড করো। API key আর সাইন ইনের গোপন তথ্য বাদ থাকবে।', revenue: 'আয়ের রিপোর্ট', revenueHelp: 'শুধু অনুমোদিত অর্ডার, বাংলাদেশের সময়ে অনুমোদনের মাস অনুযায়ী। পুরো ছাড়ের অর্ডারে আয় ৳০।', month: 'মাস', course: 'কোর্স', method: 'মাধ্যম', orders: 'অনুমোদিত অর্ডার', amount: 'আয় (BDT)', total: 'মোট আয়', downloadCsv: 'CSV ডাউনলোড করো', noRevenue: 'এখনো কোনো অর্ডার অনুমোদিত হয়নি।', unknown: 'তারিখ নেই', free: 'পুরো ছাড়', other: 'অন্যান্য' },
};
const $ = (id) => document.getElementById(id);
const content = $('adm-content');
const NAV = [
  ['overview', 'Overview', 'M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z'],
  ['content', 'Content', 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM20 17v4H6.5'],
  ['posts', 'Posts', 'M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z'],
  ['users', 'Users and roles', 'M16 21v-2a4 4 0 0 0-8 0v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'],
  ['ai', 'AI Teacher', 'M12 3l2.5 5.5L20 11l-5.5 2.5L12 19l-2.5-5.5L4 11l5.5-2.5z'],
  ['pro', 'Premium and waitlist', 'M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5L5.5 21l2-7.5L2 9h7z'],
  ['orders', 'Orders', 'M3 6h18M3 12h18M3 18h12M19 16l2 2 4-4'],
  ['coupons', 'Coupons and invites', 'M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8zM7 7h.01'],
  ['reviews', 'Reviews', 'M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5L5.5 21l2-7.5L2 9h7zM8 11h8M8 14h5'],
  ['problems', 'Problems and contests', 'M8 9l-4 3 4 3M16 9l4 3-4 3M13.5 6l-3 12'],
  ['certificates', 'Certificates', 'M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM8.2 13.9L7 22l5-3 5 3-1.2-8.1'],
  ['ads', 'Ad banners', 'M3 5h18v10H3zM7 19h10M12 15v4'],
  ['site', 'Site and announcements', 'M3 11l15-6v14L3 13zM7 13v5a2 2 0 0 0 4 0v-3'],
  ['settings', 'Settings', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4'],
  ['audit', 'Audit log', 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11'],
];
const PARENT = { topic: 'content', track: 'content', course: 'content', post: 'posts', ad: 'ads', problem: 'problems', contest: 'problems' };
const TINTS = ['#e6efb5', '#d9ecf2', '#f4e3c8', '#e5e0f4', '#f3dcd6', '#dcefe4'];
const SUBJECTS = [['cse', 'Computer science'], ['math', 'Mathematics'], ['physics', 'Physics'], ['eee', 'Electrical & electronics'], ['business', 'Business'], ['science', 'General science']];
let me = null;

// ── small building blocks ──
const icon = (d, size = 18) => { const s = el('span', { class: 'adm-ico', 'aria-hidden': 'true' }); s.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`; return s; };
const card = (title, ...kids) => el('section', { class: 'adm-card' }, title ? el('h2', { text: title }) : null, ...kids);
const chip = (text, kind = '') => el('span', { class: `adm-chip ${kind}`, text });
const button = (text, onclick, kind = '') => el('button', { type: 'button', class: `adm-btn ${kind}`, text, onclick });
const link = (text, href, kind = '') => el('a', { class: `adm-btn ${kind}`, href, text });
let fieldSeq = 0;
function field(label, input, hint) {
  const id = input.id || `f${++fieldSeq}`;
  input.id = id;
  return el('div', { class: 'adm-field' }, el('label', { for: id, text: label }), input, hint ? el('span', { class: 'adm-hint', text: hint }) : null);
}
const input = (value, oninput, attrs = {}) => el('input', { type: 'text', value: value ?? '', oninput: (e) => oninput(e.target.value), ...attrs });
const area = (value, oninput, rows = 4, attrs = {}) => { const t = el('textarea', { rows: String(rows), oninput: (e) => oninput(e.target.value), ...attrs }); t.value = value ?? ''; return t; };
function select(value, options, onchange, attrs = {}) {
  const s = el('select', { onchange: (e) => onchange(e.target.value), ...attrs }, ...options.map(([v, label]) => el('option', { value: v, text: label })));
  s.value = value ?? options[0]?.[0] ?? '';
  return s;
}
const check = (label, checked, onchange) => el('label', { class: 'adm-check' }, el('input', { type: 'checkbox', checked: checked || null, onchange: (e) => onchange(e.target.checked) }), el('span', { text: label }));
const row = (...kids) => el('div', { class: 'adm-row' }, ...kids);
const grid = (...kids) => el('div', { class: 'adm-grid' }, ...kids);
const kpi = (label, value, note) => el('div', { class: 'adm-kpi' }, el('span', { text: label }), el('strong', { text: value }), note ? el('small', { text: note }) : null);
function table(head, rows, empty = 'Nothing here yet.') {
  if (!rows.length) return el('p', { class: 'adm-empty', text: empty });
  return el('div', { class: 'adm-table-wrap' }, el('table', { class: 'adm-table' },
    el('thead', {}, el('tr', {}, ...head.map((h) => el('th', { scope: 'col', text: h })))),
    el('tbody', {}, ...rows.map((cells) => el('tr', {}, ...cells.map((c) => el('td', {}, c)))))));
}
const date = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
const dateOnly = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : '');
const statusChip = (s) => chip(s, { published: 'ok', running: 'ok', active: 'ok', scheduled: 'info', draft: '', stopped: '', paused: '' }[s] ?? '');
function busy(btn, fn) {
  return async () => {
    btn.disabled = true;
    try { await fn(); } catch (e) { toast(e.message); } finally { btn.disabled = false; }
  };
}
const go = (hash) => { if (location.hash === `#${hash}`) route(); else location.hash = hash; };

/** Markdown helper bar above a text area. */
function mdToolbar(textarea) {
  const wrap = (before, after = before, ph = 'text') => () => {
    const { selectionStart: a, selectionEnd: b, value } = textarea;
    const sel = value.slice(a, b) || ph;
    textarea.setRangeText(before + sel + after, a, b, 'select');
    textarea.dispatchEvent(new Event('input'));
    textarea.focus();
  };
  const line = (prefix) => () => {
    const { selectionStart: a, value } = textarea;
    const start = value.lastIndexOf('\n', a - 1) + 1;
    textarea.setRangeText(prefix, start, start, 'end');
    textarea.dispatchEvent(new Event('input'));
    textarea.focus();
  };
  const b = (label, title, fn) => el('button', { type: 'button', class: 'adm-tool', title, 'aria-label': title, text: label, onclick: fn });
  return el('div', { class: 'adm-toolbar', role: 'toolbar', 'aria-label': 'Formatting' },
    b('H2', 'Heading', line('## ')), b('H3', 'Smaller heading', line('### ')), b('B', 'Bold', wrap('**')), b('I', 'Italic', wrap('*')), b('</>', 'Inline code', wrap('`')),
    b('{ }', 'Code block', wrap('\n```c\n', '\n```\n', 'code')), b('•', 'Bulleted list', line('- ')), b('1.', 'Numbered list', line('1. ')), b('❝', 'Quote', line('> ')), b('↗', 'Link', wrap('[', '](https://)', 'link text')),
    el('span', { class: 'adm-hint', text: 'Markdown: ## heading, **bold**, `code`' }));
}
/** English / Bangla tabs over two text areas. */
function biEditor(label, obj, key, rows = 12) {
  let lang = 'en';
  const ta = { en: area(obj[key]?.en, (v) => { obj[key].en = v; }, rows, { 'aria-label': `${label} (English)` }), bn: area(obj[key]?.bn, (v) => { obj[key].bn = v; }, rows, { 'aria-label': `${label} (Bangla)`, lang: 'bn' }) };
  obj[key] ??= { en: '', bn: '' };
  const host = el('div', { class: 'adm-bi-body' });
  const tabs = el('div', { class: 'adm-tabs small', role: 'tablist' });
  const draw = () => {
    tabs.replaceChildren(...[['en', 'English'], ['bn', 'বাংলা']].map(([l, name]) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(l === lang), text: name + (l === 'bn' && !obj[key].bn?.trim() ? ' (not written yet)' : ''), onclick: () => { lang = l; draw(); } })));
    host.replaceChildren(mdToolbar(ta[lang]), ta[lang]);
  };
  draw();
  return el('div', { class: 'adm-field' }, el('span', { class: 'adm-label', text: label }), tabs, host);
}

// ── shell ──
function mountShell(active) {
  $('adm-nav').replaceChildren(...NAV.map(([id, label, d]) => el('a', { href: `#${id}`, class: 'adm-nav-item', 'aria-current': id === active ? 'page' : null }, icon(d), el('span', { text: label }))));
  $('adm-who').textContent = me ? `Signed in as ${me.email} · Admin` : '';
}
function setTitle(title, sub) {
  $('adm-title').textContent = title;
  $('adm-sub').textContent = sub ?? '';
  document.title = `${title} · Admin · Loop & Logic`;
}
function createMenu() {
  const btn = $('adm-create-btn'), menu = $('adm-create-menu');
  const items = [['topic/new', 'New tutorial topic', 'A lesson in an existing track'], ['track/new', 'New tutorial track', 'A whole new subject with its modules'], ['course/new', 'New course', 'Free (YouTube playlist) or Premium (with free demo videos)'], ['post/new', 'New post', 'Blog, news, changelog or exam notice'], ['coupons', 'New coupon code', 'A discount for a paid course or Pro'], ['ad/new', 'New ad banner', 'Promote a course on chosen pages']];
  menu.replaceChildren(...items.map(([hash, label, desc]) => el('a', { role: 'menuitem', href: `#${hash}`, onclick: () => close() }, el('strong', { text: label }), el('span', { text: desc }))));
  const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.onclick = (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden)); };
  document.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}

// ── overview ──
async function overview() {
  setTitle('Overview', 'Everything that needs you today, in one place');
  const d = await api('GET', '/api/admin/overview');
  const k = d.kpis;
  const max = Math.max(1, ...d.activeByDay.map((x) => x.learners));
  return [
    el('div', { class: 'adm-kpis' },
      kpi('Active learners today', num(k.activeToday), `${num(k.activeWeek)} this week`), kpi('Signed-in accounts', num(k.members), `+${num(k.newMembersWeek)} this week`),
      kpi('AI answers today', num(k.aiToday)), kpi('On the waitlist', num(k.waitlist)), kpi('Topics live', num(k.topics), `${num(k.labs)} labs`), kpi('Courses', num(k.courses))),
    row(
      card('Active learners, last 14 days', el('div', { class: 'adm-bars', role: 'img', 'aria-label': d.activeByDay.map((x) => `${x.day}: ${x.learners}`).join(', ') },
        ...d.activeByDay.map((x, i) => el('div', { class: 'adm-bar' }, el('span', { text: num(x.learners) }), el('i', { class: i === d.activeByDay.length - 1 ? 'now' : '', style: `height:${Math.round((x.learners / max) * 140) + 2}px` }), el('small', { text: x.day.slice(8) }))))),
      card('Needs your attention', d.attention.length ? el('div', { class: 'adm-list' }, ...d.attention.map((a) => el('div', { class: 'adm-list-row' }, chip(a.tag, a.tag === 'Setup' ? 'warn' : ''), el('span', { text: a.text }), el('a', { href: `#${a.go}`, text: 'Open' })))) : el('p', { class: 'adm-empty', text: 'All clear.' }))),
    card('Tutorial content', el('div', { class: 'adm-progress-list' }, ...d.tracks.map((x) => el('div', {},
      el('div', { class: 'adm-progress-row' }, el('strong', { text: x.title }), el('span', { text: `${num(x.delivered)}/${num(x.planned)}` })),
      el('div', { class: 'adm-meter' }, el('i', { style: `width:${Math.round((100 * x.delivered) / Math.max(1, x.planned))}%` })))))),
  ];
}

/** Live YouTube numbers: what the site shows now, when it last synced, and a Sync now button. */
function youtubeCard(y) {
  const when = (iso) => (iso ? new Date(iso).toLocaleString() : 'never');
  if (!y.enabled) return card('YouTube numbers',
    el('p', { class: 'adm-hint', text: `Off. The site shows the snapshot from ${y.snapshot?.checkedOn ?? 'November'}: ${num(y.snapshot?.subscribers ?? 0)} subscribers, ${num(y.snapshot?.videos ?? 0)} videos, ${num(y.snapshot?.playlists ?? 0)} playlists. Add YOUTUBE_API_KEY in the server settings to keep them live.` }));
  const c = y.channel;
  const sync = button('Sync now', async () => { try { const s = await api('POST', '/api/admin/youtube/sync', {}); toast(s.error ? `YouTube said: ${s.error.message}` : 'Synced with YouTube.'); route(); } catch (e) { toast(e.message); } }, 'line small');
  // Until the first sync works, the site (and this card) shows the snapshot.
  const sn = y.snapshot ?? {};
  const note = c ? null : 'snapshot';
  return card(c ? 'YouTube numbers (live)' : 'YouTube numbers (not synced yet)',
    row(kpi('Subscribers', c ? (c.subscribers != null ? num(c.subscribers) : 'hidden on YouTube') : num(sn.subscribers ?? 0), note), kpi('Videos on the channel', num(c ? c.videos : sn.videos ?? 0), note), kpi('Playlists', num(c ? c.playlists : sn.playlists ?? 0), note), kpi('Course playlists synced', `${num(y.playlists.synced)}/${num(y.playlists.total)}`)),
    el('p', { class: 'adm-hint', text: `Channel checked ${when(y.channelAt)} (every 3 hours). Course playlists read ${when(y.playlistsAt)} (daily): new videos join their course, deleted or private ones drop out. If nothing updates for a week, the team gets an alert.` }),
    y.stale ? el('p', { class: 'adm-hint', style: 'color:#b42318;font-weight:600', text: 'Not updated for more than a week. The team gets a daily alert until it works again: check YOUTUBE_API_KEY and press Sync now.' }) : null,
    y.error ? el('p', { class: 'adm-hint', style: 'color:#b42318', text: `Last try failed ${when(y.error.at)}: ${y.error.message}. The site keeps the last good numbers.` }) : null,
    sync);
}

// ── content: tracks, admin topics, courses, labs ──
let contentTab = 'tutorials';
async function contentPage() {
  setTitle('Content', 'Tutorials, video courses and labs');
  const [tut, courses, outlines, yt] = await Promise.all([api('GET', '/api/admin/tutorials'), api('GET', '/api/admin/courses'), contentTab === 'courses' ? api('GET', '/api/admin/outline-templates') : [], contentTab === 'courses' ? api('GET', '/api/admin/youtube').catch(() => null) : null]);
  const tabs = el('div', { class: 'adm-tabs', role: 'tablist' }, ...[['tutorials', 'Tutorials'], ['courses', 'Video courses'], ['labs', 'Labs']].map(([id, label]) =>
    el('button', { type: 'button', role: 'tab', 'aria-selected': String(id === contentTab), text: label, onclick: () => { contentTab = id; route(); } })));
  const actions = row(link('+ New topic', '#topic/new', 'line'), link('+ New track', '#track/new', 'line'), link('+ New course', '#course/new', 'line'));
  let body;
  if (contentTab === 'tutorials') {
    body = [
      card('Tracks', table(['Track', 'Topics live', 'Labs', 'Bangla text', 'Written here', 'Visible'], tut.tracks.map((x) => [
        el('span', {}, el('strong', { text: x.title }), x.custom ? chip('added here', 'info') : null),
        el('div', { class: 'adm-inline' }, el('div', { class: 'adm-meter small' }, el('i', { style: `width:${Math.round((100 * x.delivered) / Math.max(1, x.planned))}%` })), el('span', { text: `${num(x.delivered)}/${num(x.planned)}` })),
        num(x.labs), `${num(x.bangla)}/${num(x.delivered)}`, num(x.customTopics),
        x.custom ? '—' : check(x.hidden ? 'Hidden' : 'On', !x.hidden, async (on) => { try { await api('POST', `/api/admin/tracks/${x.id}/visibility`, { hidden: !on }); toast(on ? 'Track is visible.' : 'Track is hidden from learners.'); route(); } catch (e) { toast(e.message); } }),
      ]))),
      card('Topics written in the admin site', table(['Topic', 'Track', 'Status', 'Checker', 'Updated', ''], tut.topics.map((tp) => {
        const errors = tp.issues.filter((i) => i.level === 'error').length;
        return [el('strong', { text: tp.title.en || '(untitled)' }), tp.track, statusChip(tp.status), errors ? chip(`${errors} to fix`, 'bad') : chip('ready', 'ok'), date(tp.updatedAt), el('a', { href: `#topic/${tp.id}`, text: 'Edit' })];
      }), 'No topics written here yet. Use "+ New topic". Codex topics arrive through GitHub.')),
    ];
  } else if (contentTab === 'courses') {
    body = [
      yt ? youtubeCard(yt) : null,
      card('Courses added here', table(['Course', 'Type', 'Videos', 'Status', 'Updated', ''], courses.added.map((c) => [
        el('strong', { text: c.title.en }), c.access === 'paid' ? chip(`Paid · ৳ ${num(c.price)}`, 'gold') : chip('Free', 'ok'),
        `${num(c.counts.videos)}${c.access === 'paid' ? ` (${num(c.counts.samples)} free demos)` : ''}`, statusChip(c.published ? 'published' : 'draft'), date(c.updatedAt), el('a', { href: `#course/${c.id}`, text: 'Edit' })]), 'No courses added yet. Use "+ New course".')),
      card('Ready-made course outlines',
        el('p', { class: 'adm-hint', text: 'Outlines from the paid course plan. "Create paid course" opens a new paid course with the name, description and outline filled in: add the price, check the text and publish. The outline shows on the course page.' }),
        table(['Course', 'Classes', 'On the site', ''], outlines.map((t) => [
          el('strong', { text: t.title.en }), num(t.classes),
          t.usedBy ? row(el('a', { href: `#course/${t.usedBy.id}`, text: t.usedBy.title }), statusChip(t.usedBy.published ? 'published' : 'draft')) : el('span', { class: 'adm-hint', text: 'Not added yet' }),
          t.usedBy ? link('Edit', `#course/${t.usedBy.id}`, 'line') : button('Create paid course', () => { pendingOutline = t; go('course/new'); }, 'small primary')]), 'No outlines.')),
      card('Built-in courses (from the YouTube channel)', table(['Course', 'Videos', 'Visible'], courses.builtIn.map((c) => [
        el('strong', { text: c.title }), num(c.videos),
        check(c.hidden ? 'Hidden' : 'On', !c.hidden, async (on) => { try { await api('POST', `/api/admin/builtin-courses/${c.id}/visibility`, { hidden: !on }); toast(on ? 'Course is visible.' : 'Course is hidden.'); route(); } catch (e) { toast(e.message); } })]))),
    ];
  } else {
    const withLabs = tut.tracks.filter((x) => x.labs);
    body = [el('div', { class: 'adm-kpis' }, ...withLabs.map((x) => kpi(x.title, `${num(x.labs)} labs`))),
      card('', el('p', { class: 'adm-empty', text: 'Labs come with Codex topics (they need a checked simulator). Learners see them course by course on the homepage under Labs.' }))];
  }
  return [tabs, actions, ...body];
}

function issuesBox(issues) {
  return el('div', { class: 'adm-issues' }, ...issues.map((i) => el('div', { class: `adm-issue ${i.level}` }, el('span', { class: 'adm-issue-mark', text: i.level === 'ok' ? '✓' : i.level === 'error' ? '✕' : '!' }), el('span', { text: i.text }))));
}

async function topicPage(id) {
  const tut = await api('GET', '/api/admin/tutorials');
  const isNew = id === 'new';
  const tp = isNew ? { track: 'data-structures', module: '', title: { en: '', bn: '' }, summary: { en: '', bn: '' }, level: 'beginner', minutes: 10, body: { en: '', bn: '' }, examples: [], quiz: [], status: 'draft', issues: [] } : await api('GET', `/api/admin/topics/${encodeURIComponent(id)}`);
  setTitle(isNew ? 'New tutorial topic' : `Edit: ${tp.title.en}`, 'Write it here, check it, then publish');
  const tracks = tut.tracks;
  const moduleSel = el('div');
  const drawModules = () => {
    const tr = tracks.find((x) => x.id === tp.track) ?? tracks[0];
    tp.track = tr.id;
    if (!tr.modules.some((m) => m.id === tp.module)) tp.module = tr.modules[0]?.id ?? '';
    moduleSel.replaceChildren(field('Module', select(tp.module, tr.modules.map((m) => [m.id, m.title]), (v) => { tp.module = v; })));
  };
  drawModules();
  const exHost = el('div', { class: 'adm-stack' });
  const drawExamples = () => exHost.replaceChildren(...tp.examples.map((ex, i) => el('div', { class: 'adm-sub-card' },
    row(field(`Example ${i + 1} title`, input(ex.title, (v) => { ex.title = v; })), field('Language', select(ex.language || 'c', [['c', 'C'], ['python', 'Python'], ['java', 'Java'], ['sql', 'SQL'], ['text', 'Other']], (v) => { ex.language = v; }))),
    field('Code', area(ex.code, (v) => { ex.code = v; }, 7, { class: 'mono', spellcheck: 'false' })),
    field('Output (paste what the program prints)', area(ex.output, (v) => { ex.output = v; }, 3, { class: 'mono', spellcheck: 'false' })),
    button('Remove example', () => { tp.examples.splice(i, 1); drawExamples(); }, 'danger small'))),
    button('+ Add a code example', () => { tp.examples.push({ title: '', language: tracks.find((x) => x.id === tp.track)?.language || 'c', code: '', output: '' }); drawExamples(); }, 'line'));
  drawExamples();
  const qHost = el('div', { class: 'adm-stack' });
  const drawQuiz = () => qHost.replaceChildren(...tp.quiz.map((q, i) => el('div', { class: 'adm-sub-card' },
    field(`Question ${i + 1}`, input(q.prompt, (v) => { q.prompt = v; })),
    el('fieldset', { class: 'adm-options' }, el('legend', { text: 'Options (choose the correct one)' }),
      ...q.options.map((o, k) => el('div', { class: 'adm-option' },
        el('input', { type: 'radio', name: `q${i}`, checked: q.answer === k || null, 'aria-label': `Option ${k + 1} is correct`, onchange: () => { q.answer = k; } }),
        input(o, (v) => { q.options[k] = v; }, { 'aria-label': `Option ${k + 1}` }),
        q.options.length > 2 ? button('×', () => { q.options.splice(k, 1); if (q.answer >= q.options.length) q.answer = 0; drawQuiz(); }, 'icon') : null)),
      q.options.length < 6 ? button('+ Option', () => { q.options.push(''); drawQuiz(); }, 'small line') : null),
    field('Why (shown after answering)', input(q.explanation, (v) => { q.explanation = v; })),
    button('Remove question', () => { tp.quiz.splice(i, 1); drawQuiz(); }, 'danger small'))),
    button('+ Add a quiz question', () => { tp.quiz.push({ prompt: '', options: ['', '', '', ''], answer: 0, explanation: '' }); drawQuiz(); }, 'line'));
  drawQuiz();
  const issues = el('div', {}, tp.issues?.length ? issuesBox(tp.issues) : el('p', { class: 'adm-empty', text: 'Save once to run the checker.' }));
  const save = async (publish) => {
    const out = await api('POST', isNew ? '/api/admin/topics' : `/api/admin/topics/${encodeURIComponent(id)}`, { ...tp, publish });
    toast(publish === true ? 'Published. It is now in its track.' : publish === false ? 'Moved back to draft.' : 'Saved.');
    if (isNew) go(`topic/${out.id}`); else { Object.assign(tp, out); issues.replaceChildren(issuesBox(out.issues)); statusBox.replaceChildren(statusChip(out.status)); }
  };
  const statusBox = el('span', {}, statusChip(tp.status));
  const saveBtn = button('Save draft', null, 'line'); saveBtn.onclick = busy(saveBtn, () => save(undefined));
  const pubBtn = button(tp.status === 'published' ? 'Save and keep published' : 'Publish', null, 'primary'); pubBtn.onclick = busy(pubBtn, () => save(true));
  const codexBtn = button('Copy the Codex task', () => {
    const tr = tracks.find((x) => x.id === tp.track);
    const text = `Repository: https://github.com/loopnlogicac/loop-logic (branch main).\n\nWrite one new topic for the ${tr?.title ?? tp.track} track, module "${tp.module}": "${tp.title.en || 'TITLE'}"${tp.title.bn ? ` (Bangla title: ${tp.title.bn})` : ''}. Follow content-kit/README.md and content-kit/BANGLA_STYLE.md. Add it to the track's curriculum and manifest, compile and run every example, write every .out file from real runs, and run the content checker until it reports 0 errors. Open a pull request.`;
    navigator.clipboard?.writeText(text).then(() => toast('Codex task copied.'), () => toast('Could not copy.'));
  }, 'light');
  return [
    el('a', { href: '#content', class: 'adm-back', text: '← Content' }),
    row(
      el('div', { class: 'adm-col wide' },
        card('Topic details',
          row(field('Track', select(tp.track, tracks.map((x) => [x.id, x.title]), (v) => { tp.track = v; drawModules(); })), moduleSel,
            field('Level', select(tp.level, [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']], (v) => { tp.level = v; })),
            field('Minutes', input(tp.minutes, (v) => { tp.minutes = Number(v); }, { type: 'number', min: '1', max: '240' }))),
          row(field('Title in English', input(tp.title.en, (v) => { tp.title.en = v; })), field('Title in Bangla', input(tp.title.bn, (v) => { tp.title.bn = v; }, { lang: 'bn' }))),
          row(field('One-line summary (English)', input(tp.summary.en, (v) => { tp.summary.en = v; })), field('One-line summary (Bangla)', input(tp.summary.bn, (v) => { tp.summary.bn = v; }, { lang: 'bn' }))),
          biEditor('Topic text', tp, 'body', 14)),
        card('Code examples', el('p', { class: 'adm-hint', text: 'Examples appear after the text. The server cannot run code, so paste the real output.' }), exHost),
        card('Quiz (at least 3 questions)', qHost)),
      el('div', { class: 'adm-col' },
        card('Checker', issues),
        card('Publish', row(el('span', { text: 'Status: ' }), statusBox), el('p', { class: 'adm-hint', text: 'Published topics appear in their track for everyone, after the Codex topics of the same module.' }),
          row(saveBtn, pubBtn), !isNew && tp.status === 'published' ? button('Move back to draft', busy(el('span'), () => save(false)), 'line small') : null,
          !isNew ? button('Delete topic', async () => { if (!confirm('Delete this topic? This cannot be undone.')) return; await api('DELETE', `/api/admin/topics/${encodeURIComponent(id)}`); toast('Deleted.'); go('content'); }, 'danger small') : null),
        el('section', { class: 'adm-card dark' }, el('h2', { text: 'Hand it to Codex instead' }), el('p', { text: 'Fill in the track, module and title, then copy a ready-made task. Codex writes the text, runs the code and opens a pull request.' }), codexBtn))),
  ];
}

async function trackPage() {
  setTitle('New tutorial track', 'Start a whole subject, then add its topics');
  const tr = { title: { en: '', bn: '' }, blurb: { en: '', bn: '' }, language: 'c', course: '', modules: [{ title: { en: '', bn: '' } }] };
  const courses = await api('GET', '/api/admin/courses');
  const modHost = el('div', { class: 'adm-stack' });
  const draw = () => modHost.replaceChildren(...tr.modules.map((m, i) => row(field(`Module ${i + 1} (English)`, input(m.title.en, (v) => { m.title.en = v; })), field('Bangla', input(m.title.bn, (v) => { m.title.bn = v; }, { lang: 'bn' })), tr.modules.length > 1 ? button('Remove', () => { tr.modules.splice(i, 1); draw(); }, 'danger small') : null)),
    button('+ Add a module', () => { tr.modules.push({ title: { en: '', bn: '' } }); draw(); }, 'line'));
  draw();
  const saveBtn = button('Create track', null, 'primary');
  saveBtn.onclick = busy(saveBtn, async () => { const out = await api('POST', '/api/admin/custom-tracks', tr); toast(`Track created. Now add its first topic.`); go('topic/new'); return out; });
  return [el('a', { href: '#content', class: 'adm-back', text: '← Content' }),
    card('Track details',
      row(field('Name in English', input('', (v) => { tr.title.en = v; })), field('Name in Bangla', input('', (v) => { tr.title.bn = v; }, { lang: 'bn' }))),
      field('One-line description', input('', (v) => { tr.blurb.en = v; })),
      row(field('Code language', select('c', [['c', 'C (C17)'], ['python', 'Python'], ['java', 'Java'], ['sql', 'SQL (MySQL)'], ['none', 'None']], (v) => { tr.language = v; })),
        field('Matching video course', select('', [['', 'None'], ...[...courses.builtIn.map((c) => [c.id, c.title]), ...courses.added.map((c) => [c.id, c.title.en])]], (v) => { tr.course = v; })))),
    card('Modules', modHost, el('p', { class: 'adm-hint', text: 'The track appears on the site once its first topic is published.' }), saveBtn)];
}

// ── courses ──
let pendingOutline = null; // a ready-made outline chosen on the Content page, used by the next new course
async function coursePage(id) {
  const isNew = id === 'new';
  const tut = await api('GET', '/api/admin/tutorials');
  const c = isNew ? { access: '', title: { en: '', bn: '' }, blurb: { en: '', bn: '' }, code: '', subject: 'cse', instructor: '', linkedTrack: '', tint: TINTS[1], playlist: '', videos: [], nightlySync: true, price: '', accessMonths: 6, includedInPro: true, couponsAllowed: true, published: false } : await api('GET', `/api/admin/courses/${encodeURIComponent(id)}`);
  if (!isNew) c.playlist = c.playlistId ? `https://www.youtube.com/playlist?list=${c.playlistId}` : '';
  if (isNew && pendingOutline) {
    const t = pendingOutline; pendingOutline = null;
    Object.assign(c, { access: 'paid', title: { ...t.title }, blurb: { ...t.blurb }, subject: t.subject, outlineText: t.text, outlineTemplate: t.id });
  }
  const outlines = await api('GET', '/api/admin/outline-templates').catch(() => []);
  c.listPrice = c.listPrice ?? '';
  c.outlineText = c.outlineText ?? '';
  setTitle(isNew ? 'New course' : `Edit: ${c.title.en}`, 'Free from a YouTube playlist, or Premium: one subject, its videos locked except the free demos');
  const host = el('div', { class: 'adm-stack' });
  const preview = el('div');
  const drawPreview = () => {
    const shown = c.videos.filter((v) => !v.hidden);
    const samples = shown.filter((v) => v.sample).length;
    const short = (c.title.en || 'New course').split(/\s+/).map((w) => w[0]).join('').slice(0, 3).toUpperCase();
    preview.replaceChildren(el('div', { class: 'adm-tile', style: `background:${c.tint}` }, el('span', { text: short })),
      row(el('strong', { text: c.title.en || 'Course name' }), c.access === 'paid' ? chip(`৳ ${c.price || '—'}`, 'gold') : chip('FREE', 'ok')),
      el('span', { class: 'adm-hint', text: `${num(shown.length)} videos${c.access === 'paid' ? ` · ${num(samples)} free demos` : ''}` }),
      el('div', { class: 'adm-swatches', role: 'group', 'aria-label': 'Tile colour' }, ...TINTS.map((t) => el('button', { type: 'button', class: 'adm-swatch', 'aria-pressed': String(t === c.tint), 'aria-label': `Tile colour ${t}`, style: `background:${t}`, onclick: () => { c.tint = t; drawPreview(); } }))));
  };
  const videoList = el('div', { class: 'adm-stack' });
  const drawVideos = () => {
    const paid = c.access === 'paid';
    const samples = c.videos.filter((v) => v.sample && !v.hidden).length;
    videoList.replaceChildren(
      paid && c.videos.length ? el('div', { class: 'adm-sample-bar' },
        el('div', {}, el('strong', { text: 'Free demo videos' }), el('p', { class: 'adm-hint', text: 'Anyone can watch these before paying; every other video stays locked until the subject is bought. Pick them below, or set how many from the start (3–4 works well).' })),
        el('div', { class: 'adm-stepper' },
          button('−', () => { const n = Math.max(0, samples - 1); c.videos.forEach((v, i) => { v.sample = i < n; }); drawVideos(); drawPreview(); }, 'icon big'),
          el('output', { 'aria-live': 'polite', text: num(samples) }),
          button('+', () => { const n = Math.min(c.videos.length, samples + 1); c.videos.forEach((v, i) => { v.sample = i < n; }); drawVideos(); drawPreview(); }, 'icon big'),
          el('span', { text: `of ${num(c.videos.length)}` }))) : null,
      ...c.videos.map((v, i) => el('div', { class: `adm-video${paid && v.sample ? ' sample' : ''}${v.hidden ? ' hidden' : ''}` },
        el('div', { class: 'adm-video-move' }, button('↑', () => { if (i) { [c.videos[i - 1], c.videos[i]] = [c.videos[i], c.videos[i - 1]]; drawVideos(); } }, 'icon'), button('↓', () => { if (i < c.videos.length - 1) { [c.videos[i + 1], c.videos[i]] = [c.videos[i], c.videos[i + 1]]; drawVideos(); } }, 'icon')),
        el('img', { src: `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`, alt: '', loading: 'lazy', width: '96', height: '54' }),
        el('div', { class: 'adm-video-text' }, el('strong', { text: `${i + 1}. ${v.title}` }), el('span', { class: 'adm-hint', text: `${v.duration}${v.by ? ` · by ${v.by}` : ''}` })),
        paid ? chip(v.sample ? 'FREE SAMPLE' : 'PAID', v.sample ? 'ok' : '') : null,
        paid ? button(v.sample ? 'Make it paid' : 'Make it a sample', () => { v.sample = !v.sample; drawVideos(); drawPreview(); }, 'small line') : null,
        check('Show', !v.hidden, (on) => { v.hidden = !on; drawVideos(); drawPreview(); }))));
  };
  const fetchBtn = button(c.videos.length ? 'Read the playlist again' : 'Add the videos', null, 'dark');
  fetchBtn.onclick = busy(fetchBtn, async () => {
    const imp = await api('POST', '/api/admin/youtube/playlist', { url: c.playlist });
    const old = new Map(c.videos.map((v) => [v.id, v]));
    // A new batch playlist has all-new video ids: keep each position's sample and hidden setting.
    const byPos = c.access === 'paid' && c.videos.length && !imp.videos.some((v) => old.has(v.id)) ? c.videos : null;
    c.videos = imp.videos.map((v, i) => { const was = old.get(v.id) ?? byPos?.[i]; return { ...v, hidden: was?.hidden ?? false, sample: was?.sample ?? (c.access === 'paid' && i < 2) }; });
    if (!c.title.en) c.title.en = imp.title;
    toast(`Found ${imp.videos.length} videos in “${imp.title}”.`);
    draw();
  });
  const playlistBox = () => card(c.access === 'paid' ? 'Videos (an unlisted YouTube playlist)' : 'YouTube playlist',
    el('p', { class: 'adm-hint', text: c.access === 'paid' ? 'Upload the course videos to YouTube as Unlisted, put them in one playlist, and paste its link. Learners never see the YouTube links of locked videos. No videos yet? Leave it empty: students can enrol now, and the videos appear once you add the playlist.' : 'Paste the playlist link. Every video in it is added to the website, in the same order.' }),
    row(field(c.access === 'paid' ? 'Unlisted playlist link' : 'Playlist link (required)', input(c.playlist, (v) => { c.playlist = v; }, { type: 'url', placeholder: 'https://www.youtube.com/playlist?list=…' })), fetchBtn),
    c.access === 'paid' ? row(field('Batch name', input(c.batch ?? '', (v) => { c.batch = v; }, { placeholder: 'e.g. Batch JAN-26' }), 'Burn this name into the videos before uploading (batch-mark tool), so a leaked copy shows which batch it came from.')) : null,
    c.access === 'paid' && !isNew ? el('p', { class: 'adm-hint', text: 'New batch, or videos leaked? Upload a fresh unlisted copy as a new playlist, paste its link above, change the batch name and save. Videos are matched by position, so free samples and students\' progress carry over. Then make the old playlist private on YouTube so leaked links stop working.' }) : null,
    c.access === 'paid' && (c.batches ?? []).length ? el('div', { class: 'adm-list' }, el('strong', { text: 'Earlier batches' }), ...[...c.batches].reverse().map((b) => el('div', { class: 'adm-list-row' }, el('span', { text: b.label }), el('span', { class: 'adm-hint', text: `${num((b.ids ?? []).length)} videos · until ${dateOnly(b.until)}` }), el('a', { href: `https://www.youtube.com/playlist?list=${encodeURIComponent(b.playlistId)}`, target: '_blank', rel: 'noopener', text: 'Playlist ↗' })))) : null,
    c.videos.length ? el('p', { class: 'adm-ok', text: `✓ ${num(c.videos.length)} videos. Titles, lengths and pictures come from YouTube.` }) : null,
    videoList,
    c.access === 'free' ? check('Check the playlist every night and add new videos automatically', c.nightlySync, (on) => { c.nightlySync = on; }) : null);
  const kindCard = card('Step 1 · Is this course free or paid?', el('div', { class: 'adm-choice' }, ...[['free', 'Free', 'Everyone can watch every video. Paste a YouTube playlist link and the videos are added automatically.'], ['paid', 'Paid', 'Students pay to watch. You choose how many videos are free samples.']].map(([k, label, desc]) =>
    el('label', { class: 'adm-choice-card', 'data-on': String(c.access === k) }, el('input', { type: 'radio', name: 'ckind', checked: c.access === k || null, onchange: () => { c.access = k; if (k === 'paid' && !c.videos.some((v) => v.sample)) c.videos.forEach((v, i) => { v.sample = i < 2; }); draw(); } }), el('span', {}, el('strong', { text: label }), el('span', { text: desc }))))));
  const draw = () => {
    if (!c.access) { host.replaceChildren(kindCard); return; }
    host.replaceChildren(kindCard,
      card('Step 2 · Course details',
        row(field('Name in English', input(c.title.en, (v) => { c.title.en = v; drawPreview(); })), field('Name in Bangla', input(c.title.bn, (v) => { c.title.bn = v; }, { lang: 'bn' })), field('Course code', input(c.code, (v) => { c.code = v; }, { placeholder: 'e.g. CSE-3201' }))),
        row(field('Subject', select(c.subject, SUBJECTS, (v) => { c.subject = v; })), field('Instructor', input(c.instructor, (v) => { c.instructor = v; }, { placeholder: 'Loop & Logic team' })),
          field('Linked tutorial', select(c.linkedTrack ?? '', [['', 'None'], ...tut.tracks.map((x) => [x.id, x.title])], (v) => { c.linkedTrack = v; }))),
        row(field('What students will learn (English)', area(c.blurb.en, (v) => { c.blurb.en = v; }, 2)), field('Bangla', area(c.blurb.bn, (v) => { c.blurb.bn = v; }, 2, { lang: 'bn' })))),
      c.access === 'paid' ? card('Step 3 · Price and access',
        row(field('Price students pay (৳)', input(c.price, (v) => { c.price = v; drawPreview(); }, { type: 'number', min: '1' })), field('Regular price, shown crossed out (৳, optional)', input(c.listPrice, (v) => { c.listPrice = v; }, { type: 'number', min: '1', placeholder: 'e.g. 2500' })), field('Access lasts', select(String(c.accessMonths ?? 6), [['6', 'One semester (6 months)'], ['12', 'One year'], ['0', 'For ever']], (v) => { c.accessMonths = Number(v); }))),
        check('Included for Pro members at no extra cost', c.includedInPro !== false, (on) => { c.includedInPro = on; }),
        check('Coupon codes can be used', c.couponsAllowed !== false, (on) => { c.couponsAllowed = on; }),
        check('Also unlocks Project Lab (all premium internship projects)', c.includesOffice === true, (on) => { c.includesOffice = on; }),
        check('Also unlocks the full ML interview practice bank (150 questions and mock exams)', c.includesInterview === true, (on) => { c.includesInterview = on; })) : null,
      c.access === 'paid' ? premiumPageCard(c) : null,
      card('Certificates',
        field('How students get a certificate', select(c.certificate ?? 'watch', [['watch', 'Automatically, after watching every video'], ['manual', 'Issued by an admin (e.g. after projects and a final exam)'], ['off', 'No certificate']], (v) => { c.certificate = v; })),
        el('p', { class: 'adm-hint', text: 'Every certificate has a code anyone can check at /certificate.html. Issue or revoke them in Admin → Certificates.' })),
      c.access === 'paid' ? card('Step 4 · Course outline (shown on the course page)',
        el('p', { class: 'adm-hint', text: 'Plain text. "Label: value" lines at the top become key facts (e.g. Level, Sessions). A line ending in ":" starts a section (About, Objectives, Outcomes…), with "- " items. "## Module 1: Name | 4 sessions" starts a module, followed by "- " topics, "Assignment: …" and "Project: …". An "Assessment:" section takes "- Name | 25%" lines.' }),
        outlines.length ? field('Start from a ready-made outline', select(c.outlineTemplate ?? '', [['', 'Choose one…'], ...outlines.map((t) => [t.id, `${t.title.en} (${t.classes} classes)`])], (v) => {
          const t = outlines.find((x) => x.id === v);
          if (!t) return;
          if (c.outlineText.trim() && !confirm('Replace the outline text below with this ready-made outline?')) { draw(); return; }
          c.outlineText = t.text; c.outlineTemplate = t.id; draw();
        })) : null,
        area(c.outlineText, (v) => { c.outlineText = v; }, 18, { placeholder: 'Level: Beginner to intermediate\nSessions: 24\n\nAbout:\nWhat the course covers…\n\nObjectives:\n- …\n\n## Module 1: Python basics | 4 sessions\n- Variables and data types\nAssignment: …\nProject: …\n\nAssessment:\n- Module projects | 35%' })) : null,
      playlistBox());
    drawVideos();
    drawPreview();
  };
  draw();
  const save = async (publish) => {
    const body = { ...c, published: publish ?? c.published, videos: c.videos.map((v) => ({ id: v.id, hidden: v.hidden, sample: v.sample })) };
    const out = await api('POST', isNew ? '/api/admin/courses' : `/api/admin/courses/${encodeURIComponent(id)}`, body);
    toast(out.published ? 'Saved. The course is live.' : 'Saved as a draft.');
    if (isNew) go(`course/${out.id}`); else route();
  };
  const draftBtn = button('Save draft', null, 'line'); draftBtn.onclick = busy(draftBtn, () => save(false));
  const pubBtn = button(c.published ? 'Save' : 'Publish course', null, 'primary'); pubBtn.onclick = busy(pubBtn, () => save(true));
  const side = [card('How it will look', preview), card('Publish', el('p', { class: 'adm-hint', text: c.published ? 'This course is live.' : 'Drafts are only visible here.' }), row(draftBtn, pubBtn),
    !isNew ? (() => { const b = button('Sync with YouTube now', null, 'line small'); b.onclick = busy(b, async () => { const r = await api('POST', `/api/admin/courses/${encodeURIComponent(id)}/sync`); toast(r.added > 0 ? `${r.added} new videos added.` : 'Already up to date.'); route(); }); return b; })() : null,
    !isNew ? button('Delete course', async () => { if (!confirm('Delete this course? Learners lose access to it.')) return; await api('DELETE', `/api/admin/courses/${encodeURIComponent(id)}`); toast('Deleted.'); go('content'); }, 'danger small') : null)];
  if (!isNew && c.access === 'paid') side.push(await accessCard(id));
  return [el('a', { href: '#content', class: 'adm-back', text: '← Content' }), row(el('div', { class: 'adm-col wide' }, host), el('div', { class: 'adm-col' }, ...side))];
}

/** Premium page details: section, next batch, launch-price end and the instructor's photo. */
const PREMIUM_GROUPS = [['', 'Automatic (from the outline or subject)'], ['cse', 'University CSE core'], ['career', 'AI, ML and data careers'], ['juniors', 'Juniors (Class 3–12)'], ['research', 'Research'], ['other', 'Other']];
function premiumPageCard(c) {
  c.batchDays ??= { en: '', bn: '' };
  const preview = el('img', { class: 'adm-photo', alt: '', hidden: !c.instructorPhoto, src: c.instructorPhoto || null });
  const file = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', 'aria-label': 'Instructor photo' });
  const remove = button('Remove photo', () => { c.instructorPhoto = ''; preview.hidden = true; preview.removeAttribute('src'); file.value = ''; }, 'line small');
  file.onchange = async () => {
    const f = file.files?.[0];
    if (!f) return;
    try { c.instructorPhoto = await squarePhoto(f, 160); preview.src = c.instructorPhoto; preview.hidden = false; }
    catch { toast('That picture could not be read. Try a JPEG or PNG.'); }
  };
  return card('Premium page',
    el('p', { class: 'adm-hint', text: 'How this course appears on the Premium courses page. Dates are shown only while they are still ahead.' }),
    row(field('Section', select(c.group ?? '', PREMIUM_GROUPS, (v) => { c.group = v || null; })),
      field('Next batch starts', input(c.batchStart ?? '', (v) => { c.batchStart = v; }, { type: 'date' }))),
    row(field('Class days and time (English)', input(c.batchDays.en, (v) => { c.batchDays.en = v; }, { placeholder: 'Fri & Sat, 8 pm' })),
      field('Bangla', input(c.batchDays.bn, (v) => { c.batchDays.bn = v; }, { lang: 'bn', placeholder: 'শুক্র ও শনি, রাত ৮টা' }))),
    field('Launch price ends (optional)', input(c.offerEnds ?? '', (v) => { c.offerEnds = v; }, { type: 'date' }), 'Shown as "Launch price until …" when a regular price is set. Leave empty if the offer has no end date.'),
    field('Seats in this batch (optional)', input(c.seats ?? '', (v) => { c.seats = v; }, { type: 'number', min: '0', placeholder: 'No limit' }),
      `${c.seatsTaken != null ? `${num(c.seatsTaken)} taken so far${c.seatsFrom ? ` (since ${dateOnly(c.seatsFrom)})` : ''}. ` : ''}A payment approved or being checked takes a seat; a rejected one frees it. When none are left, the course shows "This batch is full" and points to the waitlist. Access you give by hand does not take a seat.`),
    c.seatsTaken != null ? check('New batch: start counting seats again from today', c.resetSeats === true, (on) => { c.resetSeats = on; }) : null,
    field('Instructor accounts (emails)', input(Array.isArray(c.instructorEmails) ? c.instructorEmails.join(', ') : c.instructorEmails ?? '', (v) => { c.instructorEmails = v; }, { placeholder: 'teacher@example.com, assistant@example.com' }),
      'Up to 5, separated by commas. In the instructor panel they see this course\'s students and their progress, seats, payments waiting (not the payment details), reviews, and can issue certificates. Saving gives them the instructor role if they don\'t have it.'),
    field('Instructor photo', el('div', { class: 'adm-photo-row' }, preview, file, remove), 'A square head-and-shoulders photo. It is shrunk to 160 × 160 before saving. The instructor name is in Course details.'));
}
/** A picture file → a centred square JPEG data URL of the given size. */
async function squarePhoto(file, size) {
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height);
  const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
  cv.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
  return cv.toDataURL('image/jpeg', 0.82);
}

async function accessCard(courseId) {
  const grants = await api('GET', `/api/admin/courses/${encodeURIComponent(courseId)}/access`);
  let email = '';
  const add = button('Give access', null, 'primary small');
  add.onclick = busy(add, async () => { await api('POST', `/api/admin/courses/${encodeURIComponent(courseId)}/access`, { email }); toast('Access given.'); route(); });
  return card('People with access',
    el('p', { class: 'adm-hint', text: 'After you confirm a bKash or Nagad payment, give the student access here. They must have signed in once.' }),
    row(field('Student email', input('', (v) => { email = v; }, { type: 'email', placeholder: 'student@example.com' })), add),
    grants.length ? el('div', { class: 'adm-list' }, ...grants.map((g) => el('div', { class: 'adm-list-row' }, el('span', { text: g.email }), el('span', { class: 'adm-hint', text: g.until ? `until ${dateOnly(g.until)}` : 'for ever' }),
      chip(`Code ${g.code}`, ''),
      el('span', { class: 'adm-hint', title: (g.devices ?? []).map((x) => `${x.label} · last used ${ago(x.last)}`).join('\n'), text: `${num((g.devices ?? []).length)} device${(g.devices ?? []).length === 1 ? '' : 's'}` }),
      (g.devices ?? []).length ? button('Reset devices', async () => { if (!confirm(`Reset ${g.email}'s devices? Their next devices can then be registered.`)) return; await api('POST', `/api/admin/devices/${encodeURIComponent(g.learnerId)}/reset`); toast('Devices reset.'); route(); }, 'small line') : null,
      button('Remove', async () => { if (!confirm(`Remove ${g.email}'s access?`)) return; await api('DELETE', `/api/admin/courses/${encodeURIComponent(courseId)}/access/${encodeURIComponent(g.learnerId)}`); toast('Access removed.'); route(); }, 'danger small')))) : el('p', { class: 'adm-empty', text: 'Nobody yet.' }));
}

// ── posts ──
const POST_TYPES = [['blog', 'Blog'], ['news', 'News'], ['changelog', 'Changelog'], ['exam-notice', 'Exam notice']];
async function postsPage() {
  setTitle('Posts', 'Blog posts, news, changelogs and exam notices');
  const { posts } = await api('GET', '/api/admin/posts');
  return [row(link('New post', '#post/new', 'primary'), link('Open the blog ↗', '/blog.html', 'line')),
    card('', table(['Title', 'Type', 'Bangla', 'Status', 'Views', ''], posts.map((p) => [
      el('span', {}, el('strong', { text: p.title.en }), el('br'), el('small', { class: 'adm-hint', text: `${p.author} · ${p.publishAt ? date(p.publishAt) : 'not published'}` })),
      POST_TYPES.find((x) => x[0] === p.type)?.[1] ?? p.type, p.body.bn?.trim() ? 'Yes' : '—', statusChip(p.status), num(p.views ?? 0),
      el('span', {}, el('a', { href: `#post/${encodeURIComponent(p.id)}`, text: 'Edit' }), p.status !== 'draft' ? el('span', {}, ' · ', el('a', { href: `/post.html?slug=${encodeURIComponent(p.slug)}`, target: '_blank', rel: 'noopener', text: 'View' })) : null)]), 'No posts yet.'))];
}

async function postPage(id) {
  const isNew = id === 'new';
  const p = isNew ? { title: { en: '', bn: '' }, slug: '', type: 'blog', author: 'Loop & Logic team', tags: [], excerpt: { en: '', bn: '' }, body: { en: '', bn: '' }, status: 'draft', publishAt: null } : await api('GET', `/api/admin/posts/${encodeURIComponent(id)}`);
  setTitle(isNew ? 'New post' : `Edit: ${p.title.en}`, 'Write once in English and Bangla, publish now or later');
  let when = p.status === 'scheduled' ? 'scheduled' : p.status === 'published' ? 'published' : 'draft';
  let at = p.publishAt ? new Date(p.publishAt).toISOString().slice(0, 16) : '';
  const save = async () => {
    const out = await api('POST', isNew ? '/api/admin/posts' : `/api/admin/posts/${encodeURIComponent(id)}`, { ...p, tags: Array.isArray(p.tags) ? p.tags : String(p.tags).split(','), status: when, publishAt: when === 'scheduled' ? new Date(at).toISOString() : null });
    toast(when === 'published' ? 'Published.' : when === 'scheduled' ? 'Scheduled.' : 'Saved as a draft.');
    if (isNew) go(`post/${encodeURIComponent(out.id)}`); else route();
  };
  const saveBtn = button('Save', null, 'primary'); saveBtn.onclick = busy(saveBtn, save);
  const schedule = input(at, (v) => { at = v; }, { type: 'datetime-local', 'aria-label': 'Publish time' });
  return [el('a', { href: '#posts', class: 'adm-back', text: '← All posts' }),
    row(el('div', { class: 'adm-col wide' }, card('',
      field('Title', input(p.title.en, (v) => { p.title.en = v; }, { class: 'big' })), field('Title in Bangla', input(p.title.bn, (v) => { p.title.bn = v; }, { lang: 'bn' })),
      row(field('Web address', input(p.slug, (v) => { p.slug = v; }, { placeholder: 'made from the title if left empty' }), 'Shown as /post.html?slug=…'), field('Type', select(p.type, POST_TYPES, (v) => { p.type = v; }))),
      biEditor('Post text', p, 'body', 16),
      row(field('Short description for search and sharing (English)', area(p.excerpt.en, (v) => { p.excerpt.en = v; }, 2)), field('Bangla', area(p.excerpt.bn, (v) => { p.excerpt.bn = v; }, 2, { lang: 'bn' }))))),
    el('div', { class: 'adm-col' }, card('Publish',
      el('fieldset', { class: 'adm-radios' }, el('legend', { text: 'When' }),
        ...[['draft', 'Keep as a draft'], ['published', 'Publish now'], ['scheduled', 'Schedule']].map(([v, label]) => el('label', { class: 'adm-check' }, el('input', { type: 'radio', name: 'when', checked: when === v || null, onchange: () => { when = v; } }), el('span', { text: label })))),
      schedule,
      field('Author', input(p.author, (v) => { p.author = v; })), field('Tags (comma separated)', input(Array.isArray(p.tags) ? p.tags.join(', ') : p.tags, (v) => { p.tags = v; })),
      saveBtn,
      !isNew ? button('Delete post', async () => { if (!confirm('Delete this post?')) return; await api('DELETE', `/api/admin/posts/${encodeURIComponent(id)}`); toast('Deleted.'); go('posts'); }, 'danger small') : null))),
  ];
}

// ── users ──
async function usersPage() {
  setTitle('Users and roles', 'People who signed in, and who can run the site');
  const d = await api('GET', '/api/admin/users');
  let email = '', role = 'instructor', filter = '';
  const add = button('Give the role', null, 'primary');
  add.onclick = busy(add, async () => { await api('POST', '/api/admin/roles', { email, role }); toast('Role saved.'); route(); });
  const list = el('div');
  const draw = () => {
    const f = filter.toLowerCase();
    list.replaceChildren(table(['Email', 'Role', 'First seen', 'Last active'], d.users.filter((u) => !f || u.email.includes(f) || u.role === f).map((u) => [
      el('strong', { text: u.email }),
      u.fixed ? chip('Admin (server setting)', 'dark') : select(u.role, [['learner', 'Learner'], ['instructor', 'Instructor'], ['admin', 'Admin']], async (v) => { try { await api('POST', '/api/admin/roles', { email: u.email, role: v }); toast('Role saved.'); u.role = v; } catch (e) { toast(e.message); route(); } }, { 'aria-label': `Role for ${u.email}` }),
      u.firstSeen ? dateOnly(u.firstSeen) : '—', u.lastSeen ? ago(u.lastSeen) : 'not signed in yet']), 'Nobody has signed in yet.'));
  };
  draw();
  return [el('div', { class: 'adm-kpis' }, kpi('Signed-in accounts', num(d.counts.total)), kpi('Admins', num(d.counts.admins)), kpi('Instructors', num(d.counts.instructors))),
    card('Give someone a role', row(field('Email', input('', (v) => { email = v; }, { type: 'email', placeholder: 'teacher@uni.edu.bd' })), field('Role', select(role, [['instructor', 'Instructor'], ['admin', 'Admin'], ['learner', 'Learner (remove role)']], (v) => { role = v; })), add)),
    card('Everyone', field('Filter', input('', (v) => { filter = v; draw(); }, { type: 'search', placeholder: 'email or role' })), list),
    traceCard()];
}

// Leak tracing: who is behind a watermark code, and which batch a leaked video link came from.
function traceCard() {
  let code = '', link = '';
  const out = el('div', { class: 'adm-stack', 'aria-live': 'polite' });
  const who = button('Find the account', null, 'primary small');
  who.onclick = busy(who, async () => {
    const r = await api('GET', `/api/admin/trace/viewer?code=${encodeURIComponent(code)}`);
    out.replaceChildren(r.found
      ? el('div', { class: 'adm-list-row' }, el('strong', { text: r.email ?? r.learnerId }), el('span', { class: 'adm-hint', text: r.courses.length ? `Has: ${r.courses.map((c) => c.title).join(', ')}` : 'No premium courses' }))
      : el('p', { class: 'adm-empty', text: 'No account has this code.' }));
  });
  const which = button('Find the batch', null, 'primary small');
  which.onclick = busy(which, async () => {
    const r = await api('GET', `/api/admin/trace/video?v=${encodeURIComponent(link)}`);
    out.replaceChildren(r.hits.length
      ? el('div', { class: 'adm-list' }, ...r.hits.map((h) => el('div', { class: 'adm-list-row' }, el('strong', { text: h.title }), chip(h.batch, h.current ? 'gold' : ''), el('span', { class: 'adm-hint', text: h.current ? 'current batch: upload a new copy and switch' : `old batch, replaced ${dateOnly(h.until)}` }))))
      : el('p', { class: 'adm-empty', text: 'This video is not in any premium course.' }));
  });
  return card('Trace a leak',
    el('p', { class: 'adm-hint', text: 'Found a recording or a link shared in a group? Premium videos show the viewer\'s email and a 6-character code that moves around the player.' }),
    row(field('Code from the watermark', input('', (v) => { code = v; }, { placeholder: 'e.g. 3FA9C2', maxlength: '6' })), who),
    row(field('Leaked YouTube link', input('', (v) => { link = v; }, { type: 'url', placeholder: 'https://youtu.be/…' })), which),
    out);
}

// ── AI Teacher ──
async function aiPage() {
  setTitle('AI Teacher', 'Use, cost drivers and what learners say about answers');
  const [d, cfg] = await Promise.all([api('GET', '/api/admin/ai'), getConfig()]);
  return [el('div', { class: 'adm-kpis' }, kpi('AI calls, last 30 days', num(d.month.calls)), kpi('Input tokens', num(d.month.inputTokens)), kpi('Output tokens', num(d.month.outputTokens)), kpi('Served from cache', num(d.month.cached)), kpi('Failed or fell back', num(d.month.failed)), kpi('Free answers a day', num(cfg.freeDailyAi ?? 10), 'FREE_DAILY_AI_CALLS')),
    d.chat ? card('Ask AI today (since the last restart)',
      el('div', { class: 'adm-kpis' }, kpi('Questions', num(d.chat.total)), kpi('Answered with no AI call', `${num(d.chat.noModelCall)} (${num(d.chat.savedPercent)}%)`, 'instant + shared cache'), kpi('From reviewed notes', num(d.chat.grounded)), kpi('General answers', num(d.chat.general), 'labelled for the learner'), kpi('Not answered', num(d.chat.none + d.chat.reviewed)), kpi('Daily allowance used up', num(d.chat.overBudget))),
      el('p', { class: 'adm-hint', text: `Site-wide model calls today: ${num(d.budget.calls)} of ${num(d.budget.cap)}. Token saving: greetings and site questions are answered instantly, repeated questions come from a shared cache for 14 days, and at most 4 short source passages are sent per question.` })) : null,
    row(card('What the AI was used for', table(['Purpose', 'Calls'], d.byPurpose.map((x) => [x.purpose, num(x.n)]), 'No AI calls yet.')),
      card('Latest learner feedback on explanations', table(['When', 'Where', 'Said'], d.feedback.map((f) => [ago(f.at), f.where, String(f.value ?? '')]), 'No feedback yet.'))),
    card('Latest questions to the AI', table(['When', 'Page', 'Question'], d.asks.map((a) => [ago(a.at), a.where, a.question]), 'No questions recorded yet.')),
    card('Sources', el('p', { class: 'adm-hint', text: 'The AI answers only from the tutorials, the video class materials and the approved websites built into the server. The model and keys are set in the server environment, never here.' }))];
}

// ── Pro, waitlist ──
async function proPage() {
  setTitle('Premium and waitlist', 'Paid courses and the people waiting for news of a new batch');
  const [w, courses] = await Promise.all([api('GET', '/api/admin/waitlist'), api('GET', '/api/admin/courses')]);
  const exp = button('Export the full list (CSV)', null, 'line');
  exp.onclick = busy(exp, async () => {
    const { csv } = await api('POST', '/api/admin/waitlist/export');
    const a = el('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: `waitlist-${new Date().toISOString().slice(0, 10)}.csv` });
    a.click(); URL.revokeObjectURL(a.href);
  });
  const paid = courses.added.filter((c) => c.access === 'paid');
  const packs = await api('GET', '/api/admin/packs').catch(() => []);
  const review = (p, approve) => async () => {
    const note = approve ? null : prompt('What should the instructor change?', '');
    if (!approve && note === null) return;
    await api('POST', `/api/admin/packs/${p.id}/review`, { approve, note }); toast(approve ? 'Approved.' : 'Returned to the instructor.'); route();
  };
  const packCard = card('Exam packs from instructors', table(['Pack', 'By', 'Contents', 'Status', ''], packs.map((p) => [
    el('span', {}, el('strong', { text: p.title }), p.description ? el('br') : null, p.description ? el('small', { class: 'adm-hint', text: p.description.slice(0, 160) }) : null),
    p.ownerEmail, `${num(p.lessons.length)} lessons · ${num(p.papers.length)} papers · ${num(p.mockTests)} mock tests · ${num(p.files.length)} files`,
    chip({ draft: 'Draft', review: 'Waiting for review', approved: 'Approved' }[p.status] ?? p.status, p.status === 'approved' ? 'ok' : p.status === 'review' ? 'info' : ''),
    p.status === 'review' ? el('span', {}, button('Approve', review(p, true), 'primary small'), ' ', button('Return', review(p, false), 'small line')) : p.files.length ? el('a', { href: p.files[0].url, target: '_blank', rel: 'noopener', text: 'First file ↗' }) : '']), 'No packs yet. Instructors write them in their dashboard.'));
  return [el('div', { class: 'adm-kpis' }, kpi('On the waitlist', num(w.count)), kpi('Paid courses', num(paid.length)), kpi('Payments', 'bKash / Nagad', 'see Orders')),
    row(card('Paid courses', table(['Course', 'Price', 'Samples', ''], paid.map((c) => [c.title.en, `৳ ${num(c.price)}`, num(c.counts.samples), el('a', { href: `#course/${c.id}`, text: 'Manage access' })]), 'No paid courses yet.')),
      card('Latest waitlist sign-ups', el('p', { class: 'adm-hint', text: 'Emails are partly hidden here. The export is written to the audit log.' }), table(['Email', 'Wants', 'Joined'], w.waitlist.slice(0, 30).map((r) => [r.email, r.plan, ago(r.at)]), 'Nobody yet.'), exp)), packCard];
}

// ── orders (bKash / Nagad payments checked by hand) ──
let orderTab = 'pending';
async function ordersPage() {
  setTitle('Orders', 'Payments for paid courses: check each one in your bKash or Nagad app, then approve');
  const L = T[getLang()];
  const [d, pay, revenue] = await Promise.all([api('GET', `/api/admin/orders?status=${orderTab}`), api('GET', '/api/admin/payments'), api('GET', `/api/admin/revenue?lang=${getLang()}`)]);
  const tabs = el('div', { class: 'adm-tabs', role: 'tablist' }, ...[['pending', `Waiting · ${d.counts.pending ?? 0}`], ['approved', 'Approved'], ['rejected', 'Not accepted'], ['all', 'All']].map(([id, label]) =>
    el('button', { type: 'button', role: 'tab', 'aria-selected': String(id === orderTab), text: label, onclick: () => { orderTab = id; route(); } })));
  const decide = (o, approve) => async () => {
    let reason = null;
    let seenAmount = null;
    if (approve) {
      seenAmount = prompt(`Open your ${o.method === 'bkash' ? 'bKash' : 'Nagad'} statement and find TrxID ${o.trxId} (sent from …${o.senderLast4}).\nType the amount you see there. It must be ৳ ${o.total} to approve.`, '');
      if (seenAmount === null || !seenAmount.trim()) return;
    }
    else { reason = prompt('Why is it not accepted? The student sees this.', 'No payment found with this TrxID'); if (!reason) return; }
    try { await api('POST', `/api/admin/orders/${o.id}/${approve ? 'approve' : 'reject'}`, { reason, seenAmount }); toast(approve ? 'Approved. The course is unlocked.' : 'Marked as not accepted.'); route(); } catch (e) { toast(e.message); }
  };
  const p = structuredClone(pay);
  const methodRow = (key, label) => row(
    check(`Accept ${label}`, p[key].on, (on) => { p[key].on = on; }),
    field(`${label} number`, input(p[key].number, (v) => { p[key].number = v; }, { inputmode: 'tel', placeholder: '01XXXXXXXXX' })),
    field('Number type', select(p[key].type, [['personal', 'Personal (Send Money)'], ['merchant', 'Merchant (Payment)'], ['agent', 'Agent (Cash In)']], (v) => { p[key].type = v; })));
  const savePay = button('Save payment details', null, 'primary');
  savePay.onclick = busy(savePay, async () => { await api('POST', '/api/admin/payments', p); toast('Payment details saved.'); });
  const downloadRevenue = button(L.downloadCsv, null);
  downloadRevenue.onclick = busy(downloadRevenue, () => downloadFile(`/api/admin/revenue.csv?lang=${getLang()}`, 'revenue.csv'));
  const methodTitle = (m) => m === 'bkash' ? 'bKash' : m === 'nagad' ? 'Nagad' : m === 'free' ? L.free : L.other;
  return [
    card(L.revenue, el('p', { class: 'adm-hint', text: L.revenueHelp }), downloadRevenue,
      el('div', { class: 'adm-kpis' }, kpi(L.total, `৳ ${num(revenue.revenue)}`), kpi(L.orders, num(revenue.orders))),
      row(table([L.month, L.orders, L.amount], revenue.byMonth.map((r) => [r.month === 'unknown' ? L.unknown : r.month, num(r.orders), num(r.revenue)]), L.noRevenue),
        table([L.method, L.orders, L.amount], revenue.byMethod.map((r) => [methodTitle(r.method), num(r.orders), num(r.revenue)]), L.noRevenue)),
      table([L.course, L.orders, L.amount], revenue.byCourse.map((r) => [r.title, num(r.orders), num(r.revenue)]), L.noRevenue)),
    el('div', { class: 'adm-kpis' }, kpi('Waiting to be checked', num(d.counts.pending ?? 0)), kpi('Approved', num(d.counts.approved ?? 0)), kpi('Not accepted', num(d.counts.rejected ?? 0)), kpi('Received (approved)', `৳ ${num(d.revenue)}`)),
    tabs,
    card('', table(['When', 'Student', 'Course', 'Amount', 'Paid with', 'Reference', ''], d.orders.map((o) => [
      ago(o.createdAt), el('strong', { text: o.email }), o.courseTitle,
      el('span', {}, el('strong', { text: `৳ ${num(o.total)}` }), o.coupon || o.referral ? el('small', { class: 'adm-hint', text: ` (৳ ${num(o.price)} − ${o.coupon ?? `invite ${o.referral}`})` }) : null),
      o.method === 'free' ? chip('Coupon, free', 'ok') : el('span', {}, `${o.method === 'bkash' ? 'bKash' : 'Nagad'} · `, el('code', { text: o.trxId }), el('small', { class: 'adm-hint', text: ` · from …${o.senderLast4}` }), o.duplicate ? chip('TrxID used twice', 'bad') : null, o.rejectedBefore ? chip(`${o.rejectedBefore} earlier not accepted`, 'warn') : null),
      el('code', { text: o.reference }),
      o.status === 'pending' ? el('span', {}, button('Approve', decide(o, true), 'primary small'), ' ', button('Not accepted', decide(o, false), 'small danger'))
        : el('span', {}, statusChip(o.status === 'approved' ? 'published' : o.status), o.reason ? el('small', { class: 'adm-hint', text: ` ${o.reason}` }) : null),
    ]), orderTab === 'pending' ? 'No payments are waiting.' : 'Nothing here.')),
    card('Payment details shown on the buy page',
      el('p', { class: 'adm-hint', text: 'Students send money to these numbers with a reference code, then enter the transaction ID. Only switch on a method you check every day.' }),
      methodRow('bkash', 'bKash'), methodRow('nagad', 'Nagad'),
      row(field('Extra note on the buy page (English)', input(p.note?.en, (v) => { p.note = { ...p.note, en: v }; }, { placeholder: 'e.g. Payments are checked between 9am and 11pm.' })), field('Bangla', input(p.note?.bn, (v) => { p.note = { ...p.note, bn: v }; }, { lang: 'bn' }))),
      field('Help link for payment questions (optional)', input(p.support ?? '', (v) => { p.support = v; }, { placeholder: 'https://wa.me/8801XXXXXXXXX or https://m.me/yourpage' }), 'Shown to a student whose payment is being checked. A WhatsApp or Messenger link works well.'),
      savePay),
  ];
}

// ── coupons ──
async function couponsPage() {
  setTitle('Coupons and invites', 'Discount codes for Premium courses, and the invite-a-friend program');
  const [{ coupons }, courses, refs] = await Promise.all([api('GET', '/api/admin/coupons'), api('GET', '/api/admin/courses'), api('GET', '/api/admin/referrals').catch(() => null)]);
  const c = { code: '', kind: 'percent', value: 20, appliesTo: 'all', maxUses: 100, perPerson: 1, start: '', end: '', waitlistOnly: false, eduOnly: false, firstOnly: false };
  const codeInput = input('', (v) => { c.code = v.toUpperCase(); }, { class: 'mono', placeholder: 'MIDTERM25' });
  const make = button('Make one up', () => { codeInput.value = c.code = Math.random().toString(36).slice(2, 10).toUpperCase(); }, 'line small');
  const create = button('Create code', null, 'primary');
  create.onclick = busy(create, async () => { await api('POST', '/api/admin/coupons', c); toast('Code created.'); route(); });
  const targets = [['all', 'Any Premium course'], ...courses.added.filter((x) => x.access === 'paid').map((x) => [`course:${x.id}`, `Course: ${x.title.en}`])];
  return [row(
    el('div', { class: 'adm-col wide' }, card('Codes', table(['Code', 'Discount', 'For', 'Used', 'Valid', 'Status', ''], coupons.map((k) => [
      el('code', { text: k.code }), k.kind === 'percent' ? `${k.value}%` : `৳ ${num(k.value)}`, targets.find((x) => x[0] === k.appliesTo)?.[1] ?? k.appliesTo,
      `${num(k.used)}${k.maxUses ? ` / ${num(k.maxUses)}` : ''}`, `${k.start ? dateOnly(k.start) : 'now'} → ${k.end ? dateOnly(k.end) : 'no end'}`, statusChip(k.active ? 'active' : 'paused'),
      el('span', {}, button(k.active ? 'Pause' : 'Turn on', async () => { await api('POST', `/api/admin/coupons/${k.code}`, { ...k, active: !k.active }); route(); }, 'small line'), ' ', button('Delete', async () => { if (!confirm(`Delete ${k.code}?`)) return; await api('DELETE', `/api/admin/coupons/${k.code}`); route(); }, 'small danger'))]), 'No codes yet.'))),
    el('div', { class: 'adm-col' }, card('New coupon code',
      row(field('Code', codeInput), make),
      row(field('Discount', select(c.kind, [['percent', 'Percent'], ['fixed', 'Fixed amount (৳)']], (v) => { c.kind = v; })), field('Value', input(c.value, (v) => { c.value = Number(v); }, { type: 'number', min: '1' }))),
      field('Applies to', select(c.appliesTo, targets, (v) => { c.appliesTo = v; })),
      row(field('Total uses (0 = no limit; needed for 100% codes)', input(c.maxUses, (v) => { c.maxUses = Number(v); }, { type: 'number', min: '0' })), field('Per person', input(c.perPerson, (v) => { c.perPerson = Number(v); }, { type: 'number', min: '1' }))),
      row(field('Starts', input('', (v) => { c.start = v; }, { type: 'date' })), field('Ends', input('', (v) => { c.end = v; }, { type: 'date' }))),
      check('Only for university email addresses (.edu.bd)', false, (on) => { c.eduOnly = on; }),
      check('Only for people on the waitlist', false, (on) => { c.waitlistOnly = on; }),
      check('First purchase only', false, (on) => { c.firstOnly = on; }),
      create))), refs ? inviteCard(refs) : null];
}

/** The invite-a-friend program: settings, and how it is doing. */
function inviteCard({ settings, stats }) {
  const s = structuredClone(settings);
  const money = (m) => (m.kind === 'percent' ? `${m.value}%` : `৳ ${num(m.value)}`);
  const amount = (label, key) => row(
    field(label, select(s[key].kind, [['percent', 'Percent'], ['fixed', 'Fixed amount (৳)']], (v) => { s[key].kind = v; })),
    field('Value', input(s[key].value, (v) => { s[key].value = Number(v); }, { type: 'number', min: '1' })));
  const save = button('Save invite settings', null, 'primary');
  save.onclick = busy(save, async () => { await api('POST', '/api/admin/referrals', s); toast(s.on ? 'Saved. Students now see their invite link on My learning.' : 'Saved. Invites are off.'); route(); });
  let linkName = '';
  const removeLink = button('Remove this link name', null, 'danger small');
  removeLink.onclick = busy(removeLink, async () => {
    if (!confirm(`Remove the invite link "${linkName}"? The student keeps their invite code and can pick another name; this one is never given out again.`)) return;
    const r = await api('POST', '/api/admin/referrals/links/remove', { name: linkName }); toast(`Removed ${r.name}.`); route();
  });
  return card('Invite a friend',
    el('p', { class: 'adm-hint', text: 'Every signed-in student gets an invite code and link. A friend who uses it gets a discount on their first Premium course (it goes in the coupon box, so it cannot be added to a coupon). When the friend\'s payment is approved, the student who invited them gets a one-time gift code for their own account. No cash is paid out, and a rejected payment earns nothing.' }),
    check('Invites are on', s.on, (on) => { s.on = on; }),
    amount('Friend\'s discount (up to 50%)', 'friend'),
    amount('Gift for the student who invited them', 'reward'),
    row(field('Most gifts per student', input(s.maxRewards, (v) => { s.maxRewards = Number(v); }, { type: 'number', min: '1', max: '100' })),
      field('Gift codes last (days)', input(s.rewardDays, (v) => { s.rewardDays = Number(v); }, { type: 'number', min: '30', max: '365' }))),
    save,
    el('div', { class: 'adm-kpis' }, kpi('Friends who bought', num(stats.friends), stats.waiting ? `${num(stats.waiting)} waiting` : null), kpi('Discount given', `৳ ${num(stats.discountGiven)}`), kpi('Gift codes', num(stats.gifts), `${num(stats.giftsUsed)} used`), kpi('Personal links', num(stats.links ?? 0), 'like /i/adib')),
    el('p', { class: 'adm-hint', text: `Now: friends get ${money(settings.friend)} off; inviters get ${money(settings.reward)} gift codes.` }),
    table(['Student', 'Link', 'Friends who bought', 'Gift codes', 'Used'], stats.top.map((r) => [r.email, r.link ? `/i/${r.link}` : '—', num(r.joined), num(r.gifts), num(r.used)]), 'Nobody has invited a friend yet.'),
    el('p', { class: 'adm-hint', text: 'Students can pick a name for their link (loopnlogic.com/i/name): 3–20 letters, numbers, - or _, unique, changeable once a week; an old name keeps working for 30 days. Remove one that is rude or pretends to be someone else.' }),
    row(field('Link name or link', input('', (v) => { linkName = v; }, { placeholder: 'adib or loopnlogic.com/i/adib' })), removeLink));
}

// ── coding problems and contests ──
const LEVEL_NAMES = [['cc2', 'Code Champs Level 2 · Builder'], ['cc3', 'Code Champs Level 3 · Solver'], ['cc4', 'Code Champs Level 4 · Olympian'], ['open', 'Open (anyone)']];
const dhakaInput = (iso) => (iso ? new Date(Date.parse(iso) + 6 * 3_600_000).toISOString().slice(0, 16) : '');
const fromDhakaInput = (v) => (v ? new Date(`${v}:00+06:00`).toISOString() : '');
async function problemsPage() {
  setTitle('Problems and contests', 'Coding problems graded on hidden tests, the leaderboard and timed contests');
  const [d, contests] = await Promise.all([api('GET', '/api/admin/problems'), api('GET', '/api/admin/contests')]);
  const stateChip = (s) => chip({ upcoming: 'Coming up', running: 'Live now', ended: 'Finished' }[s] ?? s, s === 'running' ? 'ok' : s === 'upcoming' ? 'info' : '');
  let handle = '';
  const clear = button('Remove this public name', null, 'danger small');
  clear.onclick = busy(clear, async () => { if (!confirm(`Remove the public name "${handle}"? The student can choose a new one.`)) return; await api('POST', '/api/admin/handles/clear', { handle }); toast('Removed.'); });
  return [
    el('div', { class: 'adm-kpis' }, kpi('Grading', d.judge.enabled ? 'On' : 'Off', d.judge.enabled ? `${d.judge.perDay} per student a day` : 'set JUDGE0_RAPIDAPI_KEY or RUNNER_URL'), kpi('Built-in problems', num(d.builtIn.filter((p) => !p.hidden).length)), kpi('Your problems', num(d.custom.length)), kpi('Contests', num(contests.length))),
    !d.judge.enabled ? card('', el('p', { class: 'adm-hint', text: 'Students can read every problem, but running and submitting need a code sandbox on the server: JUDGE0_RAPIDAPI_KEY (Judge0 on RapidAPI) or RUNNER_URL (your own Judge0 or Piston). Each submission uses one sandbox run. On the free RapidAPI plan keep RUNNER_DAILY_LIMIT + JUDGE_DAILY_LIMIT under its daily quota; a self-hosted Piston has no quota.' })) : null,
    card('Contests', el('p', { class: 'adm-hint', text: 'Pick problems and a time. Problems appear when the contest starts; standings are live. A problem marked "contest only" joins the practice list after its contests end.' }),
      link('+ New contest', '#contest/new', 'primary small'),
      table(['Contest', 'When (Dhaka)', 'Problems', 'Status', ''], contests.map((c) => [el('strong', { text: c.title.en }), `${dhakaInput(c.start).replace('T', ' ')} → ${dhakaInput(c.end).slice(11)}`, num(c.problems.length), el('span', {}, stateChip(c.state), ' ', c.published ? '' : chip('Draft')), el('span', {}, link('Edit', `#contest/${encodeURIComponent(c.id)}`, 'small line'), ' ', link('Standings ↗', `/contest.html?id=${encodeURIComponent(c.id)}`, 'small line'))]), 'No contests yet.')),
    card('Your problems', el('p', { class: 'adm-hint', text: 'Write your own problems, for a contest or a class. Students see them once published.' }),
      link('+ New problem', '#problem/new', 'primary small'),
      table(['Problem', 'Level', 'Points', 'Tests', 'Solved by', 'Status', ''], d.custom.map((p) => [el('strong', { text: p.title.en }), LEVEL_NAMES.find(([k]) => k === p.level)?.[1] ?? p.level, num(p.points), num(p.tests.length), num(p.solvedBy),
        el('span', {}, p.published ? chip('Published', 'ok') : chip('Draft'), p.contestOnly ? chip('Contest only', 'info') : ''), link('Edit', `#problem/${encodeURIComponent(p.id)}`, 'small line')]), 'None yet.')),
    card('Built-in problems', el('p', { class: 'adm-hint', text: 'Made and checked with reference solutions (content-kit/problems). Hide one to take it off the site.' }),
      table(['Problem', 'Level', 'Points', 'Hidden tests', 'Solved by', ''], d.builtIn.map((p) => [p.title, LEVEL_NAMES.find(([k]) => k === p.level)?.[1] ?? p.level, num(p.points), num(p.tests), num(p.solvedBy),
        button(p.hidden ? 'Show' : 'Hide', async () => { await api('POST', `/api/admin/problems/${encodeURIComponent(p.id)}/visibility`, { hidden: !p.hidden }); route(); }, p.hidden ? 'small' : 'small line')]))),
    card('Public names', el('p', { class: 'adm-hint', text: 'Students choose the name shown on the leaderboard and contest standings. Remove one that is rude or shows personal details.' }),
      row(field('Public name', input('', (v) => { handle = v; }, { placeholder: 'e.g. rafi_codes' })), clear)),
  ];
}

async function problemEditPage(id) {
  const isNew = id === 'new';
  const all = await api('GET', '/api/admin/problems');
  const prev = isNew ? null : all.custom.find((p) => p.id === id);
  if (!isNew && !prev) throw new Error('No such problem.');
  const casesText = (cases) => cases.map((c) => c.in).join('\n---\n');
  const answersText = (cases) => cases.map((c) => c.out).join('\n');
  const p = prev ? { ...prev, hint: prev.hint ?? { en: '', bn: '' }, tags: prev.tags.join(', '), sampleInputs: casesText(prev.sample), sampleAnswers: answersText(prev.sample), testInputs: casesText(prev.tests), testAnswers: answersText(prev.tests) }
    : { title: { en: '', bn: '' }, statement: { en: '', bn: '' }, input: { en: 'The first line has **T**, the number of test cases. Each test case is …', bn: '' }, output: { en: 'For each test case, print … on its own line.', bn: '' }, hint: { en: '', bn: '' }, level: 'open', difficulty: 'medium', points: 20, tags: '', sampleInputs: '', sampleAnswers: '', testInputs: '', testAnswers: '', contestOnly: false, published: false };
  const ref = { language: 'cpp', code: '' };
  setTitle(isNew ? 'New problem' : `Edit: ${p.title.en}`, 'Contest format: the input starts with T, then T test cases; the program prints one line per case');
  const bi = (label, key, rows = 3) => row(field(`${label} (English)`, area(p[key].en, (v) => { p[key].en = v; }, rows)), field('Bangla (optional)', area(p[key].bn, (v) => { p[key].bn = v; }, rows, { lang: 'bn' })));
  const save = async (publish) => {
    const body = { ...p, published: publish ?? p.published, reference: ref.code.trim() ? ref : null };
    const out = await api('POST', isNew ? '/api/admin/problems' : `/api/admin/problems/${encodeURIComponent(id)}`, body);
    toast(out.published ? 'Saved. Students can see it.' : 'Saved as a draft.');
    if (isNew) go(`problem/${out.id}`); else route();
  };
  const draftBtn = button('Save draft', null, 'line'); draftBtn.onclick = busy(draftBtn, () => save(false));
  const pubBtn = button(p.published ? 'Save' : 'Publish', null, 'primary'); pubBtn.onclick = busy(pubBtn, () => save(true));
  return [el('a', { href: '#problems', class: 'adm-back', text: '← Problems and contests' }), row(
    el('div', { class: 'adm-col wide' },
      card('Problem',
        row(field('Title (English)', input(p.title.en, (v) => { p.title.en = v; })), field('Bangla', input(p.title.bn, (v) => { p.title.bn = v; }, { lang: 'bn' }))),
        row(field('Level', select(p.level, LEVEL_NAMES, (v) => { p.level = v; })), field('Difficulty', select(p.difficulty, [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], (v) => { p.difficulty = v; })),
          field('Points', input(p.points, (v) => { p.points = Number(v); }, { type: 'number', min: '1', max: '100' })), field('Tags (comma separated)', input(p.tags, (v) => { p.tags = v; }, { placeholder: 'greedy, sorting' }))),
        el('p', { class: 'adm-hint', text: 'Write **bold** and `code` with these marks. Keep the contest format: the first input line is T.' }),
        bi('Statement', 'statement', 5), bi('Input', 'input'), bi('Output', 'output', 2), bi('Hint (optional, not shown in contests)', 'hint', 2)),
      card('Test cases',
        el('p', { class: 'adm-hint', text: 'Write each case\'s input without the T line, and separate cases with a line holding only ---. Answers: one line per case, in the same order. Or leave the answers empty and paste a correct reference solution: it runs once in the sandbox and fills every answer.' }),
        row(field('Sample inputs (shown to students)', area(p.sampleInputs, (v) => { p.sampleInputs = v; }, 6, { class: 'mono' })), field('Sample answers', area(p.sampleAnswers, (v) => { p.sampleAnswers = v; }, 6, { class: 'mono' }))),
        row(field('Hidden test inputs (at least 3)', area(p.testInputs, (v) => { p.testInputs = v; }, 12, { class: 'mono' })), field('Hidden answers', area(p.testAnswers, (v) => { p.testAnswers = v; }, 12, { class: 'mono' }))),
        field('Reference language', select(ref.language, [['cpp', 'C++'], ['c', 'C'], ['python', 'Python 3'], ['java', 'Java (class Main)']], (v) => { ref.language = v; })),
        field('Reference solution (optional: fills the answers)', area('', (v) => { ref.code = v; }, 8, { class: 'mono', placeholder: 'A correct program that reads T and prints one line per case' })))),
    el('div', { class: 'adm-col' }, card('Publish',
      check('Contest only: keep it out of practice until its contests end', p.contestOnly, (on) => { p.contestOnly = on; }),
      el('p', { class: 'adm-hint', text: p.published ? 'Students can see this problem (unless it is contest only and its contest has not ended).' : 'Drafts are only visible here.' }), row(draftBtn, pubBtn),
      !isNew ? button('Delete problem', async () => { if (!confirm('Delete this problem? Solves already earned stay on the leaderboard.')) return; await api('DELETE', `/api/admin/problems/${encodeURIComponent(id)}`); toast('Deleted.'); go('problems'); }, 'danger small') : null)))];
}

async function contestEditPage(id) {
  const isNew = id === 'new';
  const [list, probs] = await Promise.all([api('GET', '/api/admin/contests'), api('GET', '/api/admin/problems')]);
  const prev = isNew ? null : list.find((c) => c.id === id);
  if (!isNew && !prev) throw new Error('No such contest.');
  const c = prev ? { title: { ...prev.title }, about: { ...prev.about }, start: dhakaInput(prev.start), minutes: Math.round((Date.parse(prev.end) - Date.parse(prev.start)) / 60_000), problems: [...prev.problems], penalty: prev.penalty, published: prev.published }
    : { title: { en: 'Monthly contest', bn: 'মাসিক কনটেস্ট' }, about: { en: '', bn: '' }, start: '', minutes: 120, problems: [], penalty: 10, published: false };
  setTitle(isNew ? 'New contest' : `Edit: ${c.title.en}`, 'Problems appear when it starts; standings rank by points, then penalty time');
  const options = [...probs.custom.map((p) => [p.id, `${p.title.en} · yours${p.contestOnly ? ' · contest only' : ''}${p.published ? '' : ' · draft'}`, p.points]), ...probs.builtIn.filter((p) => !p.hidden).map((p) => [p.id, `${p.title} · built-in`, p.points])];
  const picked = el('div', { class: 'adm-list' });
  const drawPicked = () => picked.replaceChildren(...(c.problems.length ? c.problems.map((pid, i) => el('div', { class: 'adm-list-row' },
    el('strong', { text: String.fromCharCode(65 + i) }), el('span', { text: options.find(([k]) => k === pid)?.[1] ?? pid }),
    button('↑', () => { if (i) { [c.problems[i - 1], c.problems[i]] = [c.problems[i], c.problems[i - 1]]; drawPicked(); } }, 'icon'),
    button('Remove', () => { c.problems.splice(i, 1); drawPicked(); }, 'small line'))) : [el('p', { class: 'adm-empty', text: 'No problems yet.' })]));
  drawPicked();
  let choice = options[0]?.[0] ?? '';
  const save = async (publish) => {
    const body = { ...c, start: fromDhakaInput(c.start), published: publish ?? c.published };
    const out = await api('POST', isNew ? '/api/admin/contests' : `/api/admin/contests/${encodeURIComponent(id)}`, body);
    toast(out.published ? 'Saved. The contest is listed.' : 'Saved as a draft.');
    if (isNew) go(`contest/${out.id}`); else route();
  };
  const draftBtn = button('Save draft', null, 'line'); draftBtn.onclick = busy(draftBtn, () => save(false));
  const pubBtn = button(c.published ? 'Save' : 'Publish', null, 'primary'); pubBtn.onclick = busy(pubBtn, () => save(true));
  return [el('a', { href: '#problems', class: 'adm-back', text: '← Problems and contests' }), row(
    el('div', { class: 'adm-col wide' },
      card('Contest',
        row(field('Name (English)', input(c.title.en, (v) => { c.title.en = v; })), field('Bangla', input(c.title.bn, (v) => { c.title.bn = v; }, { lang: 'bn' }))),
        row(field('Starts (Dhaka time)', input(c.start, (v) => { c.start = v; }, { type: 'datetime-local' })), field('Length (minutes)', input(c.minutes, (v) => { c.minutes = Number(v); }, { type: 'number', min: '15' })),
          field('Penalty per wrong try (minutes)', input(c.penalty, (v) => { c.penalty = Number(v); }, { type: 'number', min: '0', max: '60' }))),
        row(field('About (English, optional)', area(c.about.en, (v) => { c.about.en = v; }, 3)), field('Bangla', area(c.about.bn, (v) => { c.about.bn = v; }, 3, { lang: 'bn' })))),
      card('Problems (in contest order)', picked,
        row(field('Add a problem', select(choice, options.map(([k, label, pts]) => [k, `${label} · ${pts} pts`]), (v) => { choice = v; })), button('Add', () => { if (choice && !c.problems.includes(choice)) { c.problems.push(choice); drawPicked(); } }, 'small')),
        el('p', { class: 'adm-hint', text: 'Use your own "contest only" problems so nobody has seen them before; built-in problems are already public.' }))),
    el('div', { class: 'adm-col' }, card('Publish', el('p', { class: 'adm-hint', text: c.published ? 'Listed on the Contests page.' : 'Drafts are only visible here.' }), row(draftBtn, pubBtn),
      !isNew ? link('Open standings ↗', `/contest.html?id=${encodeURIComponent(id)}`, 'line small') : null,
      !isNew ? button('Delete contest', async () => { if (!confirm('Delete this contest and its standings?')) return; await api('DELETE', `/api/admin/contests/${encodeURIComponent(id)}`); toast('Deleted.'); go('problems'); }, 'danger small') : null)))];
}

// ── reviews (written only by a course's own students; admins can hide the words, never the stars) ──
async function reviewsPage() {
  setTitle('Reviews', 'What students say about each course');
  const d = await api('GET', '/api/admin/reviews');
  const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
  const toggle = (r) => async () => {
    if (!r.hidden && !confirm(`Hide the words of ${r.name}'s review? The ${r.stars} stars still count in the average.`)) return;
    try { await api('POST', `/api/admin/reviews/${encodeURIComponent(r.courseId)}/${encodeURIComponent(r.learnerId)}/hide`, { hidden: !r.hidden }); toast(r.hidden ? 'Shown again.' : 'Hidden.'); route(); } catch (e) { toast(e.message); }
  };
  return [
    el('div', { class: 'adm-kpis' }, kpi('Reviews', num(d.total)), kpi('Courses rated', num(d.courses.length)), kpi('Words hidden', num(d.reviews.filter((r) => r.hidden).length))),
    card('', el('p', { class: 'adm-hint', text: 'Only students of a course can review it: Premium courses after they have it, free courses after watching a few videos. You cannot add or change a review. Hide the words of one that is abusive or spam; its stars still count, so the average stays honest. The average shows on the site once 3 students have rated.' }),
      table(['Course', 'Ratings', 'Average'], d.courses.map((c) => [c.title, num(c.count), c.avg == null ? 'shown from 3 ratings' : `${c.avg} ★`]), 'No ratings yet.')),
    card('Latest reviews', table(['When', 'Course', 'Student', 'Stars', 'Review', ''], d.reviews.map((r) => [
      ago(r.at), r.courseTitle, el('span', {}, el('strong', { text: r.name }), el('br'), el('small', { class: 'adm-hint', text: [r.email, r.about, r.verified ? 'has the course' : null].filter(Boolean).join(' · ') })),
      el('span', { title: `${r.stars} of 5`, text: stars(r.stars) }),
      r.text ? el('span', { class: r.hidden ? 'adm-hint' : '', style: r.hidden ? 'text-decoration:line-through' : null, text: r.text.length > 220 ? `${r.text.slice(0, 220)}…` : r.text }) : el('small', { class: 'adm-hint', text: 'stars only' }),
      r.text ? button(r.hidden ? 'Show words' : 'Hide words', toggle(r), r.hidden ? 'small line' : 'small danger') : '',
    ]), 'No reviews yet.'))];
}

// ── ads ──
const THEMES = [['ink', 'Dark'], ['lime', 'Lime'], ['gold', 'Gold'], ['teal', 'Teal']];
const PLACES = [['top', 'Top ad bar', 'A thin bar under the main menu'], ['inline', 'Banner in the page', 'Between sections: homepage, topic pages, blog'], ['side', 'Side card', 'Beside the text on tutorial pages'], ['video', 'Before a video', 'Above the player on video pages']];
async function adsPage() {
  setTitle('Ad banners', 'Promote courses and packs in the built-in ad spots, page by page');
  const { ads } = await api('GET', '/api/admin/ads');
  const tot = ads.reduce((a, x) => ({ views: a.views + (x.stats?.views ?? 0), clicks: a.clicks + (x.stats?.clicks ?? 0) }), { views: 0, clicks: 0 });
  return [el('div', { class: 'adm-kpis' }, kpi('Running now', num(ads.filter((a) => a.status === 'running').length)), kpi('Seen', num(tot.views)), kpi('Clicks', num(tot.clicks)), kpi('Click rate', tot.views ? `${((100 * tot.clicks) / tot.views).toFixed(1)}%` : '—')),
    row(link('New ad banner', '#ad/new', 'primary')),
    card('', table(['Ad', 'Spot', 'Pages', 'Dates', 'Seen', 'Clicks', 'Status', ''], ads.map((a) => [
      el('strong', { text: a.name }), PLACES.find((p) => p[0] === a.placement)?.[1] ?? a.placement, a.pages.join(', '), `${a.start ? dateOnly(a.start) : 'now'} → ${a.end ? dateOnly(a.end) : 'no end'}`,
      num(a.stats?.views ?? 0), num(a.stats?.clicks ?? 0), statusChip(a.status), el('a', { href: `#ad/${a.id}`, text: 'Edit' })]), 'No ads yet.'))];
}

async function adPage(id) {
  const isNew = id === 'new';
  const [{ ads }, tut, courses] = await Promise.all([api('GET', '/api/admin/ads'), api('GET', '/api/admin/tutorials'), api('GET', '/api/admin/courses')]);
  const a = isNew ? { name: '', head: { en: '', bn: '' }, cta: { en: '', bn: '' }, href: '/paid-courses.html', theme: 'ink', placement: 'top', pages: [], audience: 'everyone', start: '', end: '', priority: 'turns', reshowDays: 3, status: 'draft' } : ads.find((x) => x.id === id);
  if (!a) throw new Error('No such ad.');
  setTitle(isNew ? 'New ad banner' : `Edit: ${a.name}`, 'Change the words and the pages; the spots are built in');
  const pages = new Set(a.pages);
  const groups = [
    ['Main pages', [['*', 'Every page'], ['home', 'Homepage'], ['paid-courses', 'Premium courses'], ['dashboard', 'Dashboard'], ['blog', 'Blog']]],
    ['Tutorials', [['learn', 'All tutorials'], ...tut.tracks.filter((x) => x.delivered).map((x) => [`learn/${x.id}`, x.title])]],
    ['Video courses', [['course', 'All video courses'], ...[...courses.builtIn.map((c) => [c.id, c.title]), ...courses.added.map((c) => [c.id, c.title.en])].map(([cid, title]) => [`course/${cid}`, title])]],
    ['Labs', [['labs', 'All lab pages']]],
  ];
  const preview = el('div', { class: 'adm-ad-preview', 'aria-hidden': 'true' });
  const drawPreview = () => {
    const ad = el('div', { class: `ad ad-${a.placement} ad-${a.theme}` }, el('span', { class: 'ad-tag', text: 'AD' }), el('strong', { class: 'ad-head', text: a.head.en || 'Your headline' }), el('span', { class: 'ad-cta', text: a.cta.en || 'Learn more' }));
    const lines = (n) => Array.from({ length: n }, (_, i) => el('i', { class: 'adm-line', style: `width:${88 - (i % 3) * 10}%` }));
    preview.replaceChildren(
      el('div', { class: 'adm-pv-promo', text: 'NEW · announcement bar' }),
      el('div', { class: 'adm-pv-top' }, el('b', { text: 'loop & logic' }), el('span', { text: 'Dashboard  Pricing  Profile' })),
      a.placement === 'top' ? ad : null,
      el('div', { class: 'adm-pv-page' },
        el('div', { class: 'adm-pv-text' }, el('strong', { text: 'A tutorial topic' }), a.placement === 'video' ? el('div', { class: 'adm-pv-video' }, ad) : null, ...lines(2), a.placement === 'inline' ? ad : null, ...lines(4)),
        a.placement === 'side' ? ad : null));
  };
  drawPreview();
  const pagesBox = el('div', { class: 'adm-pages' }, ...groups.map(([g, items]) => el('div', { class: 'adm-sub-card' }, el('strong', { text: g }),
    ...items.map(([key, label]) => check(label, pages.has(key), (on) => { if (on) pages.add(key); else pages.delete(key); a.pages = [...pages]; })))));
  let custom = a.pages.filter((p) => !groups.some(([, items]) => items.some(([k]) => k === p))).join(', ');
  const save = async (status) => {
    const all = [...new Set([...pages].concat(custom.split(',').map((s) => s.trim().replace(/^\/+/, '')).filter(Boolean)))];
    await api('POST', isNew ? '/api/admin/ads' : `/api/admin/ads/${id}`, { ...a, pages: all, status: status ?? a.status });
    toast(status === 'running' ? 'Saved. The ad is running.' : 'Saved.');
    go('ads');
  };
  const runBtn = button('Save and run', null, 'primary'); runBtn.onclick = busy(runBtn, () => save('running'));
  const draftBtn = button('Save draft', null, 'line'); draftBtn.onclick = busy(draftBtn, () => save('draft'));
  return [el('a', { href: '#ads', class: 'adm-back', text: '← Ad banners' }),
    row(el('div', { class: 'adm-col wide' },
      card('1 · What the ad says',
        field('Name (only admins see it)', input(a.name, (v) => { a.name = v; })),
        row(field('Headline in English', input(a.head.en, (v) => { a.head.en = v; drawPreview(); })), field('Headline in Bangla', input(a.head.bn, (v) => { a.head.bn = v; }, { lang: 'bn' }))),
        row(field('Button text (English)', input(a.cta.en, (v) => { a.cta.en = v; drawPreview(); })), field('Button text (Bangla)', input(a.cta.bn, (v) => { a.cta.bn = v; }, { lang: 'bn' })), field('Button opens', input(a.href, (v) => { a.href = v; }, { placeholder: '/course.html?id=… or https://…' }))),
        el('div', { class: 'adm-themes', role: 'group', 'aria-label': 'Colour' }, ...THEMES.map(([k, label]) => el('button', { type: 'button', class: `adm-theme ad-${k}`, 'aria-pressed': String(a.theme === k), text: label, onclick: (e) => { a.theme = k; e.currentTarget.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); drawPreview(); } })))),
      card('2 · Where on the page', el('div', { class: 'adm-choice' }, ...PLACES.map(([k, label, desc]) => el('label', { class: 'adm-choice-card', 'data-on': String(a.placement === k) },
        el('input', { type: 'radio', name: 'place', checked: a.placement === k || null, onchange: (e) => { a.placement = k; e.target.closest('.adm-choice').querySelectorAll('.adm-choice-card').forEach((n) => n.dataset.on = String(n.contains(e.target))); drawPreview(); } }),
        el('span', {}, el('strong', { text: label }), el('span', { text: desc })))))),
      card('3 · Which pages', pagesBox, field('Or any page whose key starts with (comma separated)', input(custom, (v) => { custom = v; }, { class: 'mono', placeholder: 'learn/data-structures/ds-stack-array' }), 'Page keys look like home, learn/<track>/<topic>, course/<id>, course/<id>/watch, blog/<slug>.')),
      card('4 · Who and when',
        row(field('Show to', select(a.audience, [['everyone', 'Everyone'], ['signedIn', 'Signed-in learners'], ['anonymous', 'Not signed in']], (v) => { a.audience = v; })),
          field('Starts', input(dateOnly(a.start), (v) => { a.start = v; }, { type: 'date' })), field('Ends', input(dateOnly(a.end), (v) => { a.end = v; }, { type: 'date' }))),
        row(field('If two ads want the same spot', select(a.priority, [['turns', 'Take turns'], ['high', 'This one wins'], ['low', 'The other one wins']], (v) => { a.priority = v; })),
          field('After someone closes it, show again after', select(String(a.reshowDays), [['1', '1 day'], ['3', '3 days'], ['7', '7 days'], ['30', '30 days'], ['0', 'Never']], (v) => { a.reshowDays = Number(v); }))),
        row(draftBtn, runBtn, !isNew && a.status === 'running' ? button('Stop this ad', busy(el('span'), () => save('stopped')), 'danger') : null,
          !isNew ? button('Delete', async () => { if (!confirm('Delete this ad?')) return; await api('DELETE', `/api/admin/ads/${id}`); toast('Deleted.'); go('ads'); }, 'danger small') : null))),
    el('div', { class: 'adm-col sticky' }, card('Live preview', preview, el('p', { class: 'adm-hint', text: 'Ads are always labelled and can be closed. The top ad bar scrolls away; the main bar stays pinned.' }))))];
}

// ── site ──
async function sitePage() {
  setTitle('Site and announcements', 'What learners see first');
  const [ann, site] = await Promise.all([api('GET', '/api/admin/announcement'), fetch('/api/site').then((r) => r.json())]);
  const a = structuredClone(ann);
  a.text ??= { en: '', bn: '' }; a.linkText ??= { en: '', bn: '' };
  let resetClosed = false;
  const pv = el('div', { class: 'promo adm-promo-pv', 'aria-hidden': 'true' });
  const drawPv = () => pv.replaceChildren(el('span', { class: 'promo-new', text: 'NEW' }), el('span', { text: (a.text.en || 'Your announcement').replace('{topics}', '365').replace('{labs}', '70') }), a.linkText.en ? el('a', { text: a.linkText.en }) : null);
  drawPv();
  const save = button('Publish', null, 'primary');
  save.onclick = busy(save, async () => { await api('POST', '/api/admin/announcement', { ...a, resetClosed }); toast('Announcement saved.'); route(); });
  let tabs = [...site.hubTabs];
  const ALL = [['tutorials', 'Tutorials'], ['courses', 'Video courses'], ['labs', 'Labs'], ['premium', 'Premium courses']];
  const tabList = el('div', { class: 'adm-stack' });
  const drawTabs = () => tabList.replaceChildren(...[...tabs, ...ALL.map(([k]) => k).filter((k) => !tabs.includes(k))].map((k) => {
    const on = tabs.includes(k);
    const i = tabs.indexOf(k);
    return el('div', { class: 'adm-list-row' }, check(ALL.find((x) => x[0] === k)[1], on, (v) => { tabs = v ? [...tabs, k] : tabs.filter((x) => x !== k); drawTabs(); }),
      on ? el('span', {}, button('↑', () => { if (i > 0) { [tabs[i - 1], tabs[i]] = [tabs[i], tabs[i - 1]]; drawTabs(); } }, 'icon'), button('↓', () => { if (i < tabs.length - 1) { [tabs[i + 1], tabs[i]] = [tabs[i], tabs[i + 1]]; drawTabs(); } }, 'icon')) : null);
  }));
  drawTabs();
  const saveTabs = button('Save the tabs', null, 'primary');
  saveTabs.onclick = busy(saveTabs, async () => { await api('POST', '/api/admin/hub-tabs', { tabs }); toast('Homepage tabs saved.'); });
  return [card('Announcement bar', pv,
    check('Show the announcement bar', a.on, (on) => { a.on = on; }),
    row(field('Text in English', area(a.text.en, (v) => { a.text.en = v; drawPv(); }, 2), '{topics} and {labs} are replaced with the live counts.'), field('Text in Bangla', area(a.text.bn, (v) => { a.text.bn = v; }, 2, { lang: 'bn' }))),
    row(field('Link text (English)', input(a.linkText.en, (v) => { a.linkText.en = v; drawPv(); })), field('Link text (Bangla)', input(a.linkText.bn, (v) => { a.linkText.bn = v; }, { lang: 'bn' })), field('Link', input(a.href, (v) => { a.href = v; }, { placeholder: '/learn.html' }))),
    check('Show on every page (otherwise the homepage only)', a.everyPage, (on) => { a.everyPage = on; }),
    check('Show again to people who closed the last one', false, (on) => { resetClosed = on; }),
    save),
  card('Homepage hub', el('p', { class: 'adm-hint', text: 'Which tabs the "Platform overview" shows, and their order. Lists inside each tab are always A–Z.' }), tabList, saveTabs)];
}

// ── settings, audit ──
/** Two-step sign-in: set up an authenticator app, or enter its code to raise this sign-in to two-step. */
function mfaBox(onDone) {
  const box = el('div', { class: 'adm-mfa' });
  const codeInput = () => el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '8', placeholder: '123456', 'aria-label': '6-digit code', class: 'adm-input' });
  const show = async () => {
    box.replaceChildren(el('p', { class: 'adm-hint', text: 'Checking…' }));
    let f;
    try { f = await mfa.factor(); } catch (e) { box.replaceChildren(el('p', { text: e.message })); return; }
    if (f) {
      const inp = codeInput();
      const go = button('Continue', null, 'primary');
      go.onclick = busy(go, async () => { try { await mfa.verify(f.id, inp.value); toast('Two-step sign-in is on for this browser.'); onDone(); } catch (e) { toast(e.message); } });
      box.replaceChildren(el('p', { text: 'Open your authenticator app (Google Authenticator, Microsoft Authenticator or similar) and type the 6-digit code for Loop & Logic.' }), row(inp, go));
      return;
    }
    const start = button('Set up an authenticator app', null, 'primary');
    start.onclick = busy(start, async () => {
      let e1;
      try { e1 = await mfa.enroll(); } catch (e) { toast(e.message); return; }
      const inp = codeInput();
      const done = button('Check code and turn on', null, 'primary');
      done.onclick = busy(done, async () => { try { await mfa.verify(e1.id, inp.value); toast('Two-step sign-in is set up.'); onDone(); } catch (e) { toast(e.message); } });
      box.replaceChildren(
        el('ol', { class: 'adm-steps' },
          el('li', { text: 'Install an authenticator app on your phone (Google Authenticator, Microsoft Authenticator or similar).' }),
          el('li', { text: 'In the app, add an account and scan this QR code. If you cannot scan it, type the key below.' }),
          el('li', { text: 'Type the 6-digit code the app shows.' })),
        e1.qr ? el('img', { src: e1.qr, alt: 'QR code for your authenticator app', width: '180', height: '180', class: 'adm-mfa-qr' }) : null,
        el('p', {}, el('span', { class: 'adm-hint', text: 'Key: ' }), el('code', { text: e1.secret })),
        row(inp, done));
    });
    box.replaceChildren(el('p', { text: 'Two-step sign-in asks for a code from an app on your phone each time you sign in, so a stolen password or Google account is not enough to open the admin site.' }), start);
  };
  show();
  return box;
}

function alertsCard() {
  const box = card('Alerts to your phone', el('p', { class: 'adm-hint', text: 'Checking…' }));
  api('GET', '/api/admin/alerts').then((a) => {
    const test = button('Send a test alert', null, 'line');
    test.onclick = busy(test, async () => { try { await api('POST', '/api/admin/alerts/test'); toast('Sent. Check Telegram or your channel.'); } catch (e) { toast(e.message); } });
    const on = (ok, label, text) => el('div', { class: 'adm-list-row' }, chip(ok ? 'On' : 'Off', ok ? 'ok' : 'warn'), el('strong', { text: label }), el('span', { class: 'adm-hint', text }));
    box.replaceChildren(el('h2', { text: 'Alerts to your phone' }),
      el('p', { class: 'adm-hint', text: 'Server errors, each new payment to check, the AI allowance at 80% and 100%, a message when the server restarts, and a daily summary at 9 pm.' }),
      on(a.channels.telegram, 'Telegram', 'Set TELEGRAM_BOT_TOKEN (from @BotFather) and TELEGRAM_CHAT_ID on the server.'),
      on(a.channels.webhook, 'Webhook', 'Or set ALERT_WEBHOOK_URL for Slack, Google Chat or any tool that accepts {"text": "…"}.'),
      el('p', { class: 'adm-hint', text: `Server errors in the last 24 hours: ${num(a.errors24h)}. Uptime monitors can check /api/health.` }),
      a.enabled ? test : null);
  }).catch(() => {});
  return box;
}
async function settingsPage() {
  setTitle('Settings', 'Set on the server, so secrets never pass through this page');
  const [m, cfg] = await Promise.all([api('GET', '/api/admin/me'), getConfig()]);
  const line = (label, ok, text) => el('div', { class: 'adm-list-row' }, chip(ok ? 'On' : 'Off', ok ? 'ok' : 'warn'), el('strong', { text: label }), el('span', { class: 'adm-hint', text }));
  const L = T[getLang()];
  const backup = button(L.downloadBackup, null, 'primary');
  backup.onclick = busy(backup, () => downloadFile('/api/admin/export', 'loop-logic-backup.json', 'application/json'));
  return [card(L.backup, el('p', { class: 'adm-hint', text: L.backupHelp }), backup), card('Server settings',
    line('YouTube playlist import', m.config.youtubeKey, m.config.youtubeKey ? 'YOUTUBE_API_KEY is set.' : 'Add YOUTUBE_API_KEY in the server environment (Render, or Hostinger later) to add courses from playlists.'),
    line('Admins from the server', m.config.adminEmails > 0, `${m.config.adminEmails} email(s) in ADMIN_EMAILS. They are always admins and cannot be removed here.`),
    line('Saved data', m.config.store === 'supabase', m.config.store === 'supabase' ? 'Supabase (kept across restarts).' : 'Memory only: everything resets on restart.'),
    line('Sign-in', cfg.authMode !== 'anonymous', `Mode: ${cfg.authMode}. Google and email links are set in Supabase.`),
    line('Two-step sign-in required for admins', m.config.mfaRequired, m.config.mfaRequired ? 'ADMIN_REQUIRE_MFA is on: every admin page needs a code from an authenticator app.' : 'Set ADMIN_REQUIRE_MFA=true after every admin has set up two-step sign-in below.')),
  cfg.authMode !== 'anonymous' ? card('Your two-step sign-in', mfa.level() === 'aal2' ? el('p', {}, chip('On', 'ok'), ' This browser is signed in with two-step sign-in.') : mfaBox(() => route())) : null,
  alertsCard(),
  card('How to change these', el('ol', { class: 'adm-steps' },
    el('li', { text: 'Open the server dashboard (Render now; Hostinger after the move) → Environment.' }),
    el('li', { text: 'Add or change the variable, e.g. ADMIN_EMAILS=you@example.com,partner@example.com.' }),
    el('li', { text: 'Save and redeploy. Keys and secrets are typed there only, never in this admin site or in GitHub.' })))];
}
async function certificatesPage() {
  setTitle('Certificates', 'Issued automatically when a student finishes a course, or by you after a final assessment');
  const [{ certificates }, courses] = await Promise.all([api('GET', '/api/admin/certificates'), api('GET', '/api/admin/courses')]);
  const f = { courseId: '', email: '', name: '', note: '' };
  const list = [...(courses.added ?? []).map((c) => ({ id: c.id, title: `${c.title?.en ?? c.id}${c.published ? '' : ' (draft)'}` })), ...(courses.builtIn ?? []).map((c) => ({ id: c.id, title: c.title }))];
  const issue = button('Issue certificate', null, 'primary');
  issue.onclick = busy(issue, async () => {
    try { const c = await api('POST', '/api/admin/certificates', f); toast(`Issued ${c.code}.`); route(); } catch (e) { toast(e.message); }
  });
  const revoke = (c) => async () => {
    const reason = prompt(`Revoke ${c.code} (${c.name}, ${c.course})? Say why. This is kept in the audit log; the public page only shows "revoked".`, '');
    if (!reason) return;
    try { await api('POST', `/api/admin/certificates/${encodeURIComponent(c.code)}/revoke`, { reason }); toast('Revoked.'); route(); } catch (e) { toast(e.message); }
  };
  return [
    card('Issue a certificate',
      el('p', { class: 'adm-hint', text: 'For courses graded on projects or exams. The student sees it on their profile once they sign in with this email.' }),
      row(field('Course', select('', [['', 'Choose a course…'], ...list.map((c) => [c.id, c.title])], (v) => { f.courseId = v; })), field('Student email', input('', (v) => { f.email = v; }, { type: 'email', placeholder: 'student@example.com' }))),
      row(field('Name on the certificate', input('', (v) => { f.name = v; }, { placeholder: 'As it should be printed' })), field('Note (optional, printed)', input('', (v) => { f.note = v; }, { placeholder: 'e.g. Grade A · Batch 3' }))),
      issue),
    card(`Issued · ${num(certificates.length)}`, table(['Code', 'Name', 'Course', 'Email', 'Issued', 'How', ''], certificates.map((c) => [
      el('a', { href: c.url, target: '_blank', rel: 'noopener', text: c.code }), c.name, c.course, c.email, date(c.issuedAt),
      c.status === 'revoked' ? statusChip('revoked') : c.issuedBy === 'auto' ? 'Finished all videos' : `By ${c.issuedBy}`,
      c.status === 'revoked' ? el('span', { class: 'adm-hint', text: c.revokedReason ?? '' }) : button('Revoke', revoke(c), 'small line')]), 'No certificates yet.')),
  ];
}
async function auditPage() {
  setTitle('Audit log', 'Every admin change, newest first');
  const { entries } = await api('GET', '/api/admin/audit');
  return [card('', table(['When', 'Who', 'What', 'Item', 'Details'], entries.map((e) => [date(e.at), e.actor, e.action, e.target, Object.entries(e.detail ?? {}).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' · ')]), 'Nothing yet.'))];
}

// ── router ──
const PAGES = { overview, content: contentPage, orders: ordersPage, certificates: certificatesPage, posts: postsPage, users: usersPage, ai: aiPage, pro: proPage, coupons: couponsPage, reviews: reviewsPage, problems: problemsPage, ads: adsPage, site: sitePage, settings: settingsPage, audit: auditPage };
const DETAIL = { topic: topicPage, track: trackPage, course: coursePage, post: postPage, ad: adPage, problem: problemEditPage, contest: contestEditPage };
let seq = 0;
async function route() {
  const [name, arg] = (location.hash.slice(1) || 'overview').split('/');
  mountShell(PARENT[name] ?? name);
  const my = ++seq;
  content.replaceChildren(el('div', { class: 'skeleton' }), el('div', { class: 'skeleton' }));
  try {
    const page = DETAIL[name] && arg ? () => DETAIL[name](decodeURIComponent(arg)) : PAGES[name] ?? overview;
    const nodes = await page();
    if (my === seq) { content.replaceChildren(...nodes.filter(Boolean)); content.focus?.({ preventScroll: true }); window.scrollTo({ top: 0 }); }
  } catch (e) {
    if (my === seq) content.replaceChildren(card('Something went wrong', el('p', { text: e.message }), button('Try again', route, 'line')));
  }
}

async function start() {
  if (!currentUser()) {
    content.replaceChildren(card('Admins only', el('p', { text: 'Sign in with your admin account to continue.' }), button('Sign in', () => showSignIn(), 'primary')));
    showSignIn();
    return;
  }
  try {
    me = await api('GET', '/api/admin/me');
  } catch (e) {
    if (e.code === 'mfa_required') { content.replaceChildren(card('Two-step sign-in needed', el('p', { text: e.message }), mfaBox(() => start()))); return; }
    content.replaceChildren(card(e.status === 403 ? 'This account is not an admin' : 'Admins only', el('p', { text: e.message }), link('Back to the site', '/', 'line')));
    return;
  }
  createMenu();
  window.addEventListener('hashchange', route);
  route();
}
start();
