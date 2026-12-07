# Code Champs Level 3 (Solver, Class 8–10): STL, sorting, binary search, prefix sums,
# greedy and number theory. Also useful for CSE Data Structures and Algorithms.
from bisect import bisect_right
from collections import Counter
from math import gcd

def lines(case):
    return case.strip('\n').split('\n')

def ints(line):
    return list(map(int, line.split()))

def arr_case(a):
    return f'{len(a)}\n' + ' '.join(map(str, a))


def _second(c):
    a = ints(lines(c)[1])
    d = sorted(set(a))
    return str(d[-2]) if len(d) > 1 else '-1'

def _second_gen(rng):
    cases = [arr_case([5, 5]), arr_case([1, 2]), arr_case([-1, -1, -2]), arr_case([10**9, 10**9, -10**9]), arr_case([7] * 1000)]
    for _ in range(40):
        n = rng.randint(2, 50)
        r = rng.choice([3, 100, 10**9])
        cases.append(arr_case([rng.randint(-r, r) for _ in range(n)]))
    cases.append(arr_case([rng.randint(-10**9, 10**9) for _ in range(20000)]))
    cases.append(arr_case([rng.randint(0, 2) for _ in range(20000)]))
    return cases

def _pairs(c):
    l = lines(c)
    n, k = ints(l[0])
    a = ints(l[1])
    seen = Counter()
    total = 0
    for x in a:
        total += seen[k - x]
        seen[x] += 1
    return str(total)

def _pairs_brute(c):
    l = lines(c)
    n, k = ints(l[0])
    a = ints(l[1])
    if n > 300:
        return None
    return str(sum(1 for i in range(n) for j in range(i + 1, n) if a[i] + a[j] == k))

def _pairs_gen(rng):
    cases = ['1 2\n1', '2 2\n1 1', '3 0\n0 0 0', '4 5\n1 4 2 3', '2 -2000000000\n-1000000000 -1000000000']
    for _ in range(40):
        n = rng.randint(1, 60)
        r = rng.choice([3, 10, 10**9])
        a = [rng.randint(-r, r) for _ in range(n)]
        k = rng.choice([a[0] + a[-1], rng.randint(-2 * r, 2 * r), 0])
        cases.append(f'{n} {k}\n' + ' '.join(map(str, a)))
    cases.append('70000 10\n' + ' '.join(['5'] * 70000))  # 2,449,965,000 pairs: more than an int holds
    a = [rng.randint(0, 1000) for _ in range(15000)]
    cases.append('15000 1000\n' + ' '.join(map(str, a)))
    return cases

def _below(c):
    l = lines(c)
    n, q = ints(l[0])
    a = sorted(ints(l[1]))
    xs = ints(l[2])
    return ' '.join(str(bisect_right(a, x)) for x in xs)

def _below_brute(c):
    l = lines(c)
    n, q = ints(l[0])
    if n * q > 200000:
        return None
    a = ints(l[1])
    return ' '.join(str(sum(v <= x for v in a)) for x in ints(l[2]))

def _below_gen(rng):
    def case(a, xs):
        return f'{len(a)} {len(xs)}\n' + ' '.join(map(str, a)) + '\n' + ' '.join(map(str, xs))
    cases = [case([50], [49, 50, 51]), case([0, 100, 100, 100], [100, 0, -1]), case([5, 1, 3], [0, 1, 2, 3, 4, 5, 6])]
    for _ in range(30):
        n, q = rng.randint(1, 40), rng.randint(1, 40)
        cases.append(case([rng.randint(0, 100) for _ in range(n)], [rng.randint(-5, 105) for _ in range(q)]))
    cases.append(case([rng.randint(0, 10**9) for _ in range(12000)], [rng.randint(0, 10**9) for _ in range(5000)]))
    cases.append(case([rng.randint(0, 100) for _ in range(5000)], [rng.randint(0, 100) for _ in range(3000)]))
    return cases

