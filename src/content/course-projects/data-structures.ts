// Data Structures: linked lists and stacks (an editor with undo/redo), tries
// (autocomplete), and binary heaps with an index map (emergency triage).
// Sample outputs were produced by reference implementations.

import { b, r, type CourseProject } from './types.ts';

const editor: CourseProject = {
  id: 'ds-undo-editor',
  subject: 'data-structures',
  level: 'core',
  free: true,
  hours: 8,
  title: b('A line editor with undo and redo', 'আনডু আর রিডু-সহ একটা লাইন এডিটর'),
  summary: b(
    'Keep a document in a doubly linked list of lines and implement undo and redo with two stacks of inverse operations, driven by a command script with exact expected output.',
    'একটা ডকুমেন্ট লাইনের doubly linked list-এ রাখো, আর উল্টো অপারেশনের দুটো স্ট্যাক দিয়ে আনডু আর রিডু বানাও, হুবহু প্রত্যাশিত আউটপুটসহ একটা কমান্ড স্ক্রিপ্ট দিয়ে চালিয়ে।'),
  scenario: {
    from: b('Product team, a note-taking app (fictional)', 'প্রোডাক্ট টিম, একটা নোট লেখার অ্যাপ (কাল্পনিক)'),
    text: b(
      'Users keep asking for undo. Before we build it in the app, we want a small, well-tested core that edits lines and can undo and redo any number of steps. Typing something new after an undo must clear the redo history, like every editor does.',
      'ব্যবহারকারীরা বারবার আনডু চাইছেন। অ্যাপে বানানোর আগে আমরা একটা ছোট, ভালোভাবে টেস্ট করা মূল অংশ চাই, যা লাইন এডিট করে আর যত ধাপ খুশি আনডু-রিডু করতে পারে। আনডুর পর নতুন কিছু লিখলে রিডুর ইতিহাস মুছে যেতে হবে, যেমন সব এডিটরে হয়।'),
  },
  topics: [
    { label: b('Doubly linked lists', 'ডাবলি লিংকড লিস্ট'), track: 'data-structures', topic: 'ds-doubly-linked-list' },
    { label: b('Linked list operations', 'লিংকড লিস্টের অপারেশন'), track: 'data-structures', topic: 'ds-linked-list-operations' },
    { label: b('Stack using a linked list', 'লিংকড লিস্ট দিয়ে স্ট্যাক'), track: 'data-structures', topic: 'ds-stack-linked-list' },
    { label: b('Big-O for data structures', 'ডেটা স্ট্রাকচারের Big-O'), track: 'data-structures', topic: 'ds-complexity-basics' },
  ],
  deliverable: {
    goal: b(
      'Write the editor in C, C++ or Java. Lines live in a doubly linked list you write yourself (no built-in list classes); undo and redo are stacks you write yourself that store the inverse of each edit. The program reads commands from a file, echoes each one, and prints results exactly as in the example.',
      'C, C++ বা Java-তে এডিটরটা লেখো। লাইনগুলো থাকবে তোমার নিজের লেখা doubly linked list-এ (তৈরি লিস্ট ক্লাস না); আনডু আর রিডু হলো তোমার নিজের লেখা স্ট্যাক, যা প্রতিটা এডিটের উল্টোটা রাখে। প্রোগ্রাম একটা ফাইল থেকে কমান্ড পড়বে, প্রতিটা আবার দেখাবে, আর উদাহরণের মতো হুবহু ফলাফল প্রিন্ট করবে।'),
    requirements: [
      b('Commands: `APPEND text`, `INSERT k text` (new line k), `DELETE k`, `EDIT k text`, `UNDO`, `REDO`, `PRINT`. Lines are numbered from 1. Run as `./editor commands.txt`.', 'কমান্ড: `APPEND text`, `INSERT k text` (নতুন লাইন k), `DELETE k`, `EDIT k text`, `UNDO`, `REDO`, `PRINT`। লাইন ১ থেকে নম্বর দেওয়া। চালাতে হবে `./editor commands.txt` দিয়ে।'),
      b('Echo every command as `> command`. PRINT shows `  N| text` per line. Successful UNDO/REDO print `  undo ok` / `  redo ok`; with an empty stack, `  nothing to undo` / `  nothing to redo`.', 'প্রতিটা কমান্ড `> command` আকারে আবার দেখাও। PRINT প্রতিটা লাইন `  N| text` আকারে দেখায়। সফল UNDO/REDO প্রিন্ট করে `  undo ok` / `  redo ok`; স্ট্যাক খালি থাকলে `  nothing to undo` / `  nothing to redo`।'),
      b('Every edit pushes its inverse on the undo stack (APPEND/INSERT → delete that line; DELETE → insert the old text back at k; EDIT → edit back to the old text) and clears the redo stack. UNDO pops, applies, and pushes the inverse of what it did on the redo stack; REDO does the opposite.', 'প্রতিটা এডিট নিজের উল্টোটা আনডু স্ট্যাকে রাখে (APPEND/INSERT → ওই লাইন মোছা; DELETE → পুরোনো লেখা k-তে আবার বসানো; EDIT → আগের লেখায় ফিরিয়ে আনা) আর রিডু স্ট্যাক খালি করে। UNDO একটা তুলে প্রয়োগ করে, আর যা করল তার উল্টোটা রিডু স্ট্যাকে রাখে; REDO উল্টোটা করে।'),
      b('A bad line number prints `  error: no line 9 (document has 5 lines)` and changes nothing (nothing is pushed). INSERT accepts k from 1 to lines + 1.', 'ভুল লাইন নম্বরে `  error: no line 9 (document has 5 lines)` প্রিন্ট হয়, কিছুই বদলায় না (কিছু স্ট্যাকে যায় না)। INSERT-এ k ১ থেকে lines + ১ পর্যন্ত চলবে।'),
      b('Keep head, tail and a count, so APPEND is O(1). Walk from the nearer end to reach line k. Free every node at exit (C/C++).', 'head, tail আর একটা count রাখো, যাতে APPEND O(1) হয়। লাইন k-তে পৌঁছাতে কাছের প্রান্ত থেকে হাঁটো। বের হওয়ার আগে প্রতিটা নোড free করো (C/C++)।'),
      b('README.md: the Big-O of every command, and why storing inverses beats storing whole copies of the document.', 'README.md: প্রতিটা কমান্ডের Big-O, আর কেন পুরো ডকুমেন্টের কপি না রেখে উল্টো অপারেশন রাখা ভালো।'),
    ],
    examples: [
      { title: b('commands.txt (in the starter) and the exact output', 'commands.txt (স্টার্টারে আছে) আর হুবহু আউটপুট'), text: `> APPEND Assalamu alaikum, team.
> APPEND The demo is on Sunday.
> APPEND Bring your laptops.
> INSERT 2 Room 402, 10 am.
> PRINT
  1| Assalamu alaikum, team.
  2| Room 402, 10 am.
  3| The demo is on Sunday.
  4| Bring your laptops.
> EDIT 3 The demo is on Monday.
> DELETE 1
> PRINT
  1| Room 402, 10 am.
  2| The demo is on Monday.
  3| Bring your laptops.
> UNDO
  undo ok
> UNDO
  undo ok
> PRINT
  1| Assalamu alaikum, team.
  2| Room 402, 10 am.
  3| The demo is on Sunday.
  4| Bring your laptops.
> REDO
  redo ok
> APPEND Thanks!
> REDO
  nothing to redo
> PRINT
  1| Assalamu alaikum, team.
  2| Room 402, 10 am.
  3| The demo is on Monday.
  4| Bring your laptops.
  5| Thanks!
> DELETE 9
  error: no line 9 (document has 5 lines)` },
    ],
    starter: [
      { name: 'commands.txt', lang: 'text', code: `APPEND Assalamu alaikum, team.
APPEND The demo is on Sunday.
APPEND Bring your laptops.
INSERT 2 Room 402, 10 am.
PRINT
EDIT 3 The demo is on Monday.
DELETE 1
PRINT
UNDO
UNDO
PRINT
REDO
APPEND Thanks!
REDO
PRINT
DELETE 9
` },
    ],
    files: [
      { name: 'editor.*', required: true, what: b('Your program: editor.c, editor.cpp or Editor.java (more files are fine).', 'তোমার প্রোগ্রাম: editor.c, editor.cpp বা Editor.java (আরও ফাইল থাকলেও চলবে)।') },
      { name: 'output.txt', required: true, what: b('Output for commands.txt and for two command files of your own (many undos in a row, edits at line 1 and the last line).', 'commands.txt আর তোমার নিজের দুটো কমান্ড ফাইলের আউটপুট (পরপর অনেক আনডু, ১ নম্বর আর শেষ লাইনে এডিট)।') },
      { name: 'README.md', required: true, what: b('Design, Big-O per command and the inverse-operation idea.', 'ডিজাইন, প্রতিটা কমান্ডের Big-O আর উল্টো অপারেশনের ধারণা।') },
    ],
    ui: [
      b('Output matches the format exactly so it can be diffed against the expected file.', 'আউটপুট ফরম্যাট হুবহু মেলে, যাতে প্রত্যাশিত ফাইলের সঙ্গে diff করা যায়।'),
      b('Unknown commands print `  error: unknown command FOO` with the list of valid commands and continue.', 'অজানা কমান্ডে বৈধ কমান্ডের তালিকাসহ `  error: unknown command FOO` প্রিন্ট করে চালিয়ে যায়।'),
      b('With no file argument the editor runs interactively with a `> ` prompt and the same messages.', 'ফাইল আর্গুমেন্ট না দিলে এডিটর `> ` প্রম্পটসহ ইন্টারঅ্যাকটিভভাবে চলে, একই মেসেজ দিয়ে।'),
    ],
    selfTest: [
      b('Diff your output with the example.', 'তোমার আউটপুট উদাহরণের সঙ্গে diff করো।'),
      b('Undo every edit back to an empty document, then redo all of them.', 'প্রতিটা এডিট আনডু করে খালি ডকুমেন্টে ফিরে যাও, তারপর সবগুলো রিডু করো।'),
      b('Run a C/C++ version under Valgrind or -fsanitize=address.', 'C/C++ সংস্করণ Valgrind বা -fsanitize=address দিয়ে চালাও।'),
    ],
    stretch: [
      b('A `GROUP … END` command that undoes several edits as one step.', 'কয়েকটা এডিট এক ধাপে আনডু করার জন্য `GROUP … END` কমান্ড।'),
      b('Limit undo history to the last 100 steps without losing O(1) push.', 'O(1) push না হারিয়ে আনডুর ইতিহাস শেষ ১০০ ধাপে সীমিত করো।'),
    ],
    rubric: [
      { id: 'behaviour', area: 'result', weight: 35, title: b('Correct editing, undo and redo', 'সঠিক এডিট, আনডু আর রিডু'),
        look: 'Output for commands.txt matches the example exactly; redo cleared by new edits; bad line numbers change nothing; own tests show deep undo/redo and boundary lines.' },
      { id: 'structures', area: 'code', weight: 30, title: b('Own linked list and stacks', 'নিজের লিংকড লিস্ট আর স্ট্যাক'),
        look: 'Doubly linked list with head/tail/count, nearer-end traversal, stacks of inverse operations (not document copies), no built-in List/ArrayList/vector for the document, memory freed.' },
      { id: 'ui', area: 'ui', weight: 15, title: b('Output and messages', 'আউটপুট আর মেসেজ'),
        look: 'Exact echo and PRINT format, helpful errors, interactive mode if done.' },
      { id: 'docs', area: 'docs', weight: 20, title: b('Complexity analysis', 'জটিলতার বিশ্লেষণ'),
        look: 'Correct Big-O for each command (APPEND O(1), INSERT/DELETE/EDIT O(n) to find + O(1) relink, UNDO/REDO same as the edit), clear argument for inverse operations vs snapshots.' },
    ],
    checks: [
      { id: 'program', rubric: 'behaviour', file: 'editor.*', test: { file: true },
        label: b('Program uploaded', 'প্রোগ্রাম আপলোড হয়েছে'),
        hint: b('Upload editor.c, editor.cpp or Editor.java.', 'editor.c, editor.cpp বা Editor.java আপলোড করো।') },
      { id: 'links', rubric: 'structures', test: { all: [r`\bprev\b|\bprevious\b`, r`\bnext\b`] },
        label: b('Nodes have prev and next links', 'নোডে prev আর next লিংক আছে'),
        hint: b('Each line node needs pointers/references to the previous and next node.', 'প্রতিটা লাইন নোডে আগের আর পরের নোডের পয়েন্টার/রেফারেন্স লাগবে।') },
      { id: 'no-builtin', rubric: 'structures', file: 'editor.*', test: { not: r`ArrayList<|LinkedList<|std::list|std::vector<std::string>|Stack<|Deque<` },
        label: b('No built-in list or stack classes', 'তৈরি লিস্ট বা স্ট্যাক ক্লাস নেই'),
        hint: b('Write your own node and stack types.', 'নিজের নোড আর স্ট্যাকের টাইপ লেখো।') },
      { id: 'sample', rubric: 'behaviour', file: 'output.txt', test: { all: [r`nothing to redo`, r`5\| Thanks!`, r`error: no line 9 \(document has 5 lines\)`] },
        label: b('Sample output matches', 'নমুনার আউটপুট মেলে'),
        hint: b('A new edit must clear the redo stack; check the last PRINT.', 'নতুন এডিট রিডু স্ট্যাক খালি করবেই; শেষ PRINT দেখো।') },
      { id: 'bigo', rubric: 'docs', file: 'README.md', test: { re: r`O\(\s*1\s*\)` },
        label: b('README gives Big-O', 'README-তে Big-O আছে'),
        hint: b('List the Big-O of every command.', 'প্রতিটা কমান্ডের Big-O লেখো।') },
    ],
    tools: b('GCC/G++ or JDK 17, or OnlineGDB. Valgrind or -fsanitize=address for C/C++.', 'GCC/G++ বা JDK 17, অথবা OnlineGDB। C/C++-এর জন্য Valgrind বা -fsanitize=address।'),
  },
};

