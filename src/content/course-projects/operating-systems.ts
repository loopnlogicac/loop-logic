// Operating Systems: CPU scheduling (simulator with Gantt charts), virtual memory
// (page-replacement simulator), and processes and pipes (a mini shell in C).
// Sample outputs were produced by reference implementations.

import { b, r, type CourseProject } from './types.ts';

const scheduler: CourseProject = {
  id: 'os-cpu-scheduler',
  subject: 'operating-systems',
  level: 'core',
  free: true,
  hours: 8,
  title: b('CPU scheduling simulator with Gantt charts', 'Gantt চার্টসহ সিপিইউ শিডিউলিং সিমুলেটর'),
  summary: b(
    'Simulate FCFS, SJF, SRTF, Round Robin and Priority scheduling on a process table, draw each Gantt chart in the terminal, and compare waiting and turnaround times, with tie rules fixed so answers can be checked exactly.',
    'একটা প্রসেস টেবিলে FCFS, SJF, SRTF, Round Robin আর Priority শিডিউলিং সিমুলেট করো, টার্মিনালে প্রতিটার Gantt চার্ট আঁকো, আর waiting ও turnaround time তুলনা করো; সমতা ভাঙার নিয়ম নির্দিষ্ট, তাই উত্তর হুবহু মেলানো যায়।'),
  scenario: {
    from: b('OS course teacher', 'ওএস কোর্সের শিক্ষক'),
    text: b(
      'Students solve scheduling problems by hand and often disagree on the answer because they break ties differently. I want a simulator the whole class can use to check their working, with the same rules as our lectures and output that looks like what we draw on the board.',
      'স্টুডেন্টরা হাতে শিডিউলিংয়ের অঙ্ক করে, আর প্রায়ই উত্তরে মতের অমিল হয়, কারণ তারা সমতা আলাদাভাবে ভাঙে। আমি এমন একটা সিমুলেটর চাই, যা দিয়ে পুরো ক্লাস নিজেদের হিসাব মিলিয়ে দেখতে পারবে, লেকচারের একই নিয়মে, আর বোর্ডে আমরা যা আঁকি তার মতো আউটপুটে।'),
  },
  topics: [
    { label: b('CPU scheduling algorithms', 'সিপিইউ শিডিউলিং অ্যালগরিদম'), lesson: 'cpu-scheduling' },
    { label: b('Processes and process states', 'প্রসেস আর প্রসেসের অবস্থা') },
    { label: b('Queues', 'কিউ'), track: 'data-structures', topic: 'ds-queue-linked-list' },
    { label: b('Priority queue', 'প্রায়োরিটি কিউ'), track: 'data-structures', topic: 'ds-priority-queue' },
  ],
  deliverable: {
    goal: b(
      'Write `sched` in Python, C, C++ or Java. It reads a process table and an algorithm name, simulates time step by step, prints a Gantt chart and per-process waiting and turnaround times, and with `--all` prints a comparison table. Output must match the examples.',
      'Python, C, C++ বা Java-তে `sched` লেখো। এটা একটা প্রসেস টেবিল আর অ্যালগরিদমের নাম পড়ে, ধাপে ধাপে সময় সিমুলেট করে, একটা Gantt চার্ট আর প্রতিটা প্রসেসের waiting ও turnaround time প্রিন্ট করে, আর `--all` দিলে একটা তুলনার টেবিল দেয়। আউটপুট উদাহরণের সঙ্গে মিলতে হবে।'),
    requirements: [
      b('Input processes.csv: `pid,arrival,burst,priority` (smaller priority number = more important). Algorithms: fcfs, sjf (non-preemptive), srtf, rr (with `--quantum`), priority (non-preemptive).', 'ইনপুট processes.csv: `pid,arrival,burst,priority` (ছোট priority নম্বর = বেশি গুরুত্বপূর্ণ)। অ্যালগরিদম: fcfs, sjf (non-preemptive), srtf, rr (`--quantum`-সহ), priority (non-preemptive)।'),
      b('Ties: equal key → earlier arrival → smaller pid. SRTF compares remaining time at every time unit. Round Robin: a process arriving at time t joins the queue before the process whose quantum ends at t is put back.', 'সমতা: key সমান → আগে আসা → ছোট pid। SRTF প্রতিটা সময় এককে বাকি সময় তুলনা করে। Round Robin: t সময়ে আসা প্রসেস, t-তে যার quantum শেষ হলো তাকে আবার কিউতে রাখার আগেই কিউতে ঢোকে।'),
      b('If no process is ready, the CPU is idle (shown as `idle` in the chart). Adjacent slices of the same process are merged in the chart.', 'কোনো প্রসেস তৈরি না থাকলে সিপিইউ বসে থাকে (চার্টে `idle`)। একই প্রসেসের পাশাপাশি অংশ চার্টে জোড়া লাগানো হয়।'),
      b('Waiting = finish − arrival − burst; turnaround = finish − arrival. Print each process and the averages to 2 decimals.', 'Waiting = finish − arrival − burst; turnaround = finish − arrival। প্রতিটা প্রসেস আর গড় ২ দশমিক পর্যন্ত প্রিন্ট করো।'),
      b('`--all` runs every algorithm (rr with quantum 2) and prints a table of average waiting time, average turnaround and the number of context switches, then names the best for waiting time.', '`--all` সব অ্যালগরিদম চালায় (rr quantum ২ দিয়ে), আর গড় waiting time, গড় turnaround আর context switch-এর সংখ্যার একটা টেবিল প্রিন্ট করে, তারপর waiting time-এ সেরাটার নাম বলে।'),
      b('Bad input (negative burst, duplicate pid, missing column) gives a message with the line number. report.md compares the algorithms and explains starvation and the effect of the quantum (try 1, 2, 4, 8).', 'ভুল ইনপুট (ঋণাত্মক burst, একই pid দুবার, কলাম নেই) লাইন নম্বরসহ মেসেজ দেয়। report.md অ্যালগরিদমগুলো তুলনা করে, আর starvation আর quantum-এর প্রভাব (১, ২, ৪, ৮ চেষ্টা করো) ব্যাখ্যা করে।'),
    ],
    examples: [
      { title: b('Gantt charts for processes.csv (in the starter)', 'processes.csv-এর Gantt চার্ট (স্টার্টারে আছে)'), text: `FCFS      |P1 0-7 |P2 7-11 |P3 11-12 |P4 12-16 |P5 16-19|   avg waiting 5.80  avg turnaround 9.60
SJF       |P1 0-7 |P3 7-8 |P5 8-11 |P2 11-15 |P4 15-19|     avg waiting 4.80  avg turnaround 8.60
SRTF      |P1 0-2 |P2 2-4 |P3 4-5 |P2 5-7 |P5 7-10 |P4 10-14 |P1 14-19|   avg waiting 3.80  avg turnaround 7.60
RR q=2    |P1 0-2 |P2 2-4 |P1 4-6 |P3 6-7 |P2 7-9 |P4 9-11 |P5 11-13 |P1 13-15 |P4 15-17 |P5 17-18 |P1 18-19|   avg waiting 6.80  avg turnaround 10.60
Priority  |P1 0-7 |P2 7-11 |P4 11-15 |P3 15-16 |P5 16-19|   avg waiting 6.40  avg turnaround 10.20` },
      { title: b('Per-process detail (SRTF)', 'প্রতিটা প্রসেসের বিস্তারিত (SRTF)'), text: `pid  arrival  burst  finish  waiting  turnaround
P1   0        7      19      12       19
P2   2        4      7       1        5
P3   4        1      5       0        1
P4   5        4      14      5        9
P5   6        3      10      1        4
average                      3.80     7.60` },
    ],
    starter: [
      { name: 'processes.csv', lang: 'csv', code: `pid,arrival,burst,priority
P1,0,7,3
P2,2,4,1
P3,4,1,4
P4,5,4,2
P5,6,3,5
` },
    ],
    files: [
      { name: 'sched.*', required: true, what: b('The simulator (more files are fine).', 'সিমুলেটর (আরও ফাইল থাকলেও চলবে)।') },
      { name: 'output.txt', required: true, what: b('Every algorithm on processes.csv with detail tables, --all, and one input of your own with an idle gap.', 'processes.csv-এ প্রতিটা অ্যালগরিদম বিস্তারিত টেবিলসহ, --all, আর বসে থাকার ফাঁকসহ তোমার নিজের একটা ইনপুট।') },
      { name: 'report.md', required: true, what: b('Comparison, starvation, and the quantum experiment with a small table.', 'তুলনা, starvation, আর একটা ছোট টেবিলসহ quantum-এর পরীক্ষা।') },
      { name: 'screenshot*', required: false, what: b('Optional: a coloured Gantt chart in the terminal or a matplotlib timeline.', 'ঐচ্ছিক: টার্মিনালে রঙিন Gantt চার্ট বা একটা matplotlib টাইমলাইন।') },
    ],
    ui: [
      b('The Gantt chart reads left to right like the board version; long charts wrap at 100 characters without breaking a slice.', 'Gantt চার্ট বোর্ডের মতো বাঁ থেকে ডানে পড়া যায়; লম্বা চার্ট কোনো অংশ না ভেঙে ১০০ অক্ষরে পরের লাইনে যায়।'),
      b('Detail tables are aligned with a header and an average row.', 'বিস্তারিত টেবিল হেডার আর গড়ের সারিসহ সোজা।'),
      b('`--help` lists algorithms and options with an example.', '`--help` উদাহরণসহ অ্যালগরিদম আর অপশনের তালিকা দেয়।'),
    ],
    selfTest: [
      b('Match all five charts and averages above.', 'ওপরের পাঁচটা চার্ট আর গড় মেলাও।'),
      b('Solve one textbook problem by hand and compare.', 'বইয়ের একটা অঙ্ক হাতে করে মিলিয়ে দেখো।'),
      b('Try processes that all arrive at time 0, and one arriving after the CPU went idle.', 'সব প্রসেস ০ সময়ে আসে এমন ইনপুট, আর সিপিইউ বসে যাওয়ার পর আসা একটা প্রসেস দিয়ে চেষ্টা করো।'),
    ],
    stretch: [
      b('Preemptive priority with ageing to prevent starvation.', 'starvation আটকাতে ageing-সহ preemptive priority।'),
      b('A multilevel feedback queue with two levels.', 'দুই স্তরের একটা multilevel feedback queue।'),
    ],
    rubric: [
      { id: 'correct', area: 'result', weight: 35, title: b('Correct schedules', 'সঠিক শিডিউল'),
        look: 'All five charts and averages match the examples (tie rules, SRTF preemption, RR arrival-before-requeue rule, merged slices, idle handling); detail table matches.' },
      { id: 'compare', area: 'result', weight: 15, title: b('Comparison', 'তুলনা'),
        look: '--all table with context switches and best algorithm; quantum experiment done.' },
      { id: 'ui', area: 'ui', weight: 15, title: b('Charts and tables', 'চার্ট আর টেবিল'),
        look: 'Readable Gantt (wrapping), aligned tables, helpful errors and help text.' },
      { id: 'code', area: 'code', weight: 20, title: b('Simulator design', 'সিমুলেটরের ডিজাইন'),
        look: 'One time-driven loop or event structure shared by algorithms, ready queue as a proper queue/heap, no copy-paste per algorithm.' },
      { id: 'docs', area: 'docs', weight: 15, title: b('Report', 'রিপোর্ট'),
        look: 'Correct explanation of trade-offs (SJF optimal waiting but needs burst knowledge, starvation, RR response time vs overhead) supported by the outputs.' },
    ],
    checks: [
      { id: 'program', rubric: 'correct', file: 'sched.*', test: { file: true },
        label: b('Simulator uploaded', 'সিমুলেটর আপলোড হয়েছে'),
        hint: b('Upload sched.py, sched.c, sched.cpp or Sched.java.', 'sched.py, sched.c, sched.cpp বা Sched.java আপলোড করো।') },
      { id: 'srtf', rubric: 'correct', file: 'output.txt', test: { re: r`\|P1 0-2 \|P2 2-4 \|P3 4-5 \|P2 5-7 \|P5 7-10 \|P4 10-14 \|P1 14-19\|` },
        label: b('SRTF chart matches', 'SRTF চার্ট মেলে'),
        hint: b('Re-check remaining times every time unit; ties go to the earlier arrival.', 'প্রতিটা সময় এককে বাকি সময় আবার দেখো; সমান হলে আগে আসাজন।') },
      { id: 'rr', rubric: 'correct', file: 'output.txt', test: { re: r`\|P1 0-2 \|P2 2-4 \|P1 4-6 \|P3 6-7 \|P2 7-9 \|P4 9-11 \|P5 11-13 \|P1 13-15 \|P4 15-17 \|P5 17-18 \|P1 18-19\|` },
        label: b('Round Robin chart matches', 'Round Robin চার্ট মেলে'),
        hint: b('New arrivals join the queue before the preempted process goes back.', 'নতুন আসা প্রসেস, preempt হওয়া প্রসেস ফেরত যাওয়ার আগে কিউতে ঢোকে।') },
      { id: 'averages', rubric: 'correct', file: 'output.txt', test: { all: [r`avg waiting 5\.80`, r`avg waiting 4\.80`, r`avg waiting 3\.80`, r`avg waiting 6\.80`, r`avg waiting 6\.40`] },
        label: b('All five average waiting times match', 'পাঁচটা গড় waiting time-ই মেলে'),
        hint: b('Waiting = finish − arrival − burst.', 'অপেক্ষার সময় = finish − arrival − burst।') },
      { id: 'report', rubric: 'docs', file: 'report.md', test: { all: [r`starvation`, r`quantum`] },
        label: b('Report covers starvation and the quantum', 'রিপোর্টে starvation আর quantum আছে'),
        hint: b('Discuss starvation and show the quantum experiment.', 'starvation নিয়ে আলোচনা করো আর quantum-এর পরীক্ষা দেখাও।') },
    ],
    tools: b('Python 3.10+, GCC/G++ or JDK 17 (OnlineGDB works).', 'Python 3.10+, GCC/G++ বা JDK 17 (OnlineGDB-তেও চলবে)।'),
  },
};