def _rsum(c):
    l = lines(c)
    n, q = ints(l[0])
    a = ints(l[1])
    pre = [0]
    for x in a:
        pre.append(pre[-1] + x)
    out = []
    for i in range(q):
        lo, hi = ints(l[2 + i])
        out.append(str(pre[hi] - pre[lo - 1]))
    return ' '.join(out)

def _rsum_brute(c):
    l = lines(c)
    n, q = ints(l[0])
    if n * q > 200000:
        return None
    a = ints(l[1])
    return ' '.join(str(sum(a[lo - 1:hi])) for lo, hi in (ints(l[2 + i]) for i in range(q)))

def _rsum_gen(rng):
    def case(a, qs):
        return f'{len(a)} {len(qs)}\n' + ' '.join(map(str, a)) + '\n' + '\n'.join(f'{x} {y}' for x, y in qs)
    def qs(n, q):
        out = []
        for _ in range(q):
            x, y = sorted((rng.randint(1, n), rng.randint(1, n)))
            out.append((x, y))
        return out
    cases = [case([7], [(1, 1)]), case([1, -2, 3], [(1, 3), (2, 2), (1, 2), (3, 3)]), case([10**9] * 5, [(1, 5)])]
    for _ in range(25):
        n = rng.randint(1, 30)
        cases.append(case([rng.randint(-100, 100) for _ in range(n)], qs(n, rng.randint(1, 20))))
    n = 15000
    cases.append(case([rng.randint(-10**9, 10**9) for _ in range(n)], qs(n, 6000)))
    return cases

NOTES = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1]

def _notes(c):
    n, k = int(c), 0
    for v in NOTES:
        k += n // v
        n %= v
    return str(k)

_dp_notes = None
def _notes_brute(c):
    global _dp_notes
    n = int(c)
    if n > 3000:
        return None
    if _dp_notes is None:
        INF = 10**9
        _dp_notes = [0] + [INF] * 3000
        for s in range(1, 3001):
            _dp_notes[s] = min(_dp_notes[s - v] + 1 for v in NOTES if v <= s)
    return str(_dp_notes[n])

def _notes_gen(rng):
    cases = ['1', '3', '4', '8', '9', '18', '388', '1000', '999999999', '1000000000']
    cases += [str(rng.randint(1, 3000)) for _ in range(60)] + [str(rng.randint(1, 10**9)) for _ in range(30)]
    return cases

def _gl(c):
    a, b = ints(c)
    g = gcd(a, b)
    return f'{g} {a // g * b}'

def _gl_gen(rng):
    cases = ['1 1', '12 18', '7 13', '1000000000 999999999', '1000000000 1000000000', '1 1000000000', '6 6']
    cases += [f'{rng.randint(1, 10**9)} {rng.randint(1, 10**9)}' for _ in range(50)]
    for _ in range(30):
        g = rng.randint(1, 1000)
        cases.append(f'{g * rng.randint(1, 10**6)} {g * rng.randint(1, 10**6)}')
    return cases

_sieve = None
def _primes(c):
    global _sieve
    if _sieve is None:
        N = 10**6
        is_p = bytearray([1]) * (N + 1)
        is_p[0] = is_p[1] = 0
        for i in range(2, int(N ** .5) + 1):
            if is_p[i]:
                is_p[i * i::i] = bytearray(len(range(i * i, N + 1, i)))
        cnt, run = [0] * (N + 1), 0
        for i in range(N + 1):
            run += is_p[i]
            cnt[i] = run
        _sieve = cnt
    return str(_sieve[int(c)])

def _primes_brute(c):
    n = int(c)
    if n > 2000:
        return None
    return str(sum(1 for k in range(2, n + 1) if all(k % d for d in range(2, int(k ** .5) + 1))))

def _primes_gen(rng):
    cases = ['1', '2', '3', '10', '100', '1000000', '999983', '999999']
    cases += [str(rng.randint(1, 2000)) for _ in range(40)] + [str(rng.randint(1, 10**6)) for _ in range(150)]
    return cases

def _pow(c):
    a, b, m = ints(c)
    return str(pow(a, b, m))

