import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { navLinks, activeEntry, PREMIUM } from '../web/nav-links.js';
import { hubTabList } from '../src/app/admin.ts';
import { courseAccess, paidCourses } from '../web/course-access.js';
import { TutorialService } from '../src/app/tutorials.ts';
import { MemoryStore } from '../src/store/store.ts';
import { SearchService } from '../src/app/search.ts';
import { pageMeta, injectHead, sitemapXml } from '../src/server/seo.ts';

const root = join(import.meta.dirname, '..');
type NavEntry = { id: string; label: string; href?: string; items?: { id: string; href: string; label: string; desc: string }[] };
const menu = (o: Parameters<typeof navLinks>[0]) => navLinks(o) as NavEntry[];
const ids = (o: Parameters<typeof navLinks>[0]) => menu(o).map((l) => l.id);

test('top bar: Learn and Career groups for everyone, My learning only for signed-in students, Premium as the gold button', () => {
  const all = ['learn-menu', 'career-menu'];
  assert.deepEqual(ids({ signedIn: false, authMode: 'hybrid' }), all);
  assert.deepEqual(ids({ signedIn: true, authMode: 'hybrid' }), [...all, 'dashboard']);
  assert.deepEqual(ids({ signedIn: true, authMode: 'supabase' }), [...all, 'dashboard']);
  assert.deepEqual(ids({ signedIn: true, authMode: 'anonymous' }), all, 'no sign-in on the site: no personal links');
  assert.deepEqual(ids({ signedIn: true }), [...all, 'dashboard'], 'before the config arrives');
  const en = menu({ signedIn: true, authMode: 'hybrid' });
  assert.deepEqual(en.map((l) => l.label), ['Learn', 'Career', 'My learning']);
  assert.deepEqual(en[0]!.items!.map((x) => [x.label, x.href]), [['Tutorials', '/learn.html'], ['Video courses', '/courses.html'], ['Coding problems', '/problems.html'], ['Blog', '/blog.html']]);
  assert.deepEqual(en[1]!.items!.map((x) => [x.label, x.href]), [['Project Lab', '/project-lab.html'], ['Virtual Office', '/virtual-office.html'], ['Interview prep', '/interview.html'], ['Verify a certificate', '/certificate.html']]);
  assert.ok(en.flatMap((e) => e.items ?? []).every((x) => x.desc.length > 10), 'every menu link has a one-line description');
  assert.ok(!en.some((e) => e.id === 'home'), 'no Home link: the logo goes home');
  assert.ok(!en.flatMap((e) => [e.href, ...(e.items ?? []).map((x) => x.href)]).includes('/paid-courses.html'), 'Premium is the gold button, not a menu link');
  const bn = menu({ signedIn: true, authMode: 'hybrid', lang: 'bn' });
  assert.ok(bn.flatMap((e) => [e.label, ...(e.items ?? []).flatMap((x) => [x.label, x.desc])]).every((t: string) => /[ঀ-৿]/.test(t)), 'every label and description has Bangla');
  assert.deepEqual([PREMIUM.href, PREMIUM.en, PREMIUM.bn], ['/paid-courses.html', 'Premium courses', 'প্রিমিয়াম কোর্স']);
});

test('top bar: the group holding the open page is marked', () => {
  const e = menu({ signedIn: true, authMode: 'hybrid' });
  assert.equal(activeEntry(e, 'learn'), 'learn-menu');
  assert.equal(activeEntry(e, 'blog'), 'learn-menu');
  assert.equal(activeEntry(e, 'office'), 'career-menu');
  assert.equal(activeEntry(e, 'interview'), 'career-menu');
  assert.equal(activeEntry(e, 'dashboard'), 'dashboard');
  assert.equal(activeEntry(e, 'paid'), '', 'Premium pages light up the gold button instead');
  assert.equal(activeEntry(e, ''), '');
});

test('homepage hub tabs: the old Exam prep tab id becomes Premium', () => {
  assert.deepEqual(hubTabList(['tutorials', 'exam', 'courses']), ['tutorials', 'premium', 'courses']);
  assert.deepEqual(hubTabList(['exam', 'premium', 'nope', 'labs']), ['premium', 'labs'], 'no repeats, unknown ids dropped');
  assert.equal(hubTabList(undefined), null);
});

test('one name for paid: no page a student sees still sells "Pro" or a waitlist for it', () => {
  for (const f of ['home.js', 'common.js', 'paid-courses.js', 'terms.html', 'privacy.html']) {
    const src = readFileSync(join(root, 'web', f), 'utf8');
    assert.doesNotMatch(src, /\bGo Pro\b|\bPro\b|প্রো নাও|প্রো দেখো/, f);
  }
  const home = readFileSync(join(root, 'web', 'home.js'), 'utf8');
  assert.match(home, /href: '\/paid-courses\.html', text: L\.explorePro/, 'the hero\'s second button opens the Premium courses');
  assert.ok(!existsSync(join(root, 'web', 'pricing.html')), 'no plan page: each Premium subject has its own price');
  const premium = readFileSync(join(root, 'web', 'paid-courses.js'), 'utf8');
  assert.match(premium, /Each Premium course is one subject, bought on its own/);
  assert.match(premium, /Can I try a subject first\?/, 'the questions from the old pricing page live on the Premium page');
  assert.match(premium, /id: 'waitlist'/, 'and so does the email form that old #waitlist links point to');
});

