#!/usr/bin/env python3
"""Pilot randomisation (standard library only). Two steps, both reproducible from the seed.

Step 1, before the pre-test: which test form each participant takes first (counterbalancing).
    python3 pilot/randomize.py forms --codes codes.csv --seed 20261214 > forms.csv
    codes.csv: one column `participant_code` (P001, P002, ...). No names or emails.

Step 2, after the pre-test: the study arm, stratified by pre-test score and form order,
in permuted blocks of 2 run along the strata, so arms differ by at most one overall.
    python3 pilot/randomize.py arms --scores pre.csv --seed 20261215 > arms.csv
    pre.csv: participant_code, form_order (AB or BA), pre (0-10)

Write the seed in the protocol log BEFORE running each step, and keep the output files.
"""
import argparse, csv, random, statistics, sys


def forms(codes, seed):
    rng = random.Random(seed)
    codes = sorted(codes)
    orders = ['AB', 'BA'] * ((len(codes) + 1) // 2)
    orders = orders[:len(codes)]
    rng.shuffle(orders)
    return [{'participant_code': c, 'form_order': o} for c, o in zip(codes, orders)]


def arms(rows, seed):
    rng = random.Random(seed)
    median = statistics.median(float(r['pre']) for r in rows)
    strata = {}
    for r in sorted(rows, key=lambda r: r['participant_code']):
        key = (float(r['pre']) > median, r['form_order'])
        strata.setdefault(key, []).append(r)
    # Strata one after another, then permuted blocks of 2 along that list: each stratum is balanced
    # within one, and the arms overall differ by at most one.
    ordered = []
    for key in sorted(strata):
        members = strata[key]
        rng.shuffle(members)
        ordered += [(key, r) for r in members]
    out = []
    for i in range(0, len(ordered), 2):
        block = ['adaptive', 'standard']
        rng.shuffle(block)
        for (key, r), arm in zip(ordered[i:i + 2], block):
            out.append({'participant_code': r['participant_code'], 'form_order': r['form_order'], 'pre': r['pre'], 'stratum': f"{'high' if key[0] else 'low'}-{key[1]}", 'arm': arm})
    return sorted(out, key=lambda r: r['participant_code'])


def main():
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest='cmd', required=True)
    f = sub.add_parser('forms'); f.add_argument('--codes', required=True); f.add_argument('--seed', type=int, required=True)
    a = sub.add_parser('arms'); a.add_argument('--scores', required=True); a.add_argument('--seed', type=int, required=True)
    args = p.parse_args()
    if args.cmd == 'forms':
        codes = [r['participant_code'].strip() for r in csv.DictReader(open(args.codes)) if r['participant_code'].strip()]
        out = forms(codes, args.seed)
    else:
        out = arms(list(csv.DictReader(open(args.scores))), args.seed)
    w = csv.DictWriter(sys.stdout, fieldnames=list(out[0].keys()))
    w.writeheader(); w.writerows(out)
    if args.cmd == 'arms':
        n = {a: sum(r['arm'] == a for r in out) for a in ('adaptive', 'standard')}
        print(f'# seed {args.seed}: {n}', file=sys.stderr)


if __name__ == '__main__':
    main()
