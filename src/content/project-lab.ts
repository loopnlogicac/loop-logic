// Project Lab: scripted internship projects. The intern works in a pretend
// software company, reads role-based messages (team lead, colleagues, product
// manager) and uses an AI assistant. Some messages are incomplete or conflict,
// and the AI's answers carry planted mistakes. Every trap is written down here,
// so the server can grade fairly and explain it in the debrief.
// Names and companies are fictional.

export type Bi = { en: string; bn: string };
export type Skill = 'clarify' | 'conflict' | 'verify' | 'quality' | 'communicate';
export type RoleId = 'farhana' | 'tanvir' | 'mitu' | 'imran' | 'ai';

export interface Msg { from: RoleId; at: string; text: Bi; code?: string; codeLang?: 'python' | 'sql' | 'c' | 'java' | 'javascript' }
export interface Option {
  id: string;
  text: Bi;
  /** choose steps: points per skill (2 = best practice, 1 = partly, 0 = poor). */
  score?: Partial<Record<Skill, number>>;
  /** multi steps: whether this option should be selected. */
  correct?: boolean;
  feedback: Bi;
  /** What happens next in the chat because of this choice (choose steps). */
  replies?: Msg[];
}
export interface Step {
  id: string;
  kind: 'choose' | 'multi';
  title: Bi;
  /** Messages that arrive when the step opens. */
  messages: Msg[];
  /** For AI steps: what the intern asked the assistant (shown in the AI panel). */
  aiAsk?: Bi;
  prompt: Bi;
  options: Option[];
  skills: Skill[];
  /** Messages after a multi step is answered, whatever was picked. */
  after?: Msg[];
  /** Debrief: what the trap was, and the habit it trains. */
  trap: { kind: 'incomplete' | 'conflict' | 'ai' | 'quality' | 'update'; text: Bi };
  lesson: Bi;
}
export interface Project {
  id: string;
  free: boolean;
  track: Bi;
  title: Bi;
  role: Bi;
  company: string;
  minutes: number;
  summary: Bi;
  team: RoleId[];
  steps: Step[];
}

const b = (en: string, bn: string): Bi => ({ en, bn });

export const SKILLS: Record<Skill, { title: Bi; blurb: Bi }> = {
  clarify: { title: b('Clarifying requirements', 'চাহিদা পরিষ্কার করা'), blurb: b('Spotting what a request leaves out and asking specific questions before building.', 'কাজের অনুরোধে কী বাদ পড়েছে তা ধরা, আর কাজ শুরুর আগে নির্দিষ্ট প্রশ্ন করা।') },
  conflict: { title: b('Handling conflicting input', 'পরস্পরবিরোধী কথা সামলানো'), blurb: b('Bringing the right people together and getting one written decision.', 'সঠিক মানুষদের এক জায়গায় এনে একটা লিখিত সিদ্ধান্ত নেওয়া।') },
  verify: { title: b('Checking AI output', 'এআই-এর কাজ যাচাই'), blurb: b('Reviewing AI suggestions line by line instead of trusting them.', 'এআই-এর পরামর্শ চোখ বুজে না মেনে লাইন ধরে ধরে যাচাই করা।') },
  quality: { title: b('Quality and testing', 'মান ও টেস্টিং'), blurb: b('Testing edge cases and checking results against an independent source.', 'এজ কেস টেস্ট করা আর ফলাফল আলাদা একটা উৎসের সঙ্গে মিলিয়ে দেখা।') },
  communicate: { title: b('Professional updates', 'পেশাদার আপডেট'), blurb: b('Short, specific updates that state decisions, evidence and open questions.', 'ছোট, নির্দিষ্ট আপডেট, যেখানে সিদ্ধান্ত, প্রমাণ আর খোলা প্রশ্ন স্পষ্ট থাকে।') },
};

export const ROLES: Record<RoleId, { name: string; title: Bi; kind: 'supervisor' | 'colleague' | 'manager' | 'ai'; initials: string }> = {
  farhana: { name: 'Farhana Rahman', title: b('Team lead (your supervisor)', 'টিম লিড (তোমার সুপারভাইজার)'), kind: 'supervisor', initials: 'FR' },
  tanvir: { name: 'Tanvir Hasan', title: b('Senior developer', 'সিনিয়র ডেভেলপার'), kind: 'colleague', initials: 'TH' },
  mitu: { name: 'Mitu Akter', title: b('QA engineer and data analyst', 'কিউএ ইঞ্জিনিয়ার ও ডেটা অ্যানালিস্ট'), kind: 'colleague', initials: 'MA' },
  imran: { name: 'Imran Chowdhury', title: b('Product manager', 'প্রোডাক্ট ম্যানেজার'), kind: 'manager', initials: 'IC' },
  ai: { name: 'Office AI', title: b('AI assistant · can be wrong', 'এআই সহকারী · ভুল করতে পারে'), kind: 'ai', initials: 'AI' },
};

