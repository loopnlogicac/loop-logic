// Compiler Design: a hand-written lexer (lexical analysis), an LL(1) parser
// generator (syntax analysis), and a three-address-code generator with a local
// optimiser (intermediate code, basic blocks, optimisation). Every sample output
// below was produced by a reference implementation.

import { b, r, type CourseProject } from './types.ts';

const lexer: CourseProject = {
  id: 'cd-minic-lexer',
  subject: 'compiler',
  level: 'core',
  free: true,
  hours: 8,
  title: b('A hand-written lexer for MiniC', 'MiniC-এর জন্য হাতে লেখা লেক্সার'),
  summary: b(
    'Turn MiniC source code into tokens with line and column numbers, skip comments, recover from errors and build a symbol table, using a character-by-character state machine instead of regular-expression libraries.',
    'MiniC সোর্স কোডকে লাইন আর কলাম নম্বরসহ টোকেনে ভাগ করো, কমেন্ট বাদ দাও, এরর থেকে সামলে উঠে চালিয়ে যাও আর একটা সিম্বল টেবিল বানাও; রেগুলার এক্সপ্রেশন লাইব্রেরি না, অক্ষর ধরে ধরে চলা একটা স্টেট মেশিন দিয়ে।'),
  scenario: {
    from: b('Teaching assistant, compiler course', 'টিচিং অ্যাসিস্ট্যান্ট, কম্পাইলার কোর্স'),
    text: b(
      'This term the class builds a small compiler for MiniC, piece by piece. Everyone’s parser next month will read your token stream, so the format must be exactly the same for all of us. I also want error messages good enough that a first-year student can find the mistake from the line and column alone.',
      'এই টার্মে ক্লাস ধাপে ধাপে MiniC-এর জন্য একটা ছোট কম্পাইলার বানাবে। আগামী মাসে সবার পার্সার তোমার টোকেন স্ট্রিম পড়বে, তাই ফরম্যাট সবার জন্য হুবহু এক হতে হবে। আমি এমন এরর মেসেজও চাই, যাতে প্রথম বর্ষের একজন স্টুডেন্ট শুধু লাইন আর কলাম দেখেই ভুলটা খুঁজে পায়।'),
  },
  topics: [
    { label: b('Role of the lexical analyser', 'লেক্সিক্যাল অ্যানালাইজারের ভূমিকা'), track: 'compiler-design', topic: 'cd-lexical-analysis' },
    { label: b('Regular expressions for tokens', 'টোকেনের জন্য রেগুলার এক্সপ্রেশন'), track: 'compiler-design', topic: 'cd-regular-expressions' },
    { label: b('Finite automata: DFA and NFA', 'ফাইনাইট অটোমাটা: DFA আর NFA'), track: 'compiler-design', topic: 'cd-finite-automata' },
    { label: b('Writing a lexer', 'লেক্সার লেখা'), track: 'compiler-design', topic: 'cd-lexer-implementation' },
    { label: b('Symbol tables', 'সিম্বল টেবিল'), track: 'compiler-design', topic: 'cd-symbol-table' },
  ],
  deliverable: {
    goal: b(
      'Write `lexer` in Python 3, C or Java. It reads a MiniC file and prints every token with its position, then a token count and a symbol table. Lexical errors go to standard error and scanning continues. The scanner is a hand-coded DFA: a loop over characters with explicit states. No regular-expression library is allowed.',
      'Python 3, C বা Java-তে `lexer` লেখো। এটা একটা MiniC ফাইল পড়বে, প্রতিটা টোকেন তার অবস্থানসহ প্রিন্ট করবে, তারপর টোকেনের সংখ্যা আর একটা সিম্বল টেবিল। লেক্সিক্যাল এরর যাবে standard error-এ, আর স্ক্যান চলতে থাকবে। স্ক্যানারটা হাতে লেখা একটা DFA: স্পষ্ট স্টেটসহ অক্ষরের ওপর একটা লুপ। রেগুলার এক্সপ্রেশন লাইব্রেরি চলবে না।'),
    requirements: [
      b('Run it as `python lexer.py program.mc` (C: `./lexer program.mc`, Java: `java Lexer program.mc`).', 'এভাবে চালানো যাবে: `python lexer.py program.mc` (C-তে `./lexer program.mc`, Java-তে `java Lexer program.mc`)।'),
      b('Token types: KEYWORD (`int float if else while return print`); IDENT (a letter or `_`, then letters, digits or `_`, and not a keyword); INT_LIT (digits); FLOAT_LIT (digits `.` digits, both parts required); STRING_LIT (`"…"` on one line, lexeme includes the quotes); OP (`== != <= >= && ||` first, then `+ - * / % = < > !`); PUNCT (`( ) { } ; ,`).',
        'টোকেনের ধরন: KEYWORD (`int float if else while return print`); IDENT (একটা অক্ষর বা `_`, তারপর অক্ষর, সংখ্যা বা `_`, আর keyword না); INT_LIT (সংখ্যা); FLOAT_LIT (সংখ্যা `.` সংখ্যা, দুই অংশই লাগবে); STRING_LIT (এক লাইনে `"…"`, lexeme-এ উদ্ধৃতিচিহ্নসহ); OP (আগে `== != <= >= && ||`, তারপর `+ - * / % = < > !`); PUNCT (`( ) { } ; ,`)।'),
      b('Always take the longest match (maximal munch): `>=` is one OP, `count1` is one IDENT, `2.5` is one FLOAT_LIT.', 'সবসময় সবচেয়ে লম্বা মিলটা নাও (maximal munch): `>=` একটা OP, `count1` একটা IDENT, `2.5` একটা FLOAT_LIT।'),
      b('Skip spaces, tabs and newlines, `// …` up to the end of the line, and `/* … */`, which may span lines.', 'স্পেস, ট্যাব আর নিউলাইন, লাইনের শেষ পর্যন্ত `// …`, আর কয়েক লাইনজুড়ে থাকতে পারে এমন `/* … */` বাদ দাও।'),
      b('Track line and column, both starting at 1 (a tab counts as one column). Print each token as `line:col` padded to 7 characters, the type padded to 10, then the lexeme, exactly as in the example. After the last token print `EOF` with the position just after the input.',
        'লাইন আর কলাম গুনে রাখো, দুটোই ১ থেকে শুরু (ট্যাব এক কলাম)। প্রতিটা টোকেন প্রিন্ট করো এভাবে: ৭ অক্ষর জায়গায় `line:col`, ১০ অক্ষর জায়গায় ধরন, তারপর lexeme, উদাহরণে যেমন হুবহু তেমন। শেষ টোকেনের পর ইনপুটের ঠিক পরের অবস্থানসহ `EOF` প্রিন্ট করো।'),
      b('Then print `Tokens: N  Errors: E` (N includes EOF) and a symbol table: every distinct identifier in first-seen order with the line where it first appears and how many times it is used, under the header `name     first line  uses`.',
        'তারপর `Tokens: N  Errors: E` (N-এ EOF-ও গোনা হবে) আর একটা সিম্বল টেবিল প্রিন্ট করো: `name     first line  uses` হেডারের নিচে প্রতিটা আলাদা identifier প্রথম দেখার ক্রমে, প্রথম কোন লাইনে এসেছে আর মোট কতবার ব্যবহার হয়েছে।'),
      b('Errors go to standard error as `Lexical error at L:C: <message>` (L:C = where the bad token starts), and scanning continues: unexpected character → skip it; a number followed by `.` and no digit, like `2.` → `malformed number \'2.\'`, skip both; a string with no closing quote on its line → `unterminated string`, skip to the end of the line; a comment never closed → `unterminated comment`, stop.',
        'এরর যাবে standard error-এ `Lexical error at L:C: <message>` আকারে (L:C = ভুল টোকেন যেখানে শুরু), আর স্ক্যান চলতে থাকবে: অপ্রত্যাশিত অক্ষর → বাদ দাও; সংখ্যার পর `.` কিন্তু কোনো অঙ্ক নেই, যেমন `2.` → `malformed number \'2.\'`, দুটোই বাদ দাও; লাইনের মধ্যে শেষ উদ্ধৃতিচিহ্ন নেই এমন স্ট্রিং → `unterminated string`, লাইনের শেষ পর্যন্ত বাদ দাও; কখনো বন্ধ না হওয়া কমেন্ট → `unterminated comment`, থেমে যাও।'),
      b('Exit status: 0 with no errors, 1 when there were lexical errors, 2 when the file cannot be opened (with a message that names the file).', 'Exit status: এরর না থাকলে 0, লেক্সিক্যাল এরর থাকলে 1, ফাইল খোলা না গেলে 2 (ফাইলের নামসহ একটা মেসেজ দিয়ে)।'),
      b('Code shape: a Token record or struct (type, lexeme, line, col), a `next_token()` function that runs the state machine, and separate printing. In README.md, give the DFA transition table for identifiers and numbers (states, input classes, next state, accepting states).',
        'কোডের গঠন: একটা Token record বা struct (type, lexeme, line, col), স্টেট মেশিন চালায় এমন একটা `next_token()` ফাংশন, আর আলাদা প্রিন্টিং। README.md-তে identifier আর সংখ্যার DFA ট্রানজিশন টেবিল দাও (স্টেট, ইনপুটের শ্রেণি, পরের স্টেট, accepting স্টেট)।'),
    ],
    examples: [
      { title: b('sample.mc (in the starter)', 'sample.mc (স্টার্টারে আছে)'), text: `$ python lexer.py sample.mc
1:1     KEYWORD    int
1:5     IDENT      main
1:9     PUNCT      (
1:10    PUNCT      )
1:12    PUNCT      {
2:5     KEYWORD    int
2:9     IDENT      count
2:15    OP         =
2:17    INT_LIT    10
2:19    PUNCT      ;
3:5     KEYWORD    float
3:11    IDENT      rate
3:16    OP         =
3:18    FLOAT_LIT  2.5
3:21    PUNCT      ;
5:5     KEYWORD    print
5:10    PUNCT      (
5:11    STRING_LIT "hi"
5:15    PUNCT      )
5:16    PUNCT      ;
6:5     KEYWORD    if
6:8     PUNCT      (
6:9     IDENT      count
6:15    OP         >=
6:18    INT_LIT    10
6:21    OP         &&
6:24    IDENT      rate
6:29    OP         !=
6:32    FLOAT_LIT  0.0
6:35    PUNCT      )
6:37    PUNCT      {
7:9     IDENT      count
7:15    OP         =
7:17    IDENT      count
7:23    OP         -
7:25    INT_LIT    1
7:26    PUNCT      ;
8:5     PUNCT      }
9:5     KEYWORD    return
9:12    INT_LIT    0
9:13    PUNCT      ;
10:1    PUNCT      }
11:1    EOF
Tokens: 43  Errors: 0
Symbol table
name     first line  uses
main     1           1
count    2           4
rate     3           2` },
      { title: b('errors.mc (in the starter): standard output, then standard error', 'errors.mc (স্টার্টারে আছে): standard output, তারপর standard error'), text: `$ python lexer.py errors.mc
1:1     KEYWORD    int
1:5     IDENT      x
1:7     OP         =
1:9     INT_LIT    5
1:13    INT_LIT    3
1:14    PUNCT      ;
2:1     KEYWORD    float
2:7     IDENT      y
2:9     OP         =
2:13    PUNCT      ;
3:1     KEYWORD    print
3:6     PUNCT      (
5:1     EOF
Tokens: 13  Errors: 4
Symbol table
name     first line  uses
x        1           1
y        2           1
--- standard error ---
Lexical error at 1:11: unexpected character '@'
Lexical error at 2:11: malformed number '2.'
Lexical error at 3:7: unterminated string
Lexical error at 4:1: unterminated comment
$ echo $?
1` },
    ],
    starter: [
      { name: 'sample.mc', lang: 'c', code: `int main() {
    int count = 10;
    float rate = 2.5;
    // greet the user
    print("hi");
    if (count >= 10 && rate != 0.0) {
        count = count - 1;
    }
    return 0;
}
` },
      { name: 'errors.mc', lang: 'c', note: b('Line 4 has no closing */ and the file ends with a newline.', '৪ নম্বর লাইনে */ নেই, আর ফাইলটা একটা নিউলাইন দিয়ে শেষ।'), code: `int x = 5 @ 3;
float y = 2.;
print("oops);
/* never closed
` },
    ],
    files: [
      { name: 'lexer.*', required: true, what: b('Your lexer: lexer.py, lexer.c or Lexer.java (more source files are fine).', 'তোমার লেক্সার: lexer.py, lexer.c বা Lexer.java (আরও সোর্স ফাইল থাকলেও চলবে)।') },
      { name: 'tokens.txt', required: true, what: b('The exact standard output for sample.mc.', 'sample.mc-এর হুবহু standard output।') },
      { name: 'errors.txt', required: true, what: b('Standard output and standard error for errors.mc.', 'errors.mc-এর standard output আর standard error।') },
      { name: 'README.md', required: true, what: b('How to run it, the DFA transition table for identifiers and numbers, and your own test files with what each one tests.', 'কীভাবে চালাতে হয়, identifier আর সংখ্যার DFA ট্রানজিশন টেবিল, আর তোমার নিজের টেস্ট ফাইল ও প্রতিটা কী পরীক্ষা করে।') },
      { name: '*.mc', required: false, what: b('At least three test programs of your own (nested comments, every operator, tricky numbers).', 'তোমার নিজের অন্তত তিনটা টেস্ট প্রোগ্রাম (কমেন্টের ভেতরে কমেন্ট, প্রতিটা অপারেটর, জটিল সংখ্যা)।') },
    ],
    ui: [
      b('Output columns line up exactly like the example, so `diff` against the expected file shows nothing.', 'আউটপুটের কলামগুলো উদাহরণের মতো হুবহু সোজা থাকবে, যাতে প্রত্যাশিত ফাইলের সঙ্গে `diff` করলে কোনো পার্থক্য না দেখায়।'),
      b('Every error message has the position and names the character or text that caused it.', 'প্রতিটা এরর মেসেজে অবস্থান আছে, আর কোন অক্ষর বা লেখার কারণে এরর হলো তার নাম আছে।'),
      b('With `--pretty`, each error also shows the source line and a `^` under the column.', '`--pretty` দিলে প্রতিটা এররের সঙ্গে সোর্সের লাইনটা আর কলামের নিচে একটা `^` দেখাবে।'),
      b('Running with no arguments prints a one-line usage message instead of crashing.', 'আর্গুমেন্ট ছাড়া চালালে ক্র্যাশ না করে এক লাইনের usage মেসেজ দেখাবে।'),
    ],
    selfTest: [
      b('Save your output and compare: `python lexer.py sample.mc > out.txt` then `diff out.txt tokens-expected.txt`.', 'আউটপুট সেভ করে মিলিয়ে দেখো: `python lexer.py sample.mc > out.txt`, তারপর `diff out.txt tokens-expected.txt`।'),
      b('Try `a<=b`, `a< =b`, `x&&y`, `x&y` and `1.5.2`, and decide what each should produce before running.', '`a<=b`, `a< =b`, `x&&y`, `x&y` আর `1.5.2` চালানোর আগে ঠিক করো প্রতিটা থেকে কী আসা উচিত, তারপর চালাও।'),
      b('Put `/* … */` across three lines and check the line numbers after it.', 'তিন লাইনজুড়ে `/* … */` রেখে তার পরের লাইন নম্বরগুলো ঠিক আছে কি না দেখো।'),
      b('Check the exit status with and without errors.', 'এরর থাকা আর না থাকা অবস্থায় exit status দেখো।'),
    ],
    stretch: [
      b('Escape sequences in strings (`\\n`, `\\"`, `\\\\`) with an error for unknown escapes.', 'স্ট্রিংয়ে escape sequence (`\\n`, `\\"`, `\\\\`), অজানা escape-এ এরর।'),
      b('A `--json` flag that prints tokens as a JSON array for the parser.', 'পার্সারের জন্য টোকেনগুলো JSON array আকারে দিতে `--json` ফ্ল্যাগ।'),
      b('The same lexer written with Flex, and a comparison of the two.', 'Flex দিয়ে একই লেক্সার, আর দুটোর তুলনা।'),
    ],
    rubric: [
      { id: 'tokens', area: 'result', weight: 35, title: b('Correct tokens and positions', 'সঠিক টোকেন আর অবস্থান'),
        look: 'tokens.txt matches the expected sample output exactly (43 tokens, positions, EOF at 11:1, count 4 for "count"); maximal munch; comments skipped across lines; keywords vs identifiers; symbol table order and counts.' },
      { id: 'errors', area: 'result', weight: 15, title: b('Error handling and recovery', 'এরর সামলানো আর ঘুরে দাঁড়ানো'),
        look: 'All four error kinds reported at the right positions on stderr (matches errors.txt sample), scanning continues as specified, exit codes 0/1/2, missing file handled.' },
      { id: 'dfa', area: 'code', weight: 20, title: b('Hand-written state machine', 'হাতে লেখা স্টেট মেশিন'),
        look: 'Explicit states or a clear character loop per token class; no regex library; Token structure; next_token separated from printing; no duplicated logic for one- and two-character operators.' },
      { id: 'ui', area: 'ui', weight: 15, title: b('Output and messages', 'আউটপুট আর মেসেজ'),
        look: 'Exact alignment, readable error messages naming the bad character, --pretty with caret (if done), usage message, nothing extra printed.' },
      { id: 'docs', area: 'docs', weight: 15, title: b('README and own tests', 'README আর নিজের টেস্ট'),
        look: 'Correct DFA transition table for identifiers and numbers (including the FLOAT state after the dot), how to run, at least three own .mc tests with expected behaviour.' },
    ],
    checks: [
      { id: 'program', rubric: 'tokens', file: 'lexer.*', test: { file: true },
        label: b('Lexer source uploaded', 'লেক্সারের সোর্স আপলোড হয়েছে'),
        hint: b('Upload lexer.py, lexer.c or Lexer.java.', 'lexer.py, lexer.c বা Lexer.java আপলোড করো।') },
      { id: 'no-regex', rubric: 'dfa', file: 'lexer.*', test: { not: r`^\s*import\s+re\b|^\s*from\s+re\s+import|#include\s*<regex\.h>|java\.util\.regex|Pattern\.compile` },
        label: b('No regular-expression library', 'কোনো রেগুলার এক্সপ্রেশন লাইব্রেরি নেই'),
        hint: b('Replace regex matching with a loop over characters and explicit states.', 'regex-এর বদলে অক্ষরের ওপর লুপ আর স্পষ্ট স্টেট ব্যবহার করো।') },
      { id: 'two-char-ops', rubric: 'tokens', file: 'lexer.*', test: { all: [r`&&`, r`\|\|`, r`<=`, r`!=`] },
        label: b('Handles two-character operators', 'দুই অক্ষরের অপারেটর সামলায়'),
        hint: b('Check for ==, !=, <=, >=, && and || before single-character operators.', 'এক অক্ষরের অপারেটরের আগে ==, !=, <=, >=, && আর || দেখো।') },
      { id: 'sample-tokens', rubric: 'tokens', file: 'tokens.txt', test: { all: [r`^6:21\s+OP\s+&&`, r`^3:18\s+FLOAT_LIT\s+2\.5`, r`^11:1\s+EOF`, r`Tokens:\s*43`] },
        label: b('tokens.txt matches the sample positions', 'tokens.txt নমুনার অবস্থানের সঙ্গে মেলে'),
        hint: b('Compare your output with the example line by line; check column counting after spaces and the EOF position.', 'তোমার আউটপুট উদাহরণের সঙ্গে লাইন ধরে মেলাও; স্পেসের পর কলাম গোনা আর EOF-এর অবস্থান দেখো।') },
      { id: 'symbols', rubric: 'tokens', file: 'tokens.txt', test: { re: r`^count\s+2\s+4\s*$` },
        label: b('Symbol table counts are right', 'সিম্বল টেবিলের গোনা ঠিক'),
        hint: b('“count” first appears on line 2 and is used 4 times.', '“count” প্রথম আসে ২ নম্বর লাইনে, আর ব্যবহার হয় ৪ বার।') },
      { id: 'error-run', rubric: 'errors', file: 'errors.txt', test: { all: [r`1:11: unexpected character '@'`, r`malformed number '2\.'`, r`3:7: unterminated string`, r`4:1: unterminated comment`] },
        label: b('errors.txt shows all four errors at the right positions', 'errors.txt-এ চারটা এররই ঠিক অবস্থানে আছে'),
        hint: b('Run errors.mc and paste both standard output and standard error.', 'errors.mc চালিয়ে standard output আর standard error দুটোই পেস্ট করো।') },
      { id: 'dfa-table', rubric: 'docs', file: 'README.md', test: { all: [r`DFA|state`, r`\|.*\|`] },
        label: b('README has a DFA transition table', 'README-তে DFA ট্রানজিশন টেবিল আছে'),
        hint: b('Add a Markdown table: state | letter | digit | . | other | accepting?', 'একটা Markdown টেবিল দাও: state | letter | digit | . | other | accepting?') },
    ],
    tools: b('Python 3.10+, GCC or JDK 17, or OnlineGDB in the browser. `diff` (or `fc` on Windows) to compare outputs.', 'Python 3.10+, GCC বা JDK 17, অথবা ব্রাউজারে OnlineGDB। আউটপুট মেলাতে `diff` (Windows-এ `fc`)।'),
  },
};