const trie: CourseProject = {
  id: 'ds-trie-autocomplete',
  subject: 'data-structures',
  level: 'intermediate',
  free: false,
  hours: 10,
  title: b('Search-box autocomplete with a trie', 'ট্রাই দিয়ে সার্চ-বক্সের অটোকমপ্লিট'),
  summary: b(
    'Build the suggestion engine behind a search box: a trie that stores words with frequencies, returns the top k completions for a prefix, and supports adding and deleting words with node clean-up.',
    'একটা সার্চ বক্সের পেছনের সাজেশন ইঞ্জিন বানাও: একটা ট্রাই, যা শব্দ আর তার ফ্রিকোয়েন্সি রাখে, একটা prefix-এর জন্য শীর্ষ k-টা সম্পূর্ণ শব্দ দেয়, আর শব্দ যোগ ও মোছা দুটোই পারে, অপ্রয়োজনীয় নোড পরিষ্কারসহ।'),
  scenario: {
    from: b('Search team, a learning site (fictional)', 'সার্চ টিম, একটা লার্নিং সাইট (কাল্পনিক)'),
    text: b(
      'Students type “dat” and expect “data”, “database”, “date” instantly. We have the list of words people searched for and how often. We need a component that answers in microseconds, never shows a deleted word, and gives the same order every time.',
      'স্টুডেন্টরা “dat” লিখলেই সঙ্গে সঙ্গে “data”, “database”, “date” আশা করে। মানুষ কোন শব্দ কতবার খুঁজেছে, তার তালিকা আমাদের আছে। আমাদের এমন একটা কম্পোনেন্ট লাগবে, যা মাইক্রোসেকেন্ডে উত্তর দেয়, মোছা শব্দ কখনো দেখায় না, আর প্রতিবার একই ক্রম দেয়।'),
  },
  topics: [
    { label: b('Trie (prefix tree)', 'ট্রাই (prefix tree)'), track: 'data-structures', topic: 'ds-trie' },
    { label: b('Tree traversals', 'ট্রি ট্রাভার্সাল'), track: 'data-structures', topic: 'ds-tree-traversals' },
    { label: b('Priority queue', 'প্রায়োরিটি কিউ'), track: 'data-structures', topic: 'ds-priority-queue' },
    { label: b('Hash tables (for comparison)', 'হ্যাশ টেবিল (তুলনার জন্য)'), track: 'data-structures', topic: 'ds-hashing-intro' },
  ],
  deliverable: {
    goal: b(
      'Write the trie in C, C++, Java or Python (no library trie or sorted containers for the core). It loads words with counts, answers `COMPLETE prefix k`, `ADD word count`, `DELETE word` and `NODES`, and prints exactly the format below.',
      'C, C++, Java বা Python-এ ট্রাই লেখো (মূল অংশে লাইব্রেরির ট্রাই বা সাজানো কন্টেইনার না)। এটা গণনাসহ শব্দ লোড করে, আর `COMPLETE prefix k`, `ADD word count`, `DELETE word` ও `NODES`-এর উত্তর দেয়, নিচের ফরম্যাটে হুবহু।'),
    requirements: [
      b('Run as `trie words.txt queries.txt`. words.txt has `word count` per line, lower-case a–z only; reject other lines with a warning that names the line number.', 'চালাতে হবে `trie words.txt queries.txt` দিয়ে। words.txt-এর প্রতি লাইনে `word count`, শুধু ছোট হাতের a–z; অন্য লাইন লাইন নম্বরসহ একটা সতর্কবার্তা দিয়ে বাদ দাও।'),
      b('Each node has up to 26 children (array or map), an end-of-word flag and the word’s count.', 'প্রতিটা নোডের সর্বোচ্চ ২৬টা চাইল্ড (অ্যারে বা ম্যাপ), শব্দ শেষের একটা ফ্ল্যাগ আর শব্দের গণনা।'),
      b('`COMPLETE p k` prints `COMPLETE p k -> w1(c1) w2(c2) …`: the k words starting with p, most frequent first, ties alphabetical; `(none)` if there are none. A word equal to p counts.', '`COMPLETE p k` প্রিন্ট করে `COMPLETE p k -> w1(c1) w2(c2) …`: p দিয়ে শুরু k-টা শব্দ, বেশি আসাটা আগে, সমান হলে বর্ণানুক্রমে; না থাকলে `(none)`। p নিজেই একটা শব্দ হলে সেটাও গোনা হবে।'),
      b('`ADD w c` inserts w or sets its count to c (prints `ADD w c -> ok`). `DELETE w` removes w and frees every node no longer on any word’s path (`DELETE w -> ok` or `DELETE w -> not found`).', '`ADD w c` w ইনসার্ট করে বা তার গণনা c করে (প্রিন্ট করে `ADD w c -> ok`)। `DELETE w` w সরায়, আর যেসব নোড আর কোনো শব্দের পথে নেই সেগুলো free করে (`DELETE w -> ok` বা `DELETE w -> not found`)।'),
      b('`NODES` prints the number of nodes including the root.', '`NODES` রুটসহ নোডের সংখ্যা প্রিন্ট করে।'),
      b('Speed: collect completions under the prefix node only. For a large k you may keep a heap of size k. README.md gives the time of COMPLETE in terms of prefix length and subtree size.', 'গতি: শুধু prefix নোডের নিচ থেকেই সম্পূর্ণ শব্দ জোগাড় করো। বড় k-এর জন্য k মাপের একটা heap রাখতে পারো। README.md-তে prefix-এর দৈর্ঘ্য আর subtree-র মাপ দিয়ে COMPLETE-এর সময় দাও।'),
      b('Benchmark: load the 10,000-word file you generate (any word list), time 10,000 COMPLETE calls, and compare with scanning a plain list of words. Put the table in README.md.', 'বেঞ্চমার্ক: তোমার বানানো ১০,০০০ শব্দের ফাইল লোড করো (যেকোনো শব্দ তালিকা), ১০,০০০টা COMPLETE কলের সময় মাপো, আর একটা সাধারণ শব্দ তালিকা স্ক্যান করার সঙ্গে তুলনা করো। টেবিলটা README.md-তে দাও।'),
    ],
    examples: [
      { title: b('words.txt and queries.txt (in the starter): exact output', 'words.txt আর queries.txt (স্টার্টারে আছে): হুবহু আউটপুট'), text: `NODES -> 40
COMPLETE d 3 -> data(9) debug(9) dhaka(8)
COMPLETE dat 5 -> data(9) database(7) date(5) datagram(2)
COMPLETE dh 2 -> dhaka(8) dhanmondi(3)
COMPLETE x 3 -> (none)
ADD dataset 9 -> ok
COMPLETE dat 3 -> data(9) dataset(9) database(7)
DELETE database -> ok
COMPLETE data 5 -> data(9) dataset(9) datagram(2)
NODES -> 39
DELETE database -> not found` },
    ],
    starter: [
      { name: 'words.txt', lang: 'text', code: `data 9
database 7
datagram 2
date 5
dhaka 8
dhanmondi 3
dijkstra 4
dfs 6
deque 6
debug 9
` },
      { name: 'queries.txt', lang: 'text', code: `NODES
COMPLETE d 3
COMPLETE dat 5
COMPLETE dh 2
COMPLETE x 3
ADD dataset 9
COMPLETE dat 3
DELETE database
COMPLETE data 5
NODES
DELETE database
` },
    ],
    files: [
      { name: 'trie.*', required: true, what: b('Your program (trie.c, trie.cpp, Trie.java or trie.py; more files are fine).', 'তোমার প্রোগ্রাম (trie.c, trie.cpp, Trie.java বা trie.py; আরও ফাইল থাকলেও চলবে)।') },
      { name: 'output.txt', required: true, what: b('Output for the starter files and for one query file of your own.', 'স্টার্টারের ফাইল আর তোমার নিজের একটা কোয়েরি ফাইলের আউটপুট।') },
      { name: 'README.md', required: true, what: b('Node design, complexity, deletion clean-up and the benchmark table.', 'নোডের ডিজাইন, জটিলতা, মোছার সময় পরিষ্কার আর বেঞ্চমার্কের টেবিল।') },
    ],
    ui: [
      b('Each answer repeats the query so the output reads like a log.', 'প্রতিটা উত্তরে কোয়েরিটা আবার থাকে, যাতে আউটপুট একটা লগের মতো পড়া যায়।'),
      b('Bad queries (missing k, upper-case letters) print a one-line error with the line number and continue.', 'ভুল কোয়েরি (k নেই, বড় হাতের অক্ষর) লাইন নম্বরসহ এক লাইনের এরর দিয়ে চালিয়ে যায়।'),
      b('An interactive mode (no queries file) shows suggestions after every prefix you type.', 'একটা ইন্টারঅ্যাকটিভ মোড (কোয়েরি ফাইল ছাড়া) টাইপ করা প্রতিটা prefix-এর পর সাজেশন দেখায়।'),
    ],
    selfTest: [
      b('Diff with the expected output.', 'প্রত্যাশিত আউটপুটের সঙ্গে diff করো।'),
      b('Delete a word that is a prefix of another (data vs dataset) and check that the longer word survives.', 'অন্য শব্দের prefix এমন একটা শব্দ মোছো (data বনাম dataset), আর দেখো লম্বা শব্দটা থেকে যায় কি না।'),
      b('Delete every word: NODES must print 1.', 'সব শব্দ মুছে দাও: NODES ১ প্রিন্ট করবে।'),
    ],
    stretch: [
      b('A compressed trie (radix tree) and its node count for the same words.', 'একটা কম্প্রেসড ট্রাই (radix tree) আর একই শব্দে তার নোডের সংখ্যা।'),
      b('Typo tolerance: suggestions within edit distance 1 of the prefix.', 'বানান ভুল সহ্য করা: prefix থেকে edit distance ১-এর মধ্যে সাজেশন।'),
    ],
    rubric: [
      { id: 'correct', area: 'result', weight: 35, title: b('Correct suggestions', 'সঠিক সাজেশন'),
        look: 'Output matches the example exactly (ordering by count then alphabet, prefix word included, (none), updates, 40 then 39 nodes, not found).' },
      { id: 'trie', area: 'code', weight: 25, title: b('Trie implementation', 'ট্রাই ইমপ্লিমেন্টেশন'),
        look: 'Own node structure with children and end flag, completion limited to the prefix subtree, deletion frees unused nodes bottom-up, no library trie/sorted container for the core.' },
      { id: 'perf', area: 'result', weight: 15, title: b('Benchmark', 'বেঞ্চমার্ক'),
        look: 'Fair benchmark on 10,000 words vs linear scan, with numbers and a sensible conclusion.' },
      { id: 'ui', area: 'ui', weight: 10, title: b('Output and errors', 'আউটপুট আর এরর'),
        look: 'Log-style output, helpful line-numbered errors, interactive mode if done.' },
      { id: 'docs', area: 'docs', weight: 15, title: b('README and complexity', 'README আর জটিলতা'),
        look: 'Correct complexity (O(p) to reach the node, plus subtree walk / heap of k), memory trade-offs of arrays vs maps, deletion explained.' },
    ],
    checks: [
      { id: 'program', rubric: 'trie', file: 'trie.*', test: { file: true },
        label: b('Program uploaded', 'প্রোগ্রাম আপলোড হয়েছে'),
        hint: b('Upload trie.c, trie.cpp, Trie.java or trie.py.', 'trie.c, trie.cpp, Trie.java বা trie.py আপলোড করো।') },
      { id: 'children', rubric: 'trie', file: 'trie.*', test: { re: r`child|children|\[\s*26\s*\]` },
        label: b('Nodes keep children', 'নোড চাইল্ড রাখে'),
        hint: b('Give each node an array of 26 children or a map from letter to child.', 'প্রতিটা নোডকে ২৬টা চাইল্ডের একটা অ্যারে বা অক্ষর থেকে চাইল্ডের একটা ম্যাপ দাও।') },
      { id: 'sample', rubric: 'correct', file: 'output.txt', test: { all: [r`COMPLETE d 3 -> data\(9\) debug\(9\) dhaka\(8\)`, r`COMPLETE dat 3 -> data\(9\) dataset\(9\) database\(7\)`, r`NODES -> 39`] },
        label: b('Sample output matches', 'নমুনার আউটপুট মেলে'),
        hint: b('Sort by count descending, then alphabetically; count nodes including the root.', 'গণনা বড় থেকে ছোট, তারপর বর্ণানুক্রমে সাজাও; রুটসহ নোড গোনো।') },
      { id: 'notfound', rubric: 'correct', file: 'output.txt', test: { re: r`not found` },
        label: b('Deleting a missing word is handled', 'নেই এমন শব্দ মোছা সামলানো হয়েছে'),
        hint: b('DELETE of a word that is not stored prints “not found”.', 'রাখা নেই এমন শব্দ DELETE করলে “not found” প্রিন্ট হবে।') },
      { id: 'bench', rubric: 'perf', file: 'README.md', test: { re: r`10,?000` },
        label: b('Benchmark on 10,000 words reported', '১০,০০০ শব্দের বেঞ্চমার্ক দেওয়া আছে'),
        hint: b('Time 10,000 COMPLETE calls against a linear scan and add the table.', '১০,০০০টা COMPLETE কল linear scan-এর সঙ্গে মেপে টেবিল দাও।') },
    ],
    tools: b('Any of C, C++, Java or Python on your computer or OnlineGDB.', 'তোমার কম্পিউটারে বা OnlineGDB-তে C, C++, Java বা Python-এর যেকোনোটা।'),
  },
};

