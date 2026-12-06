// Security hardening: staff-only editing routes, admin-only demo seeding,
// request limits, security headers, AI allowances that survive restarts and
// cleared cookies, and simplified sections that follow lesson edits.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { MemoryStore } from '../src/store/store.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { WatchService } from '../src/app/watch.ts';
import { AdminService } from '../src/app/admin.ts';
import { VideoExtrasService } from '../src/app/video-extras.ts';
import { createApp, RateLimiter, clientIp } from '../src/server/app.ts';
import { AiBudget } from '../src/ai/budget.ts';
import { AiGateway, type Provider } from '../src/ai/gateway.ts';
import { ReadingService } from '../src/reading/service.ts';
import { LiveSearch } from '../src/library/live.ts';
import { TutorialStyleService } from '../src/app/tutorial-style.ts';

const root = join(import.meta.dirname, '..');
const tutorials = new TutorialService(new MemoryStore(), join(root, 'content-kit'));

async function server(config: Record<string, unknown> = {}) {
  const store = new MemoryStore();
  const watch = new WatchService(store);
  const admin = new AdminService(store, tutorials, watch, { adminEmails: ['boss@example.com'], youtubeKey: null, timers: false });
  await admin.init();
  await admin.setRole('boss@example.com', 'teacher@uni.edu.bd', 'instructor');
  const people: Record<string, string> = { boss: 'boss@example.com', boss2: 'boss@example.com', teach: 'teacher@uni.edu.bd', stu: 'rafi@gmail.com' };
  const auth = { mode: 'hybrid', async identify(req: any) {
    const who = String(req.headers.authorization ?? '').slice(7);
    return people[who] ? { learnerId: `id-${who}`, email: people[who], signedIn: true, aal: who === 'boss2' ? 'aal2' : 'aal1' } : { learnerId: 'anon', email: null, signedIn: false };
  } };
  const app = createApp({ store, tutorials, watch, admin, extras: new VideoExtrasService(store), auth, publicDir: join(root, 'web'),
    config: { supabaseUrl: null, supabaseAnonKey: null, aiDescription: 'off', liveSearch: false, storeKind: 'memory', instructorKey: null, editLocked: true, allowSeed: true, siteUrl: 'https://loopnlogic.com', ...config } } as any);
  await new Promise<void>((r) => app.listen(0, '127.0.0.1', () => r()));
  const base = `http://127.0.0.1:${(app.address() as { port: number }).port}`;
  const call = (method: string, path: string, who?: string, body?: unknown, headers: Record<string, string> = {}) =>
    fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(who ? { authorization: `Bearer ${who}` } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  return { app, call };
}

test('editing routes need a signed-in instructor or admin (or the server key); visitors are refused', async () => {
  const { app, call } = await server();
  try {
    const save = { notes: 'hijack', materials: [{ title: 'x', url: 'https://example.com' }] };
    assert.equal((await call('POST', '/api/videos/F8OWdzcf6go/extras', undefined, save)).status, 403, 'anonymous cannot edit video materials');
    assert.equal((await call('POST', '/api/videos/F8OWdzcf6go/extras', 'stu', save)).status, 403, 'a signed-in student cannot either');
    assert.equal((await call('GET', '/api/instructor/video-extras')).status, 403);
    assert.equal((await call('GET', '/api/instructor/overview')).status, 403);
    assert.equal((await call('POST', '/api/videos/F8OWdzcf6go/extras', 'teach', { notes: 'Lecture notes' })).status, 200, 'instructors can edit');
    assert.equal((await call('GET', '/api/instructor/video-extras', 'boss')).status, 200);
    // demo seeding: admins only
    assert.notEqual((await call('POST', '/api/instructor/seed-demo')).status, 200);
    assert.equal((await call('POST', '/api/instructor/seed-demo', 'teach')).status, 403, 'instructors cannot seed');
    const cfg = await (await call('GET', '/api/config')).json();
    assert.equal(cfg.editing, 'locked');
  } finally { app.close(); }

  const keyed = await server({ instructorKey: 'long-random-key-123' });
  try {
    assert.equal((await keyed.call('GET', '/api/instructor/video-extras', undefined, undefined, { 'x-instructor-key': 'wrong' })).status, 403);
    assert.equal((await keyed.call('GET', '/api/instructor/video-extras', undefined, undefined, { 'x-instructor-key': 'long-random-key-123' })).status, 200);
  } finally { keyed.app.close(); }
});

test('request limits: coupon guessing is cut off per IP, and security headers are set', async () => {
  const { app, call } = await server();
  try {
    const statuses: number[] = [];
    for (let i = 0; i < 22; i++) statuses.push((await call('POST', '/api/coupons/check', undefined, { code: `GUESS${i}` }, { 'x-forwarded-for': `spoof-${i}, 203.0.113.7` })).status);
    assert.equal(statuses.filter((s) => s === 429).length, 2, 'the 21st and 22nd attempts are refused');
    assert.notEqual((await call('POST', '/api/coupons/check', undefined, { code: 'X' }, { 'x-forwarded-for': '203.0.113.8' })).status, 429, 'another IP is not affected');
    const page = await call('GET', '/privacy.html');
    assert.equal(page.headers.get('x-frame-options'), 'DENY');
    assert.match(page.headers.get('strict-transport-security') ?? '', /max-age=/);
    assert.match(page.headers.get('content-security-policy') ?? '', /script-src 'self'/);
    assert.match(page.headers.get('permissions-policy') ?? '', /camera=\(\)/);
    const csp = page.headers.get('content-security-policy') ?? '';
    assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/, 'no inline scripts or style attributes');
    assert.match(csp, /object-src 'none'/);
    assert.match(csp, /upgrade-insecure-requests/);
    const adminPage = await call('GET', '/avada-kedavra');
    assert.match(adminPage.headers.get('x-robots-tag') ?? '', /noindex/);
    assert.equal(adminPage.headers.get('cache-control'), 'no-store');
  } finally { app.close(); }
  const rl = new RateLimiter(() => 0);
  assert.equal(rl.take('k', 1, 1000), true);
  assert.equal(rl.take('k', 1, 1000), false);
  // Only the address added by our own proxy counts: a visitor can put anything before it.
  const req = (headers: Record<string, string>) => ({ headers, socket: { remoteAddress: '10.0.0.9' } }) as any;
  assert.equal(clientIp(req({ 'x-forwarded-for': 'fake-1, 198.51.100.4' })), '198.51.100.4', 'Render: rightmost entry');
  assert.equal(clientIp(req({ 'x-forwarded-for': 'fake-1, 203.0.113.7, 10.0.0.1' }), { hops: 2 }), '203.0.113.7', 'two proxies');
  assert.equal(clientIp(req({ 'x-forwarded-for': 'fake-1, 198.51.100.4' }), { hops: 0 }), '10.0.0.9', 'no proxy: socket address');
  assert.equal(clientIp(req({ 'cf-connecting-ip': '1.2.3.4', 'x-forwarded-for': '198.51.100.4' })), '198.51.100.4', 'cf-connecting-ip is ignored unless Cloudflare is trusted');
  assert.equal(clientIp(req({ 'cf-connecting-ip': '1.2.3.4', 'x-forwarded-for': '198.51.100.4' }), { trustCloudflare: true }), '1.2.3.4');
  assert.equal(clientIp(req({})), '10.0.0.9');
});

