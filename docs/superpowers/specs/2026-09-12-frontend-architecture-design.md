# Frontend Architecture Design Specification: Student Information Management System

**Date:** 2026-09-12  
**Status:** Approved by User  
**Target Application:** `frontend/` (React 19 + TypeScript + Vite 8 + Tailwind CSS v4)  
**Authoritative Backend:** `backend/` (`http://localhost:3000/api/v1`)  

---

## 1. Executive Summary & Architectural Goals

The frontend application for the Student Information Management System (SIMS) is a modern, responsive Single Page Application (SPA) built with React 19, TypeScript, Vite 8, and Tailwind CSS v4. It consumes the authoritative NestJS REST API (`/api/v1`) using a centralized Axios client with standard error normalization and TanStack Query v5 for server-state caching and invalidation.

The frontend operates as a pure client and enforces the following architectural principles:
1. **Authoritative Backend**: The frontend never connects directly to PostgreSQL or bypasses REST boundaries. All business invariants, validations, role checks, and student isolation rules originate from the backend.
2. **Unified Adaptive Shell**: A single, responsive application shell with dynamic role-aware navigation supporting all four system roles: `ADMIN`, `REGISTRAR`, `INSTRUCTOR`, and `STUDENT`.
3. **Robust Error Normalization**: Standardized handling for HTTP `401 Unauthorized` (auth purge and redirection), `403 Forbidden` (in-app access denial), `409 Conflict` (duplicate enrollment and capacity warnings), and `422 Unprocessable Entity` (server field error mapping directly to form controls).
4. **State-Preserving Interactions**: Modal dialogs for CRUD transactions that preserve active filters, search terms, and pagination offsets without page reloads.
5. **Demonstration & Defense Readiness**: Seeded demo credential quick-fill helpers on the login screen to allow effortless evaluation of multi-role access control and student isolation.

---

## 2. Technology Stack & Directory Structure

