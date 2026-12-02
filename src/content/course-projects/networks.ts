// Computer Networks: addressing (subnet planner), the transport layer and sockets
// (chat server with its own protocol), and reliable transfer (Go-Back-N over UDP).
// Every sample output below was produced by a reference solution.

import { b, r, type CourseProject } from './types.ts';

const subnet: CourseProject = {
  id: 'cn-subnet-planner',
  subject: 'networks',
  level: 'core',
  free: true,
  hours: 6,
  title: b('Campus subnet planner', 'ক্যাম্পাস সাবনেট প্ল্যানার'),
  summary: b(
    'A command-line tool that does IPv4 subnet maths with bit operations: details of any address and prefix, and a VLSM plan that splits one block among labs, offices and links.',
    'বিট অপারেশন দিয়ে IPv4 সাবনেটের হিসাব করে এমন একটা কমান্ড-লাইন টুল: যেকোনো address আর prefix-এর বিস্তারিত তথ্য, আর একটা VLSM প্ল্যান, যা একটা ব্লককে ল্যাব, অফিস আর লিংকের মধ্যে ভাগ করে।'),
  scenario: {
    from: b('Campus IT office', 'ক্যাম্পাস আইটি অফিস'),
    text: b(
      'Our campus got the block 10.20.0.0/22 for the new academic building. Every term someone plans the subnets on paper and we end up with overlapping ranges. We need a small tool anyone in the office can run: give it the block and how many hosts each room needs, and it prints the plan. It should also explain any single address when a student reports a network problem.',
      'নতুন একাডেমিক ভবনের জন্য আমাদের ক্যাম্পাস 10.20.0.0/22 ব্লকটা পেয়েছে। প্রতি টার্মে কেউ একজন কাগজে-কলমে সাবনেট ভাগ করে, আর শেষে রেঞ্জগুলো একটার ওপর আরেকটা পড়ে যায়। আমাদের এমন একটা ছোট টুল লাগবে, যা অফিসের যে কেউ চালাতে পারবে: ব্লক আর প্রতিটা রুমে কয়টা হোস্ট লাগবে দিলে টুলটা প্ল্যান প্রিন্ট করবে। কোনো স্টুডেন্ট নেটওয়ার্ক সমস্যার কথা জানালে একটা নির্দিষ্ট address-এর ব্যাখ্যাও যেন দিতে পারে।'),
  },
  topics: [
    { label: b('IPv4 addresses, classes and private ranges', 'IPv4 address, ক্লাস আর প্রাইভেট রেঞ্জ') },
    { label: b('Subnet masks and CIDR prefixes', 'সাবনেট মাস্ক আর CIDR prefix') },
    { label: b('VLSM (variable-length subnet masks)', 'VLSM (ভ্যারিয়েবল-লেংথ সাবনেট মাস্ক)') },
    { label: b('Bitwise operators', 'বিটওয়াইজ অপারেটর'), track: 'c', topic: 'c-bitwise-operators' },
    { label: b('Command-line arguments', 'কমান্ড-লাইন আর্গুমেন্ট'), track: 'c', topic: 'c-command-line-arguments' },
  ],
  deliverable: {
    goal: b(
      'Build `subnet` in Python 3, C or Java with two commands. `info` explains one address with its prefix. `vlsm` splits a network block among named subnets, largest first. All address maths must use integers and bit operations (shifts and masks). The `ipaddress` module, or any IP library, is not allowed in your program, but you may use it to check your answers.',
      'Python 3, C বা Java-তে দুটো কমান্ডসহ `subnet` বানাও। `info` একটা address-কে তার prefix-সহ ব্যাখ্যা করে। `vlsm` একটা নেটওয়ার্ক ব্লককে নাম দেওয়া সাবনেটগুলোর মধ্যে ভাগ করে, সবচেয়ে বড়টা আগে। address-এর সব হিসাব integer আর বিট অপারেশন (shift আর mask) দিয়ে করতে হবে। প্রোগ্রামে `ipaddress` মডিউল বা কোনো IP লাইব্রেরি চলবে না, তবে উত্তর মিলিয়ে দেখতে ওটা ব্যবহার করতে পারো।'),
    requirements: [
      b('Run it as `python subnet.py info <ip>/<prefix>` and `python subnet.py vlsm <network>/<prefix> <Name>:<hosts> …` (C: `./subnet info …`, Java: `java Subnet info …`).',
        'এভাবে চালানো যাবে: `python subnet.py info <ip>/<prefix>` আর `python subnet.py vlsm <network>/<prefix> <Name>:<hosts> …` (C-তে `./subnet info …`, Java-তে `java Subnet info …`)।'),
      b('Keep each address as one 32-bit integer. mask = ones in the top `prefix` bits; network = ip AND mask; broadcast = network OR (NOT mask). Use shifts and masks, not string tricks.',
        'প্রতিটা address একটা 32-bit integer হিসেবে রাখো। mask = ওপরের `prefix`টা বিটে 1; network = ip AND mask; broadcast = network OR (NOT mask)। স্ট্রিংয়ের কারসাজি না, shift আর mask ব্যবহার করো।'),
      b('`info` prints exactly ten labelled lines in this order: Address, Network (with /prefix), Subnet mask, Wildcard, Broadcast, First host, Last host, Usable hosts, Class (A–E by the first octet), Private (yes for 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16, otherwise no). Labels are left-aligned in a 13-character column, as in the example.',
        '`info` ঠিক এই ক্রমে দশটা লেবেলসহ লাইন প্রিন্ট করবে: Address, Network (/prefix-সহ), Subnet mask, Wildcard, Broadcast, First host, Last host, Usable hosts, Class (প্রথম octet দেখে A–E), Private (10.0.0.0/8, 172.16.0.0/12 আর 192.168.0.0/16 হলে yes, নইলে no)। উদাহরণের মতো লেবেলগুলো ১৩ অক্ষরের একটা কলামে বাঁ দিকে সাজানো থাকবে।'),
      b('For /31 print both addresses as hosts and 2 usable hosts; for /32 print the one address as first and last host and 1 usable host. For both, print `n/a` as the broadcast.',
        '/31 হলে দুটো address-ই হোস্ট আর usable hosts 2 দেখাও; /32 হলে একমাত্র address-টাই first আর last host, usable hosts 1। দুটোতেই broadcast হিসেবে `n/a` লেখো।'),
      b('`vlsm` sorts requests by hosts needed, largest first (equal requests keep their input order). Each gets the smallest block with at least hosts + 2 addresses (the smallest is /30), and blocks are placed one after another from the network address.',
        '`vlsm` রিকোয়েস্টগুলো দরকারি হোস্টের সংখ্যা ধরে সাজাবে, বড়টা আগে (সমান হলে ইনপুটের ক্রম থাকবে)। প্রত্যেকটা এমন সবচেয়ে ছোট ব্লক পাবে, যাতে অন্তত hosts + 2টা address আছে (সবচেয়ে ছোট /30), আর ব্লকগুলো network address থেকে শুরু করে একটার পর একটা বসবে।'),
      b('`vlsm` prints a table with the columns Subnet, Hosts needed, Prefix, Network, First host, Last host, Broadcast, Usable, then one summary line: `Used U of T addresses (P%). Next free address: A`, with P to one decimal place.',
        '`vlsm` এই কলামগুলোসহ একটা টেবিল প্রিন্ট করবে: Subnet, Hosts needed, Prefix, Network, First host, Last host, Broadcast, Usable, তারপর একটা সারাংশ লাইন: `Used U of T addresses (P%). Next free address: A`, যেখানে P দশমিকের পর এক ঘর পর্যন্ত।'),
      b('If the block given to `vlsm` has host bits set (for example 10.20.1.5/22), use the real network address and first print one line: `Warning: 10.20.1.5/22 is not a network address; using 10.20.0.0/22.`',
        '`vlsm`-কে দেওয়া ব্লকে হোস্ট বিট সেট থাকলে (যেমন 10.20.1.5/22) আসল network address ব্যবহার করো, আর শুরুতে একটা লাইন প্রিন্ট করো: `Warning: 10.20.1.5/22 is not a network address; using 10.20.0.0/22.`'),
      b('Reject bad input with one line starting `Error:` that says what is wrong, then exit with status 1: an octet above 255, the wrong number of octets, a missing or out-of-range prefix, a request not written as Name:hosts, hosts below 1, or requests needing more addresses than the block has (say how many are needed and how many exist).',
        'ভুল ইনপুটে `Error:` দিয়ে শুরু হওয়া একটা লাইনে কী ভুল তা বলো, তারপর status 1 দিয়ে বের হয়ে যাও: ২৫৫-এর বেশি octet, octet-এর সংখ্যা ভুল, prefix নেই বা সীমার বাইরে, রিকোয়েস্ট Name:hosts আকারে লেখা না, hosts ১-এর কম, অথবা ব্লকে যত address আছে রিকোয়েস্টগুলোর তার চেয়ে বেশি লাগে (কত লাগবে আর কত আছে, দুটোই বলো)।'),
      b('With no arguments or with `--help`, print a short usage text with one example of each command and exit with status 2.',
        'কোনো আর্গুমেন্ট না দিলে বা `--help` দিলে, প্রতিটা কমান্ডের একটা করে উদাহরণসহ ছোট একটা usage লেখা প্রিন্ট করো, আর status 2 দিয়ে বের হও।'),
      b('Keep parsing, maths and printing in separate functions (for example parse_ip, prefix_mask, network_of, broadcast_of, plan_vlsm, print_table).',
        'পার্সিং, হিসাব আর প্রিন্টিং আলাদা ফাংশনে রাখো (যেমন parse_ip, prefix_mask, network_of, broadcast_of, plan_vlsm, print_table)।'),
    ],
    examples: [
      { title: b('info: a host in a /26', 'info: একটা /26-এর হোস্ট'), text: `$ python subnet.py info 192.168.10.77/26
Address       192.168.10.77
Network       192.168.10.64/26
Subnet mask   255.255.255.192
Wildcard      0.0.0.63
Broadcast     192.168.10.127
First host    192.168.10.65
Last host     192.168.10.126
Usable hosts  62
Class         C
Private       yes` },
      { title: b('vlsm: the academic building', 'vlsm: একাডেমিক ভবন'), text: `$ python subnet.py vlsm 10.20.0.0/22 CSE-Lab:200 EEE-Lab:100 Library:50 Office:20 WAN-1:2
Subnet     Hosts needed  Prefix  Network          First host      Last host       Broadcast       Usable
CSE-Lab    200           /24     10.20.0.0        10.20.0.1       10.20.0.254     10.20.0.255     254
EEE-Lab    100           /25     10.20.1.0        10.20.1.1       10.20.1.126     10.20.1.127     126
Library    50            /26     10.20.1.128      10.20.1.129     10.20.1.190     10.20.1.191     62
Office     20            /27     10.20.1.192      10.20.1.193     10.20.1.222     10.20.1.223     30
WAN-1      2             /30     10.20.1.224      10.20.1.225     10.20.1.226     10.20.1.227     2
Used 484 of 1024 addresses (47.3%). Next free address: 10.20.1.228` },
      { title: b('Errors', 'এরর'), text: `$ python subnet.py info 300.1.1.1/24
Error: 300 is not a valid octet (0-255)
$ echo $?
1
$ python subnet.py vlsm 10.20.0.0/22 Big:1000 Lab:200
Error: the requests need 1280 addresses but 10.20.0.0/22 has only 1024
$ python subnet.py info 192.168.1.10
Error: 192.168.1.10 has no prefix length; write it like 192.168.1.0/24` },
    ],
    starter: [
      { name: 'tests.txt', lang: 'text', note: b('Paste each command and its exact output under it.', 'প্রতিটা কমান্ড আর তার ঠিক আউটপুট নিচে পেস্ট করো।'), code: `# Required runs: paste each command, then its exact output.
python subnet.py info 192.168.10.77/26
python subnet.py info 172.16.5.200/20
python subnet.py info 10.0.0.1/31
python subnet.py vlsm 10.20.0.0/22 CSE-Lab:200 EEE-Lab:100 Library:50 Office:20 WAN-1:2
python subnet.py vlsm 10.20.1.5/22 Lab:60
python subnet.py vlsm 10.20.0.0/22 Big:1000 Lab:200
python subnet.py info 300.1.1.1/24
python subnet.py --help

# Your own runs (at least five). Add a one-line note saying what each one tests.` },
    ],
    files: [
      { name: 'subnet.*', required: true, what: b('Your program: subnet.py, subnet.c or Subnet.java (one file).', 'তোমার প্রোগ্রাম: subnet.py, subnet.c বা Subnet.java (একটা ফাইল)।') },
      { name: 'tests.txt', required: true, what: b('Every required run from the starter with its exact output, plus at least five runs of your own.', 'স্টার্টারের প্রতিটা দরকারি রান আর তার ঠিক আউটপুট, সঙ্গে তোমার নিজের অন্তত পাঁচটা রান।') },
      { name: 'README.md', required: true, what: b('How to run it; how you compute network and broadcast with bit operations; how VLSM placement works.', 'কীভাবে চালাতে হয়; বিট অপারেশন দিয়ে network আর broadcast কীভাবে বের করো; VLSM-এ ব্লক কীভাবে বসে।') },
      { name: 'screenshot*', required: true, what: b('A terminal screenshot showing the vlsm table and one error.', 'vlsm টেবিল আর একটা এরর দেখা যায় এমন একটা টার্মিনাল স্ক্রিনশট।') },
    ],
    ui: [
      b('Columns line up in the vlsm table whatever the subnet names are (pad to the longest name).', 'সাবনেটের নাম যা-ই হোক, vlsm টেবিলের কলামগুলো সোজা থাকবে (সবচেয়ে লম্বা নাম ধরে ফাঁকা জায়গা দাও)।'),
      b('Error messages say what is wrong and how to fix it, like “Error: 300 is not a valid octet (0-255)”.', 'এরর মেসেজ বলবে কী ভুল আর কীভাবে ঠিক করতে হবে, যেমন “Error: 300 is not a valid octet (0-255)”।'),
      b('`--help` shows both commands with one real example each.', '`--help` দুটো কমান্ড দেখাবে, প্রত্যেকটার একটা করে আসল উদাহরণসহ।'),
      b('Output holds only the result: no debug prints, and warnings start with “Warning:”.', 'আউটপুটে শুধু ফলাফল থাকবে: কোনো ডিবাগ প্রিন্ট না, আর সতর্কবার্তা “Warning:” দিয়ে শুরু হবে।'),
    ],
    selfTest: [
      b('Compare every `info` line with Python’s ipaddress module for at least three addresses.', 'অন্তত তিনটা address-এর জন্য `info`-এর প্রতিটা লাইন Python-এর ipaddress মডিউলের সঙ্গে মিলিয়ে দেখো।'),
      b('Try requests that fill the block exactly (1024 addresses), then one more host than fits.', 'এমন রিকোয়েস্ট দাও যাতে ব্লক ঠিক ভরে যায় (১০২৪টা address), তারপর আঁটে না এমন একটা হোস্ট বেশি দাও।'),
      b('Use subnet names of different lengths and check the table stays aligned.', 'বিভিন্ন দৈর্ঘ্যের সাবনেট নাম দিয়ে দেখো টেবিল সোজা থাকে কি না।'),
      b('Check the exit status after an error: `echo $?` (Linux/macOS) or `echo %errorlevel%` (Windows).', 'এররের পর exit status দেখো: `echo $?` (Linux/macOS) বা `echo %errorlevel%` (Windows)।'),
    ],
    stretch: [
      b('Add `split <network>/<prefix> <n>` that cuts a block into n equal subnets.', '`split <network>/<prefix> <n>` যোগ করো, যা একটা ব্লককে n-টা সমান সাবনেটে কাটে।'),
      b('Add `--csv` to print the vlsm plan as CSV for a spreadsheet.', 'স্প্রেডশিটের জন্য vlsm প্ল্যান CSV আকারে দিতে `--csv` যোগ করো।'),
      b('Support IPv6 in `info` with 128-bit integers.', '128-bit integer দিয়ে `info`-তে IPv6 চালু করো।'),
    ],
    rubric: [
      { id: 'correct', area: 'result', weight: 35, title: b('Correct subnet maths', 'সঠিক সাবনেট হিসাব'),
        look: 'info and vlsm outputs match the brief exactly for the required runs (tests.txt), including /31 and /32 rules, host bits set, ties kept in input order, blocks of at least hosts+2 (min /30). Maths done with integer shifts/masks; using ipaddress or any IP library in the program caps this at 30.' },
      { id: 'validation', area: 'result', weight: 15, title: b('Input checking', 'ইনপুট যাচাই'),
        look: 'Rejects every bad input listed in requirement 8 with a specific "Error:" line and exit status 1; usage on no args/--help with exit 2; warns when host bits are set. Deduct for crashes/tracebacks on bad input.' },
      { id: 'cli', area: 'ui', weight: 20, title: b('Command-line interface', 'কমান্ড-লাইন ইন্টারফেস'),
        look: 'Table aligned for any name length, exact labels and order, helpful error and usage text with real examples, no debug noise, consistent formatting; judge the screenshot if visible.' },
      { id: 'code', area: 'code', weight: 15, title: b('Code structure', 'কোডের গঠন'),
        look: 'Separate functions for parsing, maths and printing; no repeated logic; named constants; short comments explaining the bit tricks; readable names.' },
      { id: 'tests', area: 'docs', weight: 15, title: b('Testing and README', 'টেস্টিং আর README'),
        look: 'tests.txt contains all 8 required runs with real outputs plus at least 5 own runs with notes (edge cases like /0, /32, exact fit); README explains how to run, the AND/OR/NOT mask logic and largest-first VLSM placement.' },
    ],
    checks: [
      { id: 'program', rubric: 'correct', file: 'subnet.*', test: { file: true },
        label: b('Program file uploaded (subnet.py, subnet.c or Subnet.java)', 'প্রোগ্রাম ফাইল আপলোড হয়েছে (subnet.py, subnet.c বা Subnet.java)'),
        hint: b('Upload your program named subnet.py, subnet.c or Subnet.java.', 'তোমার প্রোগ্রাম subnet.py, subnet.c বা Subnet.java নামে আপলোড করো।') },
      { id: 'no-ip-library', rubric: 'correct', file: 'subnet.*', test: { not: r`^\s*(import\s+ipaddress|from\s+ipaddress|import\s+java\.net\.Inet|#include\s*<arpa/inet\.h>)` },
        label: b('Does not use an IP library', 'কোনো IP লাইব্রেরি ব্যবহার করেনি'),
        hint: b('Remove ipaddress / inet helpers and compute with shifts and masks; use the library only to check answers outside your program.', 'ipaddress / inet সহায়ক সরিয়ে shift আর mask দিয়ে হিসাব করো; লাইব্রেরি শুধু প্রোগ্রামের বাইরে উত্তর মেলাতে ব্যবহার করো।') },
      { id: 'bit-ops', rubric: 'code', file: 'subnet.*', test: { re: r`<<|>>` },
        label: b('Uses bit shifts for masks', 'mask বানাতে বিট shift ব্যবহার করেছে'),
        hint: b('Build the mask with shifts, e.g. (0xFFFFFFFF << (32 - prefix)) & 0xFFFFFFFF.', 'shift দিয়ে mask বানাও, যেমন (0xFFFFFFFF << (32 - prefix)) & 0xFFFFFFFF।') },
      { id: 'vlsm', rubric: 'correct', file: 'subnet.*', test: { re: r`vlsm` },
        label: b('Has the vlsm command', 'vlsm কমান্ড আছে'),
        hint: b('Add the vlsm command described in requirements 5 and 6.', '৫ আর ৬ নম্বর চাহিদায় বলা vlsm কমান্ড যোগ করো।') },
      { id: 'errors', rubric: 'validation', file: 'subnet.*', test: { re: r`Error:` },
        label: b('Prints error lines that start with “Error:”', '“Error:” দিয়ে শুরু হওয়া এরর লাইন প্রিন্ট করে'),
        hint: b('Catch bad input and print one line starting “Error:” instead of a crash.', 'ভুল ইনপুট ধরে ক্র্যাশের বদলে “Error:” দিয়ে শুরু হওয়া একটা লাইন প্রিন্ট করো।') },
      { id: 'run-info', rubric: 'tests', file: 'tests.txt', test: { all: [r`192\.168\.10\.127`, r`172\.16\.15\.255`] },
        label: b('tests.txt has the info sample runs', 'tests.txt-এ info-এর নমুনা রান আছে'),
        hint: b('Run the required info commands and paste their exact output into tests.txt.', 'দরকারি info কমান্ডগুলো চালিয়ে ঠিক আউটপুট tests.txt-এ পেস্ট করো।') },
      { id: 'run-vlsm', rubric: 'tests', file: 'tests.txt', test: { re: r`10\.20\.1\.224` },
        label: b('tests.txt has the vlsm sample run', 'tests.txt-এ vlsm-এর নমুনা রান আছে'),
        hint: b('Paste the output of the academic-building vlsm run (WAN-1 should get 10.20.1.224/30).', 'একাডেমিক ভবনের vlsm রানের আউটপুট পেস্ট করো (WAN-1 পাবে 10.20.1.224/30)।') },
      { id: 'readme', rubric: 'tests', file: 'README.md', test: { re: r`usage|how to run|python3? subnet|gcc|javac|\./subnet` },
        label: b('README explains how to run it', 'README-তে চালানোর নিয়ম আছে'),
        hint: b('Add a “How to run” section with the exact commands.', 'ঠিক কমান্ডসহ একটা “How to run” অংশ যোগ করো।') },
      { id: 'screenshot', rubric: 'cli', test: { images: 1 },
        label: b('Terminal screenshot uploaded', 'টার্মিনালের স্ক্রিনশট আপলোড হয়েছে'),
        hint: b('Upload a PNG or JPG of your terminal showing the vlsm table and an error.', 'vlsm টেবিল আর একটা এরর দেখা যায় এমন টার্মিনালের PNG বা JPG আপলোড করো।') },
    ],
    tools: b('Python 3.10+, GCC or JDK 17 on your computer, or OnlineGDB in the browser. Check answers with Python’s ipaddress module.', 'তোমার কম্পিউটারে Python 3.10+, GCC বা JDK 17, অথবা ব্রাউজারে OnlineGDB। উত্তর মেলাতে Python-এর ipaddress মডিউল ব্যবহার করো।'),
  },
};

