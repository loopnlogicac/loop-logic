// A certificate of completion, and the public page to check one (/certificate.html?code=LL-XXXX-XXXX).
// The page shows the name, course, date and status only. "Print or save as PDF" uses the browser.
import { api, getLang, applyI18n, mountNav, el, errorBox, toast } from './common.js';

const T = {
  en: {
    tagline: 'Learn with purpose', foot: 'Loop & Logic · certificates can be checked by anyone with their code',
    checkH: 'Check a certificate', checkP: 'Type the code printed on the certificate (it looks like LL-7K3M-9QX2).', code: 'Certificate code', check: 'Check',
    of: 'Certificate of completion', certifies: 'This certifies that', completed: 'has completed the course', on: 'Issued on',
    codeL: 'Certificate code', verifyAt: 'Check it at', valid: 'Valid certificate', revoked: 'This certificate has been revoked', revokedOn: 'Revoked on',
    print: 'Print or save as PDF', copy: 'Copy link', copied: 'Link copied.', signature: 'Loop & Logic team', notFound: 'Certificate not found',
    issuer: 'Issued by Loop & Logic, Dhaka, Bangladesh',
  },
  bn: {
    tagline: 'উদ্দেশ্য নিয়ে শেখা', foot: 'লুপ অ্যান্ড লজিক · কোড দিয়ে যে কেউ সার্টিফিকেট যাচাই করতে পারে',
    checkH: 'সার্টিফিকেট যাচাই করো', checkP: 'সার্টিফিকেটে ছাপা কোডটি লেখো (যেমন LL-7K3M-9QX2)।', code: 'সার্টিফিকেট কোড', check: 'যাচাই করো',
    of: 'কোর্স সমাপ্তির সার্টিফিকেট', certifies: 'এই মর্মে প্রত্যয়ন করা হচ্ছে যে', completed: 'নিচের কোর্সটি সম্পন্ন করেছেন', on: 'প্রদানের তারিখ',
    codeL: 'সার্টিফিকেট কোড', verifyAt: 'যাচাই করো এখানে', valid: 'বৈধ সার্টিফিকেট', revoked: 'এই সার্টিফিকেট বাতিল করা হয়েছে', revokedOn: 'বাতিলের তারিখ',
    print: 'প্রিন্ট বা PDF হিসেবে সেভ', copy: 'লিংক কপি', copied: 'লিংক কপি হয়েছে।', signature: 'লুপ অ্যান্ড লজিক টিম', notFound: 'সার্টিফিকেট পাওয়া যায়নি',
    issuer: 'প্রদানকারী: লুপ অ্যান্ড লজিক, ঢাকা, বাংলাদেশ',
  },
};
const t = () => T[getLang()];
const main = document.getElementById('main');
const date = (iso) => new Date(iso).toLocaleDateString(getLang() === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

function checkForm(value = '', message = null) {
  const L = t();
  const input = el('input', { type: 'text', id: 'code', value, placeholder: 'LL-XXXX-XXXX', autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'code-help' });
  const form = el('form', { class: 'cert-check' },
    el('label', { for: 'code', text: L.code }), el('div', { class: 'cert-check-row' }, input, el('button', { class: 'btn primary', type: 'submit', text: L.check })));
  form.onsubmit = (e) => { e.preventDefault(); const c = input.value.trim().toUpperCase(); if (c) { history.replaceState(null, '', `?code=${encodeURIComponent(c)}`); load(); } };
  return el('section', { class: 'card cert-check-card' }, el('h1', { text: L.checkH }), el('p', { id: 'code-help', class: 'muted', text: L.checkP }), message ? el('p', { class: 'cert-error', role: 'alert', text: message }) : null, form);
}

function certificate(c) {
  const L = t();
  const url = `${location.origin}/certificate.html?code=${encodeURIComponent(c.code)}`;
  const revoked = c.status === 'revoked';
  const status = el('p', { class: `cert-status ${revoked ? 'bad' : 'ok'}`, role: 'status' }, revoked ? `✕ ${L.revoked}${c.revokedAt ? ` · ${L.revokedOn} ${date(c.revokedAt)}` : ''}` : `✓ ${L.valid}`);
  const copy = el('button', { class: 'btn secondary', type: 'button', text: L.copy, onclick: async () => { try { await navigator.clipboard.writeText(url); toast(L.copied); } catch { toast(url); } } });
  return [
    status,
    el('article', { class: `cert${revoked ? ' revoked' : ''}`, 'aria-label': L.of },
      el('div', { class: 'cert-inner' },
        el('div', { class: 'cert-brand' }, el('span', { class: 'mark', 'aria-hidden': 'true', text: '∿' }), el('strong', { text: 'Loop & Logic' })),
        el('p', { class: 'cert-kicker', text: L.of }),
        el('p', { class: 'cert-small', text: L.certifies }),
        el('h1', { class: 'cert-name', text: c.name }),
        el('p', { class: 'cert-small', text: L.completed }),
        el('h2', { class: 'cert-course', text: c.course }),
        c.note ? el('p', { class: 'cert-note', text: c.note }) : null,
        el('div', { class: 'cert-foot' },
          el('div', {}, el('span', { class: 'cert-label', text: L.on }), el('strong', { text: date(c.issuedAt) })),
          el('div', { class: 'cert-sign' }, el('span', { class: 'cert-line' }), el('span', { text: L.signature })),
          el('div', {}, el('span', { class: 'cert-label', text: L.codeL }), el('strong', { class: 'cert-code', text: c.code }))),
        el('p', { class: 'cert-verify' }, `${L.verifyAt} `, el('span', { text: url.replace(/^https?:\/\//, '') })),
        el('p', { class: 'cert-issuer', text: L.issuer }))),
    el('div', { class: 'cert-actions no-print' }, revoked ? null : el('button', { class: 'btn primary', type: 'button', text: L.print, onclick: () => print() }), copy),
  ];
}

async function load() {
  const code = new URLSearchParams(location.search).get('code');
  if (!code) { main.replaceChildren(checkForm()); return; }
  try {
    const c = await api('GET', `/api/certificates/verify/${encodeURIComponent(code)}?lang=${getLang()}`);
    document.title = `${c.name} · ${c.course} · Loop & Logic`;
    main.replaceChildren(...certificate(c));
  } catch (e) {
    if (e.status === 404) main.replaceChildren(checkForm(code, e.message));
    else errorBox(main, e.message, load);
  }
}

mountNav('certificates', load);
applyI18n(t());
load();