### 2.1 Technology Choices
- **Build Tooling**: Vite 8 + `@vitejs/plugin-react`
- **Language**: TypeScript 6 (strict mode enabled)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`) + Lucide React icons (`lucide-react`)
- **Routing**: React Router v7 (`react-router-dom`)
- **Server State & Caching**: TanStack Query v5 (`@tanstack/react-query`)
- **HTTP Client**: Axios with custom interceptors and error transformers

### 2.2 Directory Organization (Feature-Driven Slices)

```text
frontend/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── src/
│   ├── main.tsx                         # React 19 root mount with QueryClient & AuthProvider
│   ├── index.css                        # Tailwind CSS v4 directives and design tokens
│   ├── api/
│   │   ├── client.ts                    # Centralized Axios instance with interceptors
│   │   ├── errors.ts                    # Error normalization (401, 403, 409, 422)
│   │   └── types.ts                     # Standard ApiResponse and PaginatedResult envelopes
│   ├── context/
│   │   └── AuthContext.tsx              # Auth state, login/logout, session restoration, demo picker
│   ├── routes/
│   │   ├── AppRouter.tsx                # Route definitions with ProtectedRoute and RoleGuard
│   │   ├── ProtectedRoute.tsx           # Authentication boundary
│   │   └── RoleGuard.tsx                # Role-based route authorization boundary
│   ├── layouts/
│   │   ├── AppShell.tsx                 # Main layout (Sidebar, Header, Content Area)
│   │   ├── Sidebar.tsx                  # Role-adaptive sidebar navigation
│   │   ├── Header.tsx                   # Current term badge, demo role switcher, user profile
│   │   └── MobileNav.tsx                # Responsive slide-over drawer
│   ├── components/
│   │   ├── ui/
│   │   │   ├── Button.tsx               # Primary, secondary, outline, destructive variants
│   │   │   ├── Input.tsx                # Accessible text/number input with 422 error display
│   │   │   ├── Select.tsx               # Accessible dropdown selector with 422 error display
│   │   │   ├── Modal.tsx                # Accessible modal overlay with backdrop & Esc key
│   │   │   ├── ConfirmDialog.tsx        # Confirmation modal for destructive actions
│   │   │   ├── StatusBadge.tsx          # Multi-state badge with text + icon (non-color dependent)
│   │   │   └── ErrorAlert.tsx           # Banner for 403/409/500/network alerts
│   │   └── data/
│   │       ├── DataTable.tsx            # Sortable, searchable, paginated table with skeletons
│   │       └── Pagination.tsx           # Page navigation consuming backend pagination meta
│   ├── features/
│   │   ├── auth/
│   │   │   ├── LoginPage.tsx            # Login form + demo credentials quick-picker
│   │   │   └── DemoAccounts.tsx         # One-click fill buttons for 4 seeded accounts
│   │   ├── dashboard/
│   │   │   ├── DashboardPage.tsx        # Overview cards, quick links, active term card
│   │   │   └── StatCard.tsx             # Metric card with icons and trends
│   │   ├── students/
│   │   │   ├── StudentsPage.tsx         # Flagship table with search, filters, pagination
│   │   │   ├── StudentDetailModal.tsx   # Demographic and enrollment details
│   │   │   ├── StudentFormModal.tsx     # Create/edit student with 422 error feedback
│   │   │   └── useStudents.ts           # Query/mutation hooks
│   │   ├── programs/
│   │   │   ├── ProgramsPage.tsx         # Degree programs list & student enrollment count
│   │   │   └── ProgramFormModal.tsx     # Program create/edit modal
│   │   ├── courses/
│   │   │   ├── CoursesPage.tsx          # Course catalog with department filters
│   │   │   └── CourseFormModal.tsx      # Course create/edit modal
│   │   ├── terms/
│   │   │   ├── TermsPage.tsx            # Academic calendar and active term management
│   │   │   └── TermFormModal.tsx        # Academic term create/edit modal
│   │   ├── offerings/
│   │   │   ├── OfferingsPage.tsx        # Course offerings with live seat capacity tracking
│   │   │   ├── OfferingRosterModal.tsx  # Enrolled student roster for offering
│   │   │   └── OfferingFormModal.tsx    # Offering creation modal
│   │   ├── enrollments/
│   │   │   ├── EnrollmentsPage.tsx      # Multi-role enrollment table + student course cart
│   │   │   ├── EnrollModal.tsx          # Course enrollment modal with 409 capacity check
│   │   │   └── DropConfirmModal.tsx     # Course drop confirmation
│   │   ├── grades/
│   │   │   ├── GradesPage.tsx           # Faculty grade submission sheet + student grades
│   │   │   └── GradeEntryModal.tsx      # Numeric grade input (1.00 - 5.00) & remarks
│   │   └── academic-record/
│   │       ├── AcademicRecordPage.tsx   # Transcript aggregate, Term GPA, CGPA, Honors
│   │       └── TranscriptPrintView.tsx  # Printable academic transcript view
│   ├── types/
│   │   ├── auth.ts                      # User, Role, LoginCredentials, AuthResponse
│   │   ├── academic.ts                  # Program, Course, AcademicTerm, CourseOffering
│   │   ├── student.ts                   # Student, StudentStatus, StudentQuery
│   │   ├── enrollment.ts                # Enrollment, EnrollmentStatus
│   │   └── grade.ts                     # Grade, AcademicRecord, TermSummary
│   └── utils/
│       ├── formatters.ts                # Date formatting, student number masks
│       └── gpa.ts                       # GPA grade scales and honors determination
```

---

## 3. Centralized API Client & Normalized Error Handling

### 3.1 Base Configuration (`src/api/client.ts`)
- Configures Axios with:
  - `baseURL`: `import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1'`
  - `timeout`: `15000` (15 seconds)
  - Headers: `Accept: application/json`, `Content-Type: application/json`
- **Request Interceptor**:
  - Automatically retrieves `sims_access_token` from `localStorage`.
  - Injects `Authorization: Bearer <token>` when present.
