# Code Champs Level 4 (Olympian, Class 10–12): dynamic programming, graphs, trees,
# DSU and MST, and range queries. Also useful for CSE Algorithms and Data Structures.
from bisect import bisect_left
from collections import deque
import heapq

def lines(case):
    return case.strip('\n').split('\n')

def ints(line):
    return list(map(int, line.split()))

MOD = 10**9 + 7

_stairs = None
def _stair(c):
    global _stairs
    if _stairs is None:
        N = 10**5
        w = [0] * (N + 1)
        w[0] = 1
        for i in range(1, N + 1):
            w[i] = (w[i - 1] + (w[i - 2] if i >= 2 else 0) + (w[i - 3] if i >= 3 else 0)) % MOD
        _stairs = w
    return str(_stairs[int(c)])

def _stair_brute(c):
    n = int(c)
    if n > 25:
        return None
    def ways(k):
        return 1 if k == 0 else sum(ways(k - s) for s in (1, 2, 3) if s <= k)
    return str(ways(n) % MOD)

def _stair_gen(rng):
    return ['1', '2', '3', '4', '25', '100000', '99999'] + [str(rng.randint(1, 25)) for _ in range(20)] + [str(rng.randint(1, 10**5)) for _ in range(70)]

def _lis(c):
    a = ints(lines(c)[1])
    tails = []
    for x in a:
        i = bisect_left(tails, x)
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x
    return str(len(tails))

def _lis_brute(c):
    a = ints(lines(c)[1])
    if len(a) > 400:
        return None
    best = [1] * len(a)
    for i in range(len(a)):
        for j in range(i):
            if a[j] < a[i]:
                best[i] = max(best[i], best[j] + 1)
    return str(max(best))

def _lis_gen(rng):
    def case(a):
        return f'{len(a)}\n' + ' '.join(map(str, a))
    cases = [case([5]), case([3, 3, 3]), case([1, 2, 3, 4]), case([4, 3, 2, 1]), case([2, 1, 2, 1, 2])]
    for _ in range(30):
        n = rng.randint(1, 300)
        r = rng.choice([5, 100, 10**9])
        cases.append(case([rng.randint(-r, r) for _ in range(n)]))
    cases.append(case([rng.randint(-10**9, 10**9) for _ in range(15000)]))
    cases.append(case(list(range(8000))))
    return cases

def _coins(c):
    l = lines(c)
    n, s = ints(l[0])
    vals = ints(l[1])
    INF = 10**9
    best = [0] + [INF] * s
    for total in range(1, s + 1):
        b = INF
        for v in vals:
            if v <= total and best[total - v] + 1 < b:
                b = best[total - v] + 1
        best[total] = b
    return str(best[s] if best[s] < INF else -1)

def _coins_brute(c):
    l = lines(c)
    n, s = ints(l[0])
    vals = ints(l[1])
    if s > 60:
        return None
    seen, frontier, steps = {0}, [0], 0
    while frontier:
        if s in frontier:
            return str(steps)
        nxt = []
        for x in frontier:
            for v in vals:
                if x + v <= s and x + v not in seen:
                    seen.add(x + v)
                    nxt.append(x + v)
        frontier, steps = nxt, steps + 1
    return '-1'

def _coins_gen(rng):
    def case(vals, s):
        return f'{len(vals)} {s}\n' + ' '.join(map(str, vals))
    cases = [case([1, 3, 4], 6), case([2], 3), case([5, 7], 1), case([7], 7), case([1], 10000), case([9973, 9967], 10000)]
    for _ in range(24):
        cases.append(case(sorted(rng.sample(range(1, 30), rng.randint(1, 5))), rng.randint(1, 60)))
    for _ in range(6):
        cases.append(case(sorted(rng.sample(range(2, 10001), rng.randint(1, 10))), rng.randint(1000, 10000)))
    return cases

def _maze(c):
    l = lines(c)
    r, w = ints(l[0])
    g = l[1:1 + r]
    for i in range(r):
        j = g[i].find('S')
        if j >= 0:
            s = (i, j)
    dist = {s: 0}
    q = deque([s])
    while q:
        x, y = q.popleft()
        if g[x][y] == 'E':
            return str(dist[(x, y)])
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < r and 0 <= ny < w and g[nx][ny] != '#' and (nx, ny) not in dist:
                dist[(nx, ny)] = dist[(x, y)] + 1
                q.append((nx, ny))
    return '-1'

