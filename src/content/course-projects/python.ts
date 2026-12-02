// Python Programming: files, dictionaries and exact money (trip splitter), regular
// expressions, generators and tests (log analyser), and a typed, tested results
// pipeline with dataclasses, decorators and context managers.
// Sample outputs were produced by reference implementations.

import { b, r, type CourseProject } from './types.ts';

const splitter: CourseProject = {
  id: 'py-trip-splitter',
  subject: 'python',
  level: 'core',
  free: true,
  hours: 6,
  title: b('Trip expense splitter', 'ট্রিপের খরচ ভাগাভাগি'),
  summary: b(
    'Read a group trip’s expenses from CSV, split each one fairly to the paisa, work out who owes whom, and settle up in as few payments as possible, with clear output and input checks.',
    'CSV থেকে একটা দলের ট্রিপের খরচ পড়ো, প্রতিটা খরচ পয়সা পর্যন্ত ন্যায্যভাবে ভাগ করো, কে কার কাছে কত পাবে বের করো, আর যত কম সম্ভব পেমেন্টে হিসাব মেটাও, পরিষ্কার আউটপুট আর ইনপুট যাচাইসহ।'),
  scenario: {
    from: b('Rafi, organiser of the class trip to Cox’s Bazar', 'রাফি, কক্সবাজারে ক্লাস ট্রিপের আয়োজক'),
    text: b(
      'Four of us paid for different things on the trip and now nobody knows who owes what. Splitting by hand in a group chat always ends in an argument. I want a small script: I give it our expense sheet and it tells each person exactly what to send to whom on bKash, with as few transfers as possible.',
      'ট্রিপে আমরা চারজন আলাদা আলাদা জিনিসের টাকা দিয়েছি, আর এখন কেউ জানে না কার কাছে কত পাওনা। গ্রুপ চ্যাটে হাতে ভাগ করতে গেলে সবসময় ঝগড়া হয়। আমি একটা ছোট স্ক্রিপ্ট চাই: খরচের শিটটা দিলে এটা প্রত্যেককে বলে দেবে বিকাশে কাকে ঠিক কত পাঠাতে হবে, যত কম ট্রান্সফারে সম্ভব।'),
  },
  topics: [
    { label: b('File handling (and the csv module)', 'ফাইল হ্যান্ডলিং (আর csv মডিউল)'), track: 'python', topic: 'py-file-handling' },
    { label: b('Dictionaries', 'ডিকশনারি'), track: 'python', topic: 'py-dictionaries' },
    { label: b('Functions', 'ফাংশন'), track: 'python', topic: 'py-functions' },
    { label: b('Exceptions', 'এক্সেপশন'), track: 'python', topic: 'py-exceptions' },
    { label: b('Strings and formatting', 'স্ট্রিং আর ফরম্যাটিং'), track: 'python', topic: 'py-strings-advanced' },
  ],
  deliverable: {
    goal: b(
      'Write split.py (Python 3.10+, standard library only). `python split.py expenses.csv --members Rafi,Nabila,Tuhin,Sumi` prints the trip total, each person’s balance and the settlement payments exactly as in the example. Money is handled in paisa (integers) or Decimal, never float.',
      'split.py লেখো (Python 3.10+, শুধু স্ট্যান্ডার্ড লাইব্রেরি)। `python split.py expenses.csv --members Rafi,Nabila,Tuhin,Sumi` উদাহরণের মতো হুবহু ট্রিপের মোট খরচ, প্রত্যেকের ব্যালেন্স আর হিসাব মেটানোর পেমেন্ট প্রিন্ট করবে। টাকা রাখা হবে পয়সায় (integer) বা Decimal-এ, কখনো float-এ না।'),
    requirements: [
      b('CSV columns: description, paid_by, amount, split_between. split_between is `all` or names separated by `;`. Use the csv module, not string splitting.', 'CSV কলাম: description, paid_by, amount, split_between। split_between হলো `all`, অথবা `;` দিয়ে আলাদা করা নাম। স্ট্রিং ভাগ করে না, csv মডিউল ব্যবহার করো।'),
      b('Each expense is split equally among its people. If it doesn’t divide to the paisa, the extra paisa go one each to people in --members order (৳1,000 among 3 → 333.34, 333.33, 333.33).', 'প্রতিটা খরচ তার মানুষদের মধ্যে সমান ভাগ হয়। পয়সা পর্যন্ত সমান ভাগ না হলে বাড়তি পয়সাগুলো --members-এর ক্রমে একজন একজন করে পায় (৩ জনে ৳১,০০০ → ৩৩৩.৩৪, ৩৩৩.৩৩, ৩৩৩.৩৩)।'),
      b('Balance = paid − share. Print balances from largest to smallest; balances must add up to exactly 0.', 'ব্যালেন্স = দিয়েছে − ভাগ। ব্যালেন্স বড় থেকে ছোট ক্রমে প্রিন্ট করো; ব্যালেন্সগুলোর যোগফল হুবহু ০ হতে হবে।'),
      b('Settle: repeatedly the person who owes the most pays the person owed the most (ties by --members order) the smaller of the two amounts, until everyone is at 0.', 'হিসাব মেটানো: বারবার যার সবচেয়ে বেশি দেনা, সে যার সবচেয়ে বেশি পাওনা তাকে দুটোর মধ্যে ছোট অঙ্কটা দেয় (সমান হলে --members-এর ক্রম), যতক্ষণ না সবাই ০-তে আসে।'),
      b('Errors give the CSV line number and stop with status 1: a payer or person not in --members, an amount that is not a positive number with at most 2 decimals, a missing column. A blank line is skipped.', 'এরর CSV-র লাইন নম্বর দেখিয়ে status 1 দিয়ে থামে: --members-এ নেই এমন প্রদানকারী বা মানুষ, ধনাত্মক আর সর্বোচ্চ ২ দশমিকের সংখ্যা না এমন অঙ্ক, কোনো কলাম নেই। খালি লাইন বাদ যায়।'),
      b('Split the code into functions (read_expenses, compute_balances, settle, print_report) and test them with at least six pytest tests, including the paisa rule and an error case.', 'কোড ফাংশনে ভাগ করো (read_expenses, compute_balances, settle, print_report), আর অন্তত ছয়টা pytest টেস্ট দিয়ে পরীক্ষা করো, পয়সার নিয়ম আর একটা এরর কেসসহ।'),
    ],
    examples: [
      { title: b('expenses.csv (in the starter): exact output', 'expenses.csv (স্টার্টারে আছে): হুবহু আউটপুট'), text: `$ python split.py expenses.csv --members Rafi,Nabila,Tuhin,Sumi
Trip total: ৳12,000.00 by 4 people (5 expenses)
Balances
  Nabila    +3,000.00
  Rafi        +600.00
  Tuhin     -1,500.00
  Sumi      -2,100.00
Settle up in 3 payments
  Sumi pays Nabila ৳2,100.00
  Tuhin pays Nabila ৳900.00
  Tuhin pays Rafi ৳600.00` },
    ],
    starter: [
      { name: 'expenses.csv', lang: 'csv', code: `description,paid_by,amount,split_between
Bus to Cox's Bazar,Rafi,2400,all
Hotel,Nabila,6000,all
Dinner,Tuhin,1800,Rafi;Nabila;Tuhin
Boat ride,Rafi,1200,all
Snacks,Sumi,600,Sumi;Tuhin
` },
    ],
    files: [
      { name: 'split.py', required: true, what: b('The program.', 'প্রোগ্রাম।') },
      { name: 'test_*.py', required: true, what: b('Your pytest tests.', 'তোমার pytest টেস্ট।') },
      { name: 'output.txt', required: true, what: b('Output for expenses.csv, for a file with an uneven split, and for a file with an error, plus the pytest summary.', 'expenses.csv-এর আউটপুট, অসমান ভাগের একটা ফাইলের, আর এররসহ একটা ফাইলের আউটপুট, সঙ্গে pytest-এর সারাংশ।') },
      { name: 'README.md', required: true, what: b('How to run it and why money must not be float.', 'কীভাবে চালাতে হয় আর টাকা কেন float হতে পারবে না।') },
    ],
    ui: [
      b('Amounts use ৳, thousands separators and two decimals, and line up in a column.', 'অঙ্কগুলো ৳, হাজারের কমা আর দুই দশমিকসহ, একটা কলামে সোজা থাকে।'),
      b('Error messages say which line and what to fix (“Line 4: Sakib is not in --members.”).', 'এরর মেসেজ বলে কোন লাইন আর কী ঠিক করতে হবে (“Line 4: Sakib is not in --members.”)।'),
      b('If everyone is already even, print “Everyone is settled up.” instead of an empty list.', 'সবাই আগেই সমান থাকলে খালি তালিকার বদলে “Everyone is settled up.” প্রিন্ট করো।'),
    ],
    selfTest: [
      b('Match the example exactly.', 'উদাহরণ হুবহু মেলাও।'),
      b('৳100 among 3, and ৳0.05 among 2: check the paisa go where the rule says.', '৩ জনে ৳১০০, আর ২ জনে ৳০.০৫: পয়সাগুলো নিয়ম অনুযায়ী যায় কি না দেখো।'),
      b('Run pytest and make sure every test passes.', 'pytest চালাও, আর দেখো প্রতিটা টেস্ট পাস করে কি না।'),
    ],
    stretch: [
      b('Unequal splits: `Rafi:2;Nabila:1` shares by weight.', 'অসমান ভাগ: `Rafi:2;Nabila:1` ওজন অনুযায়ী ভাগ।'),
      b('Write the payments to payments.csv for sharing in a group chat.', 'গ্রুপ চ্যাটে শেয়ারের জন্য পেমেন্টগুলো payments.csv-তে লেখো।'),
    ],
    rubric: [
      { id: 'correct', area: 'result', weight: 35, title: b('Correct money maths', 'সঠিক টাকার হিসাব'),
        look: 'Output matches the example exactly; paisa rule correct; balances sum to 0; settlement follows the greedy rule and ties; no float for money.' },
      { id: 'validation', area: 'result', weight: 15, title: b('Input checking', 'ইনপুট যাচাই'),
        look: 'Line-numbered errors for unknown people, bad amounts, missing columns; blank lines skipped; exit status 1.' },
      { id: 'ui', area: 'ui', weight: 15, title: b('Readable report', 'পড়ার মতো রিপোর্ট'),
        look: 'Aligned amounts with ৳ and separators, clear headings, helpful errors, settled-up message.' },
      { id: 'code', area: 'code', weight: 20, title: b('Code and tests', 'কোড আর টেস্ট'),
        look: 'Functions as named, csv module, Decimal or integer paisa, at least six meaningful pytest tests that pass.' },
      { id: 'docs', area: 'docs', weight: 15, title: b('README', 'README ফাইল'),
        look: 'Run instructions and a correct explanation of why float is wrong for money (0.1 + 0.2), with the paisa rule.' },
    ],
    checks: [
      { id: 'csv', rubric: 'code', file: 'split.py', test: { re: r`import\s+csv|from\s+csv\s+import` },
        label: b('Uses the csv module', 'csv মডিউল ব্যবহার করে'),
        hint: b('Read the file with csv.DictReader.', 'csv.DictReader দিয়ে ফাইল পড়ো।') },
      { id: 'exact-money', rubric: 'correct', file: 'split.py', test: { re: r`Decimal|paisa|\*\s*100\b|//\s*100|divmod` },
        label: b('Money kept exact (Decimal or paisa)', 'টাকা হুবহু রাখা (Decimal বা পয়সা)'),
        hint: b('Convert amounts to integer paisa or Decimal before dividing.', 'ভাগ করার আগে অঙ্কগুলো integer পয়সা বা Decimal-এ রূপ দাও।') },
      { id: 'tests', rubric: 'code', file: 'test_*.py', test: { re: r`def\s+test_` },
        label: b('pytest tests included', 'pytest টেস্ট আছে'),
        hint: b('Add test_split.py with functions named test_….', 'test_… নামের ফাংশনসহ test_split.py যোগ করো।') },
      { id: 'sample', rubric: 'correct', file: 'output.txt', test: { all: [r`Sumi pays Nabila ৳2,100\.00`, r`Tuhin pays Nabila ৳900\.00`, r`Tuhin pays Rafi ৳600\.00`] },
        label: b('Sample settlement matches', 'নমুনার হিসাব মেটানো মেলে'),
        hint: b('Largest debtor pays largest creditor each time.', 'প্রতিবার সবচেয়ে বড় দেনাদার সবচেয়ে বড় পাওনাদারকে দেয়।') },
      { id: 'passed', rubric: 'code', file: 'output.txt', test: { re: r`\d+ passed` },
        label: b('pytest run shown', 'pytest রান দেখানো আছে'),
        hint: b('Paste the pytest summary line (e.g. “7 passed”).', 'pytest-এর সারাংশ লাইন পেস্ট করো (যেমন “7 passed”)।') },
    ],
    tools: b('Python 3.10+ and pytest (pip install pytest); VS Code, Thonny or Google Colab.', 'Python 3.10+ আর pytest (pip install pytest); VS Code, Thonny বা Google Colab।'),
  },
};

