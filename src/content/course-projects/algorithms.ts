// Algorithms: sorting with operation counts and benchmarks, graph colouring for an
// exam timetable (greedy DSatur plus exact backtracking), and an LCS-based diff.
// Sample outputs were produced by reference implementations.

import { b, r, type CourseProject } from './types.ts';

const sorting: CourseProject = {
  id: 'algo-sort-lab',
  subject: 'algorithms',
  level: 'core',
  free: true,
  hours: 8,
  title: b('Sorting lab: count, time and explain', 'সর্টিং ল্যাব: গোনো, মাপো আর ব্যাখ্যা করো'),
  summary: b(
    'Implement five sorting algorithms with exact comparison and move counters, check them against fixed expected counts, then benchmark them on random, sorted and reversed data and explain the results with Big-O.',
    'হুবহু তুলনা আর সরানোর কাউন্টারসহ পাঁচটা সর্টিং অ্যালগরিদম লেখো, নির্দিষ্ট প্রত্যাশিত গণনার সঙ্গে মিলিয়ে দেখো, তারপর র‍্যান্ডম, সাজানো আর উল্টো ডেটায় বেঞ্চমার্ক করে Big-O দিয়ে ফলাফল ব্যাখ্যা করো।'),
  scenario: {
    from: b('Data team lead, an e-commerce company (fictional)', 'ডেটা টিম লিড, একটা ই-কমার্স কোম্পানি (কাল্পনিক)'),
    text: b(
      'A junior developer used bubble sort to order 200,000 orders and the nightly report took an hour. Before anyone picks a sort again, I want a short, measured study: which algorithm when, and why, with numbers we can trust.',
      'একজন জুনিয়র ডেভেলপার ২,০০,০০০ অর্ডার সাজাতে bubble sort ব্যবহার করেছিল, আর রাতের রিপোর্টে এক ঘণ্টা লেগেছিল। কেউ আবার কোনো সর্ট বাছার আগে আমি একটা ছোট, মাপা গবেষণা চাই: কোন অ্যালগরিদম কখন আর কেন, এমন সংখ্যাসহ যা বিশ্বাস করা যায়।'),
  },
  topics: [
    { label: b('Bubble, selection and insertion sort', 'Bubble, selection আর insertion sort'), track: 'algorithms', topic: 'algo-insertion-sort' },
    { label: b('Merge sort', 'মার্জ সর্ট'), track: 'algorithms', topic: 'algo-merge-sort' },
    { label: b('Quick sort', 'কুইক সর্ট'), track: 'algorithms', topic: 'algo-quick-sort' },
    { label: b('Asymptotic notation', 'অ্যাসিম্পটোটিক নোটেশন'), track: 'algorithms', topic: 'algo-asymptotic-notation' },
    { label: b('Choosing a sorting algorithm', 'সর্টিং অ্যালগরিদম বাছাই'), track: 'algorithms', topic: 'algo-sorting-comparison' },
  ],
  deliverable: {
    goal: b(
      'In C, C++, Java or Python, implement bubble (with early exit), selection, insertion, merge (top-down) and quick sort (Lomuto partition, last element as pivot), each counting comparisons and moves exactly as defined below. Match the expected counts, then benchmark and write a short report with a chart.',
      'C, C++, Java বা Python-এ bubble (আগেভাগে থামাসহ), selection, insertion, merge (top-down) আর quick sort (Lomuto partition, শেষ উপাদান pivot) লেখো, প্রতিটা নিচের সংজ্ঞামতো হুবহু তুলনা আর সরানো গুনবে। প্রত্যাশিত গণনা মেলাও, তারপর বেঞ্চমার্ক করে একটা চার্টসহ ছোট রিপোর্ট লেখো।'),
    requirements: [
      b('A comparison is one comparison between two array elements. Moves: bubble and selection count swaps (selection swaps only when the minimum is elsewhere); insertion counts shifts (one element moved one place right); merge counts elements written into merged output; quick counts swaps where i ≠ j, plus the final pivot swap when it moves.', 'তুলনা মানে অ্যারের দুটো উপাদানের একটা তুলনা। সরানো: bubble আর selection swap গোনে (selection শুধু তখনই swap করে যখন সর্বনিম্নটা অন্য জায়গায়); insertion shift গোনে (একটা উপাদান এক ঘর ডানে সরানো); merge গোনে মার্জ করা আউটপুটে লেখা উপাদান; quick গোনে i ≠ j হলে swap, আর শেষে pivot সরলে সেই swap-ও।'),
      b('Bubble stops after a pass with no swaps. Insertion stops scanning left at the first element ≤ the key. Merge takes from the left half on ties (stable). Quick partitions with `a[j] <= pivot`.', 'কোনো swap ছাড়া একটা pass হলে bubble থামে। Insertion বাঁ দিকে দেখা থামায় key-এর সমান বা ছোট প্রথম উপাদানে। সমান হলে merge বাঁ অর্ধেক থেকে নেয় (stable)। Quick partition করে `a[j] <= pivot` দিয়ে।'),
      b('`sortlab --check` sorts [29, 10, 14, 37, 13, 5, 41, 22] with each algorithm and prints the counts exactly as in the example.', '`sortlab --check` প্রতিটা অ্যালগরিদম দিয়ে [29, 10, 14, 37, 13, 5, 41, 22] সাজায়, আর উদাহরণের মতো হুবহু গণনা প্রিন্ট করে।'),
      b('`sortlab --bench` times every algorithm on n = 1,000, 10,000 and 100,000 for random (seed 42), already sorted and reversed input (skip the O(n²) sorts above 10,000 and print `skipped`). Report the median of 3 runs in milliseconds, and verify every result is sorted.', '`sortlab --bench` প্রতিটা অ্যালগরিদমের সময় মাপে n = ১,০০০, ১০,০০০ আর ১,০০,০০০-এ, র‍্যান্ডম (seed 42), আগে থেকে সাজানো আর উল্টো ইনপুটে (১০,০০০-এর ওপরে O(n²) সর্টগুলো বাদ দিয়ে `skipped` লেখো)। ৩টা রানের মিডিয়ান মিলিসেকেন্ডে জানাও, আর প্রতিটা ফলাফল সাজানো কি না যাচাই করো।'),
      b('Quick sort on sorted input of 10,000 elements may hit the recursion limit: handle it (iterate on the larger part, or use a median-of-three pivot behind `--pivot median3`) and say what you did.', '১০,০০০ উপাদানের সাজানো ইনপুটে quick sort রিকারশনের সীমায় পৌঁছাতে পারে: সামলাও (বড় অংশে লুপ, বা `--pivot median3`-এর পেছনে median-of-three pivot), আর কী করলে তা বলো।'),
      b('report.md: the timing table, chart.png (time against n on log scales, one line per algorithm and input type), and 200–400 words on which sort to use when, linking each observation to its Big-O, best and worst cases, and stability.', 'report.md: সময়ের টেবিল, chart.png (log স্কেলে n বনাম সময়, প্রতিটা অ্যালগরিদম আর ইনপুটের ধরনে একটা লাইন), আর কোন সর্ট কখন ব্যবহার করবে তা নিয়ে ২০০–৪০০ শব্দ, প্রতিটা পর্যবেক্ষণ তার Big-O, best আর worst case আর stability-র সঙ্গে মিলিয়ে।'),
    ],
    examples: [
      { title: b('sortlab --check (exact)', 'sortlab --check (হুবহু)'), text: `$ python sortlab.py --check
input: [29, 10, 14, 37, 13, 5, 41, 22]
bubble     comparisons 27   moves 13   [5, 10, 13, 14, 22, 29, 37, 41]
selection  comparisons 28   moves 5    [5, 10, 13, 14, 22, 29, 37, 41]
insertion  comparisons 18   moves 13   [5, 10, 13, 14, 22, 29, 37, 41]
merge      comparisons 16   moves 24   [5, 10, 13, 14, 22, 29, 37, 41]
quick      comparisons 16   moves 9    [5, 10, 13, 14, 22, 29, 37, 41]` },
    ],
    starter: [],
    files: [
      { name: 'sortlab.*', required: true, what: b('All five sorts, --check and --bench (more files are fine).', 'পাঁচটা সর্ট, --check আর --bench (আরও ফাইল থাকলেও চলবে)।') },
      { name: 'output.txt', required: true, what: b('The --check output and the full --bench table.', '--check-এর আউটপুট আর পুরো --bench টেবিল।') },
      { name: 'report.md', required: true, what: b('Table, explanation and recommendations.', 'টেবিল, ব্যাখ্যা আর সুপারিশ।') },
      { name: 'chart.png', required: true, what: b('Time against n, log–log, labelled, with a legend.', 'n বনাম সময়, log–log, লেবেল আর লেজেন্ডসহ।') },
    ],
    ui: [
      b('The benchmark table is aligned with units in the header (ms) and `skipped` where a run was skipped.', 'বেঞ্চমার্ক টেবিল সোজা, হেডারে একক (ms), আর বাদ দেওয়া রানে `skipped`।'),
      b('The chart has a title, axis labels with units, a legend and log scales, and lines can be told apart without colour.', 'চার্টে শিরোনাম, এককসহ অক্ষের নাম, লেজেন্ড আর log স্কেল থাকবে, আর রং ছাড়াও লাইনগুলো আলাদা করা যাবে।'),
      b('`--help` lists the options with an example.', '`--help` উদাহরণসহ অপশনগুলোর তালিকা দেয়।'),
    ],
    selfTest: [
      b('Match the --check counts exactly before benchmarking.', 'বেঞ্চমার্কের আগে --check-এর গণনা হুবহু মেলাও।'),
      b('Count by hand for [3, 1, 2] for each algorithm and compare.', '[3, 1, 2]-এর জন্য প্রতিটা অ্যালগরিদমে হাতে গুনে মিলিয়ে দেখো।'),
      b('Sort an array with duplicates and check merge sort keeps equal items in order (stability).', 'ডুপ্লিকেটসহ একটা অ্যারে সাজিয়ে দেখো merge sort সমান উপাদানের ক্রম রাখে কি না (stability)।'),
    ],
    stretch: [
      b('Add heap sort and counting sort to the study.', 'গবেষণায় heap sort আর counting sort যোগ করো।'),
      b('Fit c·n log n and c·n² to your timings and report c.', 'তোমার সময়ের সঙ্গে c·n log n আর c·n² মিলিয়ে c জানাও।'),
    ],
    rubric: [
      { id: 'counts', area: 'result', weight: 30, title: b('Exact counts', 'হুবহু গণনা'),
        look: 'output.txt --check matches the example for all five algorithms; implementations follow the variants specified (early exit, Lomuto <=, stable merge).' },
      { id: 'bench', area: 'result', weight: 25, title: b('Benchmark', 'বেঞ্চমার্ক'),
        look: 'All sizes and input types, medians of 3, sorted results verified, O(n^2) skipped above 10,000, quick sort worst case handled and explained.' },
      { id: 'analysis', area: 'docs', weight: 20, title: b('Analysis', 'বিশ্লেষণ'),
        look: 'Correctly links observations to Big-O, best/worst cases (insertion on sorted, quick on sorted with last pivot), stability and memory; practical recommendations.' },
      { id: 'ui', area: 'ui', weight: 10, title: b('Table and chart', 'টেবিল আর চার্ট'),
        look: 'Aligned table with units, readable log-log chart with labels and legend; judge chart.png if visible.' },
      { id: 'code', area: 'code', weight: 15, title: b('Code quality', 'কোডের মান'),
        look: 'One function per algorithm sharing a counter structure, no duplicated timing code, seeded data, readable.' },
    ],
    checks: [
      { id: 'program', rubric: 'counts', file: 'sortlab.*', test: { file: true },
        label: b('Program uploaded', 'প্রোগ্রাম আপলোড হয়েছে'),
        hint: b('Upload sortlab.py, sortlab.c, sortlab.cpp or SortLab.java.', 'sortlab.py, sortlab.c, sortlab.cpp বা SortLab.java আপলোড করো।') },
      { id: 'check', rubric: 'counts', file: 'output.txt', test: { all: [r`bubble\s+comparisons 27\s+moves 13`, r`selection\s+comparisons 28\s+moves 5`, r`insertion\s+comparisons 18\s+moves 13`, r`merge\s+comparisons 16\s+moves 24`, r`quick\s+comparisons 16\s+moves 9`] },
        label: b('--check counts match all five', '--check-এর গণনা পাঁচটাতেই মেলে'),
        hint: b('Compare with the counting rules in requirements 1 and 2.', '১ আর ২ নম্বর চাহিদার গোনার নিয়মের সঙ্গে মেলাও।') },
      { id: 'bench', rubric: 'bench', file: 'output.txt', test: { all: [r`100,?000`, r`skipped`] },
        label: b('Benchmark covers 100,000 and skips O(n²) sorts', 'বেঞ্চমার্কে ১,০০,০০০ আছে আর O(n²) সর্ট বাদ দেওয়া'),
        hint: b('Run --bench at all three sizes and mark skipped runs.', 'তিনটা মাপেই --bench চালাও আর বাদ দেওয়া রান চিহ্নিত করো।') },
      { id: 'report', rubric: 'analysis', file: 'report.md', test: { all: [r`O\(\s*n\s*\^?\s*2\s*\)|O\(n²\)`, r`n\s*log\s*n`, r`stab`] },
        label: b('Report discusses O(n²), n log n and stability', 'রিপোর্টে O(n²), n log n আর stability আছে'),
        hint: b('Tie your observations to Big-O and stability.', 'তোমার পর্যবেক্ষণ Big-O আর stability-র সঙ্গে যুক্ত করো।') },
      { id: 'chart', rubric: 'ui', test: { images: 1 },
        label: b('Chart uploaded', 'চার্ট আপলোড হয়েছে'),
        hint: b('Upload chart.png.', 'chart.png আপলোড করো।') },
    ],
    tools: b('Python 3.10+ with matplotlib (or a spreadsheet for the chart), or C/C++/Java with any plotting tool.', 'matplotlib-সহ Python 3.10+ (বা চার্টের জন্য স্প্রেডশিট), অথবা যেকোনো প্লটিং টুলসহ C/C++/Java।'),
  },
};