def _maze_brute(c):
    # Relax distances until nothing changes: slow, but a different method from BFS.
    l = lines(c)
    r, w = ints(l[0])
    if r * w > 150:
        return None
    g = l[1:1 + r]
    INF = 10**9
    d = [[INF] * w for _ in range(r)]
    for i in range(r):
        for j in range(w):
            if g[i][j] == 'S':
                d[i][j] = 0
    changed = True
    while changed:
        changed = False
        for i in range(r):
            for j in range(w):
                if g[i][j] == '#' or d[i][j] == INF:
                    continue
                for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    a, b = i + di, j + dj
                    if 0 <= a < r and 0 <= b < w and g[a][b] != '#' and d[a][b] > d[i][j] + 1:
                        d[a][b] = d[i][j] + 1
                        changed = True
    for i in range(r):
        for j in range(w):
            if g[i][j] == 'E':
                return str(d[i][j]) if d[i][j] < INF else '-1'

def _maze_gen(rng):
    def grid(r, w, wall):
        g = [['#' if rng.random() < wall else '.' for _ in range(w)] for _ in range(r)]
        cells = [(i, j) for i in range(r) for j in range(w)]
        (a, b), (c2, d) = rng.sample(cells, 2) if len(cells) > 1 else (cells[0], cells[0])
        g[a][b] = 'S'
        g[c2][d] = 'E'
        return f'{r} {w}\n' + '\n'.join(''.join(row) for row in g)
    cases = ['1 2\nSE', '3 3\nS#.\n##.\n..E', '2 3\nS.#\n#.E', '3 5\nS...#\n###.#\nE....']
    for _ in range(30):
        cases.append(grid(rng.randint(1, 12), rng.randint(2, 12), rng.choice([0.0, 0.2, 0.35])))
    cases.append(grid(60, 60, 0.25))
    cases.append(grid(60, 60, 0.0))
    # a long winding corridor
    rows = []
    for i in range(59):
        if i % 2 == 0:
            rows.append('.' * 60)
        else:
            rows.append(('#' * 59 + '.') if i % 4 == 1 else ('.' + '#' * 59))
    rows[0] = 'S' + rows[0][1:]
    rows[-1] = rows[-1][:-1] + 'E'
    cases.append('59 60\n' + '\n'.join(rows))
    return cases

def _groups(c):
    l = lines(c)
    n, m = ints(l[0])
    parent = list(range(n + 1))
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    groups = n
    for i in range(m):
        a, b = ints(l[1 + i])
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb
            groups -= 1
    return str(groups)

def _groups_brute(c):
    l = lines(c)
    n, m = ints(l[0])
    if n > 300:
        return None
    adj = [[] for _ in range(n + 1)]
    for i in range(m):
        a, b = ints(l[1 + i])
        adj[a].append(b)
        adj[b].append(a)
    seen, k = set(), 0
    for v in range(1, n + 1):
        if v in seen:
            continue
        k += 1
        st = [v]
        seen.add(v)
        while st:
            x = st.pop()
            for y in adj[x]:
                if y not in seen:
                    seen.add(y)
                    st.append(y)
    return str(k)

def _graph_case(n, edges):
    return f'{n} {len(edges)}\n' + '\n'.join(f'{a} {b}' for a, b in edges) if edges else f'{n} 0'

def _groups_gen(rng):
    cases = [_graph_case(1, []), _graph_case(5, []), _graph_case(3, [(1, 2), (2, 3)]), _graph_case(4, [(1, 2), (2, 1), (3, 3)])]
    for _ in range(25):
        n = rng.randint(1, 60)
        cases.append(_graph_case(n, [(rng.randint(1, n), rng.randint(1, n)) for _ in range(rng.randint(0, n))]))
    n = 20000
    cases.append(_graph_case(n, [(rng.randint(1, n), rng.randint(1, n)) for _ in range(15000)]))
    return cases

