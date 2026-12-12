// k6 load test: learners browsing tutorials, searching and asking questions.
//
// Run ONLY against a local server or a staging copy, never production:
//   TRUSTED_PROXY_HOPS=1 PORT=8787 node src/server/index.ts      # AI keys unset: no model calls, no cost
//   K6_NO_USAGE_REPORT=true k6 run -e BASE=http://127.0.0.1:8787 loadtest/k6-learners.js
//
// Each virtual user sends its own X-Forwarded-For address (with TRUSTED_PROXY_HOPS=1) so the
// per-IP limits behave as they would for many real learners on different networks.
// With AI keys set, every Ask is a real model call: do not run it like that without a spend cap.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

const BASE = __ENV.BASE || 'http://127.0.0.1:8787';
const askLatency = new Trend('ask_latency', true);
const limited = new Rate('rate_limited');

const QUESTIONS = [
  ['What is the difference between precision and recall?', 'en'],
  ['How does gradient descent choose how big each step is?', 'en'],
  ['What is a pointer in C?', 'en'],
  ['স্ট্যাক আর কিউ এর পার্থক্য কী?', 'bn'],
  ['নরমালাইজেশন কেন দরকার?', 'bn'],
  ['What is a deadlock?', 'en'],
];
const TOPICS = [['machine-learning', 'ml-precision-recall'], ['data-structures', 'ds-stack-array'], ['c', 'c-stack']];

export const options = {
  scenarios: {
    learners: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [{ duration: '30s', target: Number(__ENV.VUS || 50) }, { duration: __ENV.HOLD || '1m', target: Number(__ENV.VUS || 50) }, { duration: '15s', target: 0 }],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{kind:page}': ['p(95)<500'],
    'http_req_duration{kind:api}': ['p(95)<800'],
    ask_latency: ['p(95)<1500'],
  },
};

export default function () {
  const ip = `10.${(__VU >> 8) & 255}.${__VU & 255}.${(__ITER % 250) + 1}`;
  const h = { headers: { 'x-forwarded-for': ip, 'x-device': `k6-${__VU}`, 'content-type': 'application/json' } };
  const tag = (kind) => ({ ...h, tags: { kind } });

  check(http.get(`${BASE}/`, tag('page')), { 'home 200': (r) => r.status === 200 });
  const [track, topic] = TOPICS[__ITER % TOPICS.length];
  check(http.get(`${BASE}/api/learn/${track}/${topic}?lang=en`, tag('api')), { 'topic ok': (r) => r.status === 200 });
  sleep(1);
  check(http.get(`${BASE}/api/search?q=${encodeURIComponent('binary search tree')}`, tag('api')), { 'search 200': (r) => r.status === 200 });
  sleep(1);
  const [question, lang] = QUESTIONS[(__VU + __ITER) % QUESTIONS.length];
  const r = http.post(`${BASE}/api/ask`, JSON.stringify({ question, lang, page: { kind: 'general', path: '/' } }), tag('ask'));
  limited.add(r.status === 429);
  askLatency.add(r.timings.duration);
  check(r, { 'ask answered or limited': (x) => x.status === 200 || x.status === 429 });
  sleep(2);
}
