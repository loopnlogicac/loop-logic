# Code Champs Level 2 (Builder, Class 6–8): first problems on an online judge.
# Each problem: statement (English and Bangla), a reference solution `solve`, a generator
# `gen` for the hidden cases, and optional `brute` (a slow, obviously-right solution used
# to cross-check `solve`). build.py turns these into data/<id>.json.

def lines(case):
    return case.strip('\n').split('\n')

def ints(line):
    return list(map(int, line.split()))


def _taka_total_gen(rng):
    cases = ['0 0', '1000000000 1000000000', '2000000000 2000000000', '2000000000 147483648', '1500000000 999999999', '7 0']
    cases += [f'{rng.randint(0, 2 * 10**9)} {rng.randint(0, 2 * 10**9)}' for _ in range(60)]
    cases += [f'{rng.randint(0, 100)} {rng.randint(0, 100)}' for _ in range(20)]
    return cases

def _even_odd_gen(rng):
    cases = ['0', '1', '-1', '-2', '-1000000000', '1000000000', '999999999', '-999999999']
    cases += [str(rng.randint(-10**9, 10**9)) for _ in range(80)]
    return cases

def _max3_gen(rng):
    cases = ['1 1 1', '-5 -5 -9', '-1000000000 -1000000000 -1000000000', '3 2 1', '1 3 2', '2 1 3', '0 -1 0']
    for _ in range(80):
        r = rng.choice([10, 1000, 10**9])
        cases.append(' '.join(str(rng.randint(-r, r)) for _ in range(3)))
    return cases

def _grade(m):
    for low, g in [(80, 'A+'), (70, 'A'), (60, 'A-'), (50, 'B'), (40, 'C'), (33, 'D')]:
        if m >= low:
            return g
    return 'F'

def _grade_gen(rng):
    edges = [0, 32, 33, 39, 40, 49, 50, 59, 60, 69, 70, 79, 80, 100]
    return [str(m) for m in edges] + [str(rng.randint(0, 100)) for _ in range(60)]

def _sum_n_gen(rng):
    cases = ['1', '2', '10', '1000000000', '999999999', '65536', '46341']
    cases += [str(rng.randint(1, 10**9)) for _ in range(60)] + [str(rng.randint(1, 100)) for _ in range(20)]
    return cases

def _digit_gen(rng):
    cases = ['0', '9', '10', '1000000000000000000', '999999999999999999', '123456789']
    cases += [str(rng.randint(0, 10**18)) for _ in range(60)] + [str(rng.randint(0, 999)) for _ in range(20)]
    return cases

def _word(rng, n, letters='abcdefghijklmnopqrstuvwxyz'):
    return ''.join(rng.choice(letters) for _ in range(n))

def _vowel_gen(rng):
    cases = ['a', 'b', 'aeiou', 'rhythm', 'queue', 'z' * 100, 'a' * 100]
    cases += [_word(rng, rng.randint(1, 100)) for _ in range(60)]
    cases += [_word(rng, rng.randint(1, 30), 'aeioubcd') for _ in range(20)]
    return cases

