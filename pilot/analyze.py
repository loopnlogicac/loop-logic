#!/usr/bin/env python3
"""Pilot analysis, fixed before any data is collected (pre-registered in pilot/README.md).

    python3 pilot/analyze.py --scores scores.csv [--reliance reliance.csv] > pilot-report.json
    scores.csv:   participant_code, arm (adaptive|standard), pre, post   (0-10; post blank = dropped out)
    reliance.csv: participant_code, wrong_advice_tasks, followed          (from scripts/export-pilot.ts)

Reports, per arm and as a difference:
  - n randomised, n completed, attrition
  - mean pre and post, Hake's class-average normalised gain <g> = (post - pre) / (10 - pre),
    the mean of per-student g (students with pre = 10 excluded), within-arm paired effect size d_z
  - primary outcome: between-arm effect size on gain (post - pre), Hedges' g with 95% CI,
    Welch's t-test p-value (two-sided, needs scipy; otherwise reported as null)
  - secondary: over-reliance rate (followed wrong AI advice / wrong-advice tasks), Wilson 95% CI
Standard library only (scipy optional for the p-value). `--selftest` checks the formulas on
made-up numbers and prints nothing that could be mistaken for a result.
"""
import argparse, csv, json, math, statistics, sys

MAX = 10.0


def hedges_g(a, b):
    na, nb = len(a), len(b)
    if na < 2 or nb < 2:
        return None
    sp = math.sqrt(((na - 1) * statistics.variance(a) + (nb - 1) * statistics.variance(b)) / (na + nb - 2))
    if sp == 0:
        return None
    d = (statistics.mean(a) - statistics.mean(b)) / sp
    j = 1 - 3 / (4 * (na + nb) - 9)
    g = d * j
    se = math.sqrt((na + nb) / (na * nb) + g * g / (2 * (na + nb)))
    return {'g': round(g, 3), 'ci95': [round(g - 1.96 * se, 3), round(g + 1.96 * se, 3)]}


def welch_p(a, b):
    try:
        from scipy import stats
    except ImportError:
        return None
    if len(a) < 2 or len(b) < 2:
        return None
    return round(float(stats.ttest_ind(a, b, equal_var=False).pvalue), 4)


def wilson(k, n):
    if n == 0:
        return None
    p, z = k / n, 1.96
    den = 1 + z * z / n
    c = (p + z * z / (2 * n)) / den
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den
    return {'rate': round(p, 3), 'ci95': [round(max(0, c - h), 3), round(min(1, c + h), 3)], 'k': k, 'n': n}


def arm_summary(rows):
    done = [r for r in rows if r['post'] is not None]
    pre = [r['pre'] for r in done]
    post = [r['post'] for r in done]
    gain = [b - a for a, b in zip(pre, post)]
    per_g = [(r['post'] - r['pre']) / (MAX - r['pre']) for r in done if r['pre'] < MAX]
    out = {'randomised': len(rows), 'completed': len(done), 'attrition': round(1 - len(done) / len(rows), 3) if rows else None}
    if done:
        mp, mq = statistics.mean(pre), statistics.mean(post)
        out.update({
            'pre_mean': round(mp, 2), 'post_mean': round(mq, 2), 'gain_mean': round(statistics.mean(gain), 2),
            'hake_g': round((mq - mp) / (MAX - mp), 3) if mp < MAX else None,
            'mean_individual_g': round(statistics.mean(per_g), 3) if per_g else None,
            'paired_dz': round(statistics.mean(gain) / statistics.stdev(gain), 3) if len(gain) > 1 and statistics.stdev(gain) > 0 else None,
        })
    return out, gain


def analyse(scores, reliance=None):
    by = {'adaptive': [], 'standard': []}
    for r in scores:
        by[r['arm']].append(r)
    report = {'max_score': MAX, 'arms': {}}
    gains = {}
    for arm, rows in by.items():
        report['arms'][arm], gains[arm] = arm_summary(rows)
    report['primary_gain_difference'] = {
        'adaptive_minus_standard': round(statistics.mean(gains['adaptive']) - statistics.mean(gains['standard']), 2) if gains['adaptive'] and gains['standard'] else None,
        'hedges_g': hedges_g(gains['adaptive'], gains['standard']),
        'welch_p': welch_p(gains['adaptive'], gains['standard']),
    }
    if reliance is not None:
        arm_of = {r['participant_code']: r['arm'] for r in scores}
        rel = {}
        for arm in by:
            rs = [x for x in reliance if arm_of.get(x['participant_code']) == arm]
            rel[arm] = wilson(sum(x['followed'] for x in rs), sum(x['wrong_advice_tasks'] for x in rs))
        report['over_reliance'] = rel
    return report


def read_scores(path):
    out = []
    for r in csv.DictReader(open(path)):
        out.append({'participant_code': r['participant_code'], 'arm': r['arm'].strip(), 'pre': float(r['pre']), 'post': float(r['post']) if r.get('post', '').strip() else None})
    return out


def selftest():
    s = [{'participant_code': f'P{i}', 'arm': 'adaptive' if i % 2 else 'standard', 'pre': 4.0, 'post': 7.0 if i % 2 else 5.0 + (i % 4) / 2} for i in range(20)]
    r = analyse(s, [{'participant_code': 'P1', 'wrong_advice_tasks': 4, 'followed': 1}, {'participant_code': 'P2', 'wrong_advice_tasks': 4, 'followed': 2}])
    a = r['arms']['adaptive']
    assert a['hake_g'] == 0.5 and a['gain_mean'] == 3.0, a
    assert r['over_reliance']['adaptive']['rate'] == 0.25 and r['over_reliance']['standard']['rate'] == 0.5
    assert abs(hedges_g([1, 2, 3, 4], [0, 1, 2, 3])["g"] - 0.674) < 0.001
    w = wilson(5, 10); assert w['ci95'] == [0.237, 0.763], w
    print('selftest ok (made-up numbers; not a result)', file=sys.stderr)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--scores'); p.add_argument('--reliance'); p.add_argument('--selftest', action='store_true')
    a = p.parse_args()
    if a.selftest:
        return selftest()
    rel = [{'participant_code': r['participant_code'], 'wrong_advice_tasks': int(r['wrong_advice_tasks']), 'followed': int(r['followed'])} for r in csv.DictReader(open(a.reliance))] if a.reliance else None
    json.dump(analyse(read_scores(a.scores), rel), sys.stdout, indent=1)
    print()


if __name__ == '__main__':
    main()
