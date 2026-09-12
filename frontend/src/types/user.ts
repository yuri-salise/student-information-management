import type { UserRole, User } from './auth';

export interface UserQuery {
  search?: string;
  role?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CreateUserDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  isActive?: boolean;
  studentId?: string;
}

export interface UpdateUserDto {
  email?: string;
  password?: string;
  firstName?: string;
  lastName?: string;
  role?: UserRole;
  isActive?: boolean;
  studentId?: string;
}

export interface ProvisionAccountDto {
  password: string;
  email?: string;
}

export interface UserDetails extends User {
  createdAt?: string;
  updatedAt?: string;
  _count?: {
    offerings?: number;
  };
}
