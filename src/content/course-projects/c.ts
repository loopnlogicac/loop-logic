// C Programming: structs and binary files (clinic records), strings, dynamic memory
// and a hash table (text statistics), and pointers at the lowest level (an allocator).
// Sample outputs were produced by reference implementations.

import { b, r, type CourseProject } from './types.ts';

const clinic: CourseProject = {
  id: 'c-clinic-records',
  subject: 'c',
  level: 'core',
  free: true,
  hours: 8,
  title: b('Clinic appointment register in C', 'সি-তে ক্লিনিকের অ্যাপয়েন্টমেন্ট রেজিস্টার'),
  summary: b(
    'A menu-driven C program for a neighbourhood clinic: patient appointments in an array of structs, saved to a binary file, with search, sorting, validation and a daily report.',
    'পাড়ার একটা ক্লিনিকের জন্য মেনুচালিত সি প্রোগ্রাম: struct-এর অ্যারেতে রোগীর অ্যাপয়েন্টমেন্ট, বাইনারি ফাইলে সেভ, সঙ্গে খোঁজা, সাজানো, যাচাই আর দৈনিক রিপোর্ট।'),
  scenario: {
    from: b('Receptionist, Shapla Health Point (fictional)', 'রিসেপশনিস্ট, শাপলা হেলথ পয়েন্ট (কাল্পনিক)'),
    text: b(
      'We write appointments in a notebook, and when two patients come for the same slot nobody notices until they arrive. Our old PC has no internet, so a small program that runs in the terminal is perfect. It must remember everything after we close it, and stop us booking two people with the same doctor at the same time.',
      'আমরা খাতায় অ্যাপয়েন্টমেন্ট লিখি, আর দুজন রোগী একই সময়ের জন্য এলে তারা না আসা পর্যন্ত কেউ টের পায় না। আমাদের পুরোনো পিসিতে ইন্টারনেট নেই, তাই টার্মিনালে চলা একটা ছোট প্রোগ্রামই যথেষ্ট। বন্ধ করার পরও সব মনে রাখতে হবে, আর একই ডাক্তারের কাছে একই সময়ে দুজনকে বুক করা আটকাতে হবে।'),
  },
  topics: [
    { label: b('Structures and arrays of structures', 'স্ট্রাকচার আর স্ট্রাকচারের অ্যারে'), track: 'c', topic: 'c-array-of-structures' },
    { label: b('Binary files', 'বাইনারি ফাইল'), track: 'c', topic: 'c-file-binary' },
    { label: b('Strings and string.h', 'স্ট্রিং আর string.h'), track: 'c', topic: 'c-string-functions' },
    { label: b('Sorting', 'সর্টিং'), track: 'c', topic: 'c-sorting-basics' },
    { label: b('Functions and parameters', 'ফাংশন আর প্যারামিটার'), track: 'c', topic: 'c-function-parameters-return' },
  ],
  deliverable: {
    goal: b(
      'Write clinic.c (C99 or later): a menu program that adds, lists, searches, cancels and reports appointments, keeps them in an array of structs while running and in appointments.dat (binary, fwrite/fread) between runs, and refuses invalid or clashing bookings.',
      'clinic.c (C99 বা তার পরের) লেখো: একটা মেনু প্রোগ্রাম, যা অ্যাপয়েন্টমেন্ট যোগ করে, তালিকা দেখায়, খোঁজে, বাতিল করে আর রিপোর্ট দেয়; চলার সময় struct-এর অ্যারেতে আর দুই রানের মাঝে appointments.dat-এ (বাইনারি, fwrite/fread) রাখে, আর ভুল বা সংঘর্ষ হওয়া বুকিং ফিরিয়ে দেয়।'),
    requirements: [
      b('`struct Appointment { int id; char patient[41]; char phone[12]; char doctor[21]; char date[11]; char time[6]; int cancelled; };` (you may add fields). At most 500 appointments.', '`struct Appointment { int id; char patient[41]; char phone[12]; char doctor[21]; char date[11]; char time[6]; int cancelled; };` (চাইলে ফিল্ড যোগ করতে পারো)। সর্বোচ্চ ৫০০টা অ্যাপয়েন্টমেন্ট।'),
      b('Menu: 1 Add, 2 List a day, 3 Search by phone, 4 Cancel, 5 Daily report, 6 Save and exit. The program loads appointments.dat at start (a missing file means an empty register) and saves on 6.', 'মেনু: 1 Add, 2 List a day, 3 Search by phone, 4 Cancel, 5 Daily report, 6 Save and exit। শুরুতে প্রোগ্রাম appointments.dat লোড করবে (ফাইল না থাকলে খালি রেজিস্টার), আর 6-এ সেভ করবে।'),
      b('Validation, with a message and a second chance instead of a crash: phone is 11 digits starting with 01; date is YYYY-MM-DD and a real date (leap years count); time is HH:MM between 09:00 and 20:40 on a 20-minute grid (09:00, 09:20, …); doctor is one of Dr. Karim, Dr. Nasrin, Dr. Hasan; names are 2–40 characters.', 'যাচাই, ক্র্যাশের বদলে মেসেজ আর আবার চেষ্টার সুযোগসহ: ফোন ০১ দিয়ে শুরু হওয়া ১১ অঙ্ক; তারিখ YYYY-MM-DD আর আসল তারিখ (লিপ ইয়ার গোনা হবে); সময় HH:MM, ০৯:০০ থেকে ২০:৪০-এর মধ্যে ২০ মিনিটের ঘরে (09:00, 09:20, …); ডাক্তার Dr. Karim, Dr. Nasrin, Dr. Hasan-এর একজন; নাম ২–৪০ অক্ষর।'),
      b('Clash rule: an active (not cancelled) appointment with the same doctor, date and time already exists → refuse and suggest the next free slot for that doctor on that day.', 'সংঘর্ষের নিয়ম: একই ডাক্তার, তারিখ আর সময়ে একটা সক্রিয় (বাতিল না) অ্যাপয়েন্টমেন্ট আগেই থাকলে → ফিরিয়ে দাও, আর ওই দিনে ওই ডাক্তারের পরের ফাঁকা সময়টা প্রস্তাব করো।'),
      b('List a day: all active appointments on a date, sorted by time then doctor (write the sort yourself or use qsort with a comparison function), as an aligned table with a header.', 'একদিনের তালিকা: একটা তারিখের সব সক্রিয় অ্যাপয়েন্টমেন্ট, সময় তারপর ডাক্তার ধরে সাজানো (সর্ট নিজে লেখো, বা তুলনার ফাংশনসহ qsort ব্যবহার করো), হেডারসহ সোজা টেবিল আকারে।'),
      b('Search by phone shows every appointment for that number (cancelled ones marked); Cancel asks for the id and a y/N confirmation; ids never get reused.', 'ফোন দিয়ে খুঁজলে ওই নম্বরের সব অ্যাপয়েন্টমেন্ট দেখাবে (বাতিলগুলো চিহ্নিত); Cancel আইডি চাইবে আর y/N দিয়ে নিশ্চিত করবে; আইডি কখনো আবার ব্যবহার হবে না।'),
      b('Daily report for a date: appointments per doctor, cancellations, and the busiest hour.', 'একটা তারিখের দৈনিক রিপোর্ট: প্রতিটা ডাক্তারের অ্যাপয়েন্টমেন্ট, বাতিল, আর সবচেয়ে ব্যস্ত ঘণ্টা।'),
      b('Read input with fgets and parse it (no scanf("%s") into fixed buffers); compile with `gcc -std=c99 -Wall -Wextra clinic.c -o clinic` without warnings.', 'fgets দিয়ে ইনপুট পড়ে পার্স করো (নির্দিষ্ট বাফারে scanf("%s") না); `gcc -std=c99 -Wall -Wextra clinic.c -o clinic` দিয়ে কোনো warning ছাড়া কম্পাইল হতে হবে।'),
    ],
    examples: [
      { title: b('Booking with a clash', 'সংঘর্ষসহ বুকিং'), text: `Shapla Health Point · 3 appointments loaded
1 Add  2 List a day  3 Search by phone  4 Cancel  5 Daily report  6 Save and exit
> 1
Patient name: Ayesha Begum
Phone (01XXXXXXXXX): 0171234
  Phone must be 11 digits starting with 01. Try again.
Phone (01XXXXXXXXX): 01712345678
Doctor (Dr. Karim / Dr. Nasrin / Dr. Hasan): Dr. Nasrin
Date (YYYY-MM-DD): 2026-12-03
Time (HH:MM, 20-minute slots): 10:20
  Dr. Nasrin already has a patient at 10:20 on 2026-12-03. Next free slot: 10:40.
Time (HH:MM, 20-minute slots): 10:40
Booked: #4 Ayesha Begum with Dr. Nasrin, 2026-12-03 10:40` },
      { title: b('List a day', 'একদিনের তালিকা'), text: `> 2
Date (YYYY-MM-DD): 2026-12-03
  #  Time   Doctor      Patient        Phone
  1  09:00  Dr. Karim   Rafiq Islam    01811112222
  2  10:20  Dr. Nasrin  Mina Akter     01999887766
  4  10:40  Dr. Nasrin  Ayesha Begum   01712345678
3 appointments` },
    ],
    starter: [],
    files: [
      { name: 'clinic.c', required: true, what: b('The program (more .c/.h files are fine).', 'প্রোগ্রাম (আরও .c/.h ফাইল থাকলেও চলবে)।') },
      { name: 'session.txt', required: true, what: b('A copied terminal session: one clash, two validation errors, a list, a search, a cancel and a report, then a second run showing the data was saved.', 'টার্মিনাল সেশনের কপি: একটা সংঘর্ষ, দুটো যাচাইয়ের এরর, একটা তালিকা, একটা খোঁজা, একটা বাতিল আর একটা রিপোর্ট, তারপর দ্বিতীয় রান, যাতে দেখা যায় ডেটা সেভ হয়েছে।') },
      { name: 'README.md', required: true, what: b('How to compile and run, your struct and file format, and the validation rules.', 'কীভাবে কম্পাইল আর রান করতে হয়, তোমার struct আর ফাইলের ফরম্যাট, আর যাচাইয়ের নিয়ম।') },
      { name: 'screenshot*', required: true, what: b('A screenshot of the menu and a day list.', 'মেনু আর একদিনের তালিকার একটা স্ক্রিনশট।') },
    ],
    ui: [
      b('Every prompt shows the expected format, and every error says what was wrong and asks again.', 'প্রতিটা প্রম্পটে প্রত্যাশিত ফরম্যাট দেখায়, আর প্রতিটা এরর বলে কী ভুল হয়েছে আর আবার জিজ্ঞেস করে।'),
      b('Tables have headers and aligned columns; long names are cut neatly, not wrapped.', 'টেবিলে হেডার আর সোজা কলাম; লম্বা নাম সুন্দরভাবে কাটা হয়, পরের লাইনে চলে যায় না।'),
      b('Destructive actions (cancel) ask for confirmation with No as the default.', 'যে কাজ মুছে দেয় (cancel), সেটা No ডিফল্ট রেখে নিশ্চিত হতে চায়।'),
      b('Empty results say so (“No appointments on 2026-12-05.”) instead of printing nothing.', 'খালি ফলাফলে সেটা বলে (“2026-12-05-এ কোনো অ্যাপয়েন্টমেন্ট নেই।”), কিছুই প্রিন্ট না করে বসে থাকে না।'),
    ],
    selfTest: [
      b('Try 2026-02-29 (invalid) and 2028-02-29 (valid).', '2026-02-29 (অবৈধ) আর 2028-02-29 (বৈধ) দিয়ে দেখো।'),
      b('Book a slot, cancel it, and book it again: it must work.', 'একটা সময় বুক করো, বাতিল করো, আবার বুক করো: কাজ করতে হবে।'),
      b('Type letters at the menu prompt and a 200-character name.', 'মেনুর প্রম্পটে অক্ষর আর ২০০ অক্ষরের একটা নাম টাইপ করো।'),
      b('Quit, run again, and check that everything is still there.', 'বের হয়ে আবার চালাও, আর দেখো সব আছে কি না।'),
    ],
    stretch: [
      b('Export a day to CSV for printing.', 'প্রিন্টের জন্য একটা দিন CSV-তে এক্সপোর্ট করো।'),
      b('A doctor’s schedule view showing free and booked slots for a day.', 'একজন ডাক্তারের দিনের ফাঁকা আর বুক করা সময়গুলো দেখানোর একটা ভিউ।'),
    ],
    rubric: [
      { id: 'features', area: 'result', weight: 30, title: b('Features work as specified', 'চাহিদামতো ফিচার কাজ করে'),
        look: 'All six menu actions; clash detection with next-free-slot suggestion; cancelled slots become free; correct sorting; report counts and busiest hour; ids not reused; behaviour visible in session.txt.' },
      { id: 'persistence', area: 'result', weight: 15, title: b('Saving and loading', 'সেভ আর লোড'),
        look: 'fwrite/fread of the struct array with a count or header, missing file handled, data survives restart (second run in session.txt), file closed and errors checked.' },
      { id: 'validation', area: 'result', weight: 15, title: b('Input validation', 'ইনপুট যাচাই'),
        look: 'Phone, real dates with leap years, 20-minute grid within hours, doctor list, name length; fgets-based parsing; no buffer overflow; no crash on letters.' },
      { id: 'ui', area: 'ui', weight: 15, title: b('Terminal interface', 'টার্মিনাল ইন্টারফেস'),
        look: 'Prompts with formats, helpful errors with retry, aligned tables with headers, confirmations, empty-state messages; judge the screenshot if visible.' },
      { id: 'code', area: 'code', weight: 15, title: b('C code quality', 'সি কোডের মান'),
        look: 'Small functions (validate_date, find_clash, save, load), constants instead of magic numbers, no global sprawl, compiles with -Wall -Wextra cleanly, strncpy/snprintf used safely.' },
      { id: 'docs', area: 'docs', weight: 10, title: b('README and session', 'README আর সেশন'),
        look: 'Build/run commands, struct and file format, validation rules; session.txt covers every case listed.' },
    ],
    checks: [
      { id: 'struct', rubric: 'features', file: 'clinic.c', test: { re: r`struct\s+\w+\s*\{` },
        label: b('Uses a struct for appointments', 'অ্যাপয়েন্টমেন্টের জন্য struct ব্যবহার করেছে'),
        hint: b('Define struct Appointment as in requirement 1.', '১ নম্বর চাহিদার মতো struct Appointment সংজ্ঞায়িত করো।') },
      { id: 'binary', rubric: 'persistence', file: '*.c', test: { all: [r`fwrite\s*\(`, r`fread\s*\(`, r`"[rw]b\+?"|"ab"`] },
        label: b('Saves and loads with binary file I/O', 'বাইনারি ফাইল দিয়ে সেভ আর লোড করে'),
        hint: b('Open appointments.dat with "rb"/"wb" and use fread/fwrite.', '"rb"/"wb" দিয়ে appointments.dat খুলে fread/fwrite ব্যবহার করো।') },
      { id: 'fgets', rubric: 'validation', file: '*.c', test: { re: r`fgets\s*\(` },
        label: b('Reads input with fgets', 'fgets দিয়ে ইনপুট পড়ে'),
        hint: b('Read whole lines with fgets, then parse with sscanf/strtol.', 'fgets দিয়ে পুরো লাইন পড়ে sscanf/strtol দিয়ে পার্স করো।') },
      { id: 'no-gets', rubric: 'code', file: '*.c', test: { not: r`\bgets\s*\(|scanf\s*\(\s*"%s"` },
        label: b('No gets() or scanf("%s")', 'কোনো gets() বা scanf("%s") নেই'),
        hint: b('Both can overflow a buffer; use fgets with the buffer size.', 'দুটোই বাফার উপচে দিতে পারে; বাফারের মাপসহ fgets ব্যবহার করো।') },
      { id: 'leap', rubric: 'validation', file: '*.c', test: { re: r`%\s*4\b|%\s*400\b` },
        label: b('Checks leap years', 'লিপ ইয়ার যাচাই করে'),
        hint: b('A year is a leap year if divisible by 4 and not by 100, or divisible by 400.', 'বছর ৪ দিয়ে বিভাজ্য কিন্তু ১০০ দিয়ে না, অথবা ৪০০ দিয়ে বিভাজ্য হলে লিপ ইয়ার।') },
      { id: 'session', rubric: 'docs', file: 'session.txt', test: { lines: 40 },
        label: b('Session transcript covers the cases (40+ lines)', 'সেশনের লেখায় সব কেস আছে (৪০+ লাইন)'),
        hint: b('Copy a full session including the second run.', 'দ্বিতীয় রানসহ পুরো একটা সেশন কপি করো।') },
      { id: 'screenshot', rubric: 'ui', test: { images: 1 },
        label: b('Screenshot uploaded', 'স্ক্রিনশট আপলোড হয়েছে'),
        hint: b('Upload a screenshot of the menu and a day list.', 'মেনু আর একদিনের তালিকার স্ক্রিনশট আপলোড করো।') },
    ],
    tools: b('GCC (MinGW on Windows, or Code::Blocks) or OnlineGDB. Compile with -Wall -Wextra.', 'GCC (Windows-এ MinGW, বা Code::Blocks) অথবা OnlineGDB। -Wall -Wextra দিয়ে কম্পাইল করো।'),
  },
};

