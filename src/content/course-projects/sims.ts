// Hands-on deliverables that close each scripted Project Lab simulation. Each one
// asks the intern to build what the simulation decided, with the decisions stated
// in full (so it only opens after the simulation is finished). Expected results
// were computed by reference solutions.

import { b, r, type Deliverable } from './types.ts';

const salesReport: Deliverable = {
  goal: b(
    'Write the real revenue query with the definition agreed in the simulation: delivered orders only, revenue = qty × unit_price, months in Dhaka time (UTC+6), 2026 only, and no double counting from split payments. Prove it with checks and send the team update.',
    'সিমুলেশনে ঠিক হওয়া সংজ্ঞা দিয়ে আসল রেভিনিউ কোয়েরি লেখো: শুধু delivered অর্ডার, রেভিনিউ = qty × unit_price, মাস ঢাকার সময়ে (UTC+6), শুধু ২০২৬, আর split payment থেকে দুবার গোনা না। চেক দিয়ে প্রমাণ করো, আর টিমকে আপডেট পাঠাও।'),
  requirements: [
    b('Load the starter shop.sql into MySQL 8. Write revenue.sql: one query returning month (YYYY-MM), delivered orders and revenue for 2026, ordered by month.', 'স্টার্টারের shop.sql MySQL 8-এ লোড করো। revenue.sql লেখো: একটা কোয়েরি, যা ২০২৬-এর জন্য month (YYYY-MM), delivered অর্ডার আর revenue ফেরত দেয়, month ধরে সাজানো।'),
    b('created_at is stored in UTC. Convert before grouping: `CONVERT_TZ(created_at, \'+00:00\', \'+06:00\')` or `created_at + INTERVAL 6 HOUR`. An order at 2026-01-31 19:30 UTC belongs to February.', 'created_at UTC-তে রাখা। গ্রুপ করার আগে রূপান্তর করো: `CONVERT_TZ(created_at, \'+00:00\', \'+06:00\')` বা `created_at + INTERVAL 6 HOUR`। ২০২৬-০১-৩১ ১৯:৩০ UTC-র অর্ডার ফেব্রুয়ারির।'),
    b('Do not join payments for revenue (it repeats item rows once per payment). If you need payments, pre-aggregate them in a subquery.', 'রেভিনিউর জন্য payments জয়েন করবে না (এতে প্রতি পেমেন্টে আইটেমের সারি একবার করে বাড়ে)। payments লাগলে আগে একটা subquery-তে যোগফল করে নাও।'),
    b('checks.sql: (1) item rows before and after each join (15 and 15); (2) the AI’s original query next to yours, showing the difference per month; (3) the orders near midnight on the last day of each month with their Dhaka month.', 'checks.sql: (১) প্রতিটা জয়েনের আগে আর পরে আইটেমের সারি (১৫ আর ১৫); (২) এআই-এর আসল কোয়েরি তোমারটার পাশে, প্রতি মাসের পার্থক্যসহ; (৩) প্রতি মাসের শেষ দিনের মাঝরাতের কাছের অর্ডারগুলো, তাদের ঢাকার মাসসহ।'),
    b('update.md (under 150 words) to Farhana and Imran: the final definition and who agreed it, what was wrong in the AI query, the three checks, and one open question (refunds in a later month).', 'update.md (১৫০ শব্দের কম), ফারহানা আর ইমরানকে: চূড়ান্ত সংজ্ঞা আর কে সম্মতি দিয়েছেন, এআই-এর কোয়েরিতে কী ভুল ছিল, তিনটা চেক, আর একটা খোলা প্রশ্ন (পরের মাসে রিফান্ড)।'),
  ],
  examples: [
    { title: b('Expected result of revenue.sql', 'revenue.sql-এর প্রত্যাশিত ফলাফল'), text: `month   | orders | revenue
2026-01 | 3      | 3520.00
2026-02 | 3      | 3820.00
2026-03 | 3      | 6400.00

(the AI's query gives 5720.00, 6420.00 and 10100.00)` },
  ],
  starter: [
    { name: 'shop.sql', lang: 'sql', code: `CREATE TABLE orders (id INT PRIMARY KEY, created_at DATETIME NOT NULL, status VARCHAR(12) NOT NULL);
CREATE TABLE order_items (id INT PRIMARY KEY, order_id INT NOT NULL, product VARCHAR(40), qty INT NOT NULL, unit_price DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id));
CREATE TABLE payments (id INT PRIMARY KEY, order_id INT NOT NULL, method VARCHAR(10), amount DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id));
-- created_at is UTC
INSERT INTO orders VALUES
 (1,'2026-01-05 10:00:00','delivered'),(2,'2026-01-12 15:30:00','delivered'),(3,'2026-01-20 09:00:00','cancelled'),
 (4,'2026-01-31 19:30:00','delivered'),(5,'2026-02-03 12:00:00','delivered'),(6,'2026-02-14 08:00:00','shipped'),
 (7,'2026-02-28 17:59:00','delivered'),(8,'2026-02-28 18:00:00','delivered'),(9,'2026-03-02 11:00:00','delivered'),
 (10,'2026-03-18 13:45:00','returned'),(11,'2026-03-25 16:20:00','delivered'),(12,'2025-12-31 20:00:00','delivered');
INSERT INTO order_items VALUES
 (1,1,'Notebook',3,120),(2,1,'Pen pack',2,80),(3,2,'Backpack',1,1500),(4,3,'Calculator',1,950),
 (5,4,'Headphones',1,2200),(6,5,'Notebook',5,120),(7,5,'Water bottle',2,350),(8,6,'Desk lamp',1,1800),
 (9,7,'Pen pack',4,80),(10,8,'Backpack',1,1500),(11,9,'Calculator',2,950),(12,10,'Headphones',1,2200),
 (13,11,'Notebook',10,120),(14,11,'Desk lamp',1,1800),(15,12,'Backpack',1,1500);
INSERT INTO payments VALUES
 (1,1,'bKash',520),(2,2,'card',1000),(3,2,'bKash',500),(4,3,'card',950),(5,4,'Nagad',2200),(6,5,'bKash',1300),
 (7,6,'card',1800),(8,7,'cash',320),(9,8,'bKash',700),(10,8,'card',800),(11,9,'card',1900),(12,10,'bKash',2200),
 (13,11,'bKash',1500),(14,11,'Nagad',1500),(15,12,'card',1500);
` },
  ],
  files: [
    { name: 'revenue.sql', required: true, what: b('The final query.', 'চূড়ান্ত কোয়েরি।') },
    { name: 'checks.sql', required: true, what: b('The three checks with their results pasted as comments.', 'তিনটা চেক, ফলাফল কমেন্ট হিসেবে পেস্ট করা।') },
    { name: 'update.md', required: true, what: b('The team update.', 'টিমের আপডেট।') },
  ],
  ui: [
    b('Result columns are named month, orders and revenue; money has two decimals.', 'ফলাফলের কলামের নাম month, orders আর revenue; টাকা দুই দশমিক ঘর পর্যন্ত।'),
    b('The update is skimmable: the definition first, then fixes, checks and the open question as short bullets.', 'আপডেট দ্রুত পড়া যায়: আগে সংজ্ঞা, তারপর সংশোধন, চেক আর খোলা প্রশ্ন ছোট বুলেটে।'),
  ],
  selfTest: [
    b('Your numbers match 3520, 3820 and 6400.', 'তোমার সংখ্যা ৩৫২০, ৩৮২০ আর ৬৪০০-এর সঙ্গে মেলে।'),
    b('Order 12 (31 Dec 2025, 20:00 UTC) counts in January 2026; order 8 (28 Feb, 18:00 UTC) counts in March.', 'অর্ডার ১২ (৩১ ডিসেম্বর ২০২৫, ২০:০০ UTC) জানুয়ারি ২০২৬-এ গোনা হয়; অর্ডার ৮ (২৮ ফেব্রুয়ারি, ১৮:০০ UTC) মার্চে।'),
  ],
  stretch: [b('A version that subtracts refunds in the month of the original order, using a refunds table you design.', 'তোমার ডিজাইন করা একটা refunds টেবিল দিয়ে মূল অর্ডারের মাসে রিফান্ড বাদ দেয় এমন একটা সংস্করণ।')],
  rubric: [
    { id: 'query', area: 'result', weight: 40, title: b('Correct revenue query', 'সঠিক রেভিনিউ কোয়েরি'),
      look: 'Returns exactly 3520/3820/6400 with 3 orders each: delivered only, Dhaka time conversion before grouping and before the year filter, no payments join (or pre-aggregated), qty*unit_price.' },
    { id: 'checks', area: 'result', weight: 25, title: b('Verification', 'যাচাই'),
      look: 'Row counts across joins, side-by-side with the AI query explaining each difference (split payments, cancelled vs delivered, UTC months), midnight boundary orders listed.' },
    { id: 'ui', area: 'ui', weight: 10, title: b('Readable output', 'পড়ার মতো আউটপুট'),
      look: 'Clear aliases, two-decimal money, ordered months, comments in the SQL.' },
    { id: 'update', area: 'docs', weight: 25, title: b('Team update', 'টিমের আপডেট'),
      look: 'Under 150 words, states the agreed definition and who agreed (Imran: delivered only, Dhaka time), what was fixed, evidence, and the refunds question.' },
  ],
  checks: [
    { id: 'tz', rubric: 'query', file: 'revenue.sql', test: { re: r`CONVERT_TZ|INTERVAL\s+6\s+HOUR|\+06:00` },
      label: b('Converts to Dhaka time', 'ঢাকার সময়ে রূপান্তর করে'),
      hint: b('Shift created_at by 6 hours before grouping by month.', 'মাস ধরে গ্রুপ করার আগে created_at ৬ ঘণ্টা সরাও।') },
    { id: 'delivered', rubric: 'query', file: 'revenue.sql', test: { re: r`status\s*=\s*'delivered'|status\s+IN\s*\(\s*'delivered'\s*\)` },
      label: b('Counts delivered orders only', 'শুধু delivered অর্ডার গোনে'),
      hint: b('Filter on status = \'delivered\', as agreed with finance.', 'finance-এর সঙ্গে ঠিক হওয়া মতো status = \'delivered\' দিয়ে ফিল্টার করো।') },
    { id: 'no-payments', rubric: 'query', file: 'revenue.sql', test: { not: r`JOIN\s+payments\s+\w*\s*ON` },
      label: b('No direct join to payments', 'payments-এর সঙ্গে সরাসরি জয়েন নেই'),
      hint: b('Remove the payments join; it repeats item rows.', 'payments জয়েন সরাও; এতে আইটেমের সারি বেড়ে যায়।') },
    { id: 'results', rubric: 'checks', file: 'checks.sql', test: { all: [r`3520`, r`3820`, r`6400`] },
      label: b('Checks show the expected totals', 'চেকে প্রত্যাশিত মোট আছে'),
      hint: b('Paste your query’s results next to the AI query’s results.', 'তোমার কোয়েরির ফলাফল এআই-এর কোয়েরির ফলাফলের পাশে পেস্ট করো।') },
    { id: 'update', rubric: 'update', file: 'update.md', test: { all: [r`delivered`, r`Dhaka|UTC\s*\+\s*6`] },
      label: b('Update states the agreed definition', 'আপডেটে ঠিক হওয়া সংজ্ঞা আছে'),
      hint: b('Name the definition: delivered only, qty × unit price, Dhaka time.', 'সংজ্ঞাটা লেখো: শুধু delivered, qty × unit price, ঢাকার সময়।') },
  ],
  tools: b('MySQL 8 with MySQL Workbench or an online MySQL playground.', 'MySQL Workbench-সহ MySQL 8 বা অনলাইন MySQL প্লেগ্রাউন্ড।'),
};

