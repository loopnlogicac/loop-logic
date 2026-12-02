// Database Management Systems: ER design to a working MySQL schema and queries,
// normalisation of a messy spreadsheet with window functions and indexes, and a
// wallet with stored procedures, transactions, locking, privileges and a safe app.
// Expected query results were computed from the given data by a reference solution.

import { b, r, type CourseProject } from './types.ts';

const hall: CourseProject = {
  id: 'db-hall-seats',
  subject: 'dbms',
  level: 'core',
  free: true,
  hours: 8,
  title: b('Hall seat and meal database', 'হলের সিট আর মিলের ডেটাবেস'),
  summary: b(
    'Design the database for a university hall office from an ER diagram to MySQL tables with keys and constraints, load the given data, and answer eight real questions about seats, meals and dues.',
    'একটা বিশ্ববিদ্যালয়ের হল অফিসের ডেটাবেস ডিজাইন করো, ER ডায়াগ্রাম থেকে key আর constraint-সহ MySQL টেবিল পর্যন্ত; দেওয়া ডেটা লোড করো, আর সিট, মিল আর বকেয়া নিয়ে আটটা বাস্তব প্রশ্নের উত্তর দাও।'),
  scenario: {
    from: b('Provost’s office, Shapla and Kadam Halls', 'প্রভোস্ট অফিস, শাপলা আর কদম হল'),
    text: b(
      'We keep seat allocations in one register and meal tokens in another, so nobody can say how many seats are free or who owes money. We want one database. Students move rooms, some leave and come back, and we must keep the history. Before the next allocation round we need answers to the questions in the brief, from the data we have collected so far.',
      'আমরা সিট বরাদ্দ রাখি এক খাতায় আর মিলের টোকেন আরেক খাতায়, তাই কেউ বলতে পারে না কয়টা সিট খালি বা কার কাছে টাকা পাওনা। আমরা একটা ডেটাবেস চাই। স্টুডেন্টরা রুম বদলায়, কেউ চলে যায় আবার ফিরে আসে, আর ইতিহাসটা রাখতে হবে। পরের বরাদ্দের আগে, এখন পর্যন্ত জোগাড় করা ডেটা থেকে ব্রিফের প্রশ্নগুলোর উত্তর লাগবে।'),
  },
  topics: [
    { label: b('Designing an ER diagram', 'ER ডায়াগ্রাম ডিজাইন'), track: 'dbms', topic: 'db-er-diagram-design' },
    { label: b('Converting ER diagrams to tables', 'ER ডায়াগ্রাম থেকে টেবিল'), track: 'dbms', topic: 'db-er-to-relational' },
    { label: b('Creating tables and constraints', 'টেবিল আর constraint তৈরি'), track: 'dbms', topic: 'db-create-tables' },
    { label: b('Joins', 'জয়েন'), track: 'dbms', topic: 'db-joins' },
    { label: b('Aggregate functions and GROUP BY', 'অ্যাগ্রিগেট ফাংশন আর GROUP BY'), track: 'dbms', topic: 'db-aggregate-group-by' },
    { label: b('Views', 'ভিউ'), track: 'dbms', topic: 'db-views' },
  ],
  deliverable: {
    goal: b(
      'Draw the ER diagram, turn it into a MySQL 8 schema with every key and constraint below, insert exactly the data in the starter CSV files, and write the eight queries. Your results must match the expected results in this brief row for row.',
      'ER ডায়াগ্রাম আঁকো, নিচের প্রতিটা key আর constraint-সহ সেটাকে MySQL 8 স্কিমায় রূপ দাও, স্টার্টারের CSV ফাইলের ডেটা হুবহু ইনসার্ট করো, আর আটটা কোয়েরি লেখো। তোমার ফলাফল এই ব্রিফের প্রত্যাশিত ফলাফলের সঙ্গে সারি ধরে মিলতে হবে।'),
    requirements: [
      b('ER diagram (er.png) with the entities hall, room, student, allocation, meal record and payment: attributes, primary keys underlined, relationship names, cardinalities (1:N, M:N) and total/partial participation. An allocation keeps history: a student can have many over time.',
        'hall, room, student, allocation, meal record আর payment এন্টিটিসহ ER ডায়াগ্রাম (er.png): অ্যাট্রিবিউট, primary key-র নিচে দাগ, রিলেশনশিপের নাম, cardinality (1:N, M:N) আর total/partial participation। allocation ইতিহাস রাখে: সময়ের সঙ্গে একজন স্টুডেন্টের অনেকগুলো থাকতে পারে।'),
      b('schema.sql (MySQL 8, InnoDB): a PRIMARY KEY on every table, FOREIGN KEYs with ON DELETE rules you justify in the README, NOT NULL where a value is required, and these CHECKs: room capacity 1–6; meal count 1–3; payment amount > 0; end date empty or not before the start date; gender `F` or `M`; payment method one of bKash, Nagad, Rocket, Cash.',
        'schema.sql (MySQL 8, InnoDB): প্রতিটা টেবিলে PRIMARY KEY, এমন FOREIGN KEY যার ON DELETE নিয়ম README-তে যুক্তিসহ লেখা, যেখানে মান লাগবেই সেখানে NOT NULL, আর এই CHECK-গুলো: রুমের ধারণক্ষমতা ১–৬; মিলের সংখ্যা ১–৩; পেমেন্ট > ০; শেষের তারিখ খালি অথবা শুরুর তারিখের আগে না; লিঙ্গ `F` বা `M`; পেমেন্টের মাধ্যম bKash, Nagad, Rocket বা Cash-এর একটা।'),
      b('Student ids look like `2022-1-60-001` (CHAR(13)). One meal row per student per day (UNIQUE). Money is DECIMAL(10,2), dates are DATE; never FLOAT for money.',
        'স্টুডেন্ট আইডি দেখতে `2022-1-60-001`-এর মতো (CHAR(13))। প্রতি স্টুডেন্টের প্রতিদিন একটাই মিলের সারি (UNIQUE)। টাকা DECIMAL(10,2), তারিখ DATE; টাকার জন্য কখনো FLOAT না।'),
      b('seed.sql inserts exactly the rows in the six starter CSV files (2 halls, 6 rooms, 12 students, 12 allocations, 18 meal rows, 5 payments). Do not change any value.',
        'seed.sql স্টার্টারের ছয়টা CSV ফাইলের সারিগুলো হুবহু ইনসার্ট করবে (২টা হল, ৬টা রুম, ১২ জন স্টুডেন্ট, ১২টা allocation, ১৮টা মিলের সারি, ৫টা পেমেন্ট)। কোনো মান বদলাবে না।'),
      b('queries.sql starts with `SET @today = \'2026-11-30\';` and uses @today, never CURDATE(), so results can be reproduced. An allocation is current when start_date ≤ @today and (end_date IS NULL or end_date ≥ @today). Each query is preceded by a comment `-- Q1` … `-- Q8`.',
        'queries.sql শুরু হবে `SET @today = \'2026-11-30\';` দিয়ে, আর সব জায়গায় @today ব্যবহার হবে, CURDATE() কখনো না, যাতে ফলাফল আবার পাওয়া যায়। কোনো allocation চলতি ধরা হবে যখন start_date ≤ @today আর (end_date IS NULL অথবা end_date ≥ @today)। প্রতিটা কোয়েরির আগে `-- Q1` … `-- Q8` কমেন্ট থাকবে।'),
      b('Q1 rooms with free seats today: room, hall, capacity, occupied, free; only rooms with free > 0; order by hall name, then room. Q2 students with no current room (including students whose allocations have all ended): id, name, department; order by id.',
        'Q1 আজ খালি সিট আছে এমন রুম: room, hall, capacity, occupied, free; শুধু free > 0; hall-এর নাম, তারপর room ধরে সাজানো। Q2 যাদের এখন কোনো রুম নেই (যাদের সব allocation শেষ, তারাও): id, name, department; id ধরে সাজানো।'),
      b('Q3 occupancy per hall today: hall, seats, occupied, occupancy % to one decimal; order by hall name. Q4 November 2026 meals per student: name, current hall (or `-`), meals, charge at ৳55 per meal; order by meals (most first), then name.',
        'Q3 আজ প্রতিটা হলের occupancy: hall, seats, occupied, এক দশমিক ঘর পর্যন্ত occupancy %; hall-এর নাম ধরে সাজানো। Q4 নভেম্বর ২০২৬-এ প্রতি স্টুডেন্টের মিল: name, চলতি hall (না থাকলে `-`), meals, প্রতি মিল ৳৫৫ ধরে charge; meals (বেশিটা আগে), তারপর name ধরে সাজানো।'),
      b('Q5 students whose dues (all meal charges minus all payments) exceed ৳150: id, name, charged, paid, due; order by due, largest first. Q6 integrity check: allocations where the student’s gender differs from the hall’s (must return no rows).',
        'Q5 যাদের বকেয়া (সব মিলের চার্জ বাদ সব পেমেন্ট) ৳১৫০-এর বেশি: id, name, charged, paid, due; due ধরে সাজানো, বড়টা আগে। Q6 integrity যাচাই: যেসব allocation-এ স্টুডেন্টের লিঙ্গ হলের সঙ্গে মেলে না (কোনো সারি আসা চলবে না)।'),
      b('Q7 `CREATE VIEW current_residents` (student_id, name, room_no, hall_name, since), then select from it ordered by hall_name, room_no, name. Q8 today’s roommates of student `2023-1-40-021`: id, name.',
        'Q7 `CREATE VIEW current_residents` (student_id, name, room_no, hall_name, since), তারপর hall_name, room_no, name ধরে সাজিয়ে সেখান থেকে select। Q8 আজ স্টুডেন্ট `2023-1-40-021`-এর রুমমেট: id, name।'),
      b('results.txt: the output of every query, labelled Q1–Q8. README.md: which ER relationship became which foreign key and why allocation is its own table; your ON DELETE choices; and how you would stop a student from having two current rooms at once.',
        'results.txt: প্রতিটা কোয়েরির আউটপুট, Q1–Q8 লেবেলসহ। README.md: কোন ER রিলেশনশিপ কোন foreign key হলো আর allocation কেন আলাদা টেবিল; তোমার ON DELETE সিদ্ধান্ত; আর একজন স্টুডেন্টের একসঙ্গে দুটো চলতি রুম কীভাবে আটকাবে।'),
    ],
    examples: [
      { title: b('Expected Q1–Q3', 'প্রত্যাশিত Q1–Q3'), text: `-- Q1
room_no | hall        | capacity | occupied | free
KH-102  | Kadam Hall  | 2        | 1        | 1
KH-201  | Kadam Hall  | 4        | 2        | 2
SH-101  | Shapla Hall | 2        | 1        | 1
SH-102  | Shapla Hall | 3        | 2        | 1
SH-201  | Shapla Hall | 4        | 1        | 3

-- Q2
student_id    | name            | dept
2020-1-60-041 | Jubayer Alam    | CSE
2024-2-60-011 | Lamia Chowdhury | CSE
2025-1-60-030 | Ayesha Siddiqua | CSE

-- Q3
hall        | seats | occupied | occupancy_pct
Kadam Hall  | 8     | 5        | 62.5
Shapla Hall | 9     | 4        | 44.4` },
      { title: b('Expected Q4–Q5', 'প্রত্যাশিত Q4–Q5'), text: `-- Q4
name           | hall        | meals | charge
Tahmid Hasan   | Kadam Hall  | 9     | 495.00
Nusrat Jahan   | Shapla Hall | 7     | 385.00
Mehjabin Akter | Shapla Hall | 6     | 330.00
Sadia Islam    | Shapla Hall | 5     | 275.00
Rakibul Islam  | Kadam Hall  | 4     | 220.00
Imtiaz Ahmed   | Kadam Hall  | 3     | 165.00
Arif Hossain   | Kadam Hall  | 2     | 110.00
Farzana Rahman | Shapla Hall | 1     | 55.00
Shuvo Das      | Kadam Hall  | 1     | 55.00

-- Q5
student_id    | name         | charged | paid   | due
2023-2-50-007 | Sadia Islam  | 275.00  | 0.00   | 275.00
2022-1-60-001 | Nusrat Jahan | 495.00  | 300.00 | 195.00
2021-3-70-009 | Imtiaz Ahmed | 165.00  | 0.00   | 165.00
2022-1-60-014 | Tahmid Hasan | 660.00  | 500.00 | 160.00` },
      { title: b('Expected Q6–Q8', 'প্রত্যাশিত Q6–Q8'), text: `-- Q6
(no rows)

-- Q7
student_id    | name           | room_no | hall_name   | since
2023-1-60-025 | Shuvo Das      | KH-101  | Kadam Hall  | 2026-03-01
2022-1-60-014 | Tahmid Hasan   | KH-101  | Kadam Hall  | 2025-08-01
2021-1-60-033 | Arif Hossain   | KH-102  | Kadam Hall  | 2026-01-05
2021-3-70-009 | Imtiaz Ahmed   | KH-201  | Kadam Hall  | 2026-02-01
2022-2-50-018 | Rakibul Islam  | KH-201  | Kadam Hall  | 2026-02-01
2022-1-60-001 | Nusrat Jahan   | SH-101  | Shapla Hall | 2025-07-01
2024-1-60-002 | Farzana Rahman | SH-102  | Shapla Hall | 2026-01-10
2023-1-40-021 | Mehjabin Akter | SH-102  | Shapla Hall | 2026-01-10
2023-2-50-007 | Sadia Islam    | SH-201  | Shapla Hall | 2026-07-01

-- Q8
student_id    | name
2024-1-60-002 | Farzana Rahman` },
    ],
    starter: [
      { name: 'halls.csv', lang: 'csv', code: `hall_id,name,gender
SH,Shapla Hall,F
KH,Kadam Hall,M
` },
      { name: 'rooms.csv', lang: 'csv', code: `room_no,hall_id,capacity
SH-101,SH,2
SH-102,SH,3
SH-201,SH,4
KH-101,KH,2
KH-102,KH,2
KH-201,KH,4
` },
      { name: 'students.csv', lang: 'csv', code: `student_id,name,dept,gender,admitted
2022-1-60-001,Nusrat Jahan,CSE,F,2022
2022-1-60-014,Tahmid Hasan,CSE,M,2022
2023-2-50-007,Sadia Islam,EEE,F,2023
2021-1-60-033,Arif Hossain,CSE,M,2021
2023-1-40-021,Mehjabin Akter,BBA,F,2023
2022-2-50-018,Rakibul Islam,EEE,M,2022
2024-1-60-002,Farzana Rahman,CSE,F,2024
2021-3-70-009,Imtiaz Ahmed,ME,M,2021
2024-2-60-011,Lamia Chowdhury,CSE,F,2024
2023-1-60-025,Shuvo Das,CSE,M,2023
2025-1-60-030,Ayesha Siddiqua,CSE,F,2025
2020-1-60-041,Jubayer Alam,CSE,M,2020
` },
      { name: 'allocations.csv', lang: 'csv', note: b('An empty end_date means the student still lives there.', 'end_date খালি মানে স্টুডেন্ট এখনো সেখানে থাকে।'), code: `alloc_id,student_id,room_no,start_date,end_date
1,2022-1-60-001,SH-101,2025-07-01,
2,2023-2-50-007,SH-101,2025-07-01,2026-06-30
3,2023-1-40-021,SH-102,2026-01-10,
4,2024-1-60-002,SH-102,2026-01-10,
5,2023-2-50-007,SH-201,2026-07-01,
6,2022-1-60-014,KH-101,2025-08-01,
7,2021-1-60-033,KH-101,2024-01-01,2025-12-31
8,2022-2-50-018,KH-201,2026-02-01,
9,2021-3-70-009,KH-201,2026-02-01,
10,2021-1-60-033,KH-102,2026-01-05,
11,2023-1-60-025,KH-101,2026-03-01,
12,2020-1-60-041,KH-102,2025-01-01,2025-12-31
` },
      { name: 'meals.csv', lang: 'csv', code: `student_id,meal_date,meal_count
2022-1-60-001,2026-10-30,2
2022-1-60-014,2026-10-31,3
2022-1-60-001,2026-11-01,2
2022-1-60-001,2026-11-02,3
2022-1-60-001,2026-11-03,2
2023-1-40-021,2026-11-01,3
2023-1-40-021,2026-11-02,3
2024-1-60-002,2026-11-01,1
2023-2-50-007,2026-11-02,2
2023-2-50-007,2026-11-03,3
2022-1-60-014,2026-11-01,3
2022-1-60-014,2026-11-02,3
2022-1-60-014,2026-11-03,3
2021-1-60-033,2026-11-03,2
2022-2-50-018,2026-11-01,2
2022-2-50-018,2026-11-02,2
2021-3-70-009,2026-11-01,3
2023-1-60-025,2026-11-02,1
` },
      { name: 'payments.csv', lang: 'csv', code: `payment_id,student_id,paid_on,amount,method
1,2022-1-60-001,2026-11-02,300,bKash
2,2022-1-60-014,2026-11-01,500,Nagad
3,2023-1-40-021,2026-11-03,330,Cash
4,2022-2-50-018,2026-11-03,100,bKash
5,2023-1-60-025,2026-11-02,55,bKash
` },
    ],
    files: [
      { name: 'er.png', required: true, what: b('The ER diagram (draw.io, dbdiagram.io or Lucidchart export).', 'ER ডায়াগ্রাম (draw.io, dbdiagram.io বা Lucidchart থেকে এক্সপোর্ট)।') },
      { name: 'schema.sql', required: true, what: b('CREATE TABLE statements with all keys and constraints.', 'সব key আর constraint-সহ CREATE TABLE স্টেটমেন্ট।') },
      { name: 'seed.sql', required: true, what: b('INSERT statements for exactly the starter data.', 'হুবহু স্টার্টারের ডেটার INSERT স্টেটমেন্ট।') },
      { name: 'queries.sql', required: true, what: b('SET @today and Q1–Q8, each after its comment.', 'SET @today আর Q1–Q8, প্রতিটা নিজের কমেন্টের পরে।') },
      { name: 'results.txt', required: true, what: b('The output of Q1–Q8 from MySQL Workbench, the mysql client or phpMyAdmin.', 'MySQL Workbench, mysql ক্লায়েন্ট বা phpMyAdmin থেকে Q1–Q8-এর আউটপুট।') },
      { name: 'README.md', required: true, what: b('ER-to-table decisions, ON DELETE choices and the two-rooms question.', 'ER থেকে টেবিলের সিদ্ধান্ত, ON DELETE-এর পছন্দ আর দুই রুমের প্রশ্ন।') },
    ],
    ui: [
      b('Every result column has a clear alias (free, occupancy_pct, due), money shows two decimals and percentages one.', 'ফলাফলের প্রতিটা কলামের পরিষ্কার নাম (free, occupancy_pct, due), টাকা দুই দশমিক আর শতাংশ এক দশমিক ঘর পর্যন্ত।'),
      b('Rows come out in the order the question asks for, so the office can read them top to bottom.', 'প্রশ্নে যে ক্রম চাওয়া হয়েছে সারিগুলো সেই ক্রমে আসে, যাতে অফিস ওপর থেকে নিচে পড়তে পারে।'),
      b('The ER diagram is readable: no crossing lines where avoidable, cardinalities next to the right entity, a legend for the notation.', 'ER ডায়াগ্রাম পড়া সহজ: এড়ানো গেলে কোনো লাইন একটা আরেকটাকে কাটে না, cardinality ঠিক এন্টিটির পাশে, আর নোটেশনের একটা লেজেন্ড।'),
      b('queries.sql reads like a report: each query has a one-line comment saying what it answers.', 'queries.sql একটা রিপোর্টের মতো পড়া যায়: প্রতিটা কোয়েরির ওপর এক লাইনের কমেন্টে বলা আছে এটা কী প্রশ্নের উত্তর।'),
    ],
    selfTest: [
      b('Run schema.sql, seed.sql and queries.sql on an empty database, in that order, without errors.', 'একটা খালি ডেটাবেসে schema.sql, seed.sql আর queries.sql এই ক্রমে কোনো এরর ছাড়া চালাও।'),
      b('Try to insert a meal count of 4, a capacity of 0 and a payment of -50: each must be rejected by a CHECK.', 'মিলের সংখ্যা ৪, ধারণক্ষমতা ০ আর পেমেন্ট -৫০ ইনসার্ট করে দেখো: প্রতিটাই কোনো CHECK আটকাবে।'),
      b('Make sure Q2 lists Jubayer Alam: his only allocation ended in 2025.', 'Q2-তে Jubayer Alam আছে কি না দেখো: তার একমাত্র allocation ২০২৫-এ শেষ হয়েছে।'),
      b('Make sure KH-101 is missing from Q1: it is full.', 'Q1-এ KH-101 নেই কি না দেখো: ওটা ভরা।'),
    ],
    stretch: [
      b('A trigger that refuses a new allocation when the student already has a current one, or when the room is full.', 'একটা ট্রিগার, যা নতুন allocation আটকায় যখন স্টুডেন্টের আগে থেকেই একটা চলতি allocation আছে, বা রুম ভরা।'),
      b('A monthly bill query: for each student, November meals, payments in November and the balance carried forward.', 'মাসিক বিলের কোয়েরি: প্রতিটা স্টুডেন্টের নভেম্বরের মিল, নভেম্বরের পেমেন্ট আর আগের মাস থেকে আসা ব্যালেন্স।'),
    ],
    rubric: [
      { id: 'er', area: 'result', weight: 20, title: b('ER design', 'ER ডিজাইন'),
        look: 'All six entities with keys; allocation as its own entity carrying start/end dates (history); correct cardinalities and participation; meal and payment linked to student; diagram readable. Judge er.png if visible, otherwise judge from schema and README and say the image could not be seen.' },
      { id: 'schema', area: 'result', weight: 20, title: b('Schema and constraints', 'স্কিমা আর constraint'),
        look: 'PK on every table, FKs with sensible ON DELETE, all six CHECKs from requirement 2, UNIQUE(student, meal_date), CHAR(13) ids, DECIMAL money, DATE dates, no FLOAT. seed.sql inserts exactly the given rows.' },
      { id: 'queries', area: 'result', weight: 30, title: b('Correct query results', 'সঠিক কোয়েরির ফলাফল'),
        look: 'results.txt matches the expected results in the brief for Q1–Q8 (rows, values and order): Q1 excludes the full KH-101; Q2 includes Jubayer Alam; Q3 62.5 and 44.4; Q5 four students; Q6 empty; Q7 view; Q8 Farzana. Uses @today, not CURDATE().' },
      { id: 'ui', area: 'ui', weight: 10, title: b('Readable results and diagram', 'পড়ার মতো ফলাফল আর ডায়াগ্রাম'),
        look: 'Column aliases, money with 2 decimals, percentages with 1, required ordering, readable ER layout and notation legend, comments in queries.sql.' },
      { id: 'sql', area: 'code', weight: 10, title: b('SQL style', 'SQL-এর ধরন'),
        look: 'Explicit JOIN ... ON instead of comma joins, no SELECT *, consistent naming (snake_case), NOT EXISTS or LEFT JOIN used correctly for Q2, no repeated subqueries where a join or CTE is clearer.' },
      { id: 'docs', area: 'docs', weight: 10, title: b('README decisions', 'README-তে সিদ্ধান্ত'),
        look: 'Explains mapping of each relationship to FKs, why allocation is separate (history, M:N over time), justifies ON DELETE rules, and gives a workable answer to the two-current-rooms problem (trigger, or a generated column with a unique index).' },
    ],
    checks: [
      { id: 'keys', rubric: 'schema', file: 'schema.sql', test: { all: [r`PRIMARY\s+KEY`, r`FOREIGN\s+KEY|REFERENCES`, r`CHECK\s*\(`] },
        label: b('Schema has primary keys, foreign keys and CHECKs', 'স্কিমায় primary key, foreign key আর CHECK আছে'),
        hint: b('Add PRIMARY KEY, FOREIGN KEY … REFERENCES and the CHECK constraints from requirement 2.', 'PRIMARY KEY, FOREIGN KEY … REFERENCES আর ২ নম্বর চাহিদার CHECK constraint যোগ করো।') },
      { id: 'no-float', rubric: 'schema', file: 'schema.sql', test: { not: r`\b(FLOAT|DOUBLE|REAL)\b` },
        label: b('No FLOAT or DOUBLE columns', 'কোনো FLOAT বা DOUBLE কলাম নেই'),
        hint: b('Use DECIMAL(10,2) for money: floating point cannot store 0.10 exactly.', 'টাকার জন্য DECIMAL(10,2) ব্যবহার করো: floating point 0.10 হুবহু রাখতে পারে না।') },
      { id: 'unique-meal', rubric: 'schema', file: 'schema.sql', test: { re: r`UNIQUE|PRIMARY\s+KEY\s*\(\s*\w+\s*,\s*\w+` },
        label: b('One meal row per student per day is enforced', 'প্রতি স্টুডেন্টের দিনে একটা মিলের সারি নিশ্চিত করা হয়েছে'),
        hint: b('Add UNIQUE (student_id, meal_date) or make the pair the primary key.', 'UNIQUE (student_id, meal_date) যোগ করো, বা জোড়াটাকেই primary key বানাও।') },
      { id: 'seed', rubric: 'schema', file: 'seed.sql', test: { all: [r`2024-2-60-011`, r`2020-1-60-041`, r`2025-1-60-030`, r`Rocket|bKash`] },
        label: b('Seed data includes all the students', 'seed ডেটায় সব স্টুডেন্ট আছে'),
        hint: b('Insert every row from the starter CSV files, including the three students without a current room.', 'স্টার্টারের CSV-র প্রতিটা সারি ইনসার্ট করো, যাদের এখন রুম নেই সেই তিনজনসহ।') },
      { id: 'today', rubric: 'queries', file: 'queries.sql', test: { all: [r`SET\s+@today`, r`--\s*Q1\b`, r`--\s*Q4\b`, r`--\s*Q8\b`] },
        label: b('queries.sql uses @today and labels Q1–Q8', 'queries.sql-এ @today আর Q1–Q8 লেবেল আছে'),
        hint: b('Start with SET @today = \'2026-11-30\'; and put -- Q1 … -- Q8 before each query.', 'শুরুতে SET @today = \'2026-11-30\'; দাও, আর প্রতিটা কোয়েরির আগে -- Q1 … -- Q8 দাও।') },
      { id: 'view', rubric: 'queries', file: 'queries.sql', test: { re: r`CREATE\s+(OR\s+REPLACE\s+)?VIEW\s+\x60?current_residents` },
        label: b('The current_residents view is created', 'current_residents ভিউ তৈরি হয়েছে'),
        hint: b('Add CREATE VIEW current_residents AS … for Q7.', 'Q7-এর জন্য CREATE VIEW current_residents AS … যোগ করো।') },
      { id: 'results', rubric: 'queries', file: 'results.txt', test: { all: [r`Jubayer`, r`62\.5`, r`44\.4`, r`275`] },
        label: b('results.txt matches key expected values', 'results.txt প্রত্যাশিত মূল মানগুলোর সঙ্গে মেলে'),
        hint: b('Q2 must include Jubayer Alam, Q3 must show 62.5 and 44.4, Q5 must show Sadia’s 275.', 'Q2-তে Jubayer Alam, Q3-তে 62.5 আর 44.4, Q5-এ সাদিয়ার 275 থাকতে হবে।') },
      { id: 'er-image', rubric: 'er', test: { images: 1 },
        label: b('ER diagram image uploaded', 'ER ডায়াগ্রামের ছবি আপলোড হয়েছে'),
        hint: b('Export the diagram as er.png and upload it.', 'ডায়াগ্রামটা er.png হিসেবে এক্সপোর্ট করে আপলোড করো।') },
    ],
    tools: b('MySQL 8 Community Server with MySQL Workbench, or XAMPP (phpMyAdmin), or an online MySQL 8 playground such as OneCompiler; draw.io or dbdiagram.io for the ER diagram.', 'MySQL Workbench-সহ MySQL 8 Community Server, বা XAMPP (phpMyAdmin), বা OneCompiler-এর মতো অনলাইন MySQL 8 প্লেগ্রাউন্ড; ER ডায়াগ্রামের জন্য draw.io বা dbdiagram.io।'),
  },
};

