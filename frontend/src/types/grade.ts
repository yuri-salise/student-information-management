import type { Enrollment } from './enrollment';

export interface Grade {
  id: string;
  enrollmentId: string;
  numericGrade: number;
  letterGrade: string | null;
  remarks: string | null;
  submittedAt: string;
  enrollment?: Enrollment;
}

export interface GradeQuery {
  studentId?: string;
  courseOfferingId?: string;
  termId?: string;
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
