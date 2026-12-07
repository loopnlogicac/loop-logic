// "What students say" on a course page: the rating summary, the student's own review (write,
// change or delete it), and other students' reviews, newest first. Only students of the course
// can write one (the server checks); everyone can read them.
import { api, getLang, el, num, ago, toast, currentUser, showSignIn } from './common.js';
import { ratingInfo, starsEl } from './premium-ui.js';

const T = {
  en: {
    h: 'What students say', none: 'No reviews yet.', ratings: (n) => `${n} rating${n === '1' ? '' : 's'}`,
    early: (n, min) => `${n} rating${n === '1' ? '' : 's'} so far. The average shows once ${min} students have rated.`,
    write: 'Rate this course', yours: 'Your review', edit: 'Change', del: 'Delete', delAsk: 'Delete your review?',
    stars: 'Your rating', star: (n) => `${n} star${n === 1 ? '' : 's'}`, name: 'Name to show', about: 'About you (optional)', aboutPh: 'e.g. DIU CSE, 2nd year',
    text: 'Your review (optional)', textPh: 'What helped you? What could be better?', post: 'Post review', save: 'Save', cancel: 'Cancel',
    note: 'Shown with your name. No links. You can change or delete it any time.',
    signIn: 'Sign in to rate this course', buy: 'Students of this course can review it after they join.',
    watch: (need, w) => `Watch ${need} videos to rate this course (${w} watched so far).`,
    hidden: 'An admin hid the words of your review. Your stars still count.',
    verified: 'Enrolled student', edited: 'edited', more: 'Show more reviews', thanks: 'Thank you! Your review is posted.', saved: 'Review saved.', deleted: 'Review deleted.',
  },
  bn: {
    h: 'শিক্ষার্থীরা যা বলছে', none: 'এখনো কোনো রিভিউ নেই।', ratings: (n) => `${n}টি রেটিং`,
    early: (n, min) => `এখন পর্যন্ত ${n}টি রেটিং। ${min} জন রেটিং দিলে গড় দেখানো হবে।`,
    write: 'কোর্সটি রেট করো', yours: 'তোমার রিভিউ', edit: 'বদলাও', del: 'মুছে ফেলো', delAsk: 'তোমার রিভিউ মুছে ফেলবে?',
    stars: 'তোমার রেটিং', star: (n) => `${n} স্টার`, name: 'যে নাম দেখাবে', about: 'তোমার পরিচয় (ঐচ্ছিক)', aboutPh: 'যেমন: DIU CSE, ২য় বর্ষ',
    text: 'তোমার রিভিউ (ঐচ্ছিক)', textPh: 'কোনটা কাজে লেগেছে? কোনটা আরও ভালো হতে পারত?', post: 'রিভিউ দাও', save: 'সেভ করো', cancel: 'বাতিল',
    note: 'তোমার নামসহ দেখাবে। লিংক দেওয়া যাবে না। যেকোনো সময় বদলাতে বা মুছতে পারবে।',
    signIn: 'কোর্সটি রেট করতে সাইন ইন করো', buy: 'এই কোর্সের শিক্ষার্থীরা ভর্তি হওয়ার পর রিভিউ দিতে পারে।',
    watch: (need, w) => `রেট করতে ${need}টি ভিডিও দেখো (এখন পর্যন্ত ${w}টি দেখা হয়েছে)।`,
    hidden: 'একজন অ্যাডমিন তোমার রিভিউয়ের লেখা লুকিয়েছেন। তোমার স্টার এখনো গণনায় আছে।',
    verified: 'ভর্তি হওয়া শিক্ষার্থী', edited: 'সম্পাদিত', more: 'আরও রিভিউ দেখো', thanks: 'ধন্যবাদ! তোমার রিভিউ প্রকাশ হয়েছে।', saved: 'রিভিউ সেভ হয়েছে।', deleted: 'রিভিউ মুছে ফেলা হয়েছে।',
  },
};

const enc = encodeURIComponent;

function summaryBox(s, minShown, L) {
  const r = ratingInfo(s, getLang());
  if (!s.count) return el('p', { class: 'muted', text: L.none });
  if (!r) return el('p', { class: 'muted', text: L.early(num(s.count), num(minShown)) });
  return el('div', { class: 'rv-summary' },
    el('div', { class: 'rv-big' }, el('strong', { text: r.short }), starsEl(r.avg, 'big'), el('span', { class: 'muted small', text: L.ratings(r.count) }), el('span', { class: 'sr-only', text: r.label })),
    el('div', { class: 'rv-bars', 'aria-hidden': 'true' }, ...[5, 4, 3, 2, 1].map((n) => {
      const c = s.dist[n - 1] ?? 0;
      return el('div', { class: 'rv-bar' }, el('span', { text: `${num(n)}★` }), el('i', {}, el('b', { style: `width:${s.count ? Math.round((c / s.count) * 100) : 0}%` })), el('span', { class: 'muted', text: num(c) }));
    })));
}

function reviewItem(r, L) {
  return el('article', { class: 'rv-item' },
    el('div', { class: 'rv-who' },
      el('span', { class: 'rv-avatar', 'aria-hidden': 'true', text: (r.name.match(/\p{L}/u)?.[0] ?? '•').toUpperCase() }),
      el('div', {}, el('strong', { text: r.name }), r.about || r.verified ? el('span', { class: 'muted small', text: [r.about, r.verified ? L.verified : null].filter(Boolean).join(' · ') }) : null)),
    el('div', { class: 'rv-meta' }, starsEl(r.stars), el('span', { class: 'sr-only', text: L.star(r.stars) }), el('span', { class: 'muted small', text: `${ago(r.at)}${r.edited ? ` · ${L.edited}` : ''}` })),
    r.text ? el('p', { class: 'rv-text', text: r.text }) : null);
}