const bookshop: CourseProject = {
  id: 'db-bookshop-normal-forms',
  subject: 'dbms',
  level: 'intermediate',
  free: false,
  hours: 10,
  title: b('From spreadsheet to BCNF: an online bookshop', 'স্প্রেডশিট থেকে BCNF: একটা অনলাইন বইয়ের দোকান'),
  summary: b(
    'Find the functional dependencies hiding in a messy order sheet, decompose it to BCNF without losing data, migrate it with SQL, prove the join is lossless, then answer reporting questions with window functions, CTEs and an index.',
    'একটা অগোছালো অর্ডার শিটের ভেতরে লুকানো ফাংশনাল ডিপেন্ডেন্সি খুঁজে বের করো, কোনো ডেটা না হারিয়ে BCNF-এ ভাঙো, SQL দিয়ে মাইগ্রেট করো, জয়েন যে lossless তা প্রমাণ করো, তারপর window function, CTE আর একটা index দিয়ে রিপোর্টের প্রশ্নের উত্তর দাও।'),
  scenario: {
    from: b('Owner, Pathshala Books (online bookshop)', 'মালিক, পাঠশালা বুকস (অনলাইন বইয়ের দোকান)'),
    text: b(
      'Every order goes into one big spreadsheet. When the courier changed the Gazipur delivery fee we had to edit dozens of rows and missed some. We can’t add a new book until someone orders it, and when a customer’s only order was deleted we lost their phone number. Please turn this into a proper database and give me the sales reports I keep asking for.',
      'প্রতিটা অর্ডার একটা বড় স্প্রেডশিটে যায়। কুরিয়ার যখন গাজীপুরের ডেলিভারি চার্জ বদলাল, আমাদের ডজনখানেক সারি হাতে বদলাতে হয়েছে, আর কয়েকটা বাদ পড়ে গেছে। কেউ অর্ডার না করা পর্যন্ত আমরা নতুন বই যোগ করতে পারি না, আর একজন গ্রাহকের একমাত্র অর্ডার মুছে ফেলায় তার ফোন নম্বরটাই হারিয়ে গেছে। এটাকে একটা ঠিকঠাক ডেটাবেসে রূপ দাও, আর যে সেলস রিপোর্টগুলো আমি বারবার চাই সেগুলো দাও।'),
  },
  topics: [
    { label: b('Functional dependencies', 'ফাংশনাল ডিপেন্ডেন্সি'), track: 'dbms', topic: 'db-functional-dependencies' },
    { label: b('Normalisation: 1NF, 2NF and 3NF', 'নরমালাইজেশন: 1NF, 2NF আর 3NF'), track: 'dbms', topic: 'db-normalization' },
    { label: b('BCNF and 4NF', 'BCNF আর 4NF'), track: 'dbms', topic: 'db-bcnf-4nf' },
    { label: b('Lossless and dependency-preserving decomposition', 'Lossless আর ডিপেন্ডেন্সি রক্ষা করা ডিকম্পোজিশন'), track: 'dbms', topic: 'db-decomposition' },
    { label: b('Window functions', 'উইন্ডো ফাংশন'), track: 'dbms', topic: 'db-window-functions' },
    { label: b('Common table expressions', 'কমন টেবিল এক্সপ্রেশন'), track: 'dbms', topic: 'db-cte' },
    { label: b('Indexes', 'ইনডেক্স'), track: 'dbms', topic: 'db-indexes' },
  ],
  deliverable: {
    goal: b(
      'Analyse orders_flat.csv (15 rows), write down every dependency and the anomalies, design a BCNF schema, migrate the data with INSERT … SELECT, prove nothing was lost, add a book that has never been ordered, and write six reporting queries plus an EXPLAIN study. Results must match the expected results in this brief.',
      'orders_flat.csv (১৫টা সারি) বিশ্লেষণ করো, প্রতিটা ডিপেন্ডেন্সি আর অ্যানোমালি লেখো, একটা BCNF স্কিমা ডিজাইন করো, INSERT … SELECT দিয়ে ডেটা মাইগ্রেট করো, কিছুই যে হারায়নি তা প্রমাণ করো, কখনো অর্ডার হয়নি এমন একটা বই যোগ করো, আর ছয়টা রিপোর্টিং কোয়েরি আর একটা EXPLAIN বিশ্লেষণ লেখো। ফলাফল এই ব্রিফের প্রত্যাশিত ফলাফলের সঙ্গে মিলতে হবে।'),
    requirements: [
      b('staging.sql: create table `orders_flat` with the CSV’s columns and load the 15 rows (LOAD DATA, the Workbench import wizard, or INSERTs).', 'staging.sql: CSV-র কলামগুলো নিয়ে `orders_flat` টেবিল বানাও আর ১৫টা সারি লোড করো (LOAD DATA, Workbench-এর import wizard, বা INSERT দিয়ে)।'),
      b('fds.md: every functional dependency that holds in the data (check each one against the rows: at least one that looks obvious does not hold), the candidate key of the flat table, the highest normal form it is in and why, and one update, one insertion and one deletion anomaly taken from these rows.',
        'fds.md: ডেটায় যত ফাংশনাল ডিপেন্ডেন্সি খাটে সব (প্রতিটা সারির সঙ্গে মিলিয়ে দেখো: দেখতে স্বাভাবিক লাগে এমন অন্তত একটা খাটে না), ফ্ল্যাট টেবিলের candidate key, এটা সর্বোচ্চ কোন নরমাল ফর্মে আছে আর কেন, আর এই সারিগুলো থেকে নেওয়া একটা update, একটা insertion আর একটা deletion অ্যানোমালি।'),
      b('Design the decomposition yourself. Every table has a primary key; every non-trivial dependency’s left side is a key (BCNF); a book with two authors is stored as two rows in an authors link table, never as "A; B" (1NF). If a dependency cannot be preserved, say which one and why you accept it.',
        'ডিকম্পোজিশন নিজে ডিজাইন করো। প্রতিটা টেবিলে primary key; প্রতিটা non-trivial ডিপেন্ডেন্সির বাঁ দিক একটা key (BCNF); দুজন লেখকের বই একটা author লিংক টেবিলে দুটো সারি হিসেবে থাকবে, কখনো "A; B" আকারে না (1NF)। কোনো ডিপেন্ডেন্সি রক্ষা করা না গেলে কোনটা আর কেন মেনে নিচ্ছ, তা বলো।'),
      b('schema.sql: CREATE TABLE with PRIMARY KEY, FOREIGN KEY, NOT NULL and CHECK (qty > 0, unit_price > 0, coupon percent 0–100, delivery fee ≥ 0). migrate.sql: fill every table from orders_flat with INSERT … SELECT DISTINCT; no hand-typed data except requirement 5. Split authors on `; ` (SUBSTRING_INDEX, JSON_TABLE or a recursive CTE).',
        'schema.sql: PRIMARY KEY, FOREIGN KEY, NOT NULL আর CHECK (qty > 0, unit_price > 0, কুপনের শতাংশ ০–১০০, ডেলিভারি চার্জ ≥ ০)-সহ CREATE TABLE। migrate.sql: INSERT … SELECT DISTINCT দিয়ে orders_flat থেকে প্রতিটা টেবিল ভরো; ৫ নম্বর চাহিদা ছাড়া হাতে টাইপ করা কোনো ডেটা না। লেখকদের `; ` দিয়ে ভাগ করো (SUBSTRING_INDEX, JSON_TABLE বা recursive CTE)।'),
      b('Insertion anomaly gone: insert the new book "Sultana\'s Dream" by Begum Rokeya (ISBN 978-984-0001-07, publisher Puthighor) without any order.', 'Insertion অ্যানোমালি নেই প্রমাণ করো: কোনো অর্ডার ছাড়াই নতুন বই "Sultana\'s Dream", লেখক Begum Rokeya (ISBN 978-984-0001-07, প্রকাশক Puthighor) ইনসার্ট করো।'),
      b('Lossless check (in queries.sql, labelled `-- LOSSLESS`): join your tables back into the flat shape and show that rows in orders_flat but not in the join, and in the join but not in orders_flat, are both zero (EXCEPT in MySQL 8.0.31+, or NOT EXISTS).',
        'Lossless যাচাই (queries.sql-এ `-- LOSSLESS` লেবেলসহ): তোমার টেবিলগুলো জোড়া দিয়ে আবার ফ্ল্যাট আকারে আনো, আর দেখাও যে orders_flat-এ আছে কিন্তু জয়েনে নেই, আর জয়েনে আছে কিন্তু orders_flat-এ নেই, দুটোই শূন্য (MySQL 8.0.31+-এ EXCEPT, বা NOT EXISTS)।'),
      b('Order total = Σ(qty × unit_price) × (100 − coupon %) / 100 + delivery fee. Q1 revenue per district: district, orders, revenue; largest first. Q2 top customer in each district with RANK(): district, phone, name, spend. Q3 books never ordered: isbn, title.',
        'অর্ডারের মোট = Σ(qty × unit_price) × (100 − কুপন %) / 100 + ডেলিভারি চার্জ। Q1 জেলাভিত্তিক আয়: district, orders, revenue; বড়টা আগে। Q2 RANK() দিয়ে প্রতিটা জেলার শীর্ষ গ্রাহক: district, phone, name, spend। Q3 কখনো অর্ডার হয়নি এমন বই: isbn, title।'),
      b('Q4 monthly revenue with a running total, written as a CTE plus SUM() OVER (ORDER BY month). Q5 customers who used a coupon on more than one order: phone, name, uses. Q6 best sellers: isbn, title, copies, revenue before discount; most copies first, then revenue.',
        'Q4 চলমান মোটসহ মাসিক আয়, একটা CTE আর SUM() OVER (ORDER BY month) দিয়ে লেখা। Q5 একাধিক অর্ডারে কুপন ব্যবহার করেছেন এমন গ্রাহক: phone, name, uses। Q6 বেস্ট সেলার: isbn, title, copies, ডিসকাউন্টের আগের revenue; সবচেয়ে বেশি কপি আগে, তারপর revenue।'),
      b('explain.txt: the query "orders of customer 01711000001 from 2026-09-01 to 2026-11-30" with EXPLAIN before and after `CREATE INDEX idx_orders_customer_date ON orders(customer_phone, order_date)` (your names), and 2–4 sentences on what changed (type, key, rows). On tables this small MySQL may still scan: if so, say so and discuss EXPLAIN FORMAT=TREE or FORCE INDEX.',
        'explain.txt: "০১৭১১০০০০০১ গ্রাহকের ২০২৬-০৯-০১ থেকে ২০২৬-১১-৩০ পর্যন্ত অর্ডার" কোয়েরিটা, `CREATE INDEX idx_orders_customer_date ON orders(customer_phone, order_date)` (তোমার নাম দিয়ে)-এর আগে আর পরে EXPLAIN-সহ, আর কী বদলাল (type, key, rows) তা নিয়ে ২–৪ বাক্য। এত ছোট টেবিলে MySQL তবুও স্ক্যান করতে পারে: তাহলে সেটা বলো, আর EXPLAIN FORMAT=TREE বা FORCE INDEX নিয়ে আলোচনা করো।'),
    ],
    examples: [
      { title: b('Expected Q1, Q2 and Q4', 'প্রত্যাশিত Q1, Q2 আর Q4'), text: `-- Q1
district   | orders | revenue
Gazipur    | 2      | 2580.00
Dhaka      | 5      | 2551.00
Sylhet     | 1      | 1327.00
Chattogram | 2      | 1005.00

-- Q2
district   | phone       | name         | spend
Chattogram | 01811000002 | Karim Ahmed  | 1005.00
Dhaka      | 01711000001 | Rahim Uddin  | 1628.00
Gazipur    | 01911000003 | Shirin Akter | 2580.00
Sylhet     | 01511000005 | Mitu Roy     | 1327.00

-- Q4
month   | revenue | running_total
2026-09 | 1743.00 | 1743.00
2026-10 | 2063.00 | 3806.00
2026-11 | 3657.00 | 7463.00` },
      { title: b('Expected Q3, Q5, Q6 and the lossless check', 'প্রত্যাশিত Q3, Q5, Q6 আর lossless যাচাই'), text: `-- Q3
isbn            | title
978-984-0001-07 | Sultana's Dream

-- Q5
phone       | name        | uses
01811000002 | Karim Ahmed | 2
01711000001 | Rahim Uddin | 2

-- Q6
isbn            | title                        | copies | revenue
978-984-0001-05 | Devdas                       | 5      | 1000.00
978-984-0001-01 | C Programming in Bangla      | 4      | 1750.00
978-984-0001-06 | Database Systems in Practice | 3      | 1950.00
978-984-0001-02 | Gitanjali                    | 3      | 750.00
978-984-0001-03 | Agnibeena                    | 3      | 540.00
978-984-0001-04 | Data Structures Made Easy    | 2      | 1040.00

-- LOSSLESS
missing_from_join | extra_in_join
0                 | 0` },
      { title: b('Order totals, to check your formula', 'তোমার সূত্র মেলানোর জন্য অর্ডারের মোট'), text: `O1001 870.00   O1002 345.00   O1003 528.00   O1004 1190.00  O1005 213.00
O1006 660.00   O1007 1327.00  O1008 1390.00  O1009 230.00   O1010 710.00` },
    ],
    starter: [
      { name: 'orders_flat.csv', lang: 'csv', note: b('unit_price is what the customer paid on that order. An empty coupon_code means no coupon.', 'unit_price হলো ওই অর্ডারে গ্রাহক যে দাম দিয়েছেন। coupon_code খালি মানে কুপন নেই।'), code: `order_id,order_date,customer_phone,customer_name,district,delivery_zone,delivery_fee,isbn,title,authors,publisher,unit_price,qty,coupon_code,coupon_pct
O1001,2026-09-03,01711000001,Rahim Uddin,Dhaka,Inside Dhaka,60,978-984-0001-01,C Programming in Bangla,T. Hasan; N. Jahan,Shikkhok Prokashoni,450,1,,0
O1001,2026-09-03,01711000001,Rahim Uddin,Dhaka,Inside Dhaka,60,978-984-0001-03,Agnibeena,Kazi Nazrul Islam,Nodi Books,180,2,,0
O1002,2026-09-05,01811000002,Karim Ahmed,Chattogram,Outside Dhaka,120,978-984-0001-02,Gitanjali,Rabindranath Tagore,Nodi Books,250,1,PUJA10,10
O1003,2026-09-18,01711000001,Rahim Uddin,Dhaka,Inside Dhaka,60,978-984-0001-04,Data Structures Made Easy,F. Rahman,Shikkhok Prokashoni,520,1,PUJA10,10
O1004,2026-10-02,01911000003,Shirin Akter,Gazipur,Dhaka Suburb,90,978-984-0001-01,C Programming in Bangla,T. Hasan; N. Jahan,Shikkhok Prokashoni,450,2,,0
O1004,2026-10-02,01911000003,Shirin Akter,Gazipur,Dhaka Suburb,90,978-984-0001-05,Devdas,Sarat Chandra Chattopadhyay,Puthighor,200,1,,0
O1005,2026-10-11,01611000004,Tanjim Hossain,Dhaka,Inside Dhaka,60,978-984-0001-03,Agnibeena,Kazi Nazrul Islam,Nodi Books,180,1,STUDENT15,15
O1006,2026-10-20,01811000002,Karim Ahmed,Chattogram,Outside Dhaka,120,978-984-0001-05,Devdas,Sarat Chandra Chattopadhyay,Puthighor,200,3,PUJA10,10
O1007,2026-11-01,01511000005,Mitu Roy,Sylhet,Outside Dhaka,120,978-984-0001-02,Gitanjali,Rabindranath Tagore,Nodi Books,250,1,STUDENT15,15
O1007,2026-11-01,01511000005,Mitu Roy,Sylhet,Outside Dhaka,120,978-984-0001-04,Data Structures Made Easy,F. Rahman,Shikkhok Prokashoni,520,1,STUDENT15,15
O1007,2026-11-01,01511000005,Mitu Roy,Sylhet,Outside Dhaka,120,978-984-0001-06,Database Systems in Practice,I. Chowdhury; M. Akter,Shikkhok Prokashoni,650,1,STUDENT15,15
O1008,2026-11-09,01911000003,Shirin Akter,Gazipur,Dhaka Suburb,90,978-984-0001-06,Database Systems in Practice,I. Chowdhury; M. Akter,Shikkhok Prokashoni,650,2,,0
O1009,2026-11-15,01711000001,Rahim Uddin,Dhaka,Inside Dhaka,60,978-984-0001-05,Devdas,Sarat Chandra Chattopadhyay,Puthighor,200,1,STUDENT15,15
O1010,2026-11-22,01611000004,Tanjim Hossain,Dhaka,Inside Dhaka,60,978-984-0001-01,C Programming in Bangla,T. Hasan; N. Jahan,Shikkhok Prokashoni,400,1,,0
O1010,2026-11-22,01611000004,Tanjim Hossain,Dhaka,Inside Dhaka,60,978-984-0001-02,Gitanjali,Rabindranath Tagore,Nodi Books,250,1,,0
` },
    ],
    files: [
      { name: 'fds.md', required: true, what: b('Dependencies, candidate key, normal-form analysis, anomalies and your decomposition with reasons.', 'ডিপেন্ডেন্সি, candidate key, নরমাল ফর্মের বিশ্লেষণ, অ্যানোমালি আর কারণসহ তোমার ডিকম্পোজিশন।') },
      { name: 'staging.sql', required: true, what: b('The orders_flat table and how you loaded it.', 'orders_flat টেবিল আর কীভাবে লোড করেছ।') },
      { name: 'schema.sql', required: true, what: b('The normalised tables with all constraints.', 'সব constraint-সহ নরমালাইজ করা টেবিল।') },
      { name: 'migrate.sql', required: true, what: b('INSERT … SELECT statements, the author split and the new book.', 'INSERT … SELECT স্টেটমেন্ট, লেখকদের ভাগ করা আর নতুন বই।') },
      { name: 'queries.sql', required: true, what: b('Q1–Q6 and the lossless check, each after a labelled comment.', 'Q1–Q6 আর lossless যাচাই, প্রতিটা লেবেল দেওয়া কমেন্টের পরে।') },
      { name: 'results.txt', required: true, what: b('Output of Q1–Q6 and the lossless check.', 'Q1–Q6 আর lossless যাচাইয়ের আউটপুট।') },
      { name: 'explain.txt', required: true, what: b('EXPLAIN before and after the index, with your explanation.', 'ইনডেক্সের আগে আর পরে EXPLAIN, তোমার ব্যাখ্যাসহ।') },
      { name: 'schema*.png', required: false, what: b('Optional: a diagram of your final tables and keys.', 'ঐচ্ছিক: তোমার চূড়ান্ত টেবিল আর key-গুলোর একটা ডায়াগ্রাম।') },
    ],
    ui: [
      b('Every result column has a meaningful alias; money always shows two decimals.', 'ফলাফলের প্রতিটা কলামের অর্থবহ নাম; টাকা সবসময় দুই দশমিক ঘর পর্যন্ত।'),
      b('fds.md is easy to follow: dependencies as `X → Y` lines, then a table of the new relations with their keys.', 'fds.md সহজে বোঝা যায়: ডিপেন্ডেন্সিগুলো `X → Y` লাইন হিসেবে, তারপর নতুন রিলেশনগুলোর key-সহ একটা টেবিল।'),
      b('The owner can read results.txt without SQL knowledge: a heading per report and rows in the requested order.', 'SQL না জেনেও মালিক results.txt পড়তে পারবেন: প্রতিটা রিপোর্টের শিরোনাম আর চাওয়া ক্রমে সারি।'),
    ],
    selfTest: [
      b('Before writing any FD, group the 15 rows by the left side and check the right side never differs.', 'কোনো FD লেখার আগে ১৫টা সারি বাঁ দিক ধরে গ্রুপ করে দেখো ডান দিক কখনো আলাদা হয় কি না।'),
      b('Run staging.sql, schema.sql, migrate.sql and queries.sql on an empty database in order.', 'একটা খালি ডেটাবেসে staging.sql, schema.sql, migrate.sql আর queries.sql ক্রম অনুযায়ী চালাও।'),
      b('Check the ten order totals in the brief before writing Q1.', 'Q1 লেখার আগে ব্রিফের দশটা অর্ডারের মোট মিলিয়ে দেখো।'),
      b('Change the Gazipur delivery fee in one place and check every Gazipur order total changes.', 'এক জায়গায় গাজীপুরের ডেলিভারি চার্জ বদলে দেখো গাজীপুরের প্রতিটা অর্ডারের মোট বদলায় কি না।'),
    ],
    stretch: [
      b('Price history: a book_prices table with valid_from dates, and a check that each order line’s price was valid on the order date.', 'দামের ইতিহাস: valid_from তারিখসহ একটা book_prices টেবিল, আর প্রতিটা অর্ডার লাইনের দাম অর্ডারের দিনে বৈধ ছিল কি না তার যাচাই।'),
      b('A stored function order_total(order_id) used by Q1, Q2 and Q4.', 'একটা stored function order_total(order_id), যা Q1, Q2 আর Q4 ব্যবহার করবে।'),
    ],
    rubric: [
      { id: 'analysis', area: 'result', weight: 25, title: b('Dependency analysis', 'ডিপেন্ডেন্সি বিশ্লেষণ'),
        look: 'Lists order_id → date, phone, coupon; phone → name, district; district → zone; zone → fee; isbn → title, publisher; coupon_code → pct; (order_id, isbn) → qty, unit_price. Notices isbn → unit_price does NOT hold (O1010 sold the C book at 400). Candidate key (order_id, isbn); flat table is in 1NF at best because of the multi-valued authors column (or not even 1NF), with partial and transitive dependencies; anomalies taken from real rows.' },
      { id: 'design', area: 'result', weight: 25, title: b('BCNF design and migration', 'BCNF ডিজাইন আর মাইগ্রেশন'),
        look: 'Tables in BCNF with keys and constraints; authors atomic via a link table; unit_price on the order line; migration by INSERT…SELECT DISTINCT only; new book inserted without an order; lossless check returns 0 and 0; discusses dependency preservation.' },
      { id: 'queries', area: 'result', weight: 20, title: b('Reporting queries', 'রিপোর্টিং কোয়েরি'),
        look: 'results.txt matches the expected Q1–Q6 exactly (Gazipur 2580 first, Rahim 1628 top in Dhaka, running total 7463, Sultana\'s Dream never ordered, two coupon users, Devdas 5 copies first). Q2 uses RANK() OVER (PARTITION BY ...); Q4 uses a CTE and SUM() OVER.' },
      { id: 'perf', area: 'result', weight: 10, title: b('Index and EXPLAIN', 'ইনডেক্স আর EXPLAIN'),
        look: 'Composite index in the right column order for an equality + range query; EXPLAIN before/after shown; explanation of type/key/rows is accurate, including the small-table caveat.' },
      { id: 'ui', area: 'ui', weight: 10, title: b('Readable reports', 'পড়ার মতো রিপোর্ট'),
        look: 'Aliased columns, two-decimal money, headings per report, requested ordering, FDs written clearly with a relation/key table.' },
      { id: 'sql', area: 'code', weight: 10, title: b('SQL quality', 'SQL-এর মান'),
        look: 'Explicit joins, no SELECT *, readable CTE names, no hand-typed copies of flat data, scripts run in order without errors.' },
    ],
    checks: [
      { id: 'fds', rubric: 'analysis', file: 'fds.md', test: { all: [r`->|→`, r`BCNF`, r`anomal`] },
        label: b('fds.md lists dependencies, BCNF and anomalies', 'fds.md-তে ডিপেন্ডেন্সি, BCNF আর অ্যানোমালি আছে'),
        hint: b('Write each dependency as X → Y, name the normal forms and give the three anomalies.', 'প্রতিটা ডিপেন্ডেন্সি X → Y আকারে লেখো, নরমাল ফর্মের নাম দাও, আর তিনটা অ্যানোমালি দেখাও।') },
      { id: 'key', rubric: 'analysis', file: 'fds.md', test: { re: r`[({]\s*order_id\s*,\s*isbn\s*[)}]` },
        label: b('Candidate key of the flat table identified', 'ফ্ল্যাট টেবিলের candidate key চিহ্নিত'),
        hint: b('Which pair of columns identifies one row of the sheet? Write it as (a, b).', 'কোন দুটো কলাম মিলে শিটের একটা সারিকে আলাদা করে? (a, b) আকারে লেখো।') },
      { id: 'fk', rubric: 'design', file: 'schema.sql', test: { all: [r`PRIMARY\s+KEY`, r`FOREIGN\s+KEY|REFERENCES`, r`CHECK\s*\(`] },
        label: b('Schema has keys and CHECKs', 'স্কিমায় key আর CHECK আছে'),
        hint: b('Add primary keys, foreign keys and the CHECKs from requirement 4.', 'primary key, foreign key আর ৪ নম্বর চাহিদার CHECK যোগ করো।') },
      { id: 'migrate', rubric: 'design', file: 'migrate.sql', test: { all: [r`INSERT\s+INTO\s+[\w\x60]+[^;]*SELECT`, r`978-984-0001-07`] },
        label: b('Migration uses INSERT … SELECT and adds the new book', 'মাইগ্রেশনে INSERT … SELECT আছে আর নতুন বই যোগ হয়েছে'),
        hint: b('Fill tables from orders_flat with INSERT … SELECT DISTINCT, then insert Sultana\'s Dream.', 'orders_flat থেকে INSERT … SELECT DISTINCT দিয়ে টেবিল ভরো, তারপর Sultana\'s Dream ইনসার্ট করো।') },
      { id: 'window', rubric: 'queries', file: 'queries.sql', test: { all: [r`RANK\s*\(\s*\)`, r`OVER\s*\(`, r`\bWITH\s+(RECURSIVE\s+)?\w+\s+AS\s*\(`] },
        label: b('Queries use RANK(), OVER and a CTE', 'কোয়েরিতে RANK(), OVER আর একটা CTE আছে'),
        hint: b('Q2 needs RANK() OVER (PARTITION BY …); Q4 needs WITH … AS (…) and SUM() OVER (ORDER BY …).', 'Q2-তে RANK() OVER (PARTITION BY …) লাগবে; Q4-এ WITH … AS (…) আর SUM() OVER (ORDER BY …)।') },
      { id: 'results', rubric: 'queries', file: 'results.txt', test: { all: [r`2580`, r`7463`, r`Sultana`, r`1628`] },
        label: b('results.txt matches key expected values', 'results.txt প্রত্যাশিত মূল মানগুলোর সঙ্গে মেলে'),
        hint: b('Gazipur revenue 2580, running total 7463, Rahim 1628 and Sultana\'s Dream in Q3.', 'গাজীপুরের আয় 2580, চলমান মোট 7463, রহিম 1628, আর Q3-এ Sultana\'s Dream।') },
      { id: 'lossless', rubric: 'design', file: 'queries.sql', test: { all: [r`--\s*LOSSLESS`, r`EXCEPT|NOT\s+EXISTS`] },
        label: b('Lossless-join check included', 'Lossless-join যাচাই আছে'),
        hint: b('Join your tables back and compare with orders_flat in both directions.', 'তোমার টেবিলগুলো আবার জোড়া দিয়ে দুই দিক থেকেই orders_flat-এর সঙ্গে তুলনা করো।') },
      { id: 'explain', rubric: 'perf', file: 'explain.txt', test: { all: [r`EXPLAIN`, r`CREATE\s+INDEX`] },
        label: b('EXPLAIN before and after the index', 'ইনডেক্সের আগে আর পরে EXPLAIN আছে'),
        hint: b('Paste EXPLAIN output before and after CREATE INDEX, then explain the difference.', 'CREATE INDEX-এর আগে আর পরে EXPLAIN-এর আউটপুট পেস্ট করে পার্থক্য ব্যাখ্যা করো।') },
    ],
    tools: b('MySQL 8.0.31+ (for EXCEPT; otherwise use NOT EXISTS) with MySQL Workbench or the mysql client; a spreadsheet to study the rows.', 'MySQL 8.0.31+ (EXCEPT-এর জন্য; নইলে NOT EXISTS) আর MySQL Workbench বা mysql ক্লায়েন্ট; সারিগুলো খুঁটিয়ে দেখতে একটা স্প্রেডশিট।'),
  },
};

