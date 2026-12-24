// Ready-made outlines from the paid course plan: every one must parse completely (nothing clipped
// or dropped by the outline parser), and an admin can start a paid course from one.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { OUTLINE_TEMPLATES, getOutlineTemplate } from '../src/content/outline-templates.ts';
import { parseOutline } from '../src/content/course-outline.ts';
import { SUBJECTS, allCourses, setExtraCourses } from '../src/content/courses.ts';
import { setExtraVideos } from '../src/content/videos.ts';
import { MemoryStore } from '../src/store/store.ts';
import { TutorialService } from '../src/app/tutorials.ts';
import { WatchService } from '../src/app/watch.ts';
import { AdminService } from '../src/app/admin.ts';

const BANGLA = /[ঀ-৿]/;

test('the ready-made outlines cover the planned paid courses and the practice pass', () => {
  const ids = OUTLINE_TEMPLATES.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length, 'unique ids');
  for (const id of ['ml-foundations', 'ml-internship-bootcamp', 'data-analyst-track', 'prompts-to-agents', 'deep-learning-foundations',
    'cse-c-programming', 'cse-data-structures', 'cse-algorithms', 'cse-dbms', 'cse-discrete-math',
    'junior-cp-level-1', 'junior-cp-level-2', 'junior-cp-level-3', 'junior-cp-level-4', 'research-methods',
    'cse-oop-java', 'cse-oop-python', 'cse-electronic-devices', 'cse-engineering-math', 'project-lab-pass']) assert.ok(getOutlineTemplate(id), id);
  for (const t of OUTLINE_TEMPLATES) {
    assert.ok(t.title.en && BANGLA.test(t.title.bn), `${t.id}: titles`);
    assert.ok(t.blurb.en.length <= 400 && BANGLA.test(t.blurb.bn) && t.blurb.bn.length <= 400, `${t.id}: blurbs`);
    assert.ok(Object.keys(SUBJECTS).includes(t.subject), `${t.id}: subject`);
    assert.ok(!/\b[MBRAP]\d\b/.test(t.text), `${t.id}: no short module codes like M3 or B3`);
  }
});

test('every outline parses fully: facts, sections, modules, and for a class plan its classes and how it is assessed', () => {
  for (const t of OUTLINE_TEMPLATES) {
    assert.ok(t.text.length < 20_000, `${t.id}: fits the outline box`);
    for (const line of t.text.split('\n')) assert.ok(line.length <= 600, `${t.id}: line not clipped: ${line.slice(0, 60)}`);
    const o = parseOutline(t.text)!;
    assert.ok(o, t.id);
    if (!t.classes) {
      // A topic outline promises no classes, dates or assessment until the class plan is written.
      assert.equal(o.facts[0]!.label, 'Level');
      assert.ok(!/session|class \d|week/i.test(t.text), `${t.id}: no class plan promised`);
      assert.ok(o.about.length > 100 && o.lists.length === 2 && (t.id === 'project-lab-pass' ? !o.modules.length : o.modules.length >= 5) && o.modules.every((m) => m.topics.length), t.id);
      assert.equal(o.lists.reduce((n, l) => n + l.items.length, 0) + o.modules.reduce((n, m) => n + m.topics.length, 0), t.text.split('\n').filter((l) => l.startsWith('- ')).length, `${t.id}: every "- " line is kept`);
      continue;
    }
    assert.ok(o.facts.length >= 5 && o.facts.length <= 8, `${t.id}: facts`);
    assert.equal(o.facts[0]!.label, 'Level');
    assert.equal(o.facts[1]!.label, 'Sessions');
    assert.ok(o.about.length > 100, `${t.id}: about`);
    assert.ok(o.lists.length >= 2 && o.lists.length <= 6, `${t.id}: lists`);
    assert.ok(o.modules.length >= 5 && o.modules.length < 30, `${t.id}: modules`);
    const declared = t.text.split('\n').filter((l) => l.startsWith('- ')).length;
    const parsed = o.lists.reduce((n, l) => n + l.items.length, 0) + o.modules.reduce((n, m) => n + m.topics.length, 0) + o.assessment.length;
    assert.equal(parsed, declared, `${t.id}: every "- " line is kept`);
    // Every class (or pair of junior sessions) appears exactly once, in order.
    const classes = o.modules.flatMap((m) => m.topics).map((x) => /^Class (\d+)/.exec(x)?.[1]).filter(Boolean).map(Number);
    if (!t.id.startsWith('junior-')) assert.deepEqual(classes, Array.from({ length: t.classes }, (_, i) => i + 1), `${t.id}: classes 1..${t.classes}`);
    else assert.equal(o.modules.length, 12, `${t.id}: 12 weeks`);
    // Weights when the plan has them, otherwise a list of what is assessed.
    if (o.assessment.length) assert.equal(o.assessment.reduce((n, a) => n + Number.parseFloat(a.weight), 0), 100, `${t.id}: assessment adds to 100%`);
    else assert.ok(o.lists.some((l) => l.title === 'How you are assessed' && l.items.length >= 3), `${t.id}: says how students are assessed`);
  }
});

