export interface Program {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  department?: string;
  _count?: { students: number };
}

export interface Course {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  credits: number;
  department?: string;
  _count?: { offerings: number };
}

export interface AcademicTerm {
  id: string;
  code: string;
  name: string;
  academicYear?: string;
  semester?: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  _count?: { offerings: number };
}

export interface CourseOffering {
  id: string;
  section: string;
  courseId: string;
  termId: string;
  instructorId?: string | null;
  capacity: number;
  schedule?: string | null;
  room?: string | null;
  course: Course;
  term: AcademicTerm;
  instructor?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  enrolledCount: number;
  /** Only on list responses. */
  gradedCount?: number;
  availableSeats: number;
  isFull: boolean;
}

export interface CreateProgramDto {
  code: string;
  name: string;
  department: string;
  description?: string;
}

export type UpdateProgramDto = Partial<CreateProgramDto>;

export interface ProgramQuery {
  search?: string;
}

export interface CreateCourseDto {
  code: string;
  title: string;
  credits: number;
  department: string;
  description?: string;
}

export type UpdateCourseDto = Partial<CreateCourseDto>;

export interface CourseQuery {
  page?: number;
  limit?: number;
  search?: string;
  department?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CreateAcademicTermDto {
  code: string;
  name: string;
  academicYear: string;
  semester: string;
  startDate: string;
  endDate: string;
  isCurrent?: boolean;
}

export type UpdateAcademicTermDto = Partial<CreateAcademicTermDto>;

export interface OfferingRosterItem {
  id: string;
  studentId: string;
  courseOfferingId: string;
  status: 'ENROLLED' | 'DROPPED' | 'COMPLETED';
  enrolledAt: string;
  student: {
    id: string;
    studentNumber: string;
    firstName: string;
    lastName: string;
    email: string;
    yearLevel?: number;
    status?: string;
  };
  grade?: {
    id: string;
    numericGrade: number;
    letterGrade: string | null;
    remarks: string | null;
  } | null;
}

export interface CourseOfferingDetail extends CourseOffering {
  enrollments?: OfferingRosterItem[];
}

export interface CreateCourseOfferingDto {
  courseId: string;
  termId: string;
  section: string;
  instructorId?: string;
  capacity: number;
  schedule?: string;
  room?: string;
}

/** `null` leaves the section without an instructor. */
export type UpdateCourseOfferingDto = Partial<Omit<CreateCourseOfferingDto, 'instructorId'>> & {
  instructorId?: string | null;
};

export interface CourseOfferingQuery {
  page?: number;
  limit?: number;
  search?: string;
  termId?: string;
  courseId?: string;
  instructorId?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