def _pal_gen(rng):
    cases = ['a', 'ab', 'aa', 'aba', 'abca', 'racecar', 'z' * 100]
    for _ in range(70):
        n = rng.randint(1, 100)
        half = _word(rng, n // 2, 'abc' if rng.random() < .5 else 'abcdefghijklmnopqrstuvwxyz')
        w = half + (_word(rng, 1) if n % 2 else '') + half[::-1]
        if rng.random() < .45 and len(w) > 1:
            i = rng.randrange(len(w))
            w = w[:i] + ('a' if w[i] != 'a' else 'b') + w[i + 1:]
        cases.append(w)
    return cases


PY_T = "t = int(input())\nfor _ in range(t):\n"
CPP_T = "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    int t;\n    cin >> t;\n    while (t--) {\n"
CPP_END = "    }\n    return 0;\n}\n"

PROBLEMS = [
    dict(
        id='taka-total', level='cc2', difficulty='easy', points=10, tags=['basics', 'long long'],
        title=('Taka total', 'মোট কত টাকা'),
        statement=(
            'Rina buys a pen for **a** taka and a notebook for **b** taka. How many taka does she pay in total?',
            'রিনা **a** টাকা দিয়ে একটা কলম আর **b** টাকা দিয়ে একটা খাতা কিনল। সব মিলিয়ে সে কত টাকা দেবে?',
        ),
        input=(
            'The first line has **T** (1 ≤ T ≤ 100), the number of test cases. Each test case is one line with two whole numbers **a** and **b** (0 ≤ a, b ≤ 2·10⁹).',
            'প্রথম লাইনে **T** (১ ≤ T ≤ ১০০), মানে কয়টা টেস্ট কেস। প্রতিটা টেস্ট কেস এক লাইনে দুটি পূর্ণসংখ্যা **a** আর **b** (০ ≤ a, b ≤ ২·১০⁹)।',
        ),
        output=('For each test case, print a + b on its own line.', 'প্রতিটা টেস্ট কেসের জন্য আলাদা লাইনে a + b প্রিন্ট করো।'),
        hint=(
            'The total can be as big as 4,000,000,000, but an `int` in C, C++ or Java holds at most 2,147,483,647. Use `long long` (C, C++) or `long` (Java).',
            'যোগফল ৪,০০,০০,০০,০০০ পর্যন্ত হতে পারে, কিন্তু C, C++ বা Java-র `int`-এ সর্বোচ্চ ২,১৪,৭৪,৮৩,৬৪৭ আঁটে। `long long` (C, C++) বা `long` (Java) নাও।',
        ),
        sample=['5 7', '0 12', '2000000000 2000000000'],
        solve=lambda c: str(sum(ints(c))),
        gen=_taka_total_gen,
        starter={
            'python': PY_T + "    a, b = map(int, input().split())\n    # print the total\n",
            'cpp': CPP_T + "        long long a, b;\n        cin >> a >> b;\n        // print the total\n" + CPP_END,
        },
    ),
    dict(
        id='even-or-odd', level='cc2', difficulty='easy', points=10, tags=['basics', 'conditions'],
        title=('Even or odd', 'জোড় না বিজোড়'),
        statement=('For a whole number **n**, print `Even` if it is even and `Odd` if it is odd.', 'একটা পূর্ণসংখ্যা **n** দেওয়া আছে। জোড় হলে `Even`, বিজোড় হলে `Odd` প্রিন্ট করো।'),
        input=('The first line has **T** (1 ≤ T ≤ 100). Each test case is one line with **n** (−10⁹ ≤ n ≤ 10⁹).', 'প্রথম লাইনে **T** (১ ≤ T ≤ ১০০)। প্রতিটা টেস্ট কেস এক লাইনে **n** (−১০⁹ ≤ n ≤ ১০⁹)।'),
        output=('For each test case, print `Even` or `Odd`.', 'প্রতিটা টেস্ট কেসের জন্য `Even` অথবা `Odd` প্রিন্ট করো।'),
        hint=('n can be negative. In C, C++ and Java, −3 % 2 is −1, not 1. Check whether n % 2 is 0 instead.', 'n ঋণাত্মক হতে পারে। C, C++ আর Java-তে −3 % 2 হয় −1, 1 না। তাই n % 2 শূন্য কি না সেটা দেখো।'),
        sample=['4', '7', '-3'],
        solve=lambda c: 'Even' if int(c) % 2 == 0 else 'Odd',
        gen=_even_odd_gen,
        starter={'python': PY_T + "    n = int(input())\n", 'cpp': CPP_T + "        long long n;\n        cin >> n;\n" + CPP_END},
    ),
    dict(
        id='biggest-of-three', level='cc2', difficulty='easy', points=10, tags=['basics', 'conditions'],
        title=('Biggest of three', 'তিনটির মধ্যে সবচেয়ে বড়'),
        statement=('Three friends compare how many marbles they have: **a**, **b** and **c**. Print the biggest of the three numbers.', 'তিন বন্ধুর কাছে **a**, **b** আর **c**টি মার্বেল আছে। তিনটি সংখ্যার মধ্যে সবচেয়ে বড়টা প্রিন্ট করো।'),
        input=('The first line has **T** (1 ≤ T ≤ 100). Each test case is one line with **a**, **b** and **c** (−10⁹ ≤ a, b, c ≤ 10⁹).', 'প্রথম লাইনে **T** (১ ≤ T ≤ ১০০)। প্রতিটা টেস্ট কেস এক লাইনে **a**, **b** আর **c** (−১০⁹ ≤ a, b, c ≤ ১০⁹)।'),
        output=('For each test case, print the biggest number.', 'প্রতিটা টেস্ট কেসের জন্য সবচেয়ে বড় সংখ্যাটা প্রিন্ট করো।'),
        sample=['3 9 4', '-2 -7 -2', '5 5 5'],
        solve=lambda c: str(max(ints(c))),
        gen=_max3_gen,
        starter={'python': PY_T + "    a, b, c = map(int, input().split())\n", 'cpp': CPP_T + "        long long a, b, c;\n        cin >> a >> b >> c;\n" + CPP_END},
    ),
    dict(
        id='exam-grade', level='cc2', difficulty='easy', points=10, tags=['basics', 'conditions'],
        title=('Exam grade', 'পরীক্ষার গ্রেড'),
        statement=(
            'Turn exam marks into a letter grade: 80–100 is `A+`, 70–79 is `A`, 60–69 is `A-`, 50–59 is `B`, 40–49 is `C`, 33–39 is `D`, and below 33 is `F`.',
            'পরীক্ষার নম্বরকে লেটার গ্রেডে বদলাও: ৮০–১০০ হলে `A+`, ৭০–৭৯ হলে `A`, ৬০–৬৯ হলে `A-`, ৫০–৫৯ হলে `B`, ৪০–৪৯ হলে `C`, ৩৩–৩৯ হলে `D`, আর ৩৩-এর কম হলে `F`।',
        ),
        input=('The first line has **T** (1 ≤ T ≤ 100). Each test case is one line with the marks **m** (0 ≤ m ≤ 100).', 'প্রথম লাইনে **T** (১ ≤ T ≤ ১০০)। প্রতিটা টেস্ট কেস এক লাইনে নম্বর **m** (০ ≤ m ≤ ১০০)।'),
        output=('For each test case, print the grade.', 'প্রতিটা টেস্ট কেসের জন্য গ্রেডটা প্রিন্ট করো।'),
        hint=('Check the highest grade first, then go down: if m ≥ 80, else if m ≥ 70, and so on.', 'সবচেয়ে বড় গ্রেড আগে দেখো, তারপর নিচে নামো: m ≥ ৮০ হলে, না হলে m ≥ ৭০ হলে, এভাবে।'),
        sample=['85', '33', '32', '70'],
        solve=lambda c: _grade(int(c)),
        gen=_grade_gen,
        starter={'python': PY_T + "    m = int(input())\n", 'cpp': CPP_T + "        int m;\n        cin >> m;\n" + CPP_END},
    ),
    dict(
        id='sum-to-n', level='cc2', difficulty='easy', points=10, tags=['maths', 'long long'],
        title=('Sum from 1 to n', '১ থেকে n পর্যন্ত যোগফল'),
        statement=('Print 1 + 2 + 3 + … + **n**.', '১ + ২ + ৩ + … + **n** কত, প্রিন্ট করো।'),
        input=('The first line has **T** (1 ≤ T ≤ 100). Each test case is one line with **n** (1 ≤ n ≤ 10⁹).', 'প্রথম লাইনে **T** (১ ≤ T ≤ ১০০)। প্রতিটা টেস্ট কেস এক লাইনে **n** (১ ≤ n ≤ ১০⁹)।'),
        output=('For each test case, print the sum.', 'প্রতিটা টেস্ট কেসের জন্য যোগফল প্রিন্ট করো।'),
        hint=(
            'A loop up to 10⁹, a hundred times, is far too slow. There is a formula: n × (n + 1) / 2. The answer needs `long long`.',
            '১০⁹ পর্যন্ত লুপ, তাও ১০০ বার, অনেক বেশি সময় নেবে। একটা সূত্র আছে: n × (n + ১) / ২। উত্তর রাখতে `long long` লাগবে।',
        ),
        sample=['3', '10', '1'],
        solve=lambda c: str(int(c) * (int(c) + 1) // 2),
        brute=lambda c: str(sum(range(1, int(c) + 1))) if int(c) <= 10**6 else None,
        gen=_sum_n_gen,
        starter={'python': PY_T + "    n = int(input())\n", 'cpp': CPP_T + "        long long n;\n        cin >> n;\n" + CPP_END},
    ),
    dict(
        id='digit-sum', level='cc2', difficulty='easy', points=10, tags=['loops', 'maths'],
        title=('Digit sum', 'অঙ্কগুলোর যোগফল'),
        statement=('Add up the digits of **n**. For 2026 the answer is 2 + 0 + 2 + 6 = 10.', '**n**-এর অঙ্কগুলো যোগ করো। ২০২৬ হলে উত্তর ২ + ০ + ২ + ৬ = ১০।'),
        input=('The first line has **T** (1 ≤ T ≤ 100). Each test case is one line with **n** (0 ≤ n ≤ 10¹⁸).', 'প্রথম লাইনে **T** (১ ≤ T ≤ ১০০)। প্রতিটা টেস্ট কেস এক লাইনে **n** (০ ≤ n ≤ ১০¹⁸)।'),
        output=('For each test case, print the sum of the digits.', 'প্রতিটা টেস্ট কেসের জন্য অঙ্কগুলোর যোগফল প্রিন্ট করো।'),
        hint=('n % 10 is the last digit and n / 10 removes it. Repeat until n is 0. Or read n as text.', 'n % 10 হলো শেষ অঙ্ক, আর n / 10 শেষ অঙ্কটা সরিয়ে দেয়। n শূন্য না হওয়া পর্যন্ত বারবার করো। চাইলে n-কে টেক্সট হিসেবেও পড়তে পারো।'),
        sample=['2026', '0', '999'],
        solve=lambda c: str(sum(int(d) for d in c.strip())),
        gen=_digit_gen,
        starter={'python': PY_T + "    n = int(input())\n", 'cpp': CPP_T + "        long long n;\n        cin >> n;\n" + CPP_END},
    ),
    dict(
        id='count-vowels', level='cc2', difficulty='easy', points=10, tags=['strings', 'loops'],
        title=('Count the vowels', 'স্বরবর্ণ গোনো'),
        statement=('Count how many letters of a word are vowels: a, e, i, o or u.', 'একটা শব্দে কয়টা অক্ষর স্বরবর্ণ (a, e, i, o বা u), গুনে বের করো।'),
        input=('The first line has **T** (1 ≤ T ≤ 100). Each test case is one line with a word of 1 to 100 small English letters.', 'প্রথম লাইনে **T** (১ ≤ T ≤ ১০০)। প্রতিটা টেস্ট কেস এক লাইনে ১ থেকে ১০০টি ছোট হাতের ইংরেজি অক্ষরের একটা শব্দ।'),
        output=('For each test case, print the number of vowels.', 'প্রতিটা টেস্ট কেসের জন্য স্বরবর্ণের সংখ্যা প্রিন্ট করো।'),
        sample=['bangladesh', 'rhythm', 'education'],
        solve=lambda c: str(sum(ch in 'aeiou' for ch in c.strip())),
        gen=_vowel_gen,
        starter={'python': PY_T + "    word = input().strip()\n", 'cpp': CPP_T + "        string word;\n        cin >> word;\n" + CPP_END},
    ),
    dict(
        id='palindrome', level='cc2', difficulty='easy', points=10, tags=['strings'],
        title=('Palindrome', 'প্যালিনড্রোম'),
        statement=('A palindrome reads the same from both ends, like `madam`. Print `YES` if the word is a palindrome, otherwise `NO`.', 'প্যালিনড্রোম শব্দ দুই দিক থেকে পড়লে একই রকম লাগে, যেমন `madam`। শব্দটা প্যালিনড্রোম হলে `YES`, না হলে `NO` প্রিন্ট করো।'),
        input=('The first line has **T** (1 ≤ T ≤ 100). Each test case is one line with a word of 1 to 100 small English letters.', 'প্রথম লাইনে **T** (১ ≤ T ≤ ১০০)। প্রতিটা টেস্ট কেস এক লাইনে ১ থেকে ১০০টি ছোট হাতের ইংরেজি অক্ষরের একটা শব্দ।'),
        output=('For each test case, print `YES` or `NO`.', 'প্রতিটা টেস্ট কেসের জন্য `YES` অথবা `NO` প্রিন্ট করো।'),
        sample=['madam', 'code', 'a'],
        solve=lambda c: 'YES' if c.strip() == c.strip()[::-1] else 'NO',
        gen=_pal_gen,
        starter={'python': PY_T + "    word = input().strip()\n", 'cpp': CPP_T + "        string word;\n        cin >> word;\n" + CPP_END},
    ),
]