const exams: CourseProject = {
  id: 'algo-exam-timetable',
  subject: 'algorithms',
  level: 'intermediate',
  free: false,
  hours: 10,
  title: b('Exam timetable by graph colouring', 'গ্রাফ কালারিং দিয়ে পরীক্ষার রুটিন'),
  summary: b(
    'Turn enrolments into a conflict graph, schedule exams with the DSatur greedy colouring, prove the minimum number of slots with backtracking and a clique bound, and print a clash-free timetable.',
    'ভর্তির তথ্য থেকে একটা conflict graph বানাও, DSatur greedy colouring দিয়ে পরীক্ষা সাজাও, backtracking আর একটা clique bound দিয়ে সর্বনিম্ন স্লটের সংখ্যা প্রমাণ করো, আর সংঘর্ষহীন একটা রুটিন প্রিন্ট করো।'),
  scenario: {
    from: b('Controller of examinations office (fictional university)', 'পরীক্ষা নিয়ন্ত্রকের অফিস (কাল্পনিক বিশ্ববিদ্যালয়)'),
    text: b(
      'Every semester two exams of the same student land on the same day and we reschedule by hand. We want the fewest exam days with no student sitting two exams in one slot, and we want to know when fewer days are simply impossible, so we stop trying.',
      'প্রতি সেমিস্টারে একই স্টুডেন্টের দুটো পরীক্ষা একই দিনে পড়ে, আর আমরা হাতে আবার সাজাই। আমরা সবচেয়ে কম পরীক্ষার দিন চাই, যাতে কোনো স্টুডেন্টকে এক স্লটে দুটো পরীক্ষা দিতে না হয়, আর কখন কম দিন একেবারেই সম্ভব না সেটাও জানতে চাই, যাতে চেষ্টা থামাতে পারি।'),
  },
  topics: [
    { label: b('Graph colouring (backtracking)', 'গ্রাফ কালারিং (backtracking)'), track: 'algorithms', topic: 'algo-graph-coloring' },
    { label: b('The greedy method', 'গ্রিডি পদ্ধতি'), track: 'algorithms', topic: 'algo-greedy-method' },
    { label: b('Backtracking', 'ব্যাকট্র্যাকিং'), track: 'algorithms', topic: 'algo-backtracking-intro' },
    { label: b('Graph representation', 'গ্রাফের উপস্থাপন'), track: 'data-structures', topic: 'ds-graph-representation' },
    { label: b('P, NP and NP-completeness', 'P, NP আর NP-completeness'), track: 'algorithms', topic: 'algo-p-np' },
  ],
  deliverable: {
    goal: b(
      'In Python, Java or C++, read enrolments.csv, build the course conflict graph, colour it with DSatur using the tie rules below, find the true minimum with backtracking, check the result has no clash, and print the timetable and the trace exactly as in the example.',
      'Python, Java বা C++-এ enrolments.csv পড়ো, কোর্সের conflict graph বানাও, নিচের সমতা ভাঙার নিয়মে DSatur দিয়ে রং করো, backtracking দিয়ে আসল সর্বনিম্ন বের করো, ফলাফলে কোনো সংঘর্ষ নেই তা যাচাই করো, আর উদাহরণের মতো হুবহু রুটিন আর ট্রেস প্রিন্ট করো।'),
    requirements: [
      b('enrolments.csv has `student,course` rows. Two courses conflict when at least one student takes both. Store the graph as adjacency lists or sets.', 'enrolments.csv-এ `student,course` সারি। কোনো একজন স্টুডেন্ট দুটো কোর্সই নিলে কোর্স দুটোর মধ্যে সংঘর্ষ। গ্রাফটা adjacency list বা set হিসেবে রাখো।'),
      b('Print the graph summary: courses, conflicts (edges), and each course’s degree, sorted by course code.', 'গ্রাফের সারাংশ প্রিন্ট করো: কোর্স, সংঘর্ষ (edge), আর প্রতিটা কোর্সের degree, কোর্স কোড ধরে সাজানো।'),
      b('DSatur: repeatedly pick the uncoloured course with the highest saturation (number of different slots among its neighbours); ties by higher degree, then alphabetical course code; give it the smallest slot number not used by a neighbour. Print one trace line per pick.', 'DSatur: বারবার রং না করা সেই কোর্সটা নাও, যার saturation (প্রতিবেশীদের মধ্যে আলাদা স্লটের সংখ্যা) সবচেয়ে বেশি; সমান হলে বেশি degree, তারপর বর্ণানুক্রমে কোর্স কোড; প্রতিবেশীরা ব্যবহার করেনি এমন সবচেয়ে ছোট স্লট নম্বর দাও। প্রতিটা বাছাইয়ে এক লাইনের ট্রেস প্রিন্ট করো।'),
      b('Exact minimum: backtracking that tries k = 1, 2, … slots (order courses by degree, prune when a course has no legal slot), plus a lower bound from the largest clique you find. Print both and say whether DSatur was optimal.', 'আসল সর্বনিম্ন: backtracking, যা k = ১, ২, … স্লট চেষ্টা করে (degree ধরে কোর্স সাজাও, কোনো কোর্সের বৈধ স্লট না থাকলে ছেঁটে দাও), সঙ্গে খুঁজে পাওয়া সবচেয়ে বড় clique থেকে একটা নিচের সীমা। দুটোই প্রিন্ট করো, আর DSatur সেরা ছিল কি না বলো।'),
      b('Timetable: one block per slot listing its courses and how many students sit in that slot. Verify no student has two exams in one slot and print `Check: no student has two exams in one slot.`', 'রুটিন: প্রতিটা স্লটের জন্য একটা ব্লক, তাতে কোর্সগুলো আর ওই স্লটে কতজন স্টুডেন্ট পরীক্ষা দেবে। যাচাই করো কোনো স্টুডেন্টের এক স্লটে দুটো পরীক্ষা নেই, আর প্রিন্ট করো `Check: no student has two exams in one slot.`'),
      b('Scale test: generate 60 courses and 1,500 students with 4–6 courses each (seeded), compare DSatur with simple greedy in course-code order (slots and time), and say why exact backtracking stops being practical.', 'বড় মাপের টেস্ট: ৬০টা কোর্স আর ১,৫০০ স্টুডেন্ট বানাও, প্রত্যেকের ৪–৬টা কোর্স (seed দিয়ে), DSatur-কে কোর্স কোডের ক্রমে সাধারণ greedy-র সঙ্গে তুলনা করো (স্লট আর সময়), আর বলো exact backtracking কেন আর ব্যবহারযোগ্য থাকে না।'),
    ],
    examples: [
      { title: b('enrolments.csv (in the starter): exact output', 'enrolments.csv (স্টার্টারে আছে): হুবহু আউটপুট'), text: `Courses: 9  Conflicts: 12
CHE101 2  CSE101 3  CSE201 3  ECO101 2  ENG101 3  MAT101 3  MAT201 2  PHY101 3  STA101 3
DSatur
  CSE101  saturation 0  degree 3  -> slot 1
  CSE201  saturation 1  degree 3  -> slot 2
  MAT101  saturation 1  degree 3  -> slot 2
  PHY101  saturation 2  degree 3  -> slot 3
  ENG101  saturation 1  degree 3  -> slot 1
  CHE101  saturation 2  degree 2  -> slot 2
  STA101  saturation 1  degree 3  -> slot 1
  MAT201  saturation 2  degree 2  -> slot 3
  ECO101  saturation 1  degree 2  -> slot 2
DSatur slots: 3   Minimum (backtracking): 3   Largest clique: CSE101, MAT101, PHY101 (3)   DSatur is optimal.
Slot 1: CSE101, ENG101, STA101  (9 students)
Slot 2: CHE101, CSE201, ECO101, MAT101  (10 students)
Slot 3: MAT201, PHY101  (5 students)
Check: no student has two exams in one slot.` },
    ],
    starter: [
      { name: 'enrolments.csv', lang: 'csv', code: `student,course
S01,CSE101
S01,MAT101
S02,CSE101
S02,PHY101
S03,MAT101
S03,ENG101
S04,PHY101
S04,CHE101
S05,ENG101
S05,CHE101
S06,CSE201
S06,MAT201
S07,MAT201
S07,STA101
S08,STA101
S08,CSE201
S09,CSE101
S09,CSE201
S10,ECO101
S10,ENG101
S11,ECO101
S11,STA101
S12,PHY101
S12,MAT101
` },
    ],
    files: [
      { name: 'timetable.*', required: true, what: b('Your program (timetable.py, Timetable.java or timetable.cpp; more files are fine).', 'তোমার প্রোগ্রাম (timetable.py, Timetable.java বা timetable.cpp; আরও ফাইল থাকলেও চলবে)।') },
      { name: 'output.txt', required: true, what: b('Output for the starter file and the scale test.', 'স্টার্টার ফাইল আর বড় মাপের টেস্টের আউটপুট।') },
      { name: 'README.md', required: true, what: b('How DSatur and the backtracking work, why the clique gives a lower bound, and the NP-hardness discussion.', 'DSatur আর backtracking কীভাবে কাজ করে, clique কেন নিচের সীমা দেয়, আর NP-hard হওয়া নিয়ে আলোচনা।') },
    ],
    ui: [
      b('The timetable is readable by office staff: slot headings, courses in code order and student counts.', 'অফিসের কর্মীরা রুটিন পড়তে পারবেন: স্লটের শিরোনাম, কোড অনুযায়ী কোর্স আর স্টুডেন্টের সংখ্যা।'),
      b('`--csv timetable.csv` writes slot,course,students for a spreadsheet.', '`--csv timetable.csv` স্প্রেডশিটের জন্য slot,course,students লেখে।'),
      b('Bad input (missing column, empty file) gives a one-line error naming the problem.', 'ভুল ইনপুট (কলাম নেই, খালি ফাইল) সমস্যার নামসহ এক লাইনের এরর দেয়।'),
    ],
    selfTest: [
      b('Diff the starter output with the example.', 'স্টার্টারের আউটপুট উদাহরণের সঙ্গে diff করো।'),
      b('Make a graph where greedy in code order needs more slots than DSatur (an odd cycle helps).', 'এমন একটা গ্রাফ বানাও, যেখানে কোডের ক্রমে greedy-র DSatur-এর চেয়ে বেশি স্লট লাগে (একটা বিজোড় চক্র কাজে লাগে)।'),
      b('Check the clash verifier fails if you force two conflicting courses into one slot.', 'দুটো সংঘর্ষের কোর্স জোর করে এক স্লটে দিলে যাচাইকারী ব্যর্থ হয় কি না দেখো।'),
    ],
    stretch: [
      b('Rooms: each slot has rooms with capacities; assign courses to rooms (bin packing, first-fit decreasing).', 'রুম: প্রতিটা স্লটে ধারণক্ষমতাসহ রুম; কোর্সগুলোকে রুমে বসাও (bin packing, first-fit decreasing)।'),
      b('Soft constraint: avoid a student having exams in consecutive slots, and report how many do.', 'নরম শর্ত: কোনো স্টুডেন্টের পরপর স্লটে পরীক্ষা এড়াও, আর কতজনের থাকছে জানাও।'),
    ],
    rubric: [
      { id: 'correct', area: 'result', weight: 30, title: b('Correct graph and DSatur', 'সঠিক গ্রাফ আর DSatur'),
        look: 'Starter output matches the example exactly (9 courses, 12 conflicts, degrees, pick order with tie rules, slots, student counts, check line).' },
      { id: 'exact', area: 'result', weight: 20, title: b('Exact minimum and bound', 'আসল সর্বনিম্ন আর সীমা'),
        look: 'Backtracking with pruning finds minimum 3; clique lower bound found; optimality statement correct; verifier implemented.' },
      { id: 'scale', area: 'result', weight: 15, title: b('Scale test', 'বড় মাপের টেস্ট'),
        look: 'Seeded generator, DSatur vs simple greedy compared on slots and time, sensible discussion of exponential backtracking.' },
      { id: 'ui', area: 'ui', weight: 10, title: b('Timetable output', 'রুটিনের আউটপুট'),
        look: 'Clear slot blocks, counts, CSV export if done, helpful input errors.' },
      { id: 'code', area: 'code', weight: 10, title: b('Code quality', 'কোডের মান'),
        look: 'Graph built once, saturation computed efficiently, functions separated (load, build, dsatur, backtrack, verify).' },
      { id: 'docs', area: 'docs', weight: 15, title: b('README', 'README ফাইল'),
        look: 'Explains DSatur, backtracking pruning, clique lower bound, and that graph colouring is NP-hard, so greedy is used at scale.' },
    ],
    checks: [
      { id: 'program', rubric: 'correct', file: 'timetable.*', test: { file: true },
        label: b('Program uploaded', 'প্রোগ্রাম আপলোড হয়েছে'),
        hint: b('Upload timetable.py, Timetable.java or timetable.cpp.', 'timetable.py, Timetable.java বা timetable.cpp আপলোড করো।') },
      { id: 'summary', rubric: 'correct', file: 'output.txt', test: { re: r`Courses:\s*9\s+Conflicts:\s*12` },
        label: b('Graph summary matches', 'গ্রাফের সারাংশ মেলে'),
        hint: b('Two courses conflict when one student takes both; count each pair once.', 'একজন স্টুডেন্ট দুটোই নিলে সংঘর্ষ; প্রতিটা জোড়া একবার গোনো।') },
      { id: 'dsatur', rubric: 'correct', file: 'output.txt', test: { all: [r`CSE201\s+saturation 1\s+degree 3\s+-> slot 2`, r`ECO101\s+saturation 1\s+degree 2\s+-> slot 2`] },
        label: b('DSatur trace follows the tie rules', 'DSatur ট্রেস সমতা ভাঙার নিয়ম মানে'),
        hint: b('Saturation first, then degree, then course code.', 'আগে saturation, তারপর degree, তারপর কোর্স কোড।') },
      { id: 'minimum', rubric: 'exact', file: 'output.txt', test: { all: [r`Minimum \(backtracking\):\s*3`, r`no student has two exams in one slot`] },
        label: b('Minimum and clash check reported', 'সর্বনিম্ন আর সংঘর্ষ যাচাই জানানো হয়েছে'),
        hint: b('Add the backtracking search and the verifier.', 'backtracking খোঁজা আর যাচাইকারী যোগ করো।') },
      { id: 'readme', rubric: 'docs', file: 'README.md', test: { all: [r`clique`, r`NP`] },
        label: b('README covers cliques and NP-hardness', 'README-তে clique আর NP-hard হওয়া আছে'),
        hint: b('Explain the clique lower bound and why exact colouring is hard.', 'clique-এর নিচের সীমা আর exact colouring কেন কঠিন তা ব্যাখ্যা করো।') },
    ],
    tools: b('Python 3.10+, JDK 17 or a C++17 compiler.', 'Python 3.10+, JDK 17 বা C++17 কম্পাইলার।'),
  },
};

