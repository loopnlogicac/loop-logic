// One small line icon per subject, used instead of letter tiles on course cards, the Premium page and the home page.
// iconKey() is pure (tested); iconSvg() returns the markup for a 24 × 24 stroke icon in the current text colour.

const RULES = [
  ['junior', /code champs|junior|class \d+\s*[–-]\s*\d+/i],
  ['research', /research/i],
  ['dl', /deep learning|neural net/i],
  ['agent', /prompt|agent|\bllm|artificial intelligence|\bai\b(?! teacher)/i],
  ['data', /data analy|analytics|dashboard/i],
  ['ml', /machine learning|\bml\b/i],
  ['ds', /data structure/i],
  ['algo', /algorithm|problem solving|beecrowd/i],
  ['db', /dbms|database|sql/i],
  ['os', /operating system/i],
  ['net', /network/i],
  ['compiler', /compiler|theory of computation|automata/i],
  ['oop', /object.oriented|\boop\b|java/i],
  ['py', /python/i],
  ['c', /\bc programming|structured programming|\bpps\b|\bspl\b|computer fundamentals/i],
  ['se', /software engineering/i],
  ['math', /discrete|mathemat|\bmat\b|calculus|statistic|linear algebra/i],
  ['physics', /physics|\bphy\b/i],
  ['eee', /circuit|electr|digital logic|instrumentation|devices/i],
  ['business', /accounting|business|pricing/i],
];
const SUBJECT_FALLBACK = { cse: 'code', math: 'math', physics: 'physics', eee: 'eee', business: 'business', science: 'science' };

/** Which icon a course gets, from its id, code and English or Bangla title; then its subject. */
export function iconKey(c) {
  const text = [c?.id, c?.code, c?.title].filter(Boolean).join(' ').replace(/-/g, ' ');
  for (const [key, re] of RULES) if (re.test(text)) return key;
  return SUBJECT_FALLBACK[c?.subject] ?? 'book';
}

const P = {
  c: '<path d="M9 4c-2 0-3 1-3 3v2c0 1.5-1 2.5-2 3 1 .5 2 1.5 2 3v2c0 2 1 3 3 3"/><path d="M15 4c2 0 3 1 3 3v2c0 1.5 1 2.5 2 3-1 .5-2 1.5-2 3v2c0 2-1 3-3 3"/>',
  code: '<path d="M8 8l-4 4 4 4"/><path d="M16 8l4 4-4 4"/><path d="M13.5 5l-3 14"/>',
  ds: '<circle cx="12" cy="5" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M11 7l-4 9M13 7l4 9"/>',
  algo: '<rect x="3" y="4" width="6" height="5" rx="1.2"/><rect x="15" y="15" width="6" height="5" rx="1.2"/><path d="M6 9v4a2 2 0 0 0 2 2h7"/><path d="M13 13l2 2-2 2"/>',
  db: '<ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6"/><path d="M5 12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6"/>',
  math: '<path d="M17 5H7l5.5 7L7 19h10"/>',
  ml: '<circle cx="5" cy="7" r="1.8"/><circle cx="5" cy="17" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="7" r="1.8"/><circle cx="19" cy="17" r="1.8"/><path d="M6.6 7.8l3.8 3.4M6.6 16.2l3.8-3.4M13.6 11.2l3.8-3.4M13.6 12.8l3.8 3.4"/>',
  data: '<path d="M4 20h16"/><rect x="5.5" y="11" width="3" height="7" rx=".8"/><rect x="10.5" y="6" width="3" height="12" rx=".8"/><rect x="15.5" y="9" width="3" height="9" rx=".8"/>',
  agent: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4 4v-4h0A2 2 0 0 1 4 14z"/><path d="M12 7.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>',
  dl: '<path d="M12 3l9 4.5-9 4.5-9-4.5z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 16.5L12 21l9-4.5"/>',
  junior: '<path d="M12 3c3 2 4.5 5 4.5 9l-2 3h-5l-2-3c0-4 1.5-7 4.5-9z"/><circle cx="12" cy="9.5" r="1.6"/><path d="M9.5 15L7 18l2.5.5M14.5 15l2.5 3-2.5.5M11 18.5l1 2.5 1-2.5"/>',
  research: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4"/><path d="M14 3l4 4v3"/><circle cx="16" cy="16" r="3"/><path d="M18.2 18.2L21 21"/><path d="M8 8h4M8 12h3"/>',
  os: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M7 9l3 2.5L7 14"/><path d="M12 14h4"/><path d="M9 21h6"/>',
  net: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><circle cx="12" cy="13" r="2"/><path d="M12 7v4M10.6 14.4l-4.2 3.2M13.4 14.4l4.2 3.2"/>',
  compiler: '<path d="M4 7h7"/><path d="M4 12h10"/><path d="M4 17h6"/><path d="M15 6l5 5-5 5"/>',
  oop: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
  py: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 10l3 2-3 2"/><path d="M12 15h5"/>',
  se: '<circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="9" r="2"/><path d="M6 8v8"/><path d="M16 9h-2a4 4 0 0 0-4 4v0a3 3 0 0 1-3 3"/>',
  physics: '<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(-60 12 12)"/>',
  eee: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
  business: '<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2c-.5-1-1.6-1.6-2.8-1.6-1.6 0-2.8.9-2.8 2.1 0 2.9 5.8 1.5 5.8 4.5 0 1.2-1.3 2.2-3 2.2-1.3 0-2.5-.6-3-1.7M12 6v1.6M12 16.4V18"/>',
  science: '<path d="M9 3h6"/><path d="M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 21H20"/>',
};

/** SVG markup for an icon key (unknown keys get the book). */
export function iconSvg(key, size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[key] ?? P.book}</svg>`;
}

export const ICON_KEYS = Object.keys(P);
