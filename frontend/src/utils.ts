import type { User, UserRole } from './types/auth';
import type { AcademicTerm, CourseOfferingDetail } from './types/academic';
import { resolveGradeStatus } from './types/grade';

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrator',
  REGISTRAR: 'Registrar',
  INSTRUCTOR: 'Instructor',
  STUDENT: 'Student',
};

/** "Reyes, Ana" for lists that are sorted by surname. */
export const listName = (p?: { firstName: string; lastName: string } | null) =>
  p ? `${p.lastName}, ${p.firstName}` : 'Unknown';

export const fullName = (p?: { firstName?: string; lastName?: string } | null) =>
  p ? `${p.firstName ?? ''} ${p.lastName ?? ''}`.trim() : '';

export const userName = (user: User | null) =>
  fullName(user?.student?.firstName ? user.student : user) || user?.email || '';

/** Dates from the API are calendar days at midnight UTC, so they are shown in UTC. */
export const formatDay = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : 'Not set';

export const count = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString('en')} ${n === 1 ? one : many}`;

const DAY = 86_400_000;

export const termTiming = (term: AcademicTerm, now = Date.now()) => {
  const start = Date.parse(term.startDate);
  const end = Date.parse(term.endDate) + DAY;
  if (now < start) return `starts in ${count(Math.ceil((start - now) / DAY), 'day')}`;
  if (now >= end) return `ended ${formatDay(term.endDate)}`;
  const left = Math.ceil((end - now) / DAY) - 1;
  return left === 0 ? 'ends today' : `ends in ${count(left, 'day')}`;
};

/** "1.75", or "INC" while a grade is incomplete. Undefined when there is no grade. */
export const gradeText = (
  grade?: { numericGrade: number; remarks: string | null } | null,
): string | undefined =>
  grade
    ? resolveGradeStatus(grade.remarks, grade.numericGrade) === 'INCOMPLETE'
      ? 'INC'
      : grade.numericGrade.toFixed(2)
    : undefined;

export const rosterByName = (section?: CourseOfferingDetail) =>
  [...(section?.enrollments ?? [])].sort((a, b) =>
    listName(a.student).localeCompare(listName(b.student)),
  );