const wallet: CourseProject = {
  id: 'db-wallet-transactions',
  subject: 'dbms',
  level: 'advanced',
  free: false,
  hours: 14,
  title: b('Mobile wallet transfers: transactions, locks and a safe app', 'মোবাইল ওয়ালেটের ট্রান্সফার: ট্রানজ্যাকশন, লক আর একটা নিরাপদ অ্যাপ'),
  summary: b(
    'Build the money-moving core of a mobile wallet: a stored procedure that transfers inside a transaction with row locks and exact error codes, an audit trigger, a least-privilege app user, a concurrency experiment and a small app that never builds SQL from strings.',
    'একটা মোবাইল ওয়ালেটের টাকা পাঠানোর মূল অংশ বানাও: একটা stored procedure, যা row lock আর নির্দিষ্ট এরর কোডসহ একটা ট্রানজ্যাকশনের ভেতরে টাকা পাঠায়, একটা অডিট ট্রিগার, সবচেয়ে কম অনুমতির একটা অ্যাপ ইউজার, একটা concurrency পরীক্ষা, আর এমন একটা ছোট অ্যাপ যা কখনো স্ট্রিং জোড়া দিয়ে SQL বানায় না।'),
  scenario: {
    from: b('Backend lead, a fintech start-up (fictional)', 'ব্যাকএন্ড লিড, একটা ফিনটেক স্টার্টআপ (কাল্পনিক)'),
    text: b(
      'Last month two transfers from the same account landed at the same moment and both went through, leaving the balance negative. Our app also built SQL by gluing strings. Before we go live I want the transfer logic inside the database, safe under concurrency, with clear error codes our app can show, and an app account that can do nothing except call it.',
      'গত মাসে একই অ্যাকাউন্ট থেকে একই মুহূর্তে দুটো ট্রান্সফার এসে দুটোই হয়ে গিয়েছিল, আর ব্যালেন্স মাইনাসে চলে গিয়েছিল। আমাদের অ্যাপ স্ট্রিং জোড়া দিয়ে SQL-ও বানাত। লাইভে যাওয়ার আগে আমি চাই ট্রান্সফারের লজিক ডেটাবেসের ভেতরে থাকুক, একসঙ্গে অনেক অনুরোধেও নিরাপদ থাকুক, এমন স্পষ্ট এরর কোডসহ যা অ্যাপ দেখাতে পারে, আর অ্যাপের অ্যাকাউন্ট যেন ওটা কল করা ছাড়া আর কিছুই করতে না পারে।'),
  },
  topics: [
    { label: b('Transactions and ACID', 'ট্রানজ্যাকশন আর ACID'), track: 'dbms', topic: 'db-transactions-acid' },
    { label: b('Transactions in SQL', 'SQL-এ ট্রানজ্যাকশন'), track: 'dbms', topic: 'db-transactions-sql' },
    { label: b('Concurrency control', 'কনকারেন্সি কন্ট্রোল'), track: 'dbms', topic: 'db-concurrency-control' },
    { label: b('Stored procedures and functions', 'Stored procedure আর function'), track: 'dbms', topic: 'db-stored-procedures' },
    { label: b('Triggers', 'ট্রিগার'), track: 'dbms', topic: 'db-triggers' },
    { label: b('Users and privileges', 'ইউজার আর privilege'), track: 'dbms', topic: 'db-users-privileges' },
    { label: b('Database security and SQL injection', 'ডেটাবেস নিরাপত্তা আর SQL injection'), track: 'dbms', topic: 'db-security-sql-injection' },
  ],
  deliverable: {
    goal: b(
      'In MySQL 8, write the schema, a `transfer` procedure, an audit trigger and a least-privilege app user. Show with two sessions why locking matters. Then write a small command-line app (Python or Java) that sends money only through the procedure, with parameterised queries and friendly messages.',
      'MySQL 8-এ স্কিমা, একটা `transfer` procedure, একটা অডিট ট্রিগার আর সবচেয়ে কম অনুমতির একটা অ্যাপ ইউজার লেখো। দুটো সেশন দিয়ে দেখাও lock কেন জরুরি। তারপর একটা ছোট কমান্ড-লাইন অ্যাপ (Python বা Java) লেখো, যা শুধু procedure দিয়েই টাকা পাঠায়, প্যারামিটারাইজড কোয়েরি আর সহজবোধ্য মেসেজসহ।'),
    requirements: [
      b('schema.sql (InnoDB): accounts (account_no CHAR(11) PK, holder, type personal/agent/merchant, balance DECIMAL(12,2) NOT NULL with CHECK (balance >= 0), daily_limit DECIMAL(12,2) default 25000, status active/frozen); transfers (id, from, to, amount DECIMAL(12,2) CHECK > 0, created_at); audit_log (id, account_no, old_balance, new_balance, changed_at, changed_by). Then run the starter seed.',
        'schema.sql (InnoDB): accounts (account_no CHAR(11) PK, holder, type personal/agent/merchant, balance DECIMAL(12,2) NOT NULL আর CHECK (balance >= 0), daily_limit DECIMAL(12,2) ডিফল্ট 25000, status active/frozen); transfers (id, from, to, amount DECIMAL(12,2) CHECK > 0, created_at); audit_log (id, account_no, old_balance, new_balance, changed_at, changed_by)। তারপর স্টার্টারের seed চালাও।'),
      b('procedures.sql: `transfer(IN p_from CHAR(11), IN p_to CHAR(11), IN p_amount DECIMAL(12,2), OUT p_id BIGINT)`. Check in exactly this order and stop at the first failure: amount > 0 and ≤ 50000 (INVALID_AMOUNT); from ≠ to (SAME_ACCOUNT); both accounts exist (ACCOUNT_NOT_FOUND); both active (ACCOUNT_FROZEN).',
        'procedures.sql: `transfer(IN p_from CHAR(11), IN p_to CHAR(11), IN p_amount DECIMAL(12,2), OUT p_id BIGINT)`। ঠিক এই ক্রমে যাচাই করো আর প্রথম ব্যর্থতাতেই থেমে যাও: amount > 0 আর ≤ 50000 (INVALID_AMOUNT); from ≠ to (SAME_ACCOUNT); দুটো অ্যাকাউন্টই আছে (ACCOUNT_NOT_FOUND); দুটোই active (ACCOUNT_FROZEN)।'),
      b('Then, inside START TRANSACTION: lock both rows with SELECT … FOR UPDATE, smaller account_no first (a fixed order prevents deadlocks); check balance ≥ amount (INSUFFICIENT_FUNDS); check today’s outgoing total + amount ≤ daily_limit (DAILY_LIMIT); update both balances; insert the transfer; set p_id; COMMIT.',
        'তারপর START TRANSACTION-এর ভেতরে: SELECT … FOR UPDATE দিয়ে দুটো সারিই lock করো, ছোট account_no আগে (নির্দিষ্ট ক্রম deadlock আটকায়); balance ≥ amount যাচাই (INSUFFICIENT_FUNDS); আজকের মোট পাঠানো + amount ≤ daily_limit যাচাই (DAILY_LIMIT); দুটো ব্যালেন্স আপডেট; ট্রান্সফার ইনসার্ট; p_id সেট; COMMIT।'),
      b('Every failure rolls back and raises `SIGNAL SQLSTATE \'45000\' SET MESSAGE_TEXT = \'<CODE>\'` with exactly one of the six codes. Add an EXIT HANDLER FOR SQLEXCEPTION that rolls back and RESIGNALs, so no error leaves a transaction open.',
        'প্রতিটা ব্যর্থতায় rollback হবে আর `SIGNAL SQLSTATE \'45000\' SET MESSAGE_TEXT = \'<CODE>\'` দিয়ে ছয়টা কোডের ঠিক একটা উঠবে। একটা EXIT HANDLER FOR SQLEXCEPTION যোগ করো, যা rollback করে RESIGNAL করে, যাতে কোনো এরর একটা ট্রানজ্যাকশন খোলা রেখে না যায়।'),
      b('Trigger `accounts_audit` AFTER UPDATE ON accounts writes a row to audit_log whenever balance changes (old, new, NOW(), CURRENT_USER()).', '`accounts_audit` ট্রিগার AFTER UPDATE ON accounts, ব্যালেন্স বদলালেই audit_log-এ একটা সারি লিখবে (পুরোনো, নতুন, NOW(), CURRENT_USER())।'),
      b('privileges.sql: user `wallet_app` with EXECUTE on the procedure and SELECT on the columns the app shows, and nothing else (no UPDATE, no GRANT ALL). Paste the error you get when wallet_app tries `UPDATE accounts SET balance = 1000000`.',
        'privileges.sql: `wallet_app` ইউজার, যার procedure-এ EXECUTE আর অ্যাপ যে কলামগুলো দেখায় সেগুলোতে SELECT আছে, আর কিছু না (কোনো UPDATE না, GRANT ALL না)। wallet_app `UPDATE accounts SET balance = 1000000` চালাতে গেলে যে এরর আসে, সেটা পেস্ট করো।'),
      b('tests.sql runs the eight CALLs from the starter in order; results.txt shows each outcome and the final balances. They must match the expected outcomes in this brief.', 'tests.sql স্টার্টারের আটটা CALL ক্রম অনুযায়ী চালাবে; results.txt-এ প্রতিটার ফলাফল আর শেষের ব্যালেন্স থাকবে। এগুলো এই ব্রিফের প্রত্যাশিত ফলাফলের সঙ্গে মিলতে হবে।'),
      b('concurrency.md: with two mysql sessions side by side, (A) reproduce a lost update with a naive read-then-write (no locks) and show the wrong final balance; (B) repeat with SELECT … FOR UPDATE and show the second session waiting and the right result; (C) explain how locking in a fixed order prevents deadlocks (or show error 1213 when two sessions lock in opposite orders). Give every statement with the session and step number.',
        'concurrency.md: পাশাপাশি দুটো mysql সেশন দিয়ে (A) সরল read-then-write (কোনো lock ছাড়া) দিয়ে একটা lost update ঘটাও আর ভুল চূড়ান্ত ব্যালেন্স দেখাও; (B) SELECT … FOR UPDATE দিয়ে আবার করো, আর দেখাও দ্বিতীয় সেশন অপেক্ষা করছে আর ফলাফল ঠিক; (C) নির্দিষ্ট ক্রমে lock করলে কীভাবে deadlock আটকায় ব্যাখ্যা করো (বা দুটো সেশন উল্টো ক্রমে lock করলে error 1213 দেখাও)। প্রতিটা স্টেটমেন্ট সেশন আর ধাপের নম্বরসহ দাও।'),
      b('App (`wallet.py` with mysql-connector-python or PyMySQL, or `Wallet.java` with JDBC) connects as wallet_app (password from an environment variable, never in code) and offers: 1 Balance, 2 Send money, 3 Statement (last 10 transfers), 4 Quit. Every query uses placeholders (`%s` or `?`); sending calls the procedure.',
        'অ্যাপ (`wallet.py`, mysql-connector-python বা PyMySQL দিয়ে, অথবা `Wallet.java`, JDBC দিয়ে) wallet_app হিসেবে কানেক্ট করবে (পাসওয়ার্ড environment variable থেকে, কোডে কখনো না), আর দেবে: 1 Balance, 2 Send money, 3 Statement (শেষ ১০টা ট্রান্সফার), 4 Quit। প্রতিটা কোয়েরি placeholder (`%s` বা `?`) ব্যবহার করবে; টাকা পাঠাতে procedure কল হবে।'),
      b('security.md: show the unsafe pattern (a statement lookup built by string concatenation), explain step by step why input like `\' OR \'1\'=\'1` changes its meaning, and show your parameterised version. Explain the idea only; do not include attack scripts against real systems.',
        'security.md: অনিরাপদ ধরনটা দেখাও (স্ট্রিং জোড়া দিয়ে বানানো একটা স্টেটমেন্ট খোঁজার কোয়েরি), ধাপে ধাপে ব্যাখ্যা করো `\' OR \'1\'=\'1`-এর মতো ইনপুট কেন এর অর্থ বদলে দেয়, আর তোমার প্যারামিটারাইজড সংস্করণ দেখাও। শুধু ধারণাটা ব্যাখ্যা করো; আসল কোনো সিস্টেমের বিরুদ্ধে আক্রমণের স্ক্রিপ্ট দেবে না।'),
    ],
    examples: [
      { title: b('Expected outcomes of tests.sql, in order', 'tests.sql-এর প্রত্যাশিত ফলাফল, ক্রম অনুযায়ী'), text: `1  01711000001 → 01811000002  1500.00   OK (transfer 1)
2  01811000002 → 01811000002   100.00   SAME_ACCOUNT
3  01811000002 → 01799999999   100.00   ACCOUNT_NOT_FOUND
4  01711000001 → 01611000004   100.00   ACCOUNT_FROZEN
5  01811000002 → 01711000001  5000.00   INSUFFICIENT_FUNDS
6  01911000003 → 01711000001 20000.00   OK (transfer 2)
7  01911000003 → 01811000002  6000.00   DAILY_LIMIT
8  01711000001 → 01811000002    -5.00   INVALID_AMOUNT

account_no  | holder         | balance
01711000001 | Rahim Uddin    | 23500.00
01811000002 | Karim Ahmed    |  2700.00
01911000003 | Shirin Akter   | 10000.00
01611000004 | Tanjim Hossain |     0.00
transfers: 2 rows   audit_log: 4 rows` },
      { title: b('The app (what a user sees)', 'অ্যাপ (ব্যবহারকারী যা দেখে)'), text: `Pathshala Wallet · 01711000001 (Rahim Uddin)
1 Balance   2 Send money   3 Statement   4 Quit
> 2
To account: 01811000002
Amount (৳): 1500
Send ৳1,500.00 to 01811000002 (Karim Ahmed)? [y/N] y
✓ Sent. Transfer #1. New balance: ৳3,500.00
> 2
To account: 01611000004
Amount (৳): 100
Send ৳100.00 to 01611000004 (Tanjim Hossain)? [y/N] y
✗ That account is frozen, so it can't receive money right now.` },
    ],
    starter: [
      { name: 'seed.sql', lang: 'sql', code: `INSERT INTO accounts (account_no, holder, type, balance) VALUES
('01711000001', 'Rahim Uddin',    'personal',  5000.00),
('01811000002', 'Karim Ahmed',    'personal',  1200.00),
('01911000003', 'Shirin Akter',   'merchant', 30000.00),
('01611000004', 'Tanjim Hossain', 'personal',     0.00);
UPDATE accounts SET status = 'frozen' WHERE account_no = '01611000004';
` },
      { name: 'tests.sql', lang: 'sql', note: b('Run each CALL on its own; one that fails stops a script, so run them one by one or in a client that continues on error.', 'প্রতিটা CALL আলাদা চালাও; একটা ব্যর্থ হলে স্ক্রিপ্ট থেমে যায়, তাই একটা একটা করে চালাও, বা এমন ক্লায়েন্টে চালাও যা এরর হলেও চলতে থাকে।'), code: `CALL transfer('01711000001', '01811000002', 1500.00, @id);   SELECT @id;
CALL transfer('01811000002', '01811000002', 100.00, @id);
CALL transfer('01811000002', '01799999999', 100.00, @id);
CALL transfer('01711000001', '01611000004', 100.00, @id);
CALL transfer('01811000002', '01711000001', 5000.00, @id);
CALL transfer('01911000003', '01711000001', 20000.00, @id);  SELECT @id;
CALL transfer('01911000003', '01811000002', 6000.00, @id);
CALL transfer('01711000001', '01811000002', -5.00, @id);
SELECT account_no, holder, balance FROM accounts ORDER BY balance DESC;
SELECT COUNT(*) FROM transfers;
SELECT COUNT(*) FROM audit_log;
` },
    ],
    files: [
      { name: 'schema.sql', required: true, what: b('Tables and constraints.', 'টেবিল আর constraint।') },
      { name: 'procedures.sql', required: true, what: b('The transfer procedure and the audit trigger.', 'transfer procedure আর অডিট ট্রিগার।') },
      { name: 'privileges.sql', required: true, what: b('The wallet_app user, its grants, and the refused UPDATE (as a comment).', 'wallet_app ইউজার, তার অনুমতি, আর প্রত্যাখ্যাত UPDATE (কমেন্ট হিসেবে)।') },
      { name: 'results.txt', required: true, what: b('Outcome of each test CALL and the final balances and counts.', 'প্রতিটা টেস্ট CALL-এর ফলাফল আর শেষের ব্যালেন্স ও গণনা।') },
      { name: 'concurrency.md', required: true, what: b('The two-session experiments A, B and C, step by step.', 'দুই সেশনের পরীক্ষা A, B আর C, ধাপে ধাপে।') },
      { name: 'wallet.*', required: true, what: b('The app: wallet.py or Wallet.java.', 'অ্যাপ: wallet.py বা Wallet.java।') },
      { name: 'security.md', required: true, what: b('Unsafe vs parameterised queries, explained.', 'অনিরাপদ বনাম প্যারামিটারাইজড কোয়েরির ব্যাখ্যা।') },
      { name: 'screenshot*', required: true, what: b('A screenshot of the app sending money and showing one error.', 'অ্যাপে টাকা পাঠানো আর একটা এরর দেখানোর স্ক্রিনশট।') },
    ],
    ui: [
      b('The app always confirms who receives the money and how much before sending, and the default answer is No.', 'পাঠানোর আগে অ্যাপ সবসময় নিশ্চিত করে নেয় কে টাকা পাবে আর কত, আর ডিফল্ট উত্তর No।'),
      b('Money shows as ৳ with thousands separators and two decimals (৳1,500.00).', 'টাকা ৳ চিহ্ন, হাজারের কমা আর দুই দশমিক ঘরসহ দেখায় (৳1,500.00)।'),
      b('Each error code becomes a plain sentence that says what the user can do (e.g. DAILY_LIMIT → “You can send up to ৳25,000 a day. Try a smaller amount or tomorrow.”); raw SQL errors are never shown.', 'প্রতিটা এরর কোড একটা সহজ বাক্যে বদলায়, যা বলে ব্যবহারকারী কী করতে পারে (যেমন DAILY_LIMIT → “দিনে সর্বোচ্চ ৳২৫,০০০ পাঠাতে পারবে। কম টাকা পাঠাও বা কাল চেষ্টা করো।”); কাঁচা SQL এরর কখনো দেখায় না।'),
      b('Bad input (letters in the amount, three decimals, a 10-digit account) is caught before calling the database, with a message saying the right format.', 'ভুল ইনপুট (amount-এ অক্ষর, তিন দশমিক ঘর, ১০ অঙ্কের অ্যাকাউন্ট) ডেটাবেস কল করার আগেই ধরা পড়ে, আর মেসেজে সঠিক ফরম্যাট বলা থাকে।'),
      b('The statement is a neat table: date, in/out, other account, amount.', 'স্টেটমেন্ট একটা গোছানো টেবিল: তারিখ, আসা/যাওয়া, অন্য অ্যাকাউন্ট, টাকা।'),
    ],
    selfTest: [
      b('Run tests.sql on a fresh database and compare with the expected outcomes line by line.', 'নতুন একটা ডেটাবেসে tests.sql চালিয়ে প্রত্যাশিত ফলাফলের সঙ্গে লাইন ধরে মেলাও।'),
      b('Connect as wallet_app and try UPDATE, DELETE and SELECT on audit_log: all must be refused.', 'wallet_app হিসেবে কানেক্ট করে audit_log-এ UPDATE, DELETE আর SELECT চালিয়ে দেখো: সবগুলোই প্রত্যাখ্যাত হতে হবে।'),
      b('Make one transfer fail halfway (e.g. a temporary bad INSERT) and check that no balance changed.', 'একটা ট্রান্সফার মাঝপথে ব্যর্থ করাও (যেমন সাময়িক একটা ভুল INSERT), আর দেখো কোনো ব্যালেন্স বদলায়নি।'),
      b('Search your app code for string formatting near execute(): there should be none.', 'তোমার অ্যাপের কোডে execute()-এর কাছে স্ট্রিং ফরম্যাটিং খোঁজো: একটাও থাকা উচিত না।'),
    ],
    stretch: [
      b('Idempotency: an optional request id so the same transfer sent twice (a double tap) runs once.', 'Idempotency: একটা ঐচ্ছিক request id, যাতে একই ট্রান্সফার দুবার পাঠালে (দুবার ট্যাপ) একবারই চলে।'),
      b('A reversal procedure that undoes a transfer by creating an opposite one, never by editing history.', 'একটা reversal procedure, যা ইতিহাস না বদলে উল্টো একটা ট্রান্সফার বানিয়ে আগেরটা বাতিল করে।'),
      b('A small Flask or Swing front end with the same rules.', 'একই নিয়মে ছোট একটা Flask বা Swing ফ্রন্ট এন্ড।'),
    ],
    rubric: [
      { id: 'procedure', area: 'result', weight: 30, title: b('Correct transfer procedure', 'সঠিক transfer procedure'),
        look: 'Validation order exactly as specified; locks both rows FOR UPDATE in account_no order inside START TRANSACTION; balance and daily-limit checks after locking; both updates + insert + COMMIT; every failure ROLLBACK + SIGNAL 45000 with the exact code; EXIT HANDLER with RESIGNAL. results.txt matches the eight expected outcomes, final balances 23500/2700/10000/0, 2 transfers, 4 audit rows.' },
      { id: 'integrity', area: 'result', weight: 15, title: b('Schema, trigger and privileges', 'স্কিমা, ট্রিগার আর privilege'),
        look: 'DECIMAL money, CHECK balance >= 0 and amount > 0, audit trigger only on balance change, wallet_app limited to EXECUTE and needed SELECTs, refused UPDATE shown.' },
      { id: 'concurrency', area: 'result', weight: 15, title: b('Concurrency experiment', 'কনকারেন্সি পরীক্ষা'),
        look: 'Clear two-session timeline reproducing a lost update, then the FOR UPDATE fix with the blocking observed, plus a correct explanation of deadlock prevention by lock ordering; mentions the isolation level used.' },
      { id: 'app-ui', area: 'ui', weight: 15, title: b('App experience', 'অ্যাপ ব্যবহারের অভিজ্ঞতা'),
        look: 'Clear menu, confirmation with recipient name and amount (default No), ৳ formatting, friendly messages for each code, input validated before the database, tidy statement table; judge the screenshot if visible.' },
      { id: 'security', area: 'code', weight: 15, title: b('Safe code', 'নিরাপদ কোড'),
        look: 'Placeholders in every query, callproc/CallableStatement for transfers, no string-built SQL, password from environment, connects as wallet_app, connections closed.' },
      { id: 'docs', area: 'docs', weight: 10, title: b('security.md and write-up', 'security.md আর লিখিত ব্যাখ্যা'),
        look: 'Explains injection precisely with the unsafe and safe versions, no attack tooling; concurrency.md and README readable and complete.' },
    ],
    checks: [
      { id: 'decimal', rubric: 'integrity', file: 'schema.sql', test: { all: [r`DECIMAL\s*\(\s*12\s*,\s*2\s*\)`, r`CHECK\s*\(\s*\x60?balance\x60?\s*>=\s*0`] },
        label: b('Money is DECIMAL(12,2) and balance can’t go negative', 'টাকা DECIMAL(12,2), আর ব্যালেন্স মাইনাসে যেতে পারে না'),
        hint: b('Use DECIMAL(12,2) and add CHECK (balance >= 0).', 'DECIMAL(12,2) ব্যবহার করো আর CHECK (balance >= 0) যোগ করো।') },
      { id: 'no-float', rubric: 'integrity', file: 'schema.sql', test: { not: r`\b(FLOAT|DOUBLE|REAL)\b` },
        label: b('No FLOAT or DOUBLE for money', 'টাকার জন্য কোনো FLOAT বা DOUBLE নেই'),
        hint: b('Replace FLOAT/DOUBLE with DECIMAL(12,2).', 'FLOAT/DOUBLE-এর বদলে DECIMAL(12,2) দাও।') },
      { id: 'transaction', rubric: 'procedure', file: 'procedures.sql', test: { all: [r`CREATE\s+PROCEDURE\s+\x60?transfer`, r`START\s+TRANSACTION`, r`FOR\s+UPDATE`, r`COMMIT`, r`ROLLBACK`] },
        label: b('Procedure uses a transaction with row locks', 'procedure-এ row lock-সহ ট্রানজ্যাকশন আছে'),
        hint: b('Wrap the transfer in START TRANSACTION … COMMIT, lock rows with SELECT … FOR UPDATE, roll back on failure.', 'ট্রান্সফারটা START TRANSACTION … COMMIT-এর ভেতরে রাখো, SELECT … FOR UPDATE দিয়ে সারি lock করো, ব্যর্থ হলে rollback করো।') },
      { id: 'signals', rubric: 'procedure', file: 'procedures.sql', test: { all: [r`SIGNAL\s+SQLSTATE\s+'45000'`, r`INVALID_AMOUNT`, r`SAME_ACCOUNT`, r`ACCOUNT_NOT_FOUND`, r`ACCOUNT_FROZEN`, r`INSUFFICIENT_FUNDS`, r`DAILY_LIMIT`] },
        label: b('All six error codes are signalled', 'ছয়টা এরর কোডই signal করা হয়'),
        hint: b('Raise each code with SIGNAL SQLSTATE \'45000\' SET MESSAGE_TEXT = \'<CODE>\'.', 'প্রতিটা কোড SIGNAL SQLSTATE \'45000\' SET MESSAGE_TEXT = \'<CODE>\' দিয়ে তোলো।') },
      { id: 'trigger', rubric: 'integrity', file: 'procedures.sql', test: { re: r`CREATE\s+TRIGGER` },
        label: b('Audit trigger created', 'অডিট ট্রিগার তৈরি হয়েছে'),
        hint: b('Add CREATE TRIGGER accounts_audit AFTER UPDATE ON accounts …', 'CREATE TRIGGER accounts_audit AFTER UPDATE ON accounts … যোগ করো।') },
      { id: 'grants', rubric: 'integrity', file: 'privileges.sql', test: { all: [r`GRANT\s+EXECUTE`, r`wallet_app`] },
        label: b('wallet_app can execute the procedure', 'wallet_app procedure চালাতে পারে'),
        hint: b('Add GRANT EXECUTE ON PROCEDURE … TO \'wallet_app\'@\'localhost\'.', 'যোগ করো: GRANT EXECUTE ON PROCEDURE … TO \'wallet_app\'@\'localhost\'।') },
      { id: 'no-grant-all', rubric: 'integrity', file: 'privileges.sql', test: { not: r`GRANT\s+ALL` },
        label: b('No GRANT ALL', 'কোনো GRANT ALL নেই'),
        hint: b('Give only the privileges the app needs.', 'অ্যাপের যতটুকু দরকার, শুধু ততটুকু অনুমতি দাও।') },
      { id: 'results', rubric: 'procedure', file: 'results.txt', test: { all: [r`INSUFFICIENT_FUNDS`, r`DAILY_LIMIT`, r`ACCOUNT_FROZEN`, r`23,?500`] },
        label: b('results.txt shows the expected outcomes', 'results.txt-এ প্রত্যাশিত ফলাফল আছে'),
        hint: b('Run tests.sql in order; Rahim should end with 23500.00.', 'tests.sql ক্রম অনুযায়ী চালাও; শেষে রহিমের থাকবে 23500.00।') },
      { id: 'params', rubric: 'security', file: 'wallet.*', test: { all: [r`%s|\?`, r`callproc|CallableStatement|CALL\s+transfer`] },
        label: b('App uses placeholders and calls the procedure', 'অ্যাপ placeholder ব্যবহার করে আর procedure কল করে'),
        hint: b('Use cursor.execute(sql, params) with %s placeholders and cursor.callproc(\'transfer\', …).', '%s placeholder-সহ cursor.execute(sql, params) আর cursor.callproc(\'transfer\', …) ব্যবহার করো।') },
      { id: 'no-string-sql', rubric: 'security', file: 'wallet.*', test: { not: r`execute\(\s*f["']|execute\(\s*["'][^"'\n]*["']\s*(\+|%\s*[(\w])|execute\([^)\n]*\.format\(|executeQuery\(\s*["'][^"'\n]*["']\s*\+` },
        label: b('No SQL built from strings', 'স্ট্রিং জোড়া দিয়ে কোনো SQL বানানো হয়নি'),
        hint: b('Never put user input into SQL with f-strings, + or .format(); pass it as parameters.', 'f-string, + বা .format() দিয়ে কখনো ব্যবহারকারীর ইনপুট SQL-এ বসাবে না; প্যারামিটার হিসেবে দাও।') },
      { id: 'concurrency', rubric: 'concurrency', file: 'concurrency.md', test: { all: [r`FOR\s+UPDATE`, r`lost[\s-]update`] },
        label: b('Concurrency write-up covers lost update and FOR UPDATE', 'কনকারেন্সির লেখায় lost update আর FOR UPDATE আছে'),
        hint: b('Show experiment A (lost update) and B (with FOR UPDATE) step by step.', 'পরীক্ষা A (lost update) আর B (FOR UPDATE-সহ) ধাপে ধাপে দেখাও।') },
      { id: 'screenshot', rubric: 'app-ui', test: { images: 1 },
        label: b('App screenshot uploaded', 'অ্যাপের স্ক্রিনশট আপলোড হয়েছে'),
        hint: b('Upload a screenshot of a transfer and one friendly error.', 'একটা ট্রান্সফার আর একটা সহজবোধ্য এররের স্ক্রিনশট আপলোড করো।') },
    ],
    tools: b('MySQL 8 with MySQL Workbench and two mysql client windows; Python 3.10+ with mysql-connector-python or PyMySQL (pip install), or JDK 17 with the MySQL JDBC driver.', 'MySQL Workbench আর দুটো mysql ক্লায়েন্ট উইন্ডোসহ MySQL 8; mysql-connector-python বা PyMySQL (pip install)-সহ Python 3.10+, অথবা MySQL JDBC ড্রাইভারসহ JDK 17।'),
  },
};

export const DBMS: CourseProject[] = [hall, bookshop, wallet];
