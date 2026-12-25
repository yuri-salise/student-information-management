export type StudentStatus = 'ACTIVE' | 'INACTIVE' | 'GRADUATED' | 'SUSPENDED';

export interface Student {
  id: string;
  studentNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  address?: string | null;
  contactNumber?: string | null;
  yearLevel: number;
  status: StudentStatus;
  programId: string;
  userId?: string | null;
  user?: {
    id: string;
    email: string;
    role?: string;
    isActive?: boolean;
  } | null;
  program?: {
    id: string;
    code: string;
    name: string;
    department?: string | null;
  };
  _count?: {
    enrollments?: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface StudentQuery {
  search?: string;
  programId?: string;
  status?: StudentStatus;
  yearLevel?: number;
  portalLogin?: 'yes' | 'no';
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface CreateStudentDto {
  studentNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  yearLevel: number;
  programId: string;
  status?: StudentStatus;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  contactNumber?: string;
  userId?: string;
  createPortalAccount?: boolean;
  portalPassword?: string;
}

export type UpdateStudentDto = Partial<Omit<CreateStudentDto, 'dateOfBirth'>> & {
  dateOfBirth?: string | null;
};
