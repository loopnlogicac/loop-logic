// Course thumbnails (web/thumbs/<course id>.webp) and the helpers that read a week of the course outline.
/** Courses that have a thumbnail in /thumbs. A course not listed here shows no picture. */
export const THUMB_IDS = new Set([
  'machine-learning', 'basic-accounting', 'operating-systems', 'data-structures', 'algorithms', 'discrete-math',
  'digital-logic', 'electric-circuits', 'c-programming', 'artificial-intelligence', 'theory-of-computation',
  'software-engineering', 'computer-fundamentals', 'problem-solving', 'mat-101', 'mat-102', 'engineering-math',
  'phy-101', 'phy-102', 'electronic-devices', 'instrumentation-control', 'biology-chemistry',
  'structured-programming-in-c-cse-core', 'data-structures-cse-core', 'algorithms-cse-core',
  'database-management-systems-cse-core', 'oop1-object-oriented-programming-1-cse-core',
  'python-programming-oop2-cse-core', 'electronic-devices-and-circuits-cse-core', 'engineering-mathematics-cse-core',
]);

/** The address of a course's thumbnail, or null when it has none. */
export function thumbSrc(id) {
  return THUMB_IDS.has(id) ? `/thumbs/${encodeURIComponent(id)}.webp` : null;
}

/** A 16:9 thumbnail image for a course, or null. */
export function thumbEl(c, cls = 'cthumb', eager = false) {
  const src = thumbSrc(c?.id);
  if (!src) return null;
  const img = document.createElement('img');
  Object.assign(img, { className: cls, src, alt: '', width: 800, height: 450, loading: eager ? 'eager' : 'lazy', decoding: 'async' });
  img.addEventListener('error', () => img.remove(), { once: true });
  return img;
}

/**
 * One line of a week in the outline:
 *   "Class 3 · Arrays as a data structure: Insertion, deletion…" → a class with its number, name and details
 *   "Live lab test 1: Lists, stacks and queues"                 → a test
 *   "Mega contest 2: …" / "Topic contest: …"                     → a test
 *   anything else                                                 → a plain topic
 */
export function parseOutlineLine(text) {
  const s = String(text ?? '').trim();
  const cls = /^(?:class|ক্লাস)\s*(\d+)\s*[·•:\-–—]\s*([^:]+?)\s*(?::\s*(.*))?$/i.exec(s);
  if (cls) return { kind: 'class', n: Number(cls[1]), title: cls[2].trim(), detail: (cls[3] ?? '').trim() };
  const test = /^((?:live\s+)?(?:lab\s+test|quiz|exam|contest|mega\s+contest|topic\s+contest|sql\s+challenge|live\s+sql\s+challenge|mock\s+\w+)[^:]*?)\s*:\s*(.*)$/i.exec(s);
  if (test) return { kind: 'test', n: null, title: test[1].trim(), detail: test[2].trim() };
  const plain = /^([^:]{2,60}):\s*(.+)$/.exec(s);
  if (plain) return { kind: 'topic', n: null, title: plain[1].trim(), detail: plain[2].trim() };
  return { kind: 'topic', n: null, title: s, detail: '' };
}

/** "Week 1: Foundations · Algorithm analysis" → { label: 'Week 1', title: 'Foundations · Algorithm analysis' }. */
export function splitModuleTitle(title) {
  const s = String(title ?? '').trim();
  const m = /^((?:week|module|unit|part|সপ্তাহ|মডিউল)\s*[\d০-৯]+)\s*[:·\-–—]\s*(.+)$/i.exec(s);
  return m ? { label: m[1].trim(), title: m[2].trim() } : { label: '', title: s };
}
