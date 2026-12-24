// Instant answers for greetings, thanks and questions about the site itself, with no model call
// (zero tokens). Only short messages are matched, so a real study question that happens to
// contain one of these words ("what is a certificate authority?") still goes to the AI.

type Lang = 'en' | 'bn';
export interface QuickAnswer { id: string; text: string; links: { title: string; url: string }[] }

const norm = (s: string) => s.toLowerCase().replace(/[!?.,।؟'"“”‘’()]+/g, ' ').replace(/\s+/g, ' ').trim();

interface Rule { id: string; max: number; re: RegExp; en: string; bn: string; links?: { en: string; bn: string; url: string }[] }

const RULES: Rule[] = [
  { id: 'greeting', max: 40, re: /^(hi+|hello+|hey+|hii+|salam|assalamu ?alaikum|assalamualaikum|good (morning|afternoon|evening)|হাই|হ্যালো|হেলো|আসসালামু ?আলাইকুম|সালাম|শুভ (সকাল|সন্ধ্যা|বিকাল))( there| claude| ai| ভাই| আপু)?$/,
    en: 'Hello! Ask me anything about this page or what you are studying: a concept, a line of code, a formula or a practice question.',
    bn: 'হ্যালো! এই পাতা বা তুমি যা পড়ছ তা নিয়ে যেকোনো প্রশ্ন করো: কোনো ধারণা, কোডের একটি লাইন, সূত্র বা অনুশীলনের প্রশ্ন।' },
  { id: 'thanks', max: 40, re: /^(thanks?( a lot| so much)?|thank you( so much| very much)?|thx|ty|ধন্যবাদ|অনেক ধন্যবাদ|থ্যাংকস|থ্যাংক ইউ|জাজাকাল্লাহ)( ভাই| আপু)?$/,
    en: 'You are welcome! Ask again any time.', bn: 'স্বাগতম! যখন ইচ্ছা আবার প্রশ্ন করো।' },
  { id: 'who', max: 50, re: /^(who are you|what are you|are you (a bot|an ai|human|chatgpt)|তুমি কে|আপনি কে|তুমি কী|তুমি কি মানুষ|তুমি কি বট)$/,
    en: 'I am the Loop & Logic AI Teacher. I answer from our reviewed tutorials and notes first and show the sources; when they do not cover a question, I give a general answer and say so.',
    bn: 'আমি লুপ অ্যান্ড লজিকের এআই টিচার। আমি আগে আমাদের পর্যালোচিত টিউটোরিয়াল আর নোট থেকে উত্তর দিই আর উৎস দেখাই; সেগুলোতে না থাকলে সাধারণ উত্তর দিই এবং তা জানিয়ে দিই।' },
  { id: 'help', max: 50, re: /^(help|what can you do|how (do|can) i use (you|this)|তুমি কী (কী )?পারো|কী কী পারো|সাহায্য|হেল্প)$/,
    en: 'Ask a question about this page, or select any text on the page and press "Ask". I can explain step by step, in simpler words or more briefly, in English or Bangla.',
    bn: 'এই পাতা নিয়ে প্রশ্ন করো, অথবা পাতার যেকোনো লেখা সিলেক্ট করে "জিজ্ঞেস করো" চাপো। আমি ধাপে ধাপে, আরও সহজ ভাষায় বা সংক্ষেপে, বাংলা বা ইংরেজিতে বুঝিয়ে দিতে পারি।' },
  { id: 'buy', max: 70, re: /^(how (do|can) i (buy|pay for|purchase|enrol(l)? in) (a |the |this )?(course|premium course)|how to (buy|pay|purchase) (a |the )?course|payment (method|options)|can i pay (with|by) (bkash|nagad|rocket)|কোর্স কীভাবে কিনব|কিভাবে কোর্স কিনব|(বিকাশে|নগদে|রকেটে) (কীভাবে|কিভাবে) পেমেন্ট করব|পেমেন্ট কীভাবে করব)$/,
    en: 'Open the course and press "Enrol". Pay with bKash, Nagad or Rocket to the number shown, then enter the transaction ID (TrxID) and the last 4 digits of your number. An admin checks it, usually within a day, and the course unlocks.',
    bn: 'কোর্সটি খুলে "এনরোল" চাপো। দেখানো নম্বরে বিকাশ, নগদ বা রকেটে পেমেন্ট করো, তারপর ট্রানজ্যাকশন আইডি (TrxID) আর তোমার নম্বরের শেষ ৪ সংখ্যা লেখো। একজন অ্যাডমিন সাধারণত এক দিনের মধ্যে যাচাই করেন, তারপর কোর্স খুলে যায়।',
    links: [{ en: 'Premium courses', bn: 'প্রিমিয়াম কোর্স', url: '/paid-courses.html' }] },
  { id: 'certificate', max: 70, re: /^(how (do|can) i get (a |my )?certificate|do (you|courses) (give|provide) (a )?certificates?|where is my certificate|সার্টিফিকেট (কীভাবে|কিভাবে) পাব|সার্টিফিকেট দেওয়া হয়|আমার সার্টিফিকেট কোথায়)$/,
    en: 'Sign in and watch every video of a course; then the course page shows a "Get certificate" button. Some live courses give certificates after the final assessment. Your certificates are on your profile.',
    bn: 'সাইন ইন করে একটি কোর্সের সব ভিডিও দেখো; তারপর কোর্স পেজে "সার্টিফিকেট নাও" বোতাম আসবে। কিছু লাইভ কোর্সে শেষ মূল্যায়নের পর সার্টিফিকেট দেওয়া হয়। তোমার সার্টিফিকেটগুলো প্রোফাইলে থাকে।',
    links: [{ en: 'Your profile', bn: 'তোমার প্রোফাইল', url: '/profile.html' }] },
];

/** An instant answer for short greetings and site questions, or null to ask the AI. */
export function quickAnswer(question: string, lang: Lang): QuickAnswer | null {
  const q = norm(question);
  if (!q) return null;
  for (const r of RULES) {
    if (q.length <= r.max && r.re.test(q)) {
      return { id: r.id, text: lang === 'bn' ? r.bn : r.en, links: (r.links ?? []).map((l) => ({ title: lang === 'bn' ? l.bn : l.en, url: l.url })) };
    }
  }
  return null;
}