test('the ML Foundations and Bootcamp outlines group classes into named modules', () => {
  const f = parseOutline(getOutlineTemplate('ml-foundations')!.text)!;
  assert.deepEqual(f.modules.map((m) => m.title), ['Module 1: Python and data essentials', 'Module 2: Descriptive statistics', 'Module 3: Probability', 'Module 4: Inferential statistics', 'Module 5: Linear algebra', 'Module 6: Calculus and optimisation', 'Module 7: Machine learning basics', 'Final']);
  assert.equal(f.modules[4]!.duration, '4 classes · classes 10–13');
  assert.match(f.modules[4]!.project, /Project 1 due/);
  const b = parseOutline(getOutlineTemplate('ml-internship-bootcamp')!.text)!;
  assert.equal(b.modules.length, 8);
  assert.match(b.modules[2]!.topics.join(' '), /random forests[\s\S]*XGBoost[\s\S]*Support vector machines/i);
  assert.match(b.modules[7]!.title, /^Module 8: Interview, exam and demo day/);
});

test('an admin sees the outlines, starts a paid course from one, and the course page shows it', async () => {
  const store = new MemoryStore();
  const admin = new AdminService(store, new TutorialService(store, join(import.meta.dirname, '..', 'content-kit')), new WatchService(store), { adminEmails: ['boss@example.com'], timers: false } as any);
  await admin.init();
  try {
    const list = admin.outlineTemplates();
    assert.equal(list.length, OUTLINE_TEMPLATES.length);
    assert.ok(list.every((t) => t.usedBy === null));
    const t = getOutlineTemplate('ml-foundations')!;
    const saved: any = await admin.saveCourse('boss@example.com', { access: 'paid', title: t.title, blurb: t.blurb, subject: t.subject, price: 1500, outlineText: t.text, outlineTemplate: t.id, published: false });
    assert.equal(saved.outlineTemplate, 'ml-foundations');
    assert.equal(saved.outline.modules.length, 8);
    const after = admin.outlineTemplates();
    assert.deepEqual(after.find((x) => x.id === 'ml-foundations')!.usedBy, { id: saved.id, title: 'ML Foundations', published: false });
    // A course an admin added earlier by hand with the same name counts as using the outline too.
    const byHand = await admin.saveCourse('boss@example.com', { access: 'paid', title: { en: 'Data Analyst Track' }, price: 900 });
    assert.equal(admin.outlineTemplates().find((x) => x.id === 'data-analyst-track')!.usedBy!.id, byHand.id);
    // Unknown template ids are ignored; saving again keeps the link.
    const again: any = await admin.saveCourse('boss@example.com', { ...admin.getCourse(saved.id), outlineTemplate: 'nope', published: true }, saved.id);
    assert.equal(again.outlineTemplate, 'ml-foundations');
    const live = allCourses().find((c) => c.id === saved.id)!;
    assert.equal(live.outline!.facts[1]!.value, '20 live classes (10 weeks)');
  } finally {
    setExtraCourses([]);
    setExtraVideos([], []);
  }
});
