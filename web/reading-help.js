// Reading help on English tutorial pages. It remembers two things about a learner:
//  - Bangla: each paragraph can show its Bangla in brackets. Someone who asks often gets it on
//    the hardest paragraphs without asking. The Bangla is the lesson's own published version.
//  - Words: a word from an earlier lesson can be tapped for its meaning. It stays explained in
//    later lessons until the learner knows it, and then it is plain text again.
// Rules only, no AI. The learner can see and change everything it remembers.
import { api, el, num, toast } from './common.js';
import { hardParagraphs, wordPattern } from './reading-help-rules.js';

export const readingHelpStrings = {
  en: {
    rhLabel: 'Bangla in brackets', rhOff: 'When I ask', rhSome: 'Hardest parts', rhMore: 'More parts', rhAsk: 'বাংলা', rhAskFull: 'Show this paragraph in Bangla', rhHide: 'Hide',
    rhNone: 'This paragraph has no Bangla yet.', rhAuto: (n) => `You asked for Bangla ${n} times, so the hardest parts now show it. You can change this at the top.`, rhAutoMore: 'You often ask for Bangla, so more parts now show it. You can change this at the top.',
    rhWords: (a, b) => `Your words: ${a} learning, ${b} known`, rhLearning: 'Still learning (explained in every lesson)', rhKnown: 'Known (not explained again)', rhFix: 'Tap a word to move it.',
    rhKnow: 'I know this', rhFrom: 'from', rhKnowToast: (w) => `“${w}” will not be explained again.`, rhTip: 'Dotted words come from earlier lessons. Tap one to see its meaning.',
  },
};

const pathOf = (track) => `/api/reading-help/${encodeURIComponent(track)}`;

/** The article's own paragraphs, grouped at each <h2>. */
function sectionsOf(root) {
  const out = new Map();
  let cur = [];
  out.set('intro', cur);
  for (const n of root.children) {
    if (n.tagName === 'H2') out.set(n.id, (cur = []));
    else if (n.tagName === 'P') cur.push(n);
  }
  return out;
}

/** English paragraph → its Bangla paragraph, only where a section has the same number of both. */
function pairUp(en, bnHtml) {
  const holder = document.createElement('template');
  holder.innerHTML = bnHtml; // sanitised on the server, like the English text
  const bn = sectionsOf(holder.content);
  const pairs = new Map();
  for (const [id, ps] of en) {
    const other = bn.get(id) ?? [];
    if (other.length === ps.length) ps.forEach((p, i) => pairs.set(p, other[i]));
  }
  return pairs;
}

/**
 * @param {{ body: HTMLElement, d: object, L: object, topicHref: (track: string, topic: string) => string }} o
 * @returns {Promise<HTMLElement|null>} the panel placed above the lesson, or null when there is nothing to offer
 */
