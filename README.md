# Student Information Management System (SIMS)

A full-stack, enterprise-grade academic management platform built as a decoupled two-application system:

- **`backend/`** — Authoritative NestJS 12 REST API backed by PostgreSQL 17 via Prisma ORM, featuring JWT authentication, role-based authorization, object-level student data isolation, DTO validation, and Swagger/OpenAPI 3.0 documentation.
- **`frontend/`** — Modern React 19 Single Page Application (SPA) powered by Vite 8 and Tailwind CSS v4, consuming the backend API over HTTP with centralized token management, server-state caching (TanStack Query v5), accessible modal dialogs, and official transcript export.

---

## Architecture & System Overview

```text
┌───────────────────────────────────────────────────────────────────────────────┐
│                           React 19 SPA (frontend/)                            │
│                                                                               │
│  [Unified Adaptive Shell] ── [AuthContext & Session] ── [TanStack Query v5]  │
│                                       │                                       │
│                                [Axios Client]                                 │
│                 (Bearer JWT, 401 Auto-Purge, 422 Error Mapper)                │
└──────────────────────────────────────┬────────────────────────────────────────┘
                                       │ HTTP / REST API (JSON)
                                       ▼
┌───────────────────────────────────────────────────────────────────────────────┐
│                           NestJS REST API (backend/)                          │
│                                                                               │
│  [Global Exception Filter] ── [Validation Pipe (DTOs)] ── [JwtAuthGuard]      │
│                                                                   │           │
│                                                          [RolesGuard &        │
│                                                      StudentIsolationGuard]   │
│                                                                   │           │
│  [Controllers & Services: Auth, Students, Programs, Courses, Offerings, etc.] │
│                                       │                                       │
│                                  [Prisma ORM]                                 │
└──────────────────────────────────────┬────────────────────────────────────────┘
                                       │ SQL (Port 5433 / 5432)
                                       ▼
┌───────────────────────────────────────────────────────────────────────────────┐
│                      PostgreSQL 17 Database (sims_db)                         │
└───────────────────────────────────────────────────────────────────────────────┘
```

### Architectural Principles & Boundaries

1. **Backend Authoritative**: The backend is the single source of truth for academic records, business rules, validation constraints, and security boundaries.
2. **Pure Frontend Client**: The React client interacts exclusively with `/api/v1` REST endpoints via HTTP. It never connects directly to the database.
3. **No Mock Data**: All required views consume live relational data from the backend database.
4. **Field-Level Error Mapping**: Server-side `422 Unprocessable Entity` validation errors map directly to input fields without clearing user input.
5. **State-Preserving Modals**: Record creation and editing are handled in accessible modal dialogs, maintaining table pagination, search query, and filter states.
6. **Object-Level Security**: Enforced on the backend via `StudentIsolationGuard`. Students can only access their own academic records and enrollments; ID tampering in URL parameters or request payloads returns `403 Forbidden`.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Backend** | NestJS 12, Node.js 22, TypeScript, Prisma ORM, PostgreSQL 17, Passport JWT, Bcrypt, Class-Validator, Swagger (OpenAPI 3.0), Vitest |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), TanStack Query v5, Axios, React Router 7, Lucide React, Vitest |
| **Infrastructure** | Docker (`postgres:17-alpine`), PNPM Workspaces |

---

## Seeded Demo Credentials

The database comes pre-seeded with 4 distinct roles, 100 students, 20 courses, 2 terms, 20 offerings, 200 enrollments, and 100 grades. The login screen features a **One-Click Demo Account Picker** for instant testing:

| Role | Email | Password | Scope & Responsibilities |
|---|---|---|---|
| **Administrator** | `admin@sims.edu` | `Password123!` | Complete administrative access; create, update, and delete programs, courses, terms, offerings, and user accounts. |
| **Registrar** | `registrar@sims.edu` | `Password123!` | Student registration, course catalog management, term scheduling, academic offering management, grade monitoring. |
| **Instructor** | `instructor.smith@sims.edu` | `Password123!` | Assigned course offerings, student roster inspection, numerical grading sheet submission (1.00–5.00). |
| **Student** | `student.demo@sims.edu` | `Password123!` | Self-service course enrollment, course drop, view enrolled classes, grade report card, official printable transcript. |

---

## Role-Based Access Control (RBAC) Matrix

| Resource / Screen | Route | ADMIN | REGISTRAR | INSTRUCTOR | STUDENT |
|---|---|:---:|:---:|:---:|:---:|
| **Dashboard** | `/dashboard` | View All KPIs | View All KPIs | Assigned Sections | Personal Stats |
| **Students Directory** | `/students` | Full CRUD | CRUD (No Deletion) | View Only | ❌ Forbidden (403) |
| **Degree Programs** | `/programs` | Full CRUD | CRUD (No Deletion) | View Only | View Only |
| **Course Catalog** | `/courses` | Full CRUD | CRUD (No Deletion) | View Only | View Only |
| **Academic Terms** | `/terms` | Full CRUD | CRUD (No Deletion) | View Only | View Only |
| **Course Offerings** | `/offerings` | Full CRUD | CRUD (No Deletion) | View / Rosters | View / Capacity |
| **Enrollments** | `/enrollments` | Manage All | Manage All | View Assigned | Self-Enroll / Drop |
| **Grades** | `/grades` | View All | View All | Enter / Edit Grades | View Report Card |
| **Academic Record** | `/academic-record` | Search Any Student | Search Any Student | ❌ Forbidden | Personal Transcript |