test('phones: one header row, Premium and language in the menu, Ask AI as a round button that tucks away', () => {
  const css = readFileSync(join(root, 'web', 'styles.css'), 'utf8');
  assert.match(css, /\.top \.top-actions > #lang, \.top \.top-actions > \.btn-pro \{ display: none; \}/, 'language chip and gold button leave the phone header row');
  assert.match(css, /\.nav \.nav-extra \{ display: none; \}/, 'their menu copies stay hidden on wide screens');
  const common = readFileSync(join(root, 'web', 'common.js'), 'utf8');
  assert.match(common, /class: `btn-pro nav-extra nav-premium/);
  assert.match(common, /class: 'nav-extra nav-lang'/);
  const ask = readFileSync(join(root, 'web', 'ask.js'), 'utf8');
  assert.match(ask, /classList\.add\('tucked'\)/);
  assert.match(readFileSync(join(root, 'web', 'ask.css'), 'utf8'), /\.ask-fab \.ask-lbl \{ position: absolute; width: 1px;/, 'the label stays for screen readers');
});

test('one paid-course rule: Free, the price, or Premium when a paid course has no price', () => {
  assert.deepEqual(courseAccess({ access: 'free' }), { paid: false, price: null, label: 'Free' });
  assert.equal(courseAccess({ access: 'free' }, 'bn').label, 'ফ্রি');
  assert.deepEqual(courseAccess({ access: 'paid', price: '৳ 499' }), { paid: true, price: '৳ 499', label: '৳ 499' });
  assert.deepEqual(courseAccess({ access: 'paid', price: null }), { paid: true, price: null, label: 'Premium' });
  assert.equal(courseAccess({ access: 'paid', price: null }, 'bn').label, 'প্রিমিয়াম');
  assert.deepEqual(courseAccess({ access: 'paid', price: '  ' }), { paid: true, price: null, label: 'Premium' });
  assert.deepEqual(courseAccess({}), { paid: false, price: null, label: 'Free' });
  assert.deepEqual(courseAccess(undefined), { paid: false, price: null, label: 'Free' });
  assert.deepEqual(paidCourses([{ id: 'a', access: 'free' }, { id: 'b', access: 'paid' }, { id: 'c' }]).map((c: any) => c.id), ['b']);
  assert.deepEqual(paidCourses(undefined), []);
});

test('Premium courses page: own title, canonical, in the sitemap; dashboard and profile stay noindex', () => {
  const tut = new TutorialService(new MemoryStore(), join(root, 'content-kit'));
  const deps = { tutorials: tut, search: new SearchService(tut, undefined, { ttlMs: 0 }) };
  const html = readFileSync(join(root, 'web', 'paid-courses.html'), 'utf8');
  assert.match(html, /src="\/paid-courses\.js"/);
  const out = injectHead(html, pageMeta('/paid-courses.html', new URLSearchParams(), 'https://x.test', deps));
  assert.match(out, /<title>Premium courses · Loop &amp; Logic<\/title>/);
  assert.match(out, /<link rel="canonical" href="https:\/\/x\.test\/paid-courses\.html">/);
  assert.match(sitemapXml('https://x.test', deps), /<loc>https:\/\/x\.test\/paid-courses\.html<\/loc>/);
  for (const page of ['/dashboard.html', '/profile.html']) assert.match(injectHead(html, pageMeta(page, new URLSearchParams(), 'https://x.test', deps)), /noindex, nofollow/);
});

test('every page with a top bar gets the shared nav, and the new page has no inline script', () => {
  const html = readFileSync(join(root, 'web', 'paid-courses.html'), 'utf8');
  assert.match(html, /<nav id="nav" class="nav"/);
  assert.ok(!/<script>(?!<\/script>)/.test(html) && !/\son[a-z]+="/.test(html));
});

test('pages are served by the app with versioned scripts and styles, so a deploy shows at once', async () => {
  const { createApp, versionAssets } = await import('../src/server/app.ts');
  const { MemoryStore } = await import('../src/store/store.ts');
  const { TutorialService } = await import('../src/app/tutorials.ts');
  assert.equal(versionAssets('<link rel="stylesheet" href="/styles.css"><script type="module" src="/learn.js"></script><link href="https://fonts.googleapis.com/x.css"><script src="//cdn.example/x.js"></script><a href="/learn.html">', 'b1'),
    '<link rel="stylesheet" href="/v/b1/styles.css"><script type="module" src="/v/b1/learn.js"></script><link href="https://fonts.googleapis.com/x.css"><script src="//cdn.example/x.js"></script><a href="/learn.html">');
  const tutorials = new TutorialService(new MemoryStore(), join(root, 'content-kit'));
  const app = createApp({ tutorials, search: { watchableVideos: () => [] }, publicDir: join(root, 'web'), build: 'b42', config: {}, auth: { mode: 'hybrid', identify: async () => ({ learnerId: 'g', email: null }) } } as any);
  await new Promise<void>((r) => app.listen(0, '127.0.0.1', () => r()));
  const base = `http://127.0.0.1:${(app.address() as { port: number }).port}`;
  try {
    const page = await fetch(`${base}/sources.html`);
    assert.equal(page.headers.get('cache-control'), 'no-cache');
    const html = await page.text();
    assert.match(html, /src="\/v\/b42\/sources\.js"/);
    assert.match(html, /href="\/v\/b42\/site\.css"/);
    const js = await fetch(`${base}/v/b42/sources.js`);
    assert.equal(js.status, 200);
    assert.match(js.headers.get('cache-control')!, /immutable/);
    assert.match(js.headers.get('content-type')!, /javascript/);
    assert.equal((await fetch(`${base}/v/b42/common.js`)).status, 200, 'relative imports resolve under the same build');
    assert.equal((await fetch(`${base}/sources.js`)).headers.get('cache-control'), 'no-cache', 'plain addresses still work');
    assert.equal((await fetch(`${base}/v/b42/../src/server/app.ts`)).status, 404);
  } finally { app.close(); }
});