const pages: CourseProject = {
  id: 'os-page-replacement',
  subject: 'operating-systems',
  level: 'intermediate',
  free: false,
  hours: 10,
  title: b('Virtual memory: page-replacement simulator', 'ভার্চুয়াল মেমরি: পেজ রিপ্লেসমেন্ট সিমুলেটর'),
  summary: b(
    'Simulate FIFO, LRU, Optimal and Clock page replacement frame by frame, count page faults, demonstrate Belady’s anomaly, and measure how locality in real-looking reference strings changes the results.',
    'FIFO, LRU, Optimal আর Clock পেজ রিপ্লেসমেন্ট ফ্রেম ধরে ধরে সিমুলেট করো, page fault গোনো, Belady-র অসংগতি দেখাও, আর বাস্তবের মতো reference string-এ locality কীভাবে ফলাফল বদলায় তা মাপো।'),
  scenario: {
    from: b('Embedded systems lead (fictional)', 'এমবেডেড সিস্টেম লিড (কাল্পনিক)'),
    text: b(
      'Our device has very little RAM and swaps pages to slow flash memory. Before choosing a replacement policy for the firmware, I want a simulator that shows each policy step by step and tells us how many faults we would get on traces like ours.',
      'আমাদের ডিভাইসে খুব কম RAM, আর পেজগুলো ধীর ফ্ল্যাশ মেমরিতে swap হয়। ফার্মওয়্যারের জন্য একটা রিপ্লেসমেন্ট নীতি বাছার আগে আমি এমন একটা সিমুলেটর চাই, যা প্রতিটা নীতি ধাপে ধাপে দেখায়, আর আমাদের মতো trace-এ কয়টা fault হবে বলে।'),
  },
  topics: [
    { label: b('Virtual memory and paging', 'ভার্চুয়াল মেমরি আর পেজিং') },
    { label: b('Page-replacement algorithms', 'পেজ রিপ্লেসমেন্ট অ্যালগরিদম') },
    { label: b('Queues', 'কিউ'), track: 'data-structures', topic: 'ds-queue-linked-list' },
    { label: b('Hash tables', 'হ্যাশ টেবিল'), track: 'data-structures', topic: 'ds-hashing-intro' },
  ],
  deliverable: {
    goal: b(
      'Write `pager` in Python, C, C++ or Java: given a reference string and a number of frames, it simulates FIFO, LRU, Optimal and Clock, prints a frame-by-frame table with `--trace`, and prints fault counts that match the expected results. Then run the experiments below.',
      'Python, C, C++ বা Java-তে `pager` লেখো: একটা reference string আর ফ্রেমের সংখ্যা দিলে এটা FIFO, LRU, Optimal আর Clock সিমুলেট করে, `--trace` দিলে ফ্রেম ধরে টেবিল দেখায়, আর প্রত্যাশিত ফলাফলের সঙ্গে মেলে এমন fault-এর সংখ্যা প্রিন্ট করে। তারপর নিচের পরীক্ষাগুলো চালাও।'),
    requirements: [
      b('Usage: `pager --frames 3 7 0 1 2 0 3 …` or `--file refs.txt`. All frames start empty; loading into an empty frame counts as a fault.', 'ব্যবহার: `pager --frames 3 7 0 1 2 0 3 …` বা `--file refs.txt`। সব ফ্রেম খালি দিয়ে শুরু; খালি ফ্রেমে লোড করাও fault হিসেবে গোনা হয়।'),
      b('Rules: FIFO evicts the page loaded earliest. LRU evicts the page used least recently. Optimal evicts the page used farthest in the future (never used again counts as farthest; ties → the page in the lowest frame). Clock keeps a use bit per frame and a hand: on a hit set the bit; on a fault, move the hand clearing bits until a frame with bit 0 (or an empty frame) is found, load there, set its bit, and advance the hand.', 'নিয়ম: FIFO সবচেয়ে আগে লোড হওয়া পেজ সরায়। LRU সবচেয়ে আগে ব্যবহার হওয়া পেজ সরায়। Optimal সেই পেজ সরায় যা ভবিষ্যতে সবচেয়ে দেরিতে ব্যবহার হবে (আর কখনো ব্যবহার না হলে সবচেয়ে দেরি ধরা হয়; সমান হলে → সবচেয়ে ছোট ফ্রেমের পেজ)। Clock প্রতি ফ্রেমে একটা use bit আর একটা হাত রাখে: hit হলে bit সেট; fault হলে bit মুছতে মুছতে হাত এগোয় যতক্ষণ না bit 0 (বা খালি) ফ্রেম পাওয়া যায়, সেখানে লোড, bit সেট, তারপর হাত এগোয়।'),
      b('`--trace` prints one column per reference: the page, each frame’s content (or `-`), and `F` under faults, as in the example.', '`--trace` প্রতিটা reference-এর জন্য একটা কলাম প্রিন্ট করে: পেজটা, প্রতিটা ফ্রেমের বিষয়বস্তু (বা `-`), আর fault-এর নিচে `F`, উদাহরণের মতো।'),
      b('Summary: faults and fault rate for each algorithm.', 'সারাংশ: প্রতিটা অ্যালগরিদমের fault আর fault-এর হার।'),
      b('Belady’s anomaly: show FIFO on 1 2 3 4 1 2 5 1 2 3 4 5 with 3 and 4 frames (9 vs 10 faults), and show LRU does not have it on the same string.', 'Belady-র অসংগতি: 1 2 3 4 1 2 5 1 2 3 4 5-এ ৩ আর ৪ ফ্রেমে FIFO দেখাও (৯ বনাম ১০ fault), আর দেখাও একই string-এ LRU-তে এটা হয় না।'),
      b('Locality experiment: generate 10,000 references with locality (90% of references within a working set of 5 pages that shifts every 500 references, pages 0–49) and 10,000 uniformly random ones; plot faults against frames (1–20) for all four algorithms and explain the curves in report.md.', 'Locality-র পরীক্ষা: locality-সহ ১০,০০০ reference বানাও (৯০% reference ৫ পেজের একটা working set-এর মধ্যে, যা প্রতি ৫০০ reference-এ সরে যায়, পেজ ০–৪৯), আর ১০,০০০টা সম্পূর্ণ র‍্যান্ডম; চারটা অ্যালগরিদমের জন্য ফ্রেম (১–২০) বনাম fault প্লট করো, আর report.md-তে কার্ভগুলো ব্যাখ্যা করো।'),
    ],
    examples: [
      { title: b('The classic string, 3 and 4 frames: exact fault counts', 'ক্লাসিক string, ৩ আর ৪ ফ্রেম: হুবহু fault-এর সংখ্যা'), text: `refs: 7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1
frames 3: FIFO 15  LRU 12  OPT 9  CLOCK 14
frames 4: FIFO 10  LRU 8   OPT 8  CLOCK 9
Belady (FIFO on 1 2 3 4 1 2 5 1 2 3 4 5): 3 frames 9 faults, 4 frames 10 faults` },
      { title: b('--trace layout (FIFO, 3 frames, first 8 references)', '--trace বিন্যাস (FIFO, ৩ ফ্রেম, প্রথম ৮টা reference)'), text: `ref     7  0  1  2  0  3  0  4
frame1  7  7  7  2  2  2  2  4
frame2  -  0  0  0  0  3  3  3
frame3  -  -  1  1  1  1  0  0
fault   F  F  F  F     F  F  F` },
    ],
    starter: [],
    files: [
      { name: 'pager.*', required: true, what: b('The simulator (more files are fine).', 'সিমুলেটর (আরও ফাইল থাকলেও চলবে)।') },
      { name: 'output.txt', required: true, what: b('Summaries for the classic string at 3 and 4 frames, one full --trace per algorithm, and the Belady runs.', 'ক্লাসিক string-এর ৩ আর ৪ ফ্রেমের সারাংশ, প্রতিটা অ্যালগরিদমের একটা পুরো --trace, আর Belady-র রান।') },
      { name: 'report.md', required: true, what: b('Locality experiment, chart discussion and a recommendation.', 'Locality-র পরীক্ষা, চার্টের আলোচনা আর একটা সুপারিশ।') },
      { name: '*.png', required: true, what: b('Faults against frames for the two traces.', 'দুটো trace-এর জন্য ফ্রেম বনাম fault।') },
    ],
    ui: [
      b('Trace columns stay aligned for two-digit page numbers.', 'দুই অঙ্কের পেজ নম্বরেও trace-এর কলাম সোজা থাকে।'),
      b('Wide traces wrap in blocks of 20 references with the reference index shown.', 'চওড়া trace ২০টা reference-এর ব্লকে পরের লাইনে যায়, reference-এর index দেখিয়ে।'),
      b('The chart uses different line styles per algorithm and labels axes (frames, page faults).', 'চার্টে প্রতিটা অ্যালগরিদমের আলাদা লাইনের ধরন, আর অক্ষের নাম (frames, page faults)।'),
    ],
    selfTest: [
      b('Match the four counts at 3 and 4 frames.', '৩ আর ৪ ফ্রেমে চারটা গণনা মেলাও।'),
      b('Check that Optimal never has more faults than the others.', 'দেখো Optimal-এর fault কখনো অন্যদের চেয়ে বেশি হয় না।'),
      b('With frames ≥ number of distinct pages, faults must equal the number of distinct pages for every algorithm.', 'ফ্রেম ≥ আলাদা পেজের সংখ্যা হলে, প্রতিটা অ্যালগরিদমে fault আলাদা পেজের সংখ্যার সমান হবে।'),
    ],
    stretch: [
      b('Second-chance with a dirty bit (enhanced clock) and a write-back count.', 'dirty bit-সহ second-chance (enhanced clock) আর write-back-এর গণনা।'),
      b('A TLB in front of the page table with hit-rate statistics.', 'হিট-রেটের পরিসংখ্যানসহ page table-এর সামনে একটা TLB।'),
    ],
    rubric: [
      { id: 'correct', area: 'result', weight: 35, title: b('Correct simulation', 'সঠিক সিমুলেশন'),
        look: 'Counts match (3 frames 15/12/9/14, 4 frames 10/8/8/9), Belady 9 vs 10 with LRU not anomalous, traces consistent with the rules including Clock hand behaviour and OPT ties.' },
      { id: 'experiment', area: 'result', weight: 20, title: b('Locality experiment', 'Locality-র পরীক্ষা'),
        look: 'Generator as specified, both traces, faults vs frames 1–20 for all algorithms, correct interpretation (knee at working-set size, random trace near-linear).' },
      { id: 'ui', area: 'ui', weight: 15, title: b('Trace and chart', 'Trace আর চার্ট'),
        look: 'Aligned, wrapped traces; readable chart with styles and labels; judge PNGs if visible.' },
      { id: 'code', area: 'code', weight: 15, title: b('Code quality', 'কোডের মান'),
        look: 'Common interface per policy, efficient LRU (ordered dict or timestamps), OPT next-use lookup, no duplicated loops.' },
      { id: 'docs', area: 'docs', weight: 15, title: b('Report', 'রিপোর্ট'),
        look: 'Explains Belady, stack algorithms, why Clock approximates LRU cheaply, and recommends a policy for the device.' },
    ],
    checks: [
      { id: 'program', rubric: 'correct', file: 'pager.*', test: { file: true },
        label: b('Simulator uploaded', 'সিমুলেটর আপলোড হয়েছে'),
        hint: b('Upload pager.py, pager.c, pager.cpp or Pager.java.', 'pager.py, pager.c, pager.cpp বা Pager.java আপলোড করো।') },
      { id: 'counts3', rubric: 'correct', file: 'output.txt', test: { re: r`FIFO\s+15\s+LRU\s+12\s+OPT\s+9\s+CLOCK\s+14` },
        label: b('Fault counts at 3 frames match', '৩ ফ্রেমে fault-এর সংখ্যা মেলে'),
        hint: b('Check OPT ties and the Clock hand rules.', 'OPT-এর সমতা আর Clock হাতের নিয়ম দেখো।') },
      { id: 'counts4', rubric: 'correct', file: 'output.txt', test: { re: r`FIFO\s+10\s+LRU\s+8\s+OPT\s+8\s+CLOCK\s+9` },
        label: b('Fault counts at 4 frames match', '৪ ফ্রেমে fault-এর সংখ্যা মেলে'),
        hint: b('Run with --frames 4 and compare.', '--frames 4 দিয়ে চালিয়ে মিলিয়ে দেখো।') },
      { id: 'belady', rubric: 'correct', file: 'output.txt', test: { all: [r`9 faults`, r`10 faults`] },
        label: b('Belady’s anomaly shown', 'Belady-র অসংগতি দেখানো হয়েছে'),
        hint: b('FIFO on 1 2 3 4 1 2 5 1 2 3 4 5 with 3 and 4 frames.', '৩ আর ৪ ফ্রেমে 1 2 3 4 1 2 5 1 2 3 4 5-এ FIFO।') },
      { id: 'chart', rubric: 'ui', test: { images: 1 },
        label: b('Chart uploaded', 'চার্ট আপলোড হয়েছে'),
        hint: b('Upload the faults-against-frames chart.', 'ফ্রেম বনাম fault-এর চার্ট আপলোড করো।') },
      { id: 'report', rubric: 'docs', file: 'report.md', test: { all: [r`Belady`, r`locality|working set`] },
        label: b('Report covers Belady and locality', 'রিপোর্টে Belady আর locality আছে'),
        hint: b('Explain the anomaly and the working-set effect.', 'অসংগতি আর working set-এর প্রভাব ব্যাখ্যা করো।') },
    ],
    tools: b('Python 3.10+ with matplotlib, or C/C++/Java plus any plotting tool.', 'matplotlib-সহ Python 3.10+, অথবা যেকোনো প্লটিং টুলসহ C/C++/Java।'),
  },
};