const diff: CourseProject = {
  id: 'algo-line-diff',
  subject: 'algorithms',
  level: 'advanced',
  free: false,
  hours: 12,
  title: b('Build diff: line comparison with dynamic programming', 'diff বানাও: ডায়নামিক প্রোগ্রামিং দিয়ে লাইনের তুলনা'),
  summary: b(
    'Compare two versions of a file with a longest-common-subsequence table, print a precise line-by-line diff with fixed tie rules, group changes into hunks, and cut memory with a linear-space method.',
    'একটা longest-common-subsequence টেবিল দিয়ে একটা ফাইলের দুটো সংস্করণ তুলনা করো, নির্দিষ্ট সমতা ভাঙার নিয়মে লাইন ধরে ধরে নিখুঁত diff প্রিন্ট করো, পরিবর্তনগুলো hunk-এ ভাগ করো, আর linear-space পদ্ধতিতে মেমরি কমাও।'),
  scenario: {
    from: b('Teacher, programming lab', 'শিক্ষক, প্রোগ্রামিং ল্যাব'),
    text: b(
      'When students resubmit code, I want to see exactly which lines changed, like git diff, inside our marking tool. It must give the same answer every time, handle files of a few thousand lines, and not run out of memory on the lab PCs.',
      'স্টুডেন্টরা আবার কোড জমা দিলে আমি আমাদের মার্কিং টুলের ভেতরেই git diff-এর মতো ঠিক কোন লাইনগুলো বদলেছে দেখতে চাই। প্রতিবার একই উত্তর দিতে হবে, কয়েক হাজার লাইনের ফাইল সামলাতে হবে, আর ল্যাবের পিসিতে মেমরি শেষ হওয়া চলবে না।'),
  },
  topics: [
    { label: b('Introduction to dynamic programming', 'ডায়নামিক প্রোগ্রামিং পরিচিতি'), track: 'algorithms', topic: 'algo-dp-introduction' },
    { label: b('Longest common subsequence', 'লংগেস্ট কমন সাবসিকোয়েন্স (LCS)'), track: 'algorithms', topic: 'algo-lcs' },
    { label: b('Edit distance', 'এডিট ডিসট্যান্স'), track: 'algorithms', topic: 'algo-edit-distance' },
    { label: b('Space complexity', 'স্পেস কমপ্লেক্সিটি'), track: 'algorithms', topic: 'algo-space-complexity' },
  ],
  deliverable: {
    goal: b(
      'In Python, Java or C++, write `mydiff old new` that fills an LCS table over lines, walks it with the tie rule below to print `  `, `- ` and `+ ` lines, adds `-u` hunks, and offers `--linear` that finds the same LCS length in O(n + m) memory.',
      'Python, Java বা C++-এ `mydiff old new` লেখো, যা লাইনের ওপর একটা LCS টেবিল ভরে, নিচের সমতা ভাঙার নিয়মে সেটা ঘুরে `  `, `- ` আর `+ ` লাইন প্রিন্ট করে, `-u` hunk যোগ করে, আর `--linear` দেয়, যা O(n + m) মেমরিতে একই LCS দৈর্ঘ্য বের করে।'),
    requirements: [
      b('Let L[i][j] be the LCS length of old[i:] and new[j:] (suffixes), filled from the bottom-right. Walk from (0, 0): equal lines → print `  line`, move both; else if L[i+1][j] ≥ L[i][j+1] → print `- old[i]`, move i; else print `+ new[j]`, move j. Then print the remaining lines with `- ` or `+ `.', 'ধরো L[i][j] হলো old[i:] আর new[j:]-এর (suffix) LCS দৈর্ঘ্য, নিচে-ডান থেকে ভরা। (0, 0) থেকে হাঁটো: লাইন সমান → `  line` প্রিন্ট, দুটোই এগোও; নইলে L[i+1][j] ≥ L[i][j+1] হলে → `- old[i]` প্রিন্ট, i এগোও; নইলে `+ new[j]` প্রিন্ট, j এগোও। তারপর বাকি লাইনগুলো `- ` বা `+ ` দিয়ে প্রিন্ট করো।'),
      b('End with `N added, M removed, K unchanged`. Exit status 0 when the files are identical, 1 when they differ, 2 on an error (missing file).', 'শেষে লেখো `N added, M removed, K unchanged`। ফাইল দুটো এক হলে exit status 0, আলাদা হলে 1, এররে (ফাইল নেই) 2।'),
      b('`-u` prints hunks with 1 line of context, headed `@@ -a,b +c,d @@` like unified diff (a/c = first line number, b/d = line counts).', '`-u` এক লাইনের প্রসঙ্গসহ hunk প্রিন্ট করে, unified diff-এর মতো `@@ -a,b +c,d @@` শিরোনামসহ (a/c = প্রথম লাইন নম্বর, b/d = লাইনের সংখ্যা)।'),
      b('`-w` ignores differences in trailing spaces and tabs; lines ending in `\\r\\n` and `\\n` compare equal.', '`-w` লাইনের শেষের স্পেস আর ট্যাবের পার্থক্য উপেক্ষা করে; `\\r\\n` আর `\\n`-এ শেষ হওয়া লাইন সমান ধরা হয়।'),
      b('`--linear` computes the LCS length keeping only two rows (O(m) memory). Stretch: Hirschberg’s algorithm to print the full diff in linear space.', '`--linear` শুধু দুটো সারি রেখে LCS দৈর্ঘ্য বের করে (O(m) মেমরি)। বাড়তি কাজ: Hirschberg-এর অ্যালগরিদম দিয়ে linear space-এ পুরো diff প্রিন্ট।'),
      b('Measure: two 5,000-line files (generate one, then change 5% of lines): time and peak memory of the full table vs --linear. Report in README.md with the Big-O of each.', 'মাপো: ৫,০০০ লাইনের দুটো ফাইল (একটা বানাও, তারপর ৫% লাইন বদলাও): পুরো টেবিল বনাম --linear-এর সময় আর সর্বোচ্চ মেমরি। প্রতিটার Big-O-সহ README.md-তে জানাও।'),
    ],
    examples: [
      { title: b('area_v1.py → area_v2.py (in the starter): exact output', 'area_v1.py → area_v2.py (স্টার্টারে আছে): হুবহু আউটপুট'), text: `$ python mydiff.py area_v1.py area_v2.py
+ import math
  def area(r):
-     pi = 3.14
-     return pi * r * r
+     return math.pi * r * r

  print(area(2))
+ print(area(3))
3 added, 2 removed, 3 unchanged` },
    ],
    starter: [
      { name: 'area_v1.py', lang: 'python', code: `def area(r):
    pi = 3.14
    return pi * r * r

print(area(2))
` },
      { name: 'area_v2.py', lang: 'python', code: `import math
def area(r):
    return math.pi * r * r

print(area(2))
print(area(3))
` },
    ],
    files: [
      { name: 'mydiff.*', required: true, what: b('Your program (more files are fine).', 'তোমার প্রোগ্রাম (আরও ফাইল থাকলেও চলবে)।') },
      { name: 'output.txt', required: true, what: b('Output for the starter files (plain and -u), for identical files, and for -w.', 'স্টার্টার ফাইলের আউটপুট (সাধারণ আর -u), এক রকম ফাইলের, আর -w-এর।') },
      { name: 'README.md', required: true, what: b('Recurrence, walk rule, complexity and the 5,000-line measurements.', 'রিকারেন্স, হাঁটার নিয়ম, জটিলতা আর ৫,০০০ লাইনের মাপ।') },
      { name: 'screenshot*', required: false, what: b('Optional: coloured output in a terminal.', 'ঐচ্ছিক: টার্মিনালে রঙিন আউটপুট।') },
    ],
    ui: [
      b('With `--color`, removed lines are red and added lines green (only when writing to a terminal).', '`--color` দিলে মোছা লাইন লাল আর যোগ করা লাইন সবুজ (শুধু টার্মিনালে লেখার সময়)।'),
      b('The summary line is always last and easy to grep.', 'সারাংশ লাইন সবসময় শেষে, grep করা সহজ।'),
      b('Errors name the missing file and the exit status follows diff conventions.', 'এররে কোন ফাইল নেই তার নাম থাকে, আর exit status diff-এর প্রথা মানে।'),
    ],
    selfTest: [
      b('Diff with the expected output for the starter files.', 'স্টার্টার ফাইলের প্রত্যাশিত আউটপুটের সঙ্গে diff করো।'),
      b('Compare your -u output with `diff -u` or `git diff --no-index -U1` on the same files.', 'একই ফাইলে তোমার -u আউটপুট `diff -u` বা `git diff --no-index -U1`-এর সঙ্গে তুলনা করো।'),
      b('Empty old file, empty new file, both empty.', 'পুরোনো ফাইল খালি, নতুন ফাইল খালি, দুটোই খালি।'),
    ],
    stretch: [
      b('Hirschberg’s algorithm for the full diff in linear space.', 'linear space-এ পুরো diff-এর জন্য Hirschberg-এর অ্যালগরিদম।'),
      b('Word-level diff inside changed lines.', 'বদলানো লাইনের ভেতরে শব্দ ধরে diff।'),
    ],
    rubric: [
      { id: 'correct', area: 'result', weight: 30, title: b('Correct diff', 'সঠিক diff'),
        look: 'Starter output matches the example exactly (tie rule, order, summary 3/2/3); exit codes; identical files; -w behaviour.' },
      { id: 'hunks', area: 'result', weight: 15, title: b('Unified hunks', 'ইউনিফায়েড hunk'),
        look: 'Hunk headers and context lines correct, matching diff -u -U1 semantics.' },
      { id: 'space', area: 'result', weight: 15, title: b('Linear space and measurements', 'Linear space আর মাপ'),
        look: '--linear gives the same LCS length with two rows; 5,000-line timing and memory reported; Hirschberg if done.' },
      { id: 'ui', area: 'ui', weight: 10, title: b('Output', 'আউটপুট'),
        look: 'Clean prefixes, colour only on terminals, summary last, helpful errors.' },
      { id: 'code', area: 'code', weight: 15, title: b('Code quality', 'কোডের মান'),
        look: 'Table filling, walk and hunk building separated; no recursion depth problems; readable.' },
      { id: 'docs', area: 'docs', weight: 15, title: b('Analysis', 'বিশ্লেষণ'),
        look: 'Recurrence explained, O(nm) time and space vs O(m) space, link to edit distance, measured results discussed.' },
    ],
    checks: [
      { id: 'program', rubric: 'correct', file: 'mydiff.*', test: { file: true },
        label: b('Program uploaded', 'প্রোগ্রাম আপলোড হয়েছে'),
        hint: b('Upload mydiff.py, MyDiff.java or mydiff.cpp.', 'mydiff.py, MyDiff.java বা mydiff.cpp আপলোড করো।') },
      { id: 'sample', rubric: 'correct', file: 'output.txt', test: { all: [r`^\+ import math`, r`^-     pi = 3\.14`, r`^\+     return math\.pi \* r \* r`, r`3 added, 2 removed, 3 unchanged`] },
        label: b('Starter diff matches', 'স্টার্টারের diff মেলে'),
        hint: b('Use suffix LCS and prefer “-” when L[i+1][j] ≥ L[i][j+1].', 'suffix LCS ব্যবহার করো, আর L[i+1][j] ≥ L[i][j+1] হলে “-” আগে নাও।') },
      { id: 'hunk', rubric: 'hunks', file: 'output.txt', test: { re: r`^@@ -\d+(,\d+)? \+\d+(,\d+)? @@` },
        label: b('Unified hunk headers present', 'Unified hunk-এর শিরোনাম আছে'),
        hint: b('Run with -u and include the output.', '-u দিয়ে চালিয়ে আউটপুট দাও।') },
      { id: 'linear', rubric: 'space', file: 'README.md', test: { all: [r`5,?000`, r`O\(\s*n\s*\*?\s*m\s*\)|O\(nm\)`] },
        label: b('Measurements and complexity in README', 'README-তে মাপ আর জটিলতা আছে'),
        hint: b('Report the 5,000-line timing/memory and state O(nm) vs O(m).', '৫,০০০ লাইনের সময়/মেমরি জানাও, আর O(nm) বনাম O(m) লেখো।') },
    ],
    tools: b('Python 3.10+ (tracemalloc for memory), JDK 17 or a C++17 compiler; `diff -u` or git to compare.', 'Python 3.10+ (মেমরির জন্য tracemalloc), JDK 17 বা C++17 কম্পাইলার; তুলনার জন্য `diff -u` বা git।'),
  },
};

export const ALGORITHMS: CourseProject[] = [sorting, exams, diff];
