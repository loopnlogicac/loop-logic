// Shared bits for showing Premium courses (Premium page, course page, home page). Pure except svgEl.

/** Premium page sections, in page order. */
export const GROUP_ORDER = ['cse', 'career', 'juniors', 'research', 'other'];

/** A course's section; anything unknown goes to "other". */
export const groupOf = (c) => (GROUP_ORDER.includes(c?.group) ? c.group : 'other');

/** "15 Jan" (or "15 Jan 2028" outside this year); Bangla digits and month names in Bangla. */
export function fmtDay(iso, lang = 'en', now = new Date()) {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  const opts = { day: 'numeric', month: 'short', timeZone: 'UTC', ...(d.getUTCFullYear() !== now.getUTCFullYear() ? { year: 'numeric' } : {}) };
  return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', opts).format(d);
}

/**
 * The quiet label beside a crossed-out regular price. No "Save 38%" countdown-style badge: a launch price is
 * called a launch price, with its end date when the admin set one (the catalog drops dates that have passed).
 */
export function launchLabel(c, lang = 'en', now = new Date()) {
  if (!c?.listPrice) return null;
  if (c.offerEnds) return lang === 'bn' ? `${fmtDay(c.offerEnds, lang, now)} পর্যন্ত লঞ্চ মূল্য` : `Launch price until ${fmtDay(c.offerEnds, lang, now)}`;
  return lang === 'bn' ? 'লঞ্চ মূল্য' : 'Launch price';
}

/** "Starts 15 Jan · Fri & Sat, 8 pm", or whichever half is set, or null. */
export function batchLine(c, lang = 'en', now = new Date()) {
  const parts = [c?.batchStart ? (lang === 'bn' ? `শুরু ${fmtDay(c.batchStart, lang, now)}` : `Starts ${fmtDay(c.batchStart, lang, now)}`) : null, c?.batchDays || null].filter(Boolean);
  return parts.length ? parts.join(' · ') : null;
}

/** An element holding trusted, built-in SVG markup (icons from subject-icons.js). */
export function svgEl(tag, cls, markup) {
  const e = document.createElement(tag);
  e.className = cls;
  e.setAttribute('aria-hidden', 'true');
  e.innerHTML = markup;
  return e;
}