const ll1: CourseProject = {
  id: 'cd-ll1-generator',
  subject: 'compiler',
  level: 'intermediate',
  free: false,
  hours: 10,
  title: b('LL(1) parser generator: FIRST, FOLLOW and the parse table', 'LL(1) পার্সার জেনারেটর: FIRST, FOLLOW আর পার্স টেবিল'),
  summary: b(
    'Read any context-free grammar, compute FIRST and FOLLOW sets, build the LL(1) table, report conflicts and left recursion, and show a step-by-step table-driven parse of an input string.',
    'যেকোনো কনটেক্সট-ফ্রি গ্রামার পড়ো, FIRST আর FOLLOW সেট বের করো, LL(1) টেবিল বানাও, কনফ্লিক্ট আর লেফট রিকারশন জানাও, আর একটা ইনপুট স্ট্রিংয়ের টেবিল-চালিত পার্সিং ধাপে ধাপে দেখাও।'),
  scenario: {
    from: b('Course teacher, compiler design', 'কোর্স শিক্ষক, কম্পাইলার ডিজাইন'),
    text: b(
      'Every exam has a FIRST/FOLLOW question and students lose marks on the ε cases. I want a tool the class can use to check hand-worked answers: paste a grammar, get the sets, the table and a parse trace in the same layout we use on the board. It must say clearly when a grammar is not LL(1) and why.',
      'প্রতিটা পরীক্ষায় একটা FIRST/FOLLOW প্রশ্ন থাকে, আর স্টুডেন্টরা ε-এর কেসগুলোতে নম্বর হারায়। আমি এমন একটা টুল চাই, যা দিয়ে ক্লাস হাতে করা উত্তর মিলিয়ে দেখতে পারবে: একটা গ্রামার দিলে বোর্ডে আমরা যে বিন্যাসে লিখি, সেভাবেই সেট, টেবিল আর পার্স ট্রেস আসবে। কোনো গ্রামার LL(1) না হলে সেটা আর কেন না, তা স্পষ্ট করে বলতে হবে।'),
  },
  topics: [
    { label: b('Context-free grammars', 'কনটেক্সট-ফ্রি গ্রামার'), track: 'compiler-design', topic: 'cd-context-free-grammars' },
    { label: b('Left recursion and left factoring', 'লেফট রিকারশন আর লেফট ফ্যাক্টরিং'), track: 'compiler-design', topic: 'cd-left-recursion-factoring' },
    { label: b('FIRST and FOLLOW sets', 'FIRST আর FOLLOW সেট'), track: 'compiler-design', topic: 'cd-first-follow' },
    { label: b('LL(1) parsing', 'LL(1) পার্সিং'), track: 'compiler-design', topic: 'cd-ll1-parsing' },
  ],
  deliverable: {
    goal: b(
      'Write `ll1` in Python 3, Java or C++. Given a grammar file and, optionally, an input string, it prints FIRST and FOLLOW sets, the LL(1) table, whether the grammar is LL(1) (listing every conflict and any left recursion), and, for an LL(1) grammar, the trace of the predictive parser on the input.',
      'Python 3, Java বা C++-এ `ll1` লেখো। একটা গ্রামার ফাইল আর চাইলে একটা ইনপুট স্ট্রিং দিলে এটা FIRST আর FOLLOW সেট, LL(1) টেবিল, গ্রামারটা LL(1) কি না (প্রতিটা কনফ্লিক্ট আর লেফট রিকারশনসহ) প্রিন্ট করবে, আর LL(1) গ্রামারের ক্ষেত্রে ইনপুটের ওপর প্রেডিক্টিভ পার্সারের ট্রেস দেখাবে।'),
    requirements: [
      b('Run it as `python ll1.py grammar.g "id + id * id"` (the second argument is optional; tokens are separated by spaces).', 'এভাবে চালানো যাবে: `python ll1.py grammar.g "id + id * id"` (দ্বিতীয় আর্গুমেন্ট ঐচ্ছিক; টোকেনগুলো স্পেস দিয়ে আলাদা)।'),
      b('Grammar file: one rule per line, `A -> α | β`; symbols separated by spaces; `ε` or `eps` for the empty string; `#` starts a comment; the first rule’s left side is the start symbol. Any symbol that appears on a left side is a non-terminal; every other symbol is a terminal. `$` is the end marker and may not appear in the grammar.',
        'গ্রামার ফাইল: প্রতি লাইনে একটা রুল, `A -> α | β`; সিম্বলগুলো স্পেস দিয়ে আলাদা; খালি স্ট্রিংয়ের জন্য `ε` বা `eps`; `#` দিয়ে কমেন্ট শুরু; প্রথম রুলের বাঁ দিক হলো start symbol। যে সিম্বল কোনো বাঁ দিকে আসে সেটা non-terminal; বাকি সব terminal। `$` হলো end marker, গ্রামারে এটা আসতে পারবে না।'),
      b('Compute FIRST for every non-terminal and FOLLOW for every non-terminal by repeating the rules until nothing changes (fixed-point iteration). FOLLOW of the start symbol contains `$`.',
        'কিছু না বদলানো পর্যন্ত নিয়মগুলো বারবার চালিয়ে (fixed-point iteration) প্রতিটা non-terminal-এর FIRST আর FOLLOW বের করো। start symbol-এর FOLLOW-এ `$` থাকবে।'),
      b('Print sets exactly like `  E\' = { +, ε }`: non-terminals in the order they first appear on a left side, names padded to the longest, and members ordered as terminals in order of first appearance in the file, then `$`, then `ε`.',
        'সেটগুলো হুবহু `  E\' = { +, ε }` আকারে প্রিন্ট করো: non-terminal-গুলো যে ক্রমে প্রথম বাঁ দিকে আসে সেই ক্রমে, সবচেয়ে লম্বা নাম ধরে ফাঁকা জায়গা দিয়ে, আর সদস্যদের ক্রম: ফাইলে প্রথম আসার ক্রমে terminal, তারপর `$`, তারপর `ε`।'),
      b('Build the table: for each rule A → α, put it in M[A, a] for every terminal a in FIRST(α); if ε is in FIRST(α), also in M[A, b] for every b in FOLLOW(A). Columns are the terminals in order of appearance, then `$`. Each filled cell shows `A -> α` (`A -> ε` for the empty rule); empty cells stay blank.',
        'টেবিল বানাও: প্রতিটা রুল A → α-এর জন্য FIRST(α)-এর প্রতিটা terminal a-তে M[A, a]-তে রুলটা বসাও; FIRST(α)-তে ε থাকলে FOLLOW(A)-এর প্রতিটা b-তেও M[A, b]-তে বসাও। কলামগুলো আসার ক্রমে terminal, তারপর `$`। ভরা ঘরে থাকবে `A -> α` (খালি রুলে `A -> ε`); খালি ঘর ফাঁকা থাকবে।'),
      b('If any cell gets two rules, print `Grammar is not LL(1).` and one line per conflict: `Conflict at M[S\', e]: S\' -> e S  vs  S\' -> ε`. Report immediate left recursion as `Left recursion: E -> E ...`. Do not parse in either case.',
        'কোনো ঘরে দুটো রুল পড়লে `Grammar is not LL(1).` প্রিন্ট করো, আর প্রতিটা কনফ্লিক্টের জন্য এক লাইন: `Conflict at M[S\', e]: S\' -> e S  vs  S\' -> ε`। সরাসরি লেফট রিকারশন জানাও `Left recursion: E -> E ...` আকারে। এই দুই ক্ষেত্রে পার্স করবে না।'),
      b('Otherwise print `Grammar is LL(1).` and, given an input, run the table-driven parser and print a trace with columns Step, Stack (bottom `$` on the left, top on the right), Input (ending in `$`) and Action (`E -> T E\'`, `match id` or `accept`), then `Accepted.` or `Rejected.`',
        'নইলে `Grammar is LL(1).` প্রিন্ট করো, আর ইনপুট দেওয়া থাকলে টেবিল-চালিত পার্সার চালিয়ে Step, Stack (নিচের `$` বাঁয়ে, ওপরেরটা ডানে), Input (শেষে `$`) আর Action (`E -> T E\'`, `match id` বা `accept`) কলামসহ একটা ট্রেস প্রিন্ট করো, তারপর `Accepted.` বা `Rejected.`।'),
      b('On a syntax error the action says what was expected: `error: no rule for M[T, *]; expected one of (, id` or `error: expected ), found $`.', 'সিনট্যাক্স এররে Action বলবে কী আশা করা হয়েছিল: `error: no rule for M[T, *]; expected one of (, id` বা `error: expected ), found $`।'),
      b('A bad grammar file gets one clear message with the line number: missing `->`, an empty alternative (`A -> a |`), or `$` used in the grammar. Exit status 2.', 'ভুল গ্রামার ফাইলে লাইন নম্বরসহ একটা স্পষ্ট মেসেজ: `->` নেই, একটা খালি বিকল্প (`A -> a |`), বা গ্রামারে `$` ব্যবহার। Exit status 2।'),
    ],
    examples: [
      { title: b('expr.g with an input (in the starter)', 'ইনপুটসহ expr.g (স্টার্টারে আছে)'), text: `$ python ll1.py expr.g "id + id * id"
FIRST
  E  = { (, id }
  E' = { +, ε }
  T  = { (, id }
  T' = { *, ε }
  F  = { (, id }
FOLLOW
  E  = { ), $ }
  E' = { ), $ }
  T  = { +, ), $ }
  T' = { +, ), $ }
  F  = { +, *, ), $ }
LL(1) TABLE
    +             *             (             )             id            $
E                               E -> T E'                   E -> T E'
E'  E' -> + T E'                              E' -> ε                     E' -> ε
T                               T -> F T'                   T -> F T'
T'  T' -> ε       T' -> * F T'                T' -> ε                     T' -> ε
F                               F -> ( E )                  F -> id
Grammar is LL(1).
PARSE  id + id * id
Step  Stack        Input           Action
1     $ E          id + id * id $  E -> T E'
2     $ E' T       id + id * id $  T -> F T'
3     $ E' T' F    id + id * id $  F -> id
4     $ E' T' id   id + id * id $  match id
5     $ E' T'      + id * id $     T' -> ε
6     $ E'         + id * id $     E' -> + T E'
7     $ E' T +     + id * id $     match +
8     $ E' T       id * id $       T -> F T'
9     $ E' T' F    id * id $       F -> id
10    $ E' T' id   id * id $       match id
11    $ E' T'      * id $          T' -> * F T'
12    $ E' T' F *  * id $          match *
13    $ E' T' F    id $            F -> id
14    $ E' T' id   id $            match id
15    $ E' T'      $               T' -> ε
16    $ E'         $               E' -> ε
17    $            $               accept
Accepted.` },
      { title: b('ifelse.g: the dangling-else conflict', 'ifelse.g: dangling-else কনফ্লিক্ট'), text: `$ python ll1.py ifelse.g
FIRST
  S  = { i, a }
  S' = { e, ε }
  E  = { b }
FOLLOW
  S  = { e, $ }
  S' = { e, $ }
  E  = { t }
LL(1) TABLE
    i                t                a                e                b                $
S   S -> i E t S S'                   S -> a
S'                                                     S' -> e S                         S' -> ε
E                                                                       E -> b
Grammar is not LL(1).
Conflict at M[S', e]: S' -> e S  vs  S' -> ε` },
      { title: b('A rejected input (end of the trace)', 'একটা বাতিল ইনপুট (ট্রেসের শেষ অংশ)'), text: `$ python ll1.py expr.g "id + * id"
...
7     $ E' T +    + * id $     match +
8     $ E' T      * id $       error: no rule for M[T, *]; expected one of (, id
Rejected.` },
    ],
    starter: [
      { name: 'expr.g', lang: 'text', code: `# expression grammar (start symbol: E)
E  -> T E'
E' -> + T E' | ε
T  -> F T'
T' -> * F T' | ε
F  -> ( E ) | id
` },
      { name: 'ifelse.g', lang: 'text', code: `S  -> i E t S S' | a
S' -> e S | ε
E  -> b
` },
      { name: 'leftrec.g', lang: 'text', note: b('Must be reported as left-recursive (and it also has conflicts).', 'এটাকে লেফট-রিকার্সিভ হিসেবে জানাতে হবে (এতে কনফ্লিক্টও আছে)।'), code: `E -> E + T | T
T -> T * F | F
F -> ( E ) | id
` },
    ],
    files: [
      { name: 'll1.*', required: true, what: b('Your program: ll1.py, LL1.java or ll1.cpp (more source files are fine).', 'তোমার প্রোগ্রাম: ll1.py, LL1.java বা ll1.cpp (আরও সোর্স ফাইল থাকলেও চলবে)।') },
      { name: 'output.txt', required: true, what: b('Output for the three starter runs (expr.g with "id + id * id" and "id + * id", ifelse.g, leftrec.g) and for your own grammars.', 'স্টার্টারের রানগুলোর আউটপুট (expr.g "id + id * id" আর "id + * id" দিয়ে, ifelse.g, leftrec.g) আর তোমার নিজের গ্রামারগুলোর আউটপুট।') },
      { name: '*.g', required: true, what: b('At least two grammars of your own: one LL(1) (e.g. a small statement language) and one that is not.', 'তোমার নিজের অন্তত দুটো গ্রামার: একটা LL(1) (যেমন ছোট একটা স্টেটমেন্টের ভাষা), আর একটা যেটা না।') },
      { name: 'README.md', required: true, what: b('How to run it, how your FIRST/FOLLOW iteration works, and one of your grammars worked by hand next to the program’s output.', 'কীভাবে চালাতে হয়, তোমার FIRST/FOLLOW iteration কীভাবে কাজ করে, আর তোমার একটা গ্রামার হাতে করা হিসাবসহ প্রোগ্রামের আউটপুটের পাশে।') },
    ],
    ui: [
      b('The table and the trace are aligned columns that are easy to copy into an answer script.', 'টেবিল আর ট্রেস সোজা কলামে থাকবে, যা উত্তরপত্রে সহজে তোলা যায়।'),
      b('Conflicts name the exact cell and both rules, so the reader knows what to fix.', 'কনফ্লিক্টে ঠিক কোন ঘর আর দুটো রুলের নাম থাকবে, যাতে পাঠক বোঝে কী ঠিক করতে হবে।'),
      b('Grammar errors point to the line and quote it.', 'গ্রামারের এরর লাইন নম্বর দেখাবে আর লাইনটা উদ্ধৃত করবে।'),
      b('`--help` explains the grammar file format with a two-line example.', '`--help` দুই লাইনের একটা উদাহরণ দিয়ে গ্রামার ফাইলের ফরম্যাট বোঝাবে।'),
    ],
    selfTest: [
      b('Compare your expr.g output with the example character by character.', 'তোমার expr.g আউটপুট উদাহরণের সঙ্গে অক্ষর ধরে মেলাও।'),
      b('Test a grammar where ε passes through two nullable symbols in a row (e.g. `S -> A B c`, `A -> a | ε`, `B -> b | ε`).', 'এমন একটা গ্রামার টেস্ট করো, যেখানে ε পরপর দুটো nullable সিম্বলের ভেতর দিয়ে যায় (যেমন `S -> A B c`, `A -> a | ε`, `B -> b | ε`)।'),
      b('Work FIRST and FOLLOW for that grammar by hand first, then run the program.', 'ওই গ্রামারের FIRST আর FOLLOW আগে হাতে বের করো, তারপর প্রোগ্রাম চালাও।'),
      b('Feed a grammar file with a missing `->` and one with `$` in it.', '`->` নেই এমন একটা আর `$` আছে এমন একটা গ্রামার ফাইল দিয়ে দেখো।'),
    ],
    stretch: [
      b('Remove immediate left recursion automatically and print the new grammar.', 'সরাসরি লেফট রিকারশন নিজে থেকে সরিয়ে নতুন গ্রামার প্রিন্ট করো।'),
      b('Left-factor common prefixes automatically.', 'সাধারণ prefix নিজে থেকে লেফট-ফ্যাক্টর করো।'),
      b('Draw the parse tree (as indented text or Graphviz DOT) for an accepted input.', 'গৃহীত ইনপুটের পার্স ট্রি আঁকো (ইন্ডেন্ট করা টেক্সট বা Graphviz DOT হিসেবে)।'),
    ],
    rubric: [
      { id: 'sets', area: 'result', weight: 25, title: b('FIRST and FOLLOW', 'FIRST আর FOLLOW'),
        look: 'Sets correct for expr.g, ifelse.g and own grammars, including ε through sequences of nullable symbols; fixed-point iteration; exact ordering and format.' },
      { id: 'table', area: 'result', weight: 25, title: b('Table, conflicts and left recursion', 'টেবিল, কনফ্লিক্ট আর লেফট রিকারশন'),
        look: 'Table cells correct (including FOLLOW-based ε entries), every conflict listed with cell and both rules, left recursion in leftrec.g reported, no parse for non-LL(1) grammars.' },
      { id: 'parser', area: 'result', weight: 15, title: b('Predictive parser trace', 'প্রেডিক্টিভ পার্সারের ট্রেস'),
        look: 'Trace matches the example step by step (stack top on the right), accept/reject correct, error actions say what was expected.' },
      { id: 'ui', area: 'ui', weight: 15, title: b('Readable output and errors', 'পড়ার মতো আউটপুট আর এরর'),
        look: 'Aligned table and trace for any symbol lengths, clear grammar-file errors with line numbers, --help with format example.' },
      { id: 'code', area: 'code', weight: 10, title: b('Code quality', 'কোডের মান'),
        look: 'Grammar representation separate from algorithms; FIRST of a sequence as a reusable function; no hard-coded grammar; readable names.' },
      { id: 'docs', area: 'docs', weight: 10, title: b('README and own grammars', 'README আর নিজের গ্রামার'),
        look: 'Explains the iteration, includes a correct hand-worked example matching the output, own LL(1) and non-LL(1) grammars with short comments.' },
    ],
    checks: [
      { id: 'program', rubric: 'sets', file: 'll1.*', test: { file: true },
        label: b('Program uploaded', 'প্রোগ্রাম আপলোড হয়েছে'),
        hint: b('Upload ll1.py, LL1.java or ll1.cpp.', 'll1.py, LL1.java বা ll1.cpp আপলোড করো।') },
      { id: 'follow-f', rubric: 'sets', file: 'output.txt', test: { re: r`F\s+=\s+\{ \+, \*, \), \$ \}` },
        label: b('FOLLOW(F) for expr.g is right', 'expr.g-এর FOLLOW(F) ঠিক'),
        hint: b('FOLLOW(F) should be { +, *, ), $ }: check how FOLLOW(T\') flows into FOLLOW(F) when T\' can be ε.', 'FOLLOW(F) হবে { +, *, ), $ }: T\' ε হতে পারলে FOLLOW(T\') কীভাবে FOLLOW(F)-এ যায় দেখো।') },
      { id: 'accept', rubric: 'parser', file: 'output.txt', test: { all: [r`^17\s+\$\s+\$\s+accept`, r`Accepted\.`] },
        label: b('Parse of "id + id * id" ends at step 17 with accept', '"id + id * id"-এর পার্স ১৭ নম্বর ধাপে accept-এ শেষ হয়'),
        hint: b('Compare your trace with the example; the stack top is on the right.', 'তোমার ট্রেস উদাহরণের সঙ্গে মেলাও; stack-এর ওপরেরটা ডানে।') },
      { id: 'reject', rubric: 'parser', file: 'output.txt', test: { re: r`Rejected\.` },
        label: b('A rejected input is shown', 'একটা বাতিল ইনপুট দেখানো আছে'),
        hint: b('Run expr.g with "id + * id" and include the output.', 'expr.g "id + * id" দিয়ে চালিয়ে আউটপুট দাও।') },
      { id: 'conflict', rubric: 'table', file: 'output.txt', test: { re: r`Conflict at M\[S', e\]` },
        label: b('Dangling-else conflict reported', 'Dangling-else কনফ্লিক্ট জানানো হয়েছে'),
        hint: b('Run ifelse.g; M[S\', e] gets both S\' -> e S and S\' -> ε.', 'ifelse.g চালাও; M[S\', e]-তে S\' -> e S আর S\' -> ε দুটোই পড়ে।') },
      { id: 'leftrec', rubric: 'table', file: 'output.txt', test: { re: r`Left recursion` },
        label: b('Left recursion reported for leftrec.g', 'leftrec.g-এর লেফট রিকারশন জানানো হয়েছে'),
        hint: b('Detect rules whose right side starts with their own left side.', 'যেসব রুলের ডান দিক তার নিজের বাঁ দিক দিয়ে শুরু, সেগুলো ধরো।') },
      { id: 'own', rubric: 'docs', file: '*.g', test: { file: true },
        label: b('Own grammar files uploaded', 'নিজের গ্রামার ফাইল আপলোড হয়েছে'),
        hint: b('Upload at least two .g files of your own.', 'নিজের অন্তত দুটো .g ফাইল আপলোড করো।') },
      { id: 'readme', rubric: 'docs', file: 'README.md', test: { all: [r`FIRST`, r`FOLLOW`] },
        label: b('README explains FIRST and FOLLOW', 'README-তে FIRST আর FOLLOW-এর ব্যাখ্যা আছে'),
        hint: b('Explain your iteration and include one hand-worked example.', 'তোমার iteration ব্যাখ্যা করো, আর হাতে করা একটা উদাহরণ দাও।') },
    ],
    tools: b('Python 3.10+, JDK 17 or a C++17 compiler; OnlineGDB works too. Check hand-worked sets against your lecture notes.', 'Python 3.10+, JDK 17 বা C++17 কম্পাইলার; OnlineGDB-তেও চলবে। হাতে করা সেট লেকচার নোটের সঙ্গে মিলিয়ে দেখো।'),
  },
};