---

## Prerequisites

- [Node.js](https://nodejs.org/) `>= 20.x`
- [pnpm](https://pnpm.io/) `>= 9.x`
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (running)

---

## Quickstart & Installation

### 1. Clone and Install Dependencies

```bash
git clone <repository-url>
cd student-information-management
pnpm install
```

### 2. Start PostgreSQL Database

Start the dedicated PostgreSQL 17 Docker container on port `5433`:

```bash
docker run -d \
  --name sims-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=sims_db \
  -p 5433:5432 \
  postgres:17-alpine
```

*(If the container `sims-postgres` already exists, simply start it: `docker start sims-postgres`)*

### 3. Setup Backend & Seed Database

Configure environment variables and run database migrations & seeding:

```bash
# Setup backend environment (configured for localhost:5433)
cd backend
cp .env.example .env

# Run Prisma migrations and seed realistic academic data
npx prisma migrate deploy
npx prisma db seed

# Return to root
cd ..
```

### 4. Start the Application Servers

You can start both backend and frontend concurrently or in separate terminals:

```bash
# Terminal 1: Backend API (http://localhost:3000)
pnpm --filter backend start:dev

# Terminal 2: Frontend Client (http://localhost:5173)
pnpm --filter frontend dev
```

Open your browser to **`http://localhost:5173`** to access the SIMS application.

---

## API Documentation & Contract

- **Interactive Swagger UI**: Visit [`http://localhost:3000/api/docs`](http://localhost:3000/api/docs) when the backend is running to test and inspect all OpenAPI 3.0 endpoints.
- **OpenAPI Schema (JSON)**: [`docs/openapi.json`](./docs/openapi.json)
- **Postman Collection**: [`docs/sims-api-collection.postman_collection.json`](./docs/sims-api-collection.postman_collection.json)
- **API Integration Map**: [`docs/API-INTEGRATION-MAP.md`](./docs/API-INTEGRATION-MAP.md) — Comprehensive contract table linking frontend screens to backend endpoints, DTOs, and error codes.
- **Database Entity Relationship Diagram (ERD)**: [`docs/ERD.md`](./docs/ERD.md)

---

## Verification & Testing

### Run Backend Unit & Security Tests
```bash
pnpm --filter backend test
```
*Executes 27 Vitest unit and integration tests covering JWT auth, bcrypt password validation, StudentIsolationGuard object-level security, duplicate enrollment prevention, grade computation, and academic record GPA aggregation.*

### Run Frontend Integration & Error Tests
```bash
pnpm --filter frontend test
```
*Executes 7 Vitest tests verifying Axios interceptors, 401 unauthorized session purge, 422 validation field mapping, 409 conflict detection, and network error handling.*

### Production Build Verification
```bash
# Full monorepo production compilation check
pnpm --filter frontend build
pnpm --filter backend build
```

---

## Repository Structure

```text
student-information-management/
├── backend/                  # NestJS REST API
│   ├── src/
│   │   ├── auth/             # JWT auth, Passport strategy, bcrypt hashing
│   │   ├── users/            # User entity and role management
│   │   ├── students/         # Student CRUD, search, filtering, pagination
│   │   ├── programs/         # Degree programs catalog
│   │   ├── courses/          # Courses catalog and department groupings
│   │   ├── academic-terms/   # Academic calendar and active term status
│   │   ├── course-offerings/ # Sections, faculty assignments, seat capacity
│   │   ├── enrollments/      # Student registration & duplicate prevention
│   │   ├── grades/           # Numerical grade submission (1.00–5.00)
│   │   ├── academic-records/ # Transcript aggregate, GPA, honors logic
│   │   └── common/           # Filters, guards, interceptors, decorators
│   ├── prisma/               # Schema and comprehensive seed scripts
│   └── test/                 # Test suites and mock configurations
│
├── frontend/                 # React 19 Client SPA
│   ├── src/
│   │   ├── api/              # Central Axios client and error normalizer
│   │   ├── components/       # Reusable primitives (Modal, DataTable, Form inputs)
│   │   ├── context/          # AuthContext (session, demo accounts)
│   │   ├── features/         # Modular feature screens and modals
│   │   ├── layouts/          # AppShell, responsive Sidebar, Header
│   │   ├── routes/           # AppRouter, ProtectedRoute, RoleGuard
│   │   ├── types/            # TypeScript domain models matching OpenAPI
│   │   └── utils/            # GPA calculations, date helpers
│   └── tests/                # Vitest error normalization and API tests
│
├── docs/                     # Academic documentation and architecture records
│   ├── API-INTEGRATION-MAP.md
│   ├── ERD.md
│   ├── openapi.json
│   └── sims-api-collection.postman_collection.json
│
├── IMPLEMENTATION_PLAN.md    # Multi-phase master implementation tracker
└── package.json              # Monorepo workspace configuration
```

---

## License

This project is developed for academic evaluation purposes under the Student Information Management System curriculum. All rights reserved.