const chat: CourseProject = {
  id: 'cn-campus-chat',
  subject: 'networks',
  level: 'intermediate',
  free: false,
  hours: 10,
  title: b('CampusChat: a TCP chat server and its protocol', 'CampusChat: একটা TCP চ্যাট সার্ভার আর তার প্রোটোকল'),
  summary: b(
    'Design a small text protocol and build a multi-client chat server and client with sockets: nicknames, broadcast and private messages, status codes, framing and clean disconnects.',
    'একটা ছোট টেক্সট প্রোটোকল ডিজাইন করো, আর সকেট দিয়ে একসঙ্গে অনেক ক্লায়েন্ট চালানো যায় এমন চ্যাট সার্ভার ও ক্লায়েন্ট বানাও: নিকনেম, সবার কাছে আর ব্যক্তিগত মেসেজ, স্ট্যাটাস কোড, ফ্রেমিং আর ঠিকঠাক ডিসকানেক্ট।'),
  scenario: {
    from: b('Computer club, project lead', 'কম্পিউটার ক্লাব, প্রজেক্ট লিড'),
    text: b(
      'For the programming contest next month, teams in the lab need a chat that works on the lab LAN only, with no internet. We want a server on one PC and a terminal client on every other PC. Organisers must be able to message everyone, and teams must be able to message an organiser privately. It has to survive people closing the window mid-message.',
      'আগামী মাসের প্রোগ্রামিং কনটেস্টে ল্যাবের টিমগুলোর এমন একটা চ্যাট লাগবে, যা ইন্টারনেট ছাড়া শুধু ল্যাবের LAN-এ চলে। একটা পিসিতে সার্ভার আর বাকি প্রতিটা পিসিতে টার্মিনাল ক্লায়েন্ট চাই। আয়োজকরা সবাইকে মেসেজ দিতে পারবেন, আর টিমগুলো কোনো আয়োজককে ব্যক্তিগতভাবে লিখতে পারবে। মেসেজ লেখার মাঝে কেউ উইন্ডো বন্ধ করলেও যেন সার্ভার চলতে থাকে।'),
  },
  topics: [
    { label: b('Client–server model and sockets', 'ক্লায়েন্ট–সার্ভার মডেল আর সকেট') },
    { label: b('TCP: connections, byte streams and message framing', 'TCP: কানেকশন, বাইট স্ট্রিম আর মেসেজ ফ্রেমিং') },
    { label: b('Application-layer protocol design (status codes, like HTTP and SMTP)', 'অ্যাপ্লিকেশন লেয়ার প্রোটোকল ডিজাইন (HTTP আর SMTP-এর মতো স্ট্যাটাস কোড)') },
    { label: b('Concurrency: one thread per client or select()', 'একসঙ্গে অনেক কাজ: প্রতি ক্লায়েন্টে একটা থ্রেড বা select()'), track: 'oop-java', topic: 'oop-multithreading' },
  ],
  deliverable: {
    goal: b(
      'Implement the CampusChat/1.0 protocol below exactly: a server that serves many clients at the same time over TCP, and a terminal client. Python 3 (standard library: socket, threading or selectors) or Java 17 (java.net, threads). Write PROTOCOL.md so another team could build a compatible client from it alone.',
      'নিচের CampusChat/1.0 প্রোটোকল হুবহু ইমপ্লিমেন্ট করো: TCP-তে একসঙ্গে অনেক ক্লায়েন্টকে সার্ভ করে এমন একটা সার্ভার, আর একটা টার্মিনাল ক্লায়েন্ট। Python 3 (স্ট্যান্ডার্ড লাইব্রেরি: socket, threading বা selectors) অথবা Java 17 (java.net, থ্রেড)। PROTOCOL.md এমনভাবে লেখো, যাতে শুধু ওটা পড়েই অন্য টিম একটা মানানসই ক্লায়েন্ট বানাতে পারে।'),
    requirements: [
      b('Start the server with `python server.py --port 5050` (Java: `java Server 5050`). It listens on all interfaces and logs each connect and disconnect with a time, e.g. `[14:02:11] + 192.168.0.23:51544`.',
        '`python server.py --port 5050` দিয়ে সার্ভার চালু হবে (Java-তে `java Server 5050`)। এটা সব ইন্টারফেসে শুনবে, আর প্রতিটা কানেক্ট ও ডিসকানেক্ট সময়সহ লগ করবে, যেমন `[14:02:11] + 192.168.0.23:51544`।'),
      b('Messages are UTF-8 lines ending in `\\n`. TCP is a byte stream, so keep a buffer per client and handle a line split across several reads, and several lines in one read. A line over 512 bytes gets `413 TOO_LONG` and is dropped.',
        'মেসেজ হলো `\\n`-এ শেষ হওয়া UTF-8 লাইন। TCP একটা বাইট স্ট্রিম, তাই প্রতি ক্লায়েন্টের জন্য একটা বাফার রাখো, আর একটা লাইন কয়েকবারের read-এ ভাগ হয়ে এলে বা এক read-এ কয়েকটা লাইন এলে, দুটোই সামলাও। ৫১২ বাইটের বেশি লাইনে `413 TOO_LONG` যাবে আর লাইনটা বাদ পড়বে।'),
      b('Client commands: `NICK <name>`, `MSG <text>`, `PM <nick> <text>`, `WHO`, `QUIT`. Command words are case-insensitive. A nickname is 3–16 letters, digits or `_`, unique on the server; a client can change it with another NICK.',
        'ক্লায়েন্টের কমান্ড: `NICK <name>`, `MSG <text>`, `PM <nick> <text>`, `WHO`, `QUIT`। কমান্ডের শব্দে ছোট-বড় হাতের অক্ষরে পার্থক্য নেই। নিকনেম ৩–১৬টা অক্ষর, সংখ্যা বা `_`, সার্ভারে অনন্য; আরেকটা NICK দিয়ে ক্লায়েন্ট নাম বদলাতে পারবে।'),
      b('Server replies (exact text): `200 WELCOME <nick>`, `201 SENT`, `210 USERS <nick> <nick> …` (sorted A–Z), `221 BYE`, `400 BAD_COMMAND`, `401 NICK_REQUIRED` (MSG, PM or WHO before NICK), `404 NO_SUCH_USER <nick>`, `409 NICK_TAKEN <nick>`, `413 TOO_LONG`, `422 BAD_NICK`.',
        'সার্ভারের উত্তর (হুবহু লেখা): `200 WELCOME <nick>`, `201 SENT`, `210 USERS <nick> <nick> …` (A–Z সাজানো), `221 BYE`, `400 BAD_COMMAND`, `401 NICK_REQUIRED` (NICK-এর আগে MSG, PM বা WHO), `404 NO_SUCH_USER <nick>`, `409 NICK_TAKEN <nick>`, `413 TOO_LONG`, `422 BAD_NICK`।'),
      b('Server pushes: `MSG <from> <text>` to everyone except the sender, `PM <from> <text>` to the one target, `JOIN <nick>` to others when someone first gets a nickname, `LEFT <nick>` to others when a named client quits or disconnects.',
        'সার্ভার নিজে থেকে পাঠাবে: প্রেরক ছাড়া সবাইকে `MSG <from> <text>`, শুধু নির্দিষ্ট জনকে `PM <from> <text>`, কেউ প্রথমবার নিকনেম পেলে বাকিদের `JOIN <nick>`, আর নাম আছে এমন ক্লায়েন্ট বের হলে বা কানেকশন কেটে গেলে বাকিদের `LEFT <nick>`।'),
      b('Many clients at once: one thread per client (protect the shared client list with a lock) or one `selectors`/`select()` loop. A client that disconnects without QUIT must not crash the server or leave its nickname taken.',
        'একসঙ্গে অনেক ক্লায়েন্ট: প্রতি ক্লায়েন্টে একটা থ্রেড (শেয়ার করা ক্লায়েন্ট তালিকা lock দিয়ে রক্ষা করো) অথবা একটা `selectors`/`select()` লুপ। QUIT ছাড়া কেউ কানেকশন কেটে দিলে সার্ভার যেন ক্র্যাশ না করে, আর তার নিকনেমটা যেন আটকে না থাকে।'),
      b('Client: `python client.py --host 127.0.0.1 --port 5050 --nick rafi`. It reads from the keyboard and the socket at the same time (a receiver thread), so incoming messages appear while you type. Typed text without a slash is sent as MSG; `/pm nabila hi`, `/who`, `/nick newname` and `/quit` map to the commands.',
        'ক্লায়েন্ট: `python client.py --host 127.0.0.1 --port 5050 --nick rafi`। এটা একই সঙ্গে কিবোর্ড আর সকেট থেকে পড়বে (একটা রিসিভার থ্রেড), যাতে টাইপ করার সময়ও আসা মেসেজ দেখা যায়। স্ল্যাশ ছাড়া লেখা MSG হিসেবে যাবে; `/pm nabila hi`, `/who`, `/nick newname` আর `/quit` কমান্ডগুলোর সঙ্গে মিলবে।'),
      b('The client shows messages as `[14:05] rafi: hello everyone`, private ones as `[14:06] (private) nabila: lab at 3?`, and turns codes into plain sentences, e.g. `409 NICK_TAKEN rafi` → “That nickname is taken. Try /nick another_name.” If the server goes away, it says so and exits cleanly.',
        'ক্লায়েন্ট মেসেজ দেখাবে `[14:05] rafi: hello everyone` আকারে, ব্যক্তিগতগুলো `[14:06] (private) nabila: lab at 3?` আকারে, আর কোডগুলোকে সহজ বাক্যে বদলাবে, যেমন `409 NICK_TAKEN rafi` → “That nickname is taken. Try /nick another_name.”। সার্ভার চলে গেলে সেটা জানিয়ে ঠিকঠাক বের হয়ে যাবে।'),
      b('Record a session with three clients (yours, plus two terminals) and save the raw protocol lines in test-log.txt, as in the example: `who > line` for what a client sent and `who < line` for what it received.',
        'তিনটা ক্লায়েন্ট (তোমার, সঙ্গে আরও দুটো টার্মিনাল) দিয়ে একটা সেশন রেকর্ড করো, আর উদাহরণের মতো প্রোটোকলের কাঁচা লাইনগুলো test-log.txt-এ রাখো: ক্লায়েন্ট যা পাঠাল তা `who > line`, আর যা পেল তা `who < line`।'),
    ],
    examples: [
      { title: b('A session (raw protocol lines; your server must produce exactly these replies)', 'একটা সেশন (প্রোটোকলের কাঁচা লাইন; তোমার সার্ভারকে হুবহু এই উত্তরগুলো দিতে হবে)'), text: `rafi > WHO
rafi < 401 NICK_REQUIRED
rafi > NICK rafi
rafi < 200 WELCOME rafi
nabila > NICK nabila
nabila < 200 WELCOME nabila
rafi < JOIN nabila
tuhin > NICK rafi
tuhin < 409 NICK_TAKEN rafi
tuhin > NICK x!
tuhin < 422 BAD_NICK
tuhin > NICK tuhin
tuhin < 200 WELCOME tuhin
rafi < JOIN tuhin
nabila < JOIN tuhin
rafi > WHO
rafi < 210 USERS nabila rafi tuhin
rafi > MSG hello everyone
rafi < 201 SENT
nabila < MSG rafi hello everyone
tuhin < MSG rafi hello everyone
nabila > PM rafi lab at 3?
nabila < 201 SENT
rafi < PM nabila lab at 3?
nabila > PM sakib hi
nabila < 404 NO_SUCH_USER sakib
tuhin > DANCE
tuhin < 400 BAD_COMMAND
tuhin > QUIT
tuhin < 221 BYE
rafi < LEFT tuhin
nabila < LEFT tuhin` },
      { title: b('What the user sees in the client', 'ক্লায়েন্টে ব্যবহারকারী যা দেখে'), text: `Connected to 127.0.0.1:5050 as rafi. Type /help for commands.
[14:05] * nabila joined
> hello everyone
[14:06] (private) nabila: lab at 3?
> /pm sakib hi
! No one called sakib is online. /who lists who is.
[14:09] * tuhin left` },
    ],
    starter: [
      { name: 'framing.py', lang: 'python', note: b('A tested helper for reading whole lines from a TCP socket. You may use it or write your own.', 'TCP সকেট থেকে পুরো লাইন পড়ার একটা পরীক্ষিত সহায়ক। এটা ব্যবহার করতে পারো, বা নিজেরটা লিখতে পারো।'), code: r`class LineReader:
    """Collects bytes from a socket and returns complete lines (without \n).
    Returns None when the other side has closed the connection."""

    def __init__(self, sock, limit=512):
        self.sock, self.limit, self.buf = sock, limit, b''

    def lines(self):
        data = self.sock.recv(4096)
        if not data:
            return None
        self.buf += data
        out = []
        while b'\n' in self.buf:
            raw, self.buf = self.buf.split(b'\n', 1)
            out.append(raw.rstrip(b'\r'))      # caller checks len(raw) > limit
        if len(self.buf) > self.limit:         # a line that never ends
            out.append(self.buf)
            self.buf = b''
        return out` },
    ],
    files: [
      { name: 'server.*', required: true, what: b('The server: server.py or Server.java.', 'সার্ভার: server.py বা Server.java।') },
      { name: 'client.*', required: true, what: b('The terminal client: client.py or Client.java.', 'টার্মিনাল ক্লায়েন্ট: client.py বা Client.java।') },
      { name: 'PROTOCOL.md', required: true, what: b('Every command, reply and push line with its format, one example session, and how framing works.', 'প্রতিটা কমান্ড, উত্তর আর পুশ লাইন তার ফরম্যাটসহ, একটা উদাহরণ সেশন, আর ফ্রেমিং কীভাবে কাজ করে।') },
      { name: 'test-log.txt', required: true, what: b('Raw protocol lines from a three-client session, in the example’s format.', 'তিন ক্লায়েন্টের একটা সেশনের প্রোটোকল লাইন, উদাহরণের ফরম্যাটে।') },
      { name: 'screenshot*', required: true, what: b('One screenshot with the server and at least two clients side by side.', 'সার্ভার আর অন্তত দুটো ক্লায়েন্ট পাশাপাশি দেখা যায় এমন একটা স্ক্রিনশট।') },
    ],
    ui: [
      b('Incoming messages never break the line you are typing (print them on a new line and redraw the `> ` prompt).', 'আসা মেসেজ যেন তোমার টাইপ করা লাইন ভেঙে না দেয় (নতুন লাইনে প্রিন্ট করে `> ` প্রম্পট আবার দেখাও)।'),
      b('Every code becomes a short sentence that says what to do next; raw codes are shown only with `--debug`.', 'প্রতিটা কোড একটা ছোট বাক্যে বদলাবে, যা বলে এরপর কী করতে হবে; কাঁচা কোড দেখাবে শুধু `--debug` দিলে।'),
      b('`/help` lists the commands; your own messages, others’ messages, private messages and system notices look different (prefix or colour).', '`/help` কমান্ডগুলোর তালিকা দেখাবে; তোমার মেসেজ, অন্যদের মেসেজ, ব্যক্তিগত মেসেজ আর সিস্টেম নোটিশ আলাদা দেখাবে (প্রিফিক্স বা রং দিয়ে)।'),
      b('The server log is readable at a glance: time, address, nickname and event on one line.', 'সার্ভারের লগ এক নজরে পড়া যাবে: সময়, address, নিকনেম আর ঘটনা এক লাইনে।'),
    ],
    selfTest: [
      b('Connect with a raw tool first (`nc 127.0.0.1 5050` or `telnet`) and type the example session by hand; compare every reply.', 'প্রথমে কাঁচা একটা টুল দিয়ে কানেক্ট করো (`nc 127.0.0.1 5050` বা `telnet`), আর উদাহরণের সেশনটা হাতে টাইপ করো; প্রতিটা উত্তর মিলিয়ে দেখো।'),
      b('Close a client window without /quit: the others must see `LEFT`, and the nickname must be free again.', '/quit ছাড়া একটা ক্লায়েন্টের উইন্ডো বন্ধ করো: বাকিরা `LEFT` দেখবে, আর নিকনেমটা আবার ফাঁকা হবে।'),
      b('Send a 600-character line and two commands pasted at once.', '৬০০ অক্ষরের একটা লাইন, আর একসঙ্গে পেস্ট করা দুটো কমান্ড পাঠাও।'),
      b('Run the server on one PC and a client on another PC on the same Wi-Fi or LAN.', 'একই Wi-Fi বা LAN-এ এক পিসিতে সার্ভার আর অন্য পিসিতে ক্লায়েন্ট চালাও।'),
    ],
    stretch: [
      b('Rooms: `JOIN #name` and `MSG #name text`.', 'রুম: `JOIN #name` আর `MSG #name text`।'),
      b('Rate limiting: at most 5 messages per second per client, then `429 SLOW_DOWN`.', 'রেট লিমিট: প্রতি ক্লায়েন্ট সেকেন্ডে সর্বোচ্চ ৫টা মেসেজ, তারপর `429 SLOW_DOWN`।'),
      b('A tiny automated test that starts the server and replays the example session.', 'ছোট একটা স্বয়ংক্রিয় টেস্ট, যা সার্ভার চালু করে উদাহরণের সেশনটা আবার চালায়।'),
    ],
    rubric: [
      { id: 'protocol', area: 'result', weight: 30, title: b('Protocol implemented exactly', 'প্রোটোকল হুবহু ইমপ্লিমেন্ট'),
        look: 'Every reply and push matches requirement 4–5 text exactly (codes, words, sorted WHO, no echo of MSG to sender, JOIN only on first nickname, LEFT on quit and on disconnect). test-log.txt shows these behaviours. Missing codes or different wording lose marks.' },
      { id: 'robust', area: 'result', weight: 20, title: b('Concurrency and robustness', 'একসঙ্গে অনেক ক্লায়েন্ট আর স্থিতিশীলতা'),
        look: 'Per-client buffering handles partial and multiple lines; 512-byte limit; shared state protected by a lock or single-threaded select loop; abrupt disconnects clean up nickname and notify others; no crash on bad input or broken pipes.' },
      { id: 'client-ui', area: 'ui', weight: 20, title: b('Client experience', 'ক্লায়েন্ট ব্যবহারের অভিজ্ঞতা'),
        look: 'Receiver thread so messages arrive while typing; prompt redrawn; codes turned into helpful sentences; /help; clear visual difference between own, others, private and system lines; clean exit when server stops. Judge screenshots if visible.' },
      { id: 'code', area: 'code', weight: 15, title: b('Code quality', 'কোডের মান'),
        look: 'Clear separation of networking, parsing and command handling; command dispatch table or match instead of long if-chains; constants for codes; resources closed; readable names.' },
      { id: 'docs', area: 'docs', weight: 15, title: b('PROTOCOL.md and test log', 'PROTOCOL.md আর টেস্ট লগ'),
        look: 'PROTOCOL.md lets another team build a client: grammar of every line, all codes with meaning, framing rules, an example session; test-log.txt is a real three-client session covering errors (409, 422, 404, 400) and LEFT.' },
    ],
    checks: [
      { id: 'socket', rubric: 'protocol', file: 'server.*', test: { re: r`socket` },
        label: b('Server uses sockets', 'সার্ভার সকেট ব্যবহার করে'),
        hint: b('Create a listening TCP socket (socket.socket / ServerSocket).', 'শোনার জন্য একটা TCP সকেট বানাও (socket.socket / ServerSocket)।') },
      { id: 'concurrent', rubric: 'robust', file: 'server.*', test: { re: r`thread|selectors|select\(|asyncio|ExecutorService` },
        label: b('Server handles clients concurrently', 'সার্ভার একসঙ্গে অনেক ক্লায়েন্ট সামলায়'),
        hint: b('Use one thread per client or a selectors/select() loop.', 'প্রতি ক্লায়েন্টে একটা থ্রেড বা একটা selectors/select() লুপ ব্যবহার করো।') },
      { id: 'codes', rubric: 'protocol', file: 'server.*', test: { all: [r`NICK_TAKEN`, r`NO_SUCH_USER`, r`NICK_REQUIRED`, r`BAD_NICK`, r`TOO_LONG`, r`BAD_COMMAND`] },
        label: b('Server sends all the error codes', 'সার্ভার সব এরর কোড পাঠায়'),
        hint: b('Implement every reply in requirement 4, with the exact words.', '৪ নম্বর চাহিদার প্রতিটা উত্তর হুবহু শব্দসহ ইমপ্লিমেন্ট করো।') },
      { id: 'pushes', rubric: 'protocol', file: 'server.*', test: { all: [r`JOIN`, r`LEFT`] },
        label: b('Server announces JOIN and LEFT', 'সার্ভার JOIN আর LEFT জানায়'),
        hint: b('Push JOIN when someone first gets a nickname and LEFT when they go.', 'কেউ প্রথমবার নিকনেম পেলে JOIN আর চলে গেলে LEFT পাঠাও।') },
      { id: 'lock', rubric: 'robust', file: 'server.*', test: { re: r`Lock\(|synchronized|selectors|select\(|asyncio` },
        label: b('Shared client list is protected', 'শেয়ার করা ক্লায়েন্ট তালিকা সুরক্ষিত'),
        hint: b('Guard the nickname → connection map with a lock (or use a single-threaded select loop).', 'নিকনেম → কানেকশন ম্যাপটা lock দিয়ে রক্ষা করো (বা এক থ্রেডের select লুপ ব্যবহার করো)।') },
      { id: 'client-thread', rubric: 'client-ui', file: 'client.*', test: { re: r`thread|select|asyncio` },
        label: b('Client reads keyboard and socket at the same time', 'ক্লায়েন্ট একসঙ্গে কিবোর্ড আর সকেট পড়ে'),
        hint: b('Start a receiver thread so incoming messages show while the user types.', 'একটা রিসিভার থ্রেড চালু করো, যাতে ব্যবহারকারী টাইপ করার সময়ও আসা মেসেজ দেখা যায়।') },
      { id: 'log', rubric: 'docs', file: 'test-log.txt', test: { all: [r`210 USERS`, r`409 NICK_TAKEN`, r`LEFT`] },
        label: b('Test log covers WHO, a taken nickname and a LEFT', 'টেস্ট লগে WHO, নেওয়া নিকনেম আর LEFT আছে'),
        hint: b('Record a session that includes WHO, a duplicate NICK and someone leaving.', 'এমন একটা সেশন রেকর্ড করো, যাতে WHO, একই NICK দুবার আর কারও চলে যাওয়া আছে।') },
      { id: 'protocol-doc', rubric: 'docs', file: 'PROTOCOL.md', test: { lines: 25 },
        label: b('PROTOCOL.md is a real specification (25+ lines)', 'PROTOCOL.md একটা আসল স্পেসিফিকেশন (২৫+ লাইন)'),
        hint: b('Describe every line format, every code, framing and one example session.', 'প্রতিটা লাইনের ফরম্যাট, প্রতিটা কোড, ফ্রেমিং আর একটা উদাহরণ সেশন লেখো।') },
      { id: 'screenshot', rubric: 'client-ui', test: { images: 1 },
        label: b('Screenshot of server and clients uploaded', 'সার্ভার আর ক্লায়েন্টের স্ক্রিনশট আপলোড হয়েছে'),
        hint: b('Upload a screenshot showing the server and two clients side by side.', 'সার্ভার আর দুটো ক্লায়েন্ট পাশাপাশি দেখা যায় এমন একটা স্ক্রিনশট আপলোড করো।') },
    ],
    tools: b('Python 3.10+ or JDK 17, two or more terminal windows, and `nc` (netcat) or telnet for raw testing. Wireshark (optional) to watch the TCP segments on the loopback interface.', 'Python 3.10+ বা JDK 17, দুই বা তার বেশি টার্মিনাল উইন্ডো, আর কাঁচা টেস্টের জন্য `nc` (netcat) বা telnet। চাইলে loopback ইন্টারফেসে TCP সেগমেন্ট দেখতে Wireshark।'),
  },
};

