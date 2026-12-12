// Guardian consent page: opened from a one-time link a learner under 18 shares with a parent or guardian.
// The token lives in the URL fragment (never sent to the server in the request line or in Referer).
import { api, getLang, setLang, el, toast } from './common.js';

const T = {
  en: {
    tagline: 'Learn with purpose', title: 'Consent for a learner under 18',
    intro: 'A learner asked you to decide whether Loop & Logic may personalise their lessons. Please read this first.',
    name: 'Your full name', relation: 'You are the learner’s', relations: { mother: 'Mother', father: 'Father', guardian: 'Legal guardian', teacher_on_behalf_of_school: 'Teacher, for the school' },
    agree: 'I am this learner’s parent or guardian (or their teacher acting for the school), and I agree to personalised lessons as described above.',
    give: 'Give consent', given: 'Thank you. Personalised lessons are now on for this learner.', already: 'Consent is already given for this learner.',
    withdraw: 'Withdraw consent', withdrawn: 'Consent withdrawn. Personalisation has stopped.', bad: 'This link is not valid. Ask the learner to create a new one from their profile.',
    note: 'We record your name, relation, the date and the version of this notice. You can come back to this link to withdraw.',
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', title: '১৮ বছরের কম বয়সী শিক্ষার্থীর জন্য সম্মতি',
    intro: 'একজন শিক্ষার্থী জানতে চেয়েছে লুপ অ্যান্ড লজিক তার পাঠ ব্যক্তিগতভাবে সাজাতে পারবে কি না। আগে নিচের কথাগুলো পড়ুন।',
    name: 'আপনার পুরো নাম', relation: 'আপনি শিক্ষার্থীর', relations: { mother: 'মা', father: 'বাবা', guardian: 'আইনগত অভিভাবক', teacher_on_behalf_of_school: 'শিক্ষক, স্কুলের পক্ষে' },
    agree: 'আমি এই শিক্ষার্থীর বাবা-মা বা অভিভাবক (অথবা স্কুলের পক্ষে শিক্ষক), এবং উপরের বর্ণনা অনুযায়ী ব্যক্তিগত পাঠে সম্মতি দিচ্ছি।',
    give: 'সম্মতি দিন', given: 'ধন্যবাদ। এই শিক্ষার্থীর জন্য ব্যক্তিগত পাঠ এখন চালু।', already: 'এই শিক্ষার্থীর জন্য সম্মতি আগেই দেওয়া আছে।',
    withdraw: 'সম্মতি তুলে নিন', withdrawn: 'সম্মতি তুলে নেওয়া হয়েছে। ব্যক্তিগতকরণ বন্ধ।', bad: 'লিংকটি বৈধ নয়। শিক্ষার্থীকে প্রোফাইল থেকে নতুন লিংক বানাতে বলুন।',
    note: 'আমরা আপনার নাম, সম্পর্ক, তারিখ আর এই নোটিশের সংস্করণ রাখি। সম্মতি তুলে নিতে এই লিংকে আবার আসতে পারেন।',
  },
};
const main = document.getElementById('main');
const token = location.hash.slice(1);
const t = () => T[getLang()];

async function load() {
  const L = t();
  document.documentElement.lang = getLang();
  document.querySelector('[data-i18n="tagline"]').textContent = L.tagline;
  let v;
  try { v = await api('POST', '/api/consent/guardian/view', { token, lang: getLang() }); } catch { main.replaceChildren(el('div', { class: 'card' }, el('h1', { text: L.title }), el('p', { class: 'alert', text: L.bad }))); return; }
  const card = el('section', { class: 'card' }, el('h1', { text: L.title }), el('p', { text: L.intro }), el('ul', {}, ...v.notice.map((p) => el('li', { text: p }))), el('p', { class: 'muted small', text: L.note }));
  if (v.alreadyGiven) {
    card.append(el('p', { class: 'small', text: L.already }), el('button', { type: 'button', class: 'btn danger', text: L.withdraw, onclick: async () => { await api('POST', '/api/consent/guardian/withdraw', { token }); toast(L.withdrawn); load(); } }));
  } else {
    const form = el('form', { class: 'stack', novalidate: true },
      el('label', {}, el('span', { text: L.name }), el('input', { name: 'name', required: true, maxlength: 80, autocomplete: 'name' })),
      el('label', {}, el('span', { text: L.relation }), el('select', { name: 'relation', required: true }, ...v.relations.map((r) => el('option', { value: r, text: L.relations[r] ?? r })))),
      el('label', { class: 'toggle' }, el('input', { type: 'checkbox', name: 'agree' }), L.agree),
      el('button', { type: 'submit', class: 'btn', text: L.give }));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = new FormData(form);
      try { await api('POST', '/api/consent/guardian/give', { token, name: f.get('name'), relation: f.get('relation'), agree: f.get('agree') === 'on' }); toast(L.given); load(); } catch (err) { toast(err.message); }
    });
    card.append(form);
  }
  main.replaceChildren(card);
}

document.getElementById('lang').addEventListener('click', () => { setLang(getLang() === 'bn' ? 'en' : 'bn'); load(); });
load();
