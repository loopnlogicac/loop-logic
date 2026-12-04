// A course outline, written by an admin as plain text and shown on the course page.
//
// Format (every part optional):
//
//   Level: Absolute beginner to intermediate        ← "Label: value" lines before any section are key facts
//   Sessions: 24
//
//   About:                                          ← "Title:" alone on a line starts a section
//   The course begins with Python fundamentals…     ← plain lines in a section are a paragraph
//
//   Objectives:
//   - Build a strong programming foundation.        ← "- " lines are list items
//
//   ## Module 1: Python Programming Fundamentals | 4 sessions   ← a module, with its length after "|"
//   - Python syntax, variables and data types       ← topics
//   Assignment: Build small programs…
//   Project: Interactive Utility Calculator…
//
//   Assessment:
//   - Module assignments | 25%                      ← "label | weight" in the Assessment section

export interface OutlineModule { title: string; duration: string; topics: string[]; assignment: string; project: string }
export interface CourseOutline {
  facts: { label: string; value: string }[];
  about: string;
  lists: { title: string; items: string[] }[];
  modules: OutlineModule[];
  assessment: { label: string; weight: string }[];
}

const MAX = { line: 600, facts: 8, lists: 6, items: 20, modules: 30, topics: 20, assessment: 12 };
const clip = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, MAX.line);

export function parseOutline(text: string): CourseOutline | null {
  const out: CourseOutline = { facts: [], about: '', lists: [], modules: [], assessment: [] };
  let section: { kind: 'about' | 'list' | 'assessment'; list?: { title: string; items: string[] } } | null = null;
  let mod: OutlineModule | null = null;
  let last: 'assignment' | 'project' | null = null;
  for (const raw of String(text ?? '').slice(0, 20_000).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) { last = null; continue; }
    const head = /^#{2,3}\s+(.+?)(?:\s*\|\s*(.+))?$/.exec(line);
    if (head) {
      if (out.modules.length >= MAX.modules) break;
      mod = { title: clip(head[1]!), duration: clip(head[2] ?? ''), topics: [], assignment: '', project: '' };
      out.modules.push(mod);
      section = null; last = null;
      continue;
    }
    const bullet = /^[-•●*]\s+(.+)$/.exec(line);
    if (mod) {
      const field = /^(assignment|project)s?\s*:\s*(.*)$/i.exec(line);
      if (field) { last = field[1]!.toLowerCase() as 'assignment' | 'project'; mod[last] = clip(field[2]!); continue; }
      if (bullet) { if (mod.topics.length < MAX.topics) mod.topics.push(clip(bullet[1]!)); last = null; continue; }
      // A section after the modules (e.g. "Assessment:") ends the module list.
      if (/^[^:]{2,40}:\s*$/.test(line)) mod = null;
      else { if (last) mod[last] = clip(`${mod[last]} ${line}`); else if (mod.topics.length < MAX.topics) mod.topics.push(clip(line)); continue; }
    }
    const title = /^([^:]{2,40}):\s*$/.exec(line);
    if (title) {
      const name = title[1]!.trim();
      if (/^(about|course content|overview|description)$/i.test(name)) section = { kind: 'about' };
      else if (/^assessment/i.test(name)) section = { kind: 'assessment' };
      else if (out.lists.length < MAX.lists) { const list = { title: clip(name), items: [] as string[] }; out.lists.push(list); section = { kind: 'list', list }; }
      else section = null;
      continue;
    }
    if (section?.kind === 'assessment') {
      const m = /^(?:[-•●*]\s+)?(.+?)\s*(?:\||:|—|–)\s*([\d.]+\s*%?)\s*$/.exec(line);
      if (m && out.assessment.length < MAX.assessment) out.assessment.push({ label: clip(m[1]!), weight: clip(/%$/.test(m[2]!) ? m[2]! : `${m[2]}%`) });
      continue;
    }
    if (section?.kind === 'list') { if (section.list!.items.length < MAX.items) section.list!.items.push(clip(bullet ? bullet[1]! : line)); continue; }
    if (section?.kind === 'about') { out.about = clip(`${out.about} ${line}`).slice(0, 2_000); continue; }
    const fact = /^([^:]{2,30}):\s*(.+)$/.exec(line);
    if (fact && out.facts.length < MAX.facts) { out.facts.push({ label: clip(fact[1]!), value: clip(fact[2]!) }); continue; }
    out.about = clip(`${out.about} ${line}`).slice(0, 2_000);
  }
  const empty = !out.facts.length && !out.about && !out.lists.length && !out.modules.length && !out.assessment.length;
  return empty ? null : out;
}
