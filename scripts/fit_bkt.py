"""Fit BKT parameters per concept from exported observations (pyBKT; Badrinath, Wang & Pardos 2021).

    pip install pyBKT pandas
    node scripts/export-observations.ts > data/observations.csv
    python3 scripts/fit_bkt.py data/observations.csv data/bkt-params.json [--min 30]

Concepts with fewer than --min observations keep the defaults in src/learner/knowledge.ts
(too little data to fit four parameters). Guess and slip are capped (0.3 and 0.2), the usual
guard against degenerate fits where "knowing" and "not knowing" swap meaning.
The output is read at start-up through BKT_PARAMS (default data/bkt-params.json).
Also prints a 5-fold cross-validated AUC and RMSE for the fitted model, so the fit can be judged.
"""
import json
import sys
from datetime import datetime, timezone

import pandas as pd
from pyBKT.models import Model

if len(sys.argv) < 3:
    sys.exit(__doc__)
src, out = sys.argv[1], sys.argv[2]
min_obs = int(sys.argv[sys.argv.index('--min') + 1]) if '--min' in sys.argv else 30

df = pd.read_csv(src)
counts = df.groupby('skill_name').size()
skills = sorted(counts[counts >= min_obs].index)
print(f'{len(df)} observations, {df.user_id.nunique()} learners, {len(counts)} concepts; fitting {len(skills)} with >= {min_obs} observations')
if not skills:
    sys.exit('Not enough data to fit any concept yet. Keep the defaults.')

data = df[df.skill_name.isin(skills)].sort_values('order_id')
model = Model(seed=42, num_fits=5)
model.fit(data=data)
params = model.params().reset_index()

concepts = {}
for skill in skills:
    p = params[params.skill == skill].set_index('param')['value']
    prior, learn = float(p['prior']), float(p['learns'])
    guess, slip = min(float(p['guesses']), 0.3), min(float(p['slips']), 0.2)
    concepts[skill] = {'prior': round(prior, 4), 'learn': round(learn, 4), 'guess': round(guess, 4), 'slip': round(slip, 4), 'n': int(counts[skill])}

cv_auc = Model(seed=42, num_fits=5).crossvalidate(data=data, folds=5, metric='auc')['auc'].mean()
cv_rmse = Model(seed=42, num_fits=5).crossvalidate(data=data, folds=5, metric='rmse')['rmse'].mean()
result = {
    'source': f'pyBKT fit on {len(data)} observations from {data.user_id.nunique()} learners',
    'fittedAt': datetime.now(timezone.utc).isoformat(timespec='seconds'),
    'crossValidated': {'folds': 5, 'auc': round(float(cv_auc), 4), 'rmse': round(float(cv_rmse), 4)},
    'concepts': concepts,
}
with open(out, 'w') as f:
    json.dump(result, f, indent=2)
print(json.dumps({k: v for k, v in result.items() if k != 'concepts'}, indent=2))