const courierRoute: Deliverable = {
  goal: b(
    'Implement fastest_route as agreed: real Dijkstra with a priority queue on minutes, one-way roads respected, the path and total km returned, “no route” instead of a crash, and rows with zero or negative times reported to the client rather than used.',
    'ঠিক হওয়া মতো fastest_route লেখো: মিনিটের ওপর priority queue-সহ আসল Dijkstra, একমুখী রাস্তা মানা, পথ আর মোট কিমি ফেরত, ক্র্যাশের বদলে “no route”, আর শূন্য বা ঋণাত্মক সময়ের সারি ব্যবহার না করে ক্লায়েন্টকে জানানো।'),
  requirements: [
    b('`fastest_route(graph, start, end)` returns `(minutes, km, [hubs])` or None, using heapq; a hub is final when popped; never overwrite a better time.', '`fastest_route(graph, start, end)` heapq ব্যবহার করে `(minutes, km, [hubs])` বা None ফেরত দেয়; pop হলে hub চূড়ান্ত; কখনো ভালো সময়কে খারাপ দিয়ে বদলাবে না।'),
    b('Load roads.csv (from, to, minutes, km, oneway). oneway = 1 means only from → to. Rows with minutes ≤ 0 are skipped and listed as `Rejected row N: Farmgate–Gulshan1 has 0 minutes`.', 'roads.csv লোড করো (from, to, minutes, km, oneway)। oneway = 1 মানে শুধু from → to। minutes ≤ 0 এমন সারি বাদ দিয়ে `Rejected row N: Farmgate–Gulshan1 has 0 minutes` আকারে তালিকা দাও।'),
    b('CLI: `python route.py roads.csv FROM TO` prints `FROM → … → TO: M min, K km` or `No route from FROM to TO.`; an unknown hub gives a clear error.', 'CLI: `python route.py roads.csv FROM TO` প্রিন্ট করে `FROM → … → TO: M min, K km` বা `No route from FROM to TO.`; অজানা hub-এ স্পষ্ট এরর।'),
    b('test_route.py with pytest: the slow direct road vs the faster detour, the one-way road, start = end, an unreachable hub, and the rejected rows.', 'pytest দিয়ে test_route.py: ধীর সরাসরি রাস্তা বনাম দ্রুত ঘুরপথ, একমুখী রাস্তা, start = end, পৌঁছানো যায় না এমন hub, আর বাতিল সারি।'),
    b('status.md (under 150 words): the goal agreed (fastest by minutes, km shown), how you verified it, and the rejected rows sent to the client.', 'status.md (১৫০ শব্দের কম): ঠিক হওয়া লক্ষ্য (মিনিটে দ্রুততম, কিমি দেখানো), কীভাবে যাচাই করেছ, আর ক্লায়েন্টকে পাঠানো বাতিল সারি।'),
  ],
  examples: [
    { title: b('Expected results on roads.csv', 'roads.csv-এ প্রত্যাশিত ফলাফল'), text: `Rejected row 11: Farmgate–Gulshan1 has 0 minutes
Rejected row 12: Gulshan1–Badda has -5 minutes
Motijheel → Paltan → Shahbag: 15 min, 4.2 km          (the direct road takes 22)
Motijheel → Paltan → Shahbag → Farmgate → Mirpur10: 52 min, 15.3 km
Moghbazar → Farmgate → Shahbag → Paltan: 31 min, 8.7 km   (Paltan–Moghbazar is one-way)
Motijheel → Motijheel: 0 min, 0.0 km
No route from Motijheel to Airport.` },
  ],
  starter: [
    { name: 'roads.csv', lang: 'csv', note: b('Row numbers count the header as row 1.', 'হেডারকে ১ নম্বর সারি ধরে সারি গোনা হয়।'), code: `from,to,minutes,km,oneway
Motijheel,Paltan,6,1.8,0
Paltan,Shahbag,9,2.4,0
Motijheel,Shahbag,22,3.0,0
Shahbag,Farmgate,12,3.6,0
Paltan,Moghbazar,14,3.9,1
Moghbazar,Farmgate,10,2.7,0
Farmgate,Mirpur10,25,7.5,0
Moghbazar,Tejgaon,8,2.2,0
Tejgaon,Mirpur10,30,8.1,0
Farmgate,Gulshan1,0,6.0,0
Gulshan1,Badda,-5,3.0,0
Uttara,Airport,12,4.5,0
` },
  ],
  files: [
    { name: 'route.py', required: true, what: b('fastest_route and the CLI.', 'fastest_route আর CLI।') },
    { name: 'test_route.py', required: true, what: b('pytest tests.', 'pytest টেস্ট।') },
    { name: 'output.txt', required: true, what: b('The runs from the example and the pytest summary.', 'উদাহরণের রানগুলো আর pytest-এর সারাংশ।') },
    { name: 'status.md', required: true, what: b('The status update.', 'স্ট্যাটাস আপডেট।') },
  ],
  ui: [
    b('Routes print as a readable chain with arrows, minutes and km on one line.', 'রুট তীরচিহ্নসহ পড়ার মতো একটা শিকল আকারে, মিনিট আর কিমি এক লাইনে।'),
    b('Rejected rows name the road and the bad value so the client can fix them.', 'বাতিল সারিতে রাস্তার নাম আর ভুল মান থাকে, যাতে ক্লায়েন্ট ঠিক করতে পারে।'),
  ],
  selfTest: [b('All five example routes match.', 'উদাহরণের পাঁচটা রুটই মেলে।'), b('pytest passes.', 'pytest পাস করে।')],
  stretch: [b('Return the three fastest distinct routes (k shortest paths).', 'তিনটা আলাদা দ্রুততম রুট ফেরত দাও (k shortest paths)।')],
  rubric: [
    { id: 'algo', area: 'result', weight: 40, title: b('Correct Dijkstra', 'সঠিক Dijkstra'),
      look: 'heapq priority queue, settled set, no worse overwrite, one-way respected, path and km returned, start=end, no route; outputs match the example.' },
    { id: 'data', area: 'result', weight: 15, title: b('Bad data handling', 'ভুল ডেটা সামলানো'),
      look: 'Rows 11 and 12 rejected and reported (not patched), unknown hubs handled.' },
    { id: 'tests', area: 'code', weight: 20, title: b('Tests and code', 'টেস্ট আর কোড'),
      look: 'pytest covers the five listed cases and passes; clean functions.' },
    { id: 'ui', area: 'ui', weight: 10, title: b('CLI output', 'CLI আউটপুট'),
      look: 'Readable chains, clear no-route and error messages.' },
    { id: 'status', area: 'docs', weight: 15, title: b('Status update', 'স্ট্যাটাস আপডেট'),
      look: 'States the agreed goal (fastest by minutes, km shown), the evidence, and the rejected rows for the client.' },
  ],
  checks: [
    { id: 'heap', rubric: 'algo', file: 'route.py', test: { re: r`heapq|PriorityQueue` },
      label: b('Uses a priority queue', 'priority queue ব্যবহার করে'),
      hint: b('Use heapq.heappush/heappop on (minutes, hub).', '(minutes, hub)-এর ওপর heapq.heappush/heappop ব্যবহার করো।') },
    { id: 'no-pop0', rubric: 'algo', file: 'route.py', test: { not: r`\.pop\(\s*0\s*\)` },
      label: b('No list.pop(0) (that was breadth-first search)', 'কোনো list.pop(0) নেই (ওটা ছিল breadth-first search)'),
      hint: b('pop(0) takes the oldest entry, not the cheapest.', 'pop(0) সবচেয়ে পুরোনোটা নেয়, সবচেয়ে সস্তাটা না।') },
    { id: 'results', rubric: 'algo', file: 'output.txt', test: { all: [r`15 min, 4\.2 km`, r`31 min, 8\.7 km`, r`No route from Motijheel to Airport`] },
      label: b('Example routes match', 'উদাহরণের রুট মেলে'),
      hint: b('Respect one-way roads and compare with the expected results.', 'একমুখী রাস্তা মানো আর প্রত্যাশিত ফলাফলের সঙ্গে মেলাও।') },
    { id: 'rejected', rubric: 'data', file: 'output.txt', test: { all: [r`Rejected row 11`, r`Rejected row 12`] },
      label: b('Bad rows rejected and reported', 'ভুল সারি বাতিল আর জানানো হয়েছে'),
      hint: b('Skip minutes ≤ 0 and list them with row numbers.', 'minutes ≤ 0 বাদ দিয়ে সারি নম্বরসহ তালিকা দাও।') },
    { id: 'tests', rubric: 'tests', file: 'test_route.py', test: { re: r`def\s+test_` },
      label: b('pytest tests included', 'pytest টেস্ট আছে'),
      hint: b('Add test functions for the five cases.', 'পাঁচটা কেসের জন্য টেস্ট ফাংশন যোগ করো।') },
  ],
  tools: b('Python 3.10+ and pytest.', 'Python 3.10+ আর pytest।'),
};

