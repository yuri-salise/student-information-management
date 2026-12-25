# Student Information Management System — Implementation Plan

## 1. Project Goal

Build a full client-server Student Information Management System as two independently runnable applications:

- `backend/` — NestJS REST API, relational database, authentication, authorization, validation, testing, Swagger/OpenAPI.
- `frontend/` — React client application that consumes the backend API over HTTP and never accesses the database directly.

The backend is the authoritative source of academic data, validation, authentication, authorization, and business rules. The frontend is a pure client.

## 2. Current Implementation Status & Progress Tracker

| Phase | Description | Status | Evidence / Notes |
|---|---|---|---|
| **Phase B1** | Backend Bootstrap | **COMPLETED** | NestJS 12, TS strict, `@prisma/client`, `@prisma/adapter-pg`, `pg`, `class-validator`, `bcrypt`, `@nestjs/swagger` installed. |
| **Phase B2** | Database & ERD | **COMPLETED** | PostgreSQL 17 in dedicated Docker container (`sims-postgres` on `localhost:5433`, fallback on `localhost:5432`). Schema pushed, 100 students, 20 courses, 2 terms, 20 offerings, 200 enrollments, 100 grades seeded. [`docs/ERD.md`](./docs/ERD.md) created. |
| **Phase F2** | React Client Bootstrap | **COMPLETED** | Vite + React 19 + TypeScript, `react-router-dom`, `@tanstack/react-query`, `axios`, `lucide-react` installed. `npm run build` passes. |
| **Phase B3** | Authentication | **COMPLETED** | JWT strategy, bcrypt hashing, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`. Verified with live HTTP tests. Vitest suite passing. |
| **Phase B4** | Authorization & Guards | **COMPLETED** | Roles (`ADMIN`, `REGISTRAR`, `INSTRUCTOR`, `STUDENT`), `@Roles()`, `RolesGuard`, `StudentIsolationGuard`. |
| **Phase B8** | Swagger & API Collection | **COMPLETED** | OpenAPI 3.0 documentation mounted at `/api/docs`, exported [`docs/openapi.json`](./docs/openapi.json), and [`docs/sims-api-collection.postman_collection.json`](./docs/sims-api-collection.postman_collection.json). |
| **Phase B5** | Core Resources CRUD (Phase 4) | **COMPLETED** | Programs, Courses, Academic Terms, Students with search/filter/sort/pagination. |
| **Phase B6** | Academic Transactions (Phase 6) | **COMPLETED** | Course Offerings (capacity tracking), Enrollments (duplicate prevention & capacity check), Grades, Academic Record aggregate. |
| **Phase B7** | Collection Features (Phase 7) | **COMPLETED** | Pagination metadata (`meta`: `total`, `page`, `limit`, `totalPages`, `hasNextPage`, `hasPrevPage`), multi-field search, filters. |
| **Phase B9** | Backend Testing (Phase 5) | **COMPLETED** | Vitest test suite passing: 27 unit tests across 7 test suites, live HTTP verification script passing 100%. |
| **Phase F3** | Central API Client & Auth | **COMPLETED** | Centralized Axios client (`apiClient`), token injection, 401 purge/redirect, 422 error mapper (`AppError`), `AuthContext`, session restoration (`GET /auth/me`), and demo account quick switcher. |
| **Phase F4–F7** | Frontend Screens & Polish | **COMPLETED** | Adaptive AppShell, Dashboard KPIs, Students flagship table/modals, Programs, Courses, Terms, Offerings with capacity bars, Enrollments self-service & drop, Grades sheet, Academic Record transcript with print stylesheet. |
| **Phase F8–F9** | E2E & Final Verification | **COMPLETED** | Vitest error normalization suite (7/7 passing), backend test suite (27/27 passing), zero TS errors, live HTTP integration tested on all 4 seeded roles, full documentation (`README.md`, `docs/API-INTEGRATION-MAP.md`). |

## 3. Source-of-Truth Rules

1. The laboratory PDFs are the assessment contract.
2. The backend API contract is the source of truth for frontend implementation.
3. Do not invent endpoints, fields, roles, response shapes, or permissions when the actual backend/OpenAPI contract is available.
4. The frontend must call the real API; no hardcoded/mock academic data for core screens.
5. The frontend must never connect directly to PostgreSQL/MySQL/SQLite/etc.
6. Client-side role checks are UX only; backend authorization remains the security boundary.

## 3. Recommended Repository Structure

```text
student-information-system/
├── backend/
│   ├── src/
│   │   ├── common/
│   │   │   ├── decorators/
│   │   │   ├── filters/
│   │   │   ├── guards/
│   │   │   ├── interceptors/
│   │   │   ├── pipes/
│   │   │   └── types/
│   │   ├── config/
│   │   ├── database/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── students/
│   │   ├── programs/
│   │   ├── courses/
│   │   ├── academic-terms/
│   │   ├── course-offerings/
│   │   ├── enrollments/
│   │   ├── grades/
│   │   ├── academic-records/
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── prisma/ or migrations/
│   ├── test/
│   ├── docs/
│   ├── .env.example
│   ├── package.json
│   └── README.md
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── routes/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── dashboard/
│   │   │   ├── students/
│   │   │   ├── programs/
│   │   │   ├── courses/
│   │   │   ├── academic-terms/
│   │   │   ├── course-offerings/
│   │   │   ├── enrollments/
│   │   │   ├── grades/
│   │   │   └── academic-records/
│   │   ├── api/
│   │   │   ├── client.ts
│   │   │   ├── errors.ts
│   │   │   └── resources/
│   │   ├── hooks/
│   │   ├── stores/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── styles/
│   │   └── main.tsx
│   ├── tests/
│   ├── public/
│   ├── .env.example
│   ├── package.json
│   └── README.md
│
├── docs/
│   ├── ERD.md or ERD.png
│   ├── API-INTEGRATION-MAP.md
│   ├── ARCHITECTURE.md
│   ├── AI-DEVELOPMENT-LOG.md
│   └── DEMO-CHECKLIST.md
│
├── AGENTS.md
├── IMPLEMENTATION_PLAN.md
└── README.md
```

## 4. Architecture

### Backend

Use NestJS with a modular, feature-oriented structure:

`Controller -> Service -> Repository/ORM -> Database`

Cross-cutting concerns belong in common infrastructure:

- authentication guards
- role guards/decorators
- object-level authorization checks
- validation pipes
- exception filters / normalized error handling
- configuration
- logging

Use a relational DB with Prisma ORM:
- **Dedicated Docker Container**: `postgres:17-alpine` managed via [`docker-compose.yml`](./docker-compose.yml), exposed on host port `5433:5432` (`localhost:5433/sims_db`).
- **Local Fallback**: Windows PostgreSQL 17 on `localhost:5432/sims_db` (using same credentials: `postgres:<your-password>`).
- **Connection pooling**: Managed via `@prisma/adapter-pg` and `pg.Pool`.


### Frontend

Use React as a client-only application. Recommended stack:

- React + TypeScript
- React Router for routing
- TanStack Query for server/API state
- React Hook Form + Zod for form UX validation
- Axios or fetch behind one centralized API client
- A small consistent UI system using CSS modules/plain CSS or an approved component library
- Vitest + Testing Library for unit/component tests
- Playwright for critical E2E flows

Do not add libraries unless they solve a demonstrated problem.

## 5. Domain Model

Minimum backend entities:

- Users
- Roles
- Students
- Programs
- Courses
- Academic Terms
- Course Offerings
- Enrollments
- Grades
- Academic Record (aggregated/read model)

Required integrity rules include unique student number, unique course code, valid foreign keys, and prevention of duplicate enrollment in the same course offering.

Minimum demonstration seed targets from the laboratory:

- 5 users
- 3 programs
- 100 students
- 20 courses
- 2 academic terms
- 20 course offerings
- 200 enrollments
- 100 grades

## 6. Required Roles

- Administrator — full system administration.
- Registrar/Staff — student and academic management according to permissions.
- Instructor — assigned offerings and authorized grade workflows.
- Student — own profile, enrollments, grades, and academic record only.

The exact permission matrix must be implemented from the backend contract, not guessed from the UI.

## 7. Backend Implementation Phases

### Phase B1 — Project Bootstrap

- Initialize NestJS + TypeScript.
- Configure environment variables.
- Configure formatting/linting/testing.
- Add database integration.
- Add `/api/v1` global prefix.
- Add `/health` or equivalent readiness check if useful.
- Establish error-response conventions.

**Gate:** API boots and database connection succeeds.

### Phase B2 — Database & ERD

- Design normalized schema.
- Add migrations.
- Add indexes for common searches/foreign keys.
- Add constraints for uniqueness and duplicate enrollment prevention.
- Add seed/factory scripts.
- Produce ERD.

**Gate:** database can be recreated from repository files and seeded reproducibly.

### Phase B3 — Authentication

- Password hashing.
- Login.
- Protected routes.
- Current-user endpoint.
- Logout/token invalidation according to chosen strategy.
- Never return password hashes or secrets.

**Gate:** valid login succeeds and unauthenticated access is rejected.

### Phase B4 — Authorization

- Role-based route authorization.
- Object-level authorization.
- Student isolation for profile, enrollment, grade, and academic record access.
- Instructor grade permissions limited to authorized offerings/enrollments.

**Gate:** restricted roles receive 403/equivalent; ID tampering cannot expose another student's protected data.

### Phase B5 — Core Resources

Implement validated CRUD for:

- Programs
- Students
- Courses
- Academic Terms

**Gate:** success, validation, duplicate, not-found, and forbidden scenarios work.

### Phase B6 — Academic Transactions

Implement:

- Course Offerings
- Enrollments
- Grades
- Academic Record aggregation

Protect business invariants in services/database constraints, not only in controllers.

**Gate:** complete academic workflow works with real persisted data.

### Phase B7 — Collection Features

For supported collection endpoints implement:

- search
- filtering
- sorting
- pagination
- pagination metadata

Never return unbounded collection data.

**Gate:** student collection satisfies the laboratory search/filter/sort/pagination demonstration.

### Phase B8 — API Documentation & Collection

- Swagger/OpenAPI at a predictable path such as `/api/docs`.
- Document auth, parameters, request/response schemas, validation and status codes.
- Prepare Postman/Bruno/Insomnia collection covering success and failure cases.

**Gate:** another developer can understand and exercise the API without reading implementation code.

### Phase B9 — Automated Tests

Minimum coverage areas:

- auth
- student creation/validation
- authorization/object-level access
- enrollment and duplicate prevention
- grades
- search/filter/sort/pagination

Run both positive and negative tests.

**Gate:** critical tests pass and output is documented.

## 8. Frontend Implementation Phases

### Phase F1 — Inspect Backend Contract First

Before writing feature UI:

1. Start backend.
2. Read Swagger/OpenAPI.
3. Identify base URL.
4. Confirm auth mechanism.
5. Confirm current-user response.
6. Confirm exact roles.
7. Confirm request/response/error schemas.
8. Confirm student query parameters and pagination metadata.

**Gate:** create `docs/API-INTEGRATION-MAP.md` before feature implementation.

### Phase F2 — React Bootstrap

- TypeScript React project.
- Environment-based API URL.
- Router.
- App shell/layout.
- Global error boundary.
- Styling foundation.
- Accessibility baseline.

**Gate:** frontend builds and runs independently.

### Phase F3 — API Client & Auth

Create one centralized client responsible for:

- base URL
- authentication credentials
- JSON parsing
- consistent error normalization
- 401 handling
- 403 handling
- 404/409/422/500 handling

Build:

- login
- logout
- current-user restoration
- protected routes
- role-aware navigation

**Gate:** real login/logout/current-user flow works against backend.

### Phase F4 — Dashboard & Reference Data

Build usable modules for:

- dashboard
- programs
- courses
- academic terms

Refresh/invalidate stale server data after mutations.

### Phase F5 — Students

Required student list behavior:

- backend search query
- at least two supported filters
- sorting where supported
- server-driven pagination
- create
- edit
- detail view
- delete/deactivate
- backend validation errors mapped to form fields
- confirmation for destructive actions

Use real backend data only.

**Gate:** full student demonstration passes using the backend.

### Phase F6 — Academic Transactions

Build:

- course offerings
- enrollments
- grades
- academic record

Show conflict/validation messages from backend, especially duplicate enrollment and forbidden actions.

### Phase F7 — UX Hardening

Every data screen should explicitly account for:

- initial loading
- background loading where applicable
- empty state
- successful mutation
- validation failure
- network failure
- unauthorized (401)
- forbidden (403)
- not found (404)
- conflict (409)
- server validation (422)
- unexpected server failure (500+)

Responsive check at desktop + narrow/mobile width.

### Phase F8 — Tests

Minimum frontend automated evidence:

- authentication flow
- API-integrated list/component
- form validation/server error
- protected route/authorization
- one critical E2E flow

Include at least one failure scenario.

### Phase F9 — Documentation & Demonstration

Complete:

- README
- API Integration Map
- Architecture Note
- AI Development Log
- screenshots/evidence
- test evidence
- final demo checklist

## 9. Cross-Cutting Engineering Rules

- TypeScript strictness should be enabled where practical.
- Validate all untrusted input at the backend boundary.
- Use DTOs and explicit schemas; do not expose ORM entities blindly.
- Prefer small services and modules over giant files.
- Avoid speculative abstractions.
- Keep endpoint strings centralized on the frontend.
- Keep API response/error handling centralized.
- Do not duplicate server state into multiple unrelated frontend stores.
- Do not put secrets in frontend environment variables; public frontend env vars are not secrets.
- Never commit real `.env` files, passwords, JWT signing secrets, private keys, or tokens.
- Never log passwords or access/refresh tokens.
- Never rely on frontend button hiding for security.

## 10. Required HTTP Behavior

Use resource-oriented `/api/v1` URLs and standard methods.

Core examples:

- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`
- `GET/POST /api/v1/students`
- `GET/PATCH/PUT/DELETE /api/v1/students/:id`
- equivalent resource CRUD for programs, courses, academic terms, course offerings
- `GET/POST /api/v1/enrollments`
- `GET/PATCH/DELETE /api/v1/enrollments/:id`
- `GET/POST /api/v1/grades`
- `GET/PUT/PATCH /api/v1/grades/:id`
- `GET /api/v1/students/:id/academic-record`

