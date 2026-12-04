// The admin site lives at a private address: served there, gone from /admin.html,
// never named in robots.txt, the sitemap or any public file, and told only to admins.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MemoryStore } from '../src/store/store.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { WatchService } from '../src/app/watch.ts';
import { AdminService } from '../src/app/admin.ts';
import { ADMIN_PATH } from '../src/server/seo.ts';

const web = join(import.meta.dirname, '..', 'web');

test('the admin site is served only at its private address and only admins learn it', async () => {
  const { createApp } = await import('../src/server/app.ts');
  const store = new MemoryStore();
  const tutorials = new TutorialService(store, join(import.meta.dirname, '..', 'content-kit'));
  const admin = new AdminService(store, tutorials, new WatchService(store), { adminEmails: ['boss@example.com'], timers: false } as any);
  await admin.init();
  const users: Record<string, [string, string]> = { boss: ['a-1', 'boss@example.com'], stu: ['s-1', 'rafi@gmail.com'] };
  const auth = { mode: 'hybrid', async identify(req: any) { const u = users[String(req.headers.authorization ?? '').slice(7)]; return u ? { learnerId: u[0], email: u[1], signedIn: true } : { learnerId: 'anon', email: null }; } };
  const app = createApp({ store, admin, tutorials, auth, publicDir: web, config: {} } as any);
  await new Promise<void>((r) => app.listen(0, '127.0.0.1', () => r()));
  const base = `http://127.0.0.1:${(app.address() as { port: number }).port}`;
  const get = (path: string, who?: string) => fetch(base + path, { headers: who ? { authorization: `Bearer ${who}` } : {} });
  try {
    assert.equal(ADMIN_PATH, '/avada-kedavra');
    const page = await get(ADMIN_PATH);
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /noindex, nofollow/, 'search engines are told not to index it');
    assert.match(html, /admin\.js/);
    assert.equal((await get('/admin.html')).status, 404, 'the old address is gone');
    const robots = await (await get('/robots.txt')).text();
    assert.ok(!robots.includes('avada'), 'robots.txt does not reveal it');
    assert.equal((await (await get('/api/me', 'boss')).json()).adminUrl, ADMIN_PATH, 'admins are told where it is');
    assert.equal((await (await get('/api/me', 'stu')).json()).adminUrl, undefined, 'students are not');
    assert.equal((await (await get('/api/me')).json()).adminUrl, undefined, 'guests are not');
    assert.equal((await get('/api/admin/me', 'stu')).status, 403, 'the admin API stays locked whatever the address');
  } finally { app.close(); }
});

test('no public file in web/ names the admin address', async () => {
  for (const name of await readdir(web)) {
    if (!/\.(html|js|css|json|txt|xml)$/.test(name) || name === 'avada-kedavra.html') continue;
    const text = await readFile(join(web, name), 'utf8');
    assert.ok(!text.includes('avada'), `${name} must not contain the admin address`);
  }
});
