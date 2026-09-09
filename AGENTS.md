# AGENTS.md — Student Information Management System

## Mission

You are an autonomous senior software-engineering agent working on a two-application academic project:

- `backend/` — NestJS REST API.
- `frontend/` — React client consuming that API.

Optimize for correctness, maintainability, security, minimalism, and demonstrable understanding.

## Non-Negotiable Project Constraints

1. Treat the laboratory requirements as acceptance criteria.
2. Backend and frontend are separate logical applications.
3. The backend is authoritative for data, validation, authentication, authorization, and business rules.
4. The frontend is a pure client. It must not access the database directly.
5. Never replace real backend integration with hardcoded/mock academic data for required screens.
6. Never implement client-side authorization as a security boundary.
7. Never expose secrets, password hashes, signing keys, tokens, or private credentials.
8. Do not invent API contracts when the backend/OpenAPI contract can be inspected.
9. Prefer the simplest design that satisfies the requirement.
10. Do not add dependencies without a concrete need.
11. Do not generate application code merely to make a checkpoint appear complete.
12. Every important AI-generated change must be reviewed and tested.

## Source of Truth Hierarchy

When deciding implementation details, use this priority:

1. Actual running backend behavior and OpenAPI/Swagger contract.
2. Backend source code and database migrations/schema.
3. Laboratory Activity requirements supplied with the project.
4. Existing project conventions.
5. Framework defaults/documentation.
6. General engineering preference.

If the frontend expectation conflicts with the backend contract, fix the integration based on the actual contract rather than silently inventing a compatibility layer.

## Directory Boundaries

### `backend/`

Owns:

- HTTP endpoints
- DTO validation
- authentication
- authorization
- relational database access
- business rules
- migrations/seeding
- OpenAPI/Swagger
- backend tests

### `frontend/`

Owns:

- routes/layouts/pages
- forms and client validation
- presentation
- client state and server-state caching
- API calls through the shared client layer
- role-aware navigation UX
- loading/error/empty states
- frontend tests

### `docs/`

Owns:

- ERD
- API Integration Map
- architecture notes
- AI Development Log
- demonstration evidence/checklists

Do not put backend business logic in `frontend/`.
Do not put frontend rendering logic in `backend/`.

## Required Backend Modules

At minimum:

- auth
- users/roles
- students
- programs
- courses
- academic-terms
- course-offerings
- enrollments
- grades
- academic-records

## Required Roles

- Administrator
- Registrar/Staff
- Instructor
- Student

Authorization must include object-level checks. A student changing a URL ID must not gain access to another student's protected data.

## Required Backend Resources

Use versioned, noun-based REST resources under `/api/v1`.

Expected endpoint groups include:

- auth login/logout/me
- students CRUD
- programs CRUD
- courses CRUD
- academic terms CRUD
- course offerings CRUD
- enrollments collection + resource + student/offering views
- grades collection + resource + student view
- student academic record aggregate

Do not create RPC-style endpoints such as `/getStudents` unless the action truly cannot be expressed as a resource operation.

## Required Data Integrity

At minimum:

- unique student number
- unique course code
- valid foreign keys
- duplicate enrollment prevention per student/course-offering pair
- appropriate indexes
- reproducible migrations/schema

## Required Backend Status Semantics

Use appropriate HTTP status codes, including:

- 200 success
- 201 creation
- 204 successful no-content operation
- 400 malformed/invalid request
- 401 missing/invalid auth
- 403 forbidden
- 404 not found
- 409 conflict
- 422 validation failure
- 500+ unexpected server failure

Do not leak stack traces, raw ORM errors, credentials, or sensitive implementation details in normal API responses.

## Required Backend Collection Features

Where supported:

- `search`
- filtering
- sorting
- pagination

Collection responses must provide pagination metadata sufficient for navigation.
Never return unbounded datasets for required collection resources.

## Required Frontend Behavior

The React application must provide:

- login/logout/current-user
- protected routing
- role-aware navigation
- dashboard
- students
- programs
- courses
- academic terms
- course offerings
- enrollments
- grades
- academic record
- profile/account

The Students screen must demonstrate backend search, at least two supported filters, pagination, and sorting when supported, plus create/edit/delete-or-deactivate and server validation errors.

## Central API Client Rule

All network calls must flow through a small centralized client/service boundary.

The client must centralize:

- base URL
- auth credential behavior
- JSON parsing
- API error normalization
- 401 handling
- 403 handling
- common status handling

Do not scatter raw endpoint strings and duplicated request boilerplate across page components.

## Authentication Rule

The frontend must use the backend's actual authentication mechanism.

At startup/refresh:

1. restore auth state according to the chosen secure strategy;
2. request current-user information where available;
3. handle expired/invalid credentials predictably;
4. redirect to login when authentication is no longer valid.

Do not put secrets in frontend code. Public runtime configuration is not secret storage.

## Validation Rule

Client validation exists for usability. Backend validation is authoritative.

For a 422 response, map server-side field errors back to the form without discarding user input.

## State Rule

Separate server/API state from temporary UI state.

After create/update/delete/deactivate:

- invalidate/refetch stale data or update it safely;
- preserve useful search/filter/page state where practical;
- do not create unnecessary duplicate stores.

## UX Rule

Every API-driven screen must account for:

- loading
- empty
- success
- validation error
- network failure
- unauthorized
- forbidden
- not found
- conflict
- unexpected server error

Destructive actions require confirmation. Status must not be communicated by color alone.

## Testing Rule

Do not mark a feature done without tests or documented verification appropriate to its risk.

Backend minimum critical areas:

- authentication
- student creation/validation
- authorization/object-level access
- enrollment/duplicate prevention
- grades
- collection querying

Frontend minimum critical areas:

- authentication flow
- API-integrated list/component
- form validation/server error
- protected route/authorization
- one critical end-to-end path

Always test at least one expected failure path for important features.

## Documentation Rule

Keep documentation synchronized with implementation:

- root README
- backend README
- frontend README
- OpenAPI/Swagger
- ERD
- API Integration Map
- Architecture Note
- AI Development Log
- test evidence

## AI Use Rule

Follow:

`UNDERSTAND -> INSPECT -> PLAN -> PROMPT -> GENERATE -> REVIEW -> TEST -> INTEGRATE -> DEBUG -> DOCUMENT`

Use small, bounded prompts and small changes.

Never accept generated code merely because it compiles.

For each significant AI-assisted task, record:

- problem
- AI tool
- prompt summary
- result
- human review
- evidence

Never include private credentials in prompts.

## Simplicity / Anti-Bloat Rule

Before introducing an abstraction, dependency, service, hook, wrapper, or pattern, answer:

1. What concrete requirement needs it?
2. Can existing framework/project primitives solve it?
3. Will it reduce duplication or risk enough to justify its complexity?
4. Can the next developer explain it during the defense?

Prefer deleting code over wrapping it unnecessarily.

## Workflow Gates

### Gate 0 — Understand

Read the laboratory requirements and inspect the repository.

### Gate 1 — Backend Contract

Verify the actual API, schema, auth mechanism, roles, errors, and pagination metadata.

### Gate 2 — Backend Foundation

Only after Gate 1: database, auth, authorization, resources, validation, tests, docs.

### Gate 3 — Frontend Foundation

Only after backend contract is stable enough to consume: React routing, API client, auth, shell.

### Gate 4 — Feature Integration

Implement feature-by-feature against real endpoints.

### Gate 5 — Hardening

Negative tests, 401/403/404/409/422/500/network handling, responsive/accessibility review.

### Gate 6 — Submission

README, API map, ERD, AI log, test evidence, screenshots, build verification, final demo rehearsal.

## Change Protocol

For every non-trivial change:

1. State the requirement being addressed.
2. Inspect related implementation and contract.
3. Make the smallest coherent change.
4. Run targeted tests.
5. Run lint/typecheck/build where applicable.
6. Review the diff for accidental complexity or security issues.
7. Update documentation/evidence.

## Never Do These

- Do not write frontend code that bypasses the REST API.
- Do not connect React directly to the database.
- Do not duplicate authorization logic as if it were security enforcement.
- Do not hardcode production API URLs throughout source files.
- Do not commit `.env` secrets.
- Do not return password hashes.
- Do not trust client-provided role claims without backend verification.
- Do not swallow API errors into infinite loading states.
- Do not merge generated code without understanding it.
- Do not claim a requirement is implemented without evidence.

## Completion Standard

The project is complete only when a clean machine can reproduce it, the API can be demonstrated independently, the React frontend can consume the real API, critical positive and negative flows pass, and the developer can explain the architecture, database, security, testing, and AI-assisted contributions.