const libraryFines: Deliverable = {
  goal: b(
    'Build the fine calculator with every rule agreed in the simulation: students ৳5 a day, teachers ৳2 a day until 31 December 2026 and ৳0 from 1 January 2027, staff at the student rate, Fridays and library holidays not counted, the fine capped at the book’s price, and ৳0 for early returns.',
    'সিমুলেশনে ঠিক হওয়া প্রতিটা নিয়ম দিয়ে জরিমানার ক্যালকুলেটর বানাও: স্টুডেন্ট দিনে ৳৫, শিক্ষক ৩১ ডিসেম্বর ২০২৬ পর্যন্ত দিনে ৳২ আর ১ জানুয়ারি ২০২৭ থেকে ৳০, স্টাফ স্টুডেন্টের হারে, শুক্রবার আর লাইব্রেরির ছুটি গোনা হবে না, জরিমানা সর্বোচ্চ বইয়ের দাম, আর আগে ফেরত দিলে ৳০।'),
  requirements: [
    b('`enum MemberType { STUDENT, TEACHER, STAFF }` with the rate decided per day (a `RatePolicy` interface or a method on the enum), so the teacher change on 1 January is applied day by day.', '`enum MemberType { STUDENT, TEACHER, STAFF }`, প্রতিদিনের হার ঠিক হবে দিন ধরে (একটা `RatePolicy` ইন্টারফেস বা enum-এর একটা মেথড), যাতে ১ জানুয়ারির শিক্ষকের পরিবর্তন দিন ধরে প্রয়োগ হয়।'),
    b('A `LibraryCalendar` knows Fridays and the holidays (2026-12-16, 2026-12-25, 2027-02-21). Late days are the days after the due date up to and including the return date that are not Fridays or holidays.', 'একটা `LibraryCalendar` শুক্রবার আর ছুটির দিন (2026-12-16, 2026-12-25, 2027-02-21) জানে। দেরির দিন হলো due date-এর পরের দিন থেকে ফেরত দেওয়ার দিন পর্যন্ত (সেদিনসহ) যেসব দিন শুক্রবার বা ছুটি না।'),
    b('`long fine(Member m, LocalDate due, LocalDate returned, long bookPrice)`; fields private; invalid input (null, negative price) throws IllegalArgumentException.', '`long fine(Member m, LocalDate due, LocalDate returned, long bookPrice)`; ফিল্ড private; ভুল ইনপুট (null, ঋণাত্মক দাম) IllegalArgumentException ছোড়ে।'),
    b('Read loans.csv and print one line per loan exactly as in the example, then the total.', 'loans.csv পড়ে উদাহরণের মতো হুবহু প্রতি ঋণে এক লাইন প্রিন্ট করো, তারপর মোট।'),
    b('JUnit 5 tests for every loan in loans.csv plus the rule edges; status.md (under 150 words) with the rules, evidence and the open question (staff rate to be confirmed).', 'loans.csv-এর প্রতিটা ঋণ আর নিয়মের সীমার জন্য JUnit 5 টেস্ট; status.md (১৫০ শব্দের কম), নিয়ম, প্রমাণ আর খোলা প্রশ্নসহ (স্টাফের হার নিশ্চিত হওয়া বাকি)।'),
  ],
  examples: [
    { title: b('Expected output for loans.csv', 'loans.csv-এর প্রত্যাশিত আউটপুট'), text: `L1 STUDENT due 2026-12-01 returned 2026-11-28: ৳0 (returned early)
L2 STUDENT due 2026-12-01 returned 2026-12-10: ৳40 (8 late days)
L3 TEACHER due 2026-12-30 returned 2027-01-03: ৳2 (1 day at ৳2, 2 days at ৳0)
L4 STUDENT due 2026-12-10 returned 2026-12-28: ৳70 (14 late days)
L5 STUDENT due 2026-11-01 returned 2027-01-10: ৳250 (capped at the book price; 59 late days = ৳295)
L6 STAFF   due 2026-12-20 returned 2026-12-27: ৳30 (6 late days)
L7 TEACHER due 2026-12-01 returned 2026-12-08: ৳12 (6 late days)
Total: ৳404` },
  ],
  starter: [
    { name: 'loans.csv', lang: 'csv', code: `loan_id,member_type,due,returned,book_price
L1,student,2026-12-01,2026-11-28,450
L2,student,2026-12-01,2026-12-10,450
L3,teacher,2026-12-30,2027-01-03,600
L4,student,2026-12-10,2026-12-28,450
L5,student,2026-11-01,2027-01-10,250
L6,staff,2026-12-20,2026-12-27,800
L7,teacher,2026-12-01,2026-12-08,900
` },
  ],
  files: [
    { name: '*.java', required: true, what: b('Source and JUnit test files.', 'সোর্স আর JUnit টেস্ট ফাইল।') },
    { name: 'output.txt', required: true, what: b('Output for loans.csv and the test results.', 'loans.csv-এর আউটপুট আর টেস্টের ফলাফল।') },
    { name: 'status.md', required: true, what: b('The status update.', 'স্ট্যাটাস আপডেট।') },
  ],
  ui: [
    b('Each line explains the fine (late days, rates, cap), so a librarian can answer a student’s question.', 'প্রতিটা লাইন জরিমানা ব্যাখ্যা করে (দেরির দিন, হার, সর্বোচ্চ সীমা), যাতে একজন লাইব্রেরিয়ান স্টুডেন্টের প্রশ্নের উত্তর দিতে পারেন।'),
    b('Bad CSV rows are reported with the row number, not a stack trace.', 'ভুল CSV সারি সারি নম্বরসহ জানানো হয়, stack trace না।'),
  ],
  selfTest: [b('Match all seven lines and the total ৳404.', 'সাতটা লাইন আর মোট ৳৪০৪ মেলাও।'), b('Run the JUnit tests.', 'JUnit টেস্ট চালাও।')],
  stretch: [b('Load holidays from a file the library can edit.', 'লাইব্রেরি এডিট করতে পারে এমন একটা ফাইল থেকে ছুটির দিন লোড করো।')],
  rubric: [
    { id: 'rules', area: 'result', weight: 40, title: b('All rules correct', 'সব নিয়ম সঠিক'),
      look: 'Output matches all seven lines and ৳404: early return 0, Fridays and holidays skipped, teacher rate changes on 1 Jan 2027 day by day, staff at student rate, cap at book price.' },
    { id: 'design', area: 'code', weight: 25, title: b('Object-oriented design', 'অবজেক্ট-ওরিয়েন্টেড ডিজাইন'),
      look: 'MemberType enum (no free strings), rate per day via policy/enum, LibraryCalendar separate, private fields, input validation.' },
    { id: 'tests', area: 'result', weight: 15, title: b('Tests', 'টেস্ট'),
      look: 'JUnit tests for every loan and the edges (due date itself, a Friday, 31 Dec/1 Jan), all passing.' },
    { id: 'ui', area: 'ui', weight: 5, title: b('Explanations in output', 'আউটপুটে ব্যাখ্যা'),
      look: 'Each line explains the fine; bad rows reported clearly.' },
    { id: 'status', area: 'docs', weight: 15, title: b('Status update', 'স্ট্যাটাস আপডেট'),
      look: 'Rules implemented with who approved the teacher change, evidence, staff rate pending confirmation.' },
  ],
  checks: [
    { id: 'enum', rubric: 'design', file: '*.java', test: { re: r`enum\s+MemberType` },
      label: b('MemberType is an enum', 'MemberType একটা enum'),
      hint: b('Replace the public type string with enum MemberType.', 'public type স্ট্রিংয়ের বদলে enum MemberType দাও।') },
    { id: 'calendar', rubric: 'design', file: '*.java', test: { all: [r`FRIDAY`, r`2026-12-16|2026,\s*12,\s*16`] },
      label: b('Calendar skips Fridays and holidays', 'ক্যালেন্ডার শুক্রবার আর ছুটি বাদ দেয়'),
      hint: b('Check DayOfWeek.FRIDAY and the holiday list.', 'DayOfWeek.FRIDAY আর ছুটির তালিকা দেখো।') },
    { id: 'results', rubric: 'rules', file: 'output.txt', test: { all: [r`L3[^\n]*৳2\b`, r`L5[^\n]*৳250`, r`Total:\s*৳404`] },
      label: b('Fines match the expected output', 'জরিমানা প্রত্যাশিত আউটপুটের সঙ্গে মেলে'),
      hint: b('Check the teacher change on 1 January and the cap.', '১ জানুয়ারির শিক্ষকের পরিবর্তন আর সর্বোচ্চ সীমা দেখো।') },
    { id: 'tests', rubric: 'tests', file: '*.java', test: { re: r`@Test` },
      label: b('JUnit tests included', 'JUnit টেস্ট আছে'),
      hint: b('Add JUnit 5 tests for each loan.', 'প্রতিটা ঋণের জন্য JUnit 5 টেস্ট যোগ করো।') },
  ],
  tools: b('JDK 17 and JUnit 5 in IntelliJ IDEA, VS Code or NetBeans.', 'IntelliJ IDEA, VS Code বা NetBeans-এ JDK 17 আর JUnit 5।'),
};