const logs: CourseProject = {
  id: 'py-log-insights',
  subject: 'python',
  level: 'intermediate',
  free: false,
  hours: 10,
  title: b('Web server log analyser', 'ওয়েব সার্ভারের লগ অ্যানালাইজার'),
  summary: b(
    'Parse access logs with regular expressions in a generator pipeline, skip broken lines, and report traffic, status codes, error rates per hour and the slowest requests, with tests and a chart.',
    'একটা generator pipeline-এ রেগুলার এক্সপ্রেশন দিয়ে access log পার্স করো, ভাঙা লাইন বাদ দাও, আর ট্রাফিক, স্ট্যাটাস কোড, ঘণ্টাভিত্তিক এররের হার আর সবচেয়ে ধীর রিকোয়েস্টের রিপোর্ট দাও, টেস্ট আর একটা চার্টসহ।'),
  scenario: {
    from: b('DevOps engineer, an ed-tech start-up (fictional)', 'DevOps ইঞ্জিনিয়ার, একটা এড-টেক স্টার্টআপ (কাল্পনিক)'),
    text: b(
      'Students complained the quiz page failed yesterday morning. Our log files are huge and we can’t open them in Excel. I need a script that streams through a log of any size, tells me when the errors happened and which endpoint was slow, and draws a chart I can drop into the incident report.',
      'স্টুডেন্টরা অভিযোগ করেছে গতকাল সকালে কুইজ পেজ কাজ করছিল না। আমাদের লগ ফাইল বিশাল, Excel-এ খোলা যায় না। আমার এমন একটা স্ক্রিপ্ট লাগবে, যা যেকোনো মাপের লগের ভেতর দিয়ে স্ট্রিম করে, কখন এরর হয়েছে আর কোন endpoint ধীর ছিল বলে, আর এমন একটা চার্ট আঁকে, যা ইনসিডেন্ট রিপোর্টে বসাতে পারি।'),
  },
  topics: [
    { label: b('Regular expressions', 'রেগুলার এক্সপ্রেশন'), track: 'python', topic: 'py-regex' },
    { label: b('Generators and iterators', 'Generator আর iterator'), track: 'python', topic: 'py-iterators-generators' },
    { label: b('The standard library (collections, heapq)', 'স্ট্যান্ডার্ড লাইব্রেরি (collections, heapq)'), track: 'python', topic: 'py-standard-library' },
    { label: b('Testing with pytest', 'pytest দিয়ে টেস্টিং'), track: 'python', topic: 'py-testing' },
    { label: b('Plotting with matplotlib', 'matplotlib দিয়ে প্লটিং'), track: 'python', topic: 'py-matplotlib-basics' },
  ],
  deliverable: {
    goal: b(
      'Write loginsight.py: `python loginsight.py access.log` streams the file line by line (never reading it all into memory), parses each line with one compiled regex, and prints the report exactly as in the example. `--chart errors.png` also saves a chart of requests and server errors per hour.',
      'loginsight.py লেখো: `python loginsight.py access.log` ফাইলটা লাইন ধরে স্ট্রিম করে (কখনো পুরোটা মেমরিতে না নিয়ে), প্রতিটা লাইন একটা compiled regex দিয়ে পার্স করে, আর উদাহরণের মতো হুবহু রিপোর্ট প্রিন্ট করে। `--chart errors.png` দিলে ঘণ্টাভিত্তিক রিকোয়েস্ট আর সার্ভার এররের একটা চার্টও সেভ করে।'),
    requirements: [
      b('Line format: `IP - - [DD/Mon/YYYY:HH:MM:SS +ZZZZ] "METHOD PATH PROTOCOL" STATUS BYTES SECONDS`. Use named groups. A line that doesn’t match is skipped and reported at the end with its line number.', 'লাইনের ফরম্যাট: `IP - - [DD/Mon/YYYY:HH:MM:SS +ZZZZ] "METHOD PATH PROTOCOL" STATUS BYTES SECONDS`। named group ব্যবহার করো। না মেলা লাইন বাদ যায়, আর শেষে লাইন নম্বরসহ জানানো হয়।'),
      b('Pipeline of generators: read_lines → parse (yields dataclass records) → filters (e.g. `--since 10:00`, `--status 5xx`). The report consumes the stream once.', 'Generator-এর pipeline: read_lines → parse (dataclass রেকর্ড yield করে) → ফিল্টার (যেমন `--since 10:00`, `--status 5xx`)। রিপোর্ট stream-টা একবারই পড়ে।'),
      b('Report: requests, skipped lines, unique visitors (IPs), bytes; status counts in code order; error rate (status ≥ 400) to 1 decimal; top 4 paths without the query string (count, then alphabetical); requests and server errors (5xx) per hour; 3 slowest requests.', 'রিপোর্ট: রিকোয়েস্ট, বাদ পড়া লাইন, আলাদা ভিজিটর (IP), বাইট; কোডের ক্রমে স্ট্যাটাসের গণনা; এররের হার (status ≥ 400) এক দশমিক পর্যন্ত; query string বাদে শীর্ষ ৪টা path (গণনা, তারপর বর্ণানুক্রম); ঘণ্টাভিত্তিক রিকোয়েস্ট আর সার্ভার এরর (5xx); সবচেয়ে ধীর ৩টা রিকোয়েস্ট।'),
      b('Use collections.Counter/defaultdict for counts and heapq.nlargest for the slowest requests (so memory stays small).', 'গণনার জন্য collections.Counter/defaultdict, আর সবচেয়ে ধীর রিকোয়েস্টের জন্য heapq.nlargest ব্যবহার করো (যাতে মেমরি কম থাকে)।'),
      b('Chart (`--chart`): bars of requests per hour with server errors in a second colour or pattern, labelled axes, a title and a legend.', 'চার্ট (`--chart`): ঘণ্টাভিত্তিক রিকোয়েস্টের বার, সার্ভার এরর দ্বিতীয় রং বা প্যাটার্নে, অক্ষের নাম, শিরোনাম আর লেজেন্ডসহ।'),
      b('pytest tests: parsing a good line, rejecting a broken one, the query-string rule, the hour grouping, and the report on a three-line log. Generate a 1,000,000-line log and report the run time and peak memory (tracemalloc).', 'pytest টেস্ট: একটা ঠিক লাইন পার্স, একটা ভাঙা লাইন বাতিল, query-string-এর নিয়ম, ঘণ্টা ধরে ভাগ, আর তিন লাইনের লগে রিপোর্ট। ১০,০০,০০০ লাইনের একটা লগ বানিয়ে চালানোর সময় আর সর্বোচ্চ মেমরি (tracemalloc) জানাও।'),
    ],
    examples: [
      { title: b('access.log (in the starter): exact output', 'access.log (স্টার্টারে আছে): হুবহু আউটপুট'), text: `$ python loginsight.py access.log
Requests: 18 (1 line skipped)   Unique visitors: 5   Data sent: 87,282 bytes
Status codes: 200 x12, 302 x1, 304 x1, 401 x1, 404 x1, 500 x2
Error rate (status >= 400): 22.2%
Top paths:
  /api/quiz/7/answer  3
  /courses            3
  /courses/dbms       3
  /                   2
Requests and server errors by hour:
  09:00  7 requests, 0 server errors (0.0%)
  10:00  5 requests, 2 server errors (40.0%)
  11:00  6 requests, 0 server errors (0.0%)
Slowest requests:
  2.020 s  POST /api/quiz/7/answer  500
  1.850 s  POST /api/quiz/7/answer  500
  0.380 s  GET /dashboard  200
Skipped line 12: does not match the log format` },
    ],
    starter: [
      { name: 'access.log', lang: 'text', note: b('Line 12 is broken on purpose.', '১২ নম্বর লাইন ইচ্ছে করে ভাঙা।'), code: `203.0.113.5 - - [30/Nov/2026:09:01:12 +0600] "GET / HTTP/1.1" 200 5123 0.042
203.0.113.5 - - [30/Nov/2026:09:01:13 +0600] "GET /courses HTTP/1.1" 200 8840 0.120
198.51.100.7 - - [30/Nov/2026:09:03:40 +0600] "POST /login HTTP/1.1" 302 0 0.210
198.51.100.7 - - [30/Nov/2026:09:03:41 +0600] "GET /dashboard HTTP/1.1" 200 15422 0.380
192.0.2.44 - - [30/Nov/2026:09:15:02 +0600] "GET /courses/dbms HTTP/1.1" 200 9931 0.095
192.0.2.44 - - [30/Nov/2026:09:15:09 +0600] "GET /static/app.js HTTP/1.1" 304 0 0.004
203.0.113.9 - - [30/Nov/2026:09:47:55 +0600] "GET /courses/xyz HTTP/1.1" 404 312 0.011
198.51.100.7 - - [30/Nov/2026:10:02:10 +0600] "GET /api/quiz?id=7 HTTP/1.1" 200 2210 0.065
198.51.100.7 - - [30/Nov/2026:10:02:31 +0600] "POST /api/quiz/7/answer HTTP/1.1" 500 120 1.850
203.0.113.5 - - [30/Nov/2026:10:05:00 +0600] "GET /courses HTTP/1.1" 200 8840 0.101
192.0.2.44 - - [30/Nov/2026:10:12:44 +0600] "POST /api/quiz/7/answer HTTP/1.1" 500 120 2.020
this line is broken and must be skipped
203.0.113.9 - - [30/Nov/2026:10:30:18 +0600] "GET /dashboard HTTP/1.1" 401 95 0.008
192.0.2.10 - - [30/Nov/2026:11:00:01 +0600] "GET / HTTP/1.1" 200 5123 0.039
192.0.2.10 - - [30/Nov/2026:11:00:05 +0600] "GET /courses HTTP/1.1" 200 8840 0.130
192.0.2.10 - - [30/Nov/2026:11:00:20 +0600] "GET /courses/dbms HTTP/1.1" 200 9931 0.088
203.0.113.5 - - [30/Nov/2026:11:20:45 +0600] "POST /api/quiz/7/answer HTTP/1.1" 200 140 0.310
198.51.100.7 - - [30/Nov/2026:11:42:13 +0600] "GET /api/quiz?id=8 HTTP/1.1" 200 2304 0.071
203.0.113.9 - - [30/Nov/2026:11:58:59 +0600] "GET /courses/dbms HTTP/1.1" 200 9931 0.090
` },
    ],
    files: [
      { name: 'loginsight.py', required: true, what: b('The program (more modules are fine).', 'প্রোগ্রাম (আরও মডিউল থাকলেও চলবে)।') },
      { name: 'test_*.py', required: true, what: b('pytest tests.', 'pytest টেস্ট।') },
      { name: 'output.txt', required: true, what: b('Report for access.log, a filtered run, the pytest summary, and the 1,000,000-line timing and memory.', 'access.log-এর রিপোর্ট, একটা ফিল্টার করা রান, pytest-এর সারাংশ, আর ১০,০০,০০০ লাইনের সময় ও মেমরি।') },
      { name: 'errors.png', required: true, what: b('The chart for access.log.', 'access.log-এর চার্ট।') },
      { name: 'README.md', required: true, what: b('Usage, the regex explained piece by piece, and why generators keep memory flat.', 'ব্যবহারের নিয়ম, regex-এর প্রতিটা অংশের ব্যাখ্যা, আর generator কেন মেমরি স্থির রাখে।') },
    ],
    ui: [
      b('The report fits on one screen, with aligned columns and the incident (10:00, 40% errors) easy to spot.', 'রিপোর্ট এক স্ক্রিনে আঁটে, সোজা কলামসহ, আর ঘটনাটা (১০:০০, ৪০% এরর) সহজে চোখে পড়ে।'),
      b('`--help` explains every option with an example; bad options give a clear message.', '`--help` উদাহরণসহ প্রতিটা অপশন বোঝায়; ভুল অপশনে স্পষ্ট মেসেজ।'),
      b('The chart can be read in black and white (pattern or label for errors).', 'চার্টটা সাদা-কালোতেও পড়া যায় (এররের জন্য প্যাটার্ন বা লেবেল)।'),
    ],
    selfTest: [
      b('Match the example exactly.', 'উদাহরণ হুবহু মেলাও।'),
      b('Run on an empty file and on a file where every line is broken.', 'একটা খালি ফাইল আর যার প্রতিটা লাইন ভাঙা এমন ফাইলে চালাও।'),
      b('Check memory stays nearly the same for 10,000 and 1,000,000 lines.', '১০,০০০ আর ১০,০০,০০০ লাইনে মেমরি প্রায় একই থাকে কি না দেখো।'),
    ],
    stretch: [
      b('Read .gz logs transparently with gzip.open.', 'gzip.open দিয়ে .gz লগ সরাসরি পড়ো।'),
      b('Median and 95th-percentile response time per path.', 'প্রতিটা path-এর response time-এর median আর 95th percentile।'),
    ],
    rubric: [
      { id: 'correct', area: 'result', weight: 30, title: b('Correct report', 'সঠিক রিপোর্ট'),
        look: 'Report matches the example exactly (18 requests, skipped line 12, 22.2%, top paths with ties, 10:00 40%, slowest three).' },
      { id: 'pipeline', area: 'code', weight: 25, title: b('Regex and generator pipeline', 'Regex আর generator pipeline'),
        look: 'One compiled regex with named groups, generator stages that stream, dataclass records, Counter/defaultdict, heapq.nlargest; file never fully loaded.' },
      { id: 'tests', area: 'result', weight: 15, title: b('Tests and scale', 'টেস্ট আর বড় মাপ'),
        look: 'pytest covers the listed cases and passes; 1,000,000-line timing and flat memory reported.' },
      { id: 'ui', area: 'ui', weight: 15, title: b('Report and chart', 'রিপোর্ট আর চার্ট'),
        look: 'Aligned one-screen report, helpful CLI, readable chart with labels/legend that works in grayscale; judge errors.png if visible.' },
      { id: 'docs', area: 'docs', weight: 15, title: b('README', 'README ফাইল'),
        look: 'Regex explained part by part, generator memory argument, usage examples.' },
    ],
    checks: [
      { id: 'regex', rubric: 'pipeline', file: 'loginsight.py', test: { all: [r`re\.compile`, r`\(\?P<`] },
        label: b('Compiled regex with named groups', 'named group-সহ compiled regex'),
        hint: b('Use re.compile with (?P<name>…) groups.', '(?P<name>…) group-সহ re.compile ব্যবহার করো।') },
      { id: 'generators', rubric: 'pipeline', file: 'loginsight.py', test: { re: r`\byield\b` },
        label: b('Uses generators', 'Generator ব্যবহার করে'),
        hint: b('Write each stage as a generator function that yields records.', 'প্রতিটা ধাপ রেকর্ড yield করা একটা generator ফাংশন হিসেবে লেখো।') },
      { id: 'no-readall', rubric: 'pipeline', file: 'loginsight.py', test: { not: r`\.readlines\(\)|\.read\(\)` },
        label: b('Does not read the whole file at once', 'পুরো ফাইল একবারে পড়ে না'),
        hint: b('Iterate over the file object line by line instead of read()/readlines().', 'read()/readlines()-এর বদলে ফাইল অবজেক্টের ওপর লাইন ধরে লুপ চালাও।') },
      { id: 'sample', rubric: 'correct', file: 'output.txt', test: { all: [r`Requests:\s*18`, r`22\.2%`, r`10:00\s+5 requests, 2 server errors \(40\.0%\)`, r`Skipped line 12`] },
        label: b('Sample report matches', 'নমুনার রিপোর্ট মেলে'),
        hint: b('Check the error-rate definition and the hour grouping.', 'এররের হারের সংজ্ঞা আর ঘণ্টা ধরে ভাগ দেখো।') },
      { id: 'tests', rubric: 'tests', file: 'test_*.py', test: { re: r`def\s+test_` },
        label: b('pytest tests included', 'pytest টেস্ট আছে'),
        hint: b('Add test functions named test_….', 'test_… নামের টেস্ট ফাংশন যোগ করো।') },
      { id: 'chart', rubric: 'ui', test: { images: 1 },
        label: b('Chart uploaded', 'চার্ট আপলোড হয়েছে'),
        hint: b('Upload errors.png.', 'errors.png আপলোড করো।') },
    ],
    tools: b('Python 3.10+, matplotlib and pytest (pip install); tracemalloc from the standard library.', 'Python 3.10+, matplotlib আর pytest (pip install); স্ট্যান্ডার্ড লাইব্রেরির tracemalloc।'),
  },
};

