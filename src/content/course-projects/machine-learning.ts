// Machine Learning: regression with feature engineering (electricity use),
// clustering (customer segments), and imbalanced classification with cost-based
// thresholds and fairness checks (loan default). Datasets come from seeded
// generators in the starters; baseline numbers were computed from them.

import { b, r, type CourseProject } from './types.ts';

const bills: CourseProject = {
  id: 'ml-electricity-bills',
  subject: 'machine-learning',
  level: 'core',
  free: true,
  hours: 8,
  title: b('Predict household electricity use', 'বাসার বিদ্যুৎ খরচের পূর্বাভাস'),
  summary: b(
    'Build a regression model for monthly electricity use of Dhaka households: explore the data, beat a fixed baseline with feature engineering, evaluate honestly on a held-out set and explain what drives the bill.',
    'ঢাকার বাসাগুলোর মাসিক বিদ্যুৎ খরচের জন্য একটা রিগ্রেশন মডেল বানাও: ডেটা ঘেঁটে দেখো, feature engineering দিয়ে একটা নির্দিষ্ট baseline-কে হারাও, আলাদা রাখা সেটে সৎভাবে যাচাই করো, আর বিল কীসে বাড়ে তা ব্যাখ্যা করো।'),
  scenario: {
    from: b('Analyst, a power distribution company (fictional)', 'অ্যানালিস্ট, একটা বিদ্যুৎ বিতরণ কোম্পানি (কাল্পনিক)'),
    text: b(
      'Customers call when a bill looks too high. We want a model that estimates a normal month’s use from a few facts about the home, so the call centre can tell at once whether a bill is unusual. Our first linear model is off by about 75 kWh on average; we need much better, and we need to understand why.',
      'বিল বেশি মনে হলে গ্রাহকরা ফোন করেন। আমরা এমন একটা মডেল চাই, যা বাসা সম্পর্কে কয়েকটা তথ্য থেকে একটা স্বাভাবিক মাসের খরচ আন্দাজ করে, যাতে কল সেন্টার সঙ্গে সঙ্গে বলতে পারে বিলটা অস্বাভাবিক কি না। আমাদের প্রথম linear মডেল গড়ে প্রায় ৭৫ kWh ভুল করে; আমাদের অনেক ভালো চাই, আর কেন তা-ও বুঝতে চাই।'),
  },
  topics: [
    { label: b('Exploratory data analysis', 'এক্সপ্লোরেটরি ডেটা অ্যানালাইসিস'), track: 'machine-learning', topic: 'ml-eda' },
    { label: b('Multiple linear regression', 'মাল্টিপল লিনিয়ার রিগ্রেশন'), track: 'machine-learning', topic: 'ml-multiple-regression' },
    { label: b('Feature engineering', 'ফিচার ইঞ্জিনিয়ারিং'), track: 'machine-learning', topic: 'ml-features-deep-dive' },
    { label: b('Train, validation and test sets', 'Train, validation আর test সেট'), track: 'machine-learning', topic: 'ml-train-validation-test' },
    { label: b('Regression metrics', 'রিগ্রেশন মেট্রিক'), track: 'machine-learning', topic: 'ml-regression-metrics' },
  ],
  deliverable: {
    goal: b(
      'In a Colab or Jupyter notebook, generate the dataset with the starter function (seed 42), split it 80/20 with random_state=42, and build a model whose test MAE is at most 30 kWh, compared with the given baselines (mean: 112.5, plain linear regression: 74.5). Explain the features that matter.',
      'একটা Colab বা Jupyter notebook-এ স্টার্টারের ফাংশন দিয়ে ডেটাসেট বানাও (seed 42), random_state=42 দিয়ে ৮০/২০ ভাগ করো, আর এমন একটা মডেল বানাও, যার test MAE সর্বোচ্চ ৩০ kWh, দেওয়া baseline-এর সঙ্গে তুলনাসহ (mean: ১১২.৫, সাধারণ linear regression: ৭৪.৫)। কোন feature-গুলো গুরুত্বপূর্ণ তা ব্যাখ্যা করো।'),
    requirements: [
      b('Use `make_bills()` from the starter unchanged (600 rows). Split with `train_test_split(X, y, test_size=0.2, random_state=42)`; touch the test set only for the final numbers.', 'স্টার্টারের `make_bills()` না বদলে ব্যবহার করো (৬০০ সারি)। `train_test_split(X, y, test_size=0.2, random_state=42)` দিয়ে ভাগ করো; test সেট শুধু চূড়ান্ত সংখ্যার জন্য ছোঁবে।'),
      b('EDA: summary statistics, a histogram of kwh, and kwh against month and against ac_units, with one sentence on what each plot shows.', 'EDA: সারাংশ পরিসংখ্যান, kwh-এর হিস্টোগ্রাম, আর month ও ac_units-এর বিপরীতে kwh, প্রতিটা প্লট কী দেখায় তা নিয়ে এক বাক্য।'),
      b('Reproduce both baselines (MAE 112.5 for predicting the training mean, 74.5 for LinearRegression on the raw columns) to show your setup matches.', 'দুটো baseline আবার বের করো (training mean ধরে অনুমান করলে MAE ১১২.৫, কাঁচা কলামে LinearRegression দিলে ৭৪.৫), যাতে বোঝা যায় তোমার সেটআপ মেলে।'),
      b('Engineer features from what the EDA shows (for example a summer flag for April–September and its interaction with ac_units); tune with 5-fold cross-validation on the training set only.', 'EDA যা দেখায় তা থেকে feature বানাও (যেমন এপ্রিল–সেপ্টেম্বরের জন্য একটা summer ফ্ল্যাগ আর ac_units-এর সঙ্গে তার interaction); শুধু training সেটে 5-fold cross-validation দিয়ে টিউন করো।'),
      b('Final model: test MAE ≤ 30 and R² reported, in a table with both baselines and at least one tree-based model. Use a scikit-learn Pipeline.', 'চূড়ান্ত মডেল: test MAE ≤ ৩০ আর R², দুটো baseline আর অন্তত একটা tree-ভিত্তিক মডেলসহ একটা টেবিলে। scikit-learn Pipeline ব্যবহার করো।'),
      b('Explain: the coefficients (or permutation importance) in plain words, a residual plot, and three example homes with predicted vs actual use.', 'ব্যাখ্যা: coefficient (বা permutation importance) সহজ ভাষায়, একটা residual প্লট, আর তিনটা উদাহরণ বাসার অনুমিত বনাম আসল খরচ।'),
    ],
    examples: [
      { title: b('The numbers your setup must reproduce', 'যে সংখ্যাগুলো তোমার সেটআপকে আবার পেতে হবে'), text: `rows: 600   mean kwh: 311.8
baseline (predict training mean)   test MAE 112.5
LinearRegression on raw columns    test MAE 74.5   R2 0.619
target                             test MAE <= 30` },
    ],
    starter: [
      { name: 'make_bills.py', lang: 'python', note: b('Copy into your notebook unchanged.', 'না বদলে তোমার notebook-এ কপি করো।'), code: `import numpy as np
import pandas as pd


def make_bills(n=600, seed=42):
    rng = np.random.default_rng(seed)
    family = rng.integers(1, 8, n)
    rooms = np.clip(family // 2 + rng.integers(1, 3, n), 1, 6)
    area = rooms * rng.normal(220, 40, n) + 150
    ac = rng.choice([0, 0, 1, 1, 2, 3], n)
    fridge_age = rng.integers(0, 15, n)
    month = rng.integers(1, 13, n)
    summer = np.isin(month, [4, 5, 6, 7, 8, 9]).astype(int)
    kwh = (40 + 18 * family + 0.05 * area + ac * (60 + 90 * summer)
           + 2.5 * fridge_age + 25 * summer + rng.normal(0, 25, n))
    return pd.DataFrame({'family_size': family, 'rooms': rooms, 'floor_area_sqft': area.round(0),
                         'ac_units': ac, 'fridge_age_years': fridge_age, 'month': month,
                         'kwh': kwh.round(1)})
` },
    ],
    files: [
      { name: '*.ipynb', required: true, what: b('The notebook with all outputs (run all cells before downloading).', 'সব আউটপুটসহ notebook (ডাউনলোডের আগে সব cell চালাও)।') },
      { name: 'report.md', required: true, what: b('One page for the call-centre manager: results table, what drives use, limits of the model.', 'কল সেন্টারের ম্যানেজারের জন্য এক পৃষ্ঠা: ফলাফলের টেবিল, খরচ কীসে বাড়ে, মডেলের সীমাবদ্ধতা।') },
      { name: '*.png', required: true, what: b('Two plots: kwh against month by AC units, and the residual plot.', 'দুটো প্লট: AC সংখ্যা অনুযায়ী month বনাম kwh, আর residual প্লট।') },
    ],
    ui: [
      b('Every plot has a title, axis labels with units (kWh) and a legend where colours mean something.', 'প্রতিটা প্লটে শিরোনাম, এককসহ অক্ষের নাম (kWh), আর রঙের অর্থ থাকলে লেজেন্ড।'),
      b('The notebook reads top to bottom like a report: a heading and a one-line purpose for each section, no leftover debugging cells.', 'notebook-টা ওপর থেকে নিচে একটা রিপোর্টের মতো পড়া যায়: প্রতিটা অংশে শিরোনাম আর এক লাইনের উদ্দেশ্য, ডিবাগের পড়ে থাকা cell নেই।'),
      b('report.md avoids jargon: “a summer AC adds about 150 kWh a month” rather than coefficient names.', 'report.md পরিভাষা এড়িয়ে চলে: coefficient-এর নামের বদলে “গ্রীষ্মে একটা AC মাসে প্রায় ১৫০ kWh যোগ করে”।'),
    ],
    selfTest: [
      b('Restart the runtime and run all cells: the baseline numbers must come out the same.', 'runtime রিস্টার্ট করে সব cell চালাও: baseline-এর সংখ্যা একই আসতে হবে।'),
      b('Check that no feature uses kwh (target leakage).', 'দেখো কোনো feature kwh ব্যবহার করে না (target leakage)।'),
      b('Make sure the test set was not used during tuning.', 'নিশ্চিত হও টিউনিংয়ের সময় test সেট ব্যবহার হয়নি।'),
    ],
    stretch: [
      b('Prediction intervals (quantile regression) so the call centre knows how unusual a bill is.', 'Prediction interval (quantile regression), যাতে কল সেন্টার বোঝে একটা বিল কতটা অস্বাভাবিক।'),
      b('A tiny Gradio form that predicts use from the inputs.', 'ইনপুট থেকে খরচ অনুমান করে এমন ছোট একটা Gradio ফর্ম।'),
    ],
    rubric: [
      { id: 'model', area: 'result', weight: 30, title: b('Model performance', 'মডেলের পারফরম্যান্স'),
        look: 'Baselines reproduced (112.5, 74.5); final test MAE ≤ 30 with R²; features engineered from EDA (summer, AC×summer); pipeline; tree model compared.' },
      { id: 'method', area: 'result', weight: 25, title: b('Sound method', 'সঠিক পদ্ধতি'),
        look: 'Fixed split, CV on training only, no leakage, test used once, reproducible from a fresh runtime.' },
      { id: 'explain', area: 'docs', weight: 20, title: b('Explanation', 'ব্যাখ্যা'),
        look: 'Coefficients/importance explained in plain words, residual plot interpreted, example homes, honest limits; report.md readable by a manager.' },
      { id: 'ui', area: 'ui', weight: 15, title: b('Plots and notebook presentation', 'প্লট আর notebook-এর উপস্থাপন'),
        look: 'Labelled plots with units and legends, clean notebook structure with headings; judge uploaded PNGs if visible.' },
      { id: 'code', area: 'code', weight: 10, title: b('Code quality', 'কোডের মান'),
        look: 'Pipeline, no copy-pasted blocks, random seeds set, clear variable names.' },
    ],
    checks: [
      { id: 'generator', rubric: 'method', file: '*.ipynb', test: { all: [r`def make_bills`, r`random_state\s*=\s*42`] },
        label: b('Uses the starter data and the fixed split', 'স্টার্টারের ডেটা আর নির্দিষ্ট ভাগ ব্যবহার করে'),
        hint: b('Paste make_bills() and split with random_state=42.', 'make_bills() পেস্ট করো আর random_state=42 দিয়ে ভাগ করো।') },
      { id: 'baseline', rubric: 'model', file: '*.ipynb', test: { all: [r`112\.5`, r`74\.5`] },
        label: b('Baselines reproduced', 'baseline আবার পাওয়া গেছে'),
        hint: b('Print the MAE of the mean predictor and of LinearRegression on raw columns.', 'mean predictor আর কাঁচা কলামে LinearRegression-এর MAE প্রিন্ট করো।') },
      { id: 'pipeline', rubric: 'code', file: '*.ipynb', test: { re: r`Pipeline\(|make_pipeline\(` },
        label: b('Uses a scikit-learn Pipeline', 'scikit-learn Pipeline ব্যবহার করে'),
        hint: b('Wrap preprocessing and the model in a Pipeline.', 'preprocessing আর মডেল একটা Pipeline-এ রাখো।') },
      { id: 'cv', rubric: 'method', file: '*.ipynb', test: { re: r`cross_val_score|cross_validate|GridSearchCV|RandomizedSearchCV|KFold` },
        label: b('Uses cross-validation', 'cross-validation ব্যবহার করে'),
        hint: b('Tune with 5-fold cross-validation on the training set.', 'training সেটে 5-fold cross-validation দিয়ে টিউন করো।') },
      { id: 'plots', rubric: 'ui', test: { images: 2 },
        label: b('Two plots uploaded', 'দুটো প্লট আপলোড হয়েছে'),
        hint: b('Upload the month/AC plot and the residual plot as PNG.', 'month/AC প্লট আর residual প্লট PNG হিসেবে আপলোড করো।') },
      { id: 'report', rubric: 'explain', file: 'report.md', test: { all: [r`MAE`, r`summer|AC|air`] },
        label: b('Report gives MAE and the main drivers', 'রিপোর্টে MAE আর প্রধান কারণগুলো আছে'),
        hint: b('State the final MAE and explain what drives use.', 'চূড়ান্ত MAE লেখো আর খরচ কীসে বাড়ে তা ব্যাখ্যা করো।') },
    ],
    tools: b('Google Colab (free) or Jupyter with pandas, numpy, scikit-learn and matplotlib.', 'pandas, numpy, scikit-learn আর matplotlib-সহ Google Colab (ফ্রি) বা Jupyter।'),
  },
};