def _tree_case(n, rng, shape='random'):
    edges = []
    for v in range(2, n + 1):
        p = v - 1 if shape == 'path' else 1 if shape == 'star' else rng.randint(max(1, v - 50), v - 1) if shape == 'long' else rng.randint(1, v - 1)
        edges.append((p, v))
    perm = list(range(1, n + 1))
    rng.shuffle(perm)
    relabel = {i + 1: perm[i] for i in range(n)}
    edges = [(relabel[a], relabel[b]) if rng.random() < .5 else (relabel[b], relabel[a]) for a, b in edges]
    rng.shuffle(edges)
    return f'{n}\n' + '\n'.join(f'{a} {b}' for a, b in edges) if edges else '1'

def _diam(c):
    l = lines(c)
    n = int(l[0])
    if n == 1:
        return '0'
    adj = [[] for _ in range(n + 1)]
    for i in range(n - 1):
        a, b = ints(l[1 + i])
        adj[a].append(b)
        adj[b].append(a)
    def far(src):
        dist = [-1] * (n + 1)
        dist[src] = 0
        q = deque([src])
        while q:
            x = q.popleft()
            for y in adj[x]:
                if dist[y] < 0:
                    dist[y] = dist[x] + 1
                    q.append(y)
        v = max(range(1, n + 1), key=lambda i: dist[i])
        return v, dist[v]
    v, _ = far(1)
    _, d = far(v)
    return str(d)

def _diam_brute(c):
    l = lines(c)
    n = int(l[0])
    if n > 150:
        return None
    adj = [[] for _ in range(n + 1)]
    for i in range(n - 1):
        a, b = ints(l[1 + i])
        adj[a].append(b)
        adj[b].append(a)
    best = 0
    for s in range(1, n + 1):
        dist = {s: 0}
        q = deque([s])
        while q:
            x = q.popleft()
            for y in adj[x]:
                if y not in dist:
                    dist[y] = dist[x] + 1
                    q.append(y)
        best = max(best, max(dist.values()))
    return str(best)

def _diam_gen(rng):
    cases = ['1', '2\n1 2', '4\n1 2\n1 3\n1 4', '5\n1 2\n2 3\n3 4\n4 5']
    for _ in range(25):
        cases.append(_tree_case(rng.randint(2, 120), rng, rng.choice(['random', 'long', 'star'])))
    cases.append(_tree_case(15000, rng, 'path'))
    cases.append(_tree_case(10000, rng, 'random'))
    return cases

def _mst(c):
    l = lines(c)
    n, m = ints(l[0])
    edges = sorted((ints(l[1 + i]) for i in range(m)), key=lambda e: e[2])
    parent = list(range(n + 1))
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    cost, used = 0, 0
    for a, b, w in edges:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb
            cost += w
            used += 1
    return str(cost) if used == n - 1 else '-1'

def _mst_brute(c):
    # Prim's algorithm: a different method, to cross-check Kruskal.
    l = lines(c)
    n, m = ints(l[0])
    if n > 400:
        return None
    adj = [[] for _ in range(n + 1)]
    for i in range(m):
        a, b, w = ints(l[1 + i])
        adj[a].append((w, b))
        adj[b].append((w, a))
    seen, cost, pq = set(), 0, [(0, 1)]
    while pq:
        w, v = heapq.heappop(pq)
        if v in seen:
            continue
        seen.add(v)
        cost += w
        for e in adj[v]:
            if e[1] not in seen:
                heapq.heappush(pq, e)
    return str(cost) if len(seen) == n else '-1'

def _mst_gen(rng):
    def case(n, edges):
        return f'{n} {len(edges)}\n' + '\n'.join(f'{a} {b} {w}' for a, b, w in edges) if edges else f'{n} 0'
    cases = [case(1, []), case(2, []), case(3, [(1, 2, 5), (2, 3, 1), (1, 3, 2)]), case(2, [(1, 2, 7), (1, 2, 3), (2, 2, 1)])]
    for _ in range(25):
        n = rng.randint(1, 40)
        m = rng.randint(0, 3 * n)
        cases.append(case(n, [(rng.randint(1, n), rng.randint(1, n), rng.randint(1, rng.choice([10, 10**6]))) for _ in range(m)]))
    n = 6000
    edges = [(v, rng.randint(1, v - 1), rng.randint(1, 10**6)) for v in range(2, n + 1)]
    edges += [(rng.randint(1, n), rng.randint(1, n), rng.randint(1, 10**6)) for _ in range(8000)]
    rng.shuffle(edges)
    cases.append(case(n, edges))
    return cases