const triage: CourseProject = {
  id: 'ds-triage-heap',
  subject: 'data-structures',
  level: 'advanced',
  free: false,
  hours: 12,
  title: b('Emergency triage queue: a heap with updatable priorities', 'জরুরি ট্রায়াজ কিউ: আপডেট করা যায় এমন প্রায়োরিটির হিপ'),
  summary: b(
    'Implement an array-based binary heap plus a position map, so a hospital can always treat the most urgent patient next and change a patient’s severity in O(log n), then prove the heap stays valid.',
    'একটা অ্যারে-ভিত্তিক binary heap আর একটা position map বানাও, যাতে হাসপাতাল সবসময় সবচেয়ে জরুরি রোগীকে আগে দেখতে পারে আর O(log n)-এ রোগীর গুরুত্ব বদলাতে পারে; তারপর প্রমাণ করো heap সবসময় ঠিক থাকে।'),
  scenario: {
    from: b('Emergency department coordinator, a district hospital (fictional)', 'জরুরি বিভাগের সমন্বয়ক, একটা জেলা হাসপাতাল (কাল্পনিক)'),
    text: b(
      'Patients are seen in order of severity, and among equal severity, whoever came first. A patient’s condition can get worse while waiting, and then they must move up at once. On busy nights we have hundreds waiting, so scanning the whole list every time is too slow and error-prone.',
      'রোগীদের দেখা হয় গুরুত্ব অনুযায়ী, আর সমান গুরুত্বে যে আগে এসেছে সে আগে। অপেক্ষার সময় রোগীর অবস্থা খারাপ হতে পারে, তখন তাকে সঙ্গে সঙ্গে ওপরে তুলতে হবে। ব্যস্ত রাতে শত শত মানুষ অপেক্ষায় থাকে, তাই প্রতিবার পুরো তালিকা ঘাঁটা খুব ধীর আর ভুল হওয়ার ঝুঁকি বেশি।'),
  },
  topics: [
    { label: b('Binary heap', 'বাইনারি হিপ'), track: 'data-structures', topic: 'ds-heap' },
    { label: b('Priority queue', 'প্রায়োরিটি কিউ'), track: 'data-structures', topic: 'ds-priority-queue' },
    { label: b('Hash tables', 'হ্যাশ টেবিল'), track: 'data-structures', topic: 'ds-hashing-intro' },
    { label: b('Heap sort', 'হিপ সর্ট'), track: 'algorithms', topic: 'algo-heap-sort' },
  ],
  deliverable: {
    goal: b(
      'Write the triage queue in C, C++, Java or Python with your own heap (no PriorityQueue/heapq). A patient ranks higher with greater severity (1–5); ties go to the earlier arrival. A map from name to heap index makes UPDATE O(log n). Commands come from a file; output must match the example.',
      'নিজের heap দিয়ে (PriorityQueue/heapq না) C, C++, Java বা Python-এ ট্রায়াজ কিউ লেখো। গুরুত্ব (১–৫) বেশি হলে রোগী ওপরে; সমান হলে আগে আসা জন। নাম থেকে heap index-এর একটা ম্যাপ UPDATE-কে O(log n) করে। কমান্ড আসবে একটা ফাইল থেকে; আউটপুট উদাহরণের সঙ্গে মিলতে হবে।'),
    requirements: [
      b('Commands: `ARRIVE name severity`, `TREAT`, `UPDATE name severity`, `LIST`. Arrival order is a counter that increases with each ARRIVE; UPDATE keeps the original arrival.', 'কমান্ড: `ARRIVE name severity`, `TREAT`, `UPDATE name severity`, `LIST`। আগমনের ক্রম হলো একটা কাউন্টার, যা প্রতিটা ARRIVE-এ বাড়ে; UPDATE আগের আগমনের ক্রমই রাখে।'),
      b('The heap is an array; parent of i is (i−1)/2. ARRIVE = insert + sift up; TREAT = remove root + sift down; UPDATE = change severity, then sift up or down. Keep the name → index map correct after every swap.', 'heap একটা অ্যারে; i-এর parent (i−1)/2। ARRIVE = insert + sift up; TREAT = root সরানো + sift down; UPDATE = গুরুত্ব বদলানো, তারপর sift up বা down। প্রতিটা swap-এর পর name → index ম্যাপ ঠিক রাখো।'),
      b('TREAT prints ` TREAT -> Name (severity S)` or ` TREAT -> no patients waiting`. LIST prints ` LIST -> [Name:S, …]` in treatment order without changing the heap. Errors: ARRIVE of a name already waiting, UPDATE of a name not waiting, a severity outside 1–5.', 'TREAT প্রিন্ট করে ` TREAT -> Name (severity S)` বা ` TREAT -> no patients waiting`। LIST heap না বদলে চিকিৎসার ক্রমে ` LIST -> [Name:S, …]` প্রিন্ট করে। এরর: আগে থেকেই অপেক্ষায় আছে এমন নামের ARRIVE, অপেক্ষায় নেই এমন নামের UPDATE, ১–৫-এর বাইরের গুরুত্ব।'),
      b('`--check` verifies the heap property and the map after every command and stops with a clear message if either is broken.', '`--check` প্রতিটা কমান্ডের পর heap-এর নিয়ম আর ম্যাপ যাচাই করে, আর কোনোটা ভাঙলে স্পষ্ট মেসেজ দিয়ে থেমে যায়।'),
      b('Random test: 100,000 random operations with --check on, compared against a simple sorted-list version; report agreement and the time of both.', 'র‍্যান্ডম টেস্ট: --check চালু রেখে ১,০০,০০০টা র‍্যান্ডম অপারেশন, একটা সাধারণ sorted-list সংস্করণের সঙ্গে তুলনা; দুটো কতটা মেলে আর দুটোর সময় জানাও।'),
      b('README.md: Big-O of each command for the heap and the sorted list, and why the position map is needed.', 'README.md: heap আর sorted list-এ প্রতিটা কমান্ডের Big-O, আর position map কেন লাগে।'),
    ],
    examples: [
      { title: b('triage.txt (in the starter): exact output', 'triage.txt (স্টার্টারে আছে): হুবহু আউটপুট'), text: ` TREAT -> Sumi (severity 4)
 TREAT -> Nila (severity 5)
 TREAT -> Karim (severity 4)
 LIST -> [Tito:3, Rahim:2]
 TREAT -> Tito (severity 3)
 TREAT -> Rahim (severity 2)
 TREAT -> no patients waiting` },
    ],
    starter: [
      { name: 'triage.txt', lang: 'text', note: b('Sumi arrived before Karim, so she is treated first at equal severity; Nila jumps the queue after her update.', 'সুমি কারিমের আগে এসেছে, তাই সমান গুরুত্বে সে আগে; আপডেটের পর নীলা লাইনের সামনে চলে যায়।'), code: `ARRIVE Rahim 2
ARRIVE Sumi 4
ARRIVE Karim 4
ARRIVE Nila 1
TREAT
UPDATE Nila 5
ARRIVE Tito 3
TREAT
TREAT
LIST
TREAT
TREAT
TREAT
` },
    ],
    files: [
      { name: 'triage.*', required: true, what: b('Your program (more files are fine).', 'তোমার প্রোগ্রাম (আরও ফাইল থাকলেও চলবে)।') },
      { name: 'output.txt', required: true, what: b('Output for triage.txt and for an error-case file of your own.', 'triage.txt আর তোমার নিজের একটা এরর-কেস ফাইলের আউটপুট।') },
      { name: 'random-test.txt', required: true, what: b('Results of the 100,000-operation comparison with timings.', '১,০০,০০০ অপারেশনের তুলনার ফলাফল, সময়সহ।') },
      { name: 'README.md', required: true, what: b('Design, Big-O table and the position-map explanation.', 'ডিজাইন, Big-O টেবিল আর position map-এর ব্যাখ্যা।') },
    ],
    ui: [
      b('Every command produces at most one line, so a nurse can scan the log quickly.', 'প্রতিটা কমান্ড সর্বোচ্চ এক লাইন দেয়, যাতে একজন নার্স দ্রুত লগে চোখ বোলাতে পারেন।'),
      b('Errors say what to do: “Rahim is already waiting. Use UPDATE to change severity.”', 'এরর বলে কী করতে হবে: “রহিম আগে থেকেই অপেক্ষায় আছেন। গুরুত্ব বদলাতে UPDATE ব্যবহার করো।”'),
      b('`--show` draws the heap as an indented tree after each command for debugging.', '`--show` ডিবাগের জন্য প্রতিটা কমান্ডের পর heap-টাকে ইন্ডেন্ট করা ট্রি হিসেবে আঁকে।'),
    ],
    selfTest: [
      b('Diff with the expected output.', 'প্রত্যাশিত আউটপুটের সঙ্গে diff করো।'),
      b('Lower a severity (UPDATE to a smaller number) and check the patient moves down.', 'গুরুত্ব কমাও (ছোট সংখ্যায় UPDATE), আর দেখো রোগী নিচে নামে কি না।'),
      b('Run the random test with --check on.', '--check চালু রেখে র‍্যান্ডম টেস্ট চালাও।'),
    ],
    stretch: [
      b('Ageing: every 30 minutes of waiting adds 1 to effective severity (max 5).', 'অপেক্ষার বয়স: প্রতি ৩০ মিনিট অপেক্ষায় কার্যকর গুরুত্ব ১ করে বাড়ে (সর্বোচ্চ ৫)।'),
      b('A d-ary heap (d = 4) and a speed comparison.', 'একটা d-ary heap (d = ৪) আর গতির তুলনা।'),
    ],
    rubric: [
      { id: 'correct', area: 'result', weight: 30, title: b('Correct treatment order', 'চিকিৎসার সঠিক ক্রম'),
        look: 'Output matches the example; ties by arrival; UPDATE keeps arrival; LIST does not change the heap; errors handled.' },
      { id: 'heap', area: 'code', weight: 30, title: b('Heap and position map', 'Heap আর position map'),
        look: 'Own array heap with sift up/down, map updated on every swap, UPDATE in O(log n) choosing the right direction, no library priority queue, --check implemented.' },
      { id: 'testing', area: 'result', weight: 15, title: b('Random testing', 'র‍্যান্ডম টেস্টিং'),
        look: '100,000 random operations compared with a reference version, agreement reported, timings sensible.' },
      { id: 'ui', area: 'ui', weight: 10, title: b('Output and messages', 'আউটপুট আর মেসেজ'),
        look: 'One line per command, actionable errors, --show tree if done.' },
      { id: 'docs', area: 'docs', weight: 15, title: b('Analysis', 'বিশ্লেষণ'),
        look: 'Correct Big-O table for heap vs sorted list, clear reason the position map is needed for decrease/increase-key.' },
    ],
    checks: [
      { id: 'program', rubric: 'heap', file: 'triage.*', test: { file: true },
        label: b('Program uploaded', 'প্রোগ্রাম আপলোড হয়েছে'),
        hint: b('Upload triage.c, triage.cpp, Triage.java or triage.py.', 'triage.c, triage.cpp, Triage.java বা triage.py আপলোড করো।') },
      { id: 'no-lib', rubric: 'heap', file: 'triage.*', test: { not: r`PriorityQueue|heapq|priority_queue|make_heap` },
        label: b('No library priority queue', 'লাইব্রেরির প্রায়োরিটি কিউ নেই'),
        hint: b('Implement sift up and sift down yourself on an array.', 'একটা অ্যারের ওপর sift up আর sift down নিজে লেখো।') },
      { id: 'sift', rubric: 'heap', file: 'triage.*', test: { re: r`sift|heapify|bubble_?up|bubble_?down|percolate` },
        label: b('Has sift-up/sift-down routines', 'sift-up/sift-down রুটিন আছে'),
        hint: b('Write separate sift_up and sift_down functions.', 'আলাদা sift_up আর sift_down ফাংশন লেখো।') },
      { id: 'sample', rubric: 'correct', file: 'output.txt', test: { all: [r`TREAT -> Sumi \(severity 4\)`, r`TREAT -> Nila \(severity 5\)`, r`LIST -> \[Tito:3, Rahim:2\]`] },
        label: b('Sample output matches', 'নমুনার আউটপুট মেলে'),
        hint: b('Break ties by arrival; UPDATE must sift Nila up to the root.', 'আগমন দিয়ে সমতা ভাঙো; UPDATE নীলাকে sift up করে root-এ তুলবে।') },
      { id: 'random', rubric: 'testing', file: 'random-test.txt', test: { re: r`100,?000` },
        label: b('Random test results included', 'র‍্যান্ডম টেস্টের ফলাফল আছে'),
        hint: b('Run 100,000 random operations against a simple version and report the result.', 'একটা সাধারণ সংস্করণের সঙ্গে ১,০০,০০০ র‍্যান্ডম অপারেশন চালিয়ে ফলাফল জানাও।') },
    ],
    tools: b('Any of C, C++, Java or Python; a timer (time, System.nanoTime or time.perf_counter).', 'C, C++, Java বা Python-এর যেকোনোটা; একটা টাইমার (time, System.nanoTime বা time.perf_counter)।'),
  },
};

export const DATA_STRUCTURES: CourseProject[] = [editor, trie, triage];
