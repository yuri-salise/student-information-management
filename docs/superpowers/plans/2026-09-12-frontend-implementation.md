# Frontend Implementation Plan: Student Information Management System

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and integrate the complete React client application for the Student Information Management System consuming the authoritative NestJS REST API with Tailwind CSS v4, role-based navigation, modal CRUD, and comprehensive error handling.

**Architecture:** Feature-driven slices co-locating domain components, forms, and hooks with shared UI primitives. Centralized Axios client normalizes API responses and errors (401, 403, 409, 422). TanStack Query v5 manages server state, queries, and cache invalidation across all academic workflows.

**Tech Stack:** React 19, TypeScript 6, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, `@tanstack/react-query` v5, Axios, `lucide-react`.

**Spec:** [`docs/superpowers/specs/2026-09-12-frontend-architecture-design.md`](../specs/2026-09-12-frontend-architecture-design.md)

## Global Constraints

- Backend is authoritative at `http://localhost:3000/api/v1`; frontend never connects directly to database or invents endpoints.
- All non-2xx responses are normalized via `normalizeApiError`; 422 validation errors map to form fields without clearing user input.
- Unified Adaptive Shell dynamically filters navigation by role (`ADMIN`, `REGISTRAR`, `INSTRUCTOR`, `STUDENT`).
- Destructive actions require confirmation dialogs; statuses must include explicit text labels (not color alone).
- Clean TypeScript strict compilation with zero build errors or warnings.

---

### Task 1: Frontend Bootstrap & Tailwind CSS v4 Setup

**Files:**
- Modify: `frontend/package.json`
- Create: `frontend/vite.config.ts`
- Modify: `frontend/index.html`
- Create: `frontend/src/index.css`
- Create: `frontend/src/main.tsx`
- Delete: `frontend/src/main.ts`, `frontend/src/style.css`, `frontend/src/counter.ts`

**Interfaces:**
- Produces: Working React 19 root mount with Tailwind CSS v4 styling and Vite development server.

- [ ] **Step 1: Install Tailwind CSS v4 and Vite plugin**

Add `@tailwindcss/vite` and `tailwindcss` to `frontend/package.json` and install via pnpm:
```bash
pnpm --filter frontend add -D @tailwindcss/vite tailwindcss
```

- [ ] **Step 2: Create `frontend/vite.config.ts`**

Configure React and Tailwind plugins, plus API proxy fallback:
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
  },
});
```

- [ ] **Step 3: Update `frontend/index.html`**

Update page title, favicon, and point script to `/src/main.tsx`:
```html
<!doctype html>
<html lang="en" class="h-full bg-slate-50 text-slate-900 antialiased">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>SIMS — Student Information Management System</title>
  </head>
  <body class="h-full">
    <div id="root" class="h-full"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 4: Create `src/index.css` and `src/main.tsx`**

`src/index.css`:
```css
@import "tailwindcss";

@layer base {
  body {
    font-feature-settings: "cv02", "cv03", "cv04", "cv11";
  }
}
```

`src/main.tsx`:
```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <div className="p-8">
        <h1 className="text-2xl font-bold text-indigo-600">SIMS Client Initialized</h1>
      </div>
    </QueryClientProvider>
  </React.StrictMode>,
);
```

- [ ] **Step 5: Clean up starter template files and verify build**

Remove `src/main.ts`, `src/style.css`, `src/counter.ts` and run:
```bash
pnpm --filter frontend build
```
Expected: PASS with clean bundle output.

- [ ] **Step 6: Commit**

```bash
git add frontend/
git commit -m "feat(frontend): bootstrap React 19 with Tailwind CSS v4 and Vite"
```

---

### Task 2: Types, Central API Client & Normalized Error Handling

**Files:**
- Create: `frontend/src/types/auth.ts`
- Create: `frontend/src/types/academic.ts`
- Create: `frontend/src/types/student.ts`
- Create: `frontend/src/types/enrollment.ts`
- Create: `frontend/src/types/grade.ts`
- Create: `frontend/src/types/api.ts`
- Create: `frontend/src/api/errors.ts`
- Create: `frontend/src/api/client.ts`

**Interfaces:**
- Consumes: Backend OpenAPI contracts (`docs/API-INTEGRATION-MAP.md`).
- Produces: `apiClient` instance, `normalizeApiError`, `AppError` class, TypeScript interfaces for all domain resources.

