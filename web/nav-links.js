// Top-bar menu (pure, so it can be tested without a browser).
// Two groups for everyone: Learn (Tutorials, Video courses, Coding problems, Blog) and Career (Project Lab,
// Virtual Office, Interview prep, Verify a certificate). My learning (the dashboard) is a plain
// link that appears only for a signed-in student, and never when the site has no sign-in at all.
// Premium courses are the gold button beside the menu (see common.js), and Profile lives in
// the account menu.

const GROUPS = [
  {
    id: 'learn-menu', en: 'Learn', bn: 'শেখো',
    items: [
      { id: 'learn', href: '/learn.html', en: 'Tutorials', bn: 'টিউটোরিয়াল', enDesc: 'Written lessons with runnable code and labs', bnDesc: 'চালানো যায় এমন কোড আর ল্যাবসহ লিখিত পাঠ' },
      { id: 'courses', href: '/courses.html', en: 'Video courses', bn: 'ভিডিও কোর্স', enDesc: 'Free Bangla video courses for every semester', bnDesc: 'প্রতিটি সেমিস্টারের ফ্রি বাংলা ভিডিও কোর্স' },
      { id: 'problems', href: '/problems.html', en: 'Coding problems', bn: 'কোডিং প্রবলেম', enDesc: 'Solve, get graded in seconds, join monthly contests', bnDesc: 'সমাধান করো, সেকেন্ডেই ফলাফল পাও, মাসিক কনটেস্টে যোগ দাও' },
      { id: 'blog', href: '/blog.html', en: 'Blog', bn: 'ব্লগ', enDesc: 'Guides, news and study tips', bnDesc: 'গাইড, খবর আর পড়ার টিপস' },
    ],
  },
  {
    id: 'career-menu', en: 'Career', bn: 'ক্যারিয়ার',
    items: [
      { id: 'project-lab', href: '/project-lab.html', en: 'Project Lab', bn: 'প্রজেক্ট ল্যাব', enDesc: 'Build a real project for each subject', bnDesc: 'প্রতিটি বিষয়ে একটা সত্যিকারের প্রজেক্ট বানাও' },
      { id: 'office', href: '/virtual-office.html', en: 'Virtual Office', bn: 'ভার্চুয়াল অফিস', enDesc: 'A day as an intern at a software company', bnDesc: 'সফটওয়্যার কোম্পানিতে ইন্টার্ন হিসেবে একটা দিন' },
      { id: 'interview', href: '/interview.html', en: 'Interview prep', bn: 'ইন্টারভিউ প্রস্তুতি', enDesc: 'ML interview questions and mock tests', bnDesc: 'এমএল ইন্টারভিউয়ের প্রশ্ন আর মক টেস্ট' },
      { id: 'certificates', href: '/certificate.html', en: 'Verify a certificate', bn: 'সার্টিফিকেট যাচাই', enDesc: 'Check a Loop & Logic certificate code', bnDesc: 'লুপ অ্যান্ড লজিকের সার্টিফিকেট কোড যাচাই করো' },
    ],
  },
  { id: 'dashboard', href: '/dashboard.html', en: 'My learning', bn: 'আমার শেখা', signedIn: true },
];

/** The gold button beside the menu: the one way into everything that is paid. */
export const PREMIUM = { id: 'paid', href: '/paid-courses.html', en: 'Premium courses', bn: 'প্রিমিয়াম কোর্স', enShort: 'Premium', bnShort: 'প্রিমিয়াম' };

/**
 * @typedef {{ id: string, href: string, label: string, desc: string }} NavItem
 * @typedef {{ id: string, label: string, href?: string, items?: NavItem[] }} NavEntry
 * @param {{ signedIn: boolean, authMode?: string, lang?: 'en' | 'bn' }} o
 * @returns {NavEntry[]} groups (with items) and plain links (with href), in menu order
 */
export function navLinks({ signedIn, authMode, lang = 'en' }) {
  const canSignIn = authMode !== 'anonymous';
  const bn = lang === 'bn';
  return GROUPS.filter((g) => !g.signedIn || (signedIn && canSignIn)).map((g) => g.items
    ? { id: g.id, label: bn ? g.bn : g.en, items: g.items.map((x) => ({ id: x.id, href: x.href, label: bn ? x.bn : x.en, desc: bn ? x.bnDesc : x.enDesc })) }
    : { id: g.id, label: bn ? g.bn : g.en, href: g.href });
}

/** Which top-level entry to mark for the page id passed to mountNav (a group lights up when one of its pages is open). */
export function activeEntry(entries, pageId) {
  if (!pageId) return '';
  for (const e of entries) if (e.id === pageId || e.items?.some((x) => x.id === pageId)) return e.id;
  return '';
}