def _live(c):
    l = lines(c)
    n, q = ints(l[0])
    a = [0] + ints(l[1])
    tree = [0] * (n + 1)
    def add(i, d):
        while i <= n:
            tree[i] += d
            i += i & -i
    def pref(i):
        s = 0
        while i > 0:
            s += tree[i]
            i -= i & -i
        return s
    for i in range(1, n + 1):
        add(i, a[i])
    out = []
    for k in range(q):
        t, x, y = ints(l[2 + k])
        if t == 1:
            add(x, y - a[x])
            a[x] = y
        else:
            out.append(str(pref(y) - pref(x - 1)))
    return ' '.join(out)

def _live_brute(c):
    l = lines(c)
    n, q = ints(l[0])
    if n * q > 300000:
        return None
    a = [0] + ints(l[1])
    out = []
    for k in range(q):
        t, x, y = ints(l[2 + k])
        if t == 1:
            a[x] = y
        else:
            out.append(str(sum(a[x:y + 1])))
    return ' '.join(out)

def _live_gen(rng):
    def case(a, ops):
        return f'{len(a)} {len(ops)}\n' + ' '.join(map(str, a)) + '\n' + '\n'.join(f'{t} {x} {y}' for t, x, y in ops)
    def ops(n, q, r):
        out = []
        for _ in range(q):
            if rng.random() < .5:
                out.append((1, rng.randint(1, n), rng.randint(0, r)))
            else:
                x, y = sorted((rng.randint(1, n), rng.randint(1, n)))
                out.append((2, x, y))
        out.append((2, 1, n))
        return out
    cases = [case([5], [(2, 1, 1), (1, 1, 9), (2, 1, 1)]), case([1, 2, 3], [(2, 1, 3), (1, 2, 10), (2, 1, 3), (2, 2, 2)])]
    for _ in range(25):
        n = rng.randint(1, 40)
        cases.append(case([rng.randint(0, 100) for _ in range(n)], ops(n, rng.randint(1, 30), 100)))
    n = 10000
    cases.append(case([rng.randint(0, 10**9) for _ in range(n)], ops(n, 10000, 10**9)))
    return cases