- [ ] **Step 1: Create TypeScript type definitions**

Define DTOs and models matching backend schemas:
`src/types/api.ts`:
```typescript
export interface PaginatedMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginatedMeta;
}
```

`src/types/auth.ts`:
```typescript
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
  } | null;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}
```

`src/types/student.ts`:
```typescript
export type StudentStatus = 'ACTIVE' | 'INACTIVE' | 'GRADUATED' | 'SUSPENDED';

export interface Student {
  id: string;
  studentNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  yearLevel: number;
  status: StudentStatus;
  programId: string;
  program?: {
    id: string;
    code: string;
    name: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface StudentQuery {
  search?: string;
  programId?: string;
  status?: StudentStatus;
  yearLevel?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}
```

`src/types/academic.ts`:
```typescript
export interface Program {
  id: string;
  code: string;
  name: string;
  description?: string;
  _count?: { students: number };
}

export interface Course {
  id: string;
  code: string;
  title: string;
  credits: number;
  department?: string;
  _count?: { offerings: number };
}

export interface AcademicTerm {
  id: string;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface CourseOffering {
  id: string;
  section: string;
  courseId: string;
  termId: string;
  instructorId?: string;
  capacity: number;
  schedule?: string;
  room?: string;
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
```

`src/types/enrollment.ts`:
```typescript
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
    letterGrade: string;
    remarks: string;
  } | null;
}
```

`src/types/grade.ts`:
```typescript
export interface Grade {
  id: string;
  enrollmentId: string;
  numericGrade: number;
  letterGrade: string;
  remarks: string;
  submittedAt: string;
  enrollment: Enrollment;
}

export interface AcademicRecordCourse {
  courseCode: string;
  courseTitle: string;
  credits: number;
  section: string;
  numericGrade: number;
  letterGrade: string;
  remarks: string;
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
  termGpa: number;
}

export interface AcademicRecordSummary {
  totalCreditsAttempted: number;
  totalCreditsEarned: number;
  cumulativeGpa: number;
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
```

- [ ] **Step 2: Create `src/api/errors.ts` for normalized error handling**

```typescript
import axios, { AxiosError } from 'axios';

export interface BackendErrorPayload {
  statusCode: number;
  message: string;
  errors?: string[];
  timestamp?: string;
  path?: string;
}

export class AppError extends Error {
  statusCode: number;
  fieldErrors: Record<string, string>;
  isNetworkError: boolean;

  constructor(
    message: string,
    statusCode: number = 500,
    fieldErrors: Record<string, string> = {},
    isNetworkError: boolean = false,
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.fieldErrors = fieldErrors;
    this.isNetworkError = isNetworkError;
  }
}

export function normalizeApiError(error: unknown): AppError {
  if (!axios.isAxiosError(error)) {
    return new AppError('An unexpected client error occurred.', 500);
  }

  const axiosErr = error as AxiosError<BackendErrorPayload>;

  if (!axiosErr.response) {
    return new AppError(
      'Unable to connect to the SIMS server. Please check your network.',
      0,
      {},
      true,
    );
  }

  const { status, data } = axiosErr.response;
  const message = data?.message || axiosErr.message || 'Request failed';
  const fieldErrors: Record<string, string> = {};

  if (status === 422 && Array.isArray(data?.errors)) {
    for (const item of data.errors) {
      const separatorIdx = item.indexOf(':');
      if (separatorIdx !== -1) {
        const field = item.substring(0, separatorIdx).trim();
        const msg = item.substring(separatorIdx + 1).trim();
        fieldErrors[field] = msg;
      } else {
        fieldErrors['_general'] = item;
      }
    }
  }

  return new AppError(message, status, fieldErrors, false);
}
```

- [ ] **Step 3: Create `src/api/client.ts` with Axios interceptors**

```typescript
import axios from 'axios';
import { normalizeApiError } from './errors';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('sims_access_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const normalized = normalizeApiError(error);
    if (normalized.statusCode === 401) {
      localStorage.removeItem('sims_access_token');
      localStorage.removeItem('sims_user');
      window.dispatchEvent(new CustomEvent('sims:unauthorized'));
    }
    return Promise.reject(normalized);
  },
);
```

- [ ] **Step 4: Verify types and client build**

