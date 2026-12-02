// Object-Oriented Programming (Java): inheritance, polymorphism and exceptions
// (parking garage), interfaces, generics, collections and queues (course
// registration), and a Swing GUI with MVC and the observer pattern (bus booking).

import { b, r, type CourseProject } from './types.ts';

const parking: CourseProject = {
  id: 'oop-parking-garage',
  subject: 'oop-java',
  level: 'core',
  free: true,
  hours: 8,
  title: b('Parking garage billing system', 'পার্কিং গ্যারেজের বিলিং সিস্টেম'),
  summary: b(
    'Model a shopping-mall car park with an abstract Vehicle class, polymorphic fees, bays per vehicle type, custom exceptions and printed receipts that must match the expected output exactly.',
    'একটা শপিং মলের কার পার্ককে মডেল করো: একটা abstract Vehicle ক্লাস, পলিমরফিক ফি, গাড়ির ধরন অনুযায়ী বে, নিজস্ব exception আর প্রিন্ট করা রসিদ, যা প্রত্যাশিত আউটপুটের সঙ্গে হুবহু মিলতে হবে।'),
  scenario: {
    from: b('Operations manager, Bashundhara-style shopping mall (fictional)', 'অপারেশনস ম্যানেজার, একটা শপিং মল (কাল্পনিক)'),
    text: b(
      'The guards calculate parking fees in their heads and every evening the cash doesn’t match. We want a small program at the gate: it records entry and exit, assigns a bay, and prints a receipt with a fee nobody can argue with. Next year we will add electric bikes, so adding a vehicle type must be easy.',
      'গার্ডরা মনে মনে পার্কিং ফি হিসাব করেন, আর প্রতি সন্ধ্যায় ক্যাশ মেলে না। আমরা গেটে একটা ছোট প্রোগ্রাম চাই: এটা ঢোকা আর বের হওয়া রেকর্ড করবে, একটা বে দেবে, আর এমন ফিসহ রসিদ প্রিন্ট করবে, যা নিয়ে কেউ তর্ক করতে পারবে না। আগামী বছর আমরা ইলেকট্রিক বাইক যোগ করব, তাই নতুন গাড়ির ধরন যোগ করা সহজ হতে হবে।'),
  },
  topics: [
    { label: b('Inheritance and abstract classes', 'ইনহেরিট্যান্স আর abstract ক্লাস'), track: 'oop-java', topic: 'oop-abstract-classes' },
    { label: b('Polymorphism', 'পলিমরফিজম'), track: 'oop-java', topic: 'oop-polymorphism' },
    { label: b('Encapsulation', 'এনক্যাপসুলেশন'), track: 'oop-java', topic: 'oop-encapsulation' },
    { label: b('Exception handling', 'এক্সেপশন হ্যান্ডলিং'), track: 'oop-java', topic: 'oop-exceptions' },
    { label: b('Collections framework', 'কালেকশন ফ্রেমওয়ার্ক'), track: 'oop-java', topic: 'oop-collections' },
  ],
  deliverable: {
    goal: b(
      'In Java 17, write a console program that reads gate commands from a file (or the keyboard), parks and releases vehicles, and prints receipts and a daily report exactly as in the example. Fees come from polymorphism, not from if/else on the vehicle type.',
      'Java 17-এ একটা কনসোল প্রোগ্রাম লেখো, যা একটা ফাইল (বা কিবোর্ড) থেকে গেটের কমান্ড পড়ে, গাড়ি পার্ক করে আর ছাড়ে, আর উদাহরণের মতো হুবহু রসিদ আর দৈনিক রিপোর্ট প্রিন্ট করে। ফি আসবে পলিমরফিজম থেকে, গাড়ির ধরন ধরে if/else থেকে না।'),
    requirements: [
      b('`abstract class Vehicle` (plate, entry time) with `abstract int hourlyRate()`, `abstract int dailyCap()` and `abstract String bayPrefix()`; subclasses Motorcycle (৳20/h, cap ৳150, bays M), Car (৳50/h, cap ৳400, bays C), Microbus (৳80/h, cap ৳600, bays B). Fields private, with getters only where needed.', '`abstract class Vehicle` (plate, entry time), সঙ্গে `abstract int hourlyRate()`, `abstract int dailyCap()` আর `abstract String bayPrefix()`; সাবক্লাস Motorcycle (৳২০/ঘণ্টা, সর্বোচ্চ ৳১৫০, বে M), Car (৳৫০/ঘণ্টা, সর্বোচ্চ ৳৪০০, বে C), Microbus (৳৮০/ঘণ্টা, সর্বোচ্চ ৳৬০০, বে B)। ফিল্ড private, শুধু যেখানে দরকার সেখানে getter।'),
      b('Fee (one method in Vehicle, using the abstract ones): stays of 30 minutes or less are free; otherwise every started hour is charged (ceil(minutes / 60) × rate), capped at the daily cap. All stays end on the day they start.', 'ফি (Vehicle-এ একটাই মেথড, abstract মেথডগুলো ব্যবহার করে): ৩০ মিনিট বা কম থাকলে ফ্রি; নইলে প্রতিটা শুরু হওয়া ঘণ্টার ভাড়া (ceil(minutes / 60) × rate), সর্বোচ্চ দৈনিক সীমা পর্যন্ত। সব থাকা যেদিন শুরু সেদিনই শেষ।'),
      b('Bays: 2 motorcycle (M-01, M-02), 2 car (C-01, C-02), 1 microbus (B-01); always the lowest free number. A full type throws `GarageFullException`; an unknown plate on EXIT throws `VehicleNotFoundException`; a plate already inside throws `IllegalStateException`. The program catches them and prints the message.', 'বে: ২টা মোটরসাইকেল (M-01, M-02), ২টা কার (C-01, C-02), ১টা মাইক্রোবাস (B-01); সবসময় সবচেয়ে ছোট ফাঁকা নম্বর। কোনো ধরন ভরা থাকলে `GarageFullException`; EXIT-এ অজানা প্লেট হলে `VehicleNotFoundException`; আগে থেকেই ভেতরে থাকা প্লেট হলে `IllegalStateException`। প্রোগ্রাম এগুলো ধরে মেসেজ প্রিন্ট করবে।'),
      b('Plates look like `DM-GA-12-3456` (2–3 letters, 2–3 letters, 2 digits, 4 digits); times are HH:MM. Invalid input prints a message and is ignored.', 'প্লেট দেখতে `DM-GA-12-3456`-এর মতো (২–৩ অক্ষর, ২–৩ অক্ষর, ২ অঙ্ক, ৪ অঙ্ক); সময় HH:MM। ভুল ইনপুট মেসেজ দিয়ে বাদ দেওয়া হয়।'),
      b('Commands: `ENTER TYPE PLATE HH:MM`, `EXIT PLATE HH:MM`, `STATUS`, `REPORT`. Store parked vehicles in a `Map<String, Vehicle>` and bays per type in collections.', 'কমান্ড: `ENTER TYPE PLATE HH:MM`, `EXIT PLATE HH:MM`, `STATUS`, `REPORT`। পার্ক করা গাড়ি একটা `Map<String, Vehicle>`-এ রাখো, আর প্রতিটা ধরনের বে কালেকশনে।'),
      b('Add `ElectricBike` (৳10/h, cap ৳80, shares motorcycle bays) as the last step and show in the README that no existing class had to change except where bays are created.', 'শেষ ধাপে `ElectricBike` (৳১০/ঘণ্টা, সর্বোচ্চ ৳৮০, মোটরসাইকেলের বে ব্যবহার করে) যোগ করো, আর README-তে দেখাও যে বে তৈরির জায়গা ছাড়া আর কোনো ক্লাস বদলাতে হয়নি।'),
      b('JUnit 5 tests (or a test main) for the fee: 0, 30, 31, 60, 61 minutes and the cap, for every type.', 'ফির জন্য JUnit 5 টেস্ট (বা একটা টেস্ট main): ০, ৩০, ৩১, ৬০, ৬১ মিনিট আর সর্বোচ্চ সীমা, প্রতিটা ধরনের জন্য।'),
    ],
    examples: [
      { title: b('gate.txt (in the starter): exact output', 'gate.txt (স্টার্টারে আছে): হুবহু আউটপুট'), text: `Car DM-GA-12-3456 parked in C-01 at 09:10
Motorcycle DM-LA-21-0007 parked in M-01 at 08:00
Microbus DM-CHA-11-2020 parked in B-01 at 07:00
No microbus bay is free. Try again later.
---------- RECEIPT ----------
Plate     DM-LA-21-0007 (Motorcycle)
Bay       M-01
In/Out    08:00 - 08:25
Duration  0 h 25 min
Charge    first 30 minutes free
Total     ৳0
-----------------------------
---------- RECEIPT ----------
Plate     DM-GA-12-3456 (Car)
Bay       C-01
In/Out    09:10 - 11:45
Duration  2 h 35 min
Charge    3 h x ৳50 = ৳150
Total     ৳150
-----------------------------
---------- RECEIPT ----------
Plate     DM-CHA-11-2020 (Microbus)
Bay       B-01
In/Out    07:00 - 19:30
Duration  12 h 30 min
Charge    13 h x ৳80 = ৳1040, daily cap ৳600
Total     ৳600
-----------------------------
No vehicle with plate DM-XX-00-0000 is inside.
Report: 3 exits, revenue ৳750 (Car ৳150, Microbus ৳600, Motorcycle ৳0)` },
    ],
    starter: [
      { name: 'gate.txt', lang: 'text', code: `ENTER CAR DM-GA-12-3456 09:10
ENTER MOTORCYCLE DM-LA-21-0007 08:00
ENTER MICROBUS DM-CHA-11-2020 07:00
ENTER MICROBUS DM-KHA-14-1111 09:30
EXIT DM-LA-21-0007 08:25
EXIT DM-GA-12-3456 11:45
EXIT DM-CHA-11-2020 19:30
EXIT DM-XX-00-0000 20:00
REPORT
` },
    ],
    files: [
      { name: '*.java', required: true, what: b('All source files (one public class per file).', 'সব সোর্স ফাইল (প্রতি ফাইলে একটা public ক্লাস)।') },
      { name: 'output.txt', required: true, what: b('Output for gate.txt and for a file of your own with invalid input and an ElectricBike.', 'gate.txt আর ভুল ইনপুট ও একটা ElectricBike-সহ তোমার নিজের একটা ফাইলের আউটপুট।') },
      { name: 'README.md', required: true, what: b('A UML class diagram (Mermaid or image), how to compile and run, and the ElectricBike change.', 'একটা UML ক্লাস ডায়াগ্রাম (Mermaid বা ছবি), কীভাবে কম্পাইল আর রান করতে হয়, আর ElectricBike-এর পরিবর্তন।') },
      { name: 'uml*', required: false, what: b('Optional: the class diagram as an image.', 'ঐচ্ছিক: ছবি হিসেবে ক্লাস ডায়াগ্রাম।') },
    ],
    ui: [
      b('Receipts are aligned and easy to read on a narrow thermal printer (29 characters wide).', 'রসিদ সোজা আর সরু থার্মাল প্রিন্টারে (২৯ অক্ষর চওড়া) পড়া সহজ।'),
      b('Messages for problems tell the guard what to do next, never a stack trace.', 'সমস্যার মেসেজ গার্ডকে বলে এরপর কী করতে হবে, কখনো stack trace না।'),
      b('STATUS shows each bay as free or with its plate and entry time.', 'STATUS প্রতিটা বে ফাঁকা নাকি প্লেট আর ঢোকার সময়সহ ভরা, তা দেখায়।'),
    ],
    selfTest: [
      b('Diff your output with the example.', 'তোমার আউটপুট উদাহরণের সঙ্গে diff করো।'),
      b('Test exactly 30, 31, 60 and 61 minutes for each type.', 'প্রতিটা ধরনের জন্য ঠিক ৩০, ৩১, ৬০ আর ৬১ মিনিট টেস্ট করো।'),
      b('Enter the same plate twice and exit a plate twice.', 'একই প্লেট দুবার ঢোকাও, আর একটা প্লেট দুবার বের করো।'),
    ],
    stretch: [
      b('Monthly passes: a Pass decorator or strategy that makes the fee ৳0 for registered plates.', 'মাসিক পাস: একটা Pass decorator বা strategy, যা নিবন্ধিত প্লেটের ফি ৳০ করে।'),
      b('Overnight stays that cross midnight, with a cap per calendar day.', 'মাঝরাত পেরোনো রাতের থাকা, প্রতি ক্যালেন্ডার দিনে সর্বোচ্চ সীমাসহ।'),
    ],
    rubric: [
      { id: 'correct', area: 'result', weight: 30, title: b('Correct fees and receipts', 'সঠিক ফি আর রসিদ'),
        look: 'output.txt matches the example exactly (free under 30 min, ceil hours, cap, bay numbers, full message, not-found message, report totals); ElectricBike works.' },
      { id: 'oop', area: 'code', weight: 30, title: b('Object-oriented design', 'অবজেক্ট-ওরিয়েন্টেড ডিজাইন'),
        look: 'Abstract Vehicle with abstract rate/cap/prefix, fee computed once in the base class via polymorphism (no instanceof/switch on type for fees), private fields, custom exceptions extending Exception/RuntimeException appropriately, Map for parked vehicles; adding ElectricBike touches only the new class and bay setup.' },
      { id: 'tests', area: 'result', weight: 15, title: b('Tests', 'টেস্ট'),
        look: 'JUnit (or test main) covers 0/30/31/60/61 minutes and caps for every type, all passing.' },
      { id: 'ui', area: 'ui', weight: 10, title: b('Receipts and messages', 'রসিদ আর মেসেজ'),
        look: 'Aligned 29-character receipts, helpful messages without stack traces, readable STATUS.' },
      { id: 'docs', area: 'docs', weight: 15, title: b('UML and README', 'UML আর README'),
        look: 'Correct class diagram (inheritance arrows, abstract marked), build/run commands, explanation of the open/closed benefit with ElectricBike.' },
    ],
    checks: [
      { id: 'abstract', rubric: 'oop', file: '*.java', test: { re: r`abstract\s+class\s+Vehicle` },
        label: b('Abstract Vehicle class', 'Abstract Vehicle ক্লাস'),
        hint: b('Declare public abstract class Vehicle with abstract rate, cap and bay-prefix methods.', 'abstract rate, cap আর bay-prefix মেথডসহ public abstract class Vehicle ঘোষণা করো।') },
      { id: 'subclasses', rubric: 'oop', file: '*.java', test: { all: [r`class\s+Car\s+extends\s+Vehicle`, r`class\s+Motorcycle\s+extends\s+Vehicle`, r`class\s+Microbus\s+extends\s+Vehicle`, r`class\s+ElectricBike\s+extends`] },
        label: b('Vehicle subclasses, including ElectricBike', 'ElectricBike-সহ Vehicle-এর সাবক্লাস'),
        hint: b('Add Car, Motorcycle, Microbus and ElectricBike extending Vehicle.', 'Vehicle থেকে extends করা Car, Motorcycle, Microbus আর ElectricBike যোগ করো।') },
      { id: 'exceptions', rubric: 'oop', file: '*.java', test: { all: [r`class\s+GarageFullException\s+extends`, r`class\s+VehicleNotFoundException\s+extends`] },
        label: b('Custom exceptions defined', 'নিজস্ব exception সংজ্ঞায়িত'),
        hint: b('Create GarageFullException and VehicleNotFoundException.', 'GarageFullException আর VehicleNotFoundException বানাও।') },
      { id: 'no-instanceof-fee', rubric: 'oop', file: '*.java', test: { not: r`instanceof\s+(Car|Motorcycle|Microbus)` },
        label: b('No instanceof checks on vehicle types', 'গাড়ির ধরন ধরে কোনো instanceof যাচাই নেই'),
        hint: b('Let each subclass supply its rate and cap; the base class computes the fee.', 'প্রতিটা সাবক্লাস নিজের rate আর cap দেবে; base ক্লাস ফি হিসাব করবে।') },
      { id: 'sample', rubric: 'correct', file: 'output.txt', test: { all: [r`3 h x ৳50 = ৳150`, r`daily cap ৳600`, r`first 30 minutes free`, r`revenue ৳750`] },
        label: b('Sample receipts match', 'নমুনা রসিদ মেলে'),
        hint: b('Round started hours up and apply the daily cap after.', 'শুরু হওয়া ঘণ্টা ওপরের দিকে রাউন্ড করো, তারপর দৈনিক সীমা প্রয়োগ করো।') },
      { id: 'tests', rubric: 'tests', file: '*.java', test: { re: r`@Test|assert` },
        label: b('Fee tests included', 'ফির টেস্ট আছে'),
        hint: b('Add JUnit 5 tests (or assertions in a test main) for the fee rules.', 'ফির নিয়মের জন্য JUnit 5 টেস্ট (বা টেস্ট main-এ assertion) যোগ করো।') },
    ],
    tools: b('JDK 17 with IntelliJ IDEA Community, VS Code or NetBeans; JUnit 5. Mermaid or draw.io for the UML.', 'IntelliJ IDEA Community, VS Code বা NetBeans-সহ JDK 17; JUnit 5। UML-এর জন্য Mermaid বা draw.io।'),
  },
};

