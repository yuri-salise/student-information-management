export type UserRole = 'ADMIN' | 'REGISTRAR' | 'INSTRUCTOR' | 'STUDENT';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  isActive: boolean;
  student?: {
    id: string;
    studentNumber: string;
    programId: string;
    yearLevel?: number;
    status?: string;
    firstName?: string;
    lastName?: string;
  } | null;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}