export async function readingHelp({ body, d, L, topicHref }) {
  if (d.topic.bodyLang !== 'en' || (!d.topic.hasBangla && !d.words.length)) return null;
  const track = d.track.id;
  let me = await api('GET', pathOf(track));
  if (!me.enabled) return null;

  // One change at a time, so two quick taps never overwrite each other.
  let queue = Promise.resolve();
  const save = (change) => (queue = queue.then(() => api('POST', pathOf(track), change)).then((r) => { me = r; drawPanel(); return r; }).catch((e) => { toast(e.message); return me; }));

  // ── Bangla in brackets ──
  const sections = sectionsOf(body);
  const texts = new Map([...sections.values()].flat().map((p) => [p, p.textContent]));
  const asks = new Map(); // paragraph → its "বাংলা" button
  let pairs = null;
  const loadPairs = async () => (pairs ??= pairUp(sections, (await api('GET', `/api/learn/${encodeURIComponent(track)}/${encodeURIComponent(d.topic.id)}?lang=bn`)).topic.bodyHtml));

  function showBangla(p) {
    if (p.querySelector('.rh-bn')) return true;
    const bn = pairs.get(p);
    if (!bn) return false;
    const copy = bn.cloneNode(true);
    for (const a of copy.querySelectorAll('a')) a.replaceWith(...a.childNodes);
    asks.get(p).before(el('span', { class: 'rh-bn', lang: 'bn' }, ' (', ...copy.childNodes, ') '));
    asks.get(p).textContent = L.rhHide;
    asks.get(p).setAttribute('aria-label', L.rhHide);
    return true;
  }
  function hideBangla(p) {
    p.querySelector('.rh-bn')?.remove();
    asks.get(p).textContent = L.rhAsk;
    asks.get(p).setAttribute('aria-label', L.rhAskFull);
  }
  async function showHard() {
    if (!d.topic.hasBangla || me.bangla === 'off') return;
    await loadPairs();
    for (const ps of sections.values()) for (const i of hardParagraphs(ps.map((p) => texts.get(p)), me.bangla)) if (asks.has(ps[i])) showBangla(ps[i]);
  }
  async function askBangla(p) {
    if (p.querySelector('.rh-bn')) { hideBangla(p); return; }
    const btn = asks.get(p);
    btn.disabled = true;
    try {
      await loadPairs();
      if (!showBangla(p)) { toast(L.rhNone); btn.remove(); asks.delete(p); return; }
    } catch (e) { toast(e.message); return; } finally { btn.disabled = false; }
    const before = me.bangla;
    const r = await save({ type: 'bangla' });
    if (r.bangla !== before) { toast(r.bangla === 'more' ? L.rhAutoMore : L.rhAuto(num(r.asks))); await showHard(); }
  }
  if (d.topic.hasBangla) {
    for (const p of texts.keys()) {
      if (texts.get(p).trim().length < 60) continue;
      const btn = el('button', { type: 'button', class: 'rh-ask', lang: 'bn', text: L.rhAsk, 'aria-label': L.rhAskFull, onclick: () => askBangla(p) });
      asks.set(p, btn);
      p.append(' ', btn);
    }
  }

  // ── words from earlier lessons ──
  const spots = new Map(); // word → where it first appears on this page
  function markWords() {
    const left = [...d.words].sort((a, b) => b.term.length - a.term.length);
    for (const p of texts.keys()) {
      for (const w of left) {
        if (spots.has(w.term)) continue;
        const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest('a, code, button, dfn, .rh-bn, .rh-word') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          const m = wordPattern(w.term).exec(n.data);
          if (!m) continue;
          const rest = n.splitText(m.index);
          rest.data = rest.data.slice(m[0].length);
          const spot = el('span', { class: 'rh-word' });
          rest.before(spot);
          spots.set(w.term, { w, spot, said: m[0] });
          break;
        }
      }
    }
    for (const s of spots.values()) drawWord(s);
  }
  function drawWord({ w, spot, said }) {
    const state = me.words[w.term];
    if (state === 'known') { spot.replaceChildren(said); return; }
    if (state !== 'learning') {
      spot.replaceChildren(el('button', { type: 'button', class: 'rh-term', text: said, onclick: () => setWord(w.term, 'learning') }));
      return;
    }
    spot.replaceChildren(el('b', { text: said }), el('span', { class: 'rh-def' }, ` (${w.meaning.replace(/\.$/, '')}; ${L.rhFrom} `, el('a', { href: topicHref(track, w.topic), text: w.title }), ') ',
      el('button', { type: 'button', class: 'rh-know', text: `✓ ${L.rhKnow}`, onclick: () => setWord(w.term, 'known').then(() => toast(L.rhKnowToast(said))) })), ' ');
  }
  async function setWord(term, state) {
    await save({ type: 'word', term, state });
    if (spots.has(term)) drawWord(spots.get(term));
  }

  // ── what is remembered, and how to change it ──
  const panel = el('div', { class: 'rh-bar' });
  let open = false;
  function drawPanel() {
    const list = (state) => Object.keys(me.words).filter((w) => me.words[w] === state).sort();
    const chips = (state, title) => (list(state).length ? el('div', { class: 'rh-chips' }, el('span', { class: 'small muted', text: title }),
      ...list(state).map((w) => el('button', { type: 'button', class: `rh-chip ${state}`, text: w, onclick: () => setWord(w, state === 'known' ? 'learning' : 'known') }))) : null);
    const total = Object.keys(me.words).length;
    const words = total ? el('details', { class: 'rh-mine', open: open || null }, el('summary', { text: L.rhWords(num(list('learning').length), num(list('known').length)) }),
      chips('learning', L.rhLearning), chips('known', L.rhKnown), el('p', { class: 'small muted', text: L.rhFix })) : spots.size ? el('p', { class: 'small muted rh-tip', text: L.rhTip }) : null;
    words?.addEventListener('toggle', () => { open = words.open; });
    panel.replaceChildren(...[
      d.topic.hasBangla ? el('div', { class: 'rs-row', role: 'group', 'aria-label': L.rhLabel }, el('span', { class: 'rs-label', text: L.rhLabel }), el('div', { class: 'rs-opts' },
        ...[['off', L.rhOff], ['some', L.rhSome], ['more', L.rhMore]].map(([value, text]) => el('button', { type: 'button', class: 'rs-opt', 'aria-pressed': String(me.bangla === value), text, onclick: () => pick(value) })))) : null,
      words].filter(Boolean));
    panel.hidden = !panel.childElementCount;
  }
  async function pick(value) {
    await save({ type: 'bangla_mode', value });
    for (const p of asks.keys()) if (p.querySelector('.rh-bn')) hideBangla(p);
    await showHard().catch((e) => toast(e.message));
  }

  markWords();
  drawPanel();
  showHard().catch(() => {}); // the lesson reads fine without it
  return panel;
}