const registration: CourseProject = {
  id: 'oop-course-registration',
  subject: 'oop-java',
  level: 'intermediate',
  free: false,
  hours: 12,
  title: b('Course registration with prerequisites and waitlists', 'প্রি-রিকুইজিট আর ওয়েটলিস্টসহ কোর্স রেজিস্ট্রেশন'),
  summary: b(
    'Build the advising-week registration engine: interfaces and a generic repository, prerequisite and credit-limit rules, section capacity with a FIFO waitlist that promotes automatically, CSV loading, and sorted reports with Comparators and streams.',
    'অ্যাডভাইজিং সপ্তাহের রেজিস্ট্রেশন ইঞ্জিন বানাও: ইন্টারফেস আর একটা জেনেরিক রিপোজিটরি, প্রি-রিকুইজিট আর ক্রেডিট-সীমার নিয়ম, নিজে থেকে ওপরে তোলে এমন FIFO ওয়েটলিস্টসহ সেকশনের ধারণক্ষমতা, CSV লোড, আর Comparator ও stream দিয়ে সাজানো রিপোর্ট।'),
  scenario: {
    from: b('Registrar’s office, a private university (fictional)', 'রেজিস্ট্রার অফিস, একটা প্রাইভেট বিশ্ববিদ্যালয় (কাল্পনিক)'),
    text: b(
      'During advising week the portal lets students take courses without the prerequisite, and when someone drops a full course nobody on the waiting list hears about it. We need a clean core we can test before plugging it into the portal: same rules for everyone, and a clear reason for every refusal.',
      'অ্যাডভাইজিং সপ্তাহে পোর্টাল প্রি-রিকুইজিট ছাড়াই স্টুডেন্টদের কোর্স নিতে দেয়, আর কেউ ভরা কোর্স ছাড়লে ওয়েটিং লিস্টের কেউ জানতে পারে না। পোর্টালে বসানোর আগে টেস্ট করা যায় এমন একটা পরিষ্কার মূল অংশ চাই: সবার জন্য একই নিয়ম, আর প্রতিটা প্রত্যাখ্যানের স্পষ্ট কারণ।'),
  },
  topics: [
    { label: b('Interfaces', 'ইন্টারফেস'), track: 'oop-java', topic: 'oop-interfaces' },
    { label: b('Generics', 'জেনেরিক্স'), track: 'oop-java', topic: 'oop-generics' },
    { label: b('Collections framework', 'কালেকশন ফ্রেমওয়ার্ক'), track: 'oop-java', topic: 'oop-collections' },
    { label: b('Comparable and Comparator', 'Comparable আর Comparator'), track: 'oop-java', topic: 'oop-comparable-comparator' },
    { label: b('Lambdas and streams', 'Lambda আর stream'), track: 'oop-java', topic: 'oop-lambdas-streams' },
    { label: b('File input and output', 'ফাইল ইনপুট আর আউটপুট'), track: 'oop-java', topic: 'oop-file-io' },
  ],
  deliverable: {
    goal: b(
      'In Java 17, load courses.csv and students.csv, process the commands in commands.txt, and print exactly the expected output. Rules live in small classes behind an interface, so a new rule can be added without editing the registration service.',
      'Java 17-এ courses.csv আর students.csv লোড করো, commands.txt-এর কমান্ডগুলো চালাও, আর হুবহু প্রত্যাশিত আউটপুট প্রিন্ট করো। নিয়মগুলো একটা ইন্টারফেসের পেছনে ছোট ছোট ক্লাসে থাকবে, যাতে রেজিস্ট্রেশন সার্ভিস না বদলেই নতুন নিয়ম যোগ করা যায়।'),
    requirements: [
      b('Records or classes Course (code, title, credits, capacity, prerequisites) and Student (id, name, completed courses). A generic `Repository<T, K>` interface with an in-memory implementation stores both.', 'Record বা ক্লাস Course (code, title, credits, capacity, prerequisites) আর Student (id, name, completed courses)। একটা জেনেরিক `Repository<T, K>` ইন্টারফেস আর তার in-memory ইমপ্লিমেন্টেশন দুটোই রাখে।'),
      b('`interface EnrolmentRule { Optional<String> check(Student s, Course c, Enrolments e); }` with rules: AlreadyCompleted, AlreadyEnrolled, Prerequisites (all must be completed; courses in progress do not count), CreditLimit (at most 9 enrolled credits; waitlisted courses do not count). Rules run in that order; the first refusal is reported.', '`interface EnrolmentRule { Optional<String> check(Student s, Course c, Enrolments e); }`, নিয়মসহ: AlreadyCompleted, AlreadyEnrolled, Prerequisites (সবগুলো সম্পন্ন হতে হবে; চলমান কোর্স গোনা হয় না), CreditLimit (সর্বোচ্চ ৯ ক্রেডিট নেওয়া যাবে; ওয়েটলিস্টের কোর্স গোনা হয় না)। নিয়মগুলো এই ক্রমে চলে; প্রথম প্রত্যাখ্যানটা জানানো হয়।'),
      b('If every rule passes but the section is full, the student joins a FIFO waitlist (`Queue`). On DROP, the first waitlisted student who still passes every rule is moved in (skipping and keeping anyone who would now break the credit limit).', 'সব নিয়ম পাস করার পরও সেকশন ভরা থাকলে স্টুডেন্ট একটা FIFO ওয়েটলিস্টে (`Queue`) যায়। DROP হলে, এখনো সব নিয়ম পাস করে এমন প্রথম ওয়েটলিস্টের স্টুডেন্টকে ভেতরে নেওয়া হয় (যে এখন ক্রেডিট সীমা ভাঙবে তাকে টপকে, কিন্তু তালিকায় রেখে)।'),
      b('Commands: `ENROL student course`, `DROP student course`, `SHOW course`, `REPORT student`. Output lines exactly as in the example. Unknown students or courses give a clear message.', 'কমান্ড: `ENROL student course`, `DROP student course`, `SHOW course`, `REPORT student`। আউটপুট লাইন হুবহু উদাহরণের মতো। অজানা স্টুডেন্ট বা কোর্সে স্পষ্ট মেসেজ।'),
      b('REPORT lists a student’s enrolled courses sorted by code (a Comparator), total credits, and waitlist positions, using streams for the totals.', 'REPORT একজন স্টুডেন্টের নেওয়া কোর্সগুলো কোড ধরে সাজিয়ে (একটা Comparator), মোট ক্রেডিট আর ওয়েটলিস্টের অবস্থান দেখায়, মোট হিসাবে stream ব্যবহার করে।'),
      b('Bad CSV lines (wrong number of fields, credits not a number) are reported with the line number and skipped; the program never crashes on input.', 'ভুল CSV লাইন (ফিল্ডের সংখ্যা ভুল, ক্রেডিট সংখ্যা না) লাইন নম্বরসহ জানিয়ে বাদ দেওয়া হয়; ইনপুটের কারণে প্রোগ্রাম কখনো ক্র্যাশ করে না।'),
      b('JUnit 5 tests for each rule and for waitlist promotion, including the skip case.', 'প্রতিটা নিয়ম আর ওয়েটলিস্ট থেকে তোলার জন্য JUnit 5 টেস্ট, টপকে যাওয়ার কেসসহ।'),
    ],
    examples: [
      { title: b('commands.txt with the starter CSV files: exact output', 'স্টার্টারের CSV ফাইলসহ commands.txt: হুবহু আউটপুট'), text: `ENROL Rafi CSE220 -> enrolled (CSE220 1/2)
ENROL Tuhin CSE220 -> refused: missing prerequisite CSE110
ENROL Nabila CSE220 -> enrolled (CSE220 2/2)
ENROL Tuhin CSE110 -> enrolled (CSE110 1/2)
ENROL Tuhin PHY111 -> enrolled (PHY111 1/1)
ENROL Rafi PHY111 -> waitlisted (#1 for PHY111)
ENROL Nabila PHY111 -> waitlisted (#2 for PHY111)
ENROL Rafi CSE230 -> enrolled (CSE230 1/2)
ENROL Rafi MAT120 -> refused: already completed MAT120
ENROL Rafi CSE221 -> refused: missing prerequisite CSE220
DROP Tuhin PHY111 -> dropped; Rafi moved from the waitlist into PHY111
ENROL Rafi ENG101 -> refused: credit limit 9 (would be 12)
SHOW PHY111 -> PHY111 Physics I (1/1): Rafi | waitlist: Nabila
REPORT Rafi -> CSE220 (3), CSE230 (3), PHY111 (3) | 9 credits | waitlists: none` },
    ],
    starter: [
      { name: 'courses.csv', lang: 'csv', code: `code,title,credits,capacity,prerequisites
CSE110,Programming Language I,3,2,
CSE220,Data Structures,3,2,CSE110
CSE221,Algorithms,3,2,CSE220
CSE230,Discrete Mathematics,3,2,MAT120
MAT120,Calculus I,3,3,
PHY111,Physics I,3,1,
ENG101,English Fundamentals,3,3,
` },
      { name: 'students.csv', lang: 'csv', note: b('Completed courses are separated by semicolons.', 'সম্পন্ন কোর্সগুলো সেমিকোলন দিয়ে আলাদা।'), code: `id,name,completed
Rafi,Rafiul Karim,CSE110;MAT120
Nabila,Nabila Hossain,CSE110
Tuhin,Tuhin Ahmed,
` },
      { name: 'commands.txt', lang: 'text', code: `ENROL Rafi CSE220
ENROL Tuhin CSE220
ENROL Nabila CSE220
ENROL Tuhin CSE110
ENROL Tuhin PHY111
ENROL Rafi PHY111
ENROL Nabila PHY111
ENROL Rafi CSE230
ENROL Rafi MAT120
ENROL Rafi CSE221
DROP Tuhin PHY111
ENROL Rafi ENG101
SHOW PHY111
REPORT Rafi
` },
    ],
    files: [
      { name: '*.java', required: true, what: b('All source and test files.', 'সব সোর্স আর টেস্ট ফাইল।') },
      { name: 'output.txt', required: true, what: b('Output for the starter files and for a command file of your own with bad CSV lines and the waitlist skip case.', 'স্টার্টার ফাইলের আউটপুট, আর ভুল CSV লাইন ও ওয়েটলিস্টে টপকে যাওয়ার কেসসহ তোমার নিজের একটা কমান্ড ফাইলের আউটপুট।') },
      { name: 'README.md', required: true, what: b('Class diagram, how rules plug in, and how to run the tests.', 'ক্লাস ডায়াগ্রাম, নিয়মগুলো কীভাবে যুক্ত হয়, আর টেস্ট কীভাবে চালাতে হয়।') },
    ],
    ui: [
      b('Every refusal states the exact reason and what would fix it (the missing course, the credit total).', 'প্রতিটা প্রত্যাখ্যানে ঠিক কারণ আর কী করলে ঠিক হবে বলা থাকে (কোন কোর্স নেই, মোট ক্রেডিট কত)।'),
      b('Students on a waitlist always see their position.', 'ওয়েটলিস্টের স্টুডেন্টরা সবসময় নিজের অবস্থান দেখতে পায়।'),
      b('Output is one line per command, so the log is easy to audit.', 'প্রতি কমান্ডে এক লাইন আউটপুট, যাতে লগ যাচাই করা সহজ।'),
    ],
    selfTest: [
      b('Diff with the expected output.', 'প্রত্যাশিত আউটপুটের সঙ্গে diff করো।'),
      b('Waitlist skip: the first student in line is at the credit limit; the second must be promoted and the first must stay first in line.', 'ওয়েটলিস্টে টপকানো: লাইনের প্রথম স্টুডেন্ট ক্রেডিট সীমায়; দ্বিতীয়জনকে তুলতে হবে, আর প্রথমজন লাইনের প্রথমেই থাকবে।'),
      b('Add a sixth rule (e.g. no more than two CSE courses) without editing RegistrationService.', 'RegistrationService না বদলে একটা ষষ্ঠ নিয়ম যোগ করো (যেমন দুটোর বেশি CSE কোর্স না)।'),
    ],
    stretch: [
      b('Time slots: a TimeClash rule that refuses courses meeting at the same time.', 'সময়ের স্লট: একই সময়ে হওয়া কোর্স ফিরিয়ে দেয় এমন একটা TimeClash নিয়ম।'),
      b('Save and reload enrolments as JSON or CSV between runs.', 'দুই রানের মাঝে enrolment JSON বা CSV হিসেবে সেভ আর লোড করো।'),
    ],
    rubric: [
      { id: 'correct', area: 'result', weight: 30, title: b('Correct registration behaviour', 'সঠিক রেজিস্ট্রেশনের আচরণ'),
        look: 'Starter output matches the example exactly; rule order; in-progress courses not counting as prerequisites; waitlist FIFO with promotion and skip; credit limit ignoring waitlists.' },
      { id: 'design', area: 'code', weight: 30, title: b('Interfaces, generics and collections', 'ইন্টারফেস, জেনেরিক্স আর কালেকশন'),
        look: 'EnrolmentRule interface with one class per rule, generic Repository<T,K>, Queue for waitlists, Map/Set used appropriately, Comparator + streams in REPORT, open for new rules without modifying the service.' },
      { id: 'tests', area: 'result', weight: 15, title: b('Tests', 'টেস্ট'),
        look: 'JUnit tests per rule and for promotion including the skip case; bad CSV handling tested or shown.' },
      { id: 'ui', area: 'ui', weight: 10, title: b('Messages', 'মেসেজ'),
        look: 'Clear one-line results with reasons and positions, helpful errors for unknown ids and bad CSV lines.' },
      { id: 'docs', area: 'docs', weight: 15, title: b('README and diagram', 'README আর ডায়াগ্রাম'),
        look: 'Class diagram showing interfaces and generics, explanation of how to add a rule, run instructions.' },
    ],
    checks: [
      { id: 'interface', rubric: 'design', file: '*.java', test: { re: r`interface\s+EnrolmentRule` },
        label: b('EnrolmentRule interface defined', 'EnrolmentRule ইন্টারফেস সংজ্ঞায়িত'),
        hint: b('Define interface EnrolmentRule and one class per rule.', 'interface EnrolmentRule আর প্রতিটা নিয়মের জন্য একটা ক্লাস লেখো।') },
      { id: 'generic', rubric: 'design', file: '*.java', test: { re: r`interface\s+Repository\s*<\s*\w+\s*,\s*\w+\s*>` },
        label: b('Generic Repository<T, K>', 'জেনেরিক Repository<T, K>'),
        hint: b('Write interface Repository<T, K> with save, find and all.', 'save, find আর all-সহ interface Repository<T, K> লেখো।') },
      { id: 'queue', rubric: 'design', file: '*.java', test: { re: r`Queue<|Deque<` },
        label: b('Waitlists use a Queue', 'ওয়েটলিস্টে Queue ব্যবহার'),
        hint: b('Keep each course’s waitlist in a Queue (e.g. ArrayDeque).', 'প্রতিটা কোর্সের ওয়েটলিস্ট একটা Queue-তে রাখো (যেমন ArrayDeque)।') },
      { id: 'comparator', rubric: 'design', file: '*.java', test: { re: r`Comparator\.|\.sorted\(|implements\s+Comparable` },
        label: b('Sorting with Comparator or streams', 'Comparator বা stream দিয়ে সাজানো'),
        hint: b('Sort the report with Comparator.comparing(Course::code).', 'Comparator.comparing(Course::code) দিয়ে রিপোর্ট সাজাও।') },
      { id: 'sample', rubric: 'correct', file: 'output.txt', test: { all: [r`refused: missing prerequisite CSE220`, r`Rafi moved from the waitlist into PHY111`, r`refused: credit limit 9 \(would be 12\)`, r`9 credits`] },
        label: b('Sample output matches', 'নমুনার আউটপুট মেলে'),
        hint: b('In-progress courses don’t satisfy prerequisites; waitlisted courses don’t count towards credits.', 'চলমান কোর্স প্রি-রিকুইজিট পূরণ করে না; ওয়েটলিস্টের কোর্স ক্রেডিটে গোনা হয় না।') },
      { id: 'tests', rubric: 'tests', file: '*.java', test: { re: r`@Test` },
        label: b('JUnit tests included', 'JUnit টেস্ট আছে'),
        hint: b('Add JUnit 5 tests for every rule and promotion.', 'প্রতিটা নিয়ম আর ওপরে তোলার জন্য JUnit 5 টেস্ট যোগ করো।') },
    ],
    tools: b('JDK 17, JUnit 5, and IntelliJ IDEA Community, VS Code or NetBeans (Maven or Gradle optional).', 'JDK 17, JUnit 5, আর IntelliJ IDEA Community, VS Code বা NetBeans (Maven বা Gradle ঐচ্ছিক)।'),
  },
};