const textstat: CourseProject = {
  id: 'c-textstat',
  subject: 'c',
  level: 'intermediate',
  free: false,
  hours: 10,
  title: b('textstat: word statistics with a hash table', 'textstat: হ্যাশ টেবিল দিয়ে শব্দের পরিসংখ্যান'),
  summary: b(
    'A command-line tool that reads any text file and reports lines, words, characters, unique words and the most frequent words, using your own hash table, dynamic memory and qsort, with no memory leaks.',
    'একটা কমান্ড-লাইন টুল, যা যেকোনো টেক্সট ফাইল পড়ে লাইন, শব্দ, অক্ষর, আলাদা শব্দ আর সবচেয়ে বেশি আসা শব্দগুলোর রিপোর্ট দেয়; তোমার নিজের হ্যাশ টেবিল, ডায়নামিক মেমরি আর qsort দিয়ে, কোনো মেমরি লিক ছাড়া।'),
  scenario: {
    from: b('Editor, a Bangla-English news portal (fictional)', 'সম্পাদক, একটা বাংলা-ইংরেজি নিউজ পোর্টাল (কাল্পনিক)'),
    text: b(
      'Our reporters overuse the same words. I want a fast tool that runs on our Linux server over thousands of English articles and tells me the top words in each. It must be quick on a 50 MB archive and must not eat memory, because it runs every night.',
      'আমাদের রিপোর্টাররা একই শব্দ বারবার ব্যবহার করেন। আমি এমন একটা দ্রুত টুল চাই, যা আমাদের Linux সার্ভারে হাজার হাজার ইংরেজি লেখার ওপর চলবে আর প্রতিটার শীর্ষ শব্দগুলো বলবে। ৫০ MB আর্কাইভেও দ্রুত হতে হবে, আর মেমরি খেয়ে ফেলা চলবে না, কারণ এটা প্রতি রাতে চলে।'),
  },
  topics: [
    { label: b('Command-line arguments', 'কমান্ড-লাইন আর্গুমেন্ট'), track: 'c', topic: 'c-command-line-arguments' },
    { label: b('Reading text files', 'টেক্সট ফাইল পড়া'), track: 'c', topic: 'c-file-read-write-text' },
    { label: b('malloc, realloc and free', 'malloc, realloc আর free'), track: 'c', topic: 'c-realloc-free' },
    { label: b('Memory leaks and tools', 'মেমরি লিক আর টুল'), track: 'c', topic: 'c-memory-leaks' },
    { label: b('Function pointers (qsort)', 'ফাংশন পয়েন্টার (qsort)'), track: 'c', topic: 'c-function-pointers' },
    { label: b('Hash tables with chaining', 'চেইনিংসহ হ্যাশ টেবিল'), track: 'data-structures', topic: 'ds-collision-chaining' },
  ],
  deliverable: {
    goal: b(
      'Write textstat.c: `./textstat FILE [-n N]` prints counts and the top N words (default 10). Words are counted in a hash table with separate chaining that you write yourself (no external libraries), resized when the load factor passes 0.75. Memory is allocated as needed and fully freed: Valgrind must report no leaks.',
      'textstat.c লেখো: `./textstat FILE [-n N]` গণনা আর শীর্ষ N শব্দ প্রিন্ট করবে (ডিফল্ট ১০)। শব্দগুলো গোনা হবে তোমার নিজের লেখা separate chaining হ্যাশ টেবিলে (বাইরের লাইব্রেরি না), load factor ০.৭৫ পার হলে বড় করা হবে। দরকার মতো মেমরি নেওয়া হবে আর পুরোটা ফেরত দেওয়া হবে: Valgrind কোনো লিক দেখাবে না।'),
    requirements: [
      b('A word is a run of letters (A–Z, a–z) and apostrophes, lower-cased, with apostrophes at its start or end removed (so `it\'s` stays `it\'s` and `river\'s` is its own word). Words of any length must work (grow the buffer with realloc).', 'শব্দ মানে অক্ষর (A–Z, a–z) আর apostrophe-এর একটানা সারি, ছোট হাতের অক্ষরে, শুরু বা শেষের apostrophe বাদ দিয়ে (তাই `it\'s` থাকে `it\'s`, আর `river\'s` আলাদা শব্দ)। যেকোনো দৈর্ঘ্যের শব্দ চলতে হবে (realloc দিয়ে বাফার বাড়াও)।'),
      b('Characters means bytes in the file; lines means newline characters.', 'অক্ষর মানে ফাইলের বাইট; লাইন মানে নিউলাইন অক্ষরের সংখ্যা।'),
      b('Hash table: an array of linked-list buckets, a string hash (e.g. djb2), start with 64 buckets and double when entries / buckets > 0.75, rehashing every entry.', 'হ্যাশ টেবিল: লিংকড-লিস্ট বাকেটের একটা অ্যারে, একটা স্ট্রিং হ্যাশ (যেমন djb2), ৬৪টা বাকেট দিয়ে শুরু, আর entries / buckets > ০.৭৫ হলে দ্বিগুণ, প্রতিটা এন্ট্রি আবার হ্যাশ করে।'),
      b('Top words: copy entries to an array and sort with qsort: count descending, then alphabetically. Print exactly as in the example.', 'শীর্ষ শব্দ: এন্ট্রিগুলো একটা অ্যারেতে কপি করে qsort দিয়ে সাজাও: গণনা বড় থেকে ছোট, তারপর বর্ণানুক্রমে। উদাহরণের মতো হুবহু প্রিন্ট করো।'),
      b('Longest word: the longest distinct word; on a tie the alphabetically first, shown with its length.', 'সবচেয়ে লম্বা শব্দ: সবচেয়ে লম্বা আলাদা শব্দ; সমান হলে বর্ণানুক্রমে প্রথমটা, দৈর্ঘ্যসহ।'),
      b('`--stats` also prints the bucket count, load factor, longest chain and number of resizes.', '`--stats` দিলে বাকেটের সংখ্যা, load factor, সবচেয়ে লম্বা চেইন আর কয়বার বড় করা হয়েছে, তাও প্রিন্ট করবে।'),
      b('Errors: missing file or bad option → a message on stderr and exit status 1; `-n 0` or a negative N is an error.', 'এরর: ফাইল নেই বা ভুল অপশন → stderr-এ মেসেজ আর exit status 1; `-n 0` বা ঋণাত্মক N এরর।'),
      b('Every malloc/realloc is checked; everything is freed before exit; `valgrind --leak-check=full ./textstat river.txt` shows “All heap blocks were freed”.', 'প্রতিটা malloc/realloc যাচাই করা হবে; বের হওয়ার আগে সব free হবে; `valgrind --leak-check=full ./textstat river.txt` দেখাবে “All heap blocks were freed”।'),
    ],
    examples: [
      { title: b('river.txt (in the starter)', 'river.txt (স্টার্টারে আছে)'), text: `$ ./textstat river.txt -n 5
Lines: 3  Words: 28  Characters: 147  Unique words: 19
Top 5 words:
  1. the        6
  2. river      3
  3. is         2
  4. padma      2
  5. and        1
Longest word: fishermen (9 letters)` },
    ],
    starter: [
      { name: 'river.txt', lang: 'text', note: b('Three lines, each ending with a newline (147 bytes).', 'তিনটা লাইন, প্রতিটা একটা নিউলাইনে শেষ (১৪৭ বাইট)।'), code: `The river Padma is wide. The river is old,
and the boats on the river are older still.
Fishermen say the Padma never sleeps; it's the river's way.
` },
    ],
    files: [
      { name: 'textstat.c', required: true, what: b('The program (you may split the hash table into hashtable.c/.h).', 'প্রোগ্রাম (হ্যাশ টেবিল hashtable.c/.h-এ আলাদা করতে পারো)।') },
      { name: 'valgrind.txt', required: true, what: b('Valgrind output for river.txt and for a large file.', 'river.txt আর একটা বড় ফাইলের জন্য Valgrind-এর আউটপুট।') },
      { name: 'results.txt', required: true, what: b('Output for river.txt, for a book from Project Gutenberg with --stats, and the time it took (`time ./textstat …`).', 'river.txt-এর আউটপুট, Project Gutenberg-এর একটা বইয়ের --stats-সহ আউটপুট, আর কত সময় লাগল (`time ./textstat …`)।') },
      { name: 'README.md', required: true, what: b('How to build, the word rules, your hash function and why resizing keeps lookups fast.', 'কীভাবে বিল্ড করতে হয়, শব্দের নিয়ম, তোমার হ্যাশ ফাংশন, আর বড় করলে কেন খোঁজা দ্রুত থাকে।') },
    ],
    ui: [
      b('Output lines up and is easy to read in a terminal or to pipe into another tool.', 'আউটপুট সোজা থাকে, টার্মিনালে পড়া বা অন্য টুলে পাঠানো সহজ।'),
      b('`textstat` with no arguments or `--help` prints usage with an example.', 'আর্গুমেন্ট ছাড়া বা `--help` দিলে উদাহরণসহ usage দেখায়।'),
      b('Error messages name the file or option that caused them.', 'এরর মেসেজে কোন ফাইল বা অপশনের কারণে এরর, তার নাম থাকে।'),
    ],
    selfTest: [
      b('Match the river.txt example exactly.', 'river.txt-এর উদাহরণ হুবহু মেলাও।'),
      b('Test an empty file, a file with no letters, and one 10,000-letter word.', 'একটা খালি ফাইল, অক্ষরবিহীন একটা ফাইল আর ১০,০০০ অক্ষরের একটা শব্দ দিয়ে টেস্ট করো।'),
      b('Run Valgrind on every test, not just the small one.', 'শুধু ছোটটা না, প্রতিটা টেস্টে Valgrind চালাও।'),
    ],
    stretch: [
      b('A stop-word list (`--stop stop.txt`) to skip words like “the”.', '“the”-এর মতো শব্দ বাদ দিতে একটা stop-word তালিকা (`--stop stop.txt`)।'),
      b('Compare djb2 with a weaker hash (sum of letters) by longest chain on the big file.', 'বড় ফাইলে সবচেয়ে লম্বা চেইন দিয়ে djb2-কে একটা দুর্বল হ্যাশের (অক্ষরের যোগফল) সঙ্গে তুলনা করো।'),
    ],
    rubric: [
      { id: 'correct', area: 'result', weight: 30, title: b('Correct counts', 'সঠিক গণনা'),
        look: 'river.txt output matches the example exactly (28 words, 19 unique, the 6, ties alphabetical, fishermen 9); word rules incl. apostrophes; long words via realloc; Gutenberg results plausible.' },
      { id: 'hashtable', area: 'code', weight: 25, title: b('Hash table and sorting', 'হ্যাশ টেবিল আর সর্টিং'),
        look: 'Own chained hash table, string hash, resize at load factor 0.75 with full rehash, qsort with a correct comparator, --stats numbers consistent.' },
      { id: 'memory', area: 'result', weight: 20, title: b('Memory safety', 'মেমরি নিরাপত্তা'),
        look: 'All allocations checked, everything freed, valgrind.txt shows no leaks and no invalid reads/writes for small and large files.' },
      { id: 'ui', area: 'ui', weight: 10, title: b('Command-line interface', 'কমান্ড-লাইন ইন্টারফেস'),
        look: 'Exact format, usage/help, clear errors on stderr with exit codes, option parsing robust.' },
      { id: 'docs', area: 'docs', weight: 15, title: b('README and results', 'README আর ফলাফল'),
        look: 'Explains word rules, hash function, why resizing keeps O(1) average lookups; timing on a large file reported.' },
    ],
    checks: [
      { id: 'hash', rubric: 'hashtable', file: '*.c', test: { all: [r`malloc\s*\(|calloc\s*\(`, r`realloc\s*\(`, r`free\s*\(`] },
        label: b('Uses malloc, realloc and free', 'malloc, realloc আর free ব্যবহার করে'),
        hint: b('Allocate buckets and words dynamically, grow buffers with realloc, free everything.', 'বাকেট আর শব্দ ডায়নামিকভাবে নাও, realloc দিয়ে বাফার বাড়াও, সব free করো।') },
      { id: 'qsort', rubric: 'hashtable', file: '*.c', test: { re: r`qsort\s*\(` },
        label: b('Sorts with qsort', 'qsort দিয়ে সাজায়'),
        hint: b('Copy entries to an array and call qsort with a comparison function.', 'এন্ট্রিগুলো একটা অ্যারেতে কপি করে তুলনার ফাংশনসহ qsort কল করো।') },
      { id: 'resize', rubric: 'hashtable', file: '*.c', test: { re: r`0\.75|\*\s*4\s*>\s*\w+\s*\*\s*3|3\s*\*` },
        label: b('Resizes at load factor 0.75', 'load factor ০.৭৫-এ বড় করে'),
        hint: b('Double the buckets when entries / buckets exceeds 0.75.', 'entries / buckets ০.৭৫ পার হলে বাকেট দ্বিগুণ করো।') },
      { id: 'sample', rubric: 'correct', file: 'results.txt', test: { all: [r`Words:\s*28`, r`Unique words:\s*19`, r`the\s+6`, r`fishermen`] },
        label: b('river.txt result matches', 'river.txt-এর ফলাফল মেলে'),
        hint: b('Check the word rules (apostrophes, lower case) against the example.', 'শব্দের নিয়ম (apostrophe, ছোট হাতের অক্ষর) উদাহরণের সঙ্গে মিলিয়ে দেখো।') },
      { id: 'valgrind', rubric: 'memory', file: 'valgrind.txt', test: { re: r`All heap blocks were freed|definitely lost:\s*0 bytes` },
        label: b('Valgrind reports no leaks', 'Valgrind কোনো লিক দেখায় না'),
        hint: b('Free every node, word and bucket array; run valgrind --leak-check=full.', 'প্রতিটা নোড, শব্দ আর বাকেট অ্যারে free করো; valgrind --leak-check=full চালাও।') },
    ],
    tools: b('GCC and Valgrind on Linux or WSL (Windows); Project Gutenberg for a large free text file.', 'Linux বা WSL (Windows)-এ GCC আর Valgrind; বড় ফ্রি টেক্সট ফাইলের জন্য Project Gutenberg।'),
  },
};