const segments: CourseProject = {
  id: 'ml-customer-segments',
  subject: 'machine-learning',
  level: 'intermediate',
  free: false,
  hours: 10,
  title: b('Customer segments for a supershop', 'একটা সুপারশপের গ্রাহক ভাগ'),
  summary: b(
    'Group supershop customers with k-means: scale the features, choose k with the elbow and silhouette methods, describe each segment as a persona with numbers, and recommend one action per segment.',
    'k-means দিয়ে সুপারশপের গ্রাহকদের ভাগ করো: feature স্কেল করো, elbow আর silhouette পদ্ধতিতে k বাছো, প্রতিটা ভাগকে সংখ্যাসহ একটা persona হিসেবে বর্ণনা করো, আর প্রতিটা ভাগের জন্য একটা পদক্ষেপ সুপারিশ করো।'),
  scenario: {
    from: b('Marketing head, a supershop chain (fictional)', 'মার্কেটিং প্রধান, একটা সুপারশপ চেইন (কাল্পনিক)'),
    text: b(
      'We send the same SMS offer to every member and most ignore it. We have four numbers per member from our loyalty system. Find natural groups we can talk to differently, and tell me in plain words who they are and what to offer each.',
      'আমরা প্রতিটা সদস্যকে একই SMS অফার পাঠাই, আর বেশিরভাগই উপেক্ষা করে। আমাদের লয়্যালটি সিস্টেম থেকে প্রতি সদস্যের চারটা করে সংখ্যা আছে। এমন স্বাভাবিক দল খুঁজে বের করো, যাদের সঙ্গে আলাদাভাবে কথা বলা যায়, আর সহজ ভাষায় বলো তারা কারা আর প্রত্যেককে কী অফার দেব।'),
  },
  topics: [
    { label: b('k-means clustering', 'k-means ক্লাস্টারিং'), track: 'machine-learning', topic: 'ml-kmeans' },
    { label: b('Feature scaling', 'ফিচার স্কেলিং'), track: 'machine-learning', topic: 'ml-feature-scaling' },
    { label: b('Choosing k', 'k বাছাই'), track: 'machine-learning', topic: 'ml-choosing-k' },
    { label: b('PCA', 'PCA (প্রিন্সিপাল কম্পোনেন্ট অ্যানালাইসিস)'), track: 'machine-learning', topic: 'ml-pca' },
  ],
  deliverable: {
    goal: b(
      'Generate the 500 customers with the starter function (seed 7), scale the four features, run k-means for k = 2…7, choose k with evidence (the silhouette peaks at k = 4 with about 0.73), profile each cluster, and write a one-page plan for marketing.',
      'স্টার্টারের ফাংশন দিয়ে ৫০০ গ্রাহক বানাও (seed 7), চারটা feature স্কেল করো, k = ২…৭-এর জন্য k-means চালাও, প্রমাণসহ k বাছো (silhouette সর্বোচ্চ হয় k = ৪-এ, প্রায় ০.৭৩), প্রতিটা ক্লাস্টারের প্রোফাইল বানাও, আর মার্কেটিংয়ের জন্য এক পৃষ্ঠার পরিকল্পনা লেখো।'),
    requirements: [
      b('Use `make_customers()` unchanged. Explore: histograms and a scatter matrix; explain why k-means needs scaling here (basket size is in thousands, online share is 0–1).', '`make_customers()` না বদলে ব্যবহার করো। ঘেঁটে দেখো: হিস্টোগ্রাম আর একটা scatter matrix; ব্যাখ্যা করো এখানে k-means-এর জন্য স্কেলিং কেন লাগে (basket হাজারের ঘরে, online share ০–১)।'),
      b('StandardScaler, then KMeans(n_clusters=k, n_init=10, random_state=42) for k = 2…7. Plot inertia (elbow) and silhouette against k, and justify your k.', 'StandardScaler, তারপর k = ২…৭-এর জন্য KMeans(n_clusters=k, n_init=10, random_state=42)। k-এর বিপরীতে inertia (elbow) আর silhouette প্লট করো, আর তোমার k-এর যুক্তি দাও।'),
      b('Profile table: size and mean of each feature per cluster in the original units. Give each cluster a name and a two-line persona that follows from the numbers.', 'প্রোফাইল টেবিল: প্রতিটা ক্লাস্টারের আকার আর প্রতিটা feature-এর গড়, আসল এককে। প্রতিটা ক্লাস্টারের একটা নাম আর সংখ্যা থেকে আসা দুই লাইনের persona দাও।'),
      b('A 2-D picture: PCA to two components, points coloured by cluster with centroids marked, and how much variance the two components explain.', 'একটা দ্বিমাত্রিক ছবি: PCA দিয়ে দুটো component, ক্লাস্টার অনুযায়ী রঙিন বিন্দু আর centroid চিহ্নিত, আর দুটো component কতটা variance ব্যাখ্যা করে।'),
      b('Stability: rerun with 5 different random_state values and report how often customers keep the same cluster (adjusted Rand index).', 'স্থিতিশীলতা: ৫টা আলাদা random_state দিয়ে আবার চালাও, আর গ্রাহকরা কত ঘন ঘন একই ক্লাস্টারে থাকে জানাও (adjusted Rand index)।'),
      b('plan.md for marketing: one recommended action per segment with the reason, and how to measure whether it worked.', 'মার্কেটিংয়ের জন্য plan.md: প্রতিটা ভাগের জন্য কারণসহ একটা সুপারিশ, আর সেটা কাজ করল কি না কীভাবে মাপবে।'),
    ],
    examples: [
      { title: b('Silhouette and profile you should get (k = 4)', 'যে silhouette আর প্রোফাইল পাওয়া উচিত (k = ৪)'), text: `k  inertia  silhouette
2  1134     0.475
3  610      0.599
4  166      0.734
5  149      0.656
6  132      0.575
7  120      0.448

size  visits/month  basket (৳)  online share  days since last
100   1.8           3443        0.2           19.8
160   11.6          605         0.1           4.3
140   5.9           1518        0.8           7.9
100   2.6           890         0.5           75.4
(cluster numbers may be in a different order)` },
    ],
    starter: [
      { name: 'make_customers.py', lang: 'python', note: b('Copy into your notebook unchanged.', 'না বদলে তোমার notebook-এ কপি করো।'), code: `import numpy as np
import pandas as pd


def make_customers(n=500, seed=7):
    rng = np.random.default_rng(seed)
    centers = {'visits': [2, 12, 6, 3], 'basket': [3500, 600, 1500, 900],
               'online': [0.2, 0.1, 0.8, 0.5], 'recency': [20, 3, 7, 75]}
    sizes = [100, 160, 140, 100]
    rows = []
    for k, s in enumerate(sizes):
        rows.append(pd.DataFrame({
            'monthly_visits': np.clip(rng.normal(centers['visits'][k], 1.5, s), 0, None).round(1),
            'avg_basket_tk': np.clip(rng.normal(centers['basket'][k], centers['basket'][k] * 0.18, s), 50, None).round(0),
            'online_share': np.clip(rng.normal(centers['online'][k], 0.08, s), 0, 1).round(2),
            'days_since_last': np.clip(rng.normal(centers['recency'][k], 6 if k < 3 else 15, s), 0, None).round(0)}))
    d = pd.concat(rows).sample(frac=1, random_state=seed).reset_index(drop=True)
    d.insert(0, 'customer_id', [f'C{i:04d}' for i in range(1, len(d) + 1)])
    return d
` },
    ],
    files: [
      { name: '*.ipynb', required: true, what: b('The notebook with outputs.', 'আউটপুটসহ notebook।') },
      { name: 'plan.md', required: true, what: b('Personas and one action per segment for marketing.', 'মার্কেটিংয়ের জন্য persona আর প্রতিটা ভাগের একটা পদক্ষেপ।') },
      { name: '*.png', required: true, what: b('Elbow + silhouette chart and the PCA scatter.', 'elbow + silhouette চার্ট আর PCA scatter।') },
    ],
    ui: [
      b('The PCA scatter uses distinct markers as well as colours, a legend with segment names, and marked centroids.', 'PCA scatter-এ রঙের সঙ্গে আলাদা মার্কারও থাকে, ভাগের নামসহ লেজেন্ড, আর চিহ্নিত centroid।'),
      b('Profile tables show original units (৳, days), not scaled values.', 'প্রোফাইল টেবিলে স্কেল করা মান না, আসল একক (৳, দিন) দেখায়।'),
      b('plan.md is understandable without any ML knowledge.', 'plan.md কোনো ML জ্ঞান ছাড়াই বোঝা যায়।'),
    ],
    selfTest: [
      b('Reproduce the silhouette table above.', 'ওপরের silhouette টেবিল আবার বের করো।'),
      b('Run k-means without scaling and explain how the clusters change.', 'স্কেলিং ছাড়া k-means চালিয়ে ক্লাস্টার কীভাবে বদলায় তা ব্যাখ্যা করো।'),
      b('Check every persona claim against the profile numbers.', 'persona-র প্রতিটা দাবি প্রোফাইলের সংখ্যার সঙ্গে মিলিয়ে দেখো।'),
    ],
    stretch: [
      b('Compare with DBSCAN or a Gaussian mixture and discuss differences.', 'DBSCAN বা Gaussian mixture-এর সঙ্গে তুলনা করে পার্থক্য আলোচনা করো।'),
      b('Assign 10 new customers to segments with the fitted pipeline.', 'ফিট করা pipeline দিয়ে ১০ জন নতুন গ্রাহককে ভাগে বসাও।'),
    ],
    rubric: [
      { id: 'clustering', area: 'result', weight: 30, title: b('Clustering done right', 'ঠিকঠাক ক্লাস্টারিং'),
        look: 'Scaling before k-means, k = 2..7 evaluated, silhouette table matches (peak 0.734 at k=4), justified k, profile in original units matches the example sizes and means.' },
      { id: 'insight', area: 'docs', weight: 25, title: b('Personas and plan', 'Persona আর পরিকল্পনা'),
        look: 'Personas follow from numbers (VIP big baskets, frequent small-basket regulars, online-first, lapsed customers), concrete action and success metric per segment.' },
      { id: 'validation', area: 'result', weight: 15, title: b('Stability and PCA', 'স্থিতিশীলতা আর PCA'),
        look: 'Adjusted Rand index across seeds reported and interpreted, PCA variance explained stated.' },
      { id: 'ui', area: 'ui', weight: 20, title: b('Visual communication', 'ছবিতে বোঝানো'),
        look: 'Elbow/silhouette chart and PCA scatter readable (labels, legend, markers, centroids), tables in real units, notebook structured; judge PNGs if visible.' },
      { id: 'code', area: 'code', weight: 10, title: b('Code quality', 'কোডের মান'),
        look: 'Pipeline or clear steps, loops instead of copy-paste, seeds set.' },
    ],
    checks: [
      { id: 'generator', rubric: 'clustering', file: '*.ipynb', test: { re: r`def make_customers` },
        label: b('Uses the starter data', 'স্টার্টারের ডেটা ব্যবহার করে'),
        hint: b('Paste make_customers() unchanged.', 'make_customers() না বদলে পেস্ট করো।') },
      { id: 'scaling', rubric: 'clustering', file: '*.ipynb', test: { re: r`StandardScaler|MinMaxScaler|RobustScaler` },
        label: b('Features are scaled', 'feature স্কেল করা হয়েছে'),
        hint: b('Scale with StandardScaler before KMeans.', 'KMeans-এর আগে StandardScaler দিয়ে স্কেল করো।') },
      { id: 'silhouette', rubric: 'clustering', file: '*.ipynb', test: { all: [r`silhouette_score`, r`0\.73`] },
        label: b('Silhouette computed (peak about 0.73)', 'silhouette হিসাব করা হয়েছে (সর্বোচ্চ প্রায় ০.৭৩)'),
        hint: b('Compute silhouette_score for k = 2..7 on the scaled data.', 'স্কেল করা ডেটায় k = ২..৭-এর জন্য silhouette_score হিসাব করো।') },
      { id: 'pca', rubric: 'validation', file: '*.ipynb', test: { all: [r`PCA\(`, r`explained_variance_ratio_`] },
        label: b('PCA with explained variance', 'explained variance-সহ PCA'),
        hint: b('Fit PCA(n_components=2) and report explained_variance_ratio_.', 'PCA(n_components=2) ফিট করে explained_variance_ratio_ জানাও।') },
      { id: 'ari', rubric: 'validation', file: '*.ipynb', test: { re: r`adjusted_rand_score` },
        label: b('Stability measured with adjusted Rand index', 'adjusted Rand index দিয়ে স্থিতিশীলতা মাপা হয়েছে'),
        hint: b('Compare labelings across seeds with adjusted_rand_score.', 'adjusted_rand_score দিয়ে বিভিন্ন seed-এর লেবেল তুলনা করো।') },
      { id: 'plots', rubric: 'ui', test: { images: 2 },
        label: b('Two charts uploaded', 'দুটো চার্ট আপলোড হয়েছে'),
        hint: b('Upload the elbow/silhouette chart and the PCA scatter.', 'elbow/silhouette চার্ট আর PCA scatter আপলোড করো।') },
    ],
    tools: b('Google Colab or Jupyter with pandas, scikit-learn, matplotlib (seaborn optional).', 'pandas, scikit-learn, matplotlib-সহ Google Colab বা Jupyter (seaborn ঐচ্ছিক)।'),
  },
};

