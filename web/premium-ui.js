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

const fmtNum = (n, lang) => new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-US').format(n);

/**
 * Seats in a batch with a limit: "12 seats left", or "This batch is full". `low` marks the last few seats
 * (5 or fewer, or the last fifth), shown in a warmer colour. No limit (or no data): null.
 */
export function seatsInfo(seats, lang = 'en') {
  if (!seats || !(seats.total > 0)) return null;
  const bn = lang === 'bn';
  if (seats.left <= 0) return { full: true, low: true, text: bn ? 'এই ব্যাচের সিট পূর্ণ' : 'This batch is full' };
  const low = seats.left <= Math.max(5, Math.ceil(seats.total * 0.2));
  return { full: false, low, text: bn ? `${fmtNum(seats.left, lang)}টি সিট বাকি` : `${fmtNum(seats.left, lang)} seat${seats.left === 1 ? '' : 's'} left` };
}

/** "4.6 (23)" and an accessible label, once a course's average is shown; otherwise null. */
export function ratingInfo(r, lang = 'en') {
  if (!r || r.avg == null || !r.count) return null;
  const bn = lang === 'bn';
  const avg = new Intl.NumberFormat(bn ? 'bn-BD' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(r.avg);
  return {
    avg: r.avg, short: avg, count: fmtNum(r.count, lang),
    label: bn ? `৫-এর মধ্যে ${avg}, ${fmtNum(r.count, lang)}টি রেটিং` : `${avg} out of 5, ${fmtNum(r.count, lang)} rating${r.count === 1 ? '' : 's'}`,
  };
}

/** A discount or gift amount: "10%" or "৳200". */
export const moneyText = (m, lang = 'en') => (m?.kind === 'percent' ? `${fmtNum(m.value, lang)}%` : `৳${fmtNum(m?.value ?? 0, lang)}`);

/** Five stars filled to `value` (0–5), drawn with CSS (.stars). Decorative: give the number in text beside it. */
export function starsEl(value, cls = '') {
  const e = document.createElement('span');
  e.className = `stars ${cls}`.trim();
  e.setAttribute('aria-hidden', 'true');
  e.style.setProperty('--r', String(Math.max(0, Math.min(5, Number(value) || 0))));
  e.textContent = '★★★★★';
  return e;
}

/** An element holding trusted, built-in SVG markup (icons from subject-icons.js). */
export function svgEl(tag, cls, markup) {
  const e = document.createElement(tag);
  e.className = cls;
  e.setAttribute('aria-hidden', 'true');
  e.innerHTML = markup;
  return e;
}