test('AI allowance survives a restart, and guests clearing cookies still share one allowance per network', async () => {
  const store = new MemoryStore();
  const a = new AiBudget(store, { perLearner: 2, perGuestIp: 3, globalDaily: 100 });
  const guest = (id: string) => [id, { ip: '203.0.113.9', signedIn: false }] as const;
  await a.spend(...guest('g1'));
  await a.spend(...guest('g1'));
  assert.equal(await a.blocked(...guest('g1')), 'learner');
  await a.spend(...guest('g2')); // cleared cookies → a new guest id, same network
  assert.equal(await a.blocked(...guest('g3')), 'guest_network', 'a fresh guest id on the same network is still limited');
  assert.equal(await a.blocked('student-1', { ip: '203.0.113.9', signedIn: true }), null, 'signed-in students have their own allowance');
  await a.flush();
  const b = new AiBudget(store, { perLearner: 2, perGuestIp: 3, globalDaily: 100 }); // after a restart
  assert.equal(await b.blocked(...guest('g1')), 'learner');
  assert.equal(await b.left(...guest('g4')), 0);
});

test('site-wide AI cap: past it, the gateway makes no model calls and learners get reviewed text', async () => {
  const store = new MemoryStore();
  const budget = new AiBudget(store, { perLearner: 10, globalDaily: 1 });
  let calls = 0;
  const provider = { name: 'fake', model: 'f', async call(req: any) { calls++; return { text: JSON.stringify({ explanation: 'ok', citations: [], insufficient_evidence: false }), provider: 'fake', model: 'f', inputTokens: 1, outputTokens: 1 }; } } as unknown as Provider;
  const gateway = new AiGateway([provider], { retryDelayMs: 1 });
  gateway.setBudget(budget);
  assert.ok(await gateway.generate({ purpose: 't', system: '', user: 'u', maxOutputTokens: 10 }));
  assert.equal(await gateway.generate({ purpose: 't', system: '', user: 'u', maxOutputTokens: 10 }), null);
  assert.equal(calls, 1);
  assert.deepEqual((await budget.today()).calls, 1);
});