```bash
pnpm --filter frontend build
```
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/types/ frontend/src/api/
git commit -m "feat(frontend): add domain types, normalized errors, and Axios client"
```

---

### Task 3: Authentication Context, Session Restoration & Login Screen

**Files:**
- Create: `frontend/src/context/AuthContext.tsx`
- Create: `frontend/src/features/auth/DemoAccounts.tsx`
- Create: `frontend/src/features/auth/LoginPage.tsx`
- Modify: `frontend/src/main.tsx`

**Interfaces:**
- Consumes: `apiClient`, `AuthResponse`, `User`.
- Produces: `useAuth` hook, reactive user session, LoginPage with one-click demo credentials.

- [ ] **Step 1: Create `src/context/AuthContext.tsx`**

Implement session restoration (`GET /auth/me`), login (`POST /auth/login`), and logout (`POST /auth/logout`):
```tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole, AuthResponse } from '../types/auth';
import { apiClient } from '../api/client';
import { AppError } from '../api/errors';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  switchDemoAccount: (role: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const DEMO_CREDENTIALS: Record<UserRole, { email: string; password: string; label: string }> = {
  ADMIN: { email: 'admin@sims.edu', password: 'Password123!', label: 'Administrator' },
  REGISTRAR: { email: 'registrar@sims.edu', password: 'Password123!', label: 'Registrar' },
  INSTRUCTOR: { email: 'instructor@sims.edu', password: 'Password123!', label: 'Instructor' },
  STUDENT: { email: 'student.demo@sims.edu', password: 'Password123!', label: 'Student (Demo)' },
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const cached = localStorage.getItem('sims_user');
    return cached ? JSON.parse(cached) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('sims_access_token'));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      const storedToken = localStorage.getItem('sims_access_token');
      if (!storedToken) {
        setIsLoading(false);
        return;
      }
      try {
        const userData = (await apiClient.get('/auth/me')) as unknown as User;
        setUser(userData);
        localStorage.setItem('sims_user', JSON.stringify(userData));
      } catch {
        localStorage.removeItem('sims_access_token');
        localStorage.removeItem('sims_user');
        setUser(null);
        setToken(null);
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();

    const handleUnauthorized = () => {
      setUser(null);
      setToken(null);
    };
    window.addEventListener('sims:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('sims:unauthorized', handleUnauthorized);
  }, []);

  const login = async (email: string, password: string) => {
    const res = (await apiClient.post('/auth/login', { email, password })) as unknown as AuthResponse;
    localStorage.setItem('sims_access_token', res.accessToken);
    localStorage.setItem('sims_user', JSON.stringify(res.user));
    setToken(res.accessToken);
    setUser(res.user);
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore errors on logout
    } finally {
      localStorage.removeItem('sims_access_token');
      localStorage.removeItem('sims_user');
      setUser(null);
      setToken(null);
    }
  };

  const switchDemoAccount = async (role: UserRole) => {
    const creds = DEMO_CREDENTIALS[role];
    await login(creds.email, creds.password);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        isLoading,
        login,
        logout,
        switchDemoAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
```

- [ ] **Step 2: Create `src/features/auth/DemoAccounts.tsx`**

One-click quick-fill helper component for seeded accounts:
```tsx
import React from 'react';
import { UserRole } from '../../types/auth';
import { DEMO_CREDENTIALS } from '../../context/AuthContext';
import { Shield, GraduationCap, UserCheck, BookOpen } from 'lucide-react';

interface Props {
  onSelect: (role: UserRole) => void;
  loadingRole?: UserRole | null;
}

export const DemoAccounts: React.FC<Props> = ({ onSelect, loadingRole }) => {
  const roleIcons: Record<UserRole, React.ReactNode> = {
    ADMIN: <Shield className="w-4 h-4 text-rose-600" />,
    REGISTRAR: <UserCheck className="w-4 h-4 text-amber-600" />,
    INSTRUCTOR: <BookOpen className="w-4 h-4 text-emerald-600" />,
    STUDENT: <GraduationCap className="w-4 h-4 text-indigo-600" />,
  };

  return (
    <div className="mt-6 border-t border-slate-200 pt-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
        Demo Accounts (One-Click Login)
      </p>
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(DEMO_CREDENTIALS) as UserRole[]).map((role) => {
          const item = DEMO_CREDENTIALS[role];
          const isCurrentLoading = loadingRole === role;
          return (
            <button
              key={role}
              type="button"
              onClick={() => onSelect(role)}
              disabled={!!loadingRole}
              className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 transition text-left text-xs font-medium text-slate-700 disabled:opacity-50"
            >
              {roleIcons[role]}
              <div className="truncate">
                <span className="block font-semibold text-slate-900 truncate">{item.label}</span>
                <span className="block text-[10px] text-slate-500 truncate">{item.email}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
```

- [ ] **Step 3: Create `src/features/auth/LoginPage.tsx`**

Clean login card with form, inline validation, and demo accounts switcher:
```tsx
import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { DemoAccounts } from './DemoAccounts';
import { UserRole } from '../../types/auth';
import { AppError } from '../../api/errors';
import { GraduationCap, AlertCircle, Loader2 } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, switchDemoAccount } = useAuth();
  const [email, setEmail] = useState('admin@sims.edu');
  const [password, setPassword] = useState('Password123!');
  const [loading, setLoading] = useState(false);
  const [activeDemoRole, setActiveDemoRole] = useState<UserRole | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      if (err instanceof AppError) {
        setErrorMsg(err.message);
        setFieldErrors(err.fieldErrors);
      } else {
        setErrorMsg('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoSelect = async (role: UserRole) => {
    setErrorMsg(null);
    setFieldErrors({});
    setActiveDemoRole(role);
    try {
      await switchDemoAccount(role);
    } catch (err) {
      if (err instanceof AppError) {
        setErrorMsg(err.message);
      }
    } finally {
      setActiveDemoRole(null);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-200/80 p-8">
        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg shadow-indigo-600/30">
            <GraduationCap className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">SIMS Portal</h1>
          <p className="text-sm text-slate-500 mt-1">Student Information Management System</p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@sims.edu"
              className={`w-full px-3.5 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 transition ${
                fieldErrors.email
                  ? 'border-rose-300 focus:ring-rose-500 bg-rose-50/30'
                  : 'border-slate-300 focus:ring-indigo-500 focus:border-indigo-500'
              }`}
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-rose-600 font-medium">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !!activeDemoRole}
            className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-600/20 transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sign In'}
          </button>
        </form>

        <DemoAccounts onSelect={handleDemoSelect} loadingRole={activeDemoRole} />
      </div>
    </div>
  );
};
```

- [ ] **Step 4: Verify build and compile**

```bash
pnpm --filter frontend build
```
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/context/ frontend/src/features/auth/
git commit -m "feat(frontend): add AuthContext, session restore, and LoginPage with demo switcher"
```

---

### Task 4: Reusable UI Component Primitives & Data Table

**Files:**
- Create: `frontend/src/components/ui/Button.tsx`
- Create: `frontend/src/components/ui/Input.tsx`
- Create: `frontend/src/components/ui/Select.tsx`
- Create: `frontend/src/components/ui/Modal.tsx`
- Create: `frontend/src/components/ui/ConfirmDialog.tsx`
- Create: `frontend/src/components/ui/StatusBadge.tsx`
- Create: `frontend/src/components/data/Pagination.tsx`
- Create: `frontend/src/components/data/DataTable.tsx`

**Interfaces:**
- Produces: Complete accessible UI toolkit for all feature tables, modals, forms, and destructive confirmations.

- [ ] **Step 1: Implement `Button.tsx`, `Input.tsx`, `Select.tsx`**

`src/components/ui/Button.tsx`:
Supports variants: `primary`, `secondary`, `outline`, `destructive`, `ghost`. Supports `isLoading` with spinner.

`src/components/ui/Input.tsx` & `src/components/ui/Select.tsx`:
Props include `label`, `error` (from 422 mapping), `helperText`, accessible `aria-invalid`.

- [ ] **Step 2: Implement `Modal.tsx` and `ConfirmDialog.tsx`**

`src/components/ui/Modal.tsx`:
Renders accessible dialog with backdrop, escape key listener, click-outside-to-close (optional), title, close button, and footer action slots.

`src/components/ui/ConfirmDialog.tsx`:
Specialized confirmation modal for destructive operations (e.g. deactivate student, drop course, delete record) with explicit "Confirm" and "Cancel" buttons.

- [ ] **Step 3: Implement `StatusBadge.tsx`**

Pills for student status (`ACTIVE`, `INACTIVE`, `GRADUATED`, `SUSPENDED`), enrollment status (`ENROLLED`, `DROPPED`, `COMPLETED`), and grades with text and icons (accessible, non-color-only).

- [ ] **Step 4: Implement `Pagination.tsx` and `DataTable.tsx`**

`src/components/data/Pagination.tsx`:
Consumes backend `PaginatedMeta` (`page`, `limit`, `totalPages`, `total`, `hasPrevPage`, `hasNextPage`), emits `onPageChange(page)` and `onLimitChange(limit)`.

`src/components/data/DataTable.tsx`:
Generic table supporting:
- Generic `data: T[]`
- Column definitions with header, accessor/render function, sortable key
- Active sort state (`sortBy`, `sortOrder`) and sort toggle callback
- Loading skeletons
- Empty state with customizable message and icon

- [ ] **Step 5: Verify build**

```bash
pnpm --filter frontend build
```
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/
git commit -m "feat(frontend): add reusable UI primitives and DataTable components"
```

---

### Task 5: AppShell, Role-Aware Navigation & Route Guards

**Files:**
- Create: `frontend/src/routes/ProtectedRoute.tsx`
- Create: `frontend/src/routes/RoleGuard.tsx`
- Create: `frontend/src/layouts/Sidebar.tsx`
- Create: `frontend/src/layouts/Header.tsx`
- Create: `frontend/src/layouts/AppShell.tsx`
- Create: `frontend/src/routes/AppRouter.tsx`

**Interfaces:**
- Consumes: `useAuth`, `UserRole`, React Router v7.
- Produces: Protected application shell with role-aware navigation and route access controls.

- [ ] **Step 1: Implement `ProtectedRoute.tsx` and `RoleGuard.tsx`**

`ProtectedRoute.tsx`: Checks `isAuthenticated`. If false, redirects to `/login`.
`RoleGuard.tsx`: Checks if `allowedRoles.includes(user.role)`. If false, renders access denied screen with "Return to Dashboard" button.

- [ ] **Step 2: Implement `Sidebar.tsx`**

Filters navigation links dynamically according to `user.role`:
- Dashboard (`/dashboard`) — All roles
- Students (`/students`) — `ADMIN`, `REGISTRAR`, `INSTRUCTOR`
- Programs (`/programs`) — All roles
- Courses (`/courses`) — All roles
- Academic Terms (`/terms`) — All roles
- Course Offerings (`/offerings`) — All roles
- Enrollments (`/enrollments`) — All roles
- Grades (`/grades`) — All roles
- Academic Record (`/academic-record`) — `STUDENT`, `ADMIN`, `REGISTRAR`

- [ ] **Step 3: Implement `Header.tsx` and `AppShell.tsx`**

`Header.tsx`:
- Fetches active academic term (`GET /academic-terms/current`) and renders pill (e.g. "Active Term: 1st Semester 2024-2025").
- Role switcher popover (switch live demo account).
- Current user badge with role pill (`ADMIN`, `REGISTRAR`, `INSTRUCTOR`, `STUDENT`) and Logout button.
`AppShell.tsx`:
- Combines Sidebar, Header, Mobile Drawer, and `<Outlet />`.

- [ ] **Step 4: Assemble `AppRouter.tsx` and wire in `main.tsx`**

Set up BrowserRouter and full route hierarchy.

- [ ] **Step 5: Verify build**

```bash
pnpm --filter frontend build
```
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/routes/ frontend/src/layouts/ frontend/src/main.tsx
git commit -m "feat(frontend): implement AppShell, role-aware navigation, and route guards"
```

---

### Task 6: Dashboard Feature (`/dashboard`)

**Files:**
- Create: `frontend/src/features/dashboard/DashboardPage.tsx`
- Create: `frontend/src/features/dashboard/StatCard.tsx`

**Interfaces:**
- Consumes: `useAuth`, `apiClient`, queries for reference statistics.
- Produces: Personalized dashboard for each of the 4 roles.

- [ ] **Step 1: Implement `StatCard.tsx`**

Clean card component with icon, value, title, and descriptive footnote.

- [ ] **Step 2: Implement `DashboardPage.tsx`**

- For `ADMIN` / `REGISTRAR`: KPIs for Total Students, Active Programs, Course Offerings, and Enrollments. Quick action buttons to Register Student, Create Offering, View Terms.
- For `INSTRUCTOR`: KPIs for Assigned Offerings, Total Enrolled Students, Pending Grades. Quick link to Grade Submission Sheet.
- For `STUDENT`: KPIs for Current Enrolled Units, Term GPA, Academic Standing. Quick link to Browse Offerings and View Transcript.

- [ ] **Step 3: Verify build**

```bash
pnpm --filter frontend build
```
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/features/dashboard/
git commit -m "feat(frontend): create role-personalized Dashboard page"
```

---

### Task 7: Flagship Feature: Students (`/students`)

**Files:**
- Create: `frontend/src/features/students/useStudents.ts`
- Create: `frontend/src/features/students/StudentFormModal.tsx`
- Create: `frontend/src/features/students/StudentDetailModal.tsx`
- Create: `frontend/src/features/students/StudentsPage.tsx`

**Interfaces:**
- Consumes: `apiClient`, `Student`, `StudentQuery`, `PaginatedResult<Student>`.
- Produces: Flagship student management table with debounced search, 3 filters, server sorting, pagination, and modal CRUD.

- [ ] **Step 1: Create `useStudents.ts` TanStack Query hooks**

- `useStudents(query)`: fetches `GET /students` with query params.
- `useStudent(id)`: fetches `GET /students/:id`.
- `useCreateStudent()`: calls `POST /students`, invalidates `['students']`.
- `useUpdateStudent()`: calls `PATCH /students/:id`, invalidates `['students']`.
- `useDeleteStudent()`: calls `DELETE /students/:id`, invalidates `['students']`.

- [ ] **Step 2: Create `StudentFormModal.tsx`**

- Form with inputs for `studentNumber`, `firstName`, `lastName`, `email`, `yearLevel`, `programId`, `status`.
- Loads programs dropdown from `GET /programs`.
- On `422 UnprocessableEntity`: maps server `fieldErrors` directly to inputs without wiping user values.
- On `409 Conflict`: displays duplicate student number alert.

- [ ] **Step 3: Create `StudentDetailModal.tsx`**

Displays student overview, contact info, program, year level, and academic history summary.

- [ ] **Step 4: Create `StudentsPage.tsx`**

- Search input with 300ms debounce.
- Program filter dropdown, Year Level filter dropdown, Status filter dropdown.
- Sortable table columns (`studentNumber`, `lastName`, `firstName`, `yearLevel`, `status`).
- Actions column with "View Details", "Edit", and "Deactivate" (opens `ConfirmDialog`).
- "New Student" button (restricted to `ADMIN` and `REGISTRAR`).

- [ ] **Step 5: Verify build**

```bash
pnpm --filter frontend build
```
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/features/students/
git commit -m "feat(frontend): implement flagship Students screen with search, filters, and modals"
```

---

### Task 8: Reference Data Features: Programs, Courses & Academic Terms

**Files:**
- Create: `frontend/src/features/programs/ProgramsPage.tsx`
- Create: `frontend/src/features/programs/ProgramFormModal.tsx`
- Create: `frontend/src/features/courses/CoursesPage.tsx`
- Create: `frontend/src/features/courses/CourseFormModal.tsx`
- Create: `frontend/src/features/terms/TermsPage.tsx`
- Create: `frontend/src/features/terms/TermFormModal.tsx`

**Interfaces:**
- Consumes: `GET /programs`, `GET /courses`, `GET /academic-terms`, and corresponding CRUD endpoints.
- Produces: Interactive management screens for degree programs, course catalog, and academic terms.

- [ ] **Step 1: Implement Programs feature**

List all degree programs with code, name, description, and enrolled student count. Modals for create and edit.

- [ ] **Step 2: Implement Courses feature**

Paginated courses table with code, title, credits, department filter, and offering count. Modals for create and edit.

- [ ] **Step 3: Implement Academic Terms feature**

List terms ordered by start date with code, name, dates, and "Active Term" indicator. Modal to create/edit term with `isCurrent` toggle.

- [ ] **Step 4: Verify build**

```bash
pnpm --filter frontend build
```
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/features/programs/ frontend/src/features/courses/ frontend/src/features/terms/
git commit -m "feat(frontend): implement Programs, Courses, and Academic Terms modules"
```

---

### Task 9: Academic Transactions: Course Offerings & Enrollments

**Files:**
- Create: `frontend/src/features/offerings/OfferingsPage.tsx`
- Create: `frontend/src/features/offerings/OfferingFormModal.tsx`
- Create: `frontend/src/features/offerings/OfferingRosterModal.tsx`
- Create: `frontend/src/features/enrollments/EnrollmentsPage.tsx`
- Create: `frontend/src/features/enrollments/EnrollModal.tsx`

**Interfaces:**
- Consumes: `/course-offerings`, `/enrollments` endpoints.
- Produces: Course offering catalog with seat progress tracking, student self-service enrollment, duplicate check handling (`409`), and course drop confirmation.

- [ ] **Step 1: Implement Course Offerings feature**

- Table showing Section, Course, Term, Instructor, Schedule, Room, and Capacity bar (`enrolledCount / capacity`).
- Highlights full offerings with "FULL" badge.
- "View Roster" button opens `OfferingRosterModal` displaying enrolled students.
- "Create Offering" modal for Admin/Registrar.

- [ ] **Step 2: Implement Enrollments feature**

- For Students: view currently enrolled courses, click "Enroll in Course" to pick from open offerings. Handles `409 Conflict` if duplicate or full. Click "Drop Course" to trigger confirmation dialog and drop.
- For Admin/Registrar: view and filter all enrollments by term, student, or offering; manual enrollment creation.

- [ ] **Step 3: Verify build**

```bash
pnpm --filter frontend build
```
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/features/offerings/ frontend/src/features/enrollments/
git commit -m "feat(frontend): implement Course Offerings and Enrollment management"
```

---

### Task 10: Academic Transactions: Grades & Academic Record Aggregate

**Files:**
- Create: `frontend/src/features/grades/GradesPage.tsx`
- Create: `frontend/src/features/grades/GradeEntryModal.tsx`
- Create: `frontend/src/features/academic-record/AcademicRecordPage.tsx`

**Interfaces:**
- Consumes: `/grades`, `/students/:studentId/academic-record`.
- Produces: Faculty grade submission sheet, student grade view, and official transcript aggregate with GPA and honors calculation.

- [ ] **Step 1: Implement Grades feature**

- Instructor view: select assigned course offering, view student roster with grade inputs (1.00, 1.25, 1.50, 1.75, 2.00, 2.25, 2.50, 2.75, 3.00, 5.00), letter grade calculation, and submit action.
- Student view: report card of completed course grades.

- [ ] **Step 2: Implement Academic Record Aggregate (`/academic-record`)**

- Consumes `GET /students/:studentId/academic-record` (automatically uses logged-in student's ID for Students, or search/selector for Admin/Registrar).
- Renders:
  - Demographic header with Cumulative GPA and Honors Standing badge ("Dean's List (First Honors)").
  - Term-by-term breakdown cards with Term GPA and credits earned.
  - Print button with print-specific stylesheet for official transcript export.

- [ ] **Step 3: Verify build**

```bash
pnpm --filter frontend build
```
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/features/grades/ frontend/src/features/academic-record/
git commit -m "feat(frontend): implement Grades submission and Academic Record transcript aggregate"
```

---

### Task 11: End-to-End Verification & Documentation

**Files:**
- Create: `frontend/tests/api-errors.test.ts`
- Modify: `docs/API-INTEGRATION-MAP.md`
- Modify: `README.md`

**Interfaces:**
- Produces: Automated verification tests, passing production build, and updated documentation.

- [ ] **Step 1: Write automated tests for error normalization**

Verify that 422 errors parse into field mappings, 401 triggers unauthorized event, and network errors are handled gracefully.

- [ ] **Step 2: Run complete frontend build and backend tests**

```bash
pnpm --filter frontend build
pnpm --filter backend test
```
Expected: All pass with 0 errors.

- [ ] **Step 3: Live end-to-end walkthrough verification**

Verify in browser against live NestJS backend at `http://localhost:3000/api/v1` using all 4 seeded test accounts (`Admin`, `Registrar`, `Instructor`, `Student`).

- [ ] **Step 4: Update README and documentation**

Document frontend setup, scripts, demo credentials, and architecture.

- [ ] **Step 5: Final commit**

```bash
git add .
git commit -m "docs: finalize frontend documentation and integration verification"
```
