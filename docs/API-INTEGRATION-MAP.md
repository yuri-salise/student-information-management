# SIMS API Integration Map & Contract Specification

## 1. Architectural Foundation & Protocol Rules

| Parameter | Specification |
|---|---|
| **Base API URL** | `http://localhost:3000/api/v1` |
| **OpenAPI / Swagger UI** | `http://localhost:3000/api/docs` |
| **Authentication Scheme** | HTTP Bearer Token (`Authorization: Bearer <accessToken>`) |
| **Data Format** | JSON (`Content-Type: application/json; charset=utf-8`) |
| **Authoritative Tier** | Backend (`backend/`) is authoritative for all data, business logic, validation, authentication, and authorization. Frontend (`frontend/`) is a pure client. |

---

## 2. Standard Envelopes & Error Contracts

### 2.1 Standard Pagination Envelope (`PaginatedResult<T>`)
Collection resources return the following envelope structure:
```json
{
  "data": [ ... ],
  "meta": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

### 2.2 Standard Error Response Envelope
Every non-2xx response is intercepted and normalized by `AllExceptionsFilter`:
```json
{
  "statusCode": 422,
  "message": "Validation failed",
  "errors": [
    "email: Must be a valid email address",
    "yearLevel: Year level cannot exceed 5"
  ],
  "timestamp": "2026-09-11T14:15:00.000Z",
  "path": "/api/v1/students"
}
```

### 2.3 Status Code Semantics
* `200 OK`: Successful resource retrieval, update, or soft action.
* `201 Created`: Resource successfully created.
* `204 No Content`: Successful operation with empty body.
* `400 Bad Request`: Malformed parameters or unparseable JSON.
* `401 Unauthorized`: Missing, expired, or invalid JWT access token. Triggers frontend auth purge and redirect to `/login`.
* `403 Forbidden`: Authenticated user lacks required role or violated object-level ownership (`StudentIsolationGuard`).
* `404 Not Found`: Target entity ID does not exist.
* `409 Conflict`: Uniqueness violation (e.g., duplicate student number, duplicate enrollment, offering at full capacity).
* `422 Unprocessable Entity`: Validation failure on input DTO fields (`class-validator`). Maps directly to form field error displays.
* `500 Internal Server Error`: Unexpected server fault. Sensitive database error details and stack traces are suppressed.

---

## 3. Endpoints to Frontend Screen Integration Map

### 3.1 Authentication & Session (`/api/v1/auth`)

| Endpoint | Method | Required Roles | Description | Target Frontend Screen / Component |
|---|---|---|---|---|
| `/auth/login` | `POST` | Public | Authenticates credentials; returns `{ accessToken, user }` | `LoginPage.tsx` |
| `/auth/logout` | `POST` | All Authenticated | Terminates session | App Shell Header / Logout button |
| `/auth/me` | `GET` | All Authenticated | Returns current authenticated user and linked `student` record | `AuthContext.tsx` on mount/refresh |

#### `POST /auth/login`
- **Request Body**:
  ```json
  {
    "email": "admin@sims.edu",
    "password": "Password123!"
  }
  ```
- **Response (200)**:
  ```json
  {
    "accessToken": "eyJhbGciOi...",
    "user": {
      "id": "uuid",
      "email": "admin@sims.edu",
      "role": "ADMIN",
      "firstName": "System",
      "lastName": "Administrator",
      "isActive": true,
      "student": null
    }
  }
  ```
- **Errors**: `401 Unauthorized` (Invalid credentials), `422 Unprocessable Entity` (Bad email format/empty password).

---

### 3.2 User Accounts & Faculty Management (`/api/v1/users`)

| Endpoint | Method | Required Roles | Description | Target Frontend Screen / Component |
|---|---|---|---|---|
| `/users` | `GET` | `ADMIN`, `REGISTRAR` | Paginated user accounts catalog with `role`, `isActive`, `search`, and pagination | `UsersPage.tsx`, Faculty selection |
| `/users/:id` | `GET` | `ADMIN`, `REGISTRAR` | Get user profile details by UUID | User details modal |
| `/users` | `POST` | `ADMIN`, `REGISTRAR` | Create user account (`INSTRUCTOR`, `STUDENT`, `REGISTRAR`, `ADMIN`) | `UserFormModal.tsx` |
| `/users/:id` | `PATCH` | `ADMIN`, `REGISTRAR` | Update user name, email, role, or password | Edit User Modal |
| `/users/:id/status` | `PATCH` | `ADMIN`, `REGISTRAR` | Toggle active status (activate/deactivate) | Toggle button / Confirm Dialog |
| `/users/students/:studentId/provision` | `POST` | `ADMIN`, `REGISTRAR` | Provision login user account for a student | `ProvisionAccountModal.tsx` |

---

### 3.3 Degree Programs (`/api/v1/programs`)

| Endpoint | Method | Required Roles | Description | Target Frontend Screen |
|---|---|---|---|---|
| `/programs` | `GET` | All Authenticated | List all programs with enrolled student count (`_count.students`). Supports `?search=` | `ProgramsPage.tsx`, Program dropdowns in Student form |
| `/programs/:id` | `GET` | All Authenticated | Program details by UUID | `ProgramDetailPage.tsx` |
| `/programs` | `POST` | `ADMIN`, `REGISTRAR` | Create degree program | Create Program Modal |
| `/programs/:id` | `PATCH` | `ADMIN`, `REGISTRAR` | Update degree program | Edit Program Modal |
| `/programs/:id` | `DELETE` | `ADMIN` | Delete program (blocked if students enrolled) | Programs list action |

---

### 3.3 Courses (`/api/v1/courses`)

| Endpoint | Method | Required Roles | Description | Target Frontend Screen |
|---|---|---|---|---|
| `/courses` | `GET` | All Authenticated | Paginated courses with `search`, `department`, `page`, `limit`, `sortBy`, `sortOrder` | `CoursesPage.tsx` |
| `/courses/:id` | `GET` | All Authenticated | Course details with offering count | `CourseDetailPage.tsx` |
| `/courses` | `POST` | `ADMIN`, `REGISTRAR` | Create course | Create Course Modal |
| `/courses/:id` | `PATCH` | `ADMIN`, `REGISTRAR` | Update course | Edit Course Modal |
| `/courses/:id` | `DELETE` | `ADMIN` | Delete course (blocked if offerings exist) | Courses list action |

---

### 3.4 Academic Terms (`/api/v1/academic-terms`)

| Endpoint | Method | Required Roles | Description | Target Frontend Screen |
|---|---|---|---|---|
| `/academic-terms` | `GET` | All Authenticated | List all terms ordered by start date | `AcademicTermsPage.tsx`, Term Selectors |
| `/academic-terms/current` | `GET` | All Authenticated | Retrieve currently active academic term | Dashboard Banner, Enrollment Defaults |
| `/academic-terms/:id` | `GET` | All Authenticated | Academic term details | Academic Term Detail |
| `/academic-terms` | `POST` | `ADMIN`, `REGISTRAR` | Create term (supports `isCurrent` toggle) | Create Term Modal |
| `/academic-terms/:id` | `PATCH` | `ADMIN`, `REGISTRAR` | Update term (unsets prior current term if `isCurrent: true`) | Edit Term Modal |
| `/academic-terms/:id` | `DELETE` | `ADMIN` | Delete term (blocked if offerings exist) | Terms list action |

---

### 3.5 Students Collection & Resource (`/api/v1/students`) — Flagship Entity

| Endpoint | Method | Required Roles | Description | Target Frontend Screen |
|---|---|---|---|---|
| `/students` | `GET` | `ADMIN`, `REGISTRAR`, `INSTRUCTOR` | Search (`search`), Filter (`programId`, `status`, `yearLevel`, `portalLogin`), Sort (`sortBy`, `sortOrder`), Paginate (`page`, `limit`) | `StudentsPage.tsx` (Flagship Table) |
| `/students/:id` | `GET` | `ADMIN`, `REGISTRAR`, `INSTRUCTOR`, `STUDENT` | Single student detail. **Guarded by `StudentIsolationGuard`** | `StudentDetailPage.tsx`, Student Profile |
| `/students` | `POST` | `ADMIN`, `REGISTRAR` | Register new student | `StudentCreateModal.tsx` |
| `/students/:id` | `PATCH` | `ADMIN`, `REGISTRAR` | Update student profile | `StudentEditModal.tsx` |
| `/students/:id/account` | `POST` | `ADMIN`, `REGISTRAR` | Provision student portal login account | `ProvisionAccountModal.tsx` |
| `/students/:id` | `DELETE` | `ADMIN`, `REGISTRAR` | Deactivates if student has enrollments (`status: 'INACTIVE'`); hard-deletes if 0 enrollments | `StudentsPage.tsx` Deactivate Action |

#### `GET /students` Query Parameters:
* `search`: Matches against `studentNumber`, `firstName`, `lastName`, `email`.
* `programId`: Filters by program UUID.
* `status`: Filters by `ACTIVE`, `INACTIVE`, `GRADUATED`, `SUSPENDED`.
* `yearLevel`: Filters by integer `1`, `2`, `3`, `4`, `5`.
* `sortBy`: `studentNumber` (default), `lastName`, `firstName`, `yearLevel`, `status`, `createdAt`.
* `sortOrder`: `asc` (default) or `desc`.
* `page`: 1-indexed page number (default 1).
* `limit`: Items per page (default 10, max 100).

---

### 3.6 Course Offerings (`/api/v1/course-offerings`)

| Endpoint | Method | Required Roles | Description | Target Frontend Screen |
|---|---|---|---|---|
| `/course-offerings` | `GET` | All Authenticated | Paginated offerings with dynamic capacity tracking (`capacity`, `enrolledCount`, `availableSeats`, `isFull`). Filters: `termId`, `courseId`, `instructorId`, `search` | `CourseOfferingsPage.tsx`, Enrollment Offering Selector |
| `/course-offerings/:id` | `GET` | All Authenticated | Offering details including roster of enrolled students | `CourseOfferingDetailPage.tsx` |
| `/course-offerings` | `POST` | `ADMIN`, `REGISTRAR` | Create offering (uniqueness on `courseId + termId + section`) | Create Offering Modal |
| `/course-offerings/:id` | `PATCH` | `ADMIN`, `REGISTRAR` | Update section, instructor, capacity, schedule, room | Edit Offering Modal |
| `/course-offerings/:id` | `DELETE` | `ADMIN` | Delete offering (blocked if enrollments exist) | Offerings list action |

---

### 3.7 Enrollments (`/api/v1/enrollments`)

| Endpoint | Method | Required Roles | Description | Target Frontend Screen |
|---|---|---|---|---|
| `/enrollments` | `GET` | All Roles (`STUDENT` restricted to own records) | Paginated list. Filters: `studentId`, `courseOfferingId`, `termId`, `status` | `EnrollmentsPage.tsx`, Student "My Courses" |
| `/enrollments/:id` | `GET` | All Roles (`STUDENT` restricted to own record) | Enrollment details with grade | Enrollment Detail View |
| `/enrollments` | `POST` | `ADMIN`, `REGISTRAR`, `STUDENT` | Enroll student into offering. **Enforces duplicate rejection (409) and capacity limit (409)** | Enroll Student Modal, Course Registration |
| `/enrollments/:id` | `PATCH` | `ADMIN`, `REGISTRAR`, `STUDENT` | Update enrollment status (students may only DROP) | Drop Course Confirmation Dialog |
| `/enrollments/:id` | `DELETE` | `ADMIN`, `REGISTRAR` | Delete enrollment (blocked if grade exists) | Enrollments list action |

---

### 3.8 Grades (`/api/v1/grades`)

| Endpoint | Method | Required Roles | Description | Target Frontend Screen |
|---|---|---|---|---|
| `/grades` | `GET` | All Roles (`STUDENT` restricted to own records) | Paginated grades list. Instructors filter by assigned offerings | `GradesPage.tsx`, Student "My Grades" |
| `/grades/:id` | `GET` | All Roles (`STUDENT` restricted to own record) | Single grade details | Grade Detail Modal |
| `/grades` | `POST` | `ADMIN`, `REGISTRAR`, `INSTRUCTOR` | Submit grade. **Instructors restricted to assigned offerings (403)**. Marks enrollment as `COMPLETED` | Instructor Grade Submission Sheet |
| `/grades/:id` | `PATCH` | `ADMIN`, `REGISTRAR`, `INSTRUCTOR` | Update grade. **Instructors restricted to assigned offerings (403)** | Grade Edit Modal |

---

### 3.9 Student Academic Record Aggregate (`/api/v1/students/:studentId/academic-record`)

| Endpoint | Method | Required Roles | Description | Target Frontend Screen |
|---|---|---|---|---|
| `/students/:studentId/academic-record` | `GET` | `ADMIN`, `REGISTRAR`, `STUDENT` | Aggregated transcript by term with Term GPA, Cumulative GPA, units earned, and honors standing. **Object-level guarded via `StudentIsolationGuard` (403)** | `AcademicRecordPage.tsx` / Printable Transcript |

#### Aggregate Response Schema:
```json
{
  "studentId": "uuid",
  "studentNumber": "2024-00001",
  "fullName": "Juan Dela Cruz",
  "email": "student.demo@sims.edu",
  "programCode": "BSCS",
  "programName": "Bachelor of Science in Computer Science",
  "yearLevel": 3,
  "status": "ACTIVE",
  "terms": [
    {
      "termId": "uuid",
      "termCode": "2024-2025-1S",
      "termName": "1st Semester A.Y. 2024-2025",
      "academicYear": "2024-2025",
      "semester": "1st",
      "courses": [
        {
          "courseCode": "CS102",
          "courseTitle": "Computer Programming 1",
          "credits": 3,
          "section": "CS-1B",
          "numericGrade": 1.25,
          "letterGrade": "A",
          "remarks": "Superior",
          "status": "COMPLETED"
        }
      ],
      "termCreditsAttempted": 3,
      "termCreditsEarned": 3,
      "termGpa": 1.25
    }
  ],
  "summary": {
    "totalCreditsAttempted": 3,
    "totalCreditsEarned": 3,
    "cumulativeGpa": 1.25,
    "academicStanding": "Dean's List (First Honors)"
  }
}
```

---

## 4. Role-Based Access Control (RBAC) Matrix

| Resource & Operation | Admin | Registrar | Instructor | Student |
|---|:---:|:---:|:---:|:---:|
| **Auth: Login / Logout / Me** | Yes | Yes | Yes | Yes |
| **Programs: Read** | Yes | Yes | Yes | Yes |
| **Programs: Create / Update** | Yes | Yes | No | No |
| **Programs: Delete** | Yes | No | No | No |
| **Courses: Read** | Yes | Yes | Yes | Yes |
| **Courses: Create / Update** | Yes | Yes | No | No |
| **Courses: Delete** | Yes | No | No | No |
| **Terms: Read / Current** | Yes | Yes | Yes | Yes |
| **Terms: Create / Update / Delete** | Yes | Yes (Update/Create) | No | No |
| **Students: Read Collection** | Yes | Yes | Yes | No (403) |
| **Students: Read Detail** | Yes | Yes | Yes | Own Only (403 if tampered) |
| **Students: Create / Update / Deactivate** | Yes | Yes | No | No |
| **Offerings: Read / Roster** | Yes | Yes | Yes | Yes |
| **Offerings: Create / Update / Delete** | Yes | Yes (Update/Create) | No | No |
| **Enrollments: Read** | Yes | Yes | Yes | Own Only |
| **Enrollments: Create** | Yes | Yes | No | Self Only |
| **Enrollments: Drop** | Yes | Yes | No | Self Only |
| **Grades: Read** | Yes | Yes | Assigned Offerings | Own Only |
| **Grades: Submit / Update** | Yes | Yes | Assigned Offerings Only (403 otherwise) | No (403) |
| **Academic Record Aggregate** | Yes | Yes | Yes | Own Only (403 if tampered) |