const campusMap: Deliverable = {
  goal: b(
    'Build the campus map page as agreed: coordinates in metres from the south-west gate (y north), one uniform scale so shapes never stretch, the brochure view (main road horizontal) by default with a “North up” toggle, zoom around the cursor or pinch point, and an arrow to the far-away medical college that jumps there when tapped.',
    'ঠিক হওয়া মতো ক্যাম্পাস ম্যাপের পেজ বানাও: দক্ষিণ-পশ্চিম গেট থেকে মিটারে স্থানাঙ্ক (y উত্তরে), একটাই সমান স্কেল যাতে আকার কখনো টানা না হয়, ডিফল্টে ব্রোশিওর ভিউ (প্রধান রাস্তা আনুভূমিক) আর একটা “North up” টগল, কার্সর বা পিঞ্চের বিন্দু ঘিরে জুম, আর দূরের মেডিকেল কলেজের দিকে একটা তীর, যা ট্যাপ করলে সেখানে নিয়ে যায়।'),
  requirements: [
    b('index.html + map.js (plain JavaScript, no map library) drawing buildings.json (starter) on a canvas that fills the window and redraws on resize, sharp on high-DPI screens (devicePixelRatio).', 'index.html + map.js (সাধারণ JavaScript, কোনো ম্যাপ লাইব্রেরি না), যা স্টার্টারের buildings.json একটা ক্যানভাসে আঁকে, ক্যানভাস পুরো উইন্ডো জুড়ে থাকে আর resize-এ আবার আঁকে, high-DPI স্ক্রিনে ঝকঝকে (devicePixelRatio)।'),
    b('Transform: one scale = min(width / mapWidth, height / mapHeight) × zoom, y flipped (screen y = height − …), the main campus centred. A 100 m square building must look square on any screen.', 'রূপান্তর: একটাই স্কেল = min(width / mapWidth, height / mapHeight) × zoom, y উল্টানো (screen y = height − …), প্রধান ক্যাম্পাস মাঝখানে। ১০০ মিটারের বর্গাকার ভবন যেকোনো স্ক্রিনে বর্গাকার দেখাবে।'),
    b('Brochure view rotates the map so the main road (from the starter’s road segment) is horizontal; the “North up” button switches to true north and shows a north arrow in both views.', 'ব্রোশিওর ভিউ ম্যাপটা এমনভাবে ঘোরায় যাতে প্রধান রাস্তা (স্টার্টারের রাস্তার অংশ থেকে) আনুভূমিক থাকে; “North up” বোতাম আসল উত্তরে বদলায়, আর দুই ভিউতেই একটা উত্তরের তীর দেখায়।'),
    b('Zoom with the wheel, pinch and +/− buttons around the pointer, so the point under the cursor stays put; pan by dragging; zooming in 10 times and out 10 times returns exactly to the start; a reset button.', 'হুইল, পিঞ্চ আর +/− বোতাম দিয়ে পয়েন্টার ঘিরে জুম, যাতে কার্সরের নিচের বিন্দু নড়ে না; টেনে প্যান; ১০ বার জুম ইন আর ১০ বার জুম আউট করলে ঠিক শুরুতে ফেরে; একটা রিসেট বোতাম।'),
    b('The map opens on the main campus (the medical college is excluded from the initial fit); an edge arrow labelled “Medical College →” points towards it and animates the view there when tapped. Hover or tap a building to show its name.', 'ম্যাপ খোলে প্রধান ক্যাম্পাসে (শুরুর ফিটে মেডিকেল কলেজ বাদ); কিনারায় “Medical College →” লেখা একটা তীর তার দিকে নির্দেশ করে, আর ট্যাপ করলে ভিউ সেখানে নিয়ে যায়। কোনো ভবনের ওপর হোভার বা ট্যাপ করলে নাম দেখায়।'),
    b('checks.md: screenshots-based check list (phone-shaped and wide window, square building, north gate position in both views, zoom round trip) with what you saw.', 'checks.md: স্ক্রিনশটভিত্তিক যাচাইয়ের তালিকা (ফোনের মতো আর চওড়া উইন্ডো, বর্গাকার ভবন, দুই ভিউতে উত্তরের গেটের অবস্থান, জুমে ঘুরে আসা), তুমি কী দেখেছ তাসহ।'),
  ],
  examples: [
    { title: b('Transform you should end up with (one way to write it)', 'যে রূপান্তরে পৌঁছানো উচিত (লেখার একটা উপায়)'), text: `scale = Math.min(W / mapW, H / mapH) * zoom      // one scale for both axes
sx = W / 2 + (x - cx) * scale                    // cx, cy: centre of the view in metres
sy = H / 2 - (y - cy) * scale                    // minus: canvas y grows downwards
// rotate (x - cx, y - cy) by -roadAngle first in brochure view` },
  ],
  starter: [
    { name: 'buildings.json', lang: 'json', note: b('Metres from the south-west gate; y points north. The medical college is 3 km away.', 'দক্ষিণ-পশ্চিম গেট থেকে মিটারে; y উত্তরে। মেডিকেল কলেজ ৩ কিমি দূরে।'), code: `{
  "mainRoad": [[0, 0], [400, 300]],
  "gates": [{ "name": "South-west gate", "x": 0, "y": 0 }, { "name": "North gate", "x": 180, "y": 520 }],
  "buildings": [
    { "name": "Admin Building", "x": 60, "y": 80, "w": 100, "h": 100 },
    { "name": "Library", "x": 220, "y": 150, "w": 80, "h": 120 },
    { "name": "CSE Building", "x": 300, "y": 320, "w": 140, "h": 60 },
    { "name": "Auditorium", "x": 90, "y": 360, "w": 120, "h": 90 },
    { "name": "Cafeteria", "x": 380, "y": 120, "w": 60, "h": 50 },
    { "name": "Medical College", "x": 3100, "y": 900, "w": 150, "h": 110, "far": true }
  ]
}
` },
  ],
  files: [
    { name: 'index.html', required: true, what: b('The page.', 'পেজ।') },
    { name: 'map.js', required: true, what: b('Drawing, transform and interaction code (a CSS file is fine too).', 'আঁকা, রূপান্তর আর ইন্টারঅ্যাকশনের কোড (একটা CSS ফাইলও চলবে)।') },
    { name: 'checks.md', required: true, what: b('The visual check list and results.', 'দেখে যাচাইয়ের তালিকা আর ফলাফল।') },
    { name: 'screenshot*', required: true, what: b('At least two screenshots: a phone-shaped window and a wide one (one in North-up view).', 'অন্তত দুটো স্ক্রিনশট: একটা ফোনের মতো উইন্ডো আর একটা চওড়া (একটা North-up ভিউতে)।') },
  ],
  ui: [
    b('Buttons (North up, +, −, reset) are large enough to tap (at least 44 px) and labelled for screen readers.', 'বোতামগুলো (North up, +, −, রিসেট) ট্যাপ করার মতো বড় (অন্তত ৪৪ px), আর স্ক্রিন রিডারের জন্য লেবেলসহ।'),
    b('Building names stay readable at every zoom level (font size in screen pixels, not metres) and don’t overlap badly.', 'প্রতিটা জুম লেভেলে ভবনের নাম পড়া যায় (ফন্টের মাপ স্ক্রিন পিক্সেলে, মিটারে না) আর খুব বেশি একটার ওপর আরেকটা পড়ে না।'),
    b('The current view (Brochure / North up) is always shown, with a north arrow.', 'বর্তমান ভিউ (Brochure / North up) সবসময় দেখায়, উত্তরের তীরসহ।'),
  ],
  selfTest: [
    b('Admin Building (100 × 100 m) is square on a 390 × 844 and a 1440 × 900 window.', 'Admin Building (১০০ × ১০০ মিটার) ৩৯০ × ৮৪৪ আর ১৪৪০ × ৯০০ উইন্ডোতে বর্গাকার।'),
    b('In North-up view the North gate is above the South-west gate.', 'North-up ভিউতে North gate, South-west gate-এর ওপরে।'),
    b('Zoom 10 in, 10 out with the cursor on the Library: it returns exactly.', 'Library-র ওপর কার্সর রেখে ১০ বার ইন, ১০ বার আউট: ঠিক আগের জায়গায় ফেরে।'),
  ],
  stretch: [b('Keyboard controls (arrows to pan, +/− to zoom) and a search box that flies to a building.', 'কিবোর্ড কন্ট্রোল (প্যানের জন্য তীর, জুমের জন্য +/−) আর একটা সার্চ বক্স, যা কোনো ভবনে উড়িয়ে নিয়ে যায়।')],
  rubric: [
    { id: 'transform', area: 'result', weight: 30, title: b('Correct transform', 'সঠিক রূপান্তর'),
      look: 'Single uniform scale (Math.min), y flipped, centred, resize and devicePixelRatio handled; squares stay square.' },
    { id: 'views', area: 'result', weight: 20, title: b('Views, zoom and the far building', 'ভিউ, জুম আর দূরের ভবন'),
      look: 'Brochure rotation from the road angle with North-up toggle, zoom around pointer with exact round trip, pan, reset, initial fit excludes the medical college, edge arrow jumps there.' },
    { id: 'ui', area: 'ui', weight: 30, title: b('Map usability', 'ম্যাপের ব্যবহারযোগ্যতা'),
      look: 'Tap-sized labelled controls, readable labels at all zooms, view indicator and north arrow, hover/tap names, works on touch; judge screenshots if visible.' },
    { id: 'checks', area: 'docs', weight: 10, title: b('Visual checks', 'দেখে যাচাই'),
      look: 'checks.md covers both screen shapes, both views, the square and the zoom round trip with observations.' },
    { id: 'code', area: 'code', weight: 10, title: b('Code quality', 'কোডের মান'),
      look: 'Transform in one place with an inverse for hit testing, no magic numbers, data loaded from JSON.' },
  ],
  checks: [
    { id: 'uniform', rubric: 'transform', file: '*.js', test: { re: r`Math\.min\s*\(` },
      label: b('One uniform scale (Math.min)', 'একটাই সমান স্কেল (Math.min)'),
      hint: b('Use Math.min of the two axis scales for both x and y.', 'x আর y দুটোর জন্যই দুই অক্ষের স্কেলের Math.min ব্যবহার করো।') },
    { id: 'dpr', rubric: 'transform', file: '*.js', test: { re: r`devicePixelRatio` },
      label: b('Handles high-DPI screens', 'high-DPI স্ক্রিন সামলায়'),
      hint: b('Scale the canvas backing store by window.devicePixelRatio.', 'ক্যানভাসের backing store window.devicePixelRatio দিয়ে স্কেল করো।') },
    { id: 'zoom', rubric: 'views', file: '*.js', test: { all: [r`wheel`, r`touch|pointer`] },
      label: b('Wheel and touch zoom', 'হুইল আর টাচে জুম'),
      hint: b('Handle wheel events and pinch (touch/pointer events).', 'wheel ইভেন্ট আর পিঞ্চ (touch/pointer ইভেন্ট) সামলাও।') },
    { id: 'northup', rubric: 'views', file: 'index.html', test: { re: r`North\s*up` },
      label: b('North-up toggle present', 'North-up টগল আছে'),
      hint: b('Add a “North up” button.', 'একটা “North up” বোতাম যোগ করো।') },
    { id: 'screens', rubric: 'ui', test: { images: 2 },
      label: b('Two screenshots uploaded', 'দুটো স্ক্রিনশট আপলোড হয়েছে'),
      hint: b('Upload a phone-shaped and a wide screenshot.', 'একটা ফোনের মতো আর একটা চওড়া স্ক্রিনশট আপলোড করো।') },
  ],
  tools: b('Any browser and code editor; browser DevTools device mode for phone sizes.', 'যেকোনো ব্রাউজার আর কোড এডিটর; ফোনের মাপের জন্য ব্রাউজারের DevTools device mode।'),
};

