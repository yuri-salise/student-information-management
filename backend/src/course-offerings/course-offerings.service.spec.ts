import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { CourseOfferingsService } from './course-offerings.service.js';

describe('CourseOfferingsService roster visibility', () => {
  let prisma: any;
  let service: CourseOfferingsService;

  beforeEach(() => {
    prisma = {
      courseOffering: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'off-1',
          instructorId: 'smith',
          capacity: 40,
          enrollments: [
            { studentId: 's1', status: 'ENROLLED', grade: { numericGrade: 5 } },
            { studentId: 's2', status: 'ENROLLED', grade: null },
          ],
        }),
      },
      user: { findUnique: vi.fn() },
    };
    service = new CourseOfferingsService(prisma);
  });

  const visibleTo = async (user: any) =>
    (await service.findById('off-1', user)).enrollments.map((e: any) => e.studentId);

  it.each([
    ['admin', { role: 'ADMIN' }, ['s1', 's2']],
    ['registrar', { role: 'REGISTRAR' }, ['s1', 's2']],
    ['assigned instructor', { id: 'smith', role: 'INSTRUCTOR' }, ['s1', 's2']],
    ['another instructor', { id: 'jones', role: 'INSTRUCTOR' }, []],
    ['enrolled student', { role: 'STUDENT', student: { id: 's2' } }, ['s2']],
    ['student with no profile', { role: 'STUDENT', student: null }, []],
    ['missing user', undefined, []],
  ])('%s', async (_name, user, expected) => {
    expect(await visibleTo(user)).toEqual(expected);
  });

  it('still reports the full seat count to a student', async () => {
    const offering = await service.findById('off-1', { role: 'STUDENT', student: { id: 's2' } });
    expect(offering).toMatchObject({ enrolledCount: 2, availableSeats: 38 });
  });

  it('refuses to assign a user who is not an instructor', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', role: 'STUDENT' });
    await expect(service.update('off-1', { instructorId: 'u1' })).rejects.toThrow(
      NotFoundException,
    );
  });
});