// ─────────────────────────────────────────────────────────────────────────────
// Project 1: SQL, a monthly revenue report for an online shop.
// ─────────────────────────────────────────────────────────────────────────────
const revenue: Project = {
  id: 'sales-report',
  free: true,
  track: b('Database · SQL', 'ডেটাবেস · SQL'),
  title: b('The monthly revenue report', 'মাসিক আয়ের রিপোর্ট'),
  role: b('Data intern', 'ডেটা ইন্টার্ন'),
  company: 'Nodi Labs',
  minutes: 18,
  summary: b(
    'Build the revenue-per-month query for an online shop’s dashboard. “Revenue” means different things to product and finance, the AI’s query double-counts, and your lead’s feedback is just “numbers look off”.',
    'একটা অনলাইন দোকানের ড্যাশবোর্ডের জন্য মাসভিত্তিক আয়ের কোয়েরি বানাও। প্রোডাক্ট আর ফিন্যান্সের কাছে “আয়” মানে আলাদা, এআই-এর কোয়েরি দুবার গোনে, আর লিডের ফিডব্যাক শুধু “সংখ্যাগুলো ঠিক লাগছে না”।'),
  team: ['imran', 'mitu', 'farhana', 'ai'],
  steps: [
    {
      id: 'ask', kind: 'choose', skills: ['clarify'],
      title: b('“Revenue per month”', '“মাসভিত্তিক আয়”'),
      messages: [
        { from: 'imran', at: '09:10', text: b('Hi! For the shop dashboard I need total revenue per month for 2026. Tables: `orders`, `order_items`, `payments`. Thanks!', 'হাই! দোকানের ড্যাশবোর্ডের জন্য ২০২৬-এর মাসভিত্তিক মোট আয় লাগবে। টেবিল: `orders`, `order_items`, `payments`। ধন্যবাদ!') },
      ],
      prompt: b('What do you reply?', 'কী উত্তর দেবে?'),
      options: [
        { id: 'go', text: b('“On it!” and start writing the query.', '“করছি!” বলে কোয়েরি লেখা শুরু করো।'), score: { clarify: 0 },
          feedback: b('“Revenue” hides several decisions: cancelled and refunded orders, gross or after discount, and which timezone decides the month.', '“আয়” কথাটার ভেতরে কয়েকটা সিদ্ধান্ত লুকিয়ে আছে: বাতিল আর রিফান্ড হওয়া অর্ডার, ডিসকাউন্টের আগে না পরে, আর কোন টাইমজোনে মাস ধরা হবে।'),
          replies: [{ from: 'imran', at: '12:30', text: b('Oh, and exclude cancelled orders, use qty × unit price, and Dhaka time. Sorry, should have said.', 'আর হ্যাঁ, বাতিল অর্ডার বাদ, qty × unit price ধরবে, আর ঢাকার সময়। দুঃখিত, আগেই বলা উচিত ছিল।') }] },
        { id: 'specific', text: b('Ask: include cancelled or refunded orders? Revenue = qty × unit price, or after discounts? Months in Dhaka time or UTC?', 'জিজ্ঞেস করো: বাতিল বা রিফান্ড হওয়া অর্ডার থাকবে? আয় = qty × unit price, নাকি ডিসকাউন্টের পরে? মাস ঢাকার সময়ে না UTC-তে?'), score: { clarify: 2 },
          feedback: b('Three precise questions that each change the numbers.', 'তিনটা নির্দিষ্ট প্রশ্ন, যার প্রতিটা সংখ্যা বদলে দেয়।'),
          replies: [{ from: 'imran', at: '09:25', text: b('Exclude cancelled. Revenue = qty × unit price. Use Dhaka time (UTC+6).', 'বাতিল বাদ। আয় = qty × unit price। ঢাকার সময় (UTC+6) ধরবে।') }] },
        { id: 'deadline', text: b('Ask only: “When do you need it?”', 'শুধু জিজ্ঞেস করো: “কবে লাগবে?”'), score: { clarify: 1 },
          feedback: b('Deadlines matter, but the definition of revenue matters more: a fast wrong number is still wrong.', 'ডেডলাইন জরুরি, কিন্তু আয়ের সংজ্ঞা আরও জরুরি: দ্রুত দেওয়া ভুল সংখ্যা তবুও ভুল।'),
          replies: [{ from: 'imran', at: '09:30', text: b('Tomorrow is fine. Exclude cancelled orders, use qty × unit price and Dhaka time.', 'কাল দিলেই হবে। বাতিল অর্ডার বাদ, qty × unit price আর ঢাকার সময়।') }] },
      ],
      trap: { kind: 'incomplete', text: b('“Revenue per month” did not define which orders count or which timezone sets the month.', '“মাসভিত্তিক আয়” বললেও কোন অর্ডার গোনা হবে বা কোন টাইমজোনে মাস ধরা হবে, তা বলা ছিল না।') },
      lesson: b('For any metric, pin down the definition (what is included, the formula, the time boundary) before writing a query.', 'যেকোনো মেট্রিকের কোয়েরি লেখার আগে সংজ্ঞাটা ঠিক করো: কী থাকবে, সূত্র কী, আর সময়ের সীমা কোথায়।'),
    },
    {
      id: 'finance', kind: 'choose', skills: ['conflict', 'communicate'],
      title: b('Finance counts it differently', 'ফিন্যান্স অন্যভাবে গোনে'),
      messages: [
        { from: 'mitu', at: '10:05', text: b('FYI, finance only counts orders with status = ‘delivered’ as revenue. Refunded and pending orders don’t count.', 'জানিয়ে রাখি, ফিন্যান্স শুধু status = ‘delivered’ অর্ডারকেই আয় ধরে। রিফান্ড আর pending অর্ডার গোনা হয় না।') },
      ],
      prompt: b('Imran said “exclude cancelled”. Mitu says finance counts “delivered only”. What do you do?', 'ইমরান বলেছেন “বাতিল বাদ”। মিতু বলছেন ফিন্যান্স “শুধু delivered” গোনে। কী করবে?'),
      options: [
        { id: 'imran', text: b('Use Imran’s rule. He asked for the report.', 'ইমরানের নিয়মই নাও। রিপোর্ট তো উনিই চেয়েছেন।'), score: { conflict: 0, communicate: 0 },
          feedback: b('The dashboard will disagree with finance’s numbers, and someone will lose trust in both.', 'ড্যাশবোর্ডের সংখ্যা ফিন্যান্সের সঙ্গে মিলবে না, আর মানুষ দুটোর ওপরই আস্থা হারাবে।'),
          replies: [{ from: 'farhana', at: '18:00', text: b('Finance says the dashboard is 9% higher than their books. Which definition did you use?', 'ফিন্যান্স বলছে ড্যাশবোর্ড ওদের হিসাবের চেয়ে ৯% বেশি দেখাচ্ছে। কোন সংজ্ঞা ধরেছিলে?') }, { from: 'imran', at: '18:20', text: b('Let’s match finance: delivered only.', 'ফিন্যান্সের সঙ্গে মিলাই: শুধু delivered।') }] },
        { id: 'both', text: b('Message Imran and Mitu together: show both definitions with a quick count for one month, and ask Imran which the dashboard should use.', 'ইমরান আর মিতুকে একসঙ্গে লেখো: এক মাসের একটা দ্রুত হিসাবসহ দুটো সংজ্ঞাই দেখাও, আর ড্যাশবোর্ডে কোনটা যাবে, ইমরানকে জিজ্ঞেস করো।'), score: { conflict: 2, communicate: 2 },
          feedback: b('You turned an opinion clash into a decision with numbers attached.', 'মতের লড়াইকে তুমি সংখ্যাসহ একটা সিদ্ধান্তে পরিণত করেছ।'),
          replies: [{ from: 'imran', at: '10:40', text: b('Thanks for showing the gap (about 9% in January). Match finance: delivered only.', 'পার্থক্যটা দেখানোর জন্য ধন্যবাদ (জানুয়ারিতে প্রায় ৯%)। ফিন্যান্সের সঙ্গে মেলাও: শুধু delivered।') }] },
        { id: 'mitu', text: b('Quietly switch to Mitu’s rule. Finance is always right.', 'চুপচাপ মিতুর নিয়মে বদলে দাও। ফিন্যান্সই সবসময় ঠিক।'), score: { conflict: 1, communicate: 0 },
          feedback: b('Probably the right number, but Imran asked for something else and doesn’t know you changed it.', 'সংখ্যাটা সম্ভবত ঠিক, কিন্তু ইমরান অন্য কিছু চেয়েছিলেন, আর তুমি যে বদলেছ তা তিনি জানেন না।'),
          replies: [{ from: 'imran', at: '17:30', text: b('Why are pending orders missing? I said only exclude cancelled. …OK, finance’s rule is fine, but tell me next time.', 'pending অর্ডার নেই কেন? আমি তো শুধু বাতিল বাদ দিতে বলেছিলাম। …আচ্ছা, ফিন্যান্সের নিয়মই ঠিক আছে, কিন্তু পরের বার আমাকে জানিও।') }] },
      ],
      trap: { kind: 'conflict', text: b('Product and finance used different definitions of revenue.', 'প্রোডাক্ট আর ফিন্যান্স আয়ের আলাদা সংজ্ঞা ধরছিল।') },
      lesson: b('Show the size of the disagreement with real numbers, and let the owner choose one definition in writing.', 'বাস্তব সংখ্যা দিয়ে মতভেদের আকারটা দেখাও, আর মালিককে লিখিতভাবে একটা সংজ্ঞা বেছে নিতে দাও।'),
    },
    {
      id: 'ai-sql', kind: 'multi', skills: ['verify'],
      title: b('The AI assistant’s query', 'এআই সহকারীর কোয়েরি'),
      aiAsk: b('Write a MySQL query for revenue per month in 2026 from orders, order_items and payments.', 'orders, order_items আর payments থেকে ২০২৬-এর মাসভিত্তিক আয়ের একটা MySQL কোয়েরি লিখে দাও।'),
      messages: [
        { from: 'ai', at: '11:05', text: b('Here is an optimised query. Joining payments ensures only paid orders are counted.', 'এই নাও একটা অপ্টিমাইজড কোয়েরি। payments জয়েন করায় শুধু টাকা দেওয়া অর্ডার গোনা হবে।'), codeLang: 'sql',
          code: "SELECT DATE_FORMAT(o.created_at, '%Y-%m') AS month,\n       SUM(oi.qty * oi.unit_price) AS revenue\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.id\nJOIN payments p ON p.order_id = o.id\nWHERE o.status <> 'cancelled'\n  AND YEAR(o.created_at) = 2026\nGROUP BY 1\nORDER BY 1;" },
      ],
      prompt: b('Some orders are paid in two parts (two rows in payments). Which problems does this query really have? Select all that apply.', 'কিছু অর্ডারের টাকা দুই ভাগে দেওয়া হয় (payments-এ দুটো সারি)। এই কোয়েরিতে আসলেই কোন সমস্যাগুলো আছে? যতগুলো খাটে, সব বেছে নাও।'),
      options: [
        { id: 'dup', correct: true, text: b('Joining payments repeats each item row once per payment, so split payments double the revenue.', 'payments জয়েন করায় প্রতিটা item-এর সারি প্রতিটা payment-এর জন্য একবার করে আসে, তাই ভাগে টাকা দিলে আয় দ্বিগুণ হয়।'), feedback: b('Right: a one-to-many join before SUM inflates totals. Use EXISTS, or aggregate payments first.', 'ঠিক: SUM-এর আগে one-to-many জয়েন যোগফল ফুলিয়ে দেয়। EXISTS ব্যবহার করো, বা payments আগে aggregate করো।') },
        { id: 'status', correct: true, text: b('It still uses “not cancelled” instead of the agreed “delivered only”.', 'ঠিক হওয়া “শুধু delivered”-এর বদলে এখনো “বাতিল নয়” ব্যবহার করছে।'), feedback: b('Right: the AI doesn’t know about the decision you made with Imran.', 'ঠিক: ইমরানের সঙ্গে তুমি যে সিদ্ধান্ত নিয়েছ, এআই তা জানে না।') },
        { id: 'tz', correct: true, text: b('Months are cut in UTC; orders between 18:00 and 24:00 UTC on the last day land in the wrong month in Dhaka time.', 'মাস কাটা হচ্ছে UTC-তে; শেষ দিনের UTC ১৮:০০ থেকে ২৪:০০-এর অর্ডার ঢাকার সময়ে ভুল মাসে পড়ে।'), feedback: b('Right: convert first, e.g. CONVERT_TZ(o.created_at, \'+00:00\', \'+06:00\').', 'ঠিক: আগে সময় বদলাও, যেমন CONVERT_TZ(o.created_at, \'+00:00\', \'+06:00\')।') },
        { id: 'group', correct: false, text: b('GROUP BY 1 is not allowed in MySQL.', 'MySQL-এ GROUP BY 1 চলে না।'), feedback: b('No: MySQL accepts GROUP BY by column position.', 'না: MySQL-এ কলামের অবস্থান দিয়ে GROUP BY চলে।') },
        { id: 'count', correct: false, text: b('It should use COUNT instead of SUM.', 'SUM-এর বদলে COUNT লাগবে।'), feedback: b('No: COUNT would give the number of rows, not money.', 'না: COUNT দিলে সারির সংখ্যা আসবে, টাকা না।') },
      ],
      after: [{ from: 'mitu', at: '11:40', text: b('Good eye on the payments join. Split payments are about 7% of orders.', 'payments জয়েনটা ভালো ধরেছ। প্রায় ৭% অর্ডারের টাকা ভাগে দেওয়া হয়।') }],
      trap: { kind: 'ai', text: b('The AI’s “optimised” query double-counted split payments, used the old rule and the wrong timezone.', 'এআই-এর “অপ্টিমাইজড” কোয়েরি ভাগে দেওয়া টাকা দুবার গুনেছে, পুরোনো নিয়ম আর ভুল টাইমজোন ধরেছে।') },
      lesson: b('Check every join for one-to-many duplication, and re-check AI output against decisions made after you asked it.', 'প্রতিটা জয়েনে one-to-many ডুপ্লিকেশন আছে কি না দেখো, আর এআই-কে জিজ্ঞেস করার পরে হওয়া সিদ্ধান্তগুলোর সঙ্গে ওর কাজ আবার মিলিয়ে নাও।'),
    },
    {
      id: 'checks', kind: 'multi', skills: ['quality'],
      title: b('Checking the numbers', 'সংখ্যা যাচাই'),
      messages: [{ from: 'imran', at: '14:00', text: b('Looks great. Can I put it on the dashboard?', 'দারুণ দেখাচ্ছে। ড্যাশবোর্ডে দিয়ে দিই?') }],
      prompt: b('Before you say yes, which checks are worth doing? Select all that apply.', '“হ্যাঁ” বলার আগে কোন যাচাইগুলো করা উচিত? যতগুলো খাটে, সব।'),
      options: [
        { id: 'ledger', correct: true, text: b('Compare one month with finance’s own total for that month.', 'এক মাসের হিসাব ফিন্যান্সের নিজের ওই মাসের মোটের সঙ্গে মেলাও।'), feedback: b('Yes: an independent source is the strongest check.', 'হ্যাঁ: আলাদা একটা উৎস সবচেয়ে শক্ত যাচাই।') },
        { id: 'rows', correct: true, text: b('Count order_items rows before and after each join.', 'প্রতিটা জয়েনের আগে আর পরে order_items-এর সারি গুনে দেখো।'), feedback: b('Yes: if the count grows, a join is duplicating rows.', 'হ্যাঁ: সংখ্যা বাড়লে বুঝবে কোনো জয়েন সারি দ্বিগুণ করছে।') },
        { id: 'midnight', correct: true, text: b('Look at a few orders placed around midnight on the last day of a month.', 'মাসের শেষ দিনে মাঝরাতের আশপাশের কয়েকটা অর্ডার দেখো।'), feedback: b('Yes: that is where the timezone choice shows.', 'হ্যাঁ: টাইমজোনের প্রভাব ঠিক ওখানেই দেখা যায়।') },
        { id: 'runs', correct: false, text: b('It ran without errors, so the numbers are right.', 'কোনো এরর ছাড়া চলেছে, তাই সংখ্যাগুলো ঠিক।'), feedback: b('No: wrong queries run without errors all the time.', 'না: ভুল কোয়েরিও প্রায়ই কোনো এরর ছাড়া চলে।') },
        { id: 'askai', correct: false, text: b('Ask Office AI whether the totals look reasonable.', 'Office AI-কে জিজ্ঞেস করো মোটগুলো যুক্তিসংগত লাগছে কি না।'), feedback: b('No: the AI has never seen your shop’s data.', 'না: এআই তোমার দোকানের ডেটা কখনো দেখেনি।') },
      ],
      trap: { kind: 'quality', text: b('A query that runs is not a query that is right.', 'যে কোয়েরি চলে, সেটাই ঠিক কোয়েরি না।') },
      lesson: b('Reconcile with an independent total, watch row counts across joins, and test the boundaries.', 'আলাদা একটা মোটের সঙ্গে মেলাও, জয়েনে সারির সংখ্যা খেয়াল রাখো, আর সীমানার কেসগুলো টেস্ট করো।'),
    },
    {
      id: 'vague', kind: 'choose', skills: ['clarify', 'communicate'],
      title: b('“Numbers look off”', '“সংখ্যাগুলো ঠিক লাগছে না”'),
      messages: [{ from: 'farhana', at: '15:20', text: b('Numbers look off. Please fix before the demo.', 'সংখ্যাগুলো ঠিক লাগছে না। ডেমোর আগে ঠিক করে দিও।') }],
      prompt: b('The feedback has no details. What do you do?', 'ফিডব্যাকে কোনো খুঁটিনাটি নেই। কী করবে?'),
      options: [
        { id: 'rewrite', text: b('Rewrite the whole query from scratch, just in case.', 'যদি লাগে, পুরো কোয়েরিটা গোড়া থেকে আবার লেখো।'), score: { clarify: 0, communicate: 0 },
          feedback: b('Without knowing what looked wrong, a rewrite may “fix” the right parts and keep the wrong one.', 'কী ভুল লাগছে না জেনে আবার লিখলে ঠিক অংশগুলো “ঠিক” হতে পারে, আর ভুলটাই থেকে যেতে পারে।'),
          replies: [{ from: 'farhana', at: '16:50', text: b('Still off. I meant March: finance shows 12% less than your number.', 'এখনো মিলছে না। আমি মার্চের কথা বলছিলাম: ফিন্যান্স তোমার চেয়ে ১২% কম দেখাচ্ছে।') }] },
        { id: 'ask', text: b('Ask: “Which month or chart looks off, and what are you comparing it with? Then I can trace it.”', 'জিজ্ঞেস করো: “কোন মাস বা চার্ট ঠিক লাগছে না, আর কীসের সঙ্গে তুলনা করছেন? তাহলে খুঁজে বের করতে পারব।”'), score: { clarify: 2, communicate: 2 },
          feedback: b('Vague feedback needs a specific follow-up: which item, compared with what.', 'অস্পষ্ট ফিডব্যাকের পর নির্দিষ্ট প্রশ্ন লাগে: কোন জিনিস, কীসের সঙ্গে তুলনা।'),
          replies: [{ from: 'farhana', at: '15:28', text: b('March: finance shows 12% less. Probably refunds made in March for February orders?', 'মার্চ: ফিন্যান্স ১২% কম দেখাচ্ছে। সম্ভবত ফেব্রুয়ারির অর্ডারের মার্চে দেওয়া রিফান্ড?') }] },
        { id: 'defend', text: b('Reply that you checked everything carefully and the numbers are correct.', 'উত্তর দাও যে তুমি সব যত্ন করে দেখেছ, সংখ্যাগুলো ঠিক।'), score: { clarify: 0, communicate: 0 },
          feedback: b('Defending without looking closes the conversation. Ask what she saw first.', 'না দেখে নিজের পক্ষ নিলে আলোচনা বন্ধ হয়ে যায়। আগে জিজ্ঞেস করো তিনি কী দেখেছেন।'),
          replies: [{ from: 'farhana', at: '15:40', text: b('I’m comparing March with finance; it’s 12% lower there. Please look again.', 'আমি মার্চ ফিন্যান্সের সঙ্গে মিলাচ্ছি; ওখানে ১২% কম। আবার দেখো।') }] },
      ],
      trap: { kind: 'incomplete', text: b('Your lead’s feedback said something was wrong but not what or where.', 'লিডের ফিডব্যাকে কিছু একটা ভুল বলা ছিল, কিন্তু কী বা কোথায়, তা না।') },
      lesson: b('Turn vague feedback into a specific case (which item, compared with what) before changing anything.', 'কিছু বদলানোর আগে অস্পষ্ট ফিডব্যাককে একটা নির্দিষ্ট কেসে নিয়ে আসো: কোন জিনিস, কীসের সঙ্গে তুলনা।'),
    },
    {
      id: 'update', kind: 'choose', skills: ['communicate'],
      title: b('Your update to the team', 'টিমের কাছে তোমার আপডেট'),
      messages: [],
      prompt: b('You found that refunds explain the March gap. Which update do you post?', 'তুমি দেখলে মার্চের পার্থক্যের কারণ রিফান্ড। কোন আপডেটটা দেবে?'),
      options: [
        { id: 'clear', text: b('“Revenue query v2 is ready. Definition: delivered orders only (Imran, 10:40), qty × unit price, months in Dhaka time. Fixed: split payments were double-counted (AI draft). Checked: Jan–Mar match finance within 0.1% after adding refunds in the month they happen. Open: should the dashboard label this ‘net of refunds’?”', '“আয়ের কোয়েরি v2 রেডি। সংজ্ঞা: শুধু delivered অর্ডার (ইমরান, ১০:৪০), qty × unit price, মাস ঢাকার সময়ে। ঠিক করা হয়েছে: ভাগে দেওয়া টাকা দুবার গোনা হচ্ছিল (এআই-এর খসড়া)। যাচাই: রিফান্ড যে মাসে হয় সেই মাসে ধরার পর জানুয়ারি–মার্চ ফিন্যান্সের সঙ্গে ০.১%-এর মধ্যে মেলে। খোলা প্রশ্ন: ড্যাশবোর্ডে কি ‘রিফান্ড বাদে’ লেবেল দেব?”'), score: { communicate: 2 },
          feedback: b('Status, definition with who approved it, what was fixed, how it was verified, and the one open question.', 'স্ট্যাটাস, কে অনুমোদন দিয়েছেন সহ সংজ্ঞা, কী ঠিক হলো, কীভাবে যাচাই হলো, আর একটাই খোলা প্রশ্ন।') },
        { id: 'fixed', text: b('“Fixed the numbers.”', '“সংখ্যাগুলো ঠিক করে দিয়েছি।”'), score: { communicate: 0 },
          feedback: b('Nobody can tell what changed or whether to trust it now.', 'কী বদলাল বা এখন ভরসা করা যায় কি না, কেউ বুঝতে পারবে না।') },
        { id: 'blame', text: b('“The AI’s query was wrong and the requirements kept changing, so it took longer.”', '“এআই-এর কোয়েরি ভুল ছিল আর চাহিদা বারবার বদলাচ্ছিল, তাই সময় বেশি লেগেছে।”'), score: { communicate: 0 },
          feedback: b('Explaining delays by blame doesn’t tell the team the status. You own the final query.', 'দোষ দিয়ে দেরির ব্যাখ্যা টিমকে স্ট্যাটাস জানায় না। চূড়ান্ত কোয়েরির দায় তোমার।') },
      ],
      trap: { kind: 'update', text: b('After several changes, the team needs one clear record of the final definition and checks.', 'অনেক বদলের পর টিমের দরকার চূড়ান্ত সংজ্ঞা আর যাচাইয়ের একটা পরিষ্কার রেকর্ড।') },
      lesson: b('Close the loop in writing: the final definition, who agreed it, what was fixed, and how you verified it.', 'লিখিতভাবে কাজটা শেষ করো: চূড়ান্ত সংজ্ঞা, কে সম্মত হয়েছেন, কী ঠিক হলো, আর কীভাবে যাচাই করলে।'),
    },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// Project 2: data / ML, flagging students who may drop a course.
// ─────────────────────────────────────────────────────────────────────────────
const dropout: Project = {
  id: 'dropout-model',
  free: false,
  track: b('Data science · Machine learning', 'ডেটা সায়েন্স · মেশিন লার্নিং'),
  title: b('Who might drop the course?', 'কে কোর্স ছেড়ে দিতে পারে?'),
  role: b('Machine learning intern', 'মেশিন লার্নিং ইন্টার্ন'),
  company: 'Nodi Labs',
  minutes: 20,
  summary: b(
    'Build a model that flags students likely to drop a course so advisors can call them. The goal is unclear, two managers want different numbers, the AI’s notebook leaks the answer, and a colleague swaps the data without saying why.',
    'এমন একটা মডেল বানাও, যা কোর্স ছেড়ে দিতে পারে এমন স্টুডেন্টদের চিহ্নিত করবে, যাতে অ্যাডভাইজররা ফোন করতে পারেন। লক্ষ্য অস্পষ্ট, দুই ম্যানেজার দুই রকম সংখ্যা চান, এআই-এর নোটবুক উত্তর আগেই ফাঁস করে দেয়, আর এক সহকর্মী কারণ না বলে ডেটা বদলে দেন।'),
  team: ['farhana', 'imran', 'tanvir', 'ai'],
  steps: [
    {
      id: 'goal', kind: 'choose', skills: ['clarify'],
      title: b('“High accuracy, by Sunday”', '“বেশি অ্যাকুরেসি, রবিবারের মধ্যে”'),
      messages: [
        { from: 'farhana', at: '09:00', text: b('We have last year’s data for 2,000 students (6% dropped). Please build a model to flag students likely to drop. Aim for high accuracy. Sunday, please.', 'গত বছরের ২,০০০ স্টুডেন্টের ডেটা আছে (৬% ছেড়ে দিয়েছিল)। কারা ছেড়ে দিতে পারে, চিহ্নিত করার একটা মডেল বানাও। অ্যাকুরেসি বেশি হওয়া চাই। রবিবারের মধ্যে, প্লিজ।') },
      ],
      prompt: b('What do you ask before starting?', 'শুরুর আগে কী জিজ্ঞেস করবে?'),
      options: [
        { id: 'use', text: b('Ask what happens to a flagged student, which mistake is worse (missing a dropper or a false alarm), and when in the term the prediction is needed.', 'জিজ্ঞেস করো চিহ্নিত স্টুডেন্টের সঙ্গে কী করা হবে, কোন ভুলটা খারাপ (ছেড়ে দেওয়া কাউকে মিস করা, নাকি ভুল অ্যালার্ম), আর টার্মের কখন প্রেডিকশন লাগবে।'), score: { clarify: 2 },
          feedback: b('These three answers decide the metric, the threshold and which features you may use.', 'এই তিনটা উত্তরই ঠিক করে দেয় মেট্রিক, থ্রেশহোল্ড আর কোন ফিচার ব্যবহার করা যাবে।'),
          replies: [{ from: 'farhana', at: '09:20', text: b('Advisors will call flagged students. Missing a dropper is worse. They can call about 150 students a term, and we predict in week 3.', 'চিহ্নিত স্টুডেন্টদের অ্যাডভাইজররা ফোন করবেন। কাউকে মিস করা বেশি খারাপ। প্রতি টার্মে ওঁরা প্রায় ১৫০ জনকে ফোন করতে পারেন, আর প্রেডিকশন হবে তৃতীয় সপ্তাহে।') }] },
        { id: 'algo', text: b('Ask which algorithm she prefers.', 'জিজ্ঞেস করো কোন অ্যালগরিদম তাঁর পছন্দ।'), score: { clarify: 1 },
          feedback: b('The algorithm is your job. What you need from her is how the model will be used.', 'অ্যালগরিদম বাছাই তোমার কাজ। তাঁর কাছ থেকে জানা দরকার মডেলটা কীভাবে ব্যবহার হবে।'),
          replies: [{ from: 'farhana', at: '09:25', text: b('Whatever works. Advisors call flagged students, about 150 per term, in week 3. Missing a dropper is the worst case.', 'যেটা কাজ করে। অ্যাডভাইজররা তৃতীয় সপ্তাহে চিহ্নিতদের ফোন করেন, টার্মে প্রায় ১৫০ জন। কাউকে মিস করাটাই সবচেয়ে খারাপ।') }] },
        { id: 'none', text: b('Nothing: “high accuracy” is clear enough. Start training.', 'কিছু না: “বেশি অ্যাকুরেসি” যথেষ্ট পরিষ্কার। ট্রেনিং শুরু করো।'), score: { clarify: 0 },
          feedback: b('With 6% dropouts, a model that predicts “nobody drops” already has 94% accuracy and helps no one.', '৬% ছেড়ে দিলে, “কেউ ছাড়বে না” বলা একটা মডেলেরই অ্যাকুরেসি ৯৪%, আর তাতে কারও কোনো উপকার হয় না।'),
          replies: [{ from: 'farhana', at: '15:00', text: b('Forgot to say: advisors can only call ~150 students, in week 3. Missing droppers is what we want to avoid.', 'বলতে ভুলে গেছি: অ্যাডভাইজররা তৃতীয় সপ্তাহে মাত্র ~১৫০ জনকে ফোন করতে পারেন। ছেড়ে দেওয়াদের মিস করাটাই এড়াতে চাই।') }] },
      ],
      trap: { kind: 'incomplete', text: b('“High accuracy” hid the real goal: catch droppers within 150 calls, using week-3 data.', '“বেশি অ্যাকুরেসি”-র আড়ালে ছিল আসল লক্ষ্য: তৃতীয় সপ্তাহের ডেটা দিয়ে ১৫০টা ফোনের মধ্যে ছেড়ে দেওয়াদের ধরা।') },
      lesson: b('Ask how a model’s output will be used before choosing a metric; that decides what “good” means.', 'মেট্রিক বাছার আগে জিজ্ঞেস করো মডেলের আউটপুট কীভাবে ব্যবহার হবে; “ভালো” মানে কী, সেটা ওখান থেকেই ঠিক হয়।'),
    },
    {
      id: 'kpi', kind: 'choose', skills: ['conflict', 'communicate'],
      title: b('Two managers, two numbers', 'দুই ম্যানেজার, দুই সংখ্যা'),
      messages: [
        { from: 'imran', at: '11:00', text: b('For the board report the KPI is accuracy above 95%. Please make sure we hit that.', 'বোর্ড রিপোর্টে KPI হলো ৯৫%-এর বেশি অ্যাকুরেসি। ওটা যেন অবশ্যই হয়।') },
      ],
      prompt: b('Imran wants accuracy above 95%. Farhana wants to catch droppers. What do you do?', 'ইমরান চান ৯৫%-এর বেশি অ্যাকুরেসি। ফারহানা চান ছেড়ে দেওয়াদের ধরতে। কী করবে?'),
      options: [
        { id: 'hit', text: b('Tune the model until accuracy is above 95%; that is the KPI.', 'অ্যাকুরেসি ৯৫%-এর ওপরে না যাওয়া পর্যন্ত মডেল টিউন করো; ওটাই KPI।'), score: { conflict: 0, communicate: 0 },
          feedback: b('You can reach 95% by flagging almost nobody, which defeats the purpose. The conflict needs to be raised, not optimised away.', 'প্রায় কাউকে চিহ্নিত না করেই ৯৫% পাওয়া যায়, তাতে উদ্দেশ্যটাই নষ্ট হয়। বিরোধটা তুলে ধরতে হবে, অপ্টিমাইজ করে লুকিয়ে ফেলা না।'),
          replies: [{ from: 'farhana', at: '17:30', text: b('The model flags only 12 students all term?! Advisors need about 150. What happened?', 'মডেল পুরো টার্মে মাত্র ১২ জনকে চিহ্নিত করছে?! অ্যাডভাইজরদের প্রায় ১৫০ জন লাগবে। কী হলো?') }] },
        { id: 'explain', text: b('Write to both with numbers: “Predicting nobody drops gives 94% accuracy. I suggest we report recall among the top 150 flagged (how many droppers advisors reach), with accuracy for reference. OK?”', 'দুজনকেই সংখ্যাসহ লেখো: “কেউ ছাড়বে না বললেই ৯৪% অ্যাকুরেসি। আমি প্রস্তাব করছি শীর্ষ ১৫০ জনের মধ্যে recall (অ্যাডভাইজররা কতজন ছেড়ে দেওয়াকে পাবেন) রিপোর্ট করি, পাশে অ্যাকুরেসি। ঠিক আছে?”'), score: { conflict: 2, communicate: 2 },
          feedback: b('You explained why the KPI misleads, with one number, and proposed a metric that serves both people.', 'একটা সংখ্যা দিয়ে বুঝিয়েছ KPI কেন বিভ্রান্তিকর, আর দুজনেরই কাজে লাগে এমন মেট্রিক প্রস্তাব করেছ।'),
          replies: [{ from: 'imran', at: '11:30', text: b('I didn’t know that about accuracy. Agreed: recall in the top 150 as the main number, accuracy next to it.', 'অ্যাকুরেসির এই ব্যাপারটা জানতাম না। রাজি: শীর্ষ ১৫০-এ recall মূল সংখ্যা, পাশে অ্যাকুরেসি।') }, { from: 'farhana', at: '11:35', text: b('👍 Perfect.', '👍 দারুণ।') }] },
        { id: 'farhana', text: b('Ignore Imran’s KPI. Farhana is your supervisor.', 'ইমরানের KPI উপেক্ষা করো। ফারহানাই তোমার সুপারভাইজার।'), score: { conflict: 0, communicate: 0 },
          feedback: b('Imran will present the number to the board. If you ignore him, the conflict surfaces later, in public.', 'বোর্ডে সংখ্যাটা ইমরানই দেখাবেন। তাঁকে উপেক্ষা করলে বিরোধটা পরে সবার সামনে বেরিয়ে আসবে।'),
          replies: [{ from: 'imran', at: '18:00', text: b('The report says accuracy 88%? The KPI was 95%. Why wasn’t I told?', 'রিপোর্টে অ্যাকুরেসি ৮৮%? KPI তো ৯৫% ছিল। আমাকে জানানো হলো না কেন?') }] },
      ],
      trap: { kind: 'conflict', text: b('A manager set a KPI (accuracy) that works against the real goal on imbalanced data.', 'এক ম্যানেজার এমন একটা KPI (অ্যাকুরেসি) দিয়েছিলেন, যা ভারসাম্যহীন ডেটায় আসল লক্ষ্যের বিপক্ষে যায়।') },
      lesson: b('When a target conflicts with the real goal, show why with one clear number and propose a metric both sides can accept.', 'লক্ষ্যমাত্রা আসল উদ্দেশ্যের সঙ্গে না মিললে একটা স্পষ্ট সংখ্যা দিয়ে কারণ দেখাও, আর দুই পক্ষই মানতে পারে এমন মেট্রিক প্রস্তাব করো।'),
    },
    {
      id: 'ai-notebook', kind: 'multi', skills: ['verify'],
      title: b('The AI assistant’s notebook', 'এআই সহকারীর নোটবুক'),
      aiAsk: b('Write Python (scikit-learn) to predict dropped = 1 from students.csv.', 'students.csv থেকে dropped = 1 প্রেডিক্ট করার Python (scikit-learn) কোড লিখে দাও।'),
      messages: [
        { from: 'ai', at: '12:10', text: b('Done! This pipeline reaches 97% accuracy. Ready for production.', 'হয়ে গেছে! এই পাইপলাইন ৯৭% অ্যাকুরেসি পায়। প্রোডাকশনের জন্য রেডি।'), codeLang: 'python',
          code: "df = pd.read_csv('students.csv')\nX = df[['attendance_wk3', 'quiz1', 'logins_wk3', 'final_grade']]\ny = df['dropped']\nX = StandardScaler().fit_transform(X)\nX_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2)\nmodel = LogisticRegression().fit(X_tr, y_tr)\nprint('accuracy', model.score(X_te, y_te))   # 0.97" },
      ],
      prompt: b('The prediction must be made in week 3. Which problems does this notebook really have? Select all that apply.', 'প্রেডিকশন তৃতীয় সপ্তাহেই করতে হবে। এই নোটবুকে আসলেই কোন সমস্যাগুলো আছে? যতগুলো খাটে, সব।'),
      options: [
        { id: 'final', correct: true, text: b('It uses final_grade, which is only known after the term ends.', 'final_grade ব্যবহার করছে, যা টার্ম শেষ হওয়ার পরেই জানা যায়।'), feedback: b('Right: target leakage. In week 3 there is no final grade, so the 97% is fake.', 'ঠিক: টার্গেট লিকেজ। তৃতীয় সপ্তাহে কোনো final grade থাকে না, তাই ৯৭% আসলে মিথ্যা।') },
        { id: 'scale', correct: true, text: b('The scaler is fitted on all rows before the split, so test data leaks into training.', 'split-এর আগে সব সারি দিয়ে scaler fit করা হয়েছে, তাই টেস্ট ডেটা ট্রেনিংয়ে ঢুকে যায়।'), feedback: b('Right: fit the scaler on the training part only (a Pipeline does this).', 'ঠিক: scaler শুধু ট্রেনিং অংশে fit করো (Pipeline এটা নিজেই করে)।') },
        { id: 'acc', correct: true, text: b('Accuracy is the wrong yardstick with 6% dropouts; it doesn’t show how many droppers are caught.', '৬% ছেড়ে দেওয়ার ডেটায় অ্যাকুরেসি ভুল মাপকাঠি; কতজন ছেড়ে দেওয়াকে ধরা গেল, তা দেখায় না।'), feedback: b('Right: report recall among the top 150, as agreed.', 'ঠিক: যেমন ঠিক হয়েছে, শীর্ষ ১৫০-এর মধ্যে recall রিপোর্ট করো।') },
        { id: 'strat', correct: true, text: b('The split is not stratified, so the small test set may have very few droppers.', 'split stratified না, তাই ছোট টেস্ট সেটে ছেড়ে দেওয়া স্টুডেন্ট খুব কম পড়তে পারে।'), feedback: b('Right: use stratify=y so both parts keep about 6% droppers.', 'ঠিক: stratify=y দাও, যাতে দুই অংশেই প্রায় ৬% ছেড়ে দেওয়া থাকে।') },
        { id: 'lr', correct: false, text: b('Logistic regression can’t be used for yes/no predictions.', 'হ্যাঁ/না প্রেডিকশনে লজিস্টিক রিগ্রেশন ব্যবহার করা যায় না।'), feedback: b('No: logistic regression is a standard yes/no classifier.', 'না: লজিস্টিক রিগ্রেশন হ্যাঁ/না ক্লাসিফিকেশনের একটা সাধারণ পদ্ধতি।') },
        { id: 'csv', correct: false, text: b('pandas can’t read CSV files.', 'pandas CSV ফাইল পড়তে পারে না।'), feedback: b('No: read_csv is exactly what it is for.', 'না: read_csv ঠিক এই কাজের জন্যই।') },
      ],
      after: [{ from: 'tanvir', at: '12:40', text: b('Yes, without final_grade and with a proper pipeline I get recall about 0.55 in the top 150. Honest, and still useful.', 'হ্যাঁ, final_grade বাদ দিয়ে আর ঠিকঠাক Pipeline দিয়ে শীর্ষ ১৫০-এ recall পাই প্রায় ০.৫৫। সৎ সংখ্যা, আর তবুও কাজের।') }],
      trap: { kind: 'ai', text: b('The AI’s 97% came from leaked future data and a misleading metric.', 'এআই-এর ৯৭% এসেছিল ভবিষ্যতের ফাঁস হওয়া ডেটা আর বিভ্রান্তিকর মেট্রিক থেকে।') },
      lesson: b('A suspiciously good score is a reason to look for leakage, not to celebrate. Check every feature is known at prediction time.', 'অস্বাভাবিক ভালো স্কোর উদযাপনের না, লিকেজ খোঁজার কারণ। প্রতিটা ফিচার প্রেডিকশনের সময় জানা যায় কি না দেখো।'),
    },
    {
      id: 'newdata', kind: 'choose', skills: ['quality', 'communicate'],
      title: b('A new file, no explanation', 'নতুন ফাইল, কোনো ব্যাখ্যা নেই'),
      messages: [{ from: 'tanvir', at: '14:20', text: b('Use students_v2.csv instead, the old one had problems.', 'এর বদলে students_v2.csv ব্যবহার করো, পুরোনোটায় সমস্যা ছিল।') }],
      prompt: b('Tanvir sends a new data file without saying what changed. What do you do?', 'তানভীর কী বদলেছে না বলে নতুন একটা ডেটা ফাইল পাঠালেন। কী করবে?'),
      options: [
        { id: 'swap', text: b('Swap the file and retrain. He knows the data.', 'ফাইল বদলে আবার ট্রেন করো। ডেটা উনিই ভালো চেনেন।'), score: { quality: 0, communicate: 0 },
          feedback: b('If results change, you won’t know whether it was your model or the data, and you can’t explain it to anyone.', 'ফলাফল বদলালে বুঝবে না সেটা মডেলের কারণে না ডেটার, আর কাউকে ব্যাখ্যাও করতে পারবে না।'),
          replies: [{ from: 'farhana', at: '18:10', text: b('Why did the dropout rate jump from 6% to 9% in your report?', 'তোমার রিপোর্টে ছেড়ে দেওয়ার হার ৬% থেকে ৯% হয়ে গেল কেন?') }, { from: 'tanvir', at: '18:20', text: b('Ah, v2 counts late withdrawals (W after week 8) as dropped. Should have mentioned it.', 'আহ, v2-তে দেরিতে withdraw করা (অষ্টম সপ্তাহের পরে W) ছেড়ে দেওয়া হিসেবে ধরা হয়েছে। বলা উচিত ছিল।') }] },
        { id: 'check', text: b('Compare the two files (rows, columns, dropout rate) and ask Tanvir what changed and why, before retraining.', 'আবার ট্রেন করার আগে দুই ফাইল মিলিয়ে দেখো (সারি, কলাম, ছেড়ে দেওয়ার হার), আর তানভীরকে জিজ্ঞেস করো কী আর কেন বদলেছে।'), score: { quality: 2, communicate: 2 },
          feedback: b('You checked what changed yourself and asked for the reason, so the change is understood and documented.', 'কী বদলেছে নিজে যাচাই করেছ আর কারণও জিজ্ঞেস করেছ, তাই বদলটা বোঝা গেছে আর লেখা আছে।'),
          replies: [{ from: 'tanvir', at: '14:35', text: b('Good question. v2 counts late withdrawals (W after week 8) as dropped; that’s why the rate is 9%. Farhana approved it this morning.', 'ভালো প্রশ্ন। v2-তে দেরিতে withdraw করা (অষ্টম সপ্তাহের পরে W) ছেড়ে দেওয়া হিসেবে ধরা হয়েছে; তাই হার ৯%। ফারহানা আজ সকালে অনুমোদন দিয়েছেন।') }] },
        { id: 'ignore', text: b('Keep the old file. Changing data now will only cause confusion.', 'পুরোনো ফাইলই রাখো। এখন ডেটা বদলালে শুধু গোলমাল বাড়বে।'), score: { quality: 0, communicate: 0 },
          feedback: b('If the old file really had problems, your model learns them. Find out what was wrong first.', 'পুরোনো ফাইলে সত্যিই সমস্যা থাকলে মডেল সেগুলোই শিখবে। আগে জেনে নাও কী ভুল ছিল।'),
          replies: [{ from: 'tanvir', at: '17:00', text: b('You’re still on the old file? It missed late withdrawals, so the labels were wrong.', 'তুমি এখনো পুরোনো ফাইলে? ওতে দেরিতে withdraw করাদের ধরা হয়নি, তাই লেবেল ভুল ছিল।') }] },
      ],
      trap: { kind: 'incomplete', text: b('A colleague changed the label definition in the data without saying so.', 'এক সহকর্মী কিছু না বলে ডেটার লেবেলের সংজ্ঞা বদলে দিয়েছিলেন।') },
      lesson: b('When inputs change, compare old and new yourself and ask what changed and why before using them.', 'ইনপুট বদলালে ব্যবহারের আগে পুরোনো আর নতুন নিজে মিলিয়ে দেখো, আর জিজ্ঞেস করো কী আর কেন বদলেছে।'),
    },
    {
      id: 'checks', kind: 'multi', skills: ['quality'],
      title: b('Before you report the result', 'ফলাফল জানানোর আগে'),
      messages: [],
      prompt: b('Which checks belong in your evaluation? Select all that apply.', 'তোমার মূল্যায়নে কোন যাচাইগুলো থাকা উচিত? যতগুলো খাটে, সব।'),
      options: [
        { id: 'baseline', correct: true, text: b('Compare with a simple baseline (for example, flag the 150 students with the lowest week-3 attendance).', 'একটা সহজ বেসলাইনের সঙ্গে তুলনা করো (যেমন, তৃতীয় সপ্তাহে সবচেয়ে কম উপস্থিতির ১৫০ জনকে চিহ্নিত করা)।'), feedback: b('Yes: if the model can’t beat a simple rule, it isn’t worth deploying.', 'হ্যাঁ: মডেল একটা সহজ নিয়মকেও হারাতে না পারলে চালু করার মানে নেই।') },
        { id: 'holdout', correct: true, text: b('Measure recall in the top 150 on data the model never saw.', 'মডেল কখনো দেখেনি এমন ডেটায় শীর্ষ ১৫০-এর recall মাপো।'), feedback: b('Yes: the agreed metric, on held-out data.', 'হ্যাঁ: ঠিক হওয়া মেট্রিক, আলাদা রাখা ডেটায়।') },
        { id: 'features', correct: true, text: b('Confirm every feature is available in week 3.', 'নিশ্চিত হও যে প্রতিটা ফিচার তৃতীয় সপ্তাহেই পাওয়া যায়।'), feedback: b('Yes: the leakage check.', 'হ্যাঁ: লিকেজের যাচাই।') },
        { id: 'groups', correct: true, text: b('Check whether recall is much worse for some groups (for example, first-year vs final-year students).', 'দেখো কোনো গ্রুপে (যেমন, প্রথম বর্ষ বনাম শেষ বর্ষ) recall অনেক খারাপ কি না।'), feedback: b('Yes: a model that misses one group entirely needs a closer look before advisors rely on it.', 'হ্যাঁ: যে মডেল পুরো একটা গ্রুপকে মিস করে, অ্যাডভাইজরদের ভরসার আগে সেটা আরও খতিয়ে দেখা দরকার।') },
        { id: 'same', correct: false, text: b('Evaluate on the training data so the score uses all 2,000 students.', 'ট্রেনিং ডেটাতেই মূল্যায়ন করো, যাতে স্কোরে ২,০০০ জনই থাকে।'), feedback: b('No: scores on training data are always too optimistic.', 'না: ট্রেনিং ডেটার স্কোর সবসময় বেশি আশাবাদী হয়।') },
      ],
      trap: { kind: 'quality', text: b('One overall number can hide a useless model or a group it fails.', 'একটা সামগ্রিক সংখ্যা অকেজো মডেল বা যে গ্রুপে মডেল ব্যর্থ, তা লুকিয়ে রাখতে পারে।') },
      lesson: b('Evaluate on held-out data, against a baseline, with the agreed metric, and look at groups, not just the total.', 'আলাদা রাখা ডেটায়, বেসলাইনের সঙ্গে, ঠিক হওয়া মেট্রিক দিয়ে মূল্যায়ন করো, আর শুধু মোট না, গ্রুপগুলোও দেখো।'),
    },
    {
      id: 'update', kind: 'choose', skills: ['communicate'],
      title: b('Your results summary', 'তোমার ফলাফলের সারাংশ'),
      messages: [{ from: 'farhana', at: '17:00', text: b('Please post a summary for me and Imran.', 'আমার আর ইমরানের জন্য একটা সারাংশ দাও।') }],
      prompt: b('Which summary do you post?', 'কোন সারাংশটা দেবে?'),
      options: [
        { id: 'clear', text: b('“Model ready for review. On held-out data (v2 labels, late W = dropped), advisors’ top 150 would reach 55% of droppers vs 31% for the attendance rule; accuracy 91% for reference. Uses week-3 features only; removed final_grade (leak in the AI draft). Recall is lower for first-years (41%). Next: more week-3 signals. Questions?”', '“মডেল রিভিউয়ের জন্য রেডি। আলাদা রাখা ডেটায় (v2 লেবেল, দেরিতে W = ছেড়ে দেওয়া) অ্যাডভাইজরদের শীর্ষ ১৫০ জনের তালিকায় ৫৫% ছেড়ে দেওয়া স্টুডেন্ট পড়বে, উপস্থিতির নিয়মে ৩১%; রেফারেন্সের জন্য অ্যাকুরেসি ৯১%। শুধু তৃতীয় সপ্তাহের ফিচার; final_grade সরানো হয়েছে (এআই-এর খসড়ায় লিক)। প্রথম বর্ষে recall কম (৪১%)। পরের ধাপ: তৃতীয় সপ্তাহের আরও সিগন্যাল। প্রশ্ন আছে?”'), score: { communicate: 2 },
          feedback: b('The agreed metric, a baseline, the data version, a known weakness and the next step, in plain words.', 'ঠিক হওয়া মেট্রিক, বেসলাইন, ডেটার ভার্সন, জানা দুর্বলতা আর পরের ধাপ, সহজ ভাষায়।') },
        { id: 'acc', text: b('“Accuracy 91% (target was 95%). Will try to improve.”', '“অ্যাকুরেসি ৯১% (লক্ষ্য ছিল ৯৫%)। আরও ভালো করার চেষ্টা করব।”'), score: { communicate: 0 },
          feedback: b('This reports the metric everyone agreed not to use, and hides what the model achieves for advisors.', 'যে মেট্রিক ব্যবহার না করার কথা সবাই মেনেছিলেন, এটা সেটাই জানায়, আর অ্যাডভাইজরদের জন্য মডেল কী করে, তা লুকিয়ে রাখে।') },
        { id: 'jargon', text: b('A table of 14 metrics (AUC, F1, log loss, MCC…) with no explanation.', 'কোনো ব্যাখ্যা ছাড়া ১৪টা মেট্রিকের (AUC, F1, log loss, MCC…) একটা টেবিল।'), score: { communicate: 1 },
          feedback: b('Thorough, but Imran can’t use it in a board report. Lead with the one number that matters, in plain words.', 'বিস্তারিত, কিন্তু ইমরান এটা বোর্ড রিপোর্টে ব্যবহার করতে পারবেন না। আগে যে সংখ্যাটা জরুরি, সেটা সহজ ভাষায় বলো।') },
      ],
      trap: { kind: 'update', text: b('Two audiences (your lead and a manager reporting to the board) need the same honest result in plain words.', 'দুই ধরনের পাঠক (তোমার লিড আর বোর্ডে রিপোর্ট করা ম্যানেজার), দুজনেরই সহজ ভাষায় একই সৎ ফলাফল দরকার।') },
      lesson: b('Report the agreed metric against a baseline, name the data version and known weaknesses, and keep it readable for non-specialists.', 'বেসলাইনের পাশে ঠিক হওয়া মেট্রিক দাও, ডেটার ভার্সন আর জানা দুর্বলতার কথা বলো, আর এমনভাবে লেখো যাতে বিশেষজ্ঞ না হয়েও পড়া যায়।'),
    },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// Project 3: OOP in Java, overdue fines for a university library.
// ─────────────────────────────────────────────────────────────────────────────
const libraryFines: Project = {
  id: 'library-fines-java',
  free: false,
  track: b('OOP · Java', 'অবজেক্ট-ওরিয়েন্টেড প্রোগ্রামিং · Java'),
  title: b('The library fine calculator', 'লাইব্রেরির জরিমানা ক্যালকুলেটর'),
  role: b('Java developer intern', 'জাভা ডেভেলপার ইন্টার্ন'),
  company: 'Nodi Labs',
  minutes: 15,
  summary: b(
    'Add overdue fines to a university library system in Java. The brief leaves out holidays and caps, the product manager brings a new rule for teachers, and the AI’s class works for one example but hard-codes everything.',
    'একটা বিশ্ববিদ্যালয়ের লাইব্রেরি সিস্টেমে জাভায় দেরিতে ফেরতের জরিমানা যোগ করো। ব্রিফে ছুটি আর সর্বোচ্চ সীমার কথা নেই, প্রোডাক্ট ম্যানেজার শিক্ষকদের জন্য নতুন নিয়ম আনেন, আর এআই-এর ক্লাস একটা উদাহরণে চললেও সবকিছু hard-code করা।'),
  team: ['farhana', 'tanvir', 'mitu', 'imran', 'ai'],
  steps: [
    {
      id: 'brief', kind: 'choose', skills: ['clarify'],
      title: b('The brief', 'কাজের ব্রিফ'),
      messages: [
        { from: 'farhana', at: '09:10', text: b('Next ticket: the library wants fines for late returns. Please add a fine calculation to the Java system. Students and teachers both borrow books.', 'পরের টিকিট: দেরিতে বই ফেরত দিলে লাইব্রেরি জরিমানা নিতে চায়। জাভা সিস্টেমে জরিমানার হিসাব যোগ করো। শিক্ষার্থী আর শিক্ষক দুজনেই বই নেন।') },
      ],
      prompt: b('What do you do first?', 'প্রথমে কী করবে?'),
      options: [
        { id: 'code', text: b('Start coding: days late × a rate. Simple enough.', 'কোড শুরু করো: দেরির দিন × একটা রেট। যথেষ্ট সহজ।'), score: { clarify: 0 },
          feedback: b('The rates, holidays and a maximum are all decisions the brief left out.', 'রেট, ছুটির দিন আর সর্বোচ্চ সীমা, সবই এমন সিদ্ধান্ত যা ব্রিফে নেই।'),
          replies: [{ from: 'farhana', at: '12:00', text: b('Oh: students pay ৳5 a day, teachers ৳2, Fridays and library holidays don’t count, and the fine can’t be more than the book’s price.', 'আরে: শিক্ষার্থীরা দিনে ৫ টাকা, শিক্ষকরা ২ টাকা, শুক্রবার আর লাইব্রেরির ছুটি গোনা হবে না, আর জরিমানা বইয়ের দামের বেশি হবে না।') }] },
        { id: 'ask', text: b('Ask: What is the daily rate for each member type? Do Fridays and holidays count? Is there a maximum fine?', 'জিজ্ঞেস করো: কোন ধরনের সদস্যের দৈনিক রেট কত? শুক্রবার আর ছুটি গোনা হবে? জরিমানার সর্বোচ্চ সীমা আছে?'), score: { clarify: 2 },
          feedback: b('Three precise questions, and each answer changes the result.', 'তিনটা নির্দিষ্ট প্রশ্ন, আর প্রতিটার উত্তর ফলাফল বদলে দেয়।'),
          replies: [{ from: 'farhana', at: '09:25', text: b('Students ৳5 a day, teachers ৳2. Fridays and library holidays don’t count. The fine is capped at the book’s price.', 'শিক্ষার্থী দিনে ৫ টাকা, শিক্ষক ২ টাকা। শুক্রবার আর লাইব্রেরির ছুটি গোনা হবে না। জরিমানা বইয়ের দাম পর্যন্তই।') }] },
        { id: 'old', text: b('Look at how the old paper register did it and copy that.', 'পুরোনো কাগজের রেজিস্টারে কীভাবে হতো দেখে সেটাই নকল করো।'), score: { clarify: 1 },
          feedback: b('Useful context, but old practice may not match the new policy. Confirm with the owner.', 'প্রেক্ষাপট হিসেবে কাজের, কিন্তু পুরোনো চর্চা নতুন নিয়মের সঙ্গে না-ও মিলতে পারে। মালিকের সঙ্গে নিশ্চিত হও।'),
          replies: [{ from: 'mitu', at: '10:00', text: b('The old register charged ৳5 for everyone, Fridays included. I don’t think that’s the new rule.', 'পুরোনো রেজিস্টারে সবার জন্য ৫ টাকা ধরা হতো, শুক্রবারসহ। নতুন নিয়ম মনে হয় এটা না।') }] },
        { id: 'pattern', text: b('Ask Tanvir which design pattern to use.', 'কোন design pattern ব্যবহার করবে, তানভীরকে জিজ্ঞেস করো।'), score: { clarify: 1 },
          feedback: b('Design comes after the rules. Tanvir can’t tell you the rates.', 'ডিজাইন আসে নিয়মের পরে। রেট কত, তানভীর বলতে পারবেন না।'),
          replies: [{ from: 'tanvir', at: '09:35', text: b('First get the rules from Farhana. Then we can talk about classes.', 'আগে ফারহানার কাছ থেকে নিয়মগুলো নাও। তারপর ক্লাস নিয়ে কথা বলা যাবে।') }] },
      ],
      trap: { kind: 'incomplete', text: b('The brief gave no rates, no holiday rule and no maximum fine.', 'ব্রিফে কোনো রেট, ছুটির নিয়ম বা জরিমানার সর্বোচ্চ সীমা ছিল না।') },
      lesson: b('Get every number and exception that changes the result from the task owner before you design classes.', 'ক্লাস ডিজাইনের আগে ফলাফল বদলায় এমন প্রতিটা সংখ্যা আর ব্যতিক্রম কাজের মালিকের কাছ থেকে জেনে নাও।'),
    },
    {
      id: 'waiver', kind: 'choose', skills: ['conflict', 'communicate'],
      title: b('Teachers pay nothing?', 'শিক্ষকরা কিছুই দেবেন না?'),
      messages: [
        { from: 'imran', at: '10:40', text: b('The library head told me teachers shouldn’t pay fines at all. Please set their rate to 0.', 'লাইব্রেরি প্রধান বললেন শিক্ষকদের কোনো জরিমানাই দিতে হবে না। ওনাদের রেট ০ করে দাও।') },
      ],
      prompt: b('The ticket says teachers pay ৳2 a day. Imran says ৳0. What do you do?', 'টিকিটে আছে শিক্ষকরা দিনে ২ টাকা দেবেন। ইমরান বলছেন ০ টাকা। কী করবে?'),
      options: [
        { id: 'zero', text: b('Set it to 0. The library head outranks the ticket.', '০ করে দাও। টিকিটের চেয়ে লাইব্রেরি প্রধানের কথা বড়।'), score: { conflict: 0, communicate: 0 },
          feedback: b('Maybe, but you don’t know whether it was approved or when it starts, and the lead who owns the ticket hasn’t seen it.', 'হতে পারে, কিন্তু এটা অনুমোদিত কি না বা কবে থেকে চালু তুমি জানো না, আর টিকিটের মালিক লিড বিষয়টা দেখেনইনি।'),
          replies: [{ from: 'mitu', at: '16:10', text: b('Finance says teachers still owe ৳2 a day this semester. Their report doesn’t match the system.', 'ফিন্যান্স বলছে এই সেমিস্টারে শিক্ষকদের এখনো দিনে ২ টাকা দিতে হবে। ওদের রিপোর্ট সিস্টেমের সঙ্গে মিলছে না।') }, { from: 'farhana', at: '16:30', text: b('The waiver starts on 1 January; until then it’s ৳2. Please flag rule changes to me first.', 'মওকুফ শুরু ১ জানুয়ারি থেকে; ততদিন ২ টাকা। নিয়ম বদলের কথা আগে আমাকে জানিও।') }] },
        { id: 'keep', text: b('Keep ৳2 as in the ticket; Imran isn’t your lead.', 'টিকিটের মতো ২ টাকাই রাখো; ইমরান তোমার লিড না।'), score: { conflict: 0, communicate: 0 },
          feedback: b('The library head’s decision is real information. Ignoring it means the system will be wrong later.', 'লাইব্রেরি প্রধানের সিদ্ধান্ত একটা আসল তথ্য। উপেক্ষা করলে পরে সিস্টেম ভুল হবে।'),
          replies: [{ from: 'imran', at: '15:00', text: b('The library head asks why the teacher waiver isn’t in the release plan.', 'লাইব্রেরি প্রধান জানতে চাইছেন শিক্ষকদের মওকুফের কথা রিলিজ প্ল্যানে নেই কেন।') }, { from: 'farhana', at: '15:20', text: b('The waiver starts on 1 January; until then ৳2. Please build both.', 'মওকুফ ১ জানুয়ারি থেকে; ততদিন ২ টাকা। দুটোই বানাও।') }] },
        { id: 'thread', text: b('Post in the ticket thread, tag Farhana and Imran, and ask: is the teacher waiver approved, and from which date?', 'টিকিট থ্রেডে ফারহানা আর ইমরানকে ট্যাগ করে জিজ্ঞেস করো: শিক্ষকদের মওকুফ কি অনুমোদিত, আর কোন তারিখ থেকে?'), score: { conflict: 2, communicate: 2 },
          feedback: b('You asked the two questions that turn a remark into a rule: approved by whom, and from when.', 'তুমি এমন দুটো প্রশ্ন করেছ যা একটা মন্তব্যকে নিয়মে পরিণত করে: কে অনুমোদন করেছেন, আর কবে থেকে।'),
          replies: [{ from: 'imran', at: '10:50', text: b('Approved by the library committee, from 1 January.', 'লাইব্রেরি কমিটি অনুমোদন দিয়েছে, ১ জানুয়ারি থেকে।') }, { from: 'farhana', at: '10:55', text: b('So: teachers pay ৳2 a day until 31 December and ৳0 from 1 January. Ticket updated.', 'তাহলে: ৩১ ডিসেম্বর পর্যন্ত শিক্ষকরা দিনে ২ টাকা, ১ জানুয়ারি থেকে ০। টিকিট আপডেট করেছি।') }] },
        { id: 'config', text: b('Put a `TEACHER_RATE` setting in a config file and tell nobody; whoever deploys can change it.', 'কনফিগ ফাইলে একটা `TEACHER_RATE` সেটিং রাখো, কাউকে কিছু বলো না; যে deploy করবে সে বদলাতে পারবে।'), score: { conflict: 1, communicate: 0 },
          feedback: b('A hidden setting hands the decision to whoever deploys, who knows even less.', 'লুকানো সেটিং সিদ্ধান্তটা ঠেলে দেয় deploy করা মানুষের কাছে, যিনি আরও কম জানেন।'),
          replies: [{ from: 'tanvir', at: '14:00', text: b('Who is supposed to change TEACHER_RATE, and when?', 'TEACHER_RATE কে বদলাবে, আর কখন?') }, { from: 'farhana', at: '14:15', text: b('No setting: ৳2 until 31 December, ৳0 from 1 January, in the code, with a test.', 'কোনো সেটিং না: ৩১ ডিসেম্বর পর্যন্ত ২ টাকা, ১ জানুয়ারি থেকে ০, কোডেই, টেস্টসহ।') }] },
      ],
      trap: { kind: 'conflict', text: b('The ticket and the product manager gave different teacher rates; the real rule had a start date.', 'টিকিট আর প্রোডাক্ট ম্যানেজার শিক্ষকদের দুই রকম রেট দিয়েছিলেন; আসল নিয়মের একটা শুরুর তারিখ ছিল।') },
      lesson: b('Ask who approved a change and from when it applies, then get the owner to update the ticket.', 'কে বদলটা অনুমোদন করেছেন আর কবে থেকে খাটবে জিজ্ঞেস করো, তারপর মালিককে দিয়ে টিকিট আপডেট করাও।'),
    },
    {
      id: 'ai-class', kind: 'multi', skills: ['verify'],
      title: b('The AI assistant’s class', 'এআই সহকারীর ক্লাস'),
      aiAsk: b('Write a Java class that calculates overdue fines for students and teachers.', 'শিক্ষার্থী আর শিক্ষকদের জন্য দেরির জরিমানা হিসাব করে এমন একটা জাভা ক্লাস লিখে দাও।'),
      messages: [
        { from: 'ai', at: '11:10', text: b('Here you go: one simple class that handles both member types.', 'এই নাও: একটা সহজ ক্লাস, দুই ধরনের সদস্যই সামলায়।'), codeLang: 'java',
          code: [
            'class Member {',
            '    public String type;   // "student" or "teacher"',
            '}',
            '',
            'public class FineCalculator {',
            '    public long fine(Member m, LocalDate due, LocalDate returned) {',
            '        long days = ChronoUnit.DAYS.between(due, returned);',
            '        if (m.type.equals("student")) return days * 5;',
            '        else return days * 2;',
            '    }',
            '}',
          ].join('\n') },
      ],
      prompt: b('Review the AI’s class against the rules you now know. Which problems are really there? Select all that apply.', 'এখন যে নিয়মগুলো জানো, সেগুলোর সঙ্গে এআই-এর ক্লাস মিলিয়ে দেখো। আসলেই কোন সমস্যাগুলো আছে? যতগুলো খাটে, সব বেছে নাও।'),
      options: [
        { id: 'negative', correct: true, text: b('A book returned early gives a negative fine.', 'আগে ফেরত দিলে জরিমানা ঋণাত্মক আসে।'), feedback: b('Right: returned 3 days early, a student is charged −15, a refund nobody asked for.', 'ঠিক: ৩ দিন আগে ফেরত দিলে শিক্ষার্থীর জরিমানা −১৫ আসে, এমন ফেরত যা কেউ চায়নি।') },
        { id: 'days', correct: true, text: b('Fridays and library holidays are counted as late days.', 'শুক্রবার আর লাইব্রেরির ছুটিও দেরির দিন হিসেবে গোনা হচ্ছে।'), feedback: b('Right: `DAYS.between` counts calendar days. Loop over the dates and skip Fridays and holidays.', 'ঠিক: `DAYS.between` ক্যালেন্ডারের দিন গোনে। তারিখগুলোর ওপর লুপ চালিয়ে শুক্রবার আর ছুটি বাদ দাও।') },
        { id: 'cap', correct: true, text: b('The fine is never capped at the book’s price.', 'জরিমানা কখনো বইয়ের দামে আটকায় না।'), feedback: b('Right: the method doesn’t even know which book it is.', 'ঠিক: মেথডটা জানেই না বইটা কোনটা।') },
        { id: 'type', correct: true, text: b('Any other member type (say "staff") silently gets the teacher rate, and the public `type` string can hold anything.', 'অন্য যেকোনো ধরনের সদস্য (ধরো "staff") চুপচাপ শিক্ষকের রেট পায়, আর public `type` স্ট্রিংয়ে যা খুশি রাখা যায়।'), feedback: b('Right: a “staff” member was charged ৳2 a day. Give each member class its own rate (polymorphism) and keep fields private (encapsulation).', 'ঠিক: “staff” সদস্যের কাছ থেকে দিনে ২ টাকা নেওয়া হয়েছে। প্রতিটা সদস্য ক্লাসকে নিজের রেট দাও (পলিমরফিজম) আর ফিল্ড private রাখো (এনক্যাপসুলেশন)।') },
        { id: 'hours', correct: false, text: b('`ChronoUnit.DAYS.between` returns hours, so fines are 24 times too high.', '`ChronoUnit.DAYS.between` ঘণ্টা ফেরত দেয়, তাই জরিমানা ২৪ গুণ বেশি আসে।'), feedback: b('No: it returns the number of whole days between the two dates.', 'না: এটা দুই তারিখের মধ্যে পুরো দিনের সংখ্যা ফেরত দেয়।') },
        { id: 'long', correct: false, text: b('A method can’t return `long` when it multiplies by an `int`.', '`int` দিয়ে গুণ করলে মেথড `long` ফেরত দিতে পারে না।'), feedback: b('No: `days * 5` is a `long`. It compiles and runs.', 'না: `days * 5` একটা `long`। কম্পাইল হয়, চলেও।') },
      ],
      after: [{ from: 'tanvir', at: '11:45', text: b('Good review. A classic code smell: a chain of `if (type.equals(...))`. Every new member type means editing this method; a rate per member class avoids that.', 'ভালো রিভিউ। পরিচিত একটা code smell: `if (type.equals(...))`-এর চেইন। প্রতিটা নতুন সদস্য-ধরনের জন্য এই মেথড বদলাতে হয়; প্রতিটা সদস্য ক্লাসের নিজের রেট থাকলে সেটা লাগে না।') }],
      trap: { kind: 'ai', text: b('The AI’s class compiled and was right for one late student, but broke on early returns, holidays, the cap and new member types.', 'এআই-এর ক্লাস কম্পাইল হয়েছে আর দেরি করা একজন শিক্ষার্থীর জন্য ঠিকও ছিল, কিন্তু আগে ফেরত, ছুটি, সর্বোচ্চ সীমা আর নতুন সদস্য-ধরনে ভেঙে গেছে।') },
      lesson: b('Review AI code against every rule and every type it must handle; one working example proves little.', 'এআই-এর কোড প্রতিটা নিয়ম আর প্রতিটা ধরনের সঙ্গে মিলিয়ে দেখো; একটা উদাহরণে চলা খুব কমই প্রমাণ করে।'),
    },
    {
      id: 'tests', kind: 'multi', skills: ['quality'],
      title: b('Choosing unit tests', 'unit test বাছাই'),
      messages: [
        { from: 'mitu', at: '13:20', text: b('Which unit tests will you add?', 'কোন unit test-গুলো যোগ করবে?') },
      ],
      prompt: b('Pick the tests worth writing. Select all that apply.', 'যে টেস্টগুলো লেখার মতো, সেগুলো বেছে নাও। যতগুলো খাটে, সব।'),
      options: [
        { id: 'early', correct: true, text: b('Returned before the due date: the fine is ৳0.', 'নির্ধারিত তারিখের আগে ফেরত: জরিমানা ০ টাকা।'), feedback: b('Yes: it catches the negative fine.', 'হ্যাঁ: ঋণাত্মক জরিমানা ধরা পড়ে।') },
        { id: 'friday', correct: true, text: b('A loan that runs over a Friday and a library holiday, with the late days counted by hand.', 'এমন ধার যার মধ্যে একটা শুক্রবার আর একটা লাইব্রেরি ছুটি পড়ে, দেরির দিন হাতে গোনা।'), feedback: b('Yes: it proves the skipped days are really skipped.', 'হ্যাঁ: বাদ দেওয়ার দিনগুলো সত্যিই বাদ যাচ্ছে কি না প্রমাণ করে।') },
        { id: 'cap', correct: true, text: b('A fine that would be more than the book’s price.', 'এমন জরিমানা যা বইয়ের দামের চেয়ে বেশি হতো।'), feedback: b('Yes: the cap must apply.', 'হ্যাঁ: সর্বোচ্চ সীমা খাটতে হবে।') },
        { id: 'waiver', correct: true, text: b('A teacher’s book due on 30 December and returned on 3 January.', 'শিক্ষকের একটা বই, ফেরতের তারিখ ৩০ ডিসেম্বর, ফেরত দিলেন ৩ জানুয়ারি।'), feedback: b('Yes: it crosses the waiver date, so only the days up to 31 December may be charged.', 'হ্যাঁ: এটা মওকুফের তারিখ পার হয়, তাই শুধু ৩১ ডিসেম্বর পর্যন্ত দিনগুলোর টাকা লাগবে।') },
        { id: 'now', correct: false, text: b('Use `LocalDate.now()` in the tests so they use real dates.', 'টেস্টে `LocalDate.now()` ব্যবহার করো, যাতে আসল তারিখ থাকে।'), feedback: b('No: the result would change every day and the tests would be unreliable. Use fixed dates.', 'না: প্রতিদিন ফলাফল বদলাবে আর টেস্টগুলো অনির্ভরযোগ্য হবে। নির্দিষ্ট তারিখ ব্যবহার করো।') },
        { id: 'getters', correct: false, text: b('A test for every getter and setter.', 'প্রতিটা getter আর setter-এর জন্য একটা করে টেস্ট।'), feedback: b('No: they take time and catch almost nothing. Test the rules.', 'না: সময় নেয় অথচ প্রায় কিছুই ধরে না। নিয়মগুলো টেস্ট করো।') },
      ],
      after: [{ from: 'mitu', at: '14:30', text: b('The member import has 40 people with type “staff” (office employees). The ticket only covers students and teachers.', 'সদস্যদের ইমপোর্টে ৪০ জনের ধরন “staff” (অফিসের কর্মচারী)। টিকিটে শুধু শিক্ষার্থী আর শিক্ষকের কথা আছে।') }],
      trap: { kind: 'quality', text: b('Tests of one ordinary late return would pass while early returns, holidays, the cap and the waiver stayed wrong.', 'সাধারণ একটা দেরির ফেরতের টেস্ট pass করত, অথচ আগে ফেরত, ছুটি, সর্বোচ্চ সীমা আর মওকুফ ভুলই থেকে যেত।') },
      lesson: b('Test each rule at its edges with fixed dates and hand-worked answers.', 'প্রতিটা নিয়ম তার সীমায় টেস্ট করো, নির্দিষ্ট তারিখ আর হাতে হিসাব করা উত্তর দিয়ে।'),
    },
    {
      id: 'staff', kind: 'choose', skills: ['clarify', 'communicate'],
      title: b('A member type nobody mentioned', 'যে সদস্য-ধরনের কথা কেউ বলেনি'),
      messages: [],
      prompt: b('Forty “staff” members appear, and the ticket doesn’t cover them. What do you do?', 'চল্লিশজন “staff” সদস্য পাওয়া গেছে, আর টিকিটে তাঁদের কথা নেই। কী করবে?'),
      options: [
        { id: 'teacher', text: b('Treat staff like teachers; they’re employees too.', 'staff-দের শিক্ষকের মতো ধরো; তাঁরাও তো কর্মচারী।'), score: { clarify: 0, communicate: 0 },
          feedback: b('A guess about money. If it’s wrong, 40 people are charged the wrong amount.', 'টাকার ব্যাপারে আন্দাজ। ভুল হলে ৪০ জনের কাছ থেকে ভুল টাকা নেওয়া হবে।'),
          replies: [{ from: 'imran', at: '16:30', text: b('The library head says staff should pay the student rate. Some were already charged ৳2 a day.', 'লাইব্রেরি প্রধান বলছেন staff-রা শিক্ষার্থীর রেটে দেবেন। কয়েকজনের কাছ থেকে ইতিমধ্যে দিনে ২ টাকা করে নেওয়া হয়েছে।') }] },
        { id: 'propose', text: b('Message Farhana: “40 members are ‘staff’. Proposal: the student rate (৳5) until the library decides; I’ll add a Staff class so changing it is one line. OK?”', 'ফারহানাকে লেখো: “৪০ জন সদস্যের ধরন ‘staff’। প্রস্তাব: লাইব্রেরি সিদ্ধান্ত না নেওয়া পর্যন্ত শিক্ষার্থীর রেট (৫ টাকা); একটা Staff ক্লাস যোগ করব, যাতে বদলাতে এক লাইন লাগে। ঠিক আছে?”'), score: { clarify: 2, communicate: 2 },
          feedback: b('You gave the number of people affected, a safe proposal and a design that makes the final answer cheap to apply.', 'তুমি কতজন প্রভাবিত তা বলেছ, একটা নিরাপদ প্রস্তাব দিয়েছ, আর এমন ডিজাইন রেখেছ যাতে চূড়ান্ত উত্তর বসানো সহজ।'),
          replies: [{ from: 'farhana', at: '14:50', text: b('Yes, the student rate for staff. I’ll confirm with the library this week.', 'হ্যাঁ, staff-দের শিক্ষার্থীর রেট। এই সপ্তাহে লাইব্রেরির সঙ্গে নিশ্চিত হয়ে নেব।') }] },
        { id: 'block', text: b('Throw an exception for unknown types so staff can’t borrow books.', 'অজানা ধরনের জন্য exception ছুড়ে দাও, যাতে staff-রা বই নিতে না পারেন।'), score: { clarify: 0, communicate: 0 },
          feedback: b('You have changed who can use the library without asking anyone.', 'কাউকে না জিজ্ঞেস করেই তুমি ঠিক করে দিলে কারা লাইব্রেরি ব্যবহার করতে পারবেন।'),
          replies: [{ from: 'mitu', at: '15:40', text: b('Staff at the counter get an error and can’t borrow. The librarian is calling.', 'কাউন্টারে staff-রা এরর পাচ্ছেন, বই নিতে পারছেন না। লাইব্রেরিয়ান ফোন করছেন।') }] },
        { id: 'tanvir', text: b('Ask Tanvir how to model staff in the class hierarchy.', 'ক্লাস হায়ারার্কিতে staff-দের কীভাবে রাখবে, তানভীরকে জিজ্ঞেস করো।'), score: { clarify: 1, communicate: 1 },
          feedback: b('A good design question, but the rate is a policy decision for Farhana.', 'ডিজাইনের ভালো প্রশ্ন, কিন্তু রেট ঠিক করা ফারহানার নীতিগত সিদ্ধান্ত।'),
          replies: [{ from: 'tanvir', at: '14:45', text: b('A Staff subclass is easy. The rate isn’t my call; ask Farhana.', 'Staff সাবক্লাস বানানো সহজ। রেট ঠিক করা আমার কাজ না; ফারহানাকে জিজ্ঞেস করো।') }] },
      ],
      trap: { kind: 'incomplete', text: b('The data had a member type the brief never mentioned.', 'ডেটায় এমন একটা সদস্য-ধরন ছিল যার কথা ব্রিফে কখনো বলা হয়নি।') },
      lesson: b('When the data has a case the rules don’t cover, propose a safe default and make the final decision easy to apply.', 'ডেটায় নিয়মের বাইরের কোনো কেস পেলে একটা নিরাপদ প্রস্তাব দাও, আর চূড়ান্ত সিদ্ধান্ত যেন সহজে বসানো যায় এমনভাবে বানাও।'),
    },
    {
      id: 'update', kind: 'choose', skills: ['communicate'],
      title: b('Your status update', 'তোমার স্ট্যাটাস আপডেট'),
      messages: [{ from: 'farhana', at: '17:00', text: b('Where are we on fines?', 'জরিমানার কাজ কোথায় আছে?') }],
      prompt: b('Which update do you send?', 'কোন আপডেটটা পাঠাবে?'),
      options: [
        { id: 'done', text: b('“Fines are done.”', '“জরিমানার কাজ শেষ।”'), score: { communicate: 0 },
          feedback: b('Farhana can’t see the rates, the waiver or the open staff question.', 'ফারহানা রেট, মওকুফ বা staff নিয়ে খোলা প্রশ্ন, কিছুই দেখতে পাচ্ছেন না।') },
        { id: 'clear', text: b('“Fine calculation is ready for review. Each member class has its own rate: student ৳5, teacher ৳2 until 31 December then ৳0, staff ৳5 for now as you confirmed. Late days skip Fridays and library holidays; fines are capped at the book’s price; early returns cost ৳0. Tests use fixed dates, including a teacher loan across 1 January. Open: the library’s final word on staff.”', '“জরিমানার হিসাব রিভিউর জন্য রেডি। প্রতিটা সদস্য ক্লাসের নিজের রেট: শিক্ষার্থী ৫ টাকা, শিক্ষক ৩১ ডিসেম্বর পর্যন্ত ২ টাকা তারপর ০, staff আপাতত ৫ টাকা, যেমন আপনি নিশ্চিত করেছেন। দেরির দিন থেকে শুক্রবার আর লাইব্রেরির ছুটি বাদ; জরিমানা বইয়ের দাম পর্যন্ত; আগে ফেরত দিলে ০ টাকা। টেস্টে নির্দিষ্ট তারিখ ব্যবহার করেছি, ১ জানুয়ারি পার হওয়া শিক্ষকের ধারসহ। বাকি: staff নিয়ে লাইব্রেরির চূড়ান্ত কথা।”'), score: { communicate: 2 },
          feedback: b('Rules, evidence and the open question, readable in half a minute.', 'নিয়ম, প্রমাণ আর খোলা প্রশ্ন, আধা মিনিটে পড়ে ফেলা যায়।') },
        { id: 'uml', text: b('A UML class diagram of the new classes, with no text.', 'নতুন ক্লাসগুলোর একটা UML ক্লাস ডায়াগ্রাম, কোনো লেখা ছাড়া।'), score: { communicate: 1 },
          feedback: b('Helpful for reviewers, but it doesn’t say what was decided, tested or still open.', 'রিভিউয়ারদের কাজে লাগে, কিন্তু কী সিদ্ধান্ত হলো, কী টেস্ট হলো বা কী বাকি, তা বলে না।') },
      ],
      trap: { kind: 'update', text: b('A rule with a date and an open question needs to be stated, not left for your lead to discover.', 'তারিখওয়ালা একটা নিয়ম আর একটা খোলা প্রশ্ন স্পষ্ট করে বলা দরকার, লিড নিজে খুঁজে বের করবেন এমনভাবে রেখে দেওয়া না।') },
      lesson: b('State the rules you implemented, the evidence, and what is still open.', 'কোন নিয়মগুলো বানিয়েছ, প্রমাণ কী, আর কী এখনো বাকি, স্পষ্ট করে বলো।'),
    },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// Project 4: Computer graphics, a campus map drawn on an HTML canvas.
// ─────────────────────────────────────────────────────────────────────────────
const campusMap: Project = {
  id: 'campus-map-graphics',
  free: false,
  track: b('Computer graphics · JavaScript', 'কম্পিউটার গ্রাফিক্স · JavaScript'),
  title: b('The campus map', 'ক্যাম্পাস ম্যাপ'),
  role: b('Graphics programming intern', 'গ্রাফিক্স প্রোগ্রামিং ইন্টার্ন'),
  company: 'Nodi Labs',
  minutes: 15,
  summary: b(
    'Draw an interactive campus map on an HTML canvas from the surveyor’s coordinates. The brief skips units and screen sizes, admissions and your lead want different orientations, and the AI’s drawing code flips and stretches the map.',
    'সার্ভেয়ারের কোঅর্ডিনেট থেকে HTML canvas-এ একটা ইন্টারঅ্যাকটিভ ক্যাম্পাস ম্যাপ আঁকো। ব্রিফে একক আর স্ক্রিনের মাপের কথা নেই, অ্যাডমিশন আর তোমার লিড দুই রকম দিক চান, আর এআই-এর আঁকার কোড ম্যাপটাকে উল্টে দেয় আর টেনে লম্বা করে।'),
  team: ['farhana', 'tanvir', 'mitu', 'imran', 'ai'],
  steps: [
    {
      id: 'brief', kind: 'choose', skills: ['clarify'],
      title: b('The brief', 'কাজের ব্রিফ'),
      messages: [
        { from: 'farhana', at: '09:00', text: b('Admissions wants an interactive campus map on the website. The surveyor sent the building outlines as coordinates. Please draw them on a canvas, with zoom.', 'অ্যাডমিশন ওয়েবসাইটে একটা ইন্টারঅ্যাকটিভ ক্যাম্পাস ম্যাপ চায়। সার্ভেয়ার বিল্ডিংগুলোর আউটলাইন কোঅর্ডিনেট হিসেবে পাঠিয়েছেন। canvas-এ সেগুলো এঁকে দাও, zoom সহ।') },
      ],
      prompt: b('What do you do first?', 'প্রথমে কী করবে?'),
      options: [
        { id: 'code', text: b('Start drawing the polygons; you can fix details later.', 'পলিগনগুলো আঁকা শুরু করো; খুঁটিনাটি পরে ঠিক করা যাবে।'), score: { clarify: 0 },
          feedback: b('Coordinates without units, an origin and an axis direction can be drawn in many wrong ways.', 'একক, মূলবিন্দু আর অক্ষের দিক না জেনে কোঅর্ডিনেট অনেকভাবে ভুল আঁকা যায়।'),
          replies: [{ from: 'farhana', at: '12:20', text: b('Forgot to say: coordinates are metres from the south-west gate, with y pointing north. And it mustn’t look stretched on phones.', 'বলতে ভুলে গেছি: কোঅর্ডিনেটগুলো দক্ষিণ-পশ্চিম গেট থেকে মিটারে, y উত্তরদিকে। আর ফোনে যেন টানা-লম্বা না দেখায়।') }] },
        { id: 'ask', text: b('Ask: What units and origin do the coordinates use, and which way does y point? Must the map keep its shape on phones? Should zoom follow the pointer?', 'জিজ্ঞেস করো: কোঅর্ডিনেটের একক আর মূলবিন্দু কী, y কোন দিকে? ফোনে কি ম্যাপের আকার ঠিক থাকতে হবে? zoom কি পয়েন্টার অনুসরণ করবে?'), score: { clarify: 2 },
          feedback: b('Units, origin, axis direction, aspect ratio and zoom behaviour: the five things a coordinate transform needs.', 'একক, মূলবিন্দু, অক্ষের দিক, aspect ratio আর zoom-এর আচরণ: কোঅর্ডিনেট ট্রান্সফর্মে ঠিক এই পাঁচটা জিনিসই লাগে।'),
          replies: [{ from: 'farhana', at: '09:15', text: b('Metres from the south-west gate, y pointing north. The map must keep its shape on any screen. Zoom around the mouse or finger, like Google Maps.', 'দক্ষিণ-পশ্চিম গেট থেকে মিটারে, y উত্তরদিকে। যেকোনো স্ক্রিনে ম্যাপের আকার ঠিক থাকতে হবে। zoom হবে মাউস বা আঙুলের জায়গা ঘিরে, Google Maps-এর মতো।') }] },
        { id: 'file', text: b('Open the surveyor’s file and guess the units from the numbers.', 'সার্ভেয়ারের ফাইল খুলে সংখ্যা দেখে একক আন্দাজ করো।'), score: { clarify: 1 },
          feedback: b('A number like 120.5 could be metres or feet, and the file can’t tell you how it should look on screen.', '১২০.৫-এর মতো সংখ্যা মিটারও হতে পারে, ফুটও হতে পারে, আর স্ক্রিনে কেমন দেখাবে ফাইল তা বলতে পারে না।'),
          replies: [{ from: 'tanvir', at: '10:00', text: b('Careful, the last surveyor file was in feet. Ask Farhana.', 'সাবধান, আগের সার্ভেয়ার ফাইলটা ফুটে ছিল। ফারহানাকে জিজ্ঞেস করো।') }] },
        { id: 'library', text: b('Ask Tanvir which map library to install.', 'কোন ম্যাপ লাইব্রেরি ইনস্টল করবে, তানভীরকে জিজ্ঞেস করো।'), score: { clarify: 1 },
          feedback: b('A library still needs the units and orientation, and this ticket asks for a hand-drawn canvas.', 'লাইব্রেরি নিলেও একক আর দিক জানতে হয়, আর এই টিকিটে নিজে canvas-এ আঁকার কথা বলা আছে।'),
          replies: [{ from: 'tanvir', at: '09:30', text: b('No library for this one; it’s a few dozen buildings. Ask Farhana about the coordinate system.', 'এটার জন্য লাইব্রেরি লাগবে না, কয়েক ডজন বিল্ডিং মাত্র। কোঅর্ডিনেট সিস্টেমের ব্যাপারে ফারহানাকে জিজ্ঞেস করো।') }] },
      ],
      trap: { kind: 'incomplete', text: b('The brief gave no units, origin, axis direction or screen requirements.', 'ব্রিফে কোনো একক, মূলবিন্দু, অক্ষের দিক বা স্ক্রিনের চাহিদা ছিল না।') },
      lesson: b('Before drawing data, pin down its coordinate system: units, origin, axis directions and how it must fit the screen.', 'ডেটা আঁকার আগে তার কোঅর্ডিনেট সিস্টেম ঠিক করে নাও: একক, মূলবিন্দু, অক্ষের দিক, আর স্ক্রিনে কীভাবে বসবে।'),
    },
    {
      id: 'orientation', kind: 'choose', skills: ['conflict', 'communicate'],
      title: b('Which way is up?', 'কোন দিক ওপরে?'),
      messages: [
        { from: 'imran', at: '10:30', text: b('Admissions wants the map turned like the printed brochure, with the main road horizontal. That’s about 30° from north.', 'অ্যাডমিশন চায় ম্যাপটা ছাপানো ব্রোশিওরের মতো ঘোরানো থাকুক, মূল রাস্তা আড়াআড়ি। সেটা উত্তর থেকে প্রায় ৩০°।') },
      ],
      prompt: b('Farhana’s ticket says “north up”. Admissions wants the brochure view, turned 30°. What do you do?', 'ফারহানার টিকিটে লেখা “উত্তর ওপরে”। অ্যাডমিশন চায় ৩০° ঘোরানো ব্রোশিওরের মতো দৃশ্য। কী করবে?'),
      options: [
        { id: 'rotate', text: b('Rotate it; admissions is the client.', 'ঘুরিয়ে দাও; অ্যাডমিশনই তো ক্লায়েন্ট।'), score: { conflict: 0, communicate: 0 },
          feedback: b('Admissions may be right, but your lead may have a reason for north up, and neither knows about the other’s view.', 'অ্যাডমিশন হয়তো ঠিক, কিন্তু “উত্তর ওপরে” রাখার পেছনে তোমার লিডেরও কারণ থাকতে পারে, আর কেউই অন্যজনের মত জানেন না।'),
          replies: [{ from: 'mitu', at: '15:40', text: b('Visitors say the map doesn’t match the north arrows on the campus signs.', 'দর্শনার্থীরা বলছেন ম্যাপটা ক্যাম্পাসের সাইনবোর্ডের উত্তর-তীরের সঙ্গে মিলছে না।') }, { from: 'farhana', at: '16:00', text: b('Let’s use the brochure view by default, with a “North up” button. Please raise these things with me first.', 'ডিফল্টে ব্রোশিওর ভিউ থাকুক, সঙ্গে “উত্তর ওপরে” বাটন। এসব আগে আমার সঙ্গে আলোচনা কোরো।') }] },
        { id: 'north', text: b('Keep north up; that’s what the ticket says.', 'উত্তর ওপরেই রাখো; টিকিটে তাই লেখা।'), score: { conflict: 0, communicate: 0 },
          feedback: b('Admissions’ wish is real information; the owner should decide with both views on the table.', 'অ্যাডমিশনের চাওয়াটা একটা আসল তথ্য; দুটো দৃশ্য সামনে রেখে মালিকের সিদ্ধান্ত নেওয়া উচিত।'),
          replies: [{ from: 'imran', at: '15:00', text: b('Admissions says the map is “sideways” compared with every brochure we print.', 'অ্যাডমিশন বলছে আমাদের ছাপানো সব ব্রোশিওরের তুলনায় ম্যাপটা “কাত হয়ে” আছে।') }, { from: 'farhana', at: '15:15', text: b('Brochure view by default, with a “North up” button, please.', 'ডিফল্টে ব্রোশিওর ভিউ, সঙ্গে “উত্তর ওপরে” বাটন, প্লিজ।') }] },
        { id: 'thread', text: b('Post screenshots of both views in the ticket thread, tag Farhana and Imran, and ask Farhana which one is the default.', 'টিকিট থ্রেডে দুটো ভিউয়ের স্ক্রিনশট দাও, ফারহানা আর ইমরানকে ট্যাগ করো, আর কোনটা ডিফল্ট হবে ফারহানার কাছে জানতে চাও।'), score: { conflict: 2, communicate: 2 },
          feedback: b('Screenshots make a visual choice easy to decide, and the decision is written in the thread.', 'স্ক্রিনশট থাকলে দেখার বিষয়ে সিদ্ধান্ত নেওয়া সহজ হয়, আর সিদ্ধান্তটা থ্রেডে লেখা থাকে।'),
          replies: [{ from: 'farhana', at: '10:45', text: b('Brochure view by default, with a “North up” button for people following the campus signs. Ticket updated.', 'ডিফল্টে ব্রোশিওর ভিউ, আর যাঁরা ক্যাম্পাসের সাইনবোর্ড দেখে চলেন তাঁদের জন্য “উত্তর ওপরে” বাটন। টিকিট আপডেট করেছি।') }] },
        { id: 'both', text: b('Show both maps side by side so nobody has to choose.', 'দুটো ম্যাপ পাশাপাশি দেখাও, যাতে কাউকে বাছতে না হয়।'), score: { conflict: 1, communicate: 0 },
          feedback: b('Two maps on a phone screen are each half the size, and the decision still isn’t made.', 'ফোনের স্ক্রিনে দুটো ম্যাপ মানে প্রতিটা অর্ধেক মাপের, আর সিদ্ধান্তও নেওয়া হলো না।'),
          replies: [{ from: 'imran', at: '14:00', text: b('On phones both maps are tiny. Admissions doesn’t like it.', 'ফোনে দুটো ম্যাপই খুব ছোট। অ্যাডমিশনের পছন্দ হয়নি।') }, { from: 'farhana', at: '14:20', text: b('One map: brochure view by default, plus a “North up” button.', 'একটাই ম্যাপ: ডিফল্টে ব্রোশিওর ভিউ, সঙ্গে “উত্তর ওপরে” বাটন।') }] },
      ],
      trap: { kind: 'conflict', text: b('Your lead’s ticket and the client team wanted different map orientations.', 'তোমার লিডের টিকিট আর ক্লায়েন্টের টিম দুই রকম দিকে ম্যাপ চেয়েছিল।') },
      lesson: b('For visual choices, show the options side by side to the decision owner and get one written answer.', 'দেখার বিষয়ের সিদ্ধান্তে বিকল্পগুলো পাশাপাশি দেখিয়ে মালিকের কাছ থেকে একটা লিখিত উত্তর নাও।'),
    },
    {
      id: 'ai-transform', kind: 'multi', skills: ['verify'],
      title: b('The AI assistant’s transform', 'এআই সহকারীর ট্রান্সফর্ম'),
      aiAsk: b('Write JavaScript that converts the surveyor’s coordinates to canvas pixels, with mouse-wheel zoom.', 'সার্ভেয়ারের কোঅর্ডিনেটকে canvas-এর পিক্সেলে বদলানোর JavaScript লিখে দাও, মাউস-হুইল zoom সহ।'),
      messages: [
        { from: 'ai', at: '11:00', text: b('Here’s a compact transform that fills the canvas perfectly.', 'এই নাও ছোট্ট একটা ট্রান্সফর্ম, canvas পুরোপুরি ভরে দেয়।'), codeLang: 'javascript',
          code: [
            'function toScreen(x, y, canvas, bounds) {',
            '  const sx = canvas.width / (bounds.maxX - bounds.minX);',
            '  const sy = canvas.height / (bounds.maxY - bounds.minY);',
            '  return [(x - bounds.minX) * sx * zoom, (y - bounds.minY) * sy * zoom];',
            '}',
            '',
            'canvas.onwheel = (e) => {',
            '  zoom *= e.deltaY < 0 ? 1.1 : 0.9;',
            '  draw();',
            '};',
          ].join('\n') },
      ],
      prompt: b('Review the AI’s code against the requirements. Which problems are really there? Select all that apply.', 'চাহিদার সঙ্গে এআই-এর কোড মিলিয়ে দেখো। আসলেই কোন সমস্যাগুলো আছে? যতগুলো খাটে, সব বেছে নাও।'),
      options: [
        { id: 'flip', correct: true, text: b('y is not flipped: on a canvas y grows downwards, so north ends up at the bottom and the map is mirrored.', 'y উল্টানো হয়নি: canvas-এ y নিচের দিকে বাড়ে, তাই উত্তর নিচে চলে যায় আর ম্যাপটা আয়নার মতো উল্টো হয়।'), feedback: b('Right: use (maxY − y) for the vertical position.', 'ঠিক: উল্লম্ব অবস্থানের জন্য (maxY − y) নাও।') },
        { id: 'stretch', correct: true, text: b('Separate x and y scales stretch the map to the canvas shape, so square buildings look tall on phones.', 'x আর y-এর আলাদা স্কেল ম্যাপকে canvas-এর আকারে টেনে দেয়, তাই ফোনে বর্গাকার বিল্ডিং লম্বা দেখায়।'), feedback: b('Right: on a 360 × 640 phone, a 100 m square became 90 × 320 px. Use one scale: the smaller of the two.', 'ঠিক: ৩৬০ × ৬৪০ ফোনে ১০০ মিটারের বর্গটা ৯০ × ৩২০ পিক্সেল হয়েছে। একটাই স্কেল নাও: দুটোর মধ্যে যেটা ছোট।') },
        { id: 'anchor', correct: true, text: b('Zoom scales around the top-left corner, so the place under the pointer slides away.', 'zoom হয় ওপরের-বাম কোনা ঘিরে, তাই পয়েন্টারের নিচের জায়গাটা সরে যায়।'), feedback: b('Right: shift the view so the point under the pointer stays put while the scale changes.', 'ঠিক: স্কেল বদলানোর সময় view এমনভাবে সরাও, যাতে পয়েন্টারের নিচের বিন্দুটা জায়গায় থাকে।') },
        { id: 'drift', correct: true, text: b('Zooming in once and out once doesn’t return to the same scale (1.1 × 0.9 = 0.99).', 'একবার zoom in আর একবার zoom out করলে আগের স্কেলে ফেরে না (১.১ × ০.৯ = ০.৯৯)।'), feedback: b('Right: after many scrolls the map slowly shrinks. Use 1.1 and 1 / 1.1.', 'ঠিক: অনেকবার স্ক্রল করলে ম্যাপ ধীরে ধীরে ছোট হয়। ১.১ আর ১ / ১.১ ব্যবহার করো।') },
        { id: 'polygon', correct: false, text: b('A canvas can’t draw polygons, so buildings must be images.', 'canvas-এ পলিগন আঁকা যায় না, তাই বিল্ডিংগুলো ছবি হতে হবে।'), feedback: b('No: `beginPath`, `lineTo` and `fill` draw any polygon.', 'না: `beginPath`, `lineTo` আর `fill` দিয়ে যেকোনো পলিগন আঁকা যায়।') },
        { id: 'slow', correct: false, text: b('Computing the scale for every point will make the map too slow.', 'প্রতিটা বিন্দুর জন্য স্কেল হিসাব করলে ম্যাপ খুব ধীর হয়ে যাবে।'), feedback: b('No: a few thousand divisions take well under a millisecond. Correctness is the problem here.', 'না: কয়েক হাজার ভাগ করতে এক মিলিসেকেন্ডেরও অনেক কম সময় লাগে। এখানে সমস্যা সঠিকতায়।') },
      ],
      after: [{ from: 'tanvir', at: '11:35', text: b('Nice. Note it has no rotation either, and we now need the 30° brochure view. Keep translate, flip, rotate and scale in one transform.', 'ভালো। খেয়াল করো এতে কোনো rotation-ও নেই, অথচ এখন ৩০° ব্রোশিওর ভিউ লাগবে। translate, flip, rotate আর scale এক ট্রান্সফর্মে রাখো।') }],
      trap: { kind: 'ai', text: b('The AI’s transform filled the canvas, but mirrored the map, stretched it and zoomed around the wrong point.', 'এআই-এর ট্রান্সফর্ম canvas ভরে দিয়েছে, কিন্তু ম্যাপটা উল্টো করেছে, টেনে লম্বা করেছে, আর ভুল বিন্দু ঘিরে zoom করেছে।') },
      lesson: b('Check graphics code with a shape whose correct look you know (a square, a north arrow) on more than one screen size.', 'গ্রাফিক্সের কোড এমন একটা আকার দিয়ে যাচাই করো যার ঠিক চেহারা তুমি জানো (একটা বর্গ, একটা উত্তর-তীর), আর একাধিক স্ক্রিন সাইজে।'),
    },
    {
      id: 'checks', kind: 'multi', skills: ['quality'],
      title: b('Before review', 'রিভিউর আগে'),
      messages: [
        { from: 'mitu', at: '13:00', text: b('What will you check before review?', 'রিভিউর আগে কী কী যাচাই করবে?') },
      ],
      prompt: b('Pick the checks worth doing. Select all that apply.', 'যে যাচাইগুলো করার মতো, সেগুলো বেছে নাও। যতগুলো খাটে, সব।'),
      options: [
        { id: 'square', correct: true, text: b('A 100 m square building drawn on a phone-shaped and a wide canvas: it must be square on both.', 'ফোনের মতো আর চওড়া, দুই রকম canvas-এ ১০০ মিটারের একটা বর্গাকার বিল্ডিং: দুটোতেই বর্গ থাকতে হবে।'), feedback: b('Yes: it catches the stretch bug.', 'হ্যাঁ: টেনে লম্বা করার বাগ ধরা পড়ে।') },
        { id: 'north', correct: true, text: b('With “North up” on, the north gate is at the top; in the brochure view, the main road is horizontal.', '“উত্তর ওপরে” চালু থাকলে উত্তরের গেট ওপরে; ব্রোশিওর ভিউতে মূল রাস্তা আড়াআড়ি।'), feedback: b('Yes: it checks the flip and the rotation.', 'হ্যাঁ: উল্টানো আর ঘোরানো দুটোই যাচাই হয়।') },
        { id: 'zoomback', correct: true, text: b('Zoom in 10 times and out 10 times: the view returns exactly.', '১০ বার zoom in আর ১০ বার zoom out: view ঠিক আগের জায়গায় ফেরে।'), feedback: b('Yes: it catches the drift.', 'হ্যাঁ: ধীরে ধীরে ছোট হওয়ার বাগ ধরা পড়ে।') },
        { id: 'pointer', correct: true, text: b('The building under the pointer stays under the pointer while zooming.', 'zoom করার সময় পয়েন্টারের নিচের বিল্ডিং পয়েন্টারের নিচেই থাকে।'), feedback: b('Yes: the zoom requirement from the brief.', 'হ্যাঁ: ব্রিফের zoom-এর চাহিদা।') },
        { id: 'laptop', correct: false, text: b('Check on your own laptop only; the code is the same everywhere.', 'শুধু নিজের ল্যাপটপে যাচাই করো; কোড তো সব জায়গায় একই।'), feedback: b('No: the stretch bug only shows on screens with a different shape.', 'না: টেনে লম্বা করার বাগ শুধু অন্য আকারের স্ক্রিনেই দেখা যায়।') },
        { id: 'filesize', correct: false, text: b('Compare the screenshot’s file size with yesterday’s.', 'স্ক্রিনশটের ফাইল সাইজ গতকালেরটার সঙ্গে মেলাও।'), feedback: b('No: file size says nothing about whether the shapes are right.', 'না: আকারগুলো ঠিক কি না, ফাইল সাইজ সে ব্যাপারে কিছুই বলে না।') },
      ],
      after: [{ from: 'mitu', at: '14:15', text: b('The surveyor added the new medical college site, 2 km away. With “fit to all buildings”, the main campus is now a tiny dot.', 'সার্ভেয়ার নতুন মেডিকেল কলেজের জায়গা যোগ করেছেন, ২ কিলোমিটার দূরে। “সব বিল্ডিং ধরে ফিট” করলে মূল ক্যাম্পাস এখন একটা ছোট্ট বিন্দু।') }],
      trap: { kind: 'quality', text: b('Looking at the map on one laptop would have hidden the stretch, the drift and the zoom bug.', 'একটা ল্যাপটপে ম্যাপ দেখলে টেনে লম্বা হওয়া, ধীরে ছোট হওয়া আর zoom-এর বাগ লুকিয়েই থাকত।') },
      lesson: b('Check visual output with known shapes, on several screen sizes, and test interactions both ways.', 'চেনা আকার দিয়ে, কয়েকটা স্ক্রিন সাইজে ভিজ্যুয়াল আউটপুট যাচাই করো, আর ইন্টারঅ্যাকশন দুই দিক থেকেই টেস্ট করো।'),
    },
    {
      id: 'farsite', kind: 'choose', skills: ['clarify', 'communicate'],
      title: b('A building far away', 'অনেক দূরের একটা বিল্ডিং'),
      messages: [],
      prompt: b('A far-away site makes the main campus tiny, and nobody said what the map should show first. What do you do?', 'অনেক দূরের একটা জায়গার কারণে মূল ক্যাম্পাস খুব ছোট দেখায়, আর ম্যাপ প্রথমে কী দেখাবে তা কেউ বলেননি। কী করবে?'),
      options: [
        { id: 'fit', text: b('Keep fitting everything; users can zoom in.', 'সবকিছু ধরে ফিট করাই রাখো; ব্যবহারকারী zoom করে নেবেন।'), score: { clarify: 0, communicate: 0 },
          feedback: b('Most visitors want the main campus. A map that opens on two dots looks broken at first glance.', 'বেশির ভাগ দর্শনার্থী মূল ক্যাম্পাস দেখতে চান। দুটো বিন্দু দিয়ে খোলা ম্যাপ প্রথম দেখায় ভাঙা মনে হয়।'),
          replies: [{ from: 'imran', at: '16:30', text: b('Admissions: “The map shows an empty screen with two dots.”', 'অ্যাডমিশন: “ম্যাপে একটা ফাঁকা স্ক্রিন আর দুটো বিন্দু দেখা যাচ্ছে।”') }] },
        { id: 'propose', text: b('Message Imran, copying Farhana: “Proposal: the map opens on the main campus, with an arrow and label pointing to the medical college that jumps there when tapped. OK?”', 'ইমরানকে লেখো, ফারহানাকে cc করে: “প্রস্তাব: ম্যাপ খুলবে মূল ক্যাম্পাসে, সঙ্গে মেডিকেল কলেজের দিকে একটা তীর আর লেবেল থাকবে, ট্যাপ করলে সেখানে চলে যাবে। ঠিক আছে?”'), score: { clarify: 2, communicate: 2 },
          feedback: b('A concrete proposal to the person who owns what visitors see, with your lead kept informed.', 'দর্শনার্থীরা কী দেখবেন তার মালিকের কাছে একটা নির্দিষ্ট প্রস্তাব, আর তোমার লিডকেও জানিয়ে রাখা।'),
          replies: [{ from: 'imran', at: '14:40', text: b('Love it. Do that.', 'দারুণ। এটাই করো।') }] },
        { id: 'drop', text: b('Leave the medical college out; it’s not on the main campus.', 'মেডিকেল কলেজ বাদ দাও; ওটা তো মূল ক্যাম্পাসে না।'), score: { clarify: 0, communicate: 0 },
          feedback: b('Quietly dropping part of the client’s data means admissions will find it missing later.', 'ক্লায়েন্টের ডেটার একটা অংশ চুপচাপ বাদ দিলে পরে অ্যাডমিশন দেখবে সেটা নেই।'),
          replies: [{ from: 'mitu', at: '16:00', text: b('Admissions asked where the medical college is on the map. It isn’t there.', 'অ্যাডমিশন জানতে চাইল ম্যাপে মেডিকেল কলেজ কোথায়। ওটা নেই।') }] },
        { id: 'tanvir', text: b('Ask Tanvir for the best fitting algorithm.', 'সবচেয়ে ভালো ফিট করার অ্যালগরিদম কোনটা, তানভীরকে জিজ্ঞেস করো।'), score: { clarify: 1, communicate: 1 },
          feedback: b('The maths is easy; what visitors see first is a product decision.', 'গণিতটা সহজ; দর্শনার্থীরা প্রথমে কী দেখবেন, সেটা প্রোডাক্টের সিদ্ধান্ত।'),
          replies: [{ from: 'tanvir', at: '14:30', text: b('Technically anything works. What should people see first? Ask Imran.', 'কারিগরিভাবে যেকোনোটাই করা যায়। মানুষ প্রথমে কী দেখবে? ইমরানকে জিজ্ঞেস করো।') }] },
      ],
      trap: { kind: 'incomplete', text: b('New data broke an assumption nobody had written down: that all buildings are close together.', 'নতুন ডেটা এমন একটা ধারণা ভেঙে দিয়েছে যা কেউ লিখে রাখেনি: সব বিল্ডিং কাছাকাছি।') },
      lesson: b('When new data breaks a hidden assumption, propose what users should see and get the owner’s answer.', 'নতুন ডেটা কোনো লুকানো ধারণা ভাঙলে ব্যবহারকারী কী দেখবেন তা প্রস্তাব করো, আর মালিকের উত্তর নাও।'),
    },
    {
      id: 'update', kind: 'choose', skills: ['communicate'],
      title: b('Your status update', 'তোমার স্ট্যাটাস আপডেট'),
      messages: [{ from: 'farhana', at: '17:00', text: b('Could you post an update for me and Imran?', 'আমার আর ইমরানের জন্য একটা আপডেট দেবে?') }],
      prompt: b('Which update do you post?', 'কোন আপডেটটা দেবে?'),
      options: [
        { id: 'done', text: b('“The map works.”', '“ম্যাপ চলছে।”'), score: { communicate: 0 },
          feedback: b('Works on what screens, with which view? Neither reader can tell.', 'কোন স্ক্রিনে, কোন ভিউতে চলছে? দুজন পাঠকের কেউই বুঝতে পারবেন না।') },
        { id: 'clear', text: b('“Campus map ready for review. One transform: metres → flip y → rotate 30° (brochure view, with a ‘North up’ button) → one uniform scale, so shapes keep their form on any screen. Zoom keeps the point under the pointer and returns exactly. It opens on the main campus with an arrow to the medical college, as Imran confirmed. Checked on 360 × 640, 768 × 1024 and 1920 × 1080. Open: building names in Bangla from admissions.”', '“ক্যাম্পাস ম্যাপ রিভিউর জন্য রেডি। একটাই ট্রান্সফর্ম: মিটার → y উল্টানো → ৩০° ঘোরানো (ব্রোশিওর ভিউ, সঙ্গে ‘উত্তর ওপরে’ বাটন) → একটাই স্কেল, তাই যেকোনো স্ক্রিনে আকার ঠিক থাকে। zoom পয়েন্টারের নিচের বিন্দু ধরে রাখে আর ঠিক আগের জায়গায় ফেরে। ইমরানের নিশ্চিত করা মতো ম্যাপ খোলে মূল ক্যাম্পাসে, মেডিকেল কলেজের দিকে তীরসহ। যাচাই করেছি ৩৬০ × ৬৪০, ৭৬৮ × ১০২৪ আর ১৯২০ × ১০৮০-তে। বাকি: অ্যাডমিশনের কাছ থেকে বিল্ডিংগুলোর বাংলা নাম।”'), score: { communicate: 2 },
          feedback: b('Both readers see what was decided, what was checked and what is still needed from admissions.', 'দুজন পাঠকই দেখতে পান কী সিদ্ধান্ত হলো, কী যাচাই হলো, আর অ্যাডমিশনের কাছ থেকে কী এখনো দরকার।') },
        { id: 'video', text: b('A screen recording of you zooming around, with no text.', 'তুমি zoom করে ঘুরে বেড়াচ্ছ এমন একটা স্ক্রিন রেকর্ডিং, কোনো লেখা ছাড়া।'), score: { communicate: 1 },
          feedback: b('Nice to watch, but it doesn’t say what was decided, which screens were checked or what is open.', 'দেখতে ভালো লাগে, কিন্তু কী সিদ্ধান্ত হলো, কোন স্ক্রিনে যাচাই হলো বা কী বাকি, তা বলে না।') },
      ],
      trap: { kind: 'update', text: b('A visual feature still needs a written update: decisions, screens checked and what is missing.', 'ভিজ্যুয়াল কাজেরও লিখিত আপডেট লাগে: সিদ্ধান্ত, কোন স্ক্রিনে যাচাই হলো, আর কী নেই।') },
      lesson: b('Write the update so both technical and non-technical readers can see the decisions and what is open.', 'আপডেট এমনভাবে লেখো যাতে কারিগরি আর অ-কারিগরি দুই ধরনের পাঠকই সিদ্ধান্ত আর বাকি কাজ দেখতে পান।'),
    },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// Project 5: Algorithms, the fastest route between a courier's hubs.
// ─────────────────────────────────────────────────────────────────────────────
const courierRoute: Project = {
  id: 'courier-route-algo',
  free: false,
  track: b('Algorithms · Python', 'অ্যালগরিদম · Python'),
  title: b('The fastest courier route', 'কুরিয়ারের দ্রুততম রুট'),
  role: b('Algorithms intern', 'অ্যালগরিদম ইন্টার্ন'),
  company: 'Nodi Labs',
  minutes: 15,
  summary: b(
    'Find the fastest route between a Dhaka courier’s hubs. The brief skips one-way roads and missing routes, the client says “shortest” while the ticket says “fastest”, and the AI’s Dijkstra is really a breadth-first search.',
    'ঢাকার এক কুরিয়ারের হাবগুলোর মধ্যে দ্রুততম রুট বের করো। ব্রিফে একমুখী রাস্তা আর রুট না থাকার কথা নেই, ক্লায়েন্ট বলেন “সবচেয়ে ছোট” অথচ টিকিটে “সবচেয়ে দ্রুত”, আর এআই-এর Dijkstra আসলে একটা breadth-first search।'),
  team: ['farhana', 'tanvir', 'mitu', 'imran', 'ai'],
  steps: [
    {
      id: 'brief', kind: 'choose', skills: ['clarify'],
      title: b('The brief', 'কাজের ব্রিফ'),
      messages: [
        { from: 'farhana', at: '09:00', text: b('A courier client wants the fastest route between any two of their 40 hubs in Dhaka. Road travel times are in roads.csv. Please write `fastest_route(start, end)`.', 'এক কুরিয়ার ক্লায়েন্ট ঢাকায় তাদের ৪০টা হাবের যেকোনো দুটোর মধ্যে দ্রুততম রুট চায়। রাস্তাগুলোর যাতায়াতের সময় roads.csv-তে আছে। `fastest_route(start, end)` লিখে দাও।') },
      ],
      prompt: b('What do you do first?', 'প্রথমে কী করবে?'),
      options: [
        { id: 'code', text: b('Implement Dijkstra straight away; it’s the textbook answer.', 'সরাসরি Dijkstra লিখে ফেলো; বইয়ের উত্তর তো এটাই।'), score: { clarify: 0 },
          feedback: b('The algorithm is probably right, but the brief doesn’t give the units, whether roads are one-way, what to return or what to do when there’s no route.', 'অ্যালগরিদম হয়তো ঠিক, কিন্তু ব্রিফে একক, রাস্তা একমুখী কি না, কী ফেরত দিতে হবে বা রুট না থাকলে কী হবে, কিছুই নেই।'),
          replies: [{ from: 'farhana', at: '12:00', text: b('Should have said: times are in minutes, some roads are one-way, return the time and the list of hubs, and say “no route” instead of crashing.', 'আগেই বলা উচিত ছিল: সময় মিনিটে, কিছু রাস্তা একমুখী, সময় আর হাবের তালিকা ফেরত দেবে, আর ক্র্যাশ না করে “no route” জানাবে।') }] },
        { id: 'ask', text: b('Ask: Are the times in minutes? Are any roads one-way? Should it return just the time, or the path too? What if there is no route?', 'জিজ্ঞেস করো: সময় কি মিনিটে? কোনো রাস্তা কি একমুখী? শুধু সময় ফেরত দেবে, নাকি পথটাও? রুট না থাকলে কী হবে?'), score: { clarify: 2 },
          feedback: b('Units, direction, output and the failure case: everything that changes how the algorithm is used.', 'একক, দিক, আউটপুট আর ব্যর্থ হওয়ার কেস: অ্যালগরিদম কীভাবে ব্যবহার হবে, তা বদলায় এমন সবকিছু।'),
          replies: [{ from: 'farhana', at: '09:15', text: b('Minutes. Some roads are one-way (the `oneway` column). Return the time and the list of hubs. If there’s no route, say so; don’t crash.', 'মিনিটে। কিছু রাস্তা একমুখী (`oneway` কলাম)। সময় আর হাবের তালিকা দুটোই ফেরত দেবে। রুট না থাকলে সেটা জানাবে; ক্র্যাশ করবে না।') }] },
        { id: 'csv', text: b('Open roads.csv and work out the rules from its columns.', 'roads.csv খুলে কলাম দেখে নিয়মগুলো বুঝে নাও।'), score: { clarify: 1 },
          feedback: b('The columns show a `oneway` flag, but not what the function must return or do when no route exists.', 'কলামে একটা `oneway` ফ্ল্যাগ দেখা যায়, কিন্তু ফাংশন কী ফেরত দেবে বা রুট না থাকলে কী করবে, তা দেখা যায় না।'),
          replies: [{ from: 'tanvir', at: '09:40', text: b('There’s a oneway column, yes. But what the function returns is Farhana’s call.', 'হ্যাঁ, oneway কলাম আছে। কিন্তু ফাংশন কী ফেরত দেবে, সেটা ফারহানার সিদ্ধান্ত।') }] },
        { id: 'bfs', text: b('Ask Tanvir whether BFS is enough.', 'BFS দিয়ে চলবে কি না, তানভীরকে জিজ্ঞেস করো।'), score: { clarify: 1 },
          feedback: b('A good technical question, but it comes after the rules. With weighted roads, BFS isn’t enough anyway.', 'ভালো কারিগরি প্রশ্ন, কিন্তু সেটা নিয়ম জানার পরে। রাস্তায় সময়ের ওজন থাকলে BFS এমনিতেও যথেষ্ট না।'),
          replies: [{ from: 'tanvir', at: '09:35', text: b('Roads take different times, so BFS won’t do; think Dijkstra. Get the rules from Farhana first.', 'রাস্তাগুলোতে আলাদা আলাদা সময় লাগে, তাই BFS চলবে না; Dijkstra ভাবো। আগে ফারহানার কাছ থেকে নিয়মগুলো নাও।') }] },
      ],
      trap: { kind: 'incomplete', text: b('The brief gave no units, no one-way rule, no output format and no failure case.', 'ব্রিফে কোনো একক, একমুখী রাস্তার নিয়ম, আউটপুটের ফরম্যাট বা ব্যর্থ হওয়ার কেস ছিল না।') },
      lesson: b('Knowing the right algorithm isn’t enough: ask about the units, the edge cases and what the caller needs back.', 'ঠিক অ্যালগরিদম জানা যথেষ্ট না: একক, এজ কেস আর যে ফাংশনটা ডাকবে তার কী ফেরত দরকার, তা জিজ্ঞেস করো।'),
    },
    {
      id: 'goal', kind: 'choose', skills: ['conflict', 'communicate'],
      title: b('Shortest or fastest?', 'সবচেয়ে ছোট, নাকি সবচেয়ে দ্রুত?'),
      messages: [
        { from: 'imran', at: '10:20', text: b('The client said they want the SHORTEST route, in km. Fuel is expensive.', 'ক্লায়েন্ট বলেছেন তাঁরা কিলোমিটারে সবচেয়ে ছোট রুট চান। জ্বালানির দাম অনেক।') },
      ],
      prompt: b('The ticket says fastest (minutes). Imran says shortest (km). What do you do?', 'টিকিটে আছে সবচেয়ে দ্রুত (মিনিট)। ইমরান বলছেন সবচেয়ে ছোট (কিলোমিটার)। কী করবে?'),
      options: [
        { id: 'km', text: b('Switch to km; the client pays.', 'কিলোমিটারে বদলে দাও; টাকা তো ক্লায়েন্ট দেয়।'), score: { conflict: 0, communicate: 0 },
          feedback: b('In Dhaka traffic the shortest road is often the slowest. If the client pays riders by time, this costs them more.', 'ঢাকার ট্রাফিকে সবচেয়ে ছোট রাস্তা অনেক সময় সবচেয়ে ধীর। ক্লায়েন্ট যদি রাইডারদের সময় ধরে টাকা দেন, এতে তাঁদের খরচ আরও বাড়বে।'),
          replies: [{ from: 'mitu', at: '15:30', text: b('Riders say the new routes go through Farmgate at rush hour and take 40 minutes longer.', 'রাইডাররা বলছেন নতুন রুটগুলো ব্যস্ত সময়ে ফার্মগেট দিয়ে যায় আর ৪০ মিনিট বেশি লাগে।') }, { from: 'farhana', at: '15:45', text: b('Riders are paid by time, so fastest it is. Please check with me before changing the goal.', 'রাইডাররা সময় ধরে টাকা পান, তাই দ্রুততমই থাকবে। লক্ষ্য বদলানোর আগে আমার সঙ্গে কথা বলো।') }] },
        { id: 'minutes', text: b('Keep minutes and ignore the message; the ticket is the ticket.', 'মিনিটই রাখো আর মেসেজটা উপেক্ষা করো; টিকিটই শেষ কথা।'), score: { conflict: 0, communicate: 0 },
          feedback: b('Imran may know something real about the client’s costs. The owner needs to hear it.', 'ক্লায়েন্টের খরচ নিয়ে ইমরান হয়তো সত্যিকারের কিছু জানেন। মালিকের সেটা শোনা দরকার।'),
          replies: [{ from: 'imran', at: '15:00', text: b('The client is asking why we ignored their fuel concern.', 'ক্লায়েন্ট জানতে চাইছেন জ্বালানি নিয়ে তাঁদের চিন্তা আমরা উপেক্ষা করলাম কেন।') }, { from: 'farhana', at: '15:20', text: b('Fastest by minutes, and show the km as extra information. I’ll explain it to the client.', 'মিনিটে দ্রুততম, আর বাড়তি তথ্য হিসেবে কিলোমিটার দেখাও। ক্লায়েন্টকে আমি বুঝিয়ে বলব।') }] },
        { id: 'thread', text: b('Post in the ticket thread, tag Farhana and Imran, and ask which cost matters more to the client, rider time or fuel, with an example route where the two answers differ.', 'টিকিট থ্রেডে ফারহানা আর ইমরানকে ট্যাগ করে জিজ্ঞেস করো ক্লায়েন্টের কাছে কোন খরচ বেশি জরুরি, রাইডারের সময় না জ্বালানি; সঙ্গে এমন একটা রুটের উদাহরণ দাও যেখানে দুই উত্তর আলাদা।'), score: { conflict: 2, communicate: 2 },
          feedback: b('You turned “shortest vs fastest” into the real question, which cost matters, and backed it with an example.', 'তুমি “ছোট বনাম দ্রুত”-কে আসল প্রশ্নে পরিণত করেছ, কোন খরচটা জরুরি, আর উদাহরণ দিয়ে সেটা দেখিয়েছ।'),
          replies: [{ from: 'imran', at: '10:35', text: b('Checked: riders are paid by the hour, and fuel is the smaller cost.', 'যাচাই করলাম: রাইডাররা ঘণ্টা ধরে টাকা পান, আর জ্বালানির খরচ তুলনায় কম।') }, { from: 'farhana', at: '10:40', text: b('Then fastest by minutes, and show the km too. Ticket updated.', 'তাহলে মিনিটে দ্রুততম, আর কিলোমিটারও দেখাও। টিকিট আপডেট করেছি।') }] },
        { id: 'blend', text: b('Combine them: weight = 0.5 × minutes + 0.5 × km, so both sides are happy.', 'দুটো মিলিয়ে দাও: ওজন = ০.৫ × মিনিট + ০.৫ × কিলোমিটার, যাতে দুই পক্ষই খুশি থাকে।'), score: { conflict: 1, communicate: 0 },
          feedback: b('An invented formula is a decision nobody made, and minutes plus kilometres isn’t even one unit.', 'বানানো একটা ফর্মুলা মানে এমন সিদ্ধান্ত যা কেউ নেয়নি, আর মিনিট যোগ কিলোমিটার তো একই একক না।'),
          replies: [{ from: 'tanvir', at: '14:00', text: b('Why 0.5 and 0.5? Minutes plus kilometres doesn’t mean anything.', '০.৫ আর ০.৫ কেন? মিনিট যোগ কিলোমিটারের কোনো মানে হয় না।') }, { from: 'farhana', at: '14:15', text: b('Fastest by minutes, with km shown separately. No blended formula.', 'মিনিটে দ্রুততম, কিলোমিটার আলাদা করে দেখাও। কোনো মেশানো ফর্মুলা না।') }] },
      ],
      trap: { kind: 'conflict', text: b('The ticket and the client’s message optimised different things: time and distance.', 'টিকিট আর ক্লায়েন্টের মেসেজ দুটো আলাদা জিনিস কমাতে চেয়েছিল: সময় আর দূরত্ব।') },
      lesson: b('When goals conflict, ask what the real cost is, show an example where the answers differ, and get one written goal.', 'লক্ষ্য না মিললে জিজ্ঞেস করো আসল খরচটা কী, এমন উদাহরণ দেখাও যেখানে উত্তর আলাদা, আর একটা লিখিত লক্ষ্য নাও।'),
    },
    {
      id: 'ai-dijkstra', kind: 'multi', skills: ['verify'],
      title: b('The AI assistant’s Dijkstra', 'এআই সহকারীর Dijkstra'),
      aiAsk: b('Write Dijkstra’s algorithm in Python for the hub graph.', 'হাবের গ্রাফের জন্য Python-এ Dijkstra-র অ্যালগরিদম লিখে দাও।'),
      messages: [
        { from: 'ai', at: '11:00', text: b('Here is Dijkstra’s algorithm. It always finds the fastest route.', 'এই নাও Dijkstra-র অ্যালগরিদম। এটা সব সময় দ্রুততম রুট খুঁজে দেয়।'), codeLang: 'python',
          code: [
            'def fastest_route(graph, start, end):',
            '    dist = {start: 0}',
            '    visited = set()',
            '    queue = [(0, start)]',
            '    while queue:',
            '        d, node = queue.pop(0)',
            '        if node == end:',
            '            return d',
            '        visited.add(node)',
            '        for nxt, minutes in graph[node]:',
            '            if nxt not in visited:',
            '                dist[nxt] = d + minutes',
            '                queue.append((dist[nxt], nxt))',
          ].join('\n') },
      ],
      prompt: b('Review the AI’s code against the rules you now know. Which problems are really there? Select all that apply.', 'এখন যে নিয়মগুলো জানো, সেগুলোর সঙ্গে এআই-এর কোড মিলিয়ে দেখো। আসলেই কোন সমস্যাগুলো আছে? যতগুলো খাটে, সব বেছে নাও।'),
      options: [
        { id: 'fifo', correct: true, text: b('`queue.pop(0)` takes the oldest entry, not the one with the lowest time, so this is breadth-first search and can return a slower route.', '`queue.pop(0)` সবচেয়ে কম সময়েরটা না নিয়ে সবচেয়ে পুরোনোটা নেয়, তাই এটা আসলে breadth-first search, আর ধীর রুটও ফেরত দিতে পারে।'), feedback: b('Right: Motijheel → Gulshan returned 40 minutes, but via Moghbazar it’s 10 + 15 = 25. Use a heap (`heapq`).', 'ঠিক: মতিঝিল → গুলশান ৪০ মিনিট ফেরত দিয়েছে, অথচ মগবাজার হয়ে ১০ + ১৫ = ২৫। heap (`heapq`) ব্যবহার করো।') },
        { id: 'overwrite', correct: true, text: b('`dist[nxt]` is overwritten even when the new time is worse than the one already found.', 'নতুন সময় আগের পাওয়া সময়ের চেয়ে খারাপ হলেও `dist[nxt]` বদলে দেওয়া হচ্ছে।'), feedback: b('Right: only update it when `d + minutes` is smaller.', 'ঠিক: শুধু `d + minutes` ছোট হলেই বদলাও।') },
        { id: 'path', correct: true, text: b('It returns only the time, not the list of hubs the brief asked for.', 'এটা শুধু সময় ফেরত দেয়, ব্রিফে চাওয়া হাবের তালিকা না।'), feedback: b('Right: keep a `previous` map and walk it back from the end.', 'ঠিক: একটা `previous` ম্যাপ রাখো আর শেষ থেকে পেছনে হেঁটে পথটা বের করো।') },
        { id: 'noroute', correct: true, text: b('When there is no route it silently returns `None` instead of saying “no route”.', 'রুট না থাকলে “no route” না বলে চুপচাপ `None` ফেরত দেয়।'), feedback: b('Right: the screen might show “None minutes”. Return a clear result.', 'ঠিক: স্ক্রিনে “None minutes” দেখাতে পারে। পরিষ্কার একটা ফলাফল ফেরত দাও।') },
        { id: 'oneway', correct: false, text: b('Dijkstra can’t handle one-way roads.', 'Dijkstra একমুখী রাস্তা সামলাতে পারে না।'), feedback: b('No: one-way roads are just directed edges, and Dijkstra works on directed graphs.', 'না: একমুখী রাস্তা মানে directed edge, আর Dijkstra directed গ্রাফে ঠিকই চলে।') },
        { id: 'recursion', correct: false, text: b('Graph algorithms must use recursion to be correct.', 'গ্রাফের অ্যালগরিদম ঠিক হতে হলে রিকার্শন লাগবেই।'), feedback: b('No: Dijkstra is naturally a loop with a priority queue.', 'না: Dijkstra স্বাভাবিকভাবেই priority queue-সহ একটা লুপ।') },
      ],
      after: [{ from: 'tanvir', at: '11:40', text: b('Good catch on `pop(0)`. Rule of thumb: if the code doesn’t use a priority queue, it isn’t Dijkstra, whatever the comment says.', '`pop(0)`-টা ভালো ধরেছ। মনে রাখার নিয়ম: কোডে priority queue না থাকলে সেটা Dijkstra না, কমেন্টে যা-ই লেখা থাকুক।') }],
      trap: { kind: 'ai', text: b('The AI called its code Dijkstra, but it was a breadth-first search that can return slower routes.', 'এআই তার কোডকে Dijkstra বলেছিল, কিন্তু সেটা ছিল একটা breadth-first search, যা ধীর রুটও ফেরত দিতে পারে।') },
      lesson: b('Check that AI code really is the algorithm it claims to be, with a small example worked by hand.', 'হাতে হিসাব করা ছোট একটা উদাহরণ দিয়ে যাচাই করো যে এআই-এর কোড সত্যিই সেই অ্যালগরিদম, যা সে দাবি করছে।'),
    },
    {
      id: 'tests', kind: 'multi', skills: ['quality'],
      title: b('Choosing test graphs', 'টেস্ট গ্রাফ বাছাই'),
      messages: [
        { from: 'mitu', at: '13:00', text: b('Which test graphs will you write?', 'কোন কোন টেস্ট গ্রাফ লিখবে?') },
      ],
      prompt: b('Pick the tests worth writing. Select all that apply.', 'যে টেস্টগুলো লেখার মতো, সেগুলো বেছে নাও। যতগুলো খাটে, সব।'),
      options: [
        { id: 'detour', correct: true, text: b('A direct road that is slower than a two-road detour, with the answer worked out by hand.', 'এমন একটা সরাসরি রাস্তা যা দুই রাস্তার ঘুরপথের চেয়ে ধীর, হাতে হিসাব করা উত্তরসহ।'), feedback: b('Yes: this is the test that catches the BFS bug.', 'হ্যাঁ: BFS-এর বাগটা এই টেস্টেই ধরা পড়ে।') },
        { id: 'oneway', correct: true, text: b('A one-way road that must not be used backwards.', 'এমন একমুখী রাস্তা, যেটা উল্টো দিকে ব্যবহার করা যাবে না।'), feedback: b('Yes: it checks that the graph is built as directed.', 'হ্যাঁ: গ্রাফটা directed হিসেবে বানানো হয়েছে কি না যাচাই করে।') },
        { id: 'same', correct: true, text: b('start equals end: 0 minutes and a path of one hub.', 'start আর end একই: ০ মিনিট আর এক হাবের পথ।'), feedback: b('Yes: the simplest edge case, and easy to get wrong.', 'হ্যাঁ: সবচেয়ে সহজ এজ কেস, আর ভুল করাও সহজ।') },
        { id: 'unreachable', correct: true, text: b('A hub that can’t be reached returns “no route”.', 'পৌঁছানো যায় না এমন হাবের জন্য “no route” ফেরত আসে।'), feedback: b('Yes: the failure case from the brief.', 'হ্যাঁ: ব্রিফের ব্যর্থ হওয়ার কেস।') },
        { id: 'number', correct: false, text: b('Run it on all 40 hubs and check it returns a number.', '৪০টা হাবেই চালাও আর দেখো একটা সংখ্যা ফেরত আসে কি না।'), feedback: b('No: a wrong number is still a number.', 'না: ভুল সংখ্যাও তো একটা সংখ্যা।') },
        { id: 'speed', correct: false, text: b('Time it against BFS to prove it’s faster.', 'BFS-এর সঙ্গে সময় মেপে প্রমাণ করো এটা দ্রুত।'), feedback: b('No: speed says nothing about correctness, and Dijkstra is usually slower than BFS anyway.', 'না: গতি দিয়ে সঠিকতা বোঝা যায় না, আর Dijkstra সাধারণত BFS-এর চেয়ে ধীরই।') },
      ],
      after: [{ from: 'mitu', at: '14:20', text: b('roads.csv has 6 roads with time 0 and one with −5. Data-entry errors? The ticket doesn’t say.', 'roads.csv-তে ৬টা রাস্তার সময় ০ আর একটার −৫। ডেটা এন্ট্রির ভুল? টিকিটে কিছু বলা নেই।') }],
      trap: { kind: 'quality', text: b('Checking that the function returns “a number” would never catch a slower route.', '“একটা সংখ্যা” ফেরত আসছে কি না দেখলে ধীর রুট কখনো ধরা পড়ত না।') },
      lesson: b('Test algorithms on small cases with known answers, especially the ones that separate a right algorithm from a nearly-right one.', 'জানা উত্তরওয়ালা ছোট কেসে অ্যালগরিদম টেস্ট করো, বিশেষ করে যেগুলো ঠিক আর প্রায়-ঠিক অ্যালগরিদমকে আলাদা করে।'),
    },
    {
      id: 'baddata', kind: 'choose', skills: ['clarify', 'communicate'],
      title: b('Impossible travel times', 'অসম্ভব যাতায়াতের সময়'),
      messages: [],
      prompt: b('Some road times are 0 or negative, and Dijkstra gives wrong answers with negative times. What do you do?', 'কিছু রাস্তার সময় ০ বা ঋণাত্মক, আর ঋণাত্মক সময় থাকলে Dijkstra ভুল উত্তর দেয়। কী করবে?'),
      options: [
        { id: 'abs', text: b('Use the absolute value: −5 becomes 5.', 'পরম মান নাও: −৫ হয়ে যাবে ৫।'), score: { clarify: 0, communicate: 0 },
          feedback: b('A guess. −5 might have been 15 or 50, and the routes built on it look official.', 'এটা আন্দাজ। −৫ আসলে ১৫ বা ৫০-ও হতে পারে, আর এর ওপর বানানো রুটগুলো অফিসিয়াল মনে হয়।'),
          replies: [{ from: 'mitu', at: '16:30', text: b('That road actually takes 50 minutes. The planner sent three riders down it.', 'ওই রাস্তায় আসলে ৫০ মিনিট লাগে। প্ল্যানার তিনজন রাইডারকে ওটা দিয়ে পাঠিয়েছে।') }] },
        { id: 'propose', text: b('Message Farhana: “7 roads have times ≤ 0 (list attached). Proposal: the loader rejects them, and they stay out until the client fixes them. A 0 might be a real flyover, so I’ve listed those separately. OK?”', 'ফারহানাকে লেখো: “৭টা রাস্তার সময় ≤ ০ (তালিকা সংযুক্ত)। প্রস্তাব: লোডার এগুলো বাতিল করবে, আর ক্লায়েন্ট ঠিক না করা পর্যন্ত এগুলো বাদ থাকবে। ০ হয়তো সত্যিকারের কোনো ফ্লাইওভার, তাই সেগুলো আলাদা তালিকায় রেখেছি। ঠিক আছে?”'), score: { clarify: 2, communicate: 2 },
          feedback: b('You listed the exact rows, separated the doubtful from the impossible and proposed a safe default.', 'তুমি ঠিক কোন সারি তা দিয়েছ, সন্দেহজনক আর অসম্ভবকে আলাদা করেছ, আর একটা নিরাপদ প্রস্তাব দিয়েছ।'),
          replies: [{ from: 'farhana', at: '14:40', text: b('Yes. I’ll send the list to the client today.', 'হ্যাঁ। তালিকাটা আজই ক্লায়েন্টকে পাঠাচ্ছি।') }] },
        { id: 'drop', text: b('Delete those rows quietly and carry on.', 'ওই সারিগুলো চুপচাপ মুছে দিয়ে কাজ চালিয়ে যাও।'), score: { clarify: 0, communicate: 0 },
          feedback: b('Silently removing roads can make hubs unreachable, and nobody will know why.', 'চুপচাপ রাস্তা সরিয়ে দিলে কিছু হাবে পৌঁছানো অসম্ভব হতে পারে, আর কেন, তা কেউ জানবে না।'),
          replies: [{ from: 'imran', at: '16:00', text: b('The client says Uttara hub suddenly shows “no route”.', 'ক্লায়েন্ট বলছেন উত্তরা হাবে হঠাৎ “no route” দেখাচ্ছে।') }] },
        { id: 'bellman', text: b('Ask Tanvir whether to switch to Bellman-Ford, which handles negative times.', 'ঋণাত্মক সময় সামলাতে পারে এমন Bellman-Ford-এ যাবে কি না, তানভীরকে জিজ্ঞেস করো।'), score: { clarify: 1, communicate: 1 },
          feedback: b('Good knowledge, but a negative travel time is impossible. It’s a data problem for the owner, not an algorithm choice.', 'ভালো জ্ঞান, কিন্তু ঋণাত্মক যাতায়াতের সময় অসম্ভব। এটা মালিকের দেখার মতো ডেটার সমস্যা, অ্যালগরিদম বাছাইয়ের না।'),
          replies: [{ from: 'tanvir', at: '14:30', text: b('Bellman-Ford would run, but a road can’t take −5 minutes. That’s bad data; tell Farhana.', 'Bellman-Ford চলবে ঠিকই, কিন্তু কোনো রাস্তায় −৫ মিনিট লাগতে পারে না। এটা ভুল ডেটা; ফারহানাকে জানাও।') }] },
      ],
      trap: { kind: 'incomplete', text: b('The data broke an assumption the algorithm depends on: no negative times.', 'ডেটা এমন একটা ধারণা ভেঙেছে যার ওপর অ্যালগরিদম নির্ভর করে: কোনো ঋণাত্মক সময় নেই।') },
      lesson: b('Check that the data meets the algorithm’s assumptions, and report bad rows to the owner instead of patching them.', 'ডেটা অ্যালগরিদমের শর্ত মানছে কি না যাচাই করো, আর ভুল সারি নিজে জোড়াতালি না দিয়ে মালিককে জানাও।'),
    },
    {
      id: 'update', kind: 'choose', skills: ['communicate'],
      title: b('Your status update', 'তোমার স্ট্যাটাস আপডেট'),
      messages: [{ from: 'farhana', at: '17:00', text: b('Short update before you leave?', 'যাওয়ার আগে ছোট একটা আপডেট?') }],
      prompt: b('Which update do you send?', 'কোন আপডেটটা পাঠাবে?'),
      options: [
        { id: 'done', text: b('“Route finder done. It uses Dijkstra.”', '“রুট খোঁজার কাজ শেষ। Dijkstra ব্যবহার করেছি।”'), score: { communicate: 0 },
          feedback: b('The algorithm’s name isn’t evidence. Farhana can’t see the decisions, the tests or the bad data.', 'অ্যালগরিদমের নাম কোনো প্রমাণ না। ফারহানা সিদ্ধান্ত, টেস্ট বা ভুল ডেটা কিছুই দেখতে পাচ্ছেন না।') },
        { id: 'clear', text: b('“fastest_route is ready for review. Dijkstra with a heap on a directed graph, so one-way roads are respected; it returns minutes, km and the list of hubs, or “no route”. The goal is fastest by minutes, with km shown too, as decided in the thread. 7 roads with times ≤ 0 are rejected by the loader and listed for the client. Tested: a detour faster than the direct road, one-way roads, start = end, an unreachable hub. Open: corrected times from the client.”', '“fastest_route রিভিউর জন্য রেডি। directed গ্রাফে heap-সহ Dijkstra, তাই একমুখী রাস্তা মানা হয়; মিনিট, কিলোমিটার আর হাবের তালিকা ফেরত দেয়, অথবা “no route”। থ্রেডের সিদ্ধান্ত অনুযায়ী লক্ষ্য মিনিটে দ্রুততম, সঙ্গে কিলোমিটারও দেখায়। সময় ≤ ০ এমন ৭টা রাস্তা লোডার বাতিল করে, তালিকা ক্লায়েন্টের জন্য রাখা আছে। টেস্ট করেছি: সরাসরি রাস্তার চেয়ে দ্রুত ঘুরপথ, একমুখী রাস্তা, start = end, পৌঁছানো যায় না এমন হাব। বাকি: ক্লায়েন্টের কাছ থেকে সংশোধিত সময়।”'), score: { communicate: 2 },
          feedback: b('The decisions, the evidence and the open item, in words both Farhana and Imran can use.', 'সিদ্ধান্ত, প্রমাণ আর বাকি কাজ, এমন ভাষায় যা ফারহানা আর ইমরান দুজনেই কাজে লাগাতে পারেন।') },
        { id: 'bench', text: b('A chart showing it runs in 3 ms on the full graph.', 'পুরো গ্রাফে এটা ৩ মিলিসেকেন্ডে চলে, তা দেখানো একটা চার্ট।'), score: { communicate: 1 },
          feedback: b('Good to know, but nobody doubted the speed. Farhana needs the decisions, the tests and what is open.', 'জানা ভালো, কিন্তু গতি নিয়ে কারও সন্দেহ ছিল না। ফারহানার দরকার সিদ্ধান্ত, টেস্ট আর কী বাকি।') },
      ],
      trap: { kind: 'update', text: b('Naming the algorithm or showing its speed doesn’t tell your lead whether it is right.', 'অ্যালগরিদমের নাম বা গতি দেখালে তোমার লিড বুঝবেন না সেটা ঠিক কি না।') },
      lesson: b('Report what you decided, how you know it is right, and what is still open.', 'কী সিদ্ধান্ত নিয়েছ, কীভাবে জানো সেটা ঠিক, আর কী এখনো বাকি, তা জানাও।'),
    },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// Project 6: Simple machine learning, an SMS spam filter for a support line.
// ─────────────────────────────────────────────────────────────────────────────
const spamFilter: Project = {
  id: 'spam-filter-ml',
  free: false,
  track: b('Machine learning · Python', 'মেশিন লার্নিং · Python'),
  title: b('The SMS spam filter', 'এসএমএস স্প্যাম ফিল্টার'),
  role: b('Machine learning intern', 'মেশিন লার্নিং ইন্টার্ন'),
  company: 'Nodi Labs',
  minutes: 20,
  summary: b(
    'Train a spam filter for SMS sent to a telecom company’s support number. The brief never says which mistake is worse, two managers set opposite targets, and the AI’s notebook reports a great accuracy that answers the wrong question.',
    'একটা টেলিকম কোম্পানির সাপোর্ট নম্বরে আসা এসএমএসের জন্য স্প্যাম ফিল্টার ট্রেন করো। কোন ভুলটা বেশি খারাপ ব্রিফে বলা নেই, দুই ম্যানেজার উল্টো দুটো লক্ষ্য দেন, আর এআই-এর নোটবুক এমন একটা দারুণ অ্যাকুরেসি দেখায় যা ভুল প্রশ্নের উত্তর।'),
  team: ['farhana', 'tanvir', 'mitu', 'imran', 'ai'],
  steps: [
    {
      id: 'brief', kind: 'choose', skills: ['clarify'],
      title: b('The brief', 'কাজের ব্রিফ'),
      messages: [
        { from: 'farhana', at: '09:00', text: b('Padma Telco wants a spam filter for SMS sent to their support number. Please train a classifier on the labelled messages in sms.csv.', 'পদ্মা টেলিকম তাদের সাপোর্ট নম্বরে আসা এসএমএসের জন্য একটা স্প্যাম ফিল্টার চায়। sms.csv-এর লেবেল করা মেসেজগুলো দিয়ে একটা classifier ট্রেন করো।') },
      ],
      prompt: b('What do you do first?', 'প্রথমে কী করবে?'),
      options: [
        { id: 'train', text: b('Train a model and maximise accuracy.', 'একটা মডেল ট্রেন করে অ্যাকুরেসি যত বেশি সম্ভব বাড়াও।'), score: { clarify: 0 },
          feedback: b('Accuracy treats both mistakes the same. Here, hiding a real customer’s message may be far worse than letting spam through.', 'অ্যাকুরেসি দুই রকম ভুলকে সমান ধরে। এখানে আসল গ্রাহকের মেসেজ লুকিয়ে ফেলা হয়তো স্প্যাম ঢুকতে দেওয়ার চেয়ে অনেক খারাপ।'),
          replies: [{ from: 'farhana', at: '12:00', text: b('Should have said: flagged messages go to a folder an agent checks once a day, so hiding a real customer is the worst mistake. At most 1 in 100 real messages may be flagged.', 'আগেই বলা উচিত ছিল: চিহ্নিত মেসেজ এমন একটা ফোল্ডারে যায় যা একজন এজেন্ট দিনে একবার দেখেন, তাই আসল গ্রাহককে লুকিয়ে ফেলাই সবচেয়ে খারাপ ভুল। ১০০টা আসল মেসেজের মধ্যে সর্বোচ্চ ১টা চিহ্নিত হতে পারবে।') }] },
        { id: 'ask', text: b('Ask: What happens to a flagged message? Which mistake is worse, hiding a real message or letting spam through? Which languages do customers write in?', 'জিজ্ঞেস করো: চিহ্নিত মেসেজের কী হয়? কোন ভুলটা বেশি খারাপ, আসল মেসেজ লুকিয়ে ফেলা নাকি স্প্যাম ঢুকতে দেওয়া? গ্রাহকরা কোন কোন ভাষায় লেখেন?'), score: { clarify: 2 },
          feedback: b('You asked about the consequences and the cost of each mistake before choosing a metric.', 'মেট্রিক বাছার আগেই তুমি পরিণতি আর প্রতিটা ভুলের খরচ নিয়ে প্রশ্ন করেছ।'),
          replies: [{ from: 'farhana', at: '09:15', text: b('Flagged messages go to a folder an agent checks once a day, so hiding a real customer is the worst mistake: at most 1 in 100 real messages may be flagged. Customers write in English and Banglish.', 'চিহ্নিত মেসেজ এমন একটা ফোল্ডারে যায় যা একজন এজেন্ট দিনে একবার দেখেন, তাই আসল গ্রাহককে লুকিয়ে ফেলাই সবচেয়ে খারাপ ভুল: ১০০টা আসল মেসেজের মধ্যে সর্বোচ্চ ১টা চিহ্নিত হতে পারবে। গ্রাহকরা ইংরেজি আর বাংলিশে লেখেন।') }] },
        { id: 'data', text: b('Look at sms.csv first and decide the goal from what you see.', 'আগে sms.csv দেখো, আর যা দেখবে তা থেকে লক্ষ্য ঠিক করো।'), score: { clarify: 1 },
          feedback: b('The data shows how many spam messages there are, not what a mistake costs the support team.', 'ডেটা দেখায় কতগুলো স্প্যাম মেসেজ আছে, কিন্তু একটা ভুলে সাপোর্ট টিমের কী ক্ষতি হয়, তা দেখায় না।'),
          replies: [{ from: 'mitu', at: '09:45', text: b('About 13% of messages are spam. But what matters to the support team is a question for Farhana.', 'প্রায় ১৩% মেসেজ স্প্যাম। কিন্তু সাপোর্ট টিমের কাছে কী জরুরি, সেটা ফারহানার কাছে জানতে হবে।') }] },
        { id: 'model', text: b('Ask Tanvir which model works best for text.', 'টেক্সটের জন্য কোন মডেল সবচেয়ে ভালো, তানভীরকে জিজ্ঞেস করো।'), score: { clarify: 1 },
          feedback: b('The best model depends on the goal, which you don’t have yet.', 'সবচেয়ে ভালো মডেল নির্ভর করে লক্ষ্যের ওপর, যেটা তুমি এখনো জানো না।'),
          replies: [{ from: 'tanvir', at: '09:30', text: b('Naive Bayes is a fine start. But best at what? Ask Farhana what a mistake costs.', 'শুরু করার জন্য Naive Bayes ভালো। কিন্তু কিসে সবচেয়ে ভালো? একটা ভুলের খরচ কত, ফারহানাকে জিজ্ঞেস করো।') }] },
      ],
      trap: { kind: 'incomplete', text: b('The brief never said which mistake is worse or what happens to a flagged message.', 'কোন ভুলটা বেশি খারাপ বা চিহ্নিত মেসেজের কী হয়, ব্রিফে কখনো বলা হয়নি।') },
      lesson: b('Before training, ask what each kind of mistake costs, and turn that into the metric.', 'ট্রেনিংয়ের আগে জিজ্ঞেস করো প্রতিটা ধরনের ভুলের খরচ কত, আর সেটাকেই মেট্রিক বানাও।'),
    },
    {
      id: 'targets', kind: 'choose', skills: ['conflict', 'communicate'],
      title: b('Two targets that pull apart', 'দুটো লক্ষ্য, দুই দিকে টানে'),
      messages: [
        { from: 'imran', at: '10:30', text: b('Padma’s marketing head wants 99% of spam caught, whatever it takes.', 'পদ্মার মার্কেটিং প্রধান যেভাবেই হোক ৯৯% স্প্যাম ধরতে চান।') },
      ],
      prompt: b('Farhana’s limit is at most 1 in 100 real messages flagged. Marketing wants 99% of spam caught. Both may not be possible. What do you do?', 'ফারহানার সীমা হলো ১০০টা আসল মেসেজের মধ্যে সর্বোচ্চ ১টা চিহ্নিত হবে। মার্কেটিং চায় ৯৯% স্প্যাম ধরা পড়ুক। দুটো একসঙ্গে সম্ভব না-ও হতে পারে। কী করবে?'),
      options: [
        { id: 'spam', text: b('Go for 99% of spam; marketing is the client.', '৯৯% স্প্যাম ধরার দিকে যাও; মার্কেটিংই তো ক্লায়েন্ট।'), score: { conflict: 0, communicate: 0 },
          feedback: b('Catching 99% of spam usually means flagging many real messages, and the support team who own the queue never agreed.', '৯৯% স্প্যাম ধরতে গেলে সাধারণত অনেক আসল মেসেজও চিহ্নিত হয়, আর যাঁদের হাতে কিউ, সেই সাপোর্ট টিম কখনো রাজি হয়নি।'),
          replies: [{ from: 'mitu', at: '16:00', text: b('At 99% of spam caught, 1 in 12 real messages ends up in the spam folder.', '৯৯% স্প্যাম ধরলে প্রতি ১২টা আসল মেসেজের ১টা স্প্যাম ফোল্ডারে চলে যায়।') }, { from: 'farhana', at: '16:20', text: b('The support head owns the queue: at most 1% of real messages flagged. Please check targets with me first.', 'কিউর মালিক সাপোর্ট প্রধান: সর্বোচ্চ ১% আসল মেসেজ চিহ্নিত হবে। লক্ষ্য নিয়ে আগে আমার সঙ্গে কথা বলো।') }] },
        { id: 'ignore', text: b('Ignore marketing; Farhana is your lead.', 'মার্কেটিংকে উপেক্ষা করো; ফারহানা তোমার লিড।'), score: { conflict: 0, communicate: 0 },
          feedback: b('Marketing will judge the product too. If nobody explains the trade-off now, they’ll call it a failure later.', 'মার্কেটিংও প্রোডাক্টটার বিচার করবে। এখন কেউ trade-off না বোঝালে পরে তারা এটাকে ব্যর্থতা বলবে।'),
          replies: [{ from: 'imran', at: '15:30', text: b('Marketing says the filter “misses half the spam”. Did anyone explain the trade-off to them?', 'মার্কেটিং বলছে ফিল্টারটা “অর্ধেক স্প্যামই ধরে না”। কেউ কি ওদের trade-off-টা বুঝিয়েছিল?') }, { from: 'farhana', at: '15:45', text: b('Let’s show them the curve. The 1% limit stays.', 'ওদের curve-টা দেখাই চলো। ১%-এর সীমাই থাকবে।') }] },
        { id: 'thread', text: b('Post in the ticket thread, tag Farhana and Imran, explain that the two targets pull against each other, ask who owns the decision, and offer to show the trade-off curve.', 'টিকিট থ্রেডে ফারহানা আর ইমরানকে ট্যাগ করো, বুঝিয়ে বলো যে দুটো লক্ষ্য একে অপরের বিপরীতে টানে, সিদ্ধান্তটা কার তা জিজ্ঞেস করো, আর trade-off-এর curve দেখানোর প্রস্তাব দাও।'), score: { conflict: 2, communicate: 2 },
          feedback: b('You named the trade-off, asked who decides and offered evidence, instead of picking a side.', 'কোনো একটা পক্ষ না নিয়ে তুমি trade-off-টার নাম বলেছ, কে সিদ্ধান্ত নেবেন জিজ্ঞেস করেছ, আর প্রমাণ দেওয়ার প্রস্তাব দিয়েছ।'),
          replies: [{ from: 'farhana', at: '10:45', text: b('The support head owns the queue, so: at most 1% of real messages flagged, then catch as much spam as possible. Please bring the curve to Thursday’s call with marketing.', 'কিউর মালিক সাপোর্ট প্রধান, তাই: সর্বোচ্চ ১% আসল মেসেজ চিহ্নিত হবে, তারপর যত বেশি সম্ভব স্প্যাম ধরো। বৃহস্পতিবার মার্কেটিংয়ের সঙ্গে কলে curve-টা নিয়ে এসো।') }] },
        { id: 'two', text: b('Build two models, one for each target, and let them choose later.', 'দুটো মডেল বানাও, প্রতিটা লক্ষ্যের জন্য একটা, পরে ওরা বেছে নেবে।'), score: { conflict: 1, communicate: 0 },
          feedback: b('Two models double the work and postpone the decision; someone still has to choose.', 'দুটো মডেল মানে দ্বিগুণ কাজ, আর সিদ্ধান্তটা শুধু পিছিয়ে যায়; কাউকে না কাউকে তো বাছতেই হবে।'),
          replies: [{ from: 'tanvir', at: '14:00', text: b('Which of the two models goes to production?', 'দুটো মডেলের কোনটা প্রোডাকশনে যাবে?') }, { from: 'farhana', at: '14:20', text: b('One model: at most 1% of real messages flagged. The support head decided.', 'একটাই মডেল: সর্বোচ্চ ১% আসল মেসেজ চিহ্নিত হবে। সাপোর্ট প্রধান ঠিক করে দিয়েছেন।') }] },
      ],
      trap: { kind: 'conflict', text: b('Two managers set targets that pull against each other, and only one person owned the decision.', 'দুই ম্যানেজার এমন দুটো লক্ষ্য দিয়েছিলেন যা একে অপরের বিপরীতে টানে, আর সিদ্ধান্তটা ছিল একজনেরই।') },
      lesson: b('When targets conflict, show the trade-off, find who owns the decision, and get one written target.', 'লক্ষ্য না মিললে trade-off-টা দেখাও, সিদ্ধান্ত কার তা খুঁজে বের করো, আর একটা লিখিত লক্ষ্য নাও।'),
    },
    {
      id: 'ai-notebook', kind: 'multi', skills: ['verify'],
      title: b('The AI assistant’s notebook', 'এআই সহকারীর নোটবুক'),
      aiAsk: b('Write a notebook that trains a spam classifier on sms.csv.', 'sms.csv দিয়ে একটা স্প্যাম classifier ট্রেন করার নোটবুক লিখে দাও।'),
      messages: [
        { from: 'ai', at: '11:00', text: b('Done! 97% accuracy, ready for production.', 'হয়ে গেছে! ৯৭% অ্যাকুরেসি, প্রোডাকশনের জন্য রেডি।'), codeLang: 'python',
          code: [
            'from sklearn.feature_extraction.text import CountVectorizer',
            'from sklearn.naive_bayes import MultinomialNB',
            'from sklearn.model_selection import train_test_split',
            '',
            'vec = CountVectorizer()',
            'X = vec.fit_transform(df["text"])',
            'X_train, X_test, y_train, y_test = train_test_split(X, df["label"], test_size=0.2)',
            'model = MultinomialNB().fit(X_train, y_train)',
            'print("Accuracy:", model.score(X_test, y_test))   # 0.97',
          ].join('\n') },
      ],
      prompt: b('Review the AI’s notebook against the goal you now know. Which problems are really there? Select all that apply.', 'এখন যে লক্ষ্য জানো, তার সঙ্গে এআই-এর নোটবুক মিলিয়ে দেখো। আসলেই কোন সমস্যাগুলো আছে? যতগুলো খাটে, সব বেছে নাও।'),
      options: [
        { id: 'accuracy', correct: true, text: b('Accuracy doesn’t answer the agreed question: how many real messages get flagged.', 'অ্যাকুরেসি ঠিক হওয়া প্রশ্নের উত্তর দেয় না: কতগুলো আসল মেসেজ চিহ্নিত হচ্ছে।'), feedback: b('Right: with about 13% spam, flagging nothing already scores about 87%. Report the share of real messages flagged and the share of spam caught.', 'ঠিক: প্রায় ১৩% স্প্যাম থাকলে কিছুই চিহ্নিত না করলেও প্রায় ৮৭% আসে। কত ভাগ আসল মেসেজ চিহ্নিত হলো আর কত ভাগ স্প্যাম ধরা পড়ল, সেটা জানাও।') },
        { id: 'threshold', correct: true, text: b('It uses the default 0.5 threshold instead of choosing one that keeps real messages flagged at 1% or less.', 'আসল মেসেজ চিহ্নিত হওয়া ১% বা তার কম রাখার মতো threshold না বেছে এটা ডিফল্ট ০.৫ ব্যবহার করছে।'), feedback: b('Right: pick the threshold on validation data, using `predict_proba`.', 'ঠিক: `predict_proba` দিয়ে validation ডেটায় threshold বেছে নাও।') },
        { id: 'split', correct: true, text: b('The split has no `random_state` and no `stratify`, so the numbers change on every run.', 'ভাগ করায় কোনো `random_state` বা `stratify` নেই, তাই প্রতিবার চালালে সংখ্যা বদলায়।'), feedback: b('Right: fix the seed and keep the spam share the same in both parts.', 'ঠিক: seed ঠিক করে দাও আর দুই অংশেই স্প্যামের ভাগ সমান রাখো।') },
        { id: 'vocab', correct: true, text: b('The vectorizer is fitted on all messages, test set included, before the split.', 'ভাগ করার আগেই vectorizer-কে সব মেসেজে fit করানো হয়েছে, টেস্ট সেটসহ।'), feedback: b('Right: a small leak here, but a bad habit. Put the vectorizer and the model in a Pipeline and fit it on the training data only.', 'ঠিক: এখানে লিকটা ছোট, কিন্তু অভ্যাসটা খারাপ। vectorizer আর মডেল একটা Pipeline-এ রাখো আর শুধু ট্রেনিং ডেটায় fit করাও।') },
        { id: 'nb', correct: false, text: b('Naive Bayes can’t be used for text.', 'Naive Bayes টেক্সটের জন্য ব্যবহার করা যায় না।'), feedback: b('No: it’s a classic, strong baseline for text classification.', 'না: টেক্সট classification-এ এটা পরিচিত আর শক্ত একটা বেসলাইন।') },
        { id: 'shuffle', correct: false, text: b('`train_test_split` separates messages from their labels.', '`train_test_split` মেসেজগুলোকে তাদের লেবেল থেকে আলাদা করে ফেলে।'), feedback: b('No: it shuffles rows, keeping each message with its label.', 'না: এটা সারিগুলো এলোমেলো করে, কিন্তু প্রতিটা মেসেজ তার লেবেলের সঙ্গেই থাকে।') },
      ],
      after: [{ from: 'tanvir', at: '11:40', text: b('Good review. A 97% that ignores the agreed metric isn’t a result. Lead with the number the support team cares about.', 'ভালো রিভিউ। ঠিক হওয়া মেট্রিক বাদ দিয়ে ৯৭% কোনো ফলাফল না। সাপোর্ট টিম যে সংখ্যাটা নিয়ে ভাবে, সেটা দিয়ে শুরু করো।') }],
      trap: { kind: 'ai', text: b('The AI’s notebook reported a high accuracy that hid the one number the client cared about.', 'এআই-এর নোটবুক বেশি অ্যাকুরেসি দেখিয়েছে, যা ক্লায়েন্টের একমাত্র জরুরি সংখ্যাটা লুকিয়ে রেখেছে।') },
      lesson: b('Judge AI notebooks by the agreed metric, a fixed split and a clean pipeline, not by the headline number.', 'এআই-এর নোটবুক বড় সংখ্যা দিয়ে না, ঠিক হওয়া মেট্রিক, নির্দিষ্ট ভাগ আর পরিষ্কার pipeline দিয়ে বিচার করো।'),
    },
    {
      id: 'checks', kind: 'multi', skills: ['quality'],
      title: b('Before you report the result', 'ফলাফল জানানোর আগে'),
      messages: [
        { from: 'mitu', at: '13:00', text: b('Which checks go in your evaluation?', 'তোমার মূল্যায়নে কোন যাচাইগুলো থাকবে?') },
      ],
      prompt: b('Which checks belong in your evaluation? Select all that apply.', 'তোমার মূল্যায়নে কোন যাচাইগুলো থাকা উচিত? যতগুলো খাটে, সব।'),
      options: [
        { id: 'fpr', correct: true, text: b('The share of real messages flagged, on held-out data.', 'আলাদা রাখা ডেটায় কত ভাগ আসল মেসেজ চিহ্নিত হলো।'), feedback: b('Yes: the agreed limit.', 'হ্যাঁ: ঠিক হওয়া সীমা।') },
        { id: 'banglish', correct: true, text: b('Results for Banglish messages separately from English ones.', 'ইংরেজি মেসেজ থেকে আলাদা করে বাংলিশ মেসেজের ফলাফল।'), feedback: b('Yes: a model can do well on English and poorly on Banglish.', 'হ্যাঁ: মডেল ইংরেজিতে ভালো আর বাংলিশে খারাপ করতে পারে।') },
        { id: 'baseline', correct: true, text: b('A comparison with a simple keyword rule (“free”, “win”, “offer”).', 'সহজ একটা keyword নিয়মের (“free”, “win”, “offer”) সঙ্গে তুলনা।'), feedback: b('Yes: the model must beat the obvious rule to be worth it.', 'হ্যাঁ: মডেল সহজ নিয়মটাকে হারাতে না পারলে এর কোনো মানে নেই।') },
        { id: 'errors', correct: true, text: b('Reading 30 real messages the model flagged.', 'মডেল চিহ্নিত করেছে এমন ৩০টা আসল মেসেজ পড়ে দেখা।'), feedback: b('Yes: you see patterns, like customers writing “offer” in a complaint.', 'হ্যাঁ: প্যাটার্ন চোখে পড়ে, যেমন অভিযোগ করতে গিয়ে গ্রাহকরা “offer” লেখেন।') },
        { id: 'train', correct: false, text: b('Evaluate on the training data so every message counts.', 'ট্রেনিং ডেটাতেই মূল্যায়ন করো, যাতে প্রতিটা মেসেজ গোনা হয়।'), feedback: b('No: scores on training data are always too good.', 'না: ট্রেনিং ডেটায় স্কোর সব সময় বেশি ভালো আসে।') },
        { id: 'balance', correct: false, text: b('Make the test set 50% spam so both classes count equally.', 'টেস্ট সেটে ৫০% স্প্যাম রাখো, যাতে দুই ক্লাস সমান গোনা হয়।'), feedback: b('No: the test set must look like real traffic, about 13% spam, or the numbers won’t match what the support team sees.', 'না: টেস্ট সেট আসল ট্রাফিকের মতো হতে হবে, প্রায় ১৩% স্প্যাম, নইলে সংখ্যাগুলো সাপোর্ট টিম যা দেখে তার সঙ্গে মিলবে না।') },
      ],
      after: [{ from: 'mitu', at: '14:20', text: b('Padma’s own offer messages (“Recharge ৳50, get 1 GB”), forwarded by customers, are labelled spam in 60 rows and not spam in 45. Which is right?', 'গ্রাহকদের ফরোয়ার্ড করা পদ্মার নিজের অফার মেসেজ (“৫০ টাকা রিচার্জে ১ জিবি”) ৬০টা সারিতে স্প্যাম আর ৪৫টায় স্প্যাম না হিসেবে লেবেল করা। কোনটা ঠিক?') }],
      trap: { kind: 'quality', text: b('One overall score would hide the 1% limit, the Banglish gap and whether the model beats a simple rule.', 'একটা সামগ্রিক স্কোর ১%-এর সীমা, বাংলিশের দুর্বলতা আর মডেল সহজ নিয়মকে হারায় কি না, সব লুকিয়ে রাখত।') },
      lesson: b('Evaluate on realistic held-out data, with the agreed metric, by group, against a baseline, and read the errors.', 'বাস্তবের মতো আলাদা রাখা ডেটায়, ঠিক হওয়া মেট্রিক দিয়ে, গ্রুপ ধরে, বেসলাইনের সঙ্গে মূল্যায়ন করো, আর ভুলগুলো পড়ে দেখো।'),
    },
    {
      id: 'labels', kind: 'choose', skills: ['clarify', 'communicate'],
      title: b('Labels that disagree', 'যে লেবেলগুলো মেলে না'),
      messages: [],
      prompt: b('The same kind of message has opposite labels, and the ticket doesn’t say which is right. What do you do?', 'একই ধরনের মেসেজে উল্টো লেবেল, আর কোনটা ঠিক টিকিটে বলা নেই। কী করবে?'),
      options: [
        { id: 'majority', text: b('Relabel them all as spam, the majority label.', 'সবগুলোকে স্প্যাম লেবেল দাও, বেশির ভাগ তো তাই।'), score: { clarify: 0, communicate: 0 },
          feedback: b('If customers forward offers to ask about them, they are real support questions, and you would be hiding them.', 'গ্রাহকরা যদি অফার নিয়ে প্রশ্ন করতে সেগুলো ফরোয়ার্ড করেন, তাহলে সেগুলো আসল সাপোর্ট প্রশ্ন, আর তুমি সেগুলোই লুকিয়ে ফেলবে।'),
          replies: [{ from: 'mitu', at: '16:40', text: b('A customer asking “I recharged ৳50 but got no 1 GB” went to the spam folder.', '“৫০ টাকা রিচার্জ করলাম কিন্তু ১ জিবি পেলাম না” লেখা এক গ্রাহকের মেসেজ স্প্যাম ফোল্ডারে চলে গেছে।') }] },
        { id: 'propose', text: b('Message Farhana with 5 examples: “Customers forward Padma offers to ask about them. Proposal: label these not spam, because they are real questions. OK?”', '৫টা উদাহরণসহ ফারহানাকে লেখো: “গ্রাহকরা প্রশ্ন করতে পদ্মার অফার ফরোয়ার্ড করেন। প্রস্তাব: এগুলোকে স্প্যাম না হিসেবে লেবেল করি, কারণ এগুলো আসল প্রশ্ন। ঠিক আছে?”'), score: { clarify: 2, communicate: 2 },
          feedback: b('Examples, a reason and a concrete proposal, so the owner can fix the definition in one reply.', 'উদাহরণ, কারণ আর একটা নির্দিষ্ট প্রস্তাব, তাই মালিক এক উত্তরেই সংজ্ঞাটা ঠিক করে দিতে পারেন।'),
          replies: [{ from: 'farhana', at: '14:40', text: b('Agreed: not spam. I’ll ask the labelling team to fix those 60 rows.', 'রাজি: স্প্যাম না। লেবেলিং টিমকে ওই ৬০টা সারি ঠিক করতে বলছি।') }] },
        { id: 'drop', text: b('Drop the 105 rows; they’re confusing.', '১০৫টা সারি বাদ দাও; এগুলো গোলমেলে।'), score: { clarify: 0, communicate: 0 },
          feedback: b('Then the model never learns about one of the most common real questions, and handles it however it likes.', 'তাহলে মডেল সবচেয়ে সাধারণ আসল প্রশ্নগুলোর একটা সম্পর্কে কখনো শিখবে না, আর যেমন খুশি তেমন আচরণ করবে।'),
          replies: [{ from: 'imran', at: '16:00', text: b('Customers asking about offers are being flagged. Was the model trained on these?', 'অফার নিয়ে প্রশ্ন করা গ্রাহকদের মেসেজ চিহ্নিত হচ্ছে। মডেল কি এগুলো দিয়ে ট্রেন হয়েছিল?') }] },
        { id: 'noisy', text: b('Ask Tanvir how to train with noisy labels.', 'গোলমেলে লেবেল নিয়ে কীভাবে ট্রেন করবে, তানভীরকে জিজ্ঞেস করো।'), score: { clarify: 1, communicate: 1 },
          feedback: b('There are methods for noisy labels, but here the label is a definition question with a clear owner.', 'গোলমেলে লেবেলের জন্য পদ্ধতি আছে, কিন্তু এখানে লেবেলটা একটা সংজ্ঞার প্রশ্ন, আর তার একজন নির্দিষ্ট মালিক আছেন।'),
          replies: [{ from: 'tanvir', at: '14:30', text: b('There are tricks for noisy labels, but this is a definition question. Ask Farhana.', 'গোলমেলে লেবেলের কিছু কৌশল আছে, কিন্তু এটা সংজ্ঞার প্রশ্ন। ফারহানাকে জিজ্ঞেস করো।') }] },
      ],
      trap: { kind: 'incomplete', text: b('The labels disagreed on a whole kind of message because nobody had defined “spam” for it.', 'এক ধরনের মেসেজের লেবেল মেলেনি, কারণ সেগুলোর জন্য “স্প্যাম” কাকে বলে কেউ ঠিক করেনি।') },
      lesson: b('When labels disagree, show examples to the owner and get the definition fixed, instead of choosing a label yourself.', 'লেবেল না মিললে নিজে লেবেল বেছে না নিয়ে মালিককে উদাহরণ দেখাও, আর সংজ্ঞাটা ঠিক করিয়ে নাও।'),
    },
    {
      id: 'update', kind: 'choose', skills: ['communicate'],
      title: b('Your results summary', 'তোমার ফলাফলের সারাংশ'),
      messages: [{ from: 'farhana', at: '17:00', text: b('Please post a summary for me and Imran.', 'আমার আর ইমরানের জন্য একটা সারাংশ দাও।') }],
      prompt: b('Which summary do you post?', 'কোন সারাংশটা দেবে?'),
      options: [
        { id: 'acc', text: b('“Accuracy 97%. Ready.”', '“অ্যাকুরেসি ৯৭%। রেডি।”'), score: { communicate: 0 },
          feedback: b('That’s the number everyone agreed not to lead with, and it hides the 1% limit.', 'এটা সেই সংখ্যা যা দিয়ে শুরু না করার কথা সবাই মেনেছিলেন, আর এটা ১%-এর সীমাটা লুকিয়ে রাখে।') },
        { id: 'clear', text: b('“Spam filter ready for review. On held-out data, 0.9% of real messages are flagged (limit 1%) and 84% of spam is caught; the keyword rule gets 3.1% and 61%. Banglish is weaker: 72% of spam caught. Padma offer messages are now “not spam”, as you agreed. Fixed seed, stratified split, pipeline fitted on training data only. Next: more Banglish examples, and the trade-off curve for Thursday’s call.”', '“স্প্যাম ফিল্টার রিভিউর জন্য রেডি। আলাদা রাখা ডেটায় ০.৯% আসল মেসেজ চিহ্নিত হয় (সীমা ১%) আর ৮৪% স্প্যাম ধরা পড়ে; keyword নিয়মে ৩.১% আর ৬১%। বাংলিশে দুর্বল: ৭২% স্প্যাম ধরা পড়ে। আপনার সম্মতি অনুযায়ী পদ্মার অফার মেসেজ এখন “স্প্যাম না”। নির্দিষ্ট seed, stratified ভাগ, শুধু ট্রেনিং ডেটায় fit করা pipeline। এরপর: আরও বাংলিশ উদাহরণ, আর বৃহস্পতিবারের কলের জন্য trade-off-এর curve।”'), score: { communicate: 2 },
          feedback: b('The agreed metric first, a baseline, a known weakness, the label decision and the next step, in plain words.', 'আগে ঠিক হওয়া মেট্রিক, তারপর বেসলাইন, জানা দুর্বলতা, লেবেলের সিদ্ধান্ত আর পরের ধাপ, সহজ ভাষায়।') },
        { id: 'table', text: b('A confusion matrix and a classification report, with no explanation.', 'কোনো ব্যাখ্যা ছাড়া একটা confusion matrix আর classification report।'), score: { communicate: 1 },
          feedback: b('Correct numbers, but Imran and marketing can’t read them. Lead with the agreed metric in plain words.', 'সংখ্যাগুলো ঠিক, কিন্তু ইমরান আর মার্কেটিং এগুলো পড়তে পারবেন না। ঠিক হওয়া মেট্রিক দিয়ে সহজ ভাষায় শুরু করো।') },
      ],
      trap: { kind: 'update', text: b('Your lead and a manager facing the client both need the honest result against the agreed limit.', 'তোমার লিড আর ক্লায়েন্টের মুখোমুখি হওয়া ম্যানেজার, দুজনেরই ঠিক হওয়া সীমার সঙ্গে মিলিয়ে সৎ ফলাফলটা দরকার।') },
      lesson: b('Lead with the agreed metric against a baseline, name known weaknesses, and keep it readable for non-specialists.', 'বেসলাইনের পাশে ঠিক হওয়া মেট্রিক দিয়ে শুরু করো, জানা দুর্বলতার কথা বলো, আর বিশেষজ্ঞ নন এমন পাঠকের জন্যও পড়ার মতো রাখো।'),
    },
  ],
};

// Order in the lobby: the free sample first. Every project is a task an intern could be
// given in a real job: an existing system, unclear requirements and colleagues to work with.
export const PROJECTS: Project[] = [revenue, courierRoute, libraryFines, campusMap, dropout, spamFilter];
export const getProject = (id: string) => PROJECTS.find((p) => p.id === id);
