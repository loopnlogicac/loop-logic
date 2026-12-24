// Shared UI pieces for the app pages.
import { el, num, getLang } from './common.js';
import { courseAccess } from './course-access.js';
import { iconKey, iconSvg } from './subject-icons.js';
import { svgEl, ratingInfo, starsEl } from './premium-ui.js';
import { thumbEl } from './course-thumbs.js';

/** Course card. L needs: adaptive, videoOnly, videos; with `L.buy`, a paid course also gets a Buy link under the card. */
export function courseCard(c, L) {
  const acc = courseAccess(c, getLang());
  const rating = ratingInfo(c.rating, getLang());
  const thumb = thumbEl(c, 'cthumb card-thumb');
  const card = el('a', { class: `course-card${thumb ? ' has-thumb' : ''}`, href: `/course.html?id=${encodeURIComponent(c.id)}` },
    thumb,
    el('div', { class: 'top-row' },
      svgEl('span', `course-ico s-${c.subject}`, iconSvg(iconKey(c))),
      el('span', { class: `tag ${c.adaptive ? 'live' : ''}`, text: c.adaptive ? L.adaptive : L.videoOnly })),
    el('h3', { text: c.title }),
    el('p', { text: c.blurb }),
    el('div', { class: 'meta' }, el('span', { class: `access-tag ${acc.paid ? 'paid' : 'free'}`, text: acc.label }),
      rating ? el('span', { class: 'card-rating' }, starsEl(rating.avg, 'small'), el('b', { 'aria-hidden': 'true', text: rating.short }), el('span', { class: 'sr-only', text: rating.label })) : null, el('span', { text: c.code ? `${c.code} · ${c.subjectName}` : c.subjectName }), el('span', { text: `${num(c.videos)} ${L.videos}` }),
      c.adaptive && L.lessonsLabs ? el('span', { text: L.lessonsLabs(num(c.lessons), num(c.labs)) }) : null));
  if (!acc.paid || !L.buy) return card;
  return el('div', { class: 'course-cell' }, card,
    el('div', { class: 'course-cell-actions' },
      c.samples ? el('a', { class: 'btn ghost small', href: `/watch.html?course=${encodeURIComponent(c.id)}`, text: L.samples }) : null,
      el('a', { class: 'btn primary small', href: `/buy.html?course=${encodeURIComponent(c.id)}`, text: acc.price ? `${L.buy} · ${acc.price}` : L.buy })));
}