PROBLEMS = [
    dict(
        id='stair-steps', level='cc4', difficulty='hard', points=30, tags=['dp'],
        title=('Climbing the stairs', 'সিঁড়ি বেয়ে ওঠা'),
        statement=('Mitu climbs a staircase of **n** steps. Each move she goes up 1, 2 or 3 steps. In how many different ways can she reach the top? The number is huge, so print it modulo 1,000,000,007.', 'মিতু **n** ধাপের একটা সিঁড়ি বেয়ে উঠছে। প্রতিবার সে ১, ২ বা ৩ ধাপ ওঠে। কতভাবে সে একদম উপরে পৌঁছাতে পারে? সংখ্যাটা অনেক বড়, তাই ১,০০,০০,০০,০০৭ দিয়ে ভাগশেষ (modulo) প্রিন্ট করো।'),
        input=('The first line has **T** (1 ≤ T ≤ 100). Each test case is one line with **n** (1 ≤ n ≤ 10⁵).', 'প্রথম লাইনে **T** (১ ≤ T ≤ ১০০)। প্রতিটা টেস্ট কেস এক লাইনে **n** (১ ≤ n ≤ ১০⁵)।'),
        output=('For each test case, print the number of ways modulo 1,000,000,007.', 'প্রতিটা টেস্ট কেসের জন্য উপায়ের সংখ্যা ১,০০,০০,০০,০০৭ দিয়ে modulo করে প্রিন্ট করো।'),
        hint=('ways[i] = ways[i − 1] + ways[i − 2] + ways[i − 3], with ways[0] = 1. Fill the table up to 10⁵ once, then answer every test case from it.', 'ways[i] = ways[i − ১] + ways[i − ২] + ways[i − ৩], আর ways[০] = ১। ১০⁵ পর্যন্ত টেবিলটা একবার ভরাও, তারপর সেখান থেকে প্রতিটা টেস্ট কেসের উত্তর দাও।'),
        sample=['3', '4', '10'],
        solve=_stair, brute=_stair_brute, gen=_stair_gen,
    ),
    dict(
        id='longest-rise', level='cc4', difficulty='hard', points=30, tags=['dp', 'binary search', 'cse-algo'],
        title=('Longest rising run', 'সবচেয়ে লম্বা বাড়তি ধারা'),
        statement=('From a list of **n** numbers, pick some of them, keeping their order, so that each picked number is strictly bigger than the one before. What is the most numbers you can pick? (This is the longest increasing subsequence.)', '**n**টি সংখ্যার একটা লিস্ট থেকে কিছু সংখ্যা বেছে নাও, ক্রম না বদলে, যাতে প্রতিটা বাছাই করা সংখ্যা আগেরটার চেয়ে কড়াভাবে বড় হয়। সবচেয়ে বেশি কয়টা বাছতে পারবে? (এটাই longest increasing subsequence।)'),
        input=('The first line has **T** (1 ≤ T ≤ 40). Each test case has two lines: **n** (1 ≤ n ≤ 20,000), then **n** numbers (−10⁹ ≤ a[i] ≤ 10⁹). The total of n in a file is at most 40,000.', 'প্রথম লাইনে **T** (১ ≤ T ≤ ৪০)। প্রতিটা টেস্ট কেসে দুই লাইন: **n** (১ ≤ n ≤ ২০,০০০), তারপর **n**টি সংখ্যা (−১০⁹ ≤ a[i] ≤ ১০⁹)। একটা ফাইলে সব n মিলিয়ে সর্বোচ্চ ৪০,০০০।'),
        output=('For each test case, print the length of the longest strictly increasing subsequence.', 'প্রতিটা টেস্ট কেসের জন্য সবচেয়ে লম্বা কড়াভাবে বাড়তি subsequence-এর দৈর্ঘ্য প্রিন্ট করো।'),
        hint=('The O(n²) DP is too slow for n = 20,000. Keep tails[k] = the smallest last number of a rising run of length k + 1, and update it with binary search (`lower_bound`).', 'n = ২০,০০০ হলে O(n²) DP অনেক ধীর। tails[k] রাখো = k + ১ দৈর্ঘ্যের বাড়তি ধারার সবচেয়ে ছোট শেষ সংখ্যা, আর binary search (`lower_bound`) দিয়ে আপডেট করো।'),
        sample=['8\n3 1 4 1 5 9 2 6', '3\n2 2 2'],
        solve=_lis, brute=_lis_brute, gen=_lis_gen,
    ),
    dict(
        id='fewest-coins', level='cc4', difficulty='hard', points=30, tags=['dp'],
        title=('Fewest coins, any coins', 'যেকোনো কয়েনে সবচেয়ে কম'),
        statement=('A strange country has coins of **n** different values, and as many of each as you like. What is the smallest number of coins that adds up to exactly **s**? If it cannot be done, print `-1`. (Greedy does not always work here: with coins 1, 3 and 4, the best way to make 6 is 3 + 3.)', 'এক অদ্ভুত দেশে **n** রকম মানের কয়েন আছে, প্রতিটা যত খুশি নেওয়া যায়। ঠিক **s** বানাতে সবচেয়ে কম কয়টা কয়েন লাগবে? সম্ভব না হলে `-1` প্রিন্ট করো। (এখানে greedy সবসময় কাজ করে না: ১, ৩ আর ৪ কয়েন দিয়ে ৬ বানানোর সেরা উপায় ৩ + ৩।)'),
        input=('The first line has **T** (1 ≤ T ≤ 40). Each test case has two lines: **n** and **s** (1 ≤ n ≤ 10, 1 ≤ s ≤ 10,000), then the **n** coin values (1 ≤ value ≤ 10,000).', 'প্রথম লাইনে **T** (১ ≤ T ≤ ৪০)। প্রতিটা টেস্ট কেসে দুই লাইন: **n** আর **s** (১ ≤ n ≤ ১০, ১ ≤ s ≤ ১০,০০০), তারপর **n**টি কয়েনের মান (১ ≤ মান ≤ ১০,০০০)।'),
        output=('For each test case, print the smallest number of coins, or `-1`.', 'প্রতিটা টেস্ট কেসের জন্য সবচেয়ে কম কয়েনের সংখ্যা, অথবা `-1` প্রিন্ট করো।'),
        hint=('best[x] = 1 + the smallest best[x − coin] over all coins that fit, with best[0] = 0.', 'best[x] = ১ + সব আঁটে এমন কয়েনের জন্য best[x − কয়েন]-এর মধ্যে সবচেয়ে ছোটটা, আর best[০] = ০।'),
        sample=['3 6\n1 3 4', '1 3\n2', '2 11\n5 3'],
        solve=_coins, brute=_coins_brute, gen=_coins_gen,
    ),
    dict(
        id='maze-steps', level='cc4', difficulty='hard', points=30, tags=['graphs', 'bfs', 'cse-algo'],
        title=('Shortest way through the maze', 'গোলকধাঁধার সবচেয়ে ছোট পথ'),
        statement=('A maze is a grid of `.` (open), `#` (wall), one `S` (start) and one `E` (exit). Each move goes one cell up, down, left or right, never into a wall. What is the fewest moves from S to E? Print `-1` if E cannot be reached.', 'একটা গোলকধাঁধা হলো `.` (খোলা), `#` (দেয়াল), একটা `S` (শুরু) আর একটা `E` (বের হওয়ার পথ) দিয়ে বানানো গ্রিড। প্রতিবার এক ঘর উপরে, নিচে, বাঁয়ে বা ডানে যাওয়া যায়, দেয়ালে না। S থেকে E-তে যেতে সবচেয়ে কম কয়টা চাল লাগে? E-তে পৌঁছানো না গেলে `-1` প্রিন্ট করো।'),
        input=('The first line has **T** (1 ≤ T ≤ 40). Each test case starts with **r** and **c** (1 ≤ r, c ≤ 60), followed by **r** lines of **c** characters.', 'প্রথম লাইনে **T** (১ ≤ T ≤ ৪০)। প্রতিটা টেস্ট কেস শুরু হয় **r** আর **c** দিয়ে (১ ≤ r, c ≤ ৬০), তারপর **c**টি অক্ষরের **r**টি লাইন।'),
        output=('For each test case, print the fewest moves, or `-1`.', 'প্রতিটা টেস্ট কেসের জন্য সবচেয়ে কম চাল, অথবা `-1` প্রিন্ট করো।'),
        hint=('Breadth-first search (BFS) from S with a queue finds the shortest path in a grid where every move costs the same.', 'যে গ্রিডে প্রতিটা চালের খরচ সমান, সেখানে S থেকে queue দিয়ে breadth-first search (BFS) করলে সবচেয়ে ছোট পথ পাওয়া যায়।'),
        sample=['3 3\nS#.\n..#\n#.E', '2 3\nS.#\n#.E', '1 2\nSE'],
        solve=_maze, brute=_maze_brute, gen=_maze_gen,
    ),
    dict(
        id='friend-groups', level='cc4', difficulty='hard', points=30, tags=['graphs', 'dsu', 'cse-ds'],
        title=('Friend groups', 'বন্ধুদের দল'),
        statement=('**n** students are numbered 1 to n, and you get **m** friendships. Friends of friends end up in the same group. How many groups are there? A student with no friends is a group of one.', '**n** জন শিক্ষার্থীর নম্বর ১ থেকে n, আর তোমাকে **m**টি বন্ধুত্ব দেওয়া আছে। বন্ধুর বন্ধুও একই দলে পড়ে। মোট কয়টা দল? যার কোনো বন্ধু নেই, সে একাই এক দল।'),
        input=('The first line has **T** (1 ≤ T ≤ 40). Each test case starts with **n** and **m** (1 ≤ n ≤ 20,000, 0 ≤ m ≤ 20,000), then **m** lines with two student numbers **a** and **b** (a and b may be the same, and a pair may repeat).', 'প্রথম লাইনে **T** (১ ≤ T ≤ ৪০)। প্রতিটা টেস্ট কেস শুরু হয় **n** আর **m** দিয়ে (১ ≤ n ≤ ২০,০০০, ০ ≤ m ≤ ২০,০০০), তারপর **m**টি লাইনে দুজন শিক্ষার্থীর নম্বর **a** আর **b** (a আর b একই হতে পারে, আর একই জোড়া আবার আসতে পারে)।'),
        output=('For each test case, print the number of groups.', 'প্রতিটা টেস্ট কেসের জন্য দলের সংখ্যা প্রিন্ট করো।'),
        hint=('A disjoint set union (DSU) joins two groups in almost no time. Every successful join makes one group fewer.', 'Disjoint set union (DSU) দিয়ে দুটি দল প্রায় সাথে সাথে জোড়া যায়। প্রতিটা সফল জোড়ায় দলের সংখ্যা একটা কমে।'),
        sample=['5 3\n1 2\n2 3\n4 4', '3 0'],
        solve=_groups, brute=_groups_brute, gen=_groups_gen,
    ),
    dict(
        id='tree-diameter', level='cc4', difficulty='hard', points=30, tags=['trees', 'bfs', 'cse-ds'],
        title=('Longest road in the village', 'গ্রামের সবচেয়ে লম্বা রাস্তা'),
        statement=('A village has **n** houses joined by n − 1 roads, so that there is exactly one way between any two houses (a tree). How many roads lie on the longest such way? This is the diameter of the tree.', 'একটা গ্রামে **n**টি বাড়ি n − ১টি রাস্তা দিয়ে এমনভাবে জোড়া যে যেকোনো দুটি বাড়ির মধ্যে ঠিক একটাই পথ আছে (একটা ট্রি)। এমন সবচেয়ে লম্বা পথে কয়টা রাস্তা পড়ে? এটাই ট্রির diameter।'),
        input=('The first line has **T** (1 ≤ T ≤ 40). Each test case starts with **n** (1 ≤ n ≤ 15,000), then n − 1 lines with two house numbers joined by a road. The total of n in a file is at most 40,000.', 'প্রথম লাইনে **T** (১ ≤ T ≤ ৪০)। প্রতিটা টেস্ট কেস শুরু হয় **n** দিয়ে (১ ≤ n ≤ ১৫,০০০), তারপর n − ১টি লাইনে একটা রাস্তা দিয়ে জোড়া দুটি বাড়ির নম্বর। একটা ফাইলে সব n মিলিয়ে সর্বোচ্চ ৪০,০০০।'),
        output=('For each test case, print the number of roads on the longest path.', 'প্রতিটা টেস্ট কেসের জন্য সবচেয়ে লম্বা পথের রাস্তার সংখ্যা প্রিন্ট করো।'),
        hint=('Run BFS from any house and find the farthest house X. Run BFS again from X: the farthest distance is the answer. Deep recursion can crash on a long chain, so a queue is safer.', 'যেকোনো বাড়ি থেকে BFS চালাও আর সবচেয়ে দূরের বাড়ি X খুঁজে বের করো। X থেকে আবার BFS চালাও: সবচেয়ে বড় দূরত্বই উত্তর। লম্বা শিকলে গভীর রিকার্শন ক্র্যাশ করতে পারে, তাই queue বেশি নিরাপদ।'),
        sample=['5\n1 2\n2 3\n3 4\n2 5', '1'],
        solve=_diam, brute=_diam_brute, gen=_diam_gen,
    ),
    dict(
        id='cheapest-roads', level='cc4', difficulty='hard', points=30, tags=['graphs', 'mst', 'dsu', 'long long', 'cse-algo'],
        title=('Cheapest roads', 'সবচেয়ে কম খরচের রাস্তা'),
        statement=('The government wants every one of **n** towns connected, directly or through other towns. There are **m** possible roads, each with a building cost. What is the smallest total cost? Print `-1` if the towns cannot all be connected.', 'সরকার চায় **n**টি শহরের প্রতিটা সরাসরি বা অন্য শহরের মধ্য দিয়ে জোড়া থাকুক। **m**টি সম্ভাব্য রাস্তা আছে, প্রতিটার একটা খরচ আছে। সবচেয়ে কম মোট খরচ কত? সব শহর জোড়া না গেলে `-1` প্রিন্ট করো।'),
        input=('The first line has **T** (1 ≤ T ≤ 40). Each test case starts with **n** and **m** (1 ≤ n ≤ 10,000, 0 ≤ m ≤ 20,000), then **m** lines with **a**, **b** and the cost **w** (1 ≤ w ≤ 10⁶).', 'প্রথম লাইনে **T** (১ ≤ T ≤ ৪০)। প্রতিটা টেস্ট কেস শুরু হয় **n** আর **m** দিয়ে (১ ≤ n ≤ ১০,০০০, ০ ≤ m ≤ ২০,০০০), তারপর **m**টি লাইনে **a**, **b** আর খরচ **w** (১ ≤ w ≤ ১০⁶)।'),
        output=('For each test case, print the smallest total cost, or `-1`.', 'প্রতিটা টেস্ট কেসের জন্য সবচেয়ে কম মোট খরচ, অথবা `-1` প্রিন্ট করো।'),
        hint=('Kruskal: sort the roads by cost and take each one that joins two different groups (use a DSU). The total can pass 2³¹, so use `long long`.', 'Kruskal: রাস্তাগুলো খরচ অনুযায়ী sort করো, আর যে রাস্তা দুটি আলাদা দলকে জোড়ে সেটা নাও (DSU দিয়ে)। মোট খরচ ২³¹ ছাড়াতে পারে, তাই `long long` নাও।'),
        sample=['4 5\n1 2 3\n2 3 1\n3 4 4\n1 4 2\n1 3 5', '3 1\n1 2 9'],
        solve=_mst, brute=_mst_brute, gen=_mst_gen,
    ),
    dict(
        id='live-scores', level='cc4', difficulty='hard', points=30, tags=['range queries', 'fenwick tree', 'cse-ds'],
        title=('Live score board', 'লাইভ স্কোরবোর্ড'),
        statement=('A score board shows **n** numbers. There are **q** operations: `1 i v` sets the i-th number to v, and `2 l r` asks for the sum of the numbers from position l to r.', 'একটা স্কোরবোর্ডে **n**টি সংখ্যা আছে। **q**টি কাজ হবে: `1 i v` মানে i তম সংখ্যাটা v করে দাও, আর `2 l r` মানে l থেকে r অবস্থান পর্যন্ত সংখ্যাগুলোর যোগফল বলো।'),
        input=('The first line has **T** (1 ≤ T ≤ 30). Each test case starts with **n** and **q** (1 ≤ n, q ≤ 15,000), then a line of **n** numbers (0 ≤ a[i] ≤ 10⁹), then **q** lines with an operation.', 'প্রথম লাইনে **T** (১ ≤ T ≤ ৩০)। প্রতিটা টেস্ট কেস শুরু হয় **n** আর **q** দিয়ে (১ ≤ n, q ≤ ১৫,০০০), তারপর এক লাইনে **n**টি সংখ্যা (০ ≤ a[i] ≤ ১০⁹), তারপর **q**টি লাইনে একটা করে কাজ।'),
        output=('For each test case, print the answers to its `2` operations on one line, separated by spaces.', 'প্রতিটা টেস্ট কেসের জন্য `2` ধরনের কাজগুলোর উত্তর এক লাইনে, স্পেস দিয়ে আলাদা করে প্রিন্ট করো।'),
        hint=('A prefix sum breaks after every change. A Fenwick tree (binary indexed tree) or a segment tree does both operations in O(log n). Sums need `long long`.', 'প্রতিটা পরিবর্তনের পরে prefix sum আর কাজ করে না। Fenwick tree (binary indexed tree) বা segment tree দুই কাজই O(log n)-এ করে। যোগফলের জন্য `long long` লাগবে।'),
        sample=['5 4\n1 2 3 4 5\n2 1 5\n1 3 10\n2 2 4\n2 3 3'],
        solve=_live, brute=_live_brute, gen=_live_gen,
    ),
]
