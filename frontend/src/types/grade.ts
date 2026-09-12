import type { Enrollment } from './enrollment';

export interface Grade {
  id: string;
  enrollmentId: string;
  numericGrade: number;
  letterGrade: string | null;
  remarks: string | null;
  submittedAt: string;
  enrollment?: Enrollment;
  submittedBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role?: string;
  };
}

export interface GradeQuery {
  studentId?: string;
  courseOfferingId?: string;
  termId?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface CreateGradeDto {
  enrollmentId: string;
  numericGrade: number;
  letterGrade?: string;
  remarks?: string;
}

export type UpdateGradeDto = Partial<Omit<CreateGradeDto, 'enrollmentId'>>;

export interface AcademicRecordCourse {
  courseCode: string;
  courseTitle: string;
  credits: number;
  section: string;
  numericGrade: number | null;
  letterGrade: string | null;
  remarks: string | null;
  status: string;
}

export interface AcademicRecordTerm {
  termId: string;
  termCode: string;
  termName: string;
  academicYear: string;
  semester: string;
  courses: AcademicRecordCourse[];
  termCreditsAttempted: number;
  termCreditsEarned: number;
  termGpa: number | null;
}

export interface AcademicRecordSummary {
  totalCreditsAttempted: number;
  totalCreditsEarned: number;
  cumulativeGpa: number | null;
  academicStanding: string;
}

export interface AcademicRecord {
  studentId: string;
  studentNumber: string;
  fullName: string;
  email: string;
  programCode: string;
  programName: string;
  yearLevel: number;
  status: string;
  terms: AcademicRecordTerm[];
  summary: AcademicRecordSummary;
}

export function resolveGradeStatus(
  remarks?: string | null,
  numericGrade?: number | null,
): 'PASSED' | 'FAILED' | 'INCOMPLETE' {
  if (!remarks) {
    if (numericGrade !== undefined && numericGrade !== null) {
      return numericGrade <= 3.0 ? 'PASSED' : 'FAILED';
    }
    return 'INCOMPLETE';
  }

  const norm = remarks.trim().toLowerCase();
  if (norm === 'incomplete' || norm === 'inc') {
    return 'INCOMPLETE';
  }
  if (norm === 'failed' || norm === 'fail') {
    return 'FAILED';
  }
  if (norm === 'passed' || norm === 'pass') {
    return 'PASSED';
  }

  // Handle qualitative descriptors like Excellent, Superior, Good, etc.
  if (numericGrade !== undefined && numericGrade !== null) {
    return numericGrade <= 3.0 ? 'PASSED' : 'FAILED';
  }

  return 'PASSED';
}

export function normalizeRemarks(
  remarks?: string | null,
  numericGrade?: number | null,
): 'Passed' | 'Failed' | 'Incomplete' {
  const status = resolveGradeStatus(remarks, numericGrade);
  if (status === 'PASSED') return 'Passed';
  if (status === 'FAILED') return 'Failed';
  return 'Incomplete';
}

