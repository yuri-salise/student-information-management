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

/** Who may open which part of the app. The API enforces the same lists. */
export const MANAGER_ROLES: UserRole[] = ['ADMIN', 'REGISTRAR'];
export const STAFF_ROLES: UserRole[] = [...MANAGER_ROLES, 'INSTRUCTOR'];
export const RECORD_ROLES: UserRole[] = [...MANAGER_ROLES, 'STUDENT'];