const dropout: Deliverable = {
  goal: b(
    'Build the dropout model as agreed: predict in week 3 using only week-3 features, rank students, and report recall in the advisors’ call list (the top 6% of students, 45 of the 750 test students) as the main number with accuracy beside it, against the attendance baseline, on data v2 (late withdrawals counted as dropped).',
    'ঠিক হওয়া মতো ড্রপআউট মডেল বানাও: শুধু তৃতীয় সপ্তাহের feature দিয়ে তৃতীয় সপ্তাহে অনুমান, স্টুডেন্টদের র‍্যাঙ্ক করা, আর অ্যাডভাইজারদের কল তালিকায় (শীর্ষ ৬% স্টুডেন্ট, ৭৫০ জন টেস্ট স্টুডেন্টের ৪৫ জন) recall-কে মূল সংখ্যা হিসেবে, পাশে accuracy, attendance baseline-এর বিপরীতে, data v2-তে (দেরিতে প্রত্যাহারও ড্রপ হিসেবে গোনা)।'),
  requirements: [
    b('Use `make_students()` (starter). Drop final_grade (it is known only after the term). Split 70/30 with random_state=42, stratify=y.', '`make_students()` (স্টার্টার) ব্যবহার করো। final_grade বাদ দাও (এটা টার্ম শেষ হলে জানা যায়)। random_state=42, stratify=y দিয়ে ৭০/৩০ ভাগ করো।'),
    b('Baseline: flag the 45 test students with the lowest attendance_wk3 → recall 0.231. Logistic regression in a Pipeline (scaler inside) reaches about 0.37; beat the baseline clearly and report your best.', 'Baseline: সবচেয়ে কম attendance_wk3-এর ৪৫ জন টেস্ট স্টুডেন্টকে চিহ্নিত করো → recall ০.২৩১। Pipeline-এ logistic regression (scaler ভেতরে) প্রায় ০.৩৭-এ পৌঁছায়; baseline-কে স্পষ্টভাবে হারাও আর তোমার সেরাটা জানাও।'),
    b('Show the leak: the AI notebook’s 0.97 accuracy came from final_grade and a scaler fitted before the split; reproduce it once and explain.', 'leak-টা দেখাও: এআই notebook-এর ০.৯৭ accuracy এসেছিল final_grade আর ভাগের আগে fit করা scaler থেকে; একবার আবার করে ব্যাখ্যা করো।'),
    b('Groups: recall in the call list for students with and without a job.', 'দল: চাকরি আছে আর নেই এমন স্টুডেন্টদের জন্য কল তালিকায় recall।'),
    b('summary.md for Farhana and Imran (under 200 words): recall@45 vs baseline, accuracy beside it, data version v2, the group result and known weaknesses.', 'ফারহানা আর ইমরানের জন্য summary.md (২০০ শব্দের কম): baseline-এর তুলনায় recall@45, পাশে accuracy, data version v2, দলের ফলাফল আর জানা দুর্বলতা।'),
  ],
  examples: [
    { title: b('Numbers your setup should reproduce', 'যে সংখ্যাগুলো তোমার সেটআপকে আবার পেতে হবে'), text: `students 2500, drop rate 0.087; test 750 students, 65 droppers; call list 45
attendance baseline       recall@45 0.231
logistic regression       recall@45 0.369   accuracy 0.916   (all "no drop": 0.913)` },
  ],
  starter: [
    { name: 'make_students.py', lang: 'python', note: b('Copy unchanged. final_grade is there on purpose: do not use it.', 'না বদলে কপি করো। final_grade ইচ্ছে করেই আছে: ব্যবহার করবে না।'), code: `import numpy as np
import pandas as pd


def make_students(n=2500, seed=3):
    rng = np.random.default_rng(seed)
    att = np.clip(rng.normal(0.82, 0.15, n), 0, 1).round(2)
    quiz1 = np.clip(rng.normal(62, 18, n), 0, 100).round(0)
    logins = rng.poisson(9, n)
    job = rng.choice([0, 1], n, p=[0.75, 0.25])
    commute = rng.choice([15, 30, 60, 90], n, p=[0.3, 0.35, 0.25, 0.1])
    z = -4.55 - 11.0 * (att - 0.82) - 0.05 * (quiz1 - 62) - 0.2 * (logins - 9) + 1.0 * job + 0.012 * commute + rng.normal(0, 0.5, n)
    dropped = (rng.random(n) < 1 / (1 + np.exp(-z))).astype(int)
    final = np.where(dropped == 1, np.nan, np.clip(quiz1 * 0.6 + rng.normal(30, 8, n), 0, 100).round(0))
    return pd.DataFrame({'student_id': [f'S{i:04d}' for i in range(1, n + 1)], 'attendance_wk3': att, 'quiz1': quiz1, 'logins_wk3': logins,
                         'has_job': job, 'commute_min': commute, 'final_grade': final, 'dropped': dropped})
` },
  ],
  files: [
    { name: '*.ipynb', required: true, what: b('The notebook with outputs.', 'আউটপুটসহ notebook।') },
    { name: 'summary.md', required: true, what: b('The results summary.', 'ফলাফলের সারাংশ।') },
    { name: '*.png', required: false, what: b('Optional: recall in the top k against k for model and baseline.', 'ঐচ্ছিক: মডেল আর baseline-এর জন্য k বনাম শীর্ষ k-তে recall।') },
  ],
  ui: [
    b('The summary leads with one sentence a non-specialist understands: “Of 65 students who dropped, the call list catches N; attendance alone catches 15.”', 'সারাংশ শুরু হয় এমন এক বাক্যে, যা অবিশেষজ্ঞও বোঝে: “ড্রপ করা ৬৫ জনের মধ্যে কল তালিকা ধরে N জনকে; শুধু উপস্থিতি ধরে ১৫ জনকে।”'),
    b('Any chart has labelled axes, a legend and the 45-student line marked.', 'যেকোনো চার্টে অক্ষের নাম, লেজেন্ড আর ৪৫ জনের রেখা চিহ্নিত।'),
  ],
  selfTest: [b('Reproduce the baseline 0.231 and logistic 0.369.', 'baseline ০.২৩১ আর logistic ০.৩৬৯ আবার বের করো।'), b('Confirm final_grade is not a feature.', 'নিশ্চিত হও final_grade কোনো feature না।')],
  stretch: [b('Calibrated probabilities so advisors can see risk per student.', 'ক্যালিব্রেট করা সম্ভাবনা, যাতে অ্যাডভাইজাররা প্রতি স্টুডেন্টের ঝুঁকি দেখতে পারেন।')],
  rubric: [
    { id: 'model', area: 'result', weight: 35, title: b('Agreed metric and model', 'ঠিক হওয়া মেট্রিক আর মডেল'),
      look: 'recall@45 on the held-out test set as main metric with accuracy beside it, baseline 0.231 reproduced, model clearly better (about 0.37 or more), week-3 features only.' },
    { id: 'leak', area: 'result', weight: 20, title: b('Leakage handled', 'leak সামলানো'),
      look: 'final_grade removed, scaler inside the pipeline, the AI notebook’s inflated accuracy reproduced and explained.' },
    { id: 'groups', area: 'result', weight: 10, title: b('Group check', 'দলভিত্তিক যাচাই'),
      look: 'Recall in the call list by has_job reported and discussed.' },
    { id: 'ui', area: 'ui', weight: 10, title: b('Readable results', 'পড়ার মতো ফলাফল'),
      look: 'Plain-language lead sentence, labelled charts, tidy tables.' },
    { id: 'summary', area: 'docs', weight: 25, title: b('Results summary', 'ফলাফলের সারাংশ'),
      look: 'Under 200 words, agreed metric vs baseline, accuracy beside it, data v2 named, group result and weaknesses.' },
  ],
  checks: [
    { id: 'generator', rubric: 'model', file: '*.ipynb', test: { re: r`def make_students` },
      label: b('Uses the starter data', 'স্টার্টারের ডেটা ব্যবহার করে'),
      hint: b('Paste make_students() unchanged.', 'make_students() না বদলে পেস্ট করো।') },
    { id: 'pipeline', rubric: 'leak', file: '*.ipynb', test: { re: r`Pipeline\(|make_pipeline\(` },
      label: b('Scaler inside a Pipeline', 'Pipeline-এর ভেতরে scaler'),
      hint: b('Fit scaling inside a Pipeline so the test set never leaks in.', 'Pipeline-এর ভেতরে স্কেলিং fit করো, যাতে test সেট কখনো ঢুকে না পড়ে।') },
    { id: 'baseline', rubric: 'model', file: '*.ipynb', test: { re: r`0\.231` },
      label: b('Attendance baseline reproduced', 'Attendance baseline আবার পাওয়া গেছে'),
      hint: b('Flag the 45 lowest-attendance test students and compute recall.', 'সবচেয়ে কম উপস্থিতির ৪৫ জন টেস্ট স্টুডেন্টকে চিহ্নিত করে recall হিসাব করো।') },
    { id: 'summary', rubric: 'summary', file: 'summary.md', test: { all: [r`recall`, r`baseline`, r`v2`] },
      label: b('Summary names recall, baseline and data v2', 'সারাংশে recall, baseline আর data v2 আছে'),
      hint: b('Lead with recall@45 against the baseline and name the data version.', 'baseline-এর তুলনায় recall@45 দিয়ে শুরু করো, আর ডেটার সংস্করণের নাম দাও।') },
  ],
  tools: b('Google Colab or Jupyter with pandas and scikit-learn.', 'pandas আর scikit-learn-সহ Google Colab বা Jupyter।'),
};

