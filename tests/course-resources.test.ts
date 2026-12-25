// Course resources: each listed course is a real course, every file has a title and a Drive id, and none repeats.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RESOURCES, driveUrl, previewUrl, resourceGroups } from '../web/course-resources.js';

const GROUPS = ['books', 'slides', 'notes', 'questions', 'lab'];

test('every course lists known groups in study order, with titled files and no repeats', () => {
  for (const [course, groups] of Object.entries(RESOURCES)) {
    const keys = groups.map(([k]) => k);
    assert.deepEqual(keys, GROUPS.filter((k) => keys.includes(k)), course);
    const ids = new Set<string>();
    for (const [, files] of groups) for (const [title, id, kind] of files) {
      assert.ok(title.trim() && !/\b(mid|final)\b/i.test(title), `${course}: ${title}`);
      assert.match(id, /^[\w-]{20,}$/, `${course}: ${title}`);
      assert.ok(['pdf', 'slides', 'doc', 'sheet', 'image', 'video', 'file'].includes(kind));
      assert.ok(!ids.has(id), `${course}: ${title} repeats`);
      ids.add(id);
    }
  }
});

test('resource groups link each file to its Drive page, and other courses get none', () => {
  const g = resourceGroups('mat-102');
  assert.ok(g.length > 0);
  assert.match(g[0]!.files[0]!.url, /^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/view$/);
  assert.equal(driveUrl('abc'), 'https://drive.google.com/file/d/abc/view');
  assert.equal(previewUrl('abc'), 'https://drive.google.com/file/d/abc/preview');
  assert.equal(g[0]!.files[0]!.preview, g[0]!.files[0]!.url.replace(/\/view$/, '/preview'));
  assert.deepEqual(resourceGroups('no-such-course'), []);
});