Expected statuses include 200, 201, 204, 400, 401, 403, 404, 409, 422, and 500 as appropriate.

## 11. Definition of Done

A feature is not complete until:

1. Requirements are mapped to an endpoint/use case.
2. Validation and authorization are implemented.
3. Positive and negative tests exist.
4. Swagger/OpenAPI is correct.
5. Frontend integration works against the real backend where applicable.
6. Loading/error/empty/forbidden states are handled.
7. Documentation is updated.
8. Code is formatted/linted.
9. No unused dependency or speculative abstraction remains.
10. The developer can explain the implementation.

## 12. Mandatory Final Demonstration Path

Backend:

1. Start API/database.
2. Authenticate.
3. Show protected endpoint rejecting unauthenticated request.
4. Create program.
5. Create valid student.
6. Reject duplicate/invalid student.
7. Retrieve/update student.
8. Search/filter/paginate/sort.
9. Create course and term.
10. Create offering.
11. Enroll student.
12. Prevent duplicate enrollment.
13. Create/update authorized grade.
14. Retrieve academic record.
15. Demonstrate forbidden role.
16. Demonstrate 404.
17. Show Swagger.
18. Show automated test results.

Frontend:

1. Show configured API base URL.
2. Invalid login.
3. Successful login + role.
4. Protected route.
5. Student list from API.
6. Search/filter/pagination.
7. Create + validation error.
8. Edit.
9. Delete/deactivate + confirmation.
10. Programs/Courses/Terms.
11. Course offering.
12. Enrollment + duplicate/conflict handling.
13. Authorized grade workflow.
14. Academic record.
15. Restricted-role/403 scenario.
16. Backend disconnect/network error state.
17. Responsive UI.
18. Explain architecture and AI-assisted workflow.

## 13. AI Development Workflow

Use the loop:

`UNDERSTAND -> INSPECT -> PLAN -> PROMPT -> GENERATE -> REVIEW -> TEST -> INTEGRATE -> DEBUG -> DOCUMENT`

AI output must be treated as a proposal. Never merge generated code that cannot be explained or verified.

Each significant AI-assisted change should record:

- task
- AI tool
- prompt summary
- result
- human review
- evidence (commit/test/screenshot/endpoint)