const spamFilter: Deliverable = {
  goal: b(
    'Train the SMS spam filter to the agreed target: at most 1% of real messages flagged on held-out data, then catch as much spam as possible, with results for Banglish messages shown separately and a comparison with a keyword rule.',
    'ঠিক হওয়া লক্ষ্যে SMS স্প্যাম ফিল্টার ট্রেন করো: আলাদা রাখা ডেটায় সর্বোচ্চ ১% আসল মেসেজ চিহ্নিত, তারপর যত বেশি সম্ভব স্প্যাম ধরা; Banglish মেসেজের ফলাফল আলাদা দেখানো, আর একটা keyword নিয়মের সঙ্গে তুলনা।'),
  requirements: [
    b('Data: the public UCI SMS Spam Collection (5,574 English messages) plus the starter banglish.csv. Split stratified 80/20 with random_state=42.', 'ডেটা: পাবলিক UCI SMS Spam Collection (৫,৫৭৪টা ইংরেজি মেসেজ), সঙ্গে স্টার্টারের banglish.csv। random_state=42 দিয়ে stratified ৮০/২০ ভাগ।'),
    b('Pipeline(TfidfVectorizer or CountVectorizer, MultinomialNB or LogisticRegression). Choose the decision threshold on training folds (cross_val_predict) so the real-message flag rate is ≤ 1%; apply it once to the test set.', 'Pipeline(TfidfVectorizer বা CountVectorizer, MultinomialNB বা LogisticRegression)। training fold-এ (cross_val_predict) এমন থ্রেশহোল্ড বাছো যাতে আসল মেসেজ চিহ্নিত হওয়ার হার ≤ ১%; test সেটে একবার প্রয়োগ করো।'),
    b('Report on the test set: real messages flagged (target ≤ 1%), spam caught (recall), for English and Banglish separately, and the same numbers for the keyword rule (“free”, “win”, “offer”, “prize”, “taka”).', 'test সেটে জানাও: চিহ্নিত আসল মেসেজ (লক্ষ্য ≤ ১%), ধরা স্প্যাম (recall), ইংরেজি আর Banglish আলাদা, আর keyword নিয়মের (“free”, “win”, “offer”, “prize”, “taka”) একই সংখ্যা।'),
    b('Read 30 flagged test messages and list the patterns in the mistakes. The 60 relabelled rows from the simulation are treated as not spam.', 'চিহ্নিত ৩০টা test মেসেজ পড়ে ভুলগুলোর ধরন তালিকা করো। সিমুলেশনের নতুন লেবেল দেওয়া ৬০টা সারি স্প্যাম না হিসেবে ধরা হয়।'),
    b('summary.md (under 200 words) for the support head and marketing: the agreed target, results against the keyword baseline, Banglish results, and the precision–recall curve for Thursday’s call.', 'সাপোর্ট প্রধান আর মার্কেটিংয়ের জন্য summary.md (২০০ শব্দের কম): ঠিক হওয়া লক্ষ্য, keyword baseline-এর তুলনায় ফলাফল, Banglish-এর ফলাফল, আর বৃহস্পতিবারের কলের জন্য precision–recall curve।'),
  ],
  examples: [
    { title: b('Report layout (your numbers will differ)', 'রিপোর্টের বিন্যাস (তোমার সংখ্যা আলাদা হবে)'), text: `threshold chosen on training folds: 0.83
                     real flagged   spam caught
model   English      0.8%           89.3%
model   Banglish     1.0%           70.0%
keyword English      2.9%           41.6%
keyword Banglish     5.0%           30.0%` },
  ],
  starter: [
    { name: 'banglish.csv', lang: 'csv', note: b('Synthetic Banglish messages written for this project; extend it with your own.', 'এই প্রজেক্টের জন্য লেখা কৃত্রিম Banglish মেসেজ; নিজের মেসেজ দিয়ে বাড়াও।'), code: `label,text
ham,amar internet kaj korche na since morning pls check
ham,bill pay korsi bkash e kintu still due dekhacche
ham,ami sim replace korte chai kothay jabo
ham,data pack kinsi kintu balance kete nise keno
ham,apnader office ki friday khola thake
ham,recharge success hoyni but taka kete gese
ham,network problem in mirpur 10 since yesterday
ham,amar number e onno keu login korte chacche ki korbo
ham,family pack theke ekta number remove korbo kivabe
ham,customer care e call dile wait korte hoy onek
spam,ovinondon! apni jitechen 50000 taka prize. ekhoni call korun
spam,FREE 10GB data! link e click kore offer nin aj e
spam,apnar number lucky draw te winner. claim korte pin pathan
spam,shudhu aj 99 taka te unlimited offer, ekhoni reply YES
spam,congratulations apni iPhone jitechen, delivery charge pathan
` },
  ],
  files: [
    { name: '*.ipynb', required: true, what: b('The notebook with outputs.', 'আউটপুটসহ notebook।') },
    { name: 'summary.md', required: true, what: b('The results summary.', 'ফলাফলের সারাংশ।') },
    { name: '*.png', required: true, what: b('The precision–recall curve with the chosen threshold marked.', 'বাছাই করা থ্রেশহোল্ড চিহ্নিত precision–recall curve।') },
  ],
  ui: [
    b('The results table puts the agreed number (real messages flagged) first, by language.', 'ফলাফলের টেবিলে ঠিক হওয়া সংখ্যাটা (চিহ্নিত আসল মেসেজ) ভাষা অনুযায়ী প্রথমে।'),
    b('The curve marks the 1% point and is readable by marketing (labels, legend, short caption).', 'curve-এ ১% বিন্দু চিহ্নিত, আর মার্কেটিং পড়তে পারে (লেবেল, লেজেন্ড, ছোট ক্যাপশন)।'),
  ],
  selfTest: [b('The threshold was chosen without the test set.', 'থ্রেশহোল্ড test সেট ছাড়াই বাছা হয়েছে।'), b('Real-message flag rate on test is at most 1% overall.', 'test-এ আসল মেসেজ চিহ্নিত হওয়ার মোট হার সর্বোচ্চ ১%।')],
  stretch: [b('Character n-grams to handle Banglish spelling variations, compared with word features.', 'Banglish বানানের ভিন্নতা সামলাতে character n-gram, শব্দ feature-এর সঙ্গে তুলনা।')],
  rubric: [
    { id: 'target', area: 'result', weight: 35, title: b('Meets the agreed target', 'ঠিক হওয়া লক্ষ্য পূরণ'),
      look: 'Threshold chosen on training folds; test real-message flag rate ≤ 1% overall; spam recall reported; fixed stratified split; pipeline.' },
    { id: 'eval', area: 'result', weight: 25, title: b('Honest evaluation', 'সৎ মূল্যায়ন'),
      look: 'English vs Banglish separately, keyword baseline compared, 30 flagged messages read with error patterns.' },
    { id: 'ui', area: 'ui', weight: 15, title: b('Charts and tables', 'চার্ট আর টেবিল'),
      look: 'PR curve with the 1% point marked and caption, results table ordered by the agreed metric; judge PNG if visible.' },
    { id: 'summary', area: 'docs', weight: 25, title: b('Results summary', 'ফলাফলের সারাংশ'),
      look: 'Under 200 words, leads with the agreed metric vs baseline, Banglish weakness named, curve referenced for the call.' },
  ],
  checks: [
    { id: 'threshold', rubric: 'target', file: '*.ipynb', test: { all: [r`cross_val_predict`, r`predict_proba|decision_function`] },
      label: b('Threshold chosen from training folds', 'training fold থেকে থ্রেশহোল্ড বাছা'),
      hint: b('Use cross_val_predict with predict_proba on the training set to pick the threshold.', 'থ্রেশহোল্ড বাছতে training সেটে predict_proba-সহ cross_val_predict ব্যবহার করো।') },
    { id: 'pipeline', rubric: 'target', file: '*.ipynb', test: { all: [r`Pipeline\(|make_pipeline\(`, r`stratify`] },
      label: b('Pipeline and stratified split', 'Pipeline আর stratified ভাগ'),
      hint: b('Put the vectoriser in the Pipeline and split with stratify.', 'vectoriser Pipeline-এ রাখো আর stratify দিয়ে ভাগ করো।') },
    { id: 'banglish', rubric: 'eval', file: '*.ipynb', test: { re: r`banglish` },
      label: b('Banglish evaluated separately', 'Banglish আলাদাভাবে মূল্যায়ন'),
      hint: b('Report results for the Banglish messages on their own.', 'Banglish মেসেজের ফলাফল আলাদা করে জানাও।') },
    { id: 'summary', rubric: 'summary', file: 'summary.md', test: { all: [r`1\s*%`, r`keyword|baseline`] },
      label: b('Summary states the 1% target and the baseline', 'সারাংশে ১% লক্ষ্য আর baseline আছে'),
      hint: b('Lead with real messages flagged vs the 1% target and compare with the keyword rule.', '১% লক্ষ্যের তুলনায় চিহ্নিত আসল মেসেজ দিয়ে শুরু করো, আর keyword নিয়মের সঙ্গে তুলনা করো।') },
    { id: 'curve', rubric: 'ui', test: { images: 1 },
      label: b('Precision–recall curve uploaded', 'precision–recall curve আপলোড হয়েছে'),
      hint: b('Upload the curve with the chosen threshold marked.', 'বাছাই করা থ্রেশহোল্ড চিহ্নিত curve আপলোড করো।') },
  ],
  tools: b('Google Colab or Jupyter with pandas and scikit-learn; the UCI SMS Spam Collection (free download from the UCI repository or Kaggle).', 'pandas আর scikit-learn-সহ Google Colab বা Jupyter; UCI SMS Spam Collection (UCI repository বা Kaggle থেকে ফ্রি ডাউনলোড)।'),
};

export const SIMS: Record<string, Deliverable> = {
  'sales-report': salesReport,
  'courier-route-algo': courierRoute,
  'library-fines-java': libraryFines,
  'campus-map-graphics': campusMap,
  'dropout-model': dropout,
  'spam-filter-ml': spamFilter,
};