def _pow_brute(c):
    a, b, m = ints(c)
    if b > 2000:
        return None
    r = 1 % m
    for _ in range(b):
        r = r * a % m
    return str(r)

def _pow_gen(rng):
    cases = ['2 10 1000', '5 0 7', '0 0 1', '7 3 1', '0 5 13', '1000000000 1000000000000000000 1000000000', '999999999 999999999999999999 999999937', '2 62 1000000007']
    cases += [f'{rng.randint(0, 100)} {rng.randint(0, 2000)} {rng.randint(1, 1000)}' for _ in range(40)]
    cases += [f'{rng.randint(0, 10**9)} {rng.randint(0, 10**18)} {rng.randint(1, 10**9)}' for _ in range(60)]
    return cases


PROBLEMS = [
    dict(
        id='second-best', level='cc3', difficulty='medium', points=20, tags=['sorting', 'stl', 'cse-algo'],
        title=('Second best', 'দ্বিতীয় সেরা'),
        statement=('A class has scores for **n** students. Print the second-highest *different* score. If every student has the same score, print `-1`.', 'একটা ক্লাসের **n** জন শিক্ষার্থীর স্কোর আছে। দ্বিতীয় সর্বোচ্চ *আলাদা* স্কোরটা প্রিন্ট করো। সবার স্কোর একই হলে `-1` প্রিন্ট করো।'),
        input=('The first line has **T** (1 ≤ T ≤ 50). Each test case has two lines: **n** (2 ≤ n ≤ 20,000), then **n** scores (−10⁹ ≤ score ≤ 10⁹). The total of n in a file is at most 50,000.', 'প্রথম লাইনে **T** (১ ≤ T ≤ ৫০)। প্রতিটা টেস্ট কেসে দুই লাইন: **n** (২ ≤ n ≤ ২০,০০০), তারপর **n**টি স্কোর (−১০⁹ ≤ স্কোর ≤ ১০⁹)। একটা ফাইলে সব n মিলিয়ে সর্বোচ্চ ৫০,০০০।'),
        output=('For each test case, print the second-highest different score, or `-1`.', 'প্রতিটা টেস্ট কেসের জন্য দ্বিতীয় সর্বোচ্চ আলাদা স্কোর, অথবা `-1` প্রিন্ট করো।'),
        hint=('Equal top scores do not count twice: for 9 9 7 the answer is 7.', 'সমান সর্বোচ্চ স্কোর দুবার গোনা হবে না: ৯ ৯ ৭ হলে উত্তর ৭।'),
        sample=[arr_case([9, 9, 7, 3]), arr_case([4, 4]), arr_case([-5, 2])],
        solve=_second, gen=_second_gen,
    ),
    dict(
        id='pair-sum', level='cc3', difficulty='medium', points=20, tags=['hashing', 'stl', 'long long', 'cse-ds'],
        title=('Pairs that add up', 'যে জোড়ার যোগফল k'),
        statement=('Count the pairs of positions i < j where a[i] + a[j] = **k**.', 'এমন কয়টা জোড়া (i < j) আছে যেখানে a[i] + a[j] = **k**, গুনে বের করো।'),
        input=('The first line has **T** (1 ≤ T ≤ 50). Each test case has two lines: **n** and **k** (1 ≤ n ≤ 70,000, −2·10⁹ ≤ k ≤ 2·10⁹), then **n** numbers (−10⁹ ≤ a[i] ≤ 10⁹). The total of n in a file is at most 100,000.', 'প্রথম লাইনে **T** (১ ≤ T ≤ ৫০)। প্রতিটা টেস্ট কেসে দুই লাইন: **n** আর **k** (১ ≤ n ≤ ৭০,০০০, −২·১০⁹ ≤ k ≤ ২·১০⁹), তারপর **n**টি সংখ্যা (−১০⁹ ≤ a[i] ≤ ১০⁹)। একটা ফাইলে সব n মিলিয়ে সর্বোচ্চ ১,০০,০০০।'),
        output=('For each test case, print the number of pairs.', 'প্রতিটা টেস্ট কেসের জন্য জোড়ার সংখ্যা প্রিন্ট করো।'),
        hint=('Checking every pair is too slow for n = 70,000. Go left to right and remember how often each number has appeared (a map). The answer can be bigger than an `int`.', 'n = ৭০,০০০ হলে সব জোড়া দেখা অনেক ধীর। বাঁ থেকে ডানে যাও আর কোন সংখ্যা কতবার এসেছে মনে রাখো (একটা map)। উত্তর `int`-এর চেয়ে বড় হতে পারে।'),
        sample=['4 5\n1 4 2 3', '3 0\n0 0 0', '1 2\n1'],
        solve=_pairs, brute=_pairs_brute, gen=_pairs_gen,
    ),
    dict(
        id='marks-at-most', level='cc3', difficulty='medium', points=20, tags=['binary search', 'sorting', 'cse-algo'],
        title=('How many at most x?', 'x বা তার কম কয়জন?'),
        statement=('You have **n** marks and **q** questions. For each question **x**, say how many marks are less than or equal to x.', 'তোমার কাছে **n**টি নম্বর আর **q**টি প্রশ্ন আছে। প্রতিটা প্রশ্ন **x**-এর জন্য বলো কয়টা নম্বর x-এর সমান বা কম।'),
        input=('The first line has **T** (1 ≤ T ≤ 40). Each test case has three lines: **n** and **q** (1 ≤ n ≤ 12,000, 1 ≤ q ≤ 5,000); then **n** marks; then **q** values of x. All values are between −10⁹ and 10⁹.', 'প্রথম লাইনে **T** (১ ≤ T ≤ ৪০)। প্রতিটা টেস্ট কেসে তিন লাইন: **n** আর **q** (১ ≤ n ≤ ১২,০০০, ১ ≤ q ≤ ৫,০০০); তারপর **n**টি নম্বর; তারপর **q**টি x-এর মান। সব মান −১০⁹ থেকে ১০⁹-এর মধ্যে।'),
        output=('For each test case, print the **q** answers on one line, separated by spaces.', 'প্রতিটা টেস্ট কেসের জন্য **q**টি উত্তর এক লাইনে, স্পেস দিয়ে আলাদা করে প্রিন্ট করো।'),
        hint=('Sort the marks once. Then each answer is a binary search: `upper_bound` in C++, `bisect_right` in Python.', 'নম্বরগুলো একবার sort করো। তারপর প্রতিটা উত্তর একটা binary search: C++-এ `upper_bound`, Python-এ `bisect_right`।'),
        sample=['3 4\n50 70 90\n69 70 100 10', '1 2\n5\n5 4'],
        solve=_below, brute=_below_brute, gen=_below_gen,
    ),
    dict(
        id='range-sum', level='cc3', difficulty='medium', points=20, tags=['prefix sums', 'long long', 'cse-algo'],
        title=('Range sums', 'রেঞ্জের যোগফল'),
        statement=('A shop wrote down its profit for **n** days (some days are a loss, so the number is negative). Answer **q** questions: what was the total profit from day **l** to day **r**?', 'একটা দোকান **n** দিনের লাভ লিখে রেখেছে (কোনো দিন লোকসান হলে সংখ্যাটা ঋণাত্মক)। **q**টি প্রশ্নের উত্তর দাও: **l**তম দিন থেকে **r**তম দিন পর্যন্ত মোট লাভ কত?'),
        input=('The first line has **T** (1 ≤ T ≤ 30). Each test case starts with **n** and **q** (1 ≤ n ≤ 15,000, 1 ≤ q ≤ 6,000), then a line of **n** numbers (−10⁹ ≤ a[i] ≤ 10⁹), then **q** lines, each with **l** and **r** (1 ≤ l ≤ r ≤ n).', 'প্রথম লাইনে **T** (১ ≤ T ≤ ৩০)। প্রতিটা টেস্ট কেস শুরু হয় **n** আর **q** দিয়ে (১ ≤ n ≤ ১৫,০০০, ১ ≤ q ≤ ৬,০০০), তারপর এক লাইনে **n**টি সংখ্যা (−১০⁹ ≤ a[i] ≤ ১০⁹), তারপর **q**টি লাইন, প্রতিটায় **l** আর **r** (১ ≤ l ≤ r ≤ n)।'),
        output=('For each test case, print the **q** answers on one line, separated by spaces.', 'প্রতিটা টেস্ট কেসের জন্য **q**টি উত্তর এক লাইনে, স্পেস দিয়ে আলাদা করে প্রিন্ট করো।'),
        hint=('Make a prefix sum: p[i] = a[1] + … + a[i]. Then the answer is p[r] − p[l − 1]. Sums need `long long`.', 'একটা prefix sum বানাও: p[i] = a[১] + … + a[i]। তাহলে উত্তর p[r] − p[l − ১]। যোগফলের জন্য `long long` লাগবে।'),
        sample=['5 3\n3 -1 4 1 -5\n1 5\n2 4\n3 3'],
        solve=_rsum, brute=_rsum_brute, gen=_rsum_gen,
    ),
    dict(
        id='taka-notes', level='cc3', difficulty='medium', points=20, tags=['greedy'],
        title=('Fewest taka notes', 'সবচেয়ে কম নোট'),
        statement=('Bangladesh has notes and coins of 1, 2, 5, 10, 20, 50, 100, 200, 500 and 1000 taka. What is the smallest number of notes and coins that makes exactly **n** taka?', 'বাংলাদেশে ১, ২, ৫, ১০, ২০, ৫০, ১০০, ২০০, ৫০০ আর ১০০০ টাকার নোট ও কয়েন আছে। ঠিক **n** টাকা বানাতে সবচেয়ে কম কয়টা নোট ও কয়েন লাগবে?'),
        input=('The first line has **T** (1 ≤ T ≤ 100). Each test case is one line with **n** (1 ≤ n ≤ 10⁹).', 'প্রথম লাইনে **T** (১ ≤ T ≤ ১০০)। প্রতিটা টেস্ট কেস এক লাইনে **n** (১ ≤ n ≤ ১০⁹)।'),
        output=('For each test case, print the smallest number of notes and coins.', 'প্রতিটা টেস্ট কেসের জন্য সবচেয়ে কম নোট ও কয়েনের সংখ্যা প্রিন্ট করো।'),
        hint=('Take as many of the biggest note as fit, then the next one, and so on. For these notes that greedy choice is always the best.', 'যতগুলো আঁটে ততগুলো সবচেয়ে বড় নোট নাও, তারপর তার পরেরটা, এভাবে চলো। এই নোটগুলোর জন্য এমন greedy পছন্দই সবসময় সেরা।'),
        sample=['388', '1000', '9'],
        solve=_notes, brute=_notes_brute, gen=_notes_gen,
    ),
    dict(
        id='gcd-lcm', level='cc3', difficulty='medium', points=20, tags=['number theory', 'long long'],
        title=('GCD and LCM', 'গসাগু আর লসাগু'),
        statement=('Print the greatest common divisor (GCD) and the least common multiple (LCM) of **a** and **b**.', '**a** আর **b**-এর গসাগু (GCD) আর লসাগু (LCM) প্রিন্ট করো।'),
        input=('The first line has **T** (1 ≤ T ≤ 100). Each test case is one line with **a** and **b** (1 ≤ a, b ≤ 10⁹).', 'প্রথম লাইনে **T** (১ ≤ T ≤ ১০০)। প্রতিটা টেস্ট কেস এক লাইনে **a** আর **b** (১ ≤ a, b ≤ ১০⁹)।'),
        output=('For each test case, print the GCD and the LCM, separated by a space.', 'প্রতিটা টেস্ট কেসের জন্য গসাগু আর লসাগু, মাঝে একটা স্পেস দিয়ে প্রিন্ট করো।'),
        hint=('Euclid: gcd(a, b) = gcd(b, a % b). Then lcm = a / gcd × b. Divide first, so the number never gets too big, and use `long long`.', 'ইউক্লিডের নিয়ম: gcd(a, b) = gcd(b, a % b)। তারপর lcm = a / gcd × b। আগে ভাগ করো, তাহলে সংখ্যা বেশি বড় হবে না, আর `long long` নাও।'),
        sample=['12 18', '7 13', '6 6'],
        solve=_gl, gen=_gl_gen,
    ),
    dict(
        id='prime-count', level='cc3', difficulty='medium', points=20, tags=['number theory', 'sieve'],
        title=('Counting primes', 'মৌলিক সংখ্যা গোনা'),
        statement=('How many prime numbers are there from 1 to **n**? (A prime has exactly two divisors: 1 and itself. 1 is not prime.)', '১ থেকে **n** পর্যন্ত কয়টা মৌলিক সংখ্যা আছে? (মৌলিক সংখ্যার ঠিক দুটি উৎপাদক থাকে: ১ আর সংখ্যাটা নিজে। ১ মৌলিক না।)'),
        input=('The first line has **T** (1 ≤ T ≤ 200). Each test case is one line with **n** (1 ≤ n ≤ 10⁶).', 'প্রথম লাইনে **T** (১ ≤ T ≤ ২০০)। প্রতিটা টেস্ট কেস এক লাইনে **n** (১ ≤ n ≤ ১০⁶)।'),
        output=('For each test case, print how many primes are at most n.', 'প্রতিটা টেস্ট কেসের জন্য n বা তার কম কয়টা মৌলিক সংখ্যা আছে প্রিন্ট করো।'),
        hint=('Build the Sieve of Eratosthenes up to 10⁶ once, before reading the test cases, and count as you go.', 'টেস্ট কেস পড়ার আগে একবার ১০⁶ পর্যন্ত Sieve of Eratosthenes বানাও, আর সাথে সাথে গুনে রাখো।'),
        sample=['10', '1', '100'],
        solve=_primes, brute=_primes_brute, gen=_primes_gen,
    ),
    dict(
        id='power-mod', level='cc3', difficulty='medium', points=20, tags=['number theory', 'recursion'],
        title=('Big power, small remainder', 'বড় ঘাত, ছোট ভাগশেষ'),
        statement=('Print **a**ᵇ mod **m**, the remainder when a to the power b is divided by m.', '**a**ᵇ mod **m** প্রিন্ট করো, মানে a-এর b তম ঘাতকে m দিয়ে ভাগ করলে যা ভাগশেষ থাকে।'),
        input=('The first line has **T** (1 ≤ T ≤ 120). Each test case is one line with **a**, **b** and **m** (0 ≤ a ≤ 10⁹, 0 ≤ b ≤ 10¹⁸, 1 ≤ m ≤ 10⁹).', 'প্রথম লাইনে **T** (১ ≤ T ≤ ১২০)। প্রতিটা টেস্ট কেস এক লাইনে **a**, **b** আর **m** (০ ≤ a ≤ ১০⁹, ০ ≤ b ≤ ১০¹⁸, ১ ≤ m ≤ ১০⁹)।'),
        output=('For each test case, print aᵇ mod m.', 'প্রতিটা টেস্ট কেসের জন্য aᵇ mod m প্রিন্ট করো।'),
        hint=('b can be 10¹⁸, so multiplying b times is far too slow. Square instead: aᵇ = (a^(b/2))² when b is even. Take mod m after every multiplication. Remember 0⁰ is 1, and anything mod 1 is 0.', 'b ১০¹⁸ পর্যন্ত হতে পারে, তাই b বার গুণ করা অনেক ধীর। বর্গ করো: b জোড় হলে aᵇ = (a^(b/২))²। প্রতিটা গুণের পরে mod m নাও। মনে রাখো ০⁰ = ১, আর যেকোনো কিছু mod ১ = ০।'),
        sample=['2 10 1000', '5 0 7', '3 200 13'],
        solve=_pow, brute=_pow_brute, gen=_pow_gen,
    ),
]