/** The star picker plus name, about and words. Calls onDone with the server's new view. */
function form(courseId, mine, L, onDone, onCancel) {
  let stars = mine?.stars ?? 0;
  const labels = [];
  const paint = () => labels.forEach((lab, i) => lab.classList.toggle('on', i < stars));
  const picker = el('fieldset', { class: 'rv-pick' }, el('legend', { text: L.stars }),
    ...[1, 2, 3, 4, 5].map((n) => {
      const lab = el('label', { title: L.star(n) },
        el('input', { type: 'radio', name: `rv-stars-${courseId}`, value: String(n), checked: n === stars || null, onchange: () => { stars = n; paint(); } }),
        el('span', { 'aria-hidden': 'true', text: '★' }), el('span', { class: 'sr-only', text: L.star(n) }));
      labels.push(lab);
      return lab;
    }));
  paint();
  const name = el('input', { type: 'text', id: 'rv-name', maxlength: '40', required: true, autocomplete: 'name', value: mine?.name ?? currentUser()?.name ?? '' });
  const about = el('input', { type: 'text', id: 'rv-about', maxlength: '50', placeholder: L.aboutPh, value: mine?.about ?? '' });
  const text = el('textarea', { id: 'rv-text', rows: '4', maxlength: '600', placeholder: L.textPh });
  text.value = mine?.text ?? '';
  const send = el('button', { type: 'submit', class: 'btn primary', text: mine ? L.save : L.post });
  const f = el('form', { class: 'rv-form' },
    picker,
    el('div', { class: 'rv-row' }, el('label', { for: 'rv-name' }, L.name, name), el('label', { for: 'rv-about' }, L.about, about)),
    el('label', { for: 'rv-text' }, L.text, text),
    el('p', { class: 'muted small', style: 'margin:0', text: L.note }),
    el('div', { class: 'rv-actions' }, send, onCancel ? el('button', { type: 'button', class: 'btn ghost', text: L.cancel, onclick: onCancel }) : null));
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!stars) { toast(getLang() === 'bn' ? '১ থেকে ৫ স্টারের মধ্যে বেছে নাও।' : 'Choose from 1 to 5 stars.'); labels[0]?.querySelector('input')?.focus(); return; }
    send.disabled = true;
    try { const v = await api('PUT', `/api/courses/${enc(courseId)}/reviews/mine`, { stars, name: name.value, about: about.value, text: text.value }); toast(mine ? L.saved : L.thanks); onDone(v); }
    catch (err) { toast(err.message); send.disabled = false; }
  };
  return f;
}

/** The whole section; it loads itself. `onSummary` gets the rating summary (for the course header). */
export function reviewsSection(courseId, onSummary) {
  const L = T[getLang()];
  const box = el('section', { class: 'card reviews', id: 'reviews', 'aria-labelledby': 'rv-h' }, el('h2', { id: 'rv-h', text: L.h }), el('div', { class: 'skeleton' }));
  let page = 0;
  let shown = [];
  let editing = false;
  const draw = (v) => {
    onSummary?.(v.summary);
    const mineBox = (() => {
      if (v.mine && !editing) {
        return el('div', { class: 'rv-mine' },
          el('div', { class: 'rv-mine-head' }, el('h3', { text: L.yours }),
            el('button', { type: 'button', class: 'linkish small', text: L.edit, onclick: () => { editing = true; draw(v); } }),
            el('button', { type: 'button', class: 'linkish small', text: L.del, onclick: async () => {
              if (!confirm(L.delAsk)) return;
              try { const nv = await api('DELETE', `/api/courses/${enc(courseId)}/reviews/mine`); toast(L.deleted); reset(nv); } catch (err) { toast(err.message); }
            } })),
          v.mine.hidden ? el('p', { class: 'rv-hidden', text: L.hidden }) : null,
          reviewItem(v.mine, L));
      }
      if (v.mine || v.can.ok) {
        return el('div', { class: 'rv-mine' }, el('h3', { text: v.mine ? L.yours : L.write }),
          form(courseId, v.mine, L, (nv) => { editing = false; reset(nv); }, v.mine ? () => { editing = false; draw(v); } : null));
      }
      if (v.can.reason === 'signin') return el('button', { type: 'button', class: 'btn secondary small', text: L.signIn, onclick: () => showSignIn() });
      if (v.can.reason === 'watch') return el('p', { class: 'muted small', text: L.watch(num(v.can.need), num(v.can.watched)) });
      return v.summary.count ? null : el('p', { class: 'muted small', text: L.buy });
    })();
    const list = shown.filter((r) => r.id !== v.mine?.id);
    box.replaceChildren(...[
      el('h2', { id: 'rv-h', text: L.h }),
      summaryBox(v.summary, v.minShown, L),
      mineBox,
      list.length ? el('div', { class: 'rv-list' }, ...list.map((r) => reviewItem(r, L))) : null,
      v.more ? el('button', { type: 'button', class: 'btn ghost small', text: L.more, onclick: async (e) => {
        e.currentTarget.disabled = true;
        try { const nv = await api('GET', `/api/courses/${enc(courseId)}/reviews?page=${++page}`); shown = [...shown, ...nv.reviews]; draw(nv); } catch (err) { toast(err.message); }
      } }) : null].filter(Boolean));
  };
  const reset = (v) => { page = 0; shown = v.reviews; draw(v); };
  api('GET', `/api/courses/${enc(courseId)}/reviews`).then(reset).catch(() => box.remove());
  return box;
}
