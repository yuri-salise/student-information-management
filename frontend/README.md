# SIMS React Client Application

Frontend single-page application for the Student Information Management System (SIMS), built with React 19, TypeScript, Vite 8, and Tailwind CSS v4.

---

## Key Architecture & Features

- **Authoritative Backend Integration**: Consumes the NestJS REST API (`http://localhost:3000/api/v1`) using a centralized Axios client (`src/api/client.ts`). Never connects directly to the database.
- **Unified Adaptive Shell**: Single responsive layout with a dynamic sidebar navigation that adapts based on user role (`ADMIN`, `REGISTRAR`, `INSTRUCTOR`, `STUDENT`).
- **Normalized Error Handling**: Global interceptors normalize HTTP 401 (automatic session purge and redirect), 403 (access restriction), 409 (conflict warnings), and 422 (field validation error mapping without discarding user inputs).
- **Server State Caching**: TanStack Query v5 with systematic multi-query cache invalidation on all mutations.
- **State-Preserving Modal CRUD**: Creating and editing records opens accessible modal dialogs, keeping table search, filters, and pagination intact.
- **Demo Quick-Fill Helper**: One-click demo credentials picker on the login screen for seamless role switching during demonstrations and defense evaluation.
- **Official Transcript View**: Term-by-term academic records with GPA calculation, honors recognition badges, and `@media print` layout for official transcript generation.
- **Interface**: Light theme by default with a dark option, Public Sans, one set of colour tokens in `src/index.css`, and tables that become stacked records on a phone.

---

## Seeded Demo Credentials

| Role | Email | Password | Access Scope |
|---|---|---|---|
| **Administrator** | `admin@sims.edu` | `Password123!` | Full system administration, user management, and deletion rights |
| **Registrar** | `registrar@sims.edu` | `Password123!` | Student directory, user management, programs, courses, terms, offerings, enrollments, grades |
| **Instructor** | `instructor.smith@sims.edu` | `Password123!` | Assigned sections grading sheet, rosters, grade directory |
| **Student** | `student.demo@sims.edu` | `Password123!` | Self-service enrollment, course cart, drop, report card, official transcript (Mara Villanueva — `2024-00001`) |

---

## Setup & Running

```bash
# Install dependencies (from monorepo root)
pnpm install

# Run frontend development server (http://localhost:5173)
pnpm --filter frontend dev

# Run unit and integration tests (56 Vitest tests passing)
pnpm --filter frontend test

# Build for production (TypeScript check + Vite production bundle)
pnpm --filter frontend build
```

---

## Project Structure

```text
frontend/src/
├── api/                  # Central Axios client and error normalizer
├── components/
│   ├── ui/               # Reusable primitives: Button, Input, Modal, FormDialog, Notice, SearchSelect
│   └── data/             # DataTable, Filters, Pagination, Meter
├── context/              # AuthContext (session, demo accounts) & ThemeContext (light by default)
├── features/
│   ├── auth/             # LoginPage with the demo role list
│   ├── dashboard/        # What each role has to act on
│   ├── users/            # Users & Faculty provisioning, role assignment, status toggling
│   ├── students/         # Flagship Student management table with search, filters, modals
│   ├── programs/         # Degree programs catalog and modal forms
│   ├── courses/          # Course catalog with department filter and modal forms
│   ├── terms/            # Academic terms management with active term indicator
│   ├── offerings/        # Course offerings with live seat capacity bar and class roster modal
│   ├── enrollments/      # Student course registration, drop confirmation, and admin roster
│   ├── grades/           # Faculty grading sheet and student grade slip (1.00–5.00)
│   └── academic-record/  # Official transcript aggregate with GPA, honors, and print view
├── layouts/              # AppShell, Sidebar, Header
├── hooks/                # useForm and useListState
├── routes/               # AppRouter, ProtectedRoute, RoleGuard
├── types/                # Domain TypeScript models matching backend OpenAPI schemas
└── utils.ts              # Names, dates and grade text
```

---

## Testing & Quality Assurance

The frontend suite contains **6 test files** with **56 passing Vitest tests**:
- `tests/student-search.test.ts`: Search, filtering, and query normalization
- `tests/records.test.ts`: Grade scale, dashboard work lists, term dates and navigation by role
- `tests/enrollment-permissions.test.ts`: RBAC permissions and course cart state
- `tests/theme.test.ts`: Light default, dark mode switching and theme persistence
- `tests/api-errors.test.ts`: Axios interceptors, 401 session purge, 422 validation mapping
- `tests/user-management.test.ts`: User status toggling and account management permissions
