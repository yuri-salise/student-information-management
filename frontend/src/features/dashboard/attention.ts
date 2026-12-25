import type { CourseOffering } from '../../types';

export const ungraded = (section: CourseOffering) =>
  Math.max(0, section.enrolledCount - (section.gradedCount ?? 0));

/** Sorts a term's sections into the things someone has to act on. */
export function findAttention(sections: CourseOffering[]) {
  const missingGrades = sections
    .filter((s) => ungraded(s) > 0)
    .sort((a, b) => ungraded(b) - ungraded(a) || a.course.code.localeCompare(b.course.code));

  return {
    missingGrades,
    missingGradeCount: missingGrades.reduce((sum, s) => sum + ungraded(s), 0),
    unassigned: sections.filter((s) => !s.instructor),
    full: sections.filter((s) => s.isFull),
  };
}