const booking: CourseProject = {
  id: 'oop-bus-booking-gui',
  subject: 'oop-java',
  level: 'advanced',
  free: false,
  hours: 16,
  title: b('Bus seat booking desktop app (Swing, MVC)', 'বাসের সিট বুকিং ডেস্কটপ অ্যাপ (Swing, MVC)'),
  summary: b(
    'Build a counter app for an intercity bus company: a clickable seat map, fares, booking and cancelling, saved to disk, structured as Model-View-Controller with the observer pattern and a model fully covered by unit tests.',
    'একটা আন্তঃজেলা বাস কোম্পানির কাউন্টারের জন্য অ্যাপ বানাও: ক্লিক করা যায় এমন সিটের নকশা, ভাড়া, বুকিং আর বাতিল, ডিস্কে সেভ, Model-View-Controller গঠনে observer pattern-সহ, আর এমন একটা model, যার পুরোটা ইউনিট টেস্টে ঢাকা।'),
  scenario: {
    from: b('Counter manager, Padma Express (fictional)', 'কাউন্টার ম্যানেজার, পদ্মা এক্সপ্রেস (কাল্পনিক)'),
    text: b(
      'Our counter staff sell Dhaka–Rajshahi tickets from a paper chart and sometimes sell the same seat twice. We want a simple desktop app: click seats, take the passenger’s name and phone, print a ticket. Two counters will run it, so the screen must always show the true state of every seat.',
      'আমাদের কাউন্টারের কর্মীরা কাগজের চার্ট থেকে ঢাকা–রাজশাহীর টিকিট বিক্রি করেন, আর মাঝে মাঝে একই সিট দুবার বিক্রি হয়ে যায়। আমরা একটা সহজ ডেস্কটপ অ্যাপ চাই: সিটে ক্লিক, যাত্রীর নাম আর ফোন নেওয়া, টিকিট প্রিন্ট। দুটো কাউন্টারে চলবে, তাই স্ক্রিনে সবসময় প্রতিটা সিটের আসল অবস্থা দেখাতে হবে।'),
  },
  topics: [
    { label: b('Swing basics', 'Swing-এর মূল বিষয়'), track: 'oop-java', topic: 'oop-swing-basics' },
    { label: b('Event handling', 'ইভেন্ট হ্যান্ডলিং'), track: 'oop-java', topic: 'oop-event-handling' },
    { label: b('Design patterns (observer)', 'ডিজাইন প্যাটার্ন (observer)'), track: 'oop-java', topic: 'oop-design-patterns' },
    { label: b('SOLID principles', 'SOLID নীতি'), track: 'oop-java', topic: 'oop-solid-principles' },
    { label: b('File input and output', 'ফাইল ইনপুট আর আউটপুট'), track: 'oop-java', topic: 'oop-file-io' },
    { label: b('Enums and records', 'Enum আর record'), track: 'oop-java', topic: 'oop-enums-records' },
  ],
  deliverable: {
    goal: b(
      'A Java 17 Swing application with a strict MVC split: the model (trip, seats, bookings, fares, rules) has no Swing imports and notifies listeners; the view draws the seat map and forms; the controller turns clicks into model calls. Bookings persist to a file and survive restarts.',
      'কঠোর MVC বিভাজনসহ একটা Java 17 Swing অ্যাপ্লিকেশন: model-এ (trip, seat, booking, fare, নিয়ম) কোনো Swing import নেই আর এটা listener-দের জানায়; view সিটের নকশা আর ফর্ম আঁকে; controller ক্লিককে model-এর কলে রূপ দেয়। বুকিং একটা ফাইলে থাকে আর রিস্টার্টের পরও টিকে থাকে।'),
    requirements: [
      b('One coach of 40 seats, rows A–J and columns 1–4 with an aisle between 2 and 3. Rows A–B are Business (৳1,200), the rest Economy (৳850). A seat state is an enum: AVAILABLE, SELECTED, BOOKED.', '৪০ সিটের একটা কোচ, A–J সারি আর ১–৪ কলাম, ২ আর ৩-এর মাঝে করিডর। A–B সারি Business (৳১,২০০), বাকি Economy (৳৮৫০)। সিটের অবস্থা একটা enum: AVAILABLE, SELECTED, BOOKED।'),
      b('Booking: select 1–4 seats on the map, enter the passenger name (2–40 letters) and phone (11 digits starting 01), and confirm. The model refuses already-booked seats and more than 4 seats with exceptions that the view shows as dialogs.', 'বুকিং: নকশায় ১–৪টা সিট বেছে যাত্রীর নাম (২–৪০ অক্ষর) আর ফোন (০১ দিয়ে শুরু ১১ অঙ্ক) দিয়ে নিশ্চিত করো। model আগে থেকে বুক করা সিট আর ৪টার বেশি সিট exception দিয়ে ফিরিয়ে দেয়, যা view ডায়ালগ হিসেবে দেখায়।'),
      b('Cancelling: find a booking by ticket number or phone, show its seats, confirm, and free them. Each ticket number is `PX-` plus 5 digits, never reused.', 'বাতিল: টিকিট নম্বর বা ফোন দিয়ে বুকিং খুঁজে তার সিট দেখাও, নিশ্চিত করো, আর সিটগুলো ফাঁকা করো। প্রতিটা টিকিট নম্বর `PX-` আর ৫টা অঙ্ক, কখনো আবার ব্যবহার হয় না।'),
      b('Observer: the model notifies registered listeners on every change; two windows open at once (two counters) both update instantly when either books or cancels.', 'Observer: প্রতিটা পরিবর্তনে model নিবন্ধিত listener-দের জানায়; একসঙ্গে খোলা দুটো উইন্ডো (দুই কাউন্টার) যেকোনোটায় বুক বা বাতিল হলে দুটোই সঙ্গে সঙ্গে আপডেট হয়।'),
      b('Persistence: save bookings to bookings.csv (or JSON) on every change and load on start; a damaged file is reported in a dialog and backed up, not silently lost.', 'স্থায়ী রাখা: প্রতিটা পরিবর্তনে বুকিং bookings.csv-তে (বা JSON) সেভ, আর শুরুতে লোড; নষ্ট ফাইল ডায়ালগে জানানো হয় আর ব্যাকআপ নেওয়া হয়, চুপচাপ হারিয়ে যায় না।'),
      b('Ticket: after booking, show a ticket panel (trip, date, seats, class, fare total, ticket number) with a Print button (printing to PDF through the system dialog is fine).', 'টিকিট: বুকিংয়ের পর একটা টিকিট প্যানেল দেখাও (trip, তারিখ, সিট, শ্রেণি, মোট ভাড়া, টিকিট নম্বর), একটা Print বোতামসহ (সিস্টেম ডায়ালগ দিয়ে PDF-এ প্রিন্ট হলেও চলবে)।'),
      b('JUnit 5 tests for the model only: booking, double booking, the 4-seat limit, cancel, fare totals and the listener being called.', 'শুধু model-এর জন্য JUnit 5 টেস্ট: বুকিং, দুবার বুকিং, ৪ সিটের সীমা, বাতিল, মোট ভাড়া আর listener কল হওয়া।'),
    ],
    examples: [
      { title: b('Fare totals the model must produce', 'model-কে যে মোট ভাড়া দিতে হবে'), text: `seats A1, A2          Business x2   ৳2,400
seats C3              Economy  x1   ৳850
seats B4, C1, C2, D1  1 Business + 3 Economy   ৳3,750
seats E1..E4 + F1     refused: at most 4 seats per booking` },
    ],
    starter: [],
    files: [
      { name: '*.java', required: true, what: b('All source and test files, in model, view and controller packages.', 'model, view আর controller প্যাকেজে সব সোর্স আর টেস্ট ফাইল।') },
      { name: 'screenshot*', required: true, what: b('At least three screenshots: the seat map with booked and selected seats, the booking form with a validation message, and a ticket.', 'অন্তত তিনটা স্ক্রিনশট: বুক করা আর বাছা সিটসহ নকশা, যাচাইয়ের মেসেজসহ বুকিং ফর্ম, আর একটা টিকিট।') },
      { name: 'README.md', required: true, what: b('Package structure and class diagram, how the observer works, how to run, and test results.', 'প্যাকেজের গঠন আর ক্লাস ডায়াগ্রাম, observer কীভাবে কাজ করে, কীভাবে চালাতে হয়, আর টেস্টের ফলাফল।') },
    ],
    ui: [
      b('Seat colours are explained in a legend and are not the only signal: booked seats also show a mark and are disabled, so colour-blind staff can use it.', 'সিটের রং একটা লেজেন্ডে বোঝানো, আর শুধু রং দিয়েই না: বুক করা সিটে একটা চিহ্নও থাকে আর সেগুলো নিষ্ক্রিয়, যাতে বর্ণান্ধ কর্মীরাও ব্যবহার করতে পারেন।'),
      b('The selection summary (seats, class, running total) updates as seats are clicked.', 'সিটে ক্লিক করার সঙ্গে সঙ্গে বাছাইয়ের সারাংশ (সিট, শ্রেণি, চলমান মোট) আপডেট হয়।'),
      b('Validation messages appear next to the field, and the Confirm button is enabled only when the form is valid.', 'যাচাইয়ের মেসেজ ফিল্ডের পাশে দেখায়, আর ফর্ম ঠিক থাকলেই শুধু Confirm বোতাম চালু হয়।'),
      b('Keyboard works: Tab order is logical, Enter confirms, Escape closes dialogs; the window resizes without overlapping parts.', 'কিবোর্ডে কাজ করে: Tab-এর ক্রম যৌক্তিক, Enter নিশ্চিত করে, Escape ডায়ালগ বন্ধ করে; উইন্ডো ছোট-বড় করলে অংশগুলো একটার ওপর আরেকটা পড়ে না।'),
    ],
    selfTest: [
      b('Open two windows, book in one, and check the other updates without clicking.', 'দুটো উইন্ডো খুলে একটায় বুক করো, আর দেখো ক্লিক ছাড়াই অন্যটা আপডেট হয় কি না।'),
      b('Close the app, reopen it, and check the bookings are still there.', 'অ্যাপ বন্ধ করে আবার খোলো, আর দেখো বুকিংগুলো আছে কি না।'),
      b('Search the model package for `javax.swing`: there must be none.', 'model প্যাকেজে `javax.swing` খোঁজো: একটাও থাকা চলবে না।'),
    ],
    stretch: [
      b('Several trips (date and time) chosen from a combo box, each with its own seat map.', 'কম্বো বক্স থেকে কয়েকটা trip (তারিখ আর সময়) বাছাই, প্রত্যেকটার নিজের সিটের নকশা।'),
      b('Undo the last booking with the command pattern.', 'command pattern দিয়ে শেষ বুকিং আনডু।'),
    ],
    rubric: [
      { id: 'features', area: 'result', weight: 25, title: b('Booking features', 'বুকিংয়ের ফিচার'),
        look: 'Booking, cancelling, fare totals (as in the example), 4-seat limit, double-booking refusal, ticket numbers, ticket panel, persistence across restarts.' },
      { id: 'mvc', area: 'code', weight: 25, title: b('MVC and observer design', 'MVC আর observer ডিজাইন'),
        look: 'Model free of Swing, listener interface with notify on change, two views updating, controller translating events, enums/records used well, SOLID respected.' },
      { id: 'ui', area: 'ui', weight: 25, title: b('Interface quality', 'ইন্টারফেসের মান'),
        look: 'Clear seat map with legend and non-colour cues, live selection summary, inline validation, enabled/disabled states, keyboard support, sensible layout managers, readable ticket. Judge screenshots if visible; if not, judge from the view code and say so.' },
      { id: 'tests', area: 'result', weight: 15, title: b('Model tests', 'Model-এর টেস্ট'),
        look: 'JUnit tests cover booking, double booking, limit, cancel, fares and listener notification; all pass.' },
      { id: 'docs', area: 'docs', weight: 10, title: b('README', 'README ফাইল'),
        look: 'Package structure, class diagram, observer explanation, run instructions, test results.' },
    ],
    checks: [
      { id: 'swing', rubric: 'ui', file: '*.java', test: { re: r`import\s+javax\.swing` },
        label: b('Uses Swing', 'Swing ব্যবহার করে'),
        hint: b('Build the view with javax.swing components.', 'javax.swing কম্পোনেন্ট দিয়ে view বানাও।') },
      { id: 'packages', rubric: 'mvc', file: '*.java', test: { all: [r`package\s+[\w.]*model`, r`package\s+[\w.]*view`, r`package\s+[\w.]*controller`] },
        label: b('Model, view and controller packages', 'model, view আর controller প্যাকেজ'),
        hint: b('Put classes in model, view and controller packages.', 'ক্লাসগুলো model, view আর controller প্যাকেজে রাখো।') },
      { id: 'listener', rubric: 'mvc', file: '*.java', test: { re: r`interface\s+\w*(Listener|Observer)|PropertyChangeSupport` },
        label: b('Observer/listener interface', 'Observer/listener ইন্টারফেস'),
        hint: b('Define a listener interface (or use PropertyChangeSupport) in the model.', 'model-এ একটা listener ইন্টারফেস সংজ্ঞায়িত করো (বা PropertyChangeSupport ব্যবহার করো)।') },
      { id: 'enum', rubric: 'mvc', file: '*.java', test: { re: r`enum\s+\w*(Seat|State|Status)\w*` },
        label: b('Seat state is an enum', 'সিটের অবস্থা একটা enum'),
        hint: b('Use enum SeatState { AVAILABLE, SELECTED, BOOKED }.', 'enum SeatState { AVAILABLE, SELECTED, BOOKED } ব্যবহার করো।') },
      { id: 'tests', rubric: 'tests', file: '*.java', test: { re: r`@Test` },
        label: b('Model tests included', 'Model-এর টেস্ট আছে'),
        hint: b('Add JUnit 5 tests for the model.', 'model-এর জন্য JUnit 5 টেস্ট যোগ করো।') },
      { id: 'screenshots', rubric: 'ui', test: { images: 3 },
        label: b('Three screenshots uploaded', 'তিনটা স্ক্রিনশট আপলোড হয়েছে'),
        hint: b('Upload the seat map, the form with a validation message, and a ticket.', 'সিটের নকশা, যাচাইয়ের মেসেজসহ ফর্ম, আর একটা টিকিটের স্ক্রিনশট আপলোড করো।') },
    ],
    tools: b('JDK 17, IntelliJ IDEA Community or NetBeans (with its GUI builder, optional), JUnit 5.', 'JDK 17, IntelliJ IDEA Community বা NetBeans (চাইলে তার GUI builder), JUnit 5।'),
  },
};

export const OOP_JAVA: CourseProject[] = [parking, registration, booking];