const results: CourseProject = {
  id: 'py-results-pipeline',
  subject: 'python',
  level: 'advanced',
  free: false,
  hours: 14,
  title: b('Semester results processor (typed and tested)', 'সেমিস্টারের ফল প্রসেসর (টাইপড আর টেস্টেড)'),
  summary: b(
    'Turn raw marks into grades and GPAs on the UGC uniform grading scale, produce student transcripts and course statistics, and build it like production code: dataclasses, type hints checked by mypy, a decorator, a context manager and a pytest suite with coverage.',
    'কাঁচা নম্বরকে UGC-র অভিন্ন গ্রেডিং স্কেলে গ্রেড আর GPA-তে রূপ দাও, স্টুডেন্টের ট্রান্সক্রিপ্ট আর কোর্সের পরিসংখ্যান বানাও, আর প্রোডাকশন কোডের মতো করে বানাও: dataclass, mypy দিয়ে যাচাই করা type hint, একটা decorator, একটা context manager আর coverage-সহ একটা pytest suite।'),
  scenario: {
    from: b('Exam committee chair, CSE department (fictional)', 'পরীক্ষা কমিটির চেয়ারম্যান, সিএসই বিভাগ (কাল্পনিক)'),
    text: b(
      'Results are computed in a spreadsheet full of copied formulas, and last term a rounding mistake changed three students’ grades. We want a small, trustworthy program: one source of truth for the grading rules, tests that prove them, and outputs we can publish without retyping.',
      'ফল হিসাব হয় কপি করা সূত্রে ভরা একটা স্প্রেডশিটে, আর গত টার্মে রাউন্ডিংয়ের একটা ভুলে তিনজন স্টুডেন্টের গ্রেড বদলে গিয়েছিল। আমরা একটা ছোট, ভরসা করা যায় এমন প্রোগ্রাম চাই: গ্রেডিংয়ের নিয়মের একটাই উৎস, সেগুলো প্রমাণ করে এমন টেস্ট, আর এমন আউটপুট যা আবার টাইপ না করেই প্রকাশ করা যায়।'),
  },
  topics: [
    { label: b('Dataclasses', 'ডেটাক্লাস'), track: 'python', topic: 'py-dataclasses' },
    { label: b('Type hints', 'টাইপ হিন্ট'), track: 'python', topic: 'py-type-hints' },
    { label: b('Decorators', 'ডেকোরেটর'), track: 'python', topic: 'py-decorators' },
    { label: b('Context managers', 'কনটেক্সট ম্যানেজার'), track: 'python', topic: 'py-context-managers' },
    { label: b('Testing with pytest', 'pytest দিয়ে টেস্টিং'), track: 'python', topic: 'py-testing' },
    { label: b('pandas basics', 'pandas-এর মূল বিষয়'), track: 'python', topic: 'py-pandas-basics' },
  ],
  deliverable: {
    goal: b(
      'Write a `results` package: `python -m results marks.csv courses.csv --out report/` reads the data, grades every mark, computes credit-weighted GPAs and course statistics, prints the summary in the example exactly, and writes transcripts.csv and courses.csv into report/ atomically. mypy --strict passes and pytest coverage is at least 90%.',
      'একটা `results` প্যাকেজ লেখো: `python -m results marks.csv courses.csv --out report/` ডেটা পড়ে, প্রতিটা নম্বরের গ্রেড দেয়, ক্রেডিট-ভিত্তিক GPA আর কোর্সের পরিসংখ্যান বের করে, উদাহরণের সারাংশ হুবহু প্রিন্ট করে, আর report/-এ transcripts.csv আর courses.csv atomically লেখে। mypy --strict পাস করে, আর pytest coverage অন্তত ৯০%।'),
    requirements: [
      b('Grading (UGC uniform scale): 80+ A+ 4.00, 75 A 3.75, 70 A- 3.50, 65 B+ 3.25, 60 B 3.00, 55 B- 2.75, 50 C+ 2.50, 45 C 2.25, 40 D 2.00, below 40 F 0.00. Marks are first rounded half up to a whole number (79.5 → 80 → A+). Keep the scale in one place, as data.', 'গ্রেডিং (UGC অভিন্ন স্কেল): ৮০+ A+ ৪.০০, ৭৫ A ৩.৭৫, ৭০ A- ৩.৫০, ৬৫ B+ ৩.২৫, ৬০ B ৩.০০, ৫৫ B- ২.৭৫, ৫০ C+ ২.৫০, ৪৫ C ২.২৫, ৪০ D ২.০০, ৪০-এর নিচে F ০.০০। নম্বর প্রথমে half up রাউন্ড করে পূর্ণ সংখ্যা করা হয় (৭৯.৫ → ৮০ → A+)। স্কেলটা ডেটা হিসেবে এক জায়গায় রাখো।'),
      b('GPA = Σ(grade point × credits) / Σ credits over all registered courses, rounded half up to 2 decimals (use Decimal). Credits earned counts courses that are not F.', 'GPA = নিবন্ধিত সব কোর্সে Σ(গ্রেড পয়েন্ট × ক্রেডিট) / Σ ক্রেডিট, half up রাউন্ড করে ২ দশমিক (Decimal ব্যবহার করো)। অর্জিত ক্রেডিটে F না এমন কোর্স গোনা হয়।'),
      b('Course statistics: average mark (half up to 1 decimal), pass rate, and the grade distribution.', 'কোর্সের পরিসংখ্যান: গড় নম্বর (half up করে ১ দশমিক), পাসের হার, আর গ্রেডের বণ্টন।'),
      b('Model with frozen dataclasses (Course, Mark, Grade, Transcript) and full type hints; `mypy --strict results` reports no errors.', 'frozen dataclass (Course, Mark, Grade, Transcript) আর পূর্ণ type hint দিয়ে মডেল করো; `mypy --strict results` কোনো এরর দেখায় না।'),
      b('Validation: marks outside 0–100, unknown course codes, duplicate (student, course) rows and missing marks are collected and printed together with line numbers, then the program exits with status 1 (no partial reports).', 'যাচাই: ০–১০০-এর বাইরের নম্বর, অজানা কোর্স কোড, একই (student, course) সারি দুবার আর অনুপস্থিত নম্বর জমা করে লাইন নম্বরসহ একসঙ্গে প্রিন্ট করা হয়, তারপর প্রোগ্রাম status 1 দিয়ে বের হয় (অর্ধেক রিপোর্ট না)।'),
      b('A `@timed` decorator logs how long each stage takes with `--verbose`. A context manager `atomic_write(path)` writes to a temporary file and renames it only on success.', 'একটা `@timed` decorator `--verbose` দিলে প্রতিটা ধাপে কত সময় লাগল লগ করে। একটা context manager `atomic_write(path)` একটা সাময়িক ফাইলে লেখে, আর সফল হলেই নাম বদলায়।'),
      b('pytest: every grade boundary (39.4, 39.5, 44.5, 79.4, 79.5, 100), GPA rounding, validation errors, atomic_write leaving no file on failure; `pytest --cov=results` ≥ 90%.', 'pytest: প্রতিটা গ্রেডের সীমা (৩৯.৪, ৩৯.৫, ৪৪.৫, ৭৯.৪, ৭৯.৫, ১০০), GPA রাউন্ডিং, যাচাইয়ের এরর, ব্যর্থ হলে atomic_write কোনো ফাইল রাখে না; `pytest --cov=results` ≥ ৯০%।'),
    ],
    examples: [
      { title: b('marks.csv and courses.csv (in the starter): exact summary', 'marks.csv আর courses.csv (স্টার্টারে আছে): হুবহু সারাংশ'), text: `$ python -m results marks.csv courses.csv --out report/
Students
  2022-1-60-001  GPA 3.66  credits 12.5/12.5  A+ A+ A- B+ A
  2022-1-60-014  GPA 2.32  credits 9.5/12.5   B- A- F B B+
  2022-1-60-022  GPA 4.00  credits 12.5/12.5  A+ A+ A+ A+ A+
  2022-1-60-031  GPA 2.30  credits 12.5/12.5  C C+ C D B-
Courses
  CSE2201  average 66.1  pass 100%
  CSE2202  average 72.8  pass 100%
  MAT2201  average 60.5  pass 75%
  EEE2201  average 63.8  pass 100%
  HUM2201  average 72.3  pass 100%
Wrote report/transcripts.csv and report/courses.csv` },
    ],
    starter: [
      { name: 'courses.csv', lang: 'csv', code: `code,title,credits
CSE2201,Data Structures,3.0
CSE2202,Data Structures Lab,1.5
MAT2201,Linear Algebra,3.0
EEE2201,Electronic Devices,3.0
HUM2201,Professional Ethics,2.0
` },
      { name: 'marks.csv', lang: 'csv', note: b('79.5 rounds up to 80 (A+); 39 is an F.', '৭৯.৫ রাউন্ড হয়ে ৮০ (A+); ৩৯ হলো F।'), code: `student_id,course,marks
2022-1-60-001,CSE2201,82
2022-1-60-001,CSE2202,88
2022-1-60-001,MAT2201,74
2022-1-60-001,EEE2201,69
2022-1-60-001,HUM2201,77
2022-1-60-014,CSE2201,58
2022-1-60-014,CSE2202,71
2022-1-60-014,MAT2201,39
2022-1-60-014,EEE2201,61
2022-1-60-014,HUM2201,66
2022-1-60-022,CSE2201,79.5
2022-1-60-022,CSE2202,80
2022-1-60-022,MAT2201,80
2022-1-60-022,EEE2201,85
2022-1-60-022,HUM2201,91
2022-1-60-031,CSE2201,45
2022-1-60-031,CSE2202,52
2022-1-60-031,MAT2201,49
2022-1-60-031,EEE2201,40
2022-1-60-031,HUM2201,55
` },
    ],
    files: [
      { name: '*.py', required: true, what: b('The package files (__init__.py, __main__.py and modules; upload a .zip to keep the results/ folder).', 'প্যাকেজের ফাইল (__init__.py, __main__.py আর মডিউলগুলো; results/ ফোল্ডার রাখতে .zip দাও)।') },
      { name: 'test_*.py', required: true, what: b('The pytest suite.', 'pytest দিয়ে টেস্টের সংগ্রহ।') },
      { name: 'output.txt', required: true, what: b('The summary for the starter data, a run with validation errors, mypy output and the coverage report.', 'স্টার্টার ডেটার সারাংশ, যাচাইয়ের এররসহ একটা রান, mypy-র আউটপুট আর coverage রিপোর্ট।') },
      { name: 'README.md', required: true, what: b('Design (modules and dataclasses), the rounding rules, and how to run checks.', 'ডিজাইন (মডিউল আর dataclass), রাউন্ডিংয়ের নিয়ম, আর যাচাই কীভাবে চালাতে হয়।') },
    ],
    ui: [
      b('The summary is aligned and grades are listed in course order so a teacher can check a row at a glance.', 'সারাংশ সোজা, আর গ্রেডগুলো কোর্সের ক্রমে, যাতে একজন শিক্ষক এক নজরে একটা সারি মেলাতে পারেন।'),
      b('All validation problems are shown at once, grouped by type, each with a line number.', 'যাচাইয়ের সব সমস্যা একসঙ্গে দেখায়, ধরন অনুযায়ী ভাগ করে, প্রতিটা লাইন নম্বরসহ।'),
      b('The CSV outputs open cleanly in Excel or Google Sheets (header row, UTF-8, no index column).', 'CSV আউটপুট Excel বা Google Sheets-এ ঠিকঠাক খোলে (হেডার সারি, UTF-8, কোনো index কলাম না)।'),
    ],
    selfTest: [
      b('Match the example exactly, including 79.5 → A+ and GPA 2.32.', 'উদাহরণ হুবহু মেলাও, ৭৯.৫ → A+ আর GPA ২.৩২-সহ।'),
      b('Make the program fail halfway and check report/ keeps the old files.', 'প্রোগ্রামকে মাঝপথে ব্যর্থ করাও, আর দেখো report/-এ পুরোনো ফাইলগুলো থাকে কি না।'),
      b('Run `mypy --strict results` and `pytest --cov=results`.', '`mypy --strict results` আর `pytest --cov=results` চালাও।'),
    ],
    stretch: [
      b('CGPA across several semesters, with retakes replacing the earlier grade.', 'কয়েকটা সেমিস্টারজুড়ে CGPA, রিটেক আগের গ্রেডকে বদলে দেয়।'),
      b('One PDF transcript per student (reportlab or fpdf).', 'প্রতি স্টুডেন্টের একটা PDF ট্রান্সক্রিপ্ট (reportlab বা fpdf)।'),
    ],
    rubric: [
      { id: 'correct', area: 'result', weight: 30, title: b('Correct grades and GPAs', 'সঠিক গ্রেড আর GPA'),
        look: 'Summary matches the example exactly; half-up rounding of marks and GPA with Decimal; credits earned; course averages and pass rates; CSVs written.' },
      { id: 'robust', area: 'result', weight: 15, title: b('Validation and atomic output', 'যাচাই আর atomic আউটপুট'),
        look: 'All listed problems collected with line numbers, exit 1 without partial output, atomic_write correct.' },
      { id: 'python', area: 'code', weight: 25, title: b('Idiomatic, typed Python', 'রীতিসম্মত, টাইপড Python'),
        look: 'Frozen dataclasses, full type hints passing mypy --strict, decorator and context manager implemented correctly, scale as data, package with __main__.' },
      { id: 'tests', area: 'result', weight: 15, title: b('Tests and coverage', 'টেস্ট আর coverage'),
        look: 'Boundary tests listed in requirement 7, coverage report ≥ 90%, tests readable and independent.' },
      { id: 'ui', area: 'ui', weight: 5, title: b('Output', 'আউটপুট'),
        look: 'Aligned summary, grouped validation messages, spreadsheet-friendly CSVs.' },
      { id: 'docs', area: 'docs', weight: 10, title: b('README', 'README ফাইল'),
        look: 'Module design, rounding rules with examples, commands to run checks.' },
    ],
    checks: [
      { id: 'dataclass', rubric: 'python', file: '*.py', test: { re: r`@dataclass\(\s*frozen\s*=\s*True` },
        label: b('Frozen dataclasses', 'Frozen ডেটাক্লাস'),
        hint: b('Use @dataclass(frozen=True) for Course, Mark, Grade and Transcript.', 'Course, Mark, Grade আর Transcript-এর জন্য @dataclass(frozen=True) ব্যবহার করো।') },
      { id: 'decimal', rubric: 'correct', file: '*.py', test: { all: [r`Decimal`, r`ROUND_HALF_UP`] },
        label: b('Decimal with ROUND_HALF_UP', 'ROUND_HALF_UP-সহ Decimal'),
        hint: b('Round with Decimal.quantize(…, rounding=ROUND_HALF_UP); Python’s round() rounds half to even.', 'Decimal.quantize(…, rounding=ROUND_HALF_UP) দিয়ে রাউন্ড করো; Python-এর round() half to even করে।') },
      { id: 'contextmanager', rubric: 'python', file: '*.py', test: { re: r`@contextmanager|def\s+__enter__` },
        label: b('Context manager for atomic writes', 'atomic লেখার জন্য context manager'),
        hint: b('Write atomic_write with contextlib.contextmanager or a class with __enter__/__exit__.', 'contextlib.contextmanager বা __enter__/__exit__-সহ একটা ক্লাস দিয়ে atomic_write লেখো।') },
      { id: 'sample', rubric: 'correct', file: 'output.txt', test: { all: [r`2022-1-60-001\s+GPA 3\.66`, r`2022-1-60-014\s+GPA 2\.32`, r`2022-1-60-022\s+GPA 4\.00`, r`EEE2201\s+average 63\.8`] },
        label: b('Sample summary matches', 'নমুনার সারাংশ মেলে'),
        hint: b('79.5 must round to 80; averages round half up (63.75 → 63.8).', '৭৯.৫ রাউন্ড হয়ে ৮০ হবে; গড় half up রাউন্ড হবে (৬৩.৭৫ → ৬৩.৮)।') },
      { id: 'mypy', rubric: 'python', file: 'output.txt', test: { re: r`Success: no issues found` },
        label: b('mypy --strict passes', 'mypy --strict পাস করে'),
        hint: b('Run mypy --strict results and paste the “Success” line.', 'mypy --strict results চালিয়ে “Success” লাইনটা পেস্ট করো।') },
      { id: 'coverage', rubric: 'tests', file: 'output.txt', test: { re: r`TOTAL\s+\d+\s+\d+\s+(9\d|100)%` },
        label: b('Coverage of at least 90%', 'অন্তত ৯০% coverage'),
        hint: b('Run pytest --cov=results and paste the TOTAL line.', 'pytest --cov=results চালিয়ে TOTAL লাইনটা পেস্ট করো।') },
    ],
    tools: b('Python 3.10+, pytest, pytest-cov and mypy (pip install); pandas optional.', 'Python 3.10+, pytest, pytest-cov আর mypy (pip install); pandas ঐচ্ছিক।'),
  },
};

export const PYTHON: CourseProject[] = [splitter, logs, results];
