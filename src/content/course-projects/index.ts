// All hands-on projects: three per subject, and the deliverables that close the
// scripted Project Lab simulations.

import type { CourseProject, Deliverable } from './types.ts';
import { NETWORKS } from './networks.ts';
import { COMPILER } from './compiler.ts';
import { DBMS } from './dbms.ts';
import { C_PROJECTS } from './c.ts';
import { DATA_STRUCTURES } from './data-structures.ts';
import { ALGORITHMS } from './algorithms.ts';
import { OOP_JAVA } from './oop-java.ts';
import { PYTHON } from './python.ts';
import { MACHINE_LEARNING } from './machine-learning.ts';
import { OPERATING_SYSTEMS } from './operating-systems.ts';
import { SIMS } from './sims.ts';

export const COURSE_PROJECTS: CourseProject[] = [
  ...NETWORKS, ...COMPILER, ...DBMS, ...C_PROJECTS, ...DATA_STRUCTURES,
  ...ALGORITHMS, ...OOP_JAVA, ...PYTHON, ...MACHINE_LEARNING, ...OPERATING_SYSTEMS,
];

const byId = new Map(COURSE_PROJECTS.map((p) => [p.id, p]));
export const getCourseProject = (id: string) => byId.get(id);

/** Scripted simulation id → its hands-on deliverable. */
export const SIM_DELIVERABLES: Record<string, Deliverable> = SIMS;