const gbn: CourseProject = {
  id: 'cn-reliable-udp',
  subject: 'networks',
  level: 'advanced',
  free: false,
  hours: 14,
  title: b('Reliable file transfer over UDP (Go-Back-N)', 'UDP-তে নির্ভরযোগ্য ফাইল ট্রান্সফার (Go-Back-N)'),
  summary: b(
    'Build TCP’s core ideas yourself: sequence numbers, checksums, cumulative ACKs, timeouts and a sliding window, over a channel that loses and damages packets. Then measure how window size and loss change throughput.',
    'TCP-এর মূল ধারণাগুলো নিজে বানাও: সিকোয়েন্স নম্বর, চেকসাম, কিউমুলেটিভ ACK, টাইমআউট আর স্লাইডিং উইন্ডো, এমন একটা চ্যানেলের ওপর, যা প্যাকেট হারায় আর নষ্ট করে। তারপর মেপে দেখো উইন্ডোর আকার আর প্যাকেট হারানোর হার কীভাবে থ্রুপুট বদলায়।'),
  scenario: {
    from: b('Research lab supervisor', 'রিসার্চ ল্যাবের সুপারভাইজার'),
    text: b(
      'Our field sensors send data over a radio link that drops about one packet in ten. TCP is too heavy for the small boards, so we use UDP and need our own reliability layer. Before we write it in C for the boards, I want a clear, measured prototype: does a bigger window help or hurt on this link?',
      'আমাদের মাঠের সেন্সরগুলো একটা রেডিও লিংকে ডেটা পাঠায়, যা প্রতি দশটায় প্রায় একটা প্যাকেট হারায়। ছোট বোর্ডগুলোর জন্য TCP খুব ভারী, তাই আমরা UDP ব্যবহার করি, আর আমাদের নিজস্ব নির্ভরযোগ্যতার স্তর লাগবে। বোর্ডের জন্য C-তে লেখার আগে আমি একটা পরিষ্কার, মাপা প্রোটোটাইপ চাই: এই লিংকে বড় উইন্ডো সাহায্য করে, নাকি ক্ষতি করে?'),
  },
  topics: [
    { label: b('Principles of reliable data transfer (rdt 3.0)', 'নির্ভরযোগ্য ডেটা ট্রান্সফারের নীতি (rdt 3.0)') },
    { label: b('Pipelining: Go-Back-N and Selective Repeat', 'পাইপলাইনিং: Go-Back-N আর Selective Repeat') },
    { label: b('UDP and the Internet checksum', 'UDP আর ইন্টারনেট চেকসাম') },
    { label: b('Throughput, timeouts and RTT', 'থ্রুপুট, টাইমআউট আর RTT') },
  ],
  deliverable: {
    goal: b(
      'Using the starter rdt.py unchanged (packet format, checksum, lossy channel), write sender.py and receiver.py that move any file over UDP so that it arrives byte-for-byte identical, with Go-Back-N. Then run the experiments below and explain the results in results.md with a chart.',
      'স্টার্টার rdt.py না বদলে (প্যাকেট ফরম্যাট, চেকসাম, প্যাকেট হারানো চ্যানেল) sender.py আর receiver.py লেখো, যা Go-Back-N দিয়ে UDP-তে যেকোনো ফাইল এমনভাবে পাঠাবে যে প্রতিটা বাইট হুবহু পৌঁছায়। তারপর নিচের পরীক্ষাগুলো চালাও, আর একটা চার্টসহ results.md-তে ফলাফল ব্যাখ্যা করো।'),
    requirements: [
      b('Do not change rdt.py. Every packet goes through `LossyChannel.send()` on both sides (data and ACKs can both be lost or damaged); use `parse_packet()` and treat None as a damaged packet.',
        'rdt.py বদলাবে না। দুই দিকেই প্রতিটা প্যাকেট `LossyChannel.send()` দিয়ে যাবে (ডেটা আর ACK দুটোই হারাতে বা নষ্ট হতে পারে); `parse_packet()` ব্যবহার করো, আর None পেলে প্যাকেটটা নষ্ট ধরে নাও।'),
      b('Receiver: `python receiver.py --port 9000 --out received.bin --loss 0.1 --corrupt 0.02 --seed 2`. Accept only the next expected sequence number, send a cumulative ACK for the last in-order packet, discard everything else. On FIN with the expected number, ACK it a few times, save the file and exit.',
        'রিসিভার: `python receiver.py --port 9000 --out received.bin --loss 0.1 --corrupt 0.02 --seed 2`। শুধু পরের প্রত্যাশিত সিকোয়েন্স নম্বর নেবে, ক্রম মেনে আসা শেষ প্যাকেটের জন্য কিউমুলেটিভ ACK পাঠাবে, বাকি সব ফেলে দেবে। প্রত্যাশিত নম্বরসহ FIN এলে কয়েকবার ACK দিয়ে ফাইল সেভ করে বের হয়ে যাবে।'),
      b('Sender: `python sender.py --host 127.0.0.1 --port 9000 --file data.bin --window 4 --timeout 0.2 --loss 0.1 --corrupt 0.02 --seed 1`. Split the file into 1000-byte payloads numbered from 0, keep at most `window` unacknowledged packets in flight, run one timer for the oldest one, and on timeout resend every unacknowledged packet. Finish with a FIN numbered after the last data packet.',
        'সেন্ডার: `python sender.py --host 127.0.0.1 --port 9000 --file data.bin --window 4 --timeout 0.2 --loss 0.1 --corrupt 0.02 --seed 1`। ফাইলটা ০ থেকে নম্বর দেওয়া ১০০০ বাইটের payload-এ ভাগ করো, একসঙ্গে সর্বোচ্চ `window`টা ACK না পাওয়া প্যাকেট পথে রাখো, সবচেয়ে পুরোনোটার জন্য একটা টাইমার চালাও, আর টাইমআউট হলে ACK না পাওয়া সব প্যাকেট আবার পাঠাও। শেষে শেষ ডেটা প্যাকেটের পরের নম্বরে একটা FIN দাও।'),
      b('Both programs print one summary line at the end. Sender: `Sent B bytes in N packets | transmissions T | retransmissions R | time S s | goodput G kB/s | sha256 H` (H = first 16 hex digits). Receiver: `Received B bytes in N packets | sha256 H`. The two hashes must match.',
        'দুটো প্রোগ্রামই শেষে একটা সারাংশ লাইন প্রিন্ট করবে। সেন্ডার: `Sent B bytes in N packets | transmissions T | retransmissions R | time S s | goodput G kB/s | sha256 H` (H = প্রথম ১৬টা hex অঙ্ক)। রিসিভার: `Received B bytes in N packets | sha256 H`। দুটো হ্যাশ মিলতেই হবে।'),
      b('With `--verbose`, both print one line per event, e.g. `send 12`, `timeout base=10 resend 10-13`, `ack 11`, `drop seq=14 (expected 12)`, `bad checksum`.',
        '`--verbose` দিলে দুটোই প্রতিটা ঘটনার জন্য এক লাইন প্রিন্ট করবে, যেমন `send 12`, `timeout base=10 resend 10-13`, `ack 11`, `drop seq=14 (expected 12)`, `bad checksum`।'),
      b('Experiments on a 200 kB random file (`head -c 200000 /dev/urandom > data.bin`, or the Python one-liner in the starter): windows 1, 4, 8 and 16 × loss 0, 0.05, 0.1 and 0.2 (corrupt 0.02, timeout 0.2 s, seeds 1 and 2). That is 16 runs; record transmissions, retransmissions, time and goodput for each.',
        '২০০ kB-এর একটা র‍্যান্ডম ফাইলে পরীক্ষা (`head -c 200000 /dev/urandom > data.bin`, বা স্টার্টারের Python এক-লাইনার): window 1, 4, 8 আর 16 × loss 0, 0.05, 0.1 আর 0.2 (corrupt 0.02, timeout 0.2 s, seed 1 আর 2)। মোট ১৬টা রান; প্রতিটার transmissions, retransmissions, সময় আর goodput লিখে রাখো।'),
      b('results.md: the 16-row table, one chart of goodput against window size with one line per loss rate (results.png), and 150–300 words explaining the trend. Window 1 is stop-and-wait: say why it is slow, and why a large window wastes transmissions when loss is high.',
        'results.md: ১৬ সারির টেবিল, প্রতিটা loss হারের জন্য একটা করে লাইনসহ window size বনাম goodput-এর একটা চার্ট (results.png), আর প্রবণতাটা ব্যাখ্যা করে ১৫০–৩০০ শব্দ। window 1 হলো stop-and-wait: এটা কেন ধীর, আর loss বেশি হলে বড় window কেন বাড়তি ট্রান্সমিশনে নষ্ট হয়, তা বলো।'),
    ],
    examples: [
      { title: b('A run with 10% loss (your numbers will differ; the hashes must match)', '১০% loss-এ একটা রান (তোমার সংখ্যা আলাদা হবে; হ্যাশ মিলতে হবে)'), text: `$ python receiver.py --port 9000 --out received.bin --loss 0.1 --corrupt 0.02 &
$ python sender.py --port 9000 --file data.bin --window 4 --loss 0.1 --corrupt 0.02
Sent 200000 bytes in 200 packets | transmissions 313 | retransmissions 112 | time 5.71 s | goodput 35.0 kB/s | sha256 e10b11929afe0ada
Received 200000 bytes in 200 packets | sha256 e10b11929afe0ada` },
      { title: b('Verbose events around a timeout', 'একটা টাইমআউটের আশপাশের verbose ঘটনা'), text: `send 10
send 11
send 12
send 13
ack 10
send 14
timeout base=11 resend 11-14
ack 14` },
    ],
    starter: [
      { name: 'rdt.py', lang: 'python', note: b('Use as given. Tested: a reference Go-Back-N built on it delivers files intact at windows 1, 4 and 8 with 10% loss.', 'যেমন আছে তেমন ব্যবহার করো। পরীক্ষিত: এর ওপর বানানো একটা রেফারেন্স Go-Back-N ১০% loss-এ window 1, 4 আর 8-এ ফাইল হুবহু পৌঁছে দেয়।'), code: r`"""Starter for the Go-Back-N project: packet format, checksum and a lossy channel.
Use it as given; write sender.py and receiver.py on top of it."""
import random
import struct

DATA, ACK, FIN = 0, 1, 2
HEADER = struct.Struct('!BIHH')   # type (1 byte), seq (4), payload length (2), checksum (2) = 9 bytes
MAX_PAYLOAD = 1000


def checksum(data: bytes) -> int:
    """16-bit one's-complement sum of 16-bit words (the Internet checksum)."""
    if len(data) % 2:
        data += b'\0'
    total = 0
    for i in range(0, len(data), 2):
        total += (data[i] << 8) | data[i + 1]
        total = (total & 0xFFFF) + (total >> 16)
    return ~total & 0xFFFF


def make_packet(kind: int, seq: int, payload: bytes = b'') -> bytes:
    """Builds a packet; the checksum covers the header (checksum field = 0) and the payload."""
    if len(payload) > MAX_PAYLOAD:
        raise ValueError('payload too large')
    body = HEADER.pack(kind, seq, len(payload), 0) + payload
    return HEADER.pack(kind, seq, len(payload), checksum(body)) + payload


def parse_packet(raw: bytes):
    """Returns (kind, seq, payload), or None if the packet is damaged."""
    if len(raw) < HEADER.size:
        return None
    kind, seq, length, check = HEADER.unpack(raw[:HEADER.size])
    payload = raw[HEADER.size:]
    if length != len(payload):
        return None
    if checksum(HEADER.pack(kind, seq, length, 0) + payload) != check:
        return None
    return kind, seq, payload


class LossyChannel:
    """Wraps a UDP socket. send() drops a packet with probability loss and flips
    one byte with probability corrupt. The same seed gives the same losses."""

    def __init__(self, sock, loss=0.0, corrupt=0.0, seed=1):
        self.sock, self.loss, self.corrupt = sock, loss, corrupt
        self.rng = random.Random(seed)
        self.sent = self.dropped = self.damaged = 0

    def send(self, packet: bytes, addr):
        self.sent += 1
        if self.rng.random() < self.loss:
            self.dropped += 1
            return
        if self.rng.random() < self.corrupt:
            self.damaged += 1
            i = self.rng.randrange(len(packet))
            packet = packet[:i] + bytes([packet[i] ^ 0xFF]) + packet[i + 1:]
        self.sock.sendto(packet, addr)


# Make a 200 kB test file on any OS:
#   python -c "import os; open('data.bin','wb').write(os.urandom(200000))"` },
    ],
    files: [
      { name: 'sender.py', required: true, what: b('The Go-Back-N sender.', 'Go-Back-N সেন্ডার।') },
      { name: 'receiver.py', required: true, what: b('The Go-Back-N receiver.', 'Go-Back-N রিসিভার।') },
      { name: 'results.md', required: true, what: b('The 16-run table, the explanation and how you ran the experiments.', '১৬ রানের টেবিল, ব্যাখ্যা আর পরীক্ষাগুলো কীভাবে চালিয়েছ।') },
      { name: 'results.png', required: true, what: b('Chart: goodput (y) against window size (x), one line per loss rate, labelled axes and legend.', 'চার্ট: window size (x) বনাম goodput (y), প্রতিটা loss হারের জন্য একটা লাইন, অক্ষের নাম আর লেজেন্ডসহ।') },
      { name: 'run-log.txt', required: true, what: b('Summary lines from all 16 runs, plus 20–40 lines of --verbose output around one timeout.', '১৬টা রানের সারাংশ লাইন, সঙ্গে একটা টাইমআউটের আশপাশের ২০–৪০ লাইন --verbose আউটপুট।') },
      { name: 'rdt.py', required: false, what: b('Only if you added helpers in a separate section; the given part must be unchanged.', 'শুধু যদি আলাদা অংশে সহায়ক কিছু যোগ করে থাকো; দেওয়া অংশ অপরিবর্তিত থাকতে হবে।') },
    ],
    ui: [
      b('One clear summary line per run that a script can parse (fields separated by ` | `).', 'প্রতি রানে একটা পরিষ্কার সারাংশ লাইন, যা স্ক্রিপ্ট দিয়ে পার্স করা যায় (ফিল্ডগুলো ` | ` দিয়ে আলাদা)।'),
      b('`--help` from argparse with every option explained and its default shown.', 'argparse-এর `--help`, যেখানে প্রতিটা অপশনের ব্যাখ্যা আর ডিফল্ট মান দেখানো আছে।'),
      b('Helpful messages when things go wrong: missing file, port in use, receiver not running (sender gives up after 10 s of silence and says so).', 'সমস্যা হলে কাজের মেসেজ: ফাইল নেই, পোর্ট ব্যস্ত, রিসিভার চলছে না (১০ সেকেন্ড কোনো সাড়া না পেলে সেন্ডার হাল ছেড়ে দেবে আর সেটা জানাবে)।'),
      b('The chart is readable: labelled axes with units, a legend, a title, and no overlapping labels.', 'চার্ট পড়া সহজ: এককসহ অক্ষের নাম, লেজেন্ড, শিরোনাম, আর কোনো লেবেল একটার ওপর আরেকটা না।'),
    ],
    selfTest: [
      b('With loss 0 and corrupt 0, retransmissions must be 0.', 'loss 0 আর corrupt 0 হলে retransmissions 0 হতেই হবে।'),
      b('Compare files with `cmp data.bin received.bin` (or `fc /b` on Windows), not only the hash line.', 'শুধু হ্যাশ লাইন না, `cmp data.bin received.bin` (Windows-এ `fc /b`) দিয়ে ফাইল মিলিয়ে দেখো।'),
      b('Send an empty file and a file of exactly 1000 bytes.', 'একটা খালি ফাইল আর ঠিক ১০০০ বাইটের একটা ফাইল পাঠাও।'),
      b('Run the same command twice with the same seeds: losses repeat, so retransmission counts should be close.', 'একই seed দিয়ে একই কমান্ড দুবার চালাও: loss একই রকম হয়, তাই retransmission-এর সংখ্যা কাছাকাছি হওয়া উচিত।'),
    ],
    stretch: [
      b('Add `--mode sr` for Selective Repeat and compare it with Go-Back-N at loss 0.2.', 'Selective Repeat-এর জন্য `--mode sr` যোগ করো, আর loss 0.2-এ Go-Back-N-এর সঙ্গে তুলনা করো।'),
      b('Adaptive timeout from measured RTT (EstimatedRTT and DevRTT, as in TCP).', 'মাপা RTT থেকে নিজে বদলায় এমন টাইমআউট (TCP-এর মতো EstimatedRTT আর DevRTT)।'),
      b('A script that runs all 16 experiments and draws the chart.', 'একটা স্ক্রিপ্ট, যা ১৬টা পরীক্ষাই চালায় আর চার্ট আঁকে।'),
    ],
    rubric: [
      { id: 'correct', area: 'result', weight: 35, title: b('Correct Go-Back-N', 'সঠিক Go-Back-N'),
        look: 'Sliding window of size N, single timer on the oldest unacked packet, resend all unacked on timeout, cumulative ACKs, receiver accepts only expected seq and re-ACKs, damaged packets ignored, FIN handshake ends both sides, files identical (hashes in run-log.txt match). Uses rdt.py unchanged through LossyChannel on both sides.' },
      { id: 'experiments', area: 'result', weight: 20, title: b('Experiments and analysis', 'পরীক্ষা আর বিশ্লেষণ'),
        look: 'All 16 runs reported with consistent settings; explanation correctly links stop-and-wait to idle time per RTT, larger windows to pipelining, and high loss to many go-back retransmissions; claims supported by the table.' },
      { id: 'ui', area: 'ui', weight: 15, title: b('Command-line output and chart', 'কমান্ড-লাইন আউটপুট আর চার্ট'),
        look: 'Exact summary line format, useful --verbose events, argparse help with defaults, clear failure messages (missing file, port in use, silent receiver), readable chart with labelled axes and legend.' },
      { id: 'code', area: 'code', weight: 15, title: b('Code quality', 'কোডের মান'),
        look: 'Clear state variables (base, next_seq, window, timer), no busy-waiting that burns CPU without a socket timeout, small functions, comments on the tricky parts (timer restart, FIN), no hard-coded file names.' },
      { id: 'docs', area: 'docs', weight: 15, title: b('Write-up', 'লিখিত ব্যাখ্যা'),
        look: 'results.md says how to reproduce every run, shows the table and the chart, explains the trend in 150–300 words, and names limitations (single machine, fixed timeout).' },
    ],
    checks: [
      { id: 'uses-rdt', rubric: 'correct', file: 'sender.py', test: { all: [r`from\s+rdt\s+import|import\s+rdt`, r`LossyChannel`] },
        label: b('Sender uses rdt.py and the lossy channel', 'সেন্ডার rdt.py আর lossy চ্যানেল ব্যবহার করে'),
        hint: b('Import rdt and send every packet through LossyChannel.send().', 'rdt ইমপোর্ট করো, আর প্রতিটা প্যাকেট LossyChannel.send() দিয়ে পাঠাও।') },
      { id: 'receiver-rdt', rubric: 'correct', file: 'receiver.py', test: { all: [r`parse_packet`, r`LossyChannel`] },
        label: b('Receiver checks packets and ACKs through the channel', 'রিসিভার প্যাকেট যাচাই করে আর চ্যানেল দিয়ে ACK পাঠায়'),
        hint: b('Use parse_packet() and send ACKs through LossyChannel.send() too.', 'parse_packet() ব্যবহার করো, আর ACK-ও LossyChannel.send() দিয়ে পাঠাও।') },
      { id: 'udp', rubric: 'correct', file: 'sender.py', test: { re: r`SOCK_DGRAM` },
        label: b('Uses UDP sockets', 'UDP সকেট ব্যবহার করে'),
        hint: b('Create the socket with socket.SOCK_DGRAM.', 'socket.SOCK_DGRAM দিয়ে সকেট বানাও।') },
      { id: 'window', rubric: 'correct', file: 'sender.py', test: { all: [r`window`, r`timeout`] },
        label: b('Sender has a window and a timeout', 'সেন্ডারে window আর timeout আছে'),
        hint: b('Add --window and --timeout and use them in the sending loop.', '--window আর --timeout যোগ করে পাঠানোর লুপে ব্যবহার করো।') },
      { id: 'hash', rubric: 'experiments', file: 'run-log.txt', test: { re: r`sha256` },
        label: b('Run log has summary lines with hashes', 'রান লগে হ্যাশসহ সারাংশ লাইন আছে'),
        hint: b('Paste the summary lines of all runs into run-log.txt.', 'সব রানের সারাংশ লাইন run-log.txt-এ পেস্ট করো।') },
      { id: 'verbose', rubric: 'ui', file: 'run-log.txt', test: { re: r`timeout` },
        label: b('Run log shows a timeout in verbose output', 'রান লগে verbose আউটপুটে একটা টাইমআউট দেখা যায়'),
        hint: b('Add 20–40 lines of --verbose output around one timeout.', 'একটা টাইমআউটের আশপাশের ২০–৪০ লাইন --verbose আউটপুট যোগ করো।') },
      { id: 'table', rubric: 'experiments', file: 'results.md', test: { lines: 20 },
        label: b('results.md has the table and explanation', 'results.md-তে টেবিল আর ব্যাখ্যা আছে'),
        hint: b('Add the 16-row table and a 150–300 word explanation.', '১৬ সারির টেবিল আর ১৫০–৩০০ শব্দের ব্যাখ্যা যোগ করো।') },
      { id: 'chart', rubric: 'ui', test: { images: 1 },
        label: b('Chart uploaded', 'চার্ট আপলোড হয়েছে'),
        hint: b('Upload results.png: goodput against window size, one line per loss rate.', 'results.png আপলোড করো: window size বনাম goodput, প্রতিটা loss হারের জন্য একটা লাইন।') },
    ],
    tools: b('Python 3.10+ (standard library only for sender and receiver; matplotlib or a spreadsheet for the chart). Optional: Wireshark on the loopback interface.', 'Python 3.10+ (সেন্ডার আর রিসিভারে শুধু স্ট্যান্ডার্ড লাইব্রেরি; চার্টের জন্য matplotlib বা স্প্রেডশিট)। চাইলে loopback ইন্টারফেসে Wireshark।'),
  },
};

export const NETWORKS: CourseProject[] = [subnet, chat, gbn];
