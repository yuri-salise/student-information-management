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
