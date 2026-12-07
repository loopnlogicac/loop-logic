#!/usr/bin/env python3
"""Builds the practice problems: content-kit/problems/data/<id>.json.

For every problem in level2.py, level3.py and level4.py it:
  1. makes the hidden test cases with the problem's generator (fixed seed, so the files never change by accident),
  2. answers every sample and hidden case with the reference solution `solve`,
  3. checks `solve` against `brute` (a slow, obviously-right solution) wherever brute gives an answer,
  4. checks the sizes stay inside what the code sandbox accepts, and times the reference on the whole file.

Run:  python3 content-kit/problems/build.py         (add --check to verify without writing)
"""
import hashlib, json, os, random, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import level2, level3, level4  # noqa: E402

MAX_INPUT = 300_000    # characters in one test file (the judge sends it as stdin)
MAX_OUTPUT = 200_000   # characters of expected output
REQUIRED = ('id', 'level', 'difficulty', 'points', 'title', 'statement', 'input', 'output', 'sample', 'solve', 'gen')


def file_text(cases):
    return f'{len(cases)}\n' + ''.join(c.strip('\n') + '\n' for c in cases)


def build(p):
    for k in REQUIRED:
        assert k in p, f'{p.get("id")}: missing {k}'
    rng = random.Random(int(hashlib.sha256(p['id'].encode()).hexdigest()[:8], 16))
    hidden = p['gen'](rng)
    sample = p['sample']
    out = {}
    checked = 0
    for name, cases in (('sample', sample), ('hidden', hidden)):
        rows = []
        for c in cases:
            ans = p['solve'](c)
            assert '\n' not in ans, f'{p["id"]}: an answer must be one line'
            if p.get('brute'):
                b = p['brute'](c)
                if b is not None:
                    assert b == ans, f'{p["id"]}: solve and brute disagree on\n{c}\nsolve={ans}\nbrute={b}'
                    checked += 1
            rows.append({'in': c.strip('\n'), 'out': ans})
        out[name] = rows
    inp = file_text([r['in'] for r in out['hidden']])
    exp = ''.join(r['out'] + '\n' for r in out['hidden'])
    assert len(inp) <= MAX_INPUT, f'{p["id"]}: hidden input is {len(inp)} characters'
    assert len(exp) <= MAX_OUTPUT, f'{p["id"]}: expected output is {len(exp)} characters'
    t0 = time.perf_counter()
    for r in out['hidden']:
        p['solve'](r['in'] + '\n')
    secs = time.perf_counter() - t0
    data = {
        'id': p['id'], 'level': p['level'], 'difficulty': p['difficulty'], 'points': p['points'], 'tags': p.get('tags', []),
        'title': {'en': p['title'][0], 'bn': p['title'][1]},
        'statement': {'en': p['statement'][0], 'bn': p['statement'][1]},
        'input': {'en': p['input'][0], 'bn': p['input'][1]},
        'output': {'en': p['output'][0], 'bn': p['output'][1]},
        'hint': {'en': p['hint'][0], 'bn': p['hint'][1]} if p.get('hint') else None,
        'starter': p.get('starter', {}),
        'sample': out['sample'],
        'hidden': out['hidden'],
    }
    return data, {'cases': len(hidden), 'input': len(inp), 'output': len(exp), 'brute': checked, 'secs': secs}


def main():
    check = '--check' in sys.argv
    problems = level2.PROBLEMS + level3.PROBLEMS + level4.PROBLEMS
    ids = [p['id'] for p in problems]
    assert len(ids) == len(set(ids)), 'duplicate problem ids'
    os.makedirs(os.path.join(HERE, 'data'), exist_ok=True)
    order = []
    for p in problems:
        data, info = build(p)
        order.append(p['id'])
        print(f"{p['id']:<16} {info['cases']:>4} cases  in {info['input']:>7,}  out {info['output']:>7,}  brute-checked {info['brute']:>4}  ref {info['secs']:.2f}s")
        path = os.path.join(HERE, 'data', f"{p['id']}.json")
        text = json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n'
        if check:
            with open(path, encoding='utf8') as f:
                assert f.read() == text, f'{path} is out of date: run build.py'
        else:
            with open(path, 'w', encoding='utf8') as f:
                f.write(text)
    index = json.dumps({'order': order}, indent=1) + '\n'
    ipath = os.path.join(HERE, 'data', 'index.json')
    if check:
        with open(ipath, encoding='utf8') as f:
            assert f.read() == index, 'index.json is out of date'
    else:
        with open(ipath, 'w', encoding='utf8') as f:
            f.write(index)
    print(f'{len(problems)} problems {"checked" if check else "written"}.')


if __name__ == '__main__':
    main()