const tac: CourseProject = {
  id: 'cd-tac-optimiser',
  subject: 'compiler',
  level: 'advanced',
  free: false,
  hours: 16,
  title: b('Three-address code generator with a local optimiser', 'লোকাল অপ্টিমাইজারসহ থ্রি-অ্যাড্রেস কোড জেনারেটর'),
  summary: b(
    'Compile a small language with assignments, arithmetic, if/else and while into numbered three-address code, split it into basic blocks, then fold constants, propagate copies, simplify algebra and delete dead temporaries.',
    'অ্যাসাইনমেন্ট, গাণিতিক হিসাব, if/else আর while আছে এমন একটা ছোট ভাষাকে নম্বর দেওয়া থ্রি-অ্যাড্রেস কোডে কম্পাইল করো, বেসিক ব্লকে ভাগ করো, তারপর কনস্ট্যান্ট ফোল্ড, কপি প্রপাগেট, বীজগণিত সরল আর অপ্রয়োজনীয় temporary মুছে দাও।'),
  scenario: {
    from: b('Compiler course project lead', 'কম্পাইলার কোর্সের প্রজেক্ট লিড'),
    text: b(
      'This is the last stage of the class compiler: from source to intermediate code. To mark 120 projects fairly, everyone must follow the same translation scheme, so the brief fixes every numbering rule. The optimiser is where you can stand out, but it must never change what the program prints.',
      'এটা ক্লাসের কম্পাইলারের শেষ ধাপ: সোর্স থেকে ইন্টারমিডিয়েট কোড। ১২০টা প্রজেক্ট ন্যায্যভাবে মূল্যায়নের জন্য সবাইকে একই অনুবাদ পদ্ধতি মানতে হবে, তাই ব্রিফে প্রতিটা নম্বর দেওয়ার নিয়ম ঠিক করে দেওয়া আছে। অপ্টিমাইজারে তুমি আলাদা হয়ে উঠতে পারো, তবে প্রোগ্রাম যা প্রিন্ট করে তা কখনো বদলানো যাবে না।'),
  },
  topics: [
    { label: b('Syntax-directed translation', 'সিনট্যাক্স-ডিরেক্টেড ট্রান্সলেশন'), track: 'compiler-design', topic: 'cd-syntax-directed-translation' },
    { label: b('Three-address code', 'থ্রি-অ্যাড্রেস কোড'), track: 'compiler-design', topic: 'cd-three-address-code' },
    { label: b('Translating control flow', 'কন্ট্রোল ফ্লো অনুবাদ'), track: 'compiler-design', topic: 'cd-control-flow-translation' },
    { label: b('Basic blocks and flow graphs', 'বেসিক ব্লক আর ফ্লো গ্রাফ'), track: 'compiler-design', topic: 'cd-basic-blocks' },
    { label: b('Code optimisation', 'কোড অপ্টিমাইজেশন'), track: 'compiler-design', topic: 'cd-code-optimization' },
  ],
  deliverable: {
    goal: b(
      'Write `tac` in Python 3, Java or C. It parses a Tiny program with a recursive-descent parser, builds an AST, emits numbered three-address code by the exact scheme below, lists the basic blocks, and with `--opt` runs a local optimiser and prints the result and the instruction counts.',
      'Python 3, Java বা C-তে `tac` লেখো। এটা রিকার্সিভ-ডিসেন্ট পার্সার দিয়ে একটা Tiny প্রোগ্রাম পার্স করবে, একটা AST বানাবে, নিচের হুবহু পদ্ধতিতে নম্বর দেওয়া থ্রি-অ্যাড্রেস কোড বের করবে, বেসিক ব্লকগুলোর তালিকা দেবে, আর `--opt` দিলে একটা লোকাল অপ্টিমাইজার চালিয়ে ফলাফল আর ইনস্ট্রাকশনের সংখ্যা প্রিন্ট করবে।'),
    requirements: [
      b('Tiny grammar: program → stmt*; stmt → ID `=` expr `;` | `if (` cond `)` block [`else` block] | `while (` cond `)` block | `print (` expr `) ;`; block → `{` stmt* `}`; cond → expr relop expr (relop: `< <= > >= == !=`); expr → term ((`+`|`-`) term)*; term → factor ((`*`|`/`) factor)*; factor → NUM | ID | `(` expr `)` | `-` factor. `//` comments. Integers only.',
        'Tiny গ্রামার: program → stmt*; stmt → ID `=` expr `;` | `if (` cond `)` block [`else` block] | `while (` cond `)` block | `print (` expr `) ;`; block → `{` stmt* `}`; cond → expr relop expr (relop: `< <= > >= == !=`); expr → term ((`+`|`-`) term)*; term → factor ((`*`|`/`) factor)*; factor → NUM | ID | `(` expr `)` | `-` factor। `//` কমেন্ট। শুধু integer।'),
      b('Parse with your own recursive-descent parser into an AST (you may reuse your lexer). On a syntax error print `Syntax error at L:C: expected \';\' but found \'print\'` and exit with status 1.',
        'নিজের রিকার্সিভ-ডিসেন্ট পার্সার দিয়ে পার্স করে একটা AST বানাও (তোমার লেক্সার আবার ব্যবহার করতে পারো)। সিনট্যাক্স এররে `Syntax error at L:C: expected \';\' but found \'print\'` প্রিন্ট করে status 1 দিয়ে বের হও।'),
      b('Expressions: emit post-order; each operator gets a new temporary `t1, t2, …` (numbered across the whole program); identifiers and numbers are used directly. In `x = <expr>;` the top operator writes straight into x (`a = t1 + d`, not `t2 = t1 + d` then `a = t2`). Unary minus emits `tN = -x`.',
        'এক্সপ্রেশন: post-order-এ বের করো; প্রতিটা অপারেটর একটা নতুন temporary পায় `t1, t2, …` (পুরো প্রোগ্রামজুড়ে নম্বর); identifier আর সংখ্যা সরাসরি ব্যবহার হবে। `x = <expr>;`-এ সবচেয়ে ওপরের অপারেটর সরাসরি x-এ লিখবে (`a = t1 + d`, `t2 = t1 + d` তারপর `a = t2` না)। Unary minus বের করবে `tN = -x`।'),
      b('Control flow, with labels `L1, L2, …` numbered across the program and allocated when the statement starts: while → `Lb:`, `ifFalse cond goto Le`, body, `goto Lb`, `Le:` (Lb then Le). if without else → `ifFalse cond goto Le`, body, `Le:`. if/else → `ifFalse cond goto Lf`, then-part, `goto Le`, `Lf:`, else-part, `Le:` (Lf then Le). Operands of a condition are computed first.',
        'কন্ট্রোল ফ্লো, পুরো প্রোগ্রামজুড়ে নম্বর দেওয়া লেবেল `L1, L2, …` দিয়ে, যা স্টেটমেন্ট শুরু হওয়ার সময় বরাদ্দ হয়: while → `Lb:`, `ifFalse cond goto Le`, body, `goto Lb`, `Le:` (আগে Lb, তারপর Le)। else ছাড়া if → `ifFalse cond goto Le`, body, `Le:`। if/else → `ifFalse cond goto Lf`, then-অংশ, `goto Le`, `Lf:`, else-অংশ, `Le:` (আগে Lf, তারপর Le)। শর্তের অপারেন্ডগুলো আগে হিসাব হবে।'),
      b('`print(expr);` → compute expr, then `print x`. Output lines are numbered from 1, right-aligned in 3 characters plus two spaces; a label is a line of its own.',
        '`print(expr);` → expr হিসাব করো, তারপর `print x`। আউটপুটের লাইনগুলো ১ থেকে নম্বর দেওয়া, ৩ অক্ষরে ডানে সাজানো আর তারপর দুটো স্পেস; লেবেল নিজের আলাদা লাইনে।'),
      b('Basic blocks: leaders are the first line, every label line and every line right after a `goto` or `ifFalse`. Print `Basic blocks: B1=1-4, B2=5-6, …`.',
        'বেসিক ব্লক: leader হলো প্রথম লাইন, প্রতিটা লেবেলের লাইন, আর প্রতিটা `goto` বা `ifFalse`-এর ঠিক পরের লাইন। প্রিন্ট করো `Basic blocks: B1=1-4, B2=5-6, …`।'),
      b('`--opt`, inside each basic block, repeated until nothing changes: constant folding (integer arithmetic, `/` truncates toward zero, never fold a division by zero); algebraic identities (x+0, 0+x, x-0, x*1, 1*x, x/1 → x; x*0, 0*x → 0); constant and copy propagation (after `x = 5` or `x = y`, replace later uses of x in the same block until x or y is assigned again); then delete assignments to temporaries whose value is never used. Never delete assignments to program variables.',
        '`--opt`, প্রতিটা বেসিক ব্লকের ভেতরে, কিছু না বদলানো পর্যন্ত বারবার: কনস্ট্যান্ট ফোল্ডিং (integer হিসাব, `/` শূন্যের দিকে কাটে, শূন্য দিয়ে ভাগ কখনো ফোল্ড করবে না); বীজগণিতের সূত্র (x+0, 0+x, x-0, x*1, 1*x, x/1 → x; x*0, 0*x → 0); কনস্ট্যান্ট আর কপি প্রপাগেশন (`x = 5` বা `x = y`-এর পর একই ব্লকে পরের x-এর ব্যবহারগুলো বদলাও, যতক্ষণ না x বা y আবার অ্যাসাইন হয়); তারপর যেসব temporary-র মান কখনো ব্যবহার হয় না, তাদের অ্যাসাইনমেন্ট মুছে দাও। প্রোগ্রামের ভ্যারিয়েবলের অ্যাসাইনমেন্ট কখনো মুছবে না।'),
      b('After `--opt` print `--- optimised ---`, the renumbered listing, its basic blocks and `Instructions: A before, B after` (labels are not counted).',
        '`--opt`-এর পর প্রিন্ট করো `--- optimised ---`, নতুন করে নম্বর দেওয়া লিস্টিং, তার বেসিক ব্লক আর `Instructions: A before, B after` (লেবেল গোনা হবে না)।'),
      b('Symbol-table check: a variable read before any assignment to it in the program text gives a warning on standard error, `Warning: \'x\' may be used before it is assigned (line 7)`, and compilation continues.',
        'সিম্বল টেবিলের যাচাই: প্রোগ্রামের লেখায় কোনো অ্যাসাইনমেন্টের আগেই কোনো ভ্যারিয়েবল পড়া হলে standard error-এ সতর্কবার্তা `Warning: \'x\' may be used before it is assigned (line 7)`, আর কম্পাইল চলতে থাকবে।'),
    ],
    examples: [
      { title: b('sample.tiny with --opt (in the starter)', '--opt-সহ sample.tiny (স্টার্টারে আছে)'), text: `$ python tac.py sample.tiny --opt
  1  n = 5
  2  i = 0
  3  sum = 0
  4  k = 2 * 3
  5  L1:
  6  ifFalse i < n goto L2
  7  t1 = 2 * i
  8  t2 = t1 + 1
  9  t3 = t2 * 1
 10  sum = sum + t3
 11  i = i + 1
 12  goto L1
 13  L2:
 14  ifFalse sum > 20 goto L3
 15  t4 = sum * k
 16  print t4
 17  goto L4
 18  L3:
 19  t5 = 0 - sum
 20  print t5
 21  L4:
Basic blocks: B1=1-4, B2=5-6, B3=7-12, B4=13-14, B5=15-17, B6=18-20, B7=21-21
--- optimised ---
  1  n = 5
  2  i = 0
  3  sum = 0
  4  k = 6
  5  L1:
  6  ifFalse i < n goto L2
  7  t1 = 2 * i
  8  t2 = t1 + 1
  9  sum = sum + t2
 10  i = i + 1
 11  goto L1
 12  L2:
 13  ifFalse sum > 20 goto L3
 14  t4 = sum * k
 15  print t4
 16  goto L4
 17  L3:
 18  t5 = 0 - sum
 19  print t5
 20  L4:
Basic blocks: B1=1-4, B2=5-6, B3=7-11, B4=12-13, B5=14-16, B6=17-19, B7=20-20
Instructions: 17 before, 16 after` },
      { title: b('What happened to t3', 't3-এর কী হলো'), text: `t3 = t2 * 1      x*1 → x            t3 = t2
sum = sum + t3   copy propagation   sum = sum + t2
t3 = t2          t3 never used      (deleted)` },
    ],
    starter: [
      { name: 'sample.tiny', lang: 'c', code: `// sum of the first n odd numbers, then scale it
n = 5;
i = 0;
sum = 0;
k = 2 * 3;
while (i < n) {
    sum = sum + (2 * i + 1) * 1;
    i = i + 1;
}
if (sum > 20) {
    print(sum * k);
} else {
    print(0 - sum);
}
` },
    ],
    files: [
      { name: 'tac.*', required: true, what: b('The entry point: tac.py, Tac.java or tac.c, plus any other source files.', 'শুরুর ফাইল: tac.py, Tac.java বা tac.c, সঙ্গে অন্য যেকোনো সোর্স ফাইল।') },
      { name: 'output.txt', required: true, what: b('Output of sample.tiny with and without --opt, and of each of your own programs with --opt.', '--opt দিয়ে আর ছাড়া sample.tiny-র আউটপুট, আর তোমার নিজের প্রতিটা প্রোগ্রামের --opt-সহ আউটপুট।') },
      { name: '*.tiny', required: true, what: b('At least three programs of your own: nested while/if, division by zero kept unfolded, and a syntax error.', 'তোমার নিজের অন্তত তিনটা প্রোগ্রাম: ভেতরে-ভেতরে while/if, শূন্য দিয়ে ভাগ যা ফোল্ড হয় না, আর একটা সিনট্যাক্স এরর।') },
      { name: 'README.md', required: true, what: b('Your AST classes, the translation scheme as a table, how leaders are found, and one optimisation traced step by step.', 'তোমার AST ক্লাসগুলো, টেবিল আকারে অনুবাদ পদ্ধতি, leader কীভাবে বের করো, আর একটা অপ্টিমাইজেশন ধাপে ধাপে দেখানো।') },
    ],
    ui: [
      b('The listing is aligned and numbered so instructions and blocks are easy to cross-reference.', 'লিস্টিং সোজা আর নম্বর দেওয়া, যাতে ইনস্ট্রাকশন আর ব্লক সহজে মেলানো যায়।'),
      b('Syntax errors show the line and column, what was expected and what was found; with `--pretty`, the source line with a `^`.', 'সিনট্যাক্স এররে লাইন আর কলাম, কী আশা করা হয়েছিল আর কী পাওয়া গেল দেখাবে; `--pretty` দিলে সোর্সের লাইন আর একটা `^`।'),
      b('With `--explain`, each optimisation prints one line saying what changed and why (like the t3 example).', '`--explain` দিলে প্রতিটা অপ্টিমাইজেশন এক লাইনে বলবে কী বদলাল আর কেন (t3-এর উদাহরণের মতো)।'),
      b('Warnings go to standard error and never mix with the listing.', 'সতর্কবার্তা standard error-এ যাবে, লিস্টিংয়ের সঙ্গে মিশবে না।'),
    ],
    selfTest: [
      b('Compare sample.tiny output with the example line by line, including the block list.', 'ব্লকের তালিকাসহ sample.tiny-র আউটপুট উদাহরণের সঙ্গে লাইন ধরে মেলাও।'),
      b('`x = 10 / 0;` must stay unfolded; `y = 7 / 2;` becomes 3, and `z = -7 / 2;` becomes -3.', '`x = 10 / 0;` ফোল্ড না হয়ে থাকবে; `y = 7 / 2;` হবে 3, আর `z = -7 / 2;` হবে -3।'),
      b('A value assigned in one block must not be propagated into another block.', 'এক ব্লকে অ্যাসাইন করা মান অন্য ব্লকে প্রপাগেট হবে না।'),
      b('Run the program by hand (or with a tiny interpreter) before and after --opt: the printed values must match.', '--opt-এর আগে আর পরে প্রোগ্রামটা হাতে (বা ছোট একটা ইন্টারপ্রেটার দিয়ে) চালাও: প্রিন্ট হওয়া মান মিলতে হবে।'),
    ],
    stretch: [
      b('A TAC interpreter that runs the code and proves --opt keeps the output the same.', 'একটা TAC ইন্টারপ্রেটার, যা কোড চালিয়ে দেখায় যে --opt আউটপুট বদলায় না।'),
      b('Print the flow graph (edges between blocks) as Graphviz DOT.', 'ফ্লো গ্রাফ (ব্লকগুলোর মধ্যের এজ) Graphviz DOT আকারে প্রিন্ট করো।'),
      b('Global dead-code elimination with live-variable analysis.', 'live-variable analysis দিয়ে গ্লোবাল dead-code elimination।'),
    ],
    rubric: [
      { id: 'codegen', area: 'result', weight: 30, title: b('Correct three-address code', 'সঠিক থ্রি-অ্যাড্রেস কোড'),
        look: 'Unoptimised listing for sample.tiny matches the example exactly; temporaries and labels numbered by the rules; nested control flow in own programs correct; top operator writes straight into the target.' },
      { id: 'opt', area: 'result', weight: 25, title: b('Safe, correct optimisation', 'নিরাপদ আর সঠিক অপ্টিমাইজেশন'),
        look: 'Optimised listing and counts match the example; folding with truncation, no folding of /0, identities, propagation limited to the block and stopped by reassignment, dead temporaries only; program meaning unchanged.' },
      { id: 'blocks', area: 'result', weight: 10, title: b('Basic blocks', 'বেসিক ব্লক'),
        look: 'Leaders found by the three rules; block ranges correct before and after optimisation.' },
      { id: 'ui', area: 'ui', weight: 10, title: b('Listing and messages', 'লিস্টিং আর মেসেজ'),
        look: 'Aligned numbered listing, syntax errors with L:C and expected/found, warnings on stderr, optional --explain/--pretty.' },
      { id: 'code', area: 'code', weight: 15, title: b('Compiler structure', 'কম্পাইলারের গঠন'),
        look: 'Separate lexer, parser, AST, generator and optimiser; generator walks the AST (syntax-directed), not the token list; optimiser passes as separate functions.' },
      { id: 'docs', area: 'docs', weight: 10, title: b('README and tests', 'README আর টেস্ট'),
        look: 'Translation scheme table, leader rules, one optimisation traced; own .tiny programs cover nested flow, /0 and a syntax error.' },
    ],
    checks: [
      { id: 'program', rubric: 'codegen', file: 'tac.*', test: { file: true },
        label: b('Compiler source uploaded', 'কম্পাইলারের সোর্স আপলোড হয়েছে'),
        hint: b('Upload tac.py, Tac.java or tac.c (and other source files).', 'tac.py, Tac.java বা tac.c (আর অন্য সোর্স ফাইল) আপলোড করো।') },
      { id: 'ast', rubric: 'code', test: { re: r`class\s+\w*(Node|Expr|Stmt|Ast|Assign|While|If|BinOp)\w*|typedef\s+struct\s+\w*(Node|Expr|Stmt|Ast)|record\s+\w+\(` },
        label: b('Builds an AST', 'একটা AST বানায়'),
        hint: b('Define node types (e.g. BinOp, Assign, While, If) and generate code by walking them.', 'নোডের ধরন সংজ্ঞায়িত করো (যেমন BinOp, Assign, While, If), আর সেগুলোর ওপর হেঁটে কোড বের করো।') },
      { id: 'codegen-sample', rubric: 'codegen', file: 'output.txt', test: { all: [r`ifFalse i < n goto L2`, r`sum = sum \+ t3`, r`t5 = 0 - sum`] },
        label: b('Unoptimised sample code matches', 'অপ্টিমাইজ না করা নমুনা কোড মেলে'),
        hint: b('Follow the translation rules exactly; compare with the example.', 'অনুবাদের নিয়ম হুবহু মানো; উদাহরণের সঙ্গে মেলাও।') },
      { id: 'opt-sample', rubric: 'opt', file: 'output.txt', test: { all: [r`k = 6`, r`sum = sum \+ t2`, r`Instructions: 17 before, 16 after`] },
        label: b('Optimised sample matches', 'অপ্টিমাইজ করা নমুনা মেলে'),
        hint: b('Fold 2 * 3, simplify t2 * 1, propagate the copy, then delete t3.', '2 * 3 ফোল্ড করো, t2 * 1 সরল করো, কপি প্রপাগেট করো, তারপর t3 মুছে দাও।') },
      { id: 'blocks', rubric: 'blocks', file: 'output.txt', test: { re: r`Basic blocks: B1=1-4, B2=5-6, B3=7-12` },
        label: b('Basic blocks for the sample are right', 'নমুনার বেসিক ব্লক ঠিক'),
        hint: b('Leaders: first line, every label, every line after goto or ifFalse.', 'Leader: প্রথম লাইন, প্রতিটা লেবেল, প্রতিটা goto বা ifFalse-এর পরের লাইন।') },
      { id: 'syntax-error', rubric: 'ui', file: 'tac.*', test: { re: r`Syntax error` },
        label: b('Reports syntax errors', 'সিনট্যাক্স এরর জানায়'),
        hint: b('Print “Syntax error at L:C: expected … but found …” and exit 1.', '“Syntax error at L:C: expected … but found …” প্রিন্ট করে 1 দিয়ে বের হও।') },
      { id: 'readme', rubric: 'docs', file: 'README.md', test: { all: [r`leader`, r`fold|propagat`] },
        label: b('README covers leaders and optimisation', 'README-তে leader আর অপ্টিমাইজেশন আছে'),
        hint: b('Explain how leaders are found and trace one optimisation.', 'leader কীভাবে বের করো ব্যাখ্যা করো, আর একটা অপ্টিমাইজেশন ধাপে ধাপে দেখাও।') },
    ],
    tools: b('Python 3.10+, JDK 17 or GCC; OnlineGDB works too. Graphviz (optional) for the flow-graph stretch goal.', 'Python 3.10+, JDK 17 বা GCC; OnlineGDB-তেও চলবে। ফ্লো-গ্রাফের বাড়তি কাজের জন্য চাইলে Graphviz।'),
  },
};

export const COMPILER: CourseProject[] = [lexer, ll1, tac];
