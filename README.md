# Student Information Management System (SIMS)

[![NestJS](https://img.shields.io/badge/NestJS-12.0-E0234E?style=flat-square&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![React](https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7+-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.2-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.3-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma ORM](https://img.shields.io/badge/Prisma-7.10-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Vitest](https://img.shields.io/badge/Vitest-115_Tests_Passing-729B1B?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)
[![OpenAPI 3.0](https://img.shields.io/badge/OpenAPI-3.0_Swagger-85EA2D?style=flat-square&logo=swagger&logoColor=black)](http://localhost:3000/api/docs)
[![License](https://img.shields.io/badge/License-Academic-blue?style=flat-square)](#license)

A full-stack, enterprise-grade academic administration platform engineered as a decoupled two-tier application:

- **`backend/`** — Authoritative NestJS 12 REST API backed by PostgreSQL 17 via Prisma ORM, featuring JWT authentication, role-based authorization, object-level student data isolation (`StudentIsolationGuard`), DTO validation with 422 error mapping, and interactive Swagger/OpenAPI 3.0 documentation.
- **`frontend/`** — Modern React 19 Single Page Application (SPA) powered by Vite 8 and Tailwind CSS v4, consuming the backend API over HTTP with centralized token management, server-state caching (TanStack Query v5), accessible modal dialogs, collegiate crimson/champagne theme, Poppins typography, and official printable transcript export.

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

1. **Backend Authoritative**: The backend is the sole authority and source of truth for academic records, business rules, validation constraints, and security boundaries.
2. **Pure Frontend Client**: The React client interacts exclusively with versioned `/api/v1` REST endpoints via HTTP. It never connects directly to the database.
3. **No Mock Academic Data**: All required screens consume live relational data from the backend database.
4. **Field-Level Error Mapping**: Server-side `422 Unprocessable Entity` validation errors map directly back to corresponding form input fields without clearing user input.
5. **State-Preserving Modals**: Record creation and editing are handled in accessible modal dialogs, maintaining table pagination, search query, and filter states.
6. **Object-Level Security**: Enforced on the backend via `StudentIsolationGuard`. Students can only access their own academic records and enrollments; ID tampering in URL parameters or request payloads returns `403 Forbidden`.

---

## Technology Stack

| Layer | Technologies & Libraries |
|---|---|
| **Backend REST API** | NestJS 12, Node.js 22, TypeScript 5.7, Prisma ORM 7.10, PostgreSQL 17, Passport JWT, Bcrypt, Class-Validator, Class-Transformer, Swagger (OpenAPI 3.0), Vitest |
| **Frontend Client SPA** | React 19.3, Vite 8.2, TypeScript 6.0, Tailwind CSS v4.3 (`@tailwindcss/vite`), TanStack Query v5.102, Axios 1.20, React Router 7.18, Lucide React, Vitest 5.0 |
| **Database & Runtime** | PostgreSQL 17 Alpine (Docker), Connection Pooling (`@prisma/adapter-pg` + `pg`), PNPM Monorepo Workspaces |
| **Typography & Theme** | Google Fonts (**Poppins** 300–700 weights), Tailwind v4 Theme Variables (Collegiate Dark Crimson & Warm Champagne, Light Mode) |

---

## Seeded Demo Credentials

The database comes pre-seeded with 4 distinct roles, **100 students**, **20 courses**, **2 academic terms**, **20 offerings**, **200 enrollments**, and **100 official grades**. The login screen features a **One-Click Demo Account Picker** for instant testing and evaluation:

| Role | Email | Password | Scope & Responsibilities |
|---|---|---|---|
| **Administrator** | `admin@sims.edu` | `Password123!` | Complete administrative access; create, update, and delete programs, courses, terms, offerings, user accounts, and faculty credentials. |
| **Registrar** | `registrar@sims.edu` | `Password123!` | Academic registry management; student admission, catalog maintenance, term scheduling, course offering management, and grade auditing. |
| **Instructor** | `instructor.smith@sims.edu` | `Password123!` | Faculty portal; view assigned course offerings, student roster inspection, and numerical grading sheet submission (1.00–5.00). |
| **Student** | `student.demo@sims.edu` | `Password123!` | Student portal (**Yuri Salise** — `2024-00001`); self-service enrollment, course drop, enrolled classes, grade report card, and official printable transcript. |

---

## Role-Based Access Control (RBAC) Matrix

| Resource / Screen | Route | ADMIN | REGISTRAR | INSTRUCTOR | STUDENT |
|---|---|:---:|:---:|:---:|:---:|
| **Dashboard** | `/dashboard` | System KPIs | Registrar KPIs | Assigned Sections | Personal Stats & GPA |
| **Users & Faculty** | `/users` | Full CRUD | CRUD (Protected Staff) | ❌ Forbidden (403) | ❌ Forbidden (403) |
| **Students Registry** | `/students` | Full CRUD | Full CRUD | View Directory | ❌ Forbidden (403) |
| **Degree Programs** | `/programs` | Full CRUD | CRUD (No Deletion) | View Only | View Only |
| **Course Catalog** | `/courses` | Full CRUD | CRUD (No Deletion) | View Only | View Only |
| **Academic Terms** | `/terms` | Full CRUD | CRUD (No Deletion) | View Only | View Only |
| **Course Offerings** | `/offerings` | Full CRUD | CRUD (No Deletion) | View / Rosters | View / Capacity |
| **Enrollments** | `/enrollments` | Manage All | Manage All | View Assigned | Self-Enroll / Drop |
| **Grades** | `/grades` | View All | View All | Enter / Edit Grades | View Report Card |
| **Academic Record** | `/academic-record` | Search Any Student | Search Any Student | ❌ Forbidden (403) | Personal Transcript |

---

## Key Functional Highlights

- **Dynamic Student Dashboard**: Personalized greeting with real-time academic progress metrics, current term enrollments, cumulative GPA, and earned credits.
- **Flagship Student Directory**: Multi-criteria search (by name, student number, or email), status and program filtering, server-side sorting, and paginated navigation.
- **Live Course Offering Capacity**: Visual seat indicators dynamically warning when classes are near capacity or fully booked, with enrolled student roster modals.
- **Enrollment Guardrails**: Real-time validation preventing duplicate enrollments in the same offering and schedule conflicts.
- **Philippine Academic Grading**: Standard 1.00–5.00 grading scale with numeric grade conversion, remarks validation (`Passed`, `Failed`, `Incomplete`), and automatic honors detection (President's List $\le 1.25$, Dean's List $\le 1.50$).
- **Official Print-Ready Transcript**: Browser-native `@media print` formatted transcript view with university header, term-by-term course grades, and aggregate GPA.
- **Adaptive UI & Design System**: Responsive sidebar navigation, dark crimson/champagne collegiate theme, high-contrast light mode, custom scrollbars, and **Poppins** typography.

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
  -e POSTGRES_PASSWORD=<choose-a-password> \
  -e POSTGRES_DB=sims_db \
  -p 5433:5432 \
  postgres:17-alpine
```

*(If the container `sims-postgres` already exists, simply start it: `docker start sims-postgres`)*

### 3. Setup Backend & Seed Database

Configure environment variables and run database migrations & seeding:

```bash
cd backend
cp .env.example .env
# Edit .env: set your database password and a JWT_SECRET. Nothing starts without them.

# Create the tables, then load fictional demo data (this deletes existing rows)
npx prisma db push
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

The repository enforces automated testing across both backend and frontend layers:

| Test Suite | Test Files | Tests | Key Areas Covered |
|---|:---:|:---:|---|
| **Backend REST API** | 8 suites | **45 passed** | JWT authentication, bcrypt password validation, `StudentIsolationGuard` object-level security, duplicate enrollment prevention, grade validation (1.00–5.00), and academic record GPA/honors computation. |
| **Frontend Client** | 6 suites | **70 passed** | Axios interceptors, 401 session purge, 422 field error mapping, student directory search, offering form UX, enrollment permission matrix, theme context, and user management. |
| **Total Automated Tests** | **14 suites** | **115 passed** | **100% test pass rate across unit, integration, and security boundaries.** |

### Running Tests

```bash
# Monorepo root: run all backend and frontend tests
pnpm test
# or: npm test

# Backend test suite specifically (Vitest)
pnpm --filter backend test
# or: npm --prefix backend test

# Frontend test suite specifically (Vitest)
pnpm --filter frontend test
# or: npm --prefix frontend test
```

### Production Build Verification

Verify that both applications compile cleanly with zero TypeScript errors:

```bash
# Monorepo root production build
pnpm build

# Individual package builds
pnpm --filter backend build   # NestJS production bundle
pnpm --filter frontend build  # TypeScript typecheck + Vite production bundle
```

---

## Repository Structure

```text
student-information-management/
├── backend/                       # NestJS 12 Authoritative REST API
│   ├── prisma/
│   │   ├── schema.prisma          # Relational schema (Users, Students, Courses, etc.)
│   │   └── seed.ts                # Deterministic seed script (100 students, 20 offerings)
│   ├── src/
│   │   ├── auth/                  # JWT auth, Passport strategy, bcrypt hashing
│   │   ├── users/                 # User entity, role management, password updates
│   │   ├── students/              # Student CRUD, search, filtering, pagination
│   │   ├── programs/              # Degree programs catalog
│   │   ├── courses/               # Course catalog with credit units breakdown
│   │   ├── academic-terms/        # Academic calendar & active semester state
│   │   ├── course-offerings/      # Sections, room schedules, capacity bars
│   │   ├── enrollments/           # Course registration & duplicate prevention
│   │   ├── grades/                # Numerical grade entry (1.00–5.00, Passed/Failed/INC)
│   │   ├── academic-records/      # Transcript aggregate, GPA, honors computation
│   │   └── common/                # Exception filters, RBAC guards, decorators
│   └── test/                      # Vitest test suites and mocks
│
├── frontend/                      # React 19 Client Single-Page Application
│   ├── src/
│   │   ├── api/                   # Central Axios client & error normalizer
│   │   ├── components/
│   │   │   ├── ui/                # Button, Modal, ConfirmDialog, StatusBadge, ThemeToggle
│   │   │   └── data/              # DataTable and Pagination components
│   │   ├── context/               # AuthContext (session & demo picker) & ThemeContext
│   │   ├── features/
│   │   │   ├── auth/              # LoginPage & one-click demo role picker
│   │   │   ├── dashboard/         # Role-adaptive Dashboard & KPI cards
│   │   │   ├── users/             # User & Faculty provisioning directory
│   │   │   ├── students/          # Student registry with search & filters
│   │   │   ├── programs/          # Degree programs catalog & modal forms
│   │   │   ├── courses/           # Course catalog & credit units
│   │   │   ├── terms/             # Academic terms & active semester badge
│   │   │   ├── offerings/         # Course offerings & enrolled roster modal
│   │   │   ├── enrollments/       # Student self-enrollment portal & drop modal
│   │   │   ├── grades/            # Faculty grading sheet & student grade slip
│   │   │   └── academic-record/   # Official printable transcript view
│   │   ├── layouts/               # AppShell, responsive Sidebar, Header
│   │   ├── routes/                # ProtectedRoute, RoleGuard, AppRouter
│   │   ├── types/                 # TypeScript models matching backend OpenAPI schemas
│   │   └── utils/                 # GPA calculations, date formatters, and helpers
│   └── tests/                     # Vitest UI unit & error normalization tests
│
├── docs/                          # Architectural & Contract Documentation
│   ├── API-INTEGRATION-MAP.md     # Endpoint-to-screen integration contract
│   ├── ERD.md                     # Entity Relationship Diagram
│   ├── openapi.json               # Exported OpenAPI 3.0 specification
│   └── sims-api-collection.postman_collection.json
│
├── AGENTS.md                      # Engineering standards & project boundaries
└── package.json                   # Monorepo workspace configuration
```

---

## License

This project is developed for academic evaluation purposes under the Student Information Management System curriculum. All rights reserved.