test('a simplified section is written again when the lesson text changes', async () => {
  const store = new MemoryStore();
  let text = 'A pointer stores the address of another variable in memory.';
  const fakeTutorials = { sectionText: () => ({ title: 'Pointers', text, textEn: text, sourceLang: 'en', topicTitle: 'Pointers' }) } as any;
  let calls = 0;
  const provider = { name: 'fake', model: 'f', async call(req: any) {
    calls++;
    const id = /"id":"([^"]+)"/.exec(req.user)![1];
    return { text: JSON.stringify({ explanation: `Simple version number ${calls === 1 ? 'one' : 'two'} of this part of the lesson.`, citations: [id], insufficient_evidence: false }), provider: 'fake', model: 'f', inputTokens: 1, outputTokens: 1 };
  } } as unknown as Provider;
  const gateway = new AiGateway([provider], { retryDelayMs: 1 });
  const reading = new ReadingService(store, gateway, new LiveSearch({ apiKey: null }));
  const style = new TutorialStyleService(store, gateway, reading, fakeTutorials);
  assert.match((await style.simpler('u1', 'c', 'c-pointers', 'intro', 'en')).text!, /one/);
  assert.equal((await style.simpler('u2', 'c', 'c-pointers', 'intro', 'en')).cached, true);
  text = 'A pointer holds a memory address. Use & to take an address and * to follow it.';
  const after = await style.simpler('u3', 'c', 'c-pointers', 'intro', 'en');
  assert.equal(after.cached, false, 'the old version is not served for the edited lesson');
  assert.match(after.text!, /two/);
  assert.equal(calls, 2);
});

test('rate limits use the real visitor IP: a faked x-forwarded-for does not get a fresh allowance', async () => {
  const { app, call } = await server();
  try {
    const codes: number[] = [];
    for (let i = 0; i < 22; i++) codes.push((await call('POST', '/api/coupons/check', undefined, { code: 'GUESS' + i }, { 'x-forwarded-for': `198.51.100.${i}, 203.0.113.50` })).status);
    assert.ok(codes.slice(0, 20).every((c) => c !== 429), 'the first 20 guesses are allowed');
    assert.equal(codes[21], 429, 'changing the faked IP each time does not reset the limit');
  } finally { app.close(); }
  const rl = new RateLimiter(() => 0);
  for (let i = 0; i < 3; i++) rl.take('bad', 3, 1000);
  assert.equal(rl.blocked('bad', 3), true);
  assert.equal(rl.blocked('other', 3), false);
});

test('wrong instructor keys are limited, and the right key is refused while locked out', async () => {
  const { app, call } = await server({ instructorKey: 'correct-horse-battery-staple', editLocked: false });
  try {
    assert.equal((await call('GET', '/api/instructor/video-extras', undefined, undefined, { 'x-instructor-key': 'correct-horse-battery-staple' })).status, 200);
    for (let i = 0; i < 10; i++) assert.equal((await call('GET', '/api/instructor/video-extras', undefined, undefined, { 'x-instructor-key': `guess-${i}` })).status, 403);
    const locked = await call('GET', '/api/instructor/video-extras', undefined, undefined, { 'x-instructor-key': 'correct-horse-battery-staple' });
    assert.equal(locked.status, 429);
    assert.equal(locked.headers.get('retry-after'), '900');
    assert.equal((await call('GET', '/api/instructor/video-extras', 'teach')).status, 200, 'signed-in instructors are not affected');
  } finally { app.close(); }
});

test('ADMIN_REQUIRE_MFA: admin pages need a two-step sign-in; other pages do not', async () => {
  const off = await server();
  try { assert.equal((await off.call('GET', '/api/admin/me', 'boss')).status, 200, 'off by default'); } finally { off.app.close(); }
  const { app, call } = await server({ adminRequireMfa: true });
  try {
    const r = await call('GET', '/api/admin/me', 'boss');
    assert.equal(r.status, 403);
    assert.equal((await r.json()).error.code, 'mfa_required');
    const ok = await call('GET', '/api/admin/me', 'boss2');
    assert.equal(ok.status, 200);
    assert.equal((await ok.json()).config.mfaRequired, true);
    assert.equal((await call('GET', '/api/instructor/video-extras', 'teach')).status, 200, 'instructor pages are unchanged');
    assert.equal((await call('GET', '/api/me', 'boss')).status, 200, 'learner pages are unchanged');
  } finally { app.close(); }
});

test('pages load only the site’s own scripts, with no inline scripts or style attributes', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  for (const f of readdirSync(join(root, 'web')).filter((x) => x.endsWith('.html'))) {
    const html = readFileSync(join(root, 'web', f), 'utf8');
    for (const tag of html.match(/<script\b[^>]*>/g) ?? []) assert.match(tag, /\ssrc="\/[^/]/, `${f}: ${tag} must load a file from this site`);
    assert.doesNotMatch(html, /\sstyle="/, `${f}: no style="" attributes (the page rules block them)`);
    assert.doesNotMatch(html, /<style\b/, `${f}: no <style> blocks`);
  }
  for (const f of readdirSync(join(root, 'web')).filter((x) => x.endsWith('.js'))) {
    const js = readFileSync(join(root, 'web', f), 'utf8');
    assert.doesNotMatch(js, /setAttribute\(\s*['"]style['"]|style="/, `${f}: set styles through element.style`);
  }
});

test('files outside the web folder are never served, even with a similar name', async () => {
  const { app, call } = await server();
  try {
    for (const p of ['/../package.json', '/%2e%2e/package.json', '/..%2fpackage.json', '/../web-secret/x.txt', '/../src/server/app.ts']) {
      assert.equal((await call('GET', p)).status, 404, p);
    }
    assert.equal((await call('GET', '/privacy.html')).status, 200);
  } finally { app.close(); }
});
