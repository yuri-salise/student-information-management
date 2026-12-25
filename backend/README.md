# SIMS Backend REST API

Authoritative NestJS 12 REST API for the Student Information Management System (SIMS), backed by PostgreSQL 17 via Prisma ORM. The backend is the single source of truth for all business rules, relational data persistence, validation constraints, JWT authentication, and role-based access control.

---

## Architectural Highlights

- **Authoritative Data Layer**: Relational data modeling and migrations managed via Prisma ORM 7.10 with connection pooling (`@prisma/adapter-pg`).
- **Global REST Prefix**: All endpoints versioned under `/api/v1`.
- **Stateless Authentication**: HTTP Bearer JWT authentication using `@nestjs/passport` and `passport-jwt`. Passwords salted and hashed with `bcrypt`.
- **Object-Level Authorization**: `StudentIsolationGuard` enforces that students can only access their own profile, enrollments, and academic records. URL parameter tampering yields `403 Forbidden`.
- **422 Validation Mapping**: Global `ValidationPipe` transforms and validates incoming DTOs using `class-validator`, returning structured `422 Unprocessable Entity` envelopes.
- **Normalized Exception Envelope**: `AllExceptionsFilter` intercepts all HTTP exceptions to return consistent error payloads with paths and timestamps, suppressing raw SQL/ORM traces.
- **Interactive OpenAPI Specification**: Built-in Swagger UI generated via `@nestjs/swagger` at `/api/docs`.

---

## Domain Modules & Endpoints

| Module | Route Prefix | Key Endpoints & Actions |
|---|---|---|
| **Auth** | `/api/v1/auth` | `POST /login`, `POST /logout`, `GET /me` |
| **Users** | `/api/v1/users` | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `PATCH /:id/toggle-status`, `PATCH /:id/password` |
| **Students** | `/api/v1/students` | `GET /` (search, filter, sort, paginate), `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id` |
| **Programs** | `/api/v1/programs` | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id` |
| **Courses** | `/api/v1/courses` | `GET /` (filter by department), `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id` |
| **Academic Terms** | `/api/v1/academic-terms` | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `PATCH /:id/set-active`, `DELETE /:id` |
| **Course Offerings** | `/api/v1/course-offerings` | `GET /` (live capacity), `POST /`, `GET /:id`, `PATCH /:id`, `GET /:id/roster`, `DELETE /:id` |
| **Enrollments** | `/api/v1/enrollments` | `GET /`, `POST /` (duplicate check), `GET /:id`, `DELETE /:id` (drop course) |
| **Grades** | `/api/v1/grades` | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `GET /offering/:id`, `GET /student/:id` |
| **Academic Records** | `/api/v1/academic-records` | `GET /student/:id` (aggregate transcript, term breakdown, cumulative GPA, honors) |

---

## Prerequisites & Setup

- **Node.js**: `>= 20.12.0`
- **PostgreSQL**: `17` (Docker container on port `5433`)
- **pnpm**: `>= 9.0.0` (or `npm`)

### 1. Database Setup

Ensure the PostgreSQL container is running:

```bash
docker run -d \
  --name sims-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=<choose-a-password> \
  -e POSTGRES_DB=sims_db \
  -p 5433:5432 \
  postgres:17-alpine
```

### 2. Environment Configuration

```bash
# In backend/
cp .env.example .env
```

Then edit `.env`. Every `replace-me` must be filled in; the API and the seed stop with a clear message if `DATABASE_URL` or `JWT_SECRET` is missing.

```env
DATABASE_URL="postgresql://postgres:<your-password>@localhost:5433/sims_db?schema=public"
JWT_SECRET="<output of: node -p \"crypto.randomBytes(32).toString('hex')\">"
PORT=3000
```

### 3. Schema and Demo Data

```bash
# Create the tables
npx prisma db push

# Load fictional demo data. This deletes every existing row first,
# and refuses to run when NODE_ENV=production.
npx prisma db seed
```

---

## Running the Backend

```bash
# Development watch mode
pnpm start:dev
# or: npm run start:dev

# Production build & start
pnpm build
pnpm start:prod
```

The server starts on `http://localhost:3000/api/v1`.
Interactive Swagger documentation is available at `http://localhost:3000/api/docs`.

---

## Testing & Quality Assurance

```bash
# Run unit and integration tests (Vitest)
pnpm test
# or: npm test

# Run tests in watch mode
pnpm test:watch

# Run test coverage report
pnpm test:cov
```

Current test suite status: **10 unit files with 72 tests** and **2 end-to-end files with 14 tests**, covering authentication, bcrypt hashing, object-level isolation guards, duplicate enrollment guardrails, grading scale validation, and GPA computation.

---

## License

Academic evaluation purposes under the Student Information Management System curriculum. All rights reserved.