- **Response Interceptor**:
  - Unwraps response data payload directly.
  - Normalizes errors via `normalizeApiError(error)`.

### 3.2 Error Normalization Model (`src/api/errors.ts`)
The backend returns errors structured by `AllExceptionsFilter`:
```json
{
  "statusCode": 422,
  "message": "Validation failed",
  "errors": ["email: Must be a valid email address", "yearLevel: Year level cannot exceed 5"],
  "timestamp": "2026-09-12T02:00:00.000Z",
  "path": "/api/v1/students"
}
```

The frontend normalizes errors into an `AppError` class:
- `statusCode`: HTTP numeric status code (`400`, `401`, `403`, `404`, `409`, `422`, `500`).
- `message`: User-friendly primary error message.
- `fieldErrors`: Map of `Record<string, string>` parsed from `errors: ["field: constraint"]`.
- `isNetworkError`: Boolean indicating complete loss of backend connectivity.

**Specific Status Code Handling**:
- **401 Unauthorized**: Clears auth tokens and invokes `AuthContext.logout()`, navigating the user to `/login` with an expiration toast.
- **403 Forbidden**: Renders inline permission error or redirects to `/dashboard` with an access denied alert.
- **409 Conflict**: Returns actionable message (e.g., "Student is already enrolled in this offering", "Section has reached maximum capacity of 30").
- **422 Unprocessable Entity**: Maps `fieldErrors` directly to individual form inputs, highlighting fields in red with error messages while keeping all user inputs untouched.

---

## 4. Authentication, RBAC & Adaptive Navigation

### 4.1 Seeded Credentials & Demo Switcher
The login view provides one-click quick-fill credentials for demonstration and grading:
- **Administrator**: `admin@sims.edu` / `Password123!` (Role: `ADMIN`)
- **Registrar**: `registrar@sims.edu` / `Password123!` (Role: `REGISTRAR`)
- **Instructor**: `instructor@sims.edu` / `Password123!` (Role: `INSTRUCTOR`)
- **Student**: `student.demo@sims.edu` / `Password123!` (Role: `STUDENT`)

### 4.2 Role-Based Access Control (RBAC) Matrix

| Navigation Item | Route | Admin | Registrar | Instructor | Student |
|---|---|:---:|:---:|:---:|:---:|
| **Dashboard** | `/dashboard` | View All KPIs | View Academic KPIs | View Teaching KPIs | View Student Overview |
| **Students** | `/students` | Full CRUD | Full CRUD | View List & Rosters | Hidden (403 if accessed) |
| **Programs** | `/programs` | Full CRUD | Full CRUD | View Only | View Only |
| **Courses** | `/courses` | Full CRUD | Full CRUD | View Only | View Only |
| **Academic Terms** | `/terms` | Full CRUD | Full CRUD | View Only | View Only |
| **Course Offerings** | `/offerings` | Full CRUD | Full CRUD | View Assigned | View Available |
| **Enrollments** | `/enrollments` | Manage All | Manage All | View Roster | View & Self-Enroll / Drop |
| **Grades** | `/grades` | Full Access | Full Access | Submit / Edit Assigned | View Own Grades |
| **Academic Record** | `/academic-record` | Search Any | Search Any | View Assigned | View Own Record |

---

## 5. Flagship Screen Specification: Students (`/students`)

To satisfy laboratory assessment standards, the Students view provides:
1. **Multi-Field Search**: Real-time debounced query searching across `studentNumber`, `firstName`, `lastName`, and `email`.
2. **Multi-Filter Support**: Independent and combinable dropdown filters:
   - Program filter (`programId`)
   - Year Level filter (`yearLevel`: 1, 2, 3, 4, 5)
   - Status filter (`status`: `ACTIVE`, `INACTIVE`, `GRADUATED`, `SUSPENDED`)
