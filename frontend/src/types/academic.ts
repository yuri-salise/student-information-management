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
