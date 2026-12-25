import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';
import { PrismaService } from './../src/database/prisma.service.js';

// Runs the real guards and services over HTTP against the seeded demo database.
// Every write below is one the API must refuse, except the temporary login removed in afterAll.
describe('Access control by role (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let unlinkedId: string;
  const as: Record<string, string> = {};
  let me: { id: string };
  let classmate: { id: string };
  let smithId: string;

  const get = (role: string, path: string) =>
    request(app.getHttpServer()).get(`/api/v1${path}`).set('Authorization', `Bearer ${as[role]}`);

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    const unlinked = await prisma.user.create({
      data: {
        email: `e2e-${Date.now()}@example.test`,
        passwordHash: 'not-a-hash',
        role: 'STUDENT',
        firstName: 'No',
        lastName: 'Profile',
      },
    });
    unlinkedId = unlinked.id;
    as.unlinked = app.get(JwtService).sign({ sub: unlinked.id });

    for (const [role, email] of Object.entries({
      admin: 'admin@sims.edu',
      registrar: 'registrar@sims.edu',
      instructor: 'instructor.smith@sims.edu',
      student: 'student.demo@sims.edu',
    })) {
      const user = await prisma.user.findUniqueOrThrow({ where: { email } });
      as[role] = app.get(JwtService).sign({ sub: user.id });
      if (role === 'instructor') smithId = user.id;
    }

    me = await prisma.student.findUniqueOrThrow({ where: { email: 'student.demo@sims.edu' } });
    classmate = await prisma.student.findFirstOrThrow({
      where: { id: { not: me.id }, enrollments: { some: { grade: { isNot: null } } } },
    });
  });

  afterAll(async () => {
    if (unlinkedId) await prisma.user.delete({ where: { id: unlinkedId } });
    await app.close();
  });

  it('rejects requests without a token', async () => {
    for (const path of ['/students', '/grades', '/course-offerings', `/students/${me.id}`]) {
      await request(app.getHttpServer()).get(`/api/v1${path}`).expect(401);
    }
  });

  describe('student', () => {
    it('reads their own profile and academic record', async () => {
      await get('student', `/students/${me.id}`).expect(200);
      const { body } = await get('student', `/students/${me.id}/academic-record`).expect(200);
      expect(body.studentId).toBe(me.id);
    });

    it('cannot read another student in any way', async () => {
      const enrollment = await prisma.enrollment.findFirstOrThrow({
        where: { studentId: classmate.id, grade: { isNot: null } },
        include: { grade: true },
      });
      for (const path of [
        '/students',
        '/users',
        `/students/${classmate.id}`,
        `/students/${classmate.id}/academic-record`,
        `/enrollments/${enrollment.id}`,
        `/grades/${enrollment.grade!.id}`,
      ]) {
        await get('student', path).expect(403);
      }
    });

    it('gets only their own rows even when asking for someone else', async () => {
      const enrollments = await get('student', `/enrollments?limit=100&studentId=${classmate.id}`);
      expect(enrollments.body.data.length).toBeGreaterThan(0);
      expect(enrollments.body.data.every((e: any) => e.studentId === me.id)).toBe(true);

      const grades = await get('student', `/grades?limit=100&studentId=${classmate.id}`);
      expect(grades.body.data.length).toBeGreaterThan(0);
      expect(grades.body.data.every((g: any) => g.enrollment.studentId === me.id)).toBe(true);
    });

    it('never receives classmates in a section roster', async () => {
      const offerings = await prisma.courseOffering.findMany({ select: { id: true } });
      for (const { id } of offerings) {
        const { body } = await get('student', `/course-offerings/${id}`).expect(200);
        expect(body.enrollments.every((e: any) => e.studentId === me.id)).toBe(true);
      }
    });

    it('cannot write grades or drop a graded course', async () => {
      const graded = await prisma.enrollment.findFirstOrThrow({
        where: { studentId: me.id, grade: { isNot: null } },
        include: { grade: true },
      });
      const api = request(app.getHttpServer());
      const auth = `Bearer ${as.student}`;
      await api
        .patch(`/api/v1/grades/${graded.grade!.id}`)
        .set('Authorization', auth)
        .send({ numericGrade: 1 })
        .expect(403);
      await api
        .patch(`/api/v1/enrollments/${graded.id}`)
        .set('Authorization', auth)
        .send({ status: 'DROPPED' })
        .expect(409);
    });
  });

  it('gives a student login with no linked profile no student data', async () => {
    await get('unlinked', `/students/${me.id}`).expect(403);
    await get('unlinked', `/students/${me.id}/academic-record`).expect(403);
    await get('unlinked', '/enrollments').expect(403);
    await get('unlinked', '/grades').expect(403);
  });

  describe('instructor', () => {
    it('sees grades and enrollments for their own sections only, with any filter', async () => {
      const terms = await prisma.academicTerm.findMany();
      for (const query of ['', ...terms.map((t) => `&termId=${t.id}`)]) {
        for (const resource of ['grades', 'enrollments']) {
          const { body } = await get('instructor', `/${resource}?limit=100${query}`).expect(200);
          const owners = body.data.map(
            (row: any) => (row.enrollment ?? row).courseOffering.instructorId,
          );
          expect(owners.every((id: string) => id === smithId)).toBe(true);
        }
      }
    });

    it('gets no roster for a section taught by someone else', async () => {
      const other = await prisma.courseOffering.findFirstOrThrow({
        where: { instructorId: { not: smithId }, enrollments: { some: {} } },
      });
      const { body } = await get('instructor', `/course-offerings/${other.id}`).expect(200);
      expect(body.enrollments).toEqual([]);
      expect(body.enrolledCount).toBeGreaterThan(0);
    });

    it('cannot open transcripts or user accounts', async () => {
      await get('instructor', `/students/${me.id}/academic-record`).expect(403);
      await get('instructor', '/users').expect(403);
    });
  });

  it('filters inactive accounts and answers a bad sort field with 400', async () => {
    const { body } = await get('registrar', '/users?isActive=false&limit=100').expect(200);
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data.every((u: any) => u.isActive === false)).toBe(true);
    await get('registrar', '/enrollments?sortBy=nope').expect(400);
  });

  it('shows every student once across pages, even when the sort value repeats', async () => {
    const ids: string[] = [];
    for (let page = 1, pages = 1; page <= pages; page++) {
      const { body } = await get(
        'registrar',
        `/students?sortBy=yearLevel&limit=25&page=${page}`,
      ).expect(200);
      pages = body.meta.totalPages;
      ids.push(...body.data.map((s: any) => s.id));
    }
    expect(new Set(ids).size).toBe(await prisma.student.count());
  });

  it('stops a registrar changing an admin login through a student record', async () => {
    const admin = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@sims.edu' } });
    await request(app.getHttpServer())
      .patch(`/api/v1/students/${classmate.id}`)
      .set('Authorization', `Bearer ${as.registrar}`)
      .send({ userId: admin.id, email: 'someone@example.test' })
      .expect(400);
  });
});
