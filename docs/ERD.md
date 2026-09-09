# Entity Relationship Diagram (ERD) — Student Information Management System

## 1. Domain Entities & Relationships

```mermaid
erDiagram
    User ||--o| Student : "has profile"
    User ||--o{ CourseOffering : "instructs"
    User ||--o{ Grade : "submits"

    Program ||--o{ Student : "enrolls"

    Course ||--o{ CourseOffering : "offers"
    AcademicTerm ||--o{ CourseOffering : "schedules"

    Student ||--o{ Enrollment : "registers"
    CourseOffering ||--o{ Enrollment : "contains"

    Enrollment ||--o| Grade : "evaluates"

    User {
        string id PK "UUID"
        string email UK "Unique email"
        string passwordHash "Bcrypt hash"
        string role "ADMIN | REGISTRAR | INSTRUCTOR | STUDENT"
        string firstName
        string lastName
        boolean isActive "default: true"
        datetime createdAt
        datetime updatedAt
    }

    Program {
        string id PK "UUID"
        string code UK "e.g. BSCS, BSIT, BSIS"
        string name "Program full title"
        string description "Optional curriculum summary"
        string department "Academic unit"
        datetime createdAt
        datetime updatedAt
    }

    Course {
        string id PK "UUID"
        string code UK "e.g. CS101, IT201"
        string title "Course title"
        string description "Course description"
        int credits "Default: 3"
        string department "Department"
        datetime createdAt
        datetime updatedAt
    }

    AcademicTerm {
        string id PK "UUID"
        string code UK "e.g. 2024-2025-1S"
        string name "1st Semester A.Y. 2024-2025"
        string academicYear "2024-2025"
        string semester "1st | 2nd | Summer"
        datetime startDate
        datetime endDate
        boolean isCurrent "default: false"
        datetime createdAt
        datetime updatedAt
    }

    CourseOffering {
        string id PK "UUID"
        string courseId FK
        string termId FK
        string section "e.g. CS-1A"
        string instructorId FK "Optional User relation"
        int capacity "Default: 40"
        string schedule "e.g. MWF 08:00 - 09:30"
        string room "e.g. Lab 3"
        datetime createdAt
        datetime updatedAt
    }

    Student {
        string id PK "UUID"
        string studentNumber UK "e.g. 2024-00001"
        string firstName
        string lastName
        string email UK
        datetime dateOfBirth
        string gender "Male | Female"
        string address
        string contactNumber
        int yearLevel "1 to 4"
        string status "ACTIVE | INACTIVE | GRADUATED"
        string programId FK
        string userId FK "Optional unique link to User"
        datetime createdAt
        datetime updatedAt
    }

    Enrollment {
        string id PK "UUID"
        string studentId FK
        string courseOfferingId FK
        string status "ENROLLED | DROPPED | COMPLETED"
        datetime enrolledAt
        datetime updatedAt
    }

    Grade {
        string id PK "UUID"
        string enrollmentId FK "Unique 1:1"
        float numericGrade "1.00 to 5.00"
        string letterGrade "A+, A, B+, C, F"
        string remarks "Passed, Failed, Incomplete"
        string submittedById FK "Instructor User"
        datetime submittedAt
        datetime updatedAt
    }
```

---

## 2. Integrity Constraints & Invariants

1. **Unique Student Number**: `Student.studentNumber` is strictly unique across all records.
2. **Unique Course Code**: `Course.code` is unique across departments.
3. **Duplicate Enrollment Prevention**: `Enrollment(studentId, courseOfferingId)` has a compound unique constraint. A student cannot be enrolled more than once in the same offering.
4. **Duplicate Section Prevention**: `CourseOffering(courseId, termId, section)` has a compound unique constraint. No duplicate section names within the same course and academic term.
5. **One-to-One Grade Submission**: `Grade.enrollmentId` is unique. Exactly one grade evaluation can exist per enrollment.
6. **Referential Deletions**:
   - `Program` $\rightarrow$ `Student`: `onDelete: Restrict` prevents accidental deletion of active academic programs with enrolled students.
   - `Course` / `Term` $\rightarrow$ `CourseOffering`: `onDelete: Cascade` ensures clean cascading when an offering parent is removed.
   - `Instructor` $\rightarrow$ `CourseOffering`: `onDelete: SetNull` preserves course offerings if an instructor user account is archived.
