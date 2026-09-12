import type { CourseOffering } from './academic';
import type { Student } from './student';

export type EnrollmentStatus = 'ENROLLED' | 'DROPPED' | 'COMPLETED';

export interface Enrollment {
  id: string;
  studentId: string;
  courseOfferingId: string;
  status: EnrollmentStatus;
  enrolledAt: string;
  student: Student;
  courseOffering: CourseOffering;
  grade?: {
    id: string;
    numericGrade: number;
    letterGrade: string | null;
    remarks: string | null;
  } | null;
}

export interface EnrollmentQuery {
  studentId?: string;
  courseOfferingId?: string;
  termId?: string;
  status?: EnrollmentStatus;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CreateEnrollmentDto {
  studentId: string;
  courseOfferingId: string;
}

export interface UpdateEnrollmentDto {
  status: EnrollmentStatus;
}

export interface BulkEnrollmentDto {
  studentId?: string;
  courseOfferingIds?: string[];
  courseOfferingId?: string;
  studentIds?: string[];
}

export interface BulkEnrollmentResult {
  enrolledCount: number;
  skippedCount: number;
  enrollments: Enrollment[];
  errors: string[];
}
