// The premium courses from the December 2026 course plan, put on the Premium page once with their
// outline and a launch price. Admins change prices, add videos and edit anything in Admin → Courses;
// a course an admin deletes is not created again.
export interface PlannedCourse {
  template: string; // id in outline-templates.ts
  price: number; // what students pay (taka)
  listPrice: number; // regular price, shown crossed out
  accessMonths: number;
  includesInterview?: boolean;
  includesOffice?: boolean;
  certificate: 'watch' | 'manual' | 'off';
  tint?: string;
}

export const PLANNED_COURSES: PlannedCourse[] = [
  { template: 'ml-foundations', price: 2500, listPrice: 4000, accessMonths: 12, certificate: 'manual' },
  { template: 'ml-internship-bootcamp', price: 5500, listPrice: 8000, accessMonths: 12, includesInterview: true, includesOffice: true, certificate: 'manual' },
  { template: 'data-analyst-track', price: 3500, listPrice: 5000, accessMonths: 12, certificate: 'manual' },
  { template: 'prompts-to-agents', price: 1999, listPrice: 3000, accessMonths: 6, certificate: 'manual' },
  { template: 'deep-learning-foundations', price: 5000, listPrice: 7500, accessMonths: 12, certificate: 'manual' },
  { template: 'cse-c-programming', price: 1200, listPrice: 2000, accessMonths: 6, certificate: 'manual' },
  { template: 'cse-data-structures', price: 1200, listPrice: 2000, accessMonths: 6, certificate: 'manual' },
  { template: 'cse-algorithms', price: 1200, listPrice: 2000, accessMonths: 6, certificate: 'manual' },
  { template: 'cse-dbms', price: 1200, listPrice: 2000, accessMonths: 6, certificate: 'manual' },
  { template: 'cse-discrete-math', price: 1200, listPrice: 2000, accessMonths: 6, certificate: 'manual' },
  { template: 'junior-cp-level-1', price: 2000, listPrice: 3000, accessMonths: 6, certificate: 'manual' },
  { template: 'junior-cp-level-2', price: 2500, listPrice: 3500, accessMonths: 6, certificate: 'manual' },
  { template: 'junior-cp-level-3', price: 3000, listPrice: 4000, accessMonths: 6, certificate: 'manual' },
  { template: 'junior-cp-level-4', price: 3500, listPrice: 4500, accessMonths: 6, certificate: 'manual' },
  { template: 'research-methods', price: 4500, listPrice: 6500, accessMonths: 12, certificate: 'manual' },
];
