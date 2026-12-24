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

/**
 * The free Python course that comes with every other Premium course: { text, value } for the offer line,
 * or, on the Python course itself, { text } saying how to get it free. No offer running: null.
 */
export function bonusInfo(c, lang = 'en') {
  const bn = lang === 'bn';
  if (c?.bonus) return { text: bn ? 'এই কোর্সের সাথে পাইথন কোর্স সম্পূর্ণ ফ্রি!' : 'Python course completely free with this course!', value: c.bonus.price ? (bn ? `আলাদা কিনলে ${c.bonus.price}` : `${c.bonus.price} if bought alone`) : null };
  if (c?.freeWithOthers) return { text: bn ? 'অন্য যেকোনো প্রিমিয়াম কোর্স কিনলে এই কোর্সটা সম্পূর্ণ ফ্রি!' : 'Completely free when you buy any other Premium course!', value: null };
  return null;
}

const GIFT = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="8" width="17" height="4.5" rx="1"/><path d="M5 12.5V20h14v-7.5M12 8v12M12 8C9 8 7 7 7 5.3 7 4 8 3.2 9.2 3.2 11 3.2 12 5.5 12 8zm0 0c3 0 5-1 5-2.7 0-1.3-1-2.1-2.2-2.1C13 3.2 12 5.5 12 8z"/></svg>';
/** The offer line as an element (.bonus in site.css), or null. */
export function bonusEl(c, lang = 'en') {
  const b = bonusInfo(c, lang);
  if (!b) return null;
  const e = document.createElement('div');
  e.className = 'bonus';
  const words = document.createElement('span');
  const main = document.createElement('strong');
  main.textContent = b.text;
  words.append(main);
  if (b.value) { const small = document.createElement('small'); small.textContent = b.value; words.append(small); }
  e.append(svgEl('span', 'bonus-ico', GIFT), words);
  return e;
}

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
