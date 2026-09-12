import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import * as bcrypt from 'bcrypt';

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://postgres:341648@localhost:5433/sims_db?schema=public';

const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Clearing existing data...');
  await prisma.grade.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.courseOffering.deleteMany();
  await prisma.student.deleteMany();
  await prisma.course.deleteMany();
  await prisma.academicTerm.deleteMany();
  await prisma.program.deleteMany();
  await prisma.user.deleteMany();

  console.log('Seeding users (5)...');
  const passwordHash = await bcrypt.hash('Password123!', 10);

  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@sims.edu',
      passwordHash,
      role: 'ADMIN',
      firstName: 'System',
      lastName: 'Administrator',
    },
  });

  const registrarUser = await prisma.user.create({
    data: {
      email: 'registrar@sims.edu',
      passwordHash,
      role: 'REGISTRAR',
      firstName: 'Maria',
      lastName: 'Santos',
    },
  });

  const instructor1 = await prisma.user.create({
    data: {
      email: 'instructor.smith@sims.edu',
      passwordHash,
      role: 'INSTRUCTOR',
      firstName: 'Alan',
      lastName: 'Smith',
    },
  });

  const instructor2 = await prisma.user.create({
    data: {
      email: 'instructor.johnson@sims.edu',
      passwordHash,
      role: 'INSTRUCTOR',
      firstName: 'Grace',
      lastName: 'Johnson',
    },
  });

  const studentUser = await prisma.user.create({
    data: {
      email: 'student.demo@sims.edu',
      passwordHash,
      role: 'STUDENT',
      firstName: 'Juan',
      lastName: 'Dela Cruz',
    },
  });

  console.log('Seeding programs across colleges (11)...');
  const programData = [
    // College of Computer Studies
    {
      code: 'BSCS',
      name: 'Bachelor of Science in Computer Science',
      department: 'College of Computer Studies',
      description: 'Focuses on algorithms, software architecture, and theoretical computing.',
    },
    {
      code: 'BSIT',
      name: 'Bachelor of Science in Information Technology',
      department: 'College of Computer Studies',
      description: 'Focuses on network administration, web systems, and IT infrastructure.',
    },
    {
      code: 'BSIS',
      name: 'Bachelor of Science in Information Systems',
      department: 'College of Computer Studies',
      description: 'Focuses on enterprise data management, business analytics, and ERP.',
    },
    // College of Education
    {
      code: 'BSED',
      name: 'Bachelor of Secondary Education',
      department: 'College of Education',
      description: 'Prepares professional teachers for secondary schools specializing in subject areas.',
    },
    {
      code: 'BEED',
      name: 'Bachelor of Elementary Education',
      department: 'College of Education',
      description: 'Focuses on pedagogical knowledge and developmental education for primary learners.',
    },
    // College of Engineering
    {
      code: 'BSCpE',
      name: 'Bachelor of Science in Computer Engineering',
      department: 'College of Engineering',
      description: 'Integrates electrical engineering and computer science for hardware/software design.',
    },
    {
      code: 'BSEE',
      name: 'Bachelor of Science in Electrical Engineering',
      department: 'College of Engineering',
      description: 'Covers power generation, electronics, control systems, and electromagnetics.',
    },
    // College of Business & Accountancy
    {
      code: 'BSBA',
      name: 'Bachelor of Science in Business Administration',
      department: 'College of Business & Accountancy',
      description: 'Focuses on corporate management, marketing strategies, and financial analysis.',
    },
    {
      code: 'BSA',
      name: 'Bachelor of Science in Accountancy',
      department: 'College of Business & Accountancy',
      description: 'Prepares students for professional CPA licensure, financial auditing, and taxation.',
    },
    // College of Arts & Sciences
    {
      code: 'AB-COMM',
      name: 'Bachelor of Arts in Communication',
      department: 'College of Arts & Sciences',
      description: 'Focuses on media production, journalism, organizational communication, and PR.',
    },
    {
      code: 'BS-PSYCH',
      name: 'Bachelor of Science in Psychology',
      department: 'College of Arts & Sciences',
      description: 'Scientific study of human behavior, psychological assessment, and mental health.',
    },
  ];

  const createdPrograms = [];
  for (const p of programData) {
    const prog = await prisma.program.create({ data: p });
    createdPrograms.push(prog);
  }

  const progCS = createdPrograms.find((p) => p.code === 'BSCS')!;

  console.log('Seeding academic terms (2)...');
  const term1 = await prisma.academicTerm.create({
    data: {
      code: '2024-2025-1S',
      name: '1st Semester A.Y. 2024-2025',
      academicYear: '2024-2025',
      semester: '1st',
      startDate: new Date('2024-08-15'),
      endDate: new Date('2024-12-20'),
      isCurrent: false,
    },
  });

  const term2 = await prisma.academicTerm.create({
    data: {
      code: '2024-2025-2S',
      name: '2nd Semester A.Y. 2024-2025',
      academicYear: '2024-2025',
      semester: '2nd',
      startDate: new Date('2025-01-15'),
      endDate: new Date('2025-05-30'),
      isCurrent: true,
    },
  });

  console.log('Seeding courses aligned with college departments (26)...');
  const courseData = [
    // College of Computer Studies
    { code: 'CS101', title: 'Introduction to Computing', credits: 3, department: 'College of Computer Studies' },
    { code: 'CS102', title: 'Computer Programming 1', credits: 3, department: 'College of Computer Studies' },
    { code: 'CS201', title: 'Data Structures and Algorithms', credits: 3, department: 'College of Computer Studies' },
    { code: 'CS202', title: 'Object-Oriented Programming', credits: 3, department: 'College of Computer Studies' },
    { code: 'CS301', title: 'Database Systems', credits: 3, department: 'College of Computer Studies' },
    { code: 'CS302', title: 'Software Engineering 1', credits: 3, department: 'College of Computer Studies' },
    { code: 'CS401', title: 'Artificial Intelligence', credits: 3, department: 'College of Computer Studies' },
    { code: 'CS402', title: 'Distributed Systems', credits: 3, department: 'College of Computer Studies' },
    { code: 'IT101', title: 'IT Fundamentals', credits: 3, department: 'College of Computer Studies' },
    { code: 'IT102', title: 'Web Systems and Technologies', credits: 3, department: 'College of Computer Studies' },
    { code: 'IT201', title: 'Network Fundamentals', credits: 3, department: 'College of Computer Studies' },
    { code: 'IT202', title: 'Information Assurance and Security', credits: 3, department: 'College of Computer Studies' },
    { code: 'IT301', title: 'System Administration and Maintenance', credits: 3, department: 'College of Computer Studies' },
    { code: 'IT302', title: 'Cloud Computing Architecture', credits: 3, department: 'College of Computer Studies' },

    // College of Education
    { code: 'EDUC101', title: 'The Child and Adolescent Learners', credits: 3, department: 'College of Education' },
    { code: 'EDUC102', title: 'The Teaching Profession', credits: 3, department: 'College of Education' },
    { code: 'EDUC201', title: 'Facilitating Learner-Centered Teaching', credits: 3, department: 'College of Education' },
    { code: 'EDUC301', title: 'Assessment in Learning 1', credits: 3, department: 'College of Education' },

    // College of Engineering
    { code: 'ENGR101', title: 'Engineering Mechanics', credits: 3, department: 'College of Engineering' },
    { code: 'ENGR201', title: 'Electric Circuits and Systems', credits: 3, department: 'College of Engineering' },

    // College of Business & Accountancy
    { code: 'ACCT101', title: 'Financial Accounting and Reporting', credits: 3, department: 'College of Business & Accountancy' },
    { code: 'MGMT101', title: 'Principles of Organization and Management', credits: 3, department: 'College of Business & Accountancy' },

    // College of Arts & Sciences
    { code: 'GE101', title: 'Understanding the Self', credits: 3, department: 'College of Arts & Sciences' },
    { code: 'GE102', title: 'Readings in Philippine History', credits: 3, department: 'College of Arts & Sciences' },
    { code: 'GE103', title: 'The Contemporary World', credits: 3, department: 'College of Arts & Sciences' },
    { code: 'GE104', title: 'Mathematics in the Modern World', credits: 3, department: 'College of Arts & Sciences' },
  ];

  const createdCourses = [];
  for (const c of courseData) {
    const course = await prisma.course.create({ data: c });
    createdCourses.push(course);
  }

  console.log('Seeding course offerings (20)...');
  const createdOfferings = [];
  const instructors = [instructor1.id, instructor2.id];

  function getSectionForCourse(code: string, termSuffix: string): string {
    const prefix = code.startsWith('CS')
      ? 'CS'
      : code.startsWith('IT')
      ? 'IT'
      : code.startsWith('EDUC')
      ? 'ED'
      : code.startsWith('ENGR')
      ? 'EN'
      : code.startsWith('ACCT') || code.startsWith('MGMT')
      ? 'BA'
      : 'GE';
    const numMatch = code.match(/\d/);
    const year = numMatch ? numMatch[0] : '1';
    return `${prefix}-${year}${termSuffix}`;
  }

  for (let i = 0; i < 10; i++) {
    const c = createdCourses[i];
    const offering = await prisma.courseOffering.create({
      data: {
        courseId: c.id,
        termId: term1.id,
        section: getSectionForCourse(c.code, i % 2 === 0 ? 'A' : 'B'),
        instructorId: instructors[i % 2],
        capacity: 40,
        schedule: i % 2 === 0 ? 'MWF 08:00 - 09:30' : 'TTH 10:00 - 11:30',
        room: `Lab ${((i % 4) + 1)}`,
      },
    });
    createdOfferings.push(offering);
  }

  for (let i = 10; i < 20; i++) {
    const c = createdCourses[i];
    const offering = await prisma.courseOffering.create({
      data: {
        courseId: c.id,
        termId: term2.id,
        section: getSectionForCourse(c.code, i % 2 === 0 ? 'A' : 'B'),
        instructorId: instructors[i % 2],
        capacity: 40,
        schedule: i % 2 === 0 ? 'MWF 13:00 - 14:30' : 'TTH 14:00 - 15:30',
        room: `Room ${200 + i}`,
      },
    });
    createdOfferings.push(offering);
  }

  console.log('Seeding students distributed across programs (100)...');
  const firstNames = [
    'James', 'Mary', 'John', 'Patricia', 'Robert', 'Jennifer', 'Michael', 'Linda',
    'William', 'Elizabeth', 'David', 'Barbara', 'Richard', 'Susan', 'Joseph',
    'Jessica', 'Thomas', 'Sarah', 'Charles', 'Karen',
  ];
  const lastNames = [
    'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
    'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson',
    'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin',
  ];

  const createdStudents = [];

  const demoStudent = await prisma.student.create({
    data: {
      studentNumber: '2024-00001',
      firstName: 'Juan',
      lastName: 'Dela Cruz',
      email: 'student.demo@sims.edu',
      dateOfBirth: new Date('2003-05-14'),
      gender: 'Male',
      address: '123 Rizal Ave, Manila',
      contactNumber: '+639171234567',
      yearLevel: 3,
      status: 'ACTIVE',
      programId: progCS.id,
      userId: studentUser.id,
    },
  });
  createdStudents.push(demoStudent);

  for (let i = 2; i <= 100; i++) {
    const fn = firstNames[i % firstNames.length];
    const ln = lastNames[(i * 3) % lastNames.length];
    const sNum = `2024-${String(i).padStart(5, '0')}`;
    const prog = createdPrograms[i % createdPrograms.length];
    const yLevel = (i % 4) + 1;
    const status = i > 95 ? 'GRADUATED' : (i % 17 === 0 ? 'INACTIVE' : 'ACTIVE');
    const sEmail = `student${i}@sims.edu`;

    const sUser = await prisma.user.create({
      data: {
        email: sEmail,
        passwordHash,
        role: 'STUDENT',
        firstName: fn,
        lastName: `${ln} ${i}`,
        isActive: status !== 'INACTIVE',
      },
    });

    const s = await prisma.student.create({
      data: {
        studentNumber: sNum,
        firstName: fn,
        lastName: `${ln} ${i}`,
        email: sEmail,
        dateOfBirth: new Date(2002 + (yLevel % 3), (i % 12), (i % 28) + 1),
        gender: i % 2 === 0 ? 'Female' : 'Male',
        address: `${100 + i} University Belt, Metro Manila`,
        contactNumber: `+63918${String(1000000 + i).slice(1)}`,
        yearLevel: yLevel,
        status,
        programId: prog.id,
        userId: sUser.id,
      },
    });
    createdStudents.push(s);
  }

  console.log('Seeding enrollments (200)...');
  const createdEnrollments = [];
  let enrollmentCount = 0;

  for (let oIdx = 0; oIdx < 4; oIdx++) {
    const enr = await prisma.enrollment.create({
      data: {
        studentId: demoStudent.id,
        courseOfferingId: createdOfferings[oIdx].id,
        status: oIdx < 2 ? 'COMPLETED' : 'ENROLLED',
      },
    });
    createdEnrollments.push(enr);
    enrollmentCount++;
  }

  let sIdx = 1;
  while (enrollmentCount < 200) {
    const offering = createdOfferings[enrollmentCount % createdOfferings.length];
    const student = createdStudents[sIdx % createdStudents.length];

    try {
      const enr = await prisma.enrollment.create({
        data: {
          studentId: student.id,
          courseOfferingId: offering.id,
          status: offering.termId === term1.id ? 'COMPLETED' : 'ENROLLED',
        },
      });
      createdEnrollments.push(enr);
      enrollmentCount++;
    } catch {
      // Ignored if collision
    }
    sIdx++;
  }

  console.log('Seeding grades (100)...');
  const gradeScale = [
    { num: 1.0, letter: 'A+', remark: 'Passed' },
    { num: 1.25, letter: 'A', remark: 'Passed' },
    { num: 1.5, letter: 'A-', remark: 'Passed' },
    { num: 1.75, letter: 'B+', remark: 'Passed' },
    { num: 2.0, letter: 'B', remark: 'Passed' },
    { num: 2.25, letter: 'B-', remark: 'Passed' },
    { num: 2.5, letter: 'C+', remark: 'Passed' },
    { num: 3.0, letter: 'C', remark: 'Passed' },
    { num: 5.0, letter: 'F', remark: 'Failed' },
  ];

  for (let i = 0; i < 100 && i < createdEnrollments.length; i++) {
    const enr = createdEnrollments[i];
    const g = gradeScale[i % gradeScale.length];
    await prisma.grade.create({
      data: {
        enrollmentId: enr.id,
        numericGrade: g.num,
        letterGrade: g.letter,
        remarks: g.remark,
        submittedById: i % 2 === 0 ? instructor1.id : instructor2.id,
      },
    });
  }

  console.log('Seed completed successfully on PostgreSQL!');
  console.log(`- Users: 104 (admin, registrar, 2 instructors, 100 students)`);
  console.log(`- Programs: ${createdPrograms.length} across 5 College Departments`);
  console.log(`- Students: ${createdStudents.length}`);
  console.log(`- Courses: ${createdCourses.length}`);
  console.log(`- Academic Terms: 2`);
  console.log(`- Course Offerings: ${createdOfferings.length}`);
  console.log(`- Enrollments: ${createdEnrollments.length}`);
  console.log(`- Grades: 100`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
