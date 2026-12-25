import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { requireSeedDatabaseUrl } from '../src/config/env.js';

// Fictional demo data: a school part-way through grading its current semester.
// The same people, sections and grades come out every time; only dates follow today.

const pool = new pg.Pool({ connectionString: requireSeedDatabaseUrl() });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const CCS = 'College of Computer Studies';
const DEMO_PASSWORD = 'Password123!';

// Small seeded generator (mulberry32), so runs are repeatable.
let state = 20260810;
function random(): number {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T>(items: T[]): T => items[Math.floor(random() * items.length)];
const shuffle = <T>(items: T[]): T[] =>
  items
    .map((item) => ({ item, key: random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ item }) => item);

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

const courseData: [code: string, title: string, credits: number, department: string][] = [
  ['CS101', 'Introduction to Computing', 3, 'College of Computer Studies'],
  ['CS102', 'Computer Programming 1', 4, 'College of Computer Studies'],
  ['CS201', 'Data Structures and Algorithms', 4, 'College of Computer Studies'],
  ['CS202', 'Object-Oriented Programming', 3, 'College of Computer Studies'],
  ['CS301', 'Database Systems', 4, 'College of Computer Studies'],
  ['CS302', 'Software Engineering 1', 3, 'College of Computer Studies'],
  ['CS401', 'Artificial Intelligence', 3, 'College of Computer Studies'],
  ['CS402', 'Distributed Systems', 3, 'College of Computer Studies'],
  ['IT101', 'IT Fundamentals', 3, 'College of Computer Studies'],
  ['IT102', 'Web Systems and Technologies', 4, 'College of Computer Studies'],
  ['IT201', 'Network Fundamentals', 4, 'College of Computer Studies'],
  ['IT202', 'Information Assurance and Security', 3, 'College of Computer Studies'],
  ['IT301', 'System Administration and Maintenance', 3, 'College of Computer Studies'],
  ['IT302', 'Cloud Computing Architecture', 3, 'College of Computer Studies'],
  ['EDUC101', 'The Child and Adolescent Learners', 3, 'College of Education'],
  ['EDUC102', 'The Teaching Profession', 3, 'College of Education'],
  ['EDUC201', 'Facilitating Learner-Centered Teaching', 3, 'College of Education'],
  ['EDUC301', 'Assessment in Learning 1', 3, 'College of Education'],
  ['ENGR101', 'Engineering Mechanics', 3, 'College of Engineering'],
  ['ENGR201', 'Electric Circuits and Systems', 3, 'College of Engineering'],
  ['ACCT101', 'Financial Accounting and Reporting', 3, 'College of Business & Accountancy'],
  ['MGMT101', 'Principles of Organization and Management', 3, 'College of Business & Accountancy'],
  ['GE101', 'Understanding the Self', 3, 'College of Arts & Sciences'],
  ['GE102', 'Readings in Philippine History', 3, 'College of Arts & Sciences'],
  ['GE103', 'The Contemporary World', 3, 'College of Arts & Sciences'],
  ['GE104', 'Mathematics in the Modern World', 3, 'College of Arts & Sciences'],
  ['ENGR102', 'Engineering Drawing and CAD', 3, 'College of Engineering'],
  ['ENGR202', 'Digital Logic Design', 4, 'College of Engineering'],
  ['ENGR301', 'Microprocessor Systems', 4, 'College of Engineering'],
  ['EDUC202', 'Technology for Teaching and Learning', 3, 'College of Education'],
  ['ACCT201', 'Intermediate Accounting 1', 3, 'College of Business & Accountancy'],
  ['MGMT201', 'Operations Management', 3, 'College of Business & Accountancy'],
  ['MGMT202', 'Business Statistics', 3, 'College of Business & Accountancy'],
  ['COMM101', 'Introduction to Communication Media', 3, 'College of Arts & Sciences'],
  ['PSYC101', 'Introduction to Psychology', 3, 'College of Arts & Sciences'],
  ['PSYC201', 'Developmental Psychology', 3, 'College of Arts & Sciences'],
  ['CS303', 'Operating Systems', 3, 'College of Computer Studies'],
  ['CS304', 'Automata and Formal Languages', 3, 'College of Computer Studies'],
  ['IT303', 'Mobile Application Development', 4, 'College of Computer Studies'],
  ['IT304', 'Systems Integration', 3, 'College of Computer Studies'],
];

const firstNames = [
  'Amihan', 'Andres', 'Bea', 'Carlo', 'Celine', 'Dante', 'Diego', 'Elena', 'Enzo', 'Faith',
  'Gabriel', 'Hannah', 'Ines', 'Isaac', 'Jasmine', 'Joaquin', 'Kaye', 'Lorenzo', 'Lucia', 'Marco',
  'Mika', 'Nathan', 'Nina', 'Oscar', 'Paolo', 'Patricia', 'Rafael', 'Rhea', 'Samuel', 'Tricia',
];
const lastNames = [
  'Abad', 'Alcantara', 'Bautista', 'Beltran', 'Cabrera', 'Castillo', 'Corpuz', 'Dizon', 'Espino',
  'Fajardo', 'Galang', 'Hidalgo', 'Ignacio', 'Javier', 'Lacson', 'Legaspi', 'Manalo', 'Mercado',
  'Navarro', 'Ocampo', 'Pascual', 'Quizon', 'Ramos', 'Salonga', 'Tolentino', 'Urbano', 'Valdez',
  'Yap', 'Zamora',
];

const scale: [grade: number, letter: string][] = [
  [1.0, 'A+'], [1.25, 'A'], [1.5, 'A-'], [1.75, 'B+'], [2.0, 'B'],
  [2.25, 'B-'], [2.5, 'C+'], [2.75, 'C'], [3.0, 'C-'], [5.0, 'F'],
];

/** Two finished terms, the one in progress, and the next one. */
function termsAround(today: Date) {
  const all = [-2, -1, 0, 1].flatMap((offset) => {
    const y = today.getUTCFullYear() + offset;
    const year = `${y}-${y + 1}`;
    return [
      { semester: '1st', year, start: `${y}-08-10`, end: `${y + 1}-01-15` },
      { semester: '2nd', year, start: `${y + 1}-01-25`, end: `${y + 1}-06-05` },
    ];
  });
  const current = all.findLastIndex((t) => new Date(t.start) <= today);
  return all.slice(current - 2, current + 2).map((t, i) => ({
    id: randomUUID(),
    code: `${t.year}-${t.semester[0]}S`,
    name: `${t.semester} Semester A.Y. ${t.year}`,
    academicYear: t.year,
    semester: t.semester,
    startDate: new Date(t.start),
    endDate: new Date(t.end),
    isCurrent: i === 2,
  }));
}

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

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const newUser = (role: string, firstName: string, lastName: string, email: string, isActive = true) => ({
    id: randomUUID(),
    role,
    firstName,
    lastName,
    email,
    passwordHash,
    isActive,
  });

  // --- Staff
  const instructors = [
    newUser('INSTRUCTOR', 'Alan', 'Smith', 'instructor.smith@sims.edu'),
    newUser('INSTRUCTOR', 'Grace', 'Johnson', 'instructor.johnson@sims.edu'),
    newUser('INSTRUCTOR', 'Liza', 'Fontanilla', 'liza.fontanilla@sims.edu'),
    newUser('INSTRUCTOR', 'Ramon', 'Escueta', 'ramon.escueta@sims.edu'),
    newUser('INSTRUCTOR', 'Carmela', 'Ibarra', 'carmela.ibarra@sims.edu'),
    newUser('INSTRUCTOR', 'Daniel', 'Verano', 'daniel.verano@sims.edu'),
  ];
  const [smith, johnson, fontanilla, escueta, ibarra, verano] = instructors.map((u) => u.id);
  await prisma.user.createMany({
    data: [
      newUser('ADMIN', 'System', 'Administrator', 'admin@sims.edu'),
      newUser('REGISTRAR', 'Maria', 'Santos', 'registrar@sims.edu'),
      ...instructors,
    ],
  });
  const teachers: Record<string, string[]> = {
    [CCS]: [smith, johnson],
    'College of Education': [fontanilla],
    'College of Engineering': [escueta],
    'College of Business & Accountancy': [ibarra],
    'College of Arts & Sciences': [verano, fontanilla],
  };

  // --- Catalog
  const programs = programData.map((p) => ({ id: randomUUID(), ...p }));
  await prisma.program.createMany({ data: programs });
  const courses = courseData.map(([code, title, credits, department]) => ({
    id: randomUUID(),
    code,
    title,
    credits,
    department,
  }));
  await prisma.course.createMany({ data: courses });

  const terms = termsAround(new Date());
  const [olderTerm, lastTerm, currentTerm, nextTerm] = terms;
  await prisma.academicTerm.createMany({ data: terms });

  // --- Students
  const currentYear = Number(currentTerm.academicYear.slice(0, 4));
  const bscs = programs.find((p) => p.code === 'BSCS')!;
  const weighted = programs.flatMap((p) => Array(p.department === CCS ? 3 : 2).fill(p));
  const fullNames = shuffle(firstNames.flatMap((f) => lastNames.map((l) => [f, l])));

  const users: ReturnType<typeof newUser>[] = [];
  const students = Array.from({ length: 160 }, (_, i) => {
    const demo = i === 0;
    const [firstName, lastName] = demo ? ['Mara', 'Villanueva'] : fullNames[i];
    const yearLevel = demo ? 3 : (i % 4) + 1;
    const status = demo
      ? 'ACTIVE'
      : i % 29 === 0
        ? 'INACTIVE'
        : i % 53 === 0
          ? 'SUSPENDED'
          : yearLevel === 4 && i % 5 === 0
            ? 'GRADUATED'
            : 'ACTIVE';
    const email = demo ? 'student.demo@sims.edu' : `${firstName}.${lastName}@sims.edu`.toLowerCase();
    // The newest first-years have not been given a login yet
    const hasLogin = !(yearLevel === 1 && i > 135);
    const user = newUser('STUDENT', firstName, lastName, email, status !== 'INACTIVE');
    if (hasLogin) users.push(user);
    return {
      id: randomUUID(),
      studentNumber: `${currentYear - yearLevel + 1}-${String(i + 1).padStart(5, '0')}`,
      firstName,
      lastName,
      email,
      dateOfBirth: new Date(Date.UTC(currentYear - 17 - yearLevel, (i * 5) % 12, ((i * 7) % 28) + 1)),
      gender: demo || i % 2 === 0 ? 'Female' : 'Male',
      address: `${100 + i} Mabini Street, San Isidro`,
      contactNumber: `+63 917 555 ${String(100 + i).padStart(4, '0')}`,
      yearLevel,
      status,
      programId: demo ? bscs.id : pick(weighted).id,
      userId: hasLogin ? user.id : null,
    };
  });
  await prisma.user.createMany({ data: users });
  await prisma.student.createMany({ data: students });
  const demoStudent = students[0];

  // --- Sections. A course is offered once per term.
  const sectionPrefix: Record<string, string> = {
    CS: 'CS', IT: 'IT', EDUC: 'ED', ENGR: 'EN', ACCT: 'BA', MGMT: 'BA', COMM: 'AS', PSYC: 'AS', GE: 'GE',
  };
  const slots = [
    'MWF 07:30 - 09:00', 'TTH 08:00 - 09:30', 'MWF 09:30 - 11:00', 'TTH 10:00 - 11:30',
    'MWF 13:00 - 14:30', 'TTH 14:00 - 15:30', 'MWF 15:30 - 17:00', 'TTH 16:00 - 17:30',
  ];
  const labs = ['Comp Lab 1', 'Comp Lab 2', 'Comp Lab 3', 'Networking Lab'];
  const rooms = ['Room 101', 'Room 102', 'Room 201', 'Room 202', 'Room 301'];

  // Term, slot and whoever or whatever is taken then: a teacher, a room, or a college's students
  const booked = new Set<string>();
  const newOffering = (course: (typeof courses)[number], termId: string, n: number) => {
    const [, subject, level] = course.code.match(/^([A-Z]+)(\d)/)!;
    const pool = teachers[course.department];
    const instructorId = pool[n % pool.length];
    const isFree = (slot: string, ...who: string[]) => who.every((w) => !booked.has(`${termId} ${slot} ${w}`));
    const schedule =
      slots.find((slot) => isFree(slot, instructorId, course.department)) ??
      slots.find((slot) => isFree(slot, instructorId))!;
    const places = course.department === CCS ? labs : rooms;
    const room = places.map((_, i) => places[(n + i) % places.length]).find((r) => isFree(schedule, r))!;
    for (const who of [instructorId, course.department, room]) booked.add(`${termId} ${schedule} ${who}`);
    return {
      id: randomUUID(),
      courseId: course.id,
      termId,
      section: `${sectionPrefix[subject]}-${level}${n % 3 === 1 ? 'B' : 'A'}`,
      instructorId: instructorId as string | null,
      capacity: 40,
      schedule,
      room: room as string | null,
    };
  };
  const offer = (term: { id: string }, keep: (code: string, i: number) => boolean) =>
    courses.filter((c, i) => keep(c.code, i)).map((c, n) => newOffering(c, term.id, n));

  // First-semester and second-semester courses alternate through the catalog
  const isFirst = (term: { semester: string }) => term.semester === '1st';
  const inTerm = (term: { semester: string }) => (code: string, i: number) =>
    code.startsWith('GE') || i % 2 === (isFirst(term) ? 0 : 1);
  const offerings = {
    older: offer(olderTerm, inTerm(olderTerm)),
    last: offer(lastTerm, inTerm(lastTerm)),
    current: offer(currentTerm, inTerm(currentTerm)),
    next: offer(nextTerm, (code, i) => inTerm(nextTerm)(code, i) && i % 9 !== 7),
  };

  // --- Enrollments and grades
  const courseById = new Map(courses.map((c) => [c.id, c]));
  const programById = new Map(programs.map((p) => [p.id, p]));
  const ability = new Map<string, number>(students.map((s) => [s.id, 1 + random() * 7]));
  ability.set(demoStudent.id, 1.6);

  type Offering = ReturnType<typeof newOffering>;
  const enrollments: { id: string; studentId: string; courseOfferingId: string; status: string; enrolledAt: Date }[] = [];
  const grades: {
    enrollmentId: string;
    numericGrade: number;
    letterGrade: string;
    remarks: string;
    submittedById: string | null;
    submittedAt: Date;
  }[] = [];

  // Nobody retakes a course, takes one above their year, or sits in two classes at once
  const taken = new Map<string, Set<string>>(students.map((s) => [s.id, new Set()]));
  const enrollAll = (sections: Offering[], start: Date, yearsAgo: number) => {
    const byStudent = new Map<string, string[]>();
    const size = new Map<string, number>();
    for (const student of students) {
      const year = student.yearLevel - yearsAgo;
      if (year < 1 || (yearsAgo === 0 && student.status !== 'ACTIVE')) continue;
      const done = taken.get(student.id)!;
      const college = programById.get(student.programId)!.department;
      const open = shuffle(sections)
        .map((o) => ({ id: o.id, schedule: o.schedule, course: courseById.get(o.courseId)! }))
        .map((o) => ({ ...o, level: Number(o.course.code.match(/\d/)![0]) }))
        .filter((o) => !done.has(o.course.id) && o.level <= year);
      const busy = new Set<string>();
      const fit = (options: typeof open, most: number) => {
        const picked: typeof open = [];
        for (const o of options) {
          if (picked.length === most || busy.has(o.schedule)) continue;
          busy.add(o.schedule);
          picked.push(o);
        }
        return picked;
      };
      const isGeneral = (o: (typeof open)[number]) => o.course.code.startsWith('GE');
      const major = fit(
        open.filter((o) => o.course.department === college && !isGeneral(o)).sort((a, b) => b.level - a.level),
        4,
      );
      const chosen = [...major, ...fit(
          // The emptiest section first, so the general courses fill evenly
          open.filter(isGeneral).sort((a, b) => (size.get(a.id) ?? 0) - (size.get(b.id) ?? 0)),
          Math.min(2, 5 - major.length),
        )];
      for (const o of chosen) {
        done.add(o.course.id);
        size.set(o.id, (size.get(o.id) ?? 0) + 1);
      }
      byStudent.set(student.id, chosen.map((o) => o.id));
    }
    const created = [...byStudent].flatMap(([studentId, ids], i) =>
      ids.map((courseOfferingId) => ({
        id: randomUUID(),
        studentId,
        courseOfferingId,
        status: 'ENROLLED',
        enrolledAt: new Date(start.getTime() - (10 - (i % 9)) * 86_400_000),
      })),
    );
    enrollments.push(...created);
    return created;
  };

  const grade = (enrollment: { id: string; studentId: string; status: string }, by: string | null, at: Date) => {
    const level = Math.min(9, Math.max(0, Math.round(ability.get(enrollment.studentId)! + random() * 4 - 1.6)));
    const [numericGrade, letterGrade] = scale[level];
    enrollment.status = 'COMPLETED';
    grades.push({
      enrollmentId: enrollment.id,
      numericGrade,
      letterGrade,
      remarks: numericGrade <= 3 ? 'Passed' : 'Failed',
      submittedById: by,
      submittedAt: at,
    });
  };

  // Finished terms: everyone graded, apart from a few drops
  for (const [sections, term] of [
    [offerings.older, olderTerm],
    [offerings.last, lastTerm],
  ] as const) {
    const created = enrollAll(sections, term.startDate, 1);
    const instructorOf = new Map<string, string | null>(sections.map((o) => [o.id, o.instructorId]));
    created.forEach((e, i) => {
      if (i % 41 === 40 && e.studentId !== demoStudent.id) e.status = 'DROPPED';
      else grade(e, instructorOf.get(e.courseOfferingId)!, new Date(term.endDate.getTime() - (i % 6) * 86_400_000));
    });
  }

  // Current term: grading is under way
  const created = enrollAll(offerings.current, currentTerm.startDate, 0);
  const demoIn = new Set(created.filter((e) => e.studentId === demoStudent.id).map((e) => e.courseOfferingId));
  const demoSection = offerings.current.find((o) => o.instructorId === smith && demoIn.has(o.id));
  const gradedShare = [1, 0.55, 0, 1, 0.8, 0, 1, 0.3];
  offerings.current.forEach((section, n) => {
    const roster = created.filter((e) => e.courseOfferingId === section.id);
    const share = section === demoSection ? 0.85 : gradedShare[n % gradedShare.length];
    // Two sections were opened late and still have nobody assigned
    if (n === 9 || n === 14) section.instructorId = null;
    if (section.instructorId) {
      roster
        .filter((e) => e.studentId !== demoStudent.id)
        .slice(0, Math.round(roster.length * share))
        .forEach((e, i) => grade(e, section.instructorId, new Date(Date.now() - (i % 5) * 86_400_000)));
    }
    // Two sections are full
    if (n === 1 || n === 3) section.capacity = roster.length;
    else if (roster.length > 40) section.capacity = roster.length + 5;
    else if (roster.length < 25) section.capacity = 30;
  });

  // Next term is still being scheduled
  offerings.next.forEach((section, n) => {
    if (n % 5 === 2) section.instructorId = null;
    if (n % 6 === 4) section.room = null;
  });

  const allOfferings = Object.values(offerings).flat();
  await prisma.courseOffering.createMany({ data: allOfferings });
  await prisma.enrollment.createMany({ data: enrollments });
  await prisma.grade.createMany({ data: grades });

  console.log('Seed completed.');
  console.log(`- Users: ${users.length + instructors.length + 2}`);
  console.log(`- Programs: ${programs.length}`);
  console.log(`- Students: ${students.length}`);
  console.log(`- Courses: ${courses.length}`);
  console.log(`- Academic terms: ${terms.length}`);
  console.log(`- Course offerings: ${allOfferings.length}`);
  console.log(`- Enrollments: ${enrollments.length}`);
  console.log(`- Grades: ${grades.length}`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