const loans: CourseProject = {
  id: 'ml-loan-default',
  subject: 'machine-learning',
  level: 'advanced',
  free: false,
  hours: 14,
  title: b('Microfinance loan default: costs, thresholds and fairness', 'ক্ষুদ্রঋণ খেলাপি: খরচ, থ্রেশহোল্ড আর ন্যায্যতা'),
  summary: b(
    'Predict loan default when only 7% of borrowers default: build leak-free pipelines, compare models with the right metrics, pick a decision threshold that minimises real cost, check fairness between urban and rural borrowers, and write a model card.',
    'যখন মাত্র ৭% ঋণগ্রহীতা খেলাপি হন, তখন ঋণ খেলাপির পূর্বাভাস দাও: leak ছাড়া pipeline বানাও, ঠিক মেট্রিক দিয়ে মডেল তুলনা করো, আসল খরচ সবচেয়ে কম করে এমন সিদ্ধান্তের থ্রেশহোল্ড বাছো, শহর আর গ্রামের ঋণগ্রহীতাদের মধ্যে ন্যায্যতা যাচাই করো, আর একটা model card লেখো।'),
  scenario: {
    from: b('Risk manager, a microfinance institution (fictional)', 'রিস্ক ম্যানেজার, একটা ক্ষুদ্রঋণ প্রতিষ্ঠান (কাল্পনিক)'),
    text: b(
      'A missed default costs us about ten times as much as an unnecessary follow-up visit by a field officer. Our last model was “93% accurate” and caught almost nobody. I want a model tuned to our real costs, and I need to know it does not treat rural borrowers unfairly before the board approves it.',
      'একটা খেলাপি ধরতে না পারলে আমাদের খরচ হয় একজন মাঠকর্মীর অপ্রয়োজনীয় ফলো-আপ ভিজিটের প্রায় দশ গুণ। আমাদের আগের মডেল ছিল “৯৩% নির্ভুল”, আর প্রায় কাউকেই ধরতে পারেনি। আমি আমাদের আসল খরচ অনুযায়ী টিউন করা একটা মডেল চাই, আর বোর্ড অনুমোদনের আগে জানতে চাই এটা গ্রামের ঋণগ্রহীতাদের সঙ্গে অন্যায্য আচরণ করে না।'),
  },
  topics: [
    { label: b('Logistic regression', 'লজিস্টিক রিগ্রেশন'), track: 'machine-learning', topic: 'ml-logistic-regression' },
    { label: b('Precision and recall', 'Precision আর recall'), track: 'machine-learning', topic: 'ml-precision-recall' },
    { label: b('Confusion matrix', 'কনফিউশন ম্যাট্রিক্স'), track: 'machine-learning', topic: 'ml-confusion-matrix' },
    { label: b('Cross-validation', 'ক্রস-ভ্যালিডেশন'), track: 'machine-learning', topic: 'ml-cross-validation' },
    { label: b('Random forests and gradient boosting', 'Random forest আর gradient boosting'), track: 'machine-learning', topic: 'ml-gradient-boosting' },
    { label: b('Ethics and bias in ML', 'ML-এ নৈতিকতা আর পক্ষপাত'), track: 'machine-learning', topic: 'ml-responsible-ai' },
  ],
  deliverable: {
    goal: b(
      'Using the starter generator (3,000 loans, seed 11) and a stratified 75/25 split (random_state=42), build pipelines, compare at least three models by PR-AUC with cross-validation, choose a threshold on validation data that minimises cost = 10 × missed defaults + 1 × false alarms, report the final cost on the test set (baseline at threshold 0.5: 480), and check fairness by area.',
      'স্টার্টারের generator (৩,০০০ ঋণ, seed 11) আর stratified ৭৫/২৫ ভাগ (random_state=42) ব্যবহার করে pipeline বানাও, cross-validation দিয়ে PR-AUC ধরে অন্তত তিনটা মডেল তুলনা করো, validation ডেটায় এমন থ্রেশহোল্ড বাছো যা খরচ = ১০ × ধরতে না পারা খেলাপি + ১ × ভুল সতর্কতা সবচেয়ে কম করে, test সেটে চূড়ান্ত খরচ জানাও (থ্রেশহোল্ড ০.৫-এ baseline: ৪৮০), আর এলাকা অনুযায়ী ন্যায্যতা যাচাই করো।'),
    requirements: [
      b('Use `make_loans()` unchanged. Split with `train_test_split(X, y, test_size=0.25, random_state=42, stratify=y)`. Show why accuracy misleads: predicting “no default” for everyone scores 93.1%.', '`make_loans()` না বদলে ব্যবহার করো। `train_test_split(X, y, test_size=0.25, random_state=42, stratify=y)` দিয়ে ভাগ করো। দেখাও accuracy কেন বিভ্রান্ত করে: সবার জন্য “খেলাপি না” বললেও ৯৩.১% আসে।'),
      b('Preprocessing in a ColumnTransformer (one-hot for area and occupation, scaling for numbers) inside the Pipeline, so cross-validation never leaks. Engineer at least one sensible feature (e.g. monthly instalment ÷ income).', 'Pipeline-এর ভেতরে একটা ColumnTransformer-এ preprocessing (area আর occupation-এর জন্য one-hot, সংখ্যার জন্য স্কেলিং), যাতে cross-validation-এ কখনো leak না হয়। অন্তত একটা যুক্তিসঙ্গত feature বানাও (যেমন মাসিক কিস্তি ÷ আয়)।'),
      b('Compare logistic regression (with and without class_weight="balanced"), a random forest and gradient boosting with 5-fold stratified CV on the training set: PR-AUC, ROC-AUC and recall at 10% false-alarm rate.', 'training সেটে 5-fold stratified CV দিয়ে logistic regression (class_weight="balanced"-সহ আর ছাড়া), একটা random forest আর gradient boosting তুলনা করো: PR-AUC, ROC-AUC আর ১০% ভুল-সতর্কতার হারে recall।'),
      b('Threshold: from out-of-fold predictions on the training set, plot cost against threshold and pick the minimum. Then apply that threshold once to the test set and report the confusion matrix and cost. Target: test cost below 400.', 'থ্রেশহোল্ড: training সেটের out-of-fold prediction থেকে থ্রেশহোল্ডের বিপরীতে খরচ প্লট করে সর্বনিম্নটা বাছো। তারপর সেই থ্রেশহোল্ড test সেটে একবার প্রয়োগ করে confusion matrix আর খরচ জানাও। লক্ষ্য: test খরচ ৪০০-এর নিচে।'),
      b('Fairness: for urban and rural borrowers, report default rate, recall and false-alarm rate at your threshold. Discuss whether differences come from the data or the model and what the institution should do.', 'ন্যায্যতা: শহর আর গ্রামের ঋণগ্রহীতাদের জন্য তোমার থ্রেশহোল্ডে খেলাপির হার, recall আর ভুল-সতর্কতার হার জানাও। পার্থক্যগুলো ডেটা থেকে আসছে নাকি মডেল থেকে, আর প্রতিষ্ঠানের কী করা উচিত, তা আলোচনা করো।'),
      b('model_card.md: intended use, data, metrics with the threshold, fairness results, limitations (synthetic data, no time dimension) and who should review decisions.', 'model_card.md: উদ্দিষ্ট ব্যবহার, ডেটা, থ্রেশহোল্ডসহ মেট্রিক, ন্যায্যতার ফলাফল, সীমাবদ্ধতা (কৃত্রিম ডেটা, সময়ের মাত্রা নেই) আর কারা সিদ্ধান্ত পর্যালোচনা করবেন।'),
    ],
    examples: [
      { title: b('Reference numbers (logistic regression, plain features)', 'রেফারেন্স সংখ্যা (logistic regression, সাধারণ feature)'), text: `loans: 3000   default rate: 0.070   urban 0.066   rural 0.077
test set: 750 loans, 52 defaults   all-"no default" accuracy: 0.931

threshold  recall  precision  missed  false alarms  cost
0.50       0.08    1.00       48      0             480
0.30       0.17    0.50       43      9             439
0.20       0.38    0.38       32      33            353
0.15       0.46    0.26       28      70            350
0.10       0.54    0.16       24      145           385
(choose your threshold on training folds, not from this table)` },
    ],
    starter: [
      { name: 'make_loans.py', lang: 'python', note: b('Copy into your notebook unchanged.', 'না বদলে তোমার notebook-এ কপি করো।'), code: `import numpy as np
import pandas as pd


def make_loans(n=3000, seed=11):
    rng = np.random.default_rng(seed)
    income = rng.lognormal(10.3, 0.5, n).round(-2)
    loan = (income * rng.uniform(0.5, 4, n)).round(-3)
    tenure = rng.choice([6, 12, 18, 24, 36], n)
    age = rng.integers(21, 60, n)
    area = rng.choice(['urban', 'rural'], n, p=[0.65, 0.35])
    prev_late = rng.poisson(0.6, n)
    business = rng.choice(['salaried', 'small_business', 'farming'], n, p=[0.5, 0.35, 0.15])
    z = (-4.3 + 0.55 * np.log(loan / income * 12 / tenure + 0.1) * 2 + 0.7 * prev_late
         - 0.02 * (age - 35) + 0.4 * (business == 'farming') + 0.2 * (area == 'rural')
         + rng.normal(0, 0.6, n))
    default = (rng.random(n) < 1 / (1 + np.exp(-z))).astype(int)
    return pd.DataFrame({'monthly_income_tk': income, 'loan_amount_tk': loan, 'tenure_months': tenure,
                         'age': age, 'area': area, 'previous_late_payments': prev_late,
                         'occupation': business, 'defaulted': default})
` },
    ],
    files: [
      { name: '*.ipynb', required: true, what: b('The notebook with outputs.', 'আউটপুটসহ notebook।') },
      { name: 'model_card.md', required: true, what: b('The model card.', 'মডেল কার্ড।') },
      { name: '*.png', required: true, what: b('Precision–recall curves for the models and the cost-against-threshold plot.', 'মডেলগুলোর precision–recall curve আর থ্রেশহোল্ডের বিপরীতে খরচের প্লট।') },
    ],
    ui: [
      b('The cost plot marks the chosen threshold and its cost, with axis labels and a short caption.', 'খরচের প্লটে বাছাই করা থ্রেশহোল্ড আর তার খরচ চিহ্নিত, অক্ষের নাম আর ছোট একটা ক্যাপশনসহ।'),
      b('Model comparison is one tidy table (mean ± std across folds), not scattered prints.', 'মডেল তুলনা একটা গোছানো টেবিল (fold-জুড়ে গড় ± std), ছড়ানো প্রিন্ট না।'),
      b('The model card is written for board members: short sections, numbers with meaning, no code.', 'model card বোর্ড সদস্যদের জন্য লেখা: ছোট অংশ, অর্থসহ সংখ্যা, কোনো কোড না।'),
    ],
    selfTest: [
      b('Reproduce the 0.5-threshold row of the reference table with plain logistic regression.', 'সাধারণ logistic regression দিয়ে রেফারেন্স টেবিলের ০.৫ থ্রেশহোল্ডের সারি আবার বের করো।'),
      b('Confirm the threshold was chosen without the test set.', 'নিশ্চিত হও থ্রেশহোল্ড test সেট ছাড়াই বাছা হয়েছে।'),
      b('Check the scaler and encoder are fitted only inside the pipeline.', 'দেখো scaler আর encoder শুধু pipeline-এর ভেতরেই fit হয়েছে।'),
    ],
    stretch: [
      b('Probability calibration (CalibratedClassifierCV) and a reliability plot.', 'Probability calibration (CalibratedClassifierCV) আর একটা reliability প্লট।'),
      b('SHAP or permutation importance to explain individual decisions.', 'একক সিদ্ধান্ত ব্যাখ্যা করতে SHAP বা permutation importance।'),
    ],
    rubric: [
      { id: 'method', area: 'result', weight: 25, title: b('Leak-free method', 'leak ছাড়া পদ্ধতি'),
        look: 'Stratified split as given, ColumnTransformer inside Pipeline, CV on training only, threshold from out-of-fold predictions, test used once; accuracy trap explained (0.931).' },
      { id: 'models', area: 'result', weight: 20, title: b('Model comparison', 'মডেল তুলনা'),
        look: 'Four configurations compared with PR-AUC/ROC-AUC/recall at fixed FPR, mean ± std, sensible winner, engineered instalment-to-income feature.' },
      { id: 'cost', area: 'result', weight: 20, title: b('Cost-based threshold', 'খরচ-ভিত্তিক থ্রেশহোল্ড'),
        look: 'Cost curve with chosen threshold, final test confusion matrix and cost below 400 (baseline 480), interpretation in money/visits terms.' },
      { id: 'fairness', area: 'docs', weight: 15, title: b('Fairness and model card', 'ন্যায্যতা আর model card'),
        look: 'Per-area default rate, recall and false-alarm rate; thoughtful discussion; model card complete with limitations and human review.' },
      { id: 'ui', area: 'ui', weight: 10, title: b('Charts and presentation', 'চার্ট আর উপস্থাপন'),
        look: 'PR curves and cost plot labelled with the threshold marked, tidy comparison table, board-friendly card; judge PNGs if visible.' },
      { id: 'code', area: 'code', weight: 10, title: b('Code quality', 'কোডের মান'),
        look: 'Reusable evaluation function, seeds fixed, no copy-paste per model.' },
    ],
    checks: [
      { id: 'generator', rubric: 'method', file: '*.ipynb', test: { all: [r`def make_loans`, r`stratify\s*=\s*y`] },
        label: b('Starter data with a stratified split', 'stratified ভাগসহ স্টার্টারের ডেটা'),
        hint: b('Paste make_loans() and split with stratify=y, random_state=42.', 'make_loans() পেস্ট করো আর stratify=y, random_state=42 দিয়ে ভাগ করো।') },
      { id: 'columntransformer', rubric: 'method', file: '*.ipynb', test: { all: [r`ColumnTransformer|make_column_transformer`, r`Pipeline\(|make_pipeline\(`] },
        label: b('ColumnTransformer inside a Pipeline', 'Pipeline-এর ভেতরে ColumnTransformer'),
        hint: b('Put encoding and scaling in a ColumnTransformer inside the Pipeline.', 'encoding আর scaling একটা ColumnTransformer-এ রেখে Pipeline-এর ভেতরে দাও।') },
      { id: 'prauc', rubric: 'models', file: '*.ipynb', test: { re: r`average_precision|precision_recall_curve|PrecisionRecallDisplay` },
        label: b('PR-AUC used to compare models', 'মডেল তুলনায় PR-AUC ব্যবহার'),
        hint: b('Score models with average_precision (PR-AUC).', 'average_precision (PR-AUC) দিয়ে মডেলের স্কোর দাও।') },
      { id: 'oof', rubric: 'cost', file: '*.ipynb', test: { re: r`cross_val_predict` },
        label: b('Threshold chosen from out-of-fold predictions', 'out-of-fold prediction থেকে থ্রেশহোল্ড বাছা'),
        hint: b('Use cross_val_predict(…, method="predict_proba") on the training set.', 'training সেটে cross_val_predict(…, method="predict_proba") ব্যবহার করো।') },
      { id: 'card', rubric: 'fairness', file: 'model_card.md', test: { all: [r`rural`, r`urban`, r`limitation`] },
        label: b('Model card covers fairness and limitations', 'model card-এ ন্যায্যতা আর সীমাবদ্ধতা আছে'),
        hint: b('Report urban vs rural results and a Limitations section.', 'শহর বনাম গ্রামের ফলাফল আর একটা Limitations অংশ দাও।') },
      { id: 'plots', rubric: 'ui', test: { images: 2 },
        label: b('Two charts uploaded', 'দুটো চার্ট আপলোড হয়েছে'),
        hint: b('Upload the PR curves and the cost plot.', 'PR curve আর খরচের প্লট আপলোড করো।') },
    ],
    tools: b('Google Colab or Jupyter with pandas, scikit-learn and matplotlib.', 'pandas, scikit-learn আর matplotlib-সহ Google Colab বা Jupyter।'),
  },
};

export const MACHINE_LEARNING: CourseProject[] = [bills, segments, loans];