const shell: CourseProject = {
  id: 'os-mini-shell',
  subject: 'operating-systems',
  level: 'advanced',
  free: false,
  hours: 16,
  title: b('lsh: a Unix shell in C with pipes and redirection', 'lsh: পাইপ আর রিডাইরেকশনসহ সি-তে একটা ইউনিক্স শেল'),
  summary: b(
    'Write a small shell with fork, execvp and waitpid: built-in commands, pipelines of any length, input and output redirection, background jobs, signal handling and history, without ever calling system().',
    'fork, execvp আর waitpid দিয়ে একটা ছোট শেল লেখো: built-in কমান্ড, যেকোনো দৈর্ঘ্যের pipeline, ইনপুট আর আউটপুট রিডাইরেকশন, background job, signal সামলানো আর history, কখনো system() কল না করে।'),
  scenario: {
    from: b('Systems programming lab instructor', 'সিস্টেম প্রোগ্রামিং ল্যাবের ইনস্ট্রাক্টর'),
    text: b(
      'You have used bash every day; now build one. A shell is the clearest way to see processes, file descriptors and signals working together. Ours must behave like bash for the features in the brief, survive Ctrl-C, and never leave zombie processes behind.',
      'প্রতিদিন bash ব্যবহার করেছ; এবার একটা বানাও। প্রসেস, file descriptor আর signal একসঙ্গে কীভাবে কাজ করে, তা দেখার সবচেয়ে পরিষ্কার উপায় একটা শেল। আমাদেরটা ব্রিফের ফিচারগুলোর জন্য bash-এর মতো আচরণ করবে, Ctrl-C-তেও টিকে থাকবে, আর কখনো zombie প্রসেস রেখে যাবে না।'),
  },
  topics: [
    { label: b('Processes: fork, exec and wait', 'প্রসেস: fork, exec আর wait') },
    { label: b('File descriptors, pipes and dup2', 'File descriptor, পাইপ আর dup2') },
    { label: b('Signals', 'সিগন্যাল') },
    { label: b('Strings and parsing in C', 'সি-তে স্ট্রিং আর পার্সিং'), track: 'c', topic: 'c-string-functions' },
    { label: b('Dynamic memory', 'ডায়নামিক মেমরি'), track: 'c', topic: 'c-dynamic-memory-intro' },
  ],
  deliverable: {
    goal: b(
      'Write lsh in C for Linux (or WSL/macOS): a read–parse–execute loop with the features below. Use fork/execvp/waitpid/pipe/dup2/sigaction directly; system() and popen() are not allowed. Show each feature in a recorded session.',
      'Linux-এর (বা WSL/macOS) জন্য সি-তে lsh লেখো: নিচের ফিচারসহ একটা read–parse–execute লুপ। সরাসরি fork/execvp/waitpid/pipe/dup2/sigaction ব্যবহার করো; system() আর popen() চলবে না। প্রতিটা ফিচার একটা রেকর্ড করা সেশনে দেখাও।'),
    requirements: [
      b('Prompt `lsh:<current directory>$ `. Parse words separated by spaces, with "double quotes" keeping spaces. Lines of any length (getline).', 'প্রম্পট `lsh:<current directory>$ `। স্পেস দিয়ে আলাদা শব্দ পার্স করো, "double quotes" স্পেস ধরে রাখে। যেকোনো দৈর্ঘ্যের লাইন (getline)।'),
      b('Built-ins (run in the shell process): `cd [dir]` (no argument → $HOME; errors via perror), `exit [code]`, `history` (last 20 numbered commands), `!n` to rerun command n.', 'Built-in (শেল প্রসেসেই চলে): `cd [dir]` (আর্গুমেন্ট না দিলে → $HOME; এরর perror দিয়ে), `exit [code]`, `history` (নম্বরসহ শেষ ২০টা কমান্ড), `!n` দিয়ে n নম্বর কমান্ড আবার চালানো।'),
      b('External commands: fork, execvp in the child, waitpid in the parent. An unknown command prints `lsh: foo: command not found` and the child exits with 127.', 'বাইরের কমান্ড: fork, child-এ execvp, parent-এ waitpid। অজানা কমান্ড প্রিন্ট করে `lsh: foo: command not found`, আর child 127 দিয়ে বের হয়।'),
      b('Redirection: `< file`, `> file` (truncate, mode 0644) and `>> file` (append) with open + dup2, combinable with pipes (`sort < in.txt | uniq > out.txt`).', 'রিডাইরেকশন: open + dup2 দিয়ে `< file`, `> file` (truncate, mode 0644) আর `>> file` (append), pipe-এর সঙ্গে মেলানো যায় (`sort < in.txt | uniq > out.txt`)।'),
      b('Pipelines of any length (`cat log.txt | grep ERROR | sort | uniq -c | sort -rn`): one pipe per `|`, every unused descriptor closed in every process, the shell waits for all stages.', 'যেকোনো দৈর্ঘ্যের pipeline (`cat log.txt | grep ERROR | sort | uniq -c | sort -rn`): প্রতি `|`-এ একটা pipe, প্রতিটা প্রসেসে প্রতিটা অব্যবহৃত descriptor বন্ধ, শেল সব ধাপের জন্য অপেক্ষা করে।'),
      b('Background jobs: a trailing `&` prints `[job] pid` and returns to the prompt; finished background jobs are reaped (SIGCHLD or waitpid with WNOHANG before each prompt) and reported as `[job] Done  command`. No zombies.', 'Background job: শেষে `&` দিলে `[job] pid` প্রিন্ট করে প্রম্পটে ফেরে; শেষ হওয়া background job reap করা হয় (SIGCHLD, বা প্রতিটা প্রম্পটের আগে WNOHANG-সহ waitpid), আর `[job] Done  command` হিসেবে জানানো হয়। কোনো zombie না।'),
      b('Signals: Ctrl-C interrupts the running foreground command but not the shell (the shell ignores SIGINT; children restore the default). Ctrl-D at an empty prompt exits cleanly.', 'Signal: Ctrl-C চলমান foreground কমান্ডকে থামায়, শেলকে না (শেল SIGINT উপেক্ষা করে; child ডিফল্টে ফেরত যায়)। খালি প্রম্পটে Ctrl-D ঠিকঠাক বের করে দেয়।'),
      b('Syntax errors are reported, not executed: `lsh: syntax error near |` for `ls |` or `| wc`, and a missing file after `<` or `>`.', 'সিনট্যাক্স এরর জানানো হয়, চালানো হয় না: `ls |` বা `| wc`-এর জন্য `lsh: syntax error near |`, আর `<` বা `>`-এর পর ফাইল না থাকলে।'),
      b('Build with `gcc -Wall -Wextra -std=c11 -o lsh *.c` without warnings; run under Valgrind with no leaks in the shell process.', '`gcc -Wall -Wextra -std=c11 -o lsh *.c` দিয়ে কোনো warning ছাড়া বিল্ড করো; Valgrind দিয়ে চালালে শেল প্রসেসে কোনো লিক থাকবে না।'),
    ],
    examples: [
      { title: b('A session that must work like this', 'যে সেশনটা এভাবেই কাজ করতে হবে'), text: `lsh:/home/rafi$ cd projects
lsh:/home/rafi/projects$ printf "b\na\nb\nc\n" > letters.txt
lsh:/home/rafi/projects$ sort < letters.txt | uniq -c | sort -rn
      2 b
      1 c
      1 a
lsh:/home/rafi/projects$ echo "two words" >> letters.txt
lsh:/home/rafi/projects$ sleep 2 &
[1] 4821
lsh:/home/rafi/projects$ nosuchcmd
lsh: nosuchcmd: command not found
lsh:/home/rafi/projects$ ls |
lsh: syntax error near |
lsh:/home/rafi/projects$
[1] Done  sleep 2
lsh:/home/rafi/projects$ history
    1  cd projects
    2  printf "b\na\nb\nc\n" > letters.txt
    3  sort < letters.txt | uniq -c | sort -rn
    4  echo "two words" >> letters.txt
    5  sleep 2 &
    6  nosuchcmd
    7  ls |
    8  history
lsh:/home/rafi/projects$ exit` },
    ],
    starter: [],
    files: [
      { name: '*.c', required: true, what: b('Source files (lsh.c or several files plus headers).', 'সোর্স ফাইল (lsh.c, বা কয়েকটা ফাইল আর হেডার)।') },
      { name: 'session.txt', required: true, what: b('A recorded session (`script session.txt`) showing every feature, including Ctrl-C during `sleep 30` and a check with `ps` that no zombies remain.', 'একটা রেকর্ড করা সেশন (`script session.txt`), যাতে প্রতিটা ফিচার আছে, `sleep 30` চলার সময় Ctrl-C আর `ps` দিয়ে কোনো zombie নেই তার যাচাইসহ।') },
      { name: 'valgrind.txt', required: true, what: b('Valgrind output for a session with pipes and redirection.', 'পাইপ আর রিডাইরেকশনসহ একটা সেশনের Valgrind আউটপুট।') },
      { name: 'README.md', required: true, what: b('Build and run, the parser design, a diagram of descriptors for a 3-stage pipeline, and known limitations.', 'বিল্ড আর রান, পার্সারের ডিজাইন, ৩ ধাপের pipeline-এর descriptor-এর একটা ডায়াগ্রাম, আর জানা সীমাবদ্ধতা।') },
    ],
    ui: [
      b('The prompt shows the current directory (with $HOME shortened to ~ as a bonus).', 'প্রম্পটে চলতি ডিরেক্টরি দেখায় (বাড়তি হিসেবে $HOME ছোট করে ~)।'),
      b('Error messages follow bash style: `lsh: name: reason`.', 'এরর মেসেজ bash-এর ধাঁচে: `lsh: name: reason`।'),
      b('Background job notices never appear in the middle of a command’s output; they are printed before the next prompt.', 'Background job-এর নোটিশ কখনো কোনো কমান্ডের আউটপুটের মাঝখানে আসে না; পরের প্রম্পটের আগে প্রিন্ট হয়।'),
    ],
    selfTest: [
      b('Compare each example command’s output with bash.', 'প্রতিটা উদাহরণ কমান্ডের আউটপুট bash-এর সঙ্গে তুলনা করো।'),
      b('Run `yes | head -3`: it must finish (all pipe ends closed).', '`yes | head -3` চালাও: এটা শেষ হতে হবে (পাইপের সব প্রান্ত বন্ধ)।'),
      b('Start three background jobs and check `ps -o pid,stat,cmd` shows no `Z` after they finish.', 'তিনটা background job চালু করো, আর শেষ হওয়ার পর `ps -o pid,stat,cmd`-এ কোনো `Z` আছে কি না দেখো।'),
    ],
    stretch: [
      b('Job control: `jobs`, `fg %n`, `bg %n` and Ctrl-Z with process groups.', 'Job control: process group দিয়ে `jobs`, `fg %n`, `bg %n` আর Ctrl-Z।'),
      b('Environment variables: `export NAME=value` and `$NAME` expansion.', 'Environment variable: `export NAME=value` আর `$NAME` বিস্তার।'),
    ],
    rubric: [
      { id: 'exec', area: 'result', weight: 25, title: b('Commands, pipes and redirection', 'কমান্ড, পাইপ আর রিডাইরেকশন'),
        look: 'External commands via fork/execvp/waitpid, any-length pipelines with all unused fds closed (yes | head terminates), <, >, >> with correct modes, combinations; output matches bash in session.txt.' },
      { id: 'jobs', area: 'result', weight: 20, title: b('Built-ins, jobs and signals', 'Built-in, job আর signal'),
        look: 'cd/exit/history/!n correct in the shell process; background jobs reaped with Done messages and no zombies; SIGINT ignored by shell and default in children; Ctrl-D exits.' },
      { id: 'robust', area: 'result', weight: 15, title: b('Errors and memory', 'এরর আর মেমরি'),
        look: 'Syntax errors caught before execution, command-not-found with 127, perror for failures, quotes handled, no leaks in valgrind.txt, compiles without warnings.' },
      { id: 'code', area: 'code', weight: 20, title: b('Systems code quality', 'সিস্টেম কোডের মান'),
        look: 'Parser separated from executor, command struct, every syscall return checked, no system()/popen(), clear fd handling.' },
      { id: 'ui', area: 'ui', weight: 10, title: b('Shell experience', 'শেল ব্যবহারের অভিজ্ঞতা'),
        look: 'Informative prompt, bash-style messages, job notices only before prompts.' },
      { id: 'docs', area: 'docs', weight: 10, title: b('README', 'README ফাইল'),
        look: 'Build/run, parser design, correct fd diagram for a 3-stage pipeline, honest limitations.' },
    ],
    checks: [
      { id: 'syscalls', rubric: 'exec', file: '*.c', test: { all: [r`\bfork\s*\(`, r`\bexecvp\s*\(`, r`\bwaitpid\s*\(`, r`\bpipe\s*\(`, r`\bdup2\s*\(`] },
        label: b('Uses fork, execvp, waitpid, pipe and dup2', 'fork, execvp, waitpid, pipe আর dup2 ব্যবহার করে'),
        hint: b('Implement execution with these system calls directly.', 'এই system call-গুলো দিয়ে সরাসরি execution লেখো।') },
      { id: 'no-system', rubric: 'code', file: '*.c', test: { not: r`\bsystem\s*\(|\bpopen\s*\(` },
        label: b('No system() or popen()', 'কোনো system() বা popen() নেই'),
        hint: b('These run another shell; the point is to build your own.', 'এগুলো আরেকটা শেল চালায়; উদ্দেশ্যই হলো নিজেরটা বানানো।') },
      { id: 'signals', rubric: 'jobs', file: '*.c', test: { re: r`sigaction|signal\s*\(\s*SIGINT` },
        label: b('Handles SIGINT', 'SIGINT সামলায়'),
        hint: b('Ignore SIGINT in the shell and restore SIG_DFL in children.', 'শেলে SIGINT উপেক্ষা করো, আর child-এ SIG_DFL ফিরিয়ে আনো।') },
      { id: 'reap', rubric: 'jobs', file: '*.c', test: { re: r`WNOHANG|SIGCHLD` },
        label: b('Reaps background jobs', 'Background job reap করে'),
        hint: b('Call waitpid(-1, &status, WNOHANG) before each prompt or handle SIGCHLD.', 'প্রতিটা প্রম্পটের আগে waitpid(-1, &status, WNOHANG) কল করো, বা SIGCHLD সামলাও।') },
      { id: 'session', rubric: 'exec', file: 'session.txt', test: { all: [r`\|`, r`>>`, r`Done`, r`command not found`] },
        label: b('Session shows pipes, append, jobs and errors', 'সেশনে পাইপ, append, job আর এরর দেখা যায়'),
        hint: b('Record a session covering every feature in the brief.', 'ব্রিফের প্রতিটা ফিচার নিয়ে একটা সেশন রেকর্ড করো।') },
      { id: 'valgrind', rubric: 'robust', file: 'valgrind.txt', test: { re: r`definitely lost:\s*0 bytes|All heap blocks were freed` },
        label: b('Valgrind shows no leaks', 'Valgrind কোনো লিক দেখায় না'),
        hint: b('Free parsed commands and history entries.', 'পার্স করা কমান্ড আর history-র এন্ট্রি free করো।') },
    ],
    tools: b('Linux, WSL on Windows or macOS with GCC/Clang, Valgrind (Linux/WSL) and the `script` command to record sessions.', 'GCC/Clang-সহ Linux, Windows-এ WSL বা macOS, Valgrind (Linux/WSL) আর সেশন রেকর্ড করার জন্য `script` কমান্ড।'),
  },
};

export const OPERATING_SYSTEMS: CourseProject[] = [scheduler, pages, shell];
