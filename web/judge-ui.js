// Shared bits for the coding problems, leaderboard and contest pages.
import { api, getLang, el, num, toast, currentUser, showSignIn } from './common.js';

export const LEVELS = {
  en: { cc2: 'Level 2 · Builder', cc3: 'Level 3 · Solver', cc4: 'Level 4 · Olympian', open: 'Open' },
  bn: { cc2: 'লেভেল ২ · বিল্ডার', cc3: 'লেভেল ৩ · সলভার', cc4: 'লেভেল ৪ · অলিম্পিয়ান', open: 'ওপেন' },
};
export const DIFF = { en: { easy: 'Easy', medium: 'Medium', hard: 'Hard' }, bn: { easy: 'সহজ', medium: 'মাঝারি', hard: 'কঠিন' } };
export const LANGS = [['cpp', 'C++'], ['c', 'C'], ['python', 'Python 3'], ['java', 'Java']];

/** Statement text: **bold**, `code` and *italic* become elements; everything else stays plain text (never HTML). */
export function rich(text) {
  const out = [];
  const re = /\*\*([^*]+)\*\*|`([^`]+)`|\*([^*]+)\*/g;
  let last = 0, m;
  const s = String(text ?? '');
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    out.push(m[1] !== undefined ? el('strong', { text: m[1] }) : m[2] !== undefined ? el('code', { text: m[2] }) : el('em', { text: m[3] }));
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

/** The input a program reads for some cases: T, then each case. */
export const caseFile = (cases) => `${cases.length}\n${cases.map((c) => `${c.in}\n`).join('')}`;
export const answerFile = (cases) => cases.map((c) => `${c.out}\n`).join('');

/** "Sat 14 Dec, 8:00 pm" in Dhaka time. */
export function when(iso, lang = getLang()) {
  return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dhaka' }).format(new Date(iso));
}
/** "2 h 05 min" / "3 days" until (or since) a time. */
export function span(ms, lang = getLang()) {
  const bn = lang === 'bn';
  const m = Math.max(0, Math.round(ms / 60_000));
  if (m >= 2 * 1440) return bn ? `${num(Math.floor(m / 1440))} দিন` : `${Math.floor(m / 1440)} days`;
  const h = Math.floor(m / 60), mm = m % 60;
  return bn ? (h ? `${num(h)} ঘণ্টা ${num(mm)} মিনিট` : `${num(mm)} মিনিট`) : (h ? `${h} h ${String(mm).padStart(2, '0')} min` : `${mm} min`);
}

const H = {
  en: {
    h: 'Your public name', none: 'Choose a public name to appear on the leaderboard and to join contests.', note: 'Only this name is shown, never your email. Do not use your full real name or a phone number.',
    label: 'Public name', ph: 'e.g. rafi_codes', save: 'Save', saved: 'Saved.', hide: 'Hide me from the leaderboard', signIn: 'Sign in to choose a public name', change: 'Change',
  },
  bn: {
    h: 'তোমার পাবলিক নাম', none: 'লিডারবোর্ডে থাকতে আর কনটেস্টে যোগ দিতে একটা পাবলিক নাম বেছে নাও।', note: 'শুধু এই নামটাই দেখাবে, তোমার ইমেইল কখনো না। পুরো আসল নাম বা ফোন নম্বর দিও না।',
    label: 'পাবলিক নাম', ph: 'যেমন: rafi_codes', save: 'সেভ করো', saved: 'সেভ হয়েছে।', hide: 'লিডারবোর্ডে আমাকে দেখিও না', signIn: 'পাবলিক নাম বাছতে সাইন ইন করো', change: 'বদলাও',
  },
};
/** Shows the student's public name with a form to choose or change it. `me` is { handle, hidden, points, solved }. */
export function handleBox(me, onSaved) {
  const L = H[getLang()];
  const box = el('section', { class: 'jd-card jd-handle', 'aria-labelledby': 'jd-handle-h' });
  const draw = (m, editing = false) => {
    if (!currentUser()) { box.replaceChildren(el('h2', { id: 'jd-handle-h', text: L.h }), el('p', { class: 'muted small', text: L.none }), el('button', { type: 'button', class: 'btn secondary small', text: L.signIn, onclick: () => showSignIn() })); return; }
    if (m?.handle && !editing) {
      box.replaceChildren(...[el('h2', { id: 'jd-handle-h', text: L.h }),
        el('div', { class: 'jd-handle-row' }, el('strong', { class: 'jd-handle-name', text: m.handle }), el('button', { type: 'button', class: 'linkish small', text: L.change, onclick: () => draw(m, true) })),
        m.hidden ? el('p', { class: 'muted small', text: L.hide }) : null].filter(Boolean));
      return;
    }
    const input = el('input', { type: 'text', id: 'jd-handle-in', maxlength: '20', autocomplete: 'off', spellcheck: 'false', placeholder: L.ph, value: m?.handle ?? '' });
    const hide = el('input', { type: 'checkbox', checked: m?.hidden || null });
    const btn = el('button', { type: 'submit', class: 'btn primary small', text: L.save });
    const form = el('form', { class: 'jd-handle-form' },
      el('label', { for: 'jd-handle-in', text: L.label }), el('div', { class: 'jd-row' }, input, btn),
      el('label', { class: 'jd-check' }, hide, el('span', { text: L.hide })));
    form.onsubmit = async (e) => {
      e.preventDefault(); btn.disabled = true;
      try { const next = await api('POST', '/api/judge/handle', { handle: input.value, hidden: hide.checked }); toast(L.saved); draw(next); onSaved?.(next); }
      catch (err) { toast(err.message); btn.disabled = false; }
    };
    box.replaceChildren(el('h2', { id: 'jd-handle-h', text: L.h }), el('p', { class: 'muted small', text: m?.handle ? L.note : `${L.none} ${L.note}` }), form);
  };
  draw(me);
  return box;
}

/** The starter code for a language: the problem's own, or a template that reads T. */
export function starterFor(p, lang) {
  if (p.starter?.[lang]) return p.starter[lang];
  const note = getLang() === 'bn' ? 'একটা টেস্ট কেস পড়ো, তারপর তার উত্তর এক লাইনে প্রিন্ট করো' : 'read one test case, then print its answer on one line';
  return {
    python: `t = int(input())\nfor _ in range(t):\n    # ${note}\n    pass\n`,
    cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    int t;\n    cin >> t;\n    while (t--) {\n        // ${note}\n    }\n    return 0;\n}\n`,
    c: `#include <stdio.h>\n\nint main(void) {\n    int t;\n    scanf("%d", &t);\n    while (t--) {\n        /* ${note} */\n    }\n    return 0;\n}\n`,
    java: `import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    public static void main(String[] args) throws IOException {\n        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));\n        int t = Integer.parseInt(in.readLine().trim());\n        StringBuilder out = new StringBuilder();\n        while (t-- > 0) {\n            // ${note}\n        }\n        System.out.print(out);\n    }\n}\n`,
  }[lang];
}