3. **Server-Driven Sorting**: Column headers with sort direction indicators (`asc` / `desc`) for `studentNumber`, `lastName`, `firstName`, `yearLevel`, and `status`.
4. **Server Pagination**: Consumes backend `meta` (`total`, `page`, `limit`, `totalPages`, `hasNextPage`, `hasPrevPage`). Page size selector (10, 25, 50).
5. **Create & Edit Modals**:
   - Fields: `studentNumber`, `firstName`, `lastName`, `email`, `yearLevel`, `programId`, `status`.
   - On `422`: Form highlights invalid fields with server-supplied validation text without wiping user input.
   - On `409`: Displays duplicate student number conflict alert.
6. **Deactivation Flow**:
   - Click "Deactivate" opens `<ConfirmDialog>`.
   - On confirmation, executes `DELETE /students/:id` which marks the student `INACTIVE` if enrollments exist, preserving academic history.

---

## 6. Academic Workflows Specification

### 6.1 Course Offerings & Seat Capacity (`/offerings`)
- Displays section code, term name, course title, units, instructor name, schedule, room, and enrollment progress bar (`enrolledCount / capacity`).
- Displays "FULL" badge when `availableSeats === 0`.
- Includes "View Roster" button opening a modal list of enrolled students for that offering.

### 6.2 Enrollments & Self-Service Registration (`/enrollments`)
- **Student View**:
  - Displays currently enrolled courses with units and status.
  - "Register for Course" button opens available offerings for the active term.
  - Submitting enrollment triggers `POST /enrollments`.
  - Gracefully displays `409 Conflict` if already enrolled or offering is at full capacity.
  - "Drop Course" button triggers confirmation dialog and executes `PATCH /enrollments/:id` with `status: 'DROPPED'`.
- **Admin / Registrar View**:
  - View all enrollments with student, offering, term, and status filters.
  - Manual enrollment entry and administrative drop.

### 6.3 Grade Management (`/grades`)
- **Instructor View**:
  - Offering selector (only shows offerings assigned to the logged-in instructor).
  - Grade roster sheet with numeric grade input (1.00, 1.25, 1.50, 1.75, 2.00, 2.25, 2.50, 2.75, 3.00, 5.00).
  - Auto-preview of letter grade and remarks based on institutional grading scale.
  - Submitting grade automatically transitions enrollment status to `COMPLETED`.
- **Student View**:
  - Official grade slip view of all completed courses with term breakdowns and GPA.

### 6.4 Academic Record Aggregate (`/academic-record`)
- Consumes `GET /students/:studentId/academic-record`.
- Features:
  - Header: Student demographics, student number, degree program, cumulative GPA, and honors standing badge.
  - Terms breakdown: Accordion/cards showing each semester's courses, credits, numeric/letter grades, remarks, and Term GPA.
  - Print-friendly stylesheet for generating official academic transcripts.

---

## 7. State Invalidation & Cache Strategy

TanStack Query v5 guarantees immediate UI synchronization:
- **`['students']`**: Invalidated on Student create, update, or deactivation.
- **`['programs']`, `['courses']`, `['academic-terms']`**: 2-minute stale time, invalidated on reference data mutations.
- **`['course-offerings']`**: Invalidated on offering mutation and enrollment creation/drop (to update live seat count).
- **`['enrollments']`**: Invalidated on enrollment create, drop, or grade completion.
- **`['grades']`**: Invalidated on grade submission or edit.
- **`['academic-record']`**: Invalidated on grade submission/update and enrollment modifications.

---

## 8. Verification & Quality Assurance Plan

1. **Static Quality Check**:
   - `pnpm --filter frontend build` must complete with zero TypeScript compilation errors.
2. **Automated Unit & Integration Tests**:
   - Central API client tests (request bearer token attachment, 401 logout, 422 error normalization).
   - Auth context test (login, logout, session restoration).
   - Role guard test (ensures student cannot access admin routes).
   - Students list query parameter synchronization (search, filter, pagination).
3. **Live End-to-End Verification**:
   - Execute verification flows against the running NestJS API (`http://localhost:3000/api/v1`) using all 4 roles (`ADMIN`, `REGISTRAR`, `INSTRUCTOR`, `STUDENT`).