const malloc: CourseProject = {
  id: 'c-mini-allocator',
  subject: 'c',
  level: 'advanced',
  free: false,
  hours: 14,
  title: b('Write your own malloc: a first-fit heap allocator', 'নিজের malloc লেখো: একটা first-fit হিপ অ্যালোকেটর'),
  summary: b(
    'Manage a fixed 1 KB heap with block headers, alignment, first-fit search, splitting and coalescing, drive it with a script, and show fragmentation with heap dumps.',
    'ব্লক হেডার, অ্যালাইনমেন্ট, first-fit খোঁজা, ভাগ করা আর জোড়া লাগানো দিয়ে একটা নির্দিষ্ট ১ KB হিপ সামলাও, একটা স্ক্রিপ্ট দিয়ে চালাও, আর হিপ ডাম্প দিয়ে fragmentation দেখাও।'),
  scenario: {
    from: b('Firmware lead, an IoT start-up (fictional)', 'ফার্মওয়্যার লিড, একটা IoT স্টার্টআপ (কাল্পনিক)'),
    text: b(
      'Our sensor board has 1 KB of spare RAM and no malloc. We need a tiny allocator we fully understand: predictable, debuggable, and able to show us exactly how the memory is laid out when something goes wrong in the field.',
      'আমাদের সেন্সর বোর্ডে ১ KB বাড়তি RAM আছে, কিন্তু malloc নেই। আমাদের এমন একটা ছোট অ্যালোকেটর লাগবে যা আমরা পুরোপুরি বুঝি: আগে থেকে অনুমান করা যায়, ডিবাগ করা যায়, আর মাঠে কিছু গোলমাল হলে মেমরি ঠিক কীভাবে সাজানো আছে তা দেখাতে পারে।'),
  },
  topics: [
    { label: b('Pointer arithmetic', 'পয়েন্টার অ্যারিথমেটিক'), track: 'c', topic: 'c-pointer-arithmetic' },
    { label: b('void and NULL pointers', 'void আর NULL পয়েন্টার'), track: 'c', topic: 'c-void-null-pointers' },
    { label: b('Structure padding and alignment', 'স্ট্রাকচার প্যাডিং আর অ্যালাইনমেন্ট'), track: 'c', topic: 'c-structure-padding' },
    { label: b('Dynamic memory allocation', 'ডায়নামিক মেমরি অ্যালোকেশন'), track: 'c', topic: 'c-dynamic-memory-intro' },
    { label: b('Undefined behaviour', 'আনডিফাইনড বিহেভিয়ার'), track: 'c', topic: 'c-undefined-behavior' },
  ],
  deliverable: {
    goal: b(
      'Write alloc.c with `void *my_alloc(size_t n)` and `void my_free(void *p)` over `static unsigned char heap[1024]`, plus a driver that reads a script (`a = alloc 100`, `free a`, `dump`) and prints results exactly as in the example. The layout rules below are fixed, so every correct solution prints the same offsets.',
      '`static unsigned char heap[1024]`-এর ওপর `void *my_alloc(size_t n)` আর `void my_free(void *p)`-সহ alloc.c লেখো, সঙ্গে একটা ড্রাইভার, যা একটা স্ক্রিপ্ট পড়বে (`a = alloc 100`, `free a`, `dump`) আর উদাহরণের মতো হুবহু ফলাফল প্রিন্ট করবে। নিচের সাজানোর নিয়ম নির্দিষ্ট, তাই প্রতিটা সঠিক সমাধান একই offset প্রিন্ট করবে।'),
    requirements: [
      b('Every block starts with a 16-byte header holding at least the payload size and a used flag. At start the heap is one free block: header at offset 0, payload 1008 bytes.', 'প্রতিটা ব্লক শুরু হয় ১৬ বাইটের একটা হেডার দিয়ে, যাতে অন্তত payload-এর মাপ আর একটা used ফ্ল্যাগ থাকে। শুরুতে হিপ একটাই ফাঁকা ব্লক: offset 0-তে হেডার, payload ১০০৮ বাইট।'),
      b('Round every request up to a multiple of 8. First fit: scan blocks from offset 0 and take the first free block that is large enough.', 'প্রতিটা অনুরোধ ৮-এর গুণিতকে বাড়িয়ে নাও। First fit: offset 0 থেকে ব্লকগুলো দেখো, আর যথেষ্ট বড় প্রথম ফাঁকা ব্লকটা নাও।'),
      b('Split when the leftover payload would be at least 16 bytes (leftover ≥ 32 including its header); otherwise give the whole block.', 'বাকি payload অন্তত ১৬ বাইট হলে (নিজের হেডারসহ বাকি ≥ ৩২) ব্লক ভাগ করো; নইলে পুরো ব্লকটাই দাও।'),
      b('my_alloc returns a pointer to the payload (the driver prints its offset from the start of the heap) or NULL. my_free marks the block free and merges it with a free next block and a free previous block.', 'my_alloc payload-এর একটা পয়েন্টার ফেরত দেয় (ড্রাইভার হিপের শুরু থেকে তার offset প্রিন্ট করে) অথবা NULL। my_free ব্লকটাকে ফাঁকা চিহ্নিত করে, আর পরের বা আগের ফাঁকা ব্লকের সঙ্গে জোড়া লাগায়।'),
      b('`dump` prints one line per block, `[offset] payload used NAME` or `[offset] payload free`, then `free F in K block(s), largest L`.', '`dump` প্রতিটা ব্লকের জন্য এক লাইন প্রিন্ট করে, `[offset] payload used NAME` বা `[offset] payload free`, তারপর `free F in K block(s), largest L`।'),
      b('Safety: my_free(NULL) does nothing; freeing a pointer that is not a live block (double free, a pointer into the middle) prints `error: invalid free` and changes nothing. Add `check` that walks the heap and verifies sizes add up to 1024 and no two free blocks are adjacent.', 'নিরাপত্তা: my_free(NULL) কিছু করে না; চালু ব্লক না এমন পয়েন্টার free করলে (double free, মাঝখানের পয়েন্টার) `error: invalid free` প্রিন্ট করে, কিছু বদলায় না। `check` যোগ করো, যা হিপ ঘুরে দেখে মাপগুলো যোগ করলে ১০২৪ হয় আর দুটো ফাঁকা ব্লক পাশাপাশি নেই।'),
      b('Use only pointer arithmetic on the heap array (no real malloc). Compile with -Wall -Wextra and run under -fsanitize=address,undefined with no reports.', 'হিপ অ্যারের ওপর শুধু পয়েন্টার অ্যারিথমেটিক ব্যবহার করো (আসল malloc না)। -Wall -Wextra দিয়ে কম্পাইল করো, আর -fsanitize=address,undefined দিয়ে চালালে কোনো রিপোর্ট আসবে না।'),
      b('fragmentation.md: run the given script, explain why `e = alloc 700` fails while 664 bytes are free, and why it succeeds after `free a` and `free c`.', 'fragmentation.md: দেওয়া স্ক্রিপ্ট চালাও, আর ব্যাখ্যা করো ৬৬৪ বাইট ফাঁকা থাকা সত্ত্বেও `e = alloc 700` কেন ব্যর্থ হয়, আর `free a` ও `free c`-এর পর কেন সফল হয়।'),
    ],
    examples: [
      { title: b('script.txt (in the starter) and the exact output', 'script.txt (স্টার্টারে আছে) আর হুবহু আউটপুট'), text: `$ ./alloc script.txt
a = alloc 100 -> 16
b = alloc 200 -> 136
c = alloc 50 -> 352
d = alloc 120 -> 136
[   0]  104 used a
[ 120]  120 used d
[ 256]   64 free
[ 336]   56 used c
[ 408]  600 free
free 664 in 2 block(s), largest 600
e = alloc 700 -> NULL
[   0]  104 free
[ 120]  120 used d
[ 256]  752 free
free 856 in 2 block(s), largest 752
f = alloc 700 -> 272
[   0]  104 free
[ 120]  120 used d
[ 256]  704 used f
[ 976]   32 free
free 136 in 2 block(s), largest 104` },
    ],
    starter: [
      { name: 'script.txt', lang: 'text', code: `a = alloc 100
b = alloc 200
c = alloc 50
free b
d = alloc 120
dump
e = alloc 700
free a
free c
dump
f = alloc 700
dump
` },
    ],
    files: [
      { name: 'alloc.c', required: true, what: b('Allocator and driver (or alloc.c + alloc.h + main.c).', 'অ্যালোকেটর আর ড্রাইভার (বা alloc.c + alloc.h + main.c)।') },
      { name: 'output.txt', required: true, what: b('Output for script.txt and for three scripts of your own (double free, exact fit, many small blocks).', 'script.txt আর তোমার নিজের তিনটা স্ক্রিপ্টের আউটপুট (double free, হুবহু মাপ, অনেক ছোট ব্লক)।') },
      { name: 'fragmentation.md', required: true, what: b('The explanation from requirement 8 with a drawing of the heap.', 'হিপের একটা ছবিসহ ৮ নম্বর চাহিদার ব্যাখ্যা।') },
      { name: 'README.md', required: true, what: b('Header layout, how splitting and coalescing work, and limits of first fit.', 'হেডারের গঠন, ভাগ করা আর জোড়া লাগানো কীভাবে কাজ করে, আর first fit-এর সীমাবদ্ধতা।') },
    ],
    ui: [
      b('Dumps are aligned so offsets and sizes can be added up by eye.', 'ডাম্পগুলো সোজা, যাতে চোখে দেখেই offset আর মাপ যোগ করা যায়।'),
      b('Script errors (unknown command, unknown name) give the line number and continue.', 'স্ক্রিপ্টের এরর (অজানা কমান্ড, অজানা নাম) লাইন নম্বর দেখিয়ে চালিয়ে যায়।'),
      b('`--trace` prints each split and merge as it happens.', '`--trace` প্রতিটা ভাগ আর জোড়া লাগানো ঘটার সময় প্রিন্ট করে।'),
    ],
    selfTest: [
      b('Match the example output exactly.', 'উদাহরণের আউটপুট হুবহু মেলাও।'),
      b('Allocate until NULL, free everything in a random order, and check that one 1008-byte free block remains.', 'NULL না আসা পর্যন্ত নাও, এলোমেলো ক্রমে সব free করো, আর দেখো একটা ১০০৮ বাইটের ফাঁকা ব্লকই থাকে।'),
      b('Free the same name twice and a name that was never allocated.', 'একই নাম দুবার, আর কখনো নেওয়া হয়নি এমন নাম free করো।'),
    ],
    stretch: [
      b('Add best fit and next fit behind a flag and compare fragmentation on a random workload of 1,000 operations.', 'একটা ফ্ল্যাগের পেছনে best fit আর next fit যোগ করো, আর ১,০০০ অপারেশনের র‍্যান্ডম কাজে fragmentation তুলনা করো।'),
      b('my_realloc that grows in place when the next block is free.', 'পরের ব্লক ফাঁকা থাকলে জায়গাতেই বাড়ায় এমন my_realloc।'),
    ],
    rubric: [
      { id: 'layout', area: 'result', weight: 35, title: b('Exact allocation behaviour', 'হুবহু অ্যালোকেশনের আচরণ'),
        look: 'output.txt matches the example offsets exactly (16, 136, 352, 136, NULL, 272); rounding to 8, first fit, split threshold, coalescing both sides.' },
      { id: 'safety', area: 'result', weight: 20, title: b('Safety and checking', 'নিরাপত্তা আর যাচাই'),
        look: 'NULL free ignored, invalid/double free detected, check verifies totals and no adjacent free blocks, sanitizers clean.' },
      { id: 'code', area: 'code', weight: 20, title: b('Pointer code quality', 'পয়েন্টার কোডের মান'),
        look: 'Header struct, helper functions (next_block, payload_of, header_of), no undefined behaviour from misaligned access, constants for sizes, readable.' },
      { id: 'ui', area: 'ui', weight: 10, title: b('Driver output', 'ড্রাইভারের আউটপুট'),
        look: 'Exact aligned dump format, script errors with line numbers, --trace if done.' },
      { id: 'docs', area: 'docs', weight: 15, title: b('Fragmentation write-up', 'Fragmentation-এর লিখিত ব্যাখ্যা'),
        look: 'Correctly explains external fragmentation (664 free but largest 600), how coalescing after freeing a and c creates 752, with a heap drawing; README explains layout and first-fit limits.' },
    ],
    checks: [
      { id: 'heap', rubric: 'code', file: '*.c', test: { re: r`unsigned\s+char\s+\w+\s*\[\s*1024\s*\]|\[\s*HEAP_SIZE\s*\]` },
        label: b('Uses a fixed 1024-byte heap array', 'নির্দিষ্ট ১০২৪ বাইটের হিপ অ্যারে ব্যবহার করে'),
        hint: b('Declare static unsigned char heap[1024].', 'static unsigned char heap[1024] ঘোষণা করো।') },
      { id: 'no-malloc', rubric: 'code', file: 'alloc.c', test: { not: r`[^_]\bmalloc\s*\(|\bcalloc\s*\(` },
        label: b('Does not call the real malloc', 'আসল malloc কল করে না'),
        hint: b('Carve blocks out of the heap array with pointer arithmetic only.', 'শুধু পয়েন্টার অ্যারিথমেটিক দিয়ে হিপ অ্যারে থেকে ব্লক কেটে নাও।') },
      { id: 'sample', rubric: 'layout', file: 'output.txt', test: { all: [r`d = alloc 120 -> 136`, r`e = alloc 700 -> NULL`, r`f = alloc 700 -> 272`, r`free 664 in 2 block`] },
        label: b('Sample script output matches', 'নমুনা স্ক্রিপ্টের আউটপুট মেলে'),
        hint: b('Check rounding to 8, the 16-byte header, the split threshold and coalescing.', '৮-এ রাউন্ডিং, ১৬ বাইটের হেডার, ভাগ করার সীমা আর জোড়া লাগানো দেখো।') },
      { id: 'invalid', rubric: 'safety', file: 'output.txt', test: { re: r`invalid free` },
        label: b('Invalid free is detected', 'অবৈধ free ধরা পড়ে'),
        hint: b('Run a script that frees the same name twice and include the output.', 'একই নাম দুবার free করে এমন স্ক্রিপ্ট চালিয়ে আউটপুট দাও।') },
      { id: 'frag', rubric: 'docs', file: 'fragmentation.md', test: { all: [r`fragment`, r`coalesc|merge`] },
        label: b('Fragmentation explained', 'Fragmentation ব্যাখ্যা করা হয়েছে'),
        hint: b('Explain external fragmentation and how merging free neighbours fixes it.', 'external fragmentation আর পাশের ফাঁকা ব্লক জোড়া দিলে কীভাবে ঠিক হয় তা ব্যাখ্যা করো।') },
    ],
    tools: b('GCC or Clang with -fsanitize=address,undefined (Linux, WSL or macOS); OnlineGDB for quick runs.', '-fsanitize=address,undefined-সহ GCC বা Clang (Linux, WSL বা macOS); দ্রুত চালাতে OnlineGDB।'),
  },
};

export const C_PROJECTS: CourseProject[] = [clinic, textstat, malloc];
