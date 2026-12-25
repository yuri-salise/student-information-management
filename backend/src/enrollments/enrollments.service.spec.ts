import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EnrollmentsService } from './enrollments.service.js';
import { ConflictException, ForbiddenException } from '@nestjs/common';

describe('EnrollmentsService', () => {
  let service: EnrollmentsService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      enrollment: {
        count: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      student: {
        findUnique: vi.fn(),
      },
      courseOffering: {
        findUnique: vi.fn(),
      },
    };
    service = new EnrollmentsService(mockPrisma);
  });

  describe('create - Invariant Enforcements', () => {
    const adminUser = { id: 'admin-1', role: 'ADMIN' };
    const studentUser = { id: 'user-stud-1', role: 'STUDENT', student: { id: 'student-1' } };

    it('INVARIANT: should throw ConflictException on duplicate active enrollment', async () => {
      mockPrisma.student.findUnique.mockResolvedValue({
        id: 'student-1',
        studentNumber: '2024-00001',
        status: 'ACTIVE',
      });
      mockPrisma.courseOffering.findUnique.mockResolvedValue({
        id: 'offering-1',
        capacity: 40,
        course: { code: 'CS101' },
        section: 'CS-1A',
      });
      mockPrisma.enrollment.findUnique.mockResolvedValue({
        id: 'enr-1',
        studentId: 'student-1',
        courseOfferingId: 'offering-1',
        status: 'ENROLLED',
      });

      await expect(
        service.create({ studentId: 'student-1', courseOfferingId: 'offering-1' }, adminUser),
      ).rejects.toThrow(ConflictException);
    });

    it('INVARIANT: should throw ConflictException when course offering is at full capacity', async () => {
      mockPrisma.student.findUnique.mockResolvedValue({
        id: 'student-2',
        studentNumber: '2024-00002',
        status: 'ACTIVE',
      });
      mockPrisma.courseOffering.findUnique.mockResolvedValue({
        id: 'offering-1',
        capacity: 30,
        course: { code: 'CS101' },
        section: 'CS-1A',
      });
      mockPrisma.enrollment.findUnique.mockResolvedValue(null);
      mockPrisma.enrollment.count.mockResolvedValue(30); // 30 of 30 taken

      await expect(
        service.create({ studentId: 'student-2', courseOfferingId: 'offering-1' }, adminUser),
      ).rejects.toThrow(ConflictException);
    });

    it('checks capacity again when a dropped student re-enrolls', async () => {
      mockPrisma.student.findUnique.mockResolvedValue({ id: 'student-1', status: 'ACTIVE' });
      mockPrisma.courseOffering.findUnique.mockResolvedValue({
        id: 'offering-1',
        capacity: 30,
        course: { code: 'CS101' },
        section: 'CS-1A',
      });
      mockPrisma.enrollment.findUnique.mockResolvedValue({ id: 'enr-1', status: 'DROPPED' });
      mockPrisma.enrollment.count.mockResolvedValue(30);

      await expect(
        service.create({ studentId: 'student-1', courseOfferingId: 'offering-1' }, adminUser),
      ).rejects.toThrow(ConflictException);
      expect(mockPrisma.enrollment.update).not.toHaveBeenCalled();
    });

    it('stops a student enrolling in a term that is not current', async () => {
      mockPrisma.student.findUnique.mockResolvedValue({ id: 'student-1', status: 'ACTIVE' });
      mockPrisma.courseOffering.findUnique.mockResolvedValue({
        id: 'offering-1',
        capacity: 30,
        course: { code: 'CS101' },
        section: 'CS-1A',
        term: { isCurrent: false },
      });

      await expect(
        service.create({ studentId: 'student-1', courseOfferingId: 'offering-1' }, studentUser),
      ).rejects.toThrow(/current term/);
    });

    it('OBJECT-LEVEL: should prevent student user from enrolling another student ID', async () => {
      await expect(
        service.create(
          { studentId: 'another-student-id', courseOfferingId: 'offering-1' },
          studentUser,
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should successfully enroll student when valid and capacity is available', async () => {
      mockPrisma.student.findUnique.mockResolvedValue({
        id: 'student-1',
        studentNumber: '2024-00001',
        status: 'ACTIVE',
      });
      mockPrisma.courseOffering.findUnique.mockResolvedValue({
        id: 'offering-1',
        capacity: 40,
        course: { code: 'CS101' },
        section: 'CS-1A',
        term: { isCurrent: true },
      });
      mockPrisma.enrollment.findUnique.mockResolvedValue(null);
      mockPrisma.enrollment.count.mockResolvedValue(12);
      mockPrisma.enrollment.create.mockResolvedValue({
        id: 'new-enr',
        studentId: 'student-1',
        courseOfferingId: 'offering-1',
        status: 'ENROLLED',
      });

      const result = await service.create(
        { studentId: 'student-1', courseOfferingId: 'offering-1' },
        studentUser,
      );

      expect(result).toHaveProperty('id', 'new-enr');
      expect(mockPrisma.enrollment.create).toHaveBeenCalled();
    });
  });

  describe('update - Object-Level Security & Role Enforcement', () => {
    const instructorUser = { id: 'inst-1', role: 'INSTRUCTOR' };
    const studentUser = { id: 'user-stud-1', role: 'STUDENT', student: { id: 'student-1' } };

    it('should reject instructor role from modifying enrollments', async () => {
      await expect(
        service.update('enr-1', { status: 'DROPPED' }, instructorUser),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should prevent student from dropping an enrollment that belongs to another student', async () => {
      mockPrisma.enrollment.findUnique.mockResolvedValue({
        id: 'enr-2',
        studentId: 'other-student-id',
        status: 'ENROLLED',
      });

      await expect(
        service.update('enr-2', { status: 'DROPPED' }, studentUser),
      ).rejects.toThrow(ForbiddenException);
    });

    it('stops a student dropping a course that already has a grade', async () => {
      mockPrisma.enrollment.findUnique.mockResolvedValue({
        id: 'enr-1',
        studentId: 'student-1',
        status: 'COMPLETED',
        grade: { numericGrade: 5.0 },
      });

      await expect(service.update('enr-1', { status: 'DROPPED' }, studentUser)).rejects.toThrow(
        ConflictException,
      );
      expect(mockPrisma.enrollment.update).not.toHaveBeenCalled();
    });

    it('should allow student to drop their own enrollment', async () => {
      mockPrisma.enrollment.findUnique.mockResolvedValue({
        id: 'enr-1',
        studentId: 'student-1',
        status: 'ENROLLED',
      });
      mockPrisma.enrollment.update.mockResolvedValue({
        id: 'enr-1',
        status: 'DROPPED',
      });

      const res = await service.update('enr-1', { status: 'DROPPED' }, studentUser);
      expect(res.status).toBe('DROPPED');
    });
  });

  describe('bulkEnroll - Multi-Course and Multi-Student Batch Operations', () => {
    const adminUser = { id: 'admin-1', role: 'ADMIN' };
    const instructorUser = { id: 'inst-1', role: 'INSTRUCTOR' };
    const studentUser = { id: 'user-stud-1', role: 'STUDENT', student: { id: 'student-1' } };

    it('should reject instructor role from executing bulk enroll', async () => {
      await expect(
        service.bulkEnroll({ studentId: 'student-1', courseOfferingIds: ['off-1'] }, instructorUser),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should prevent student role from bulk enrolling for other students', async () => {
      await expect(
        service.bulkEnroll({ studentId: 'different-student', courseOfferingIds: ['off-1'] }, studentUser),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should successfully bulk enroll multiple offerings for a student', async () => {
      mockPrisma.student.findUnique.mockResolvedValue({
        id: 'student-1',
        studentNumber: '2024-00001',
        status: 'ACTIVE',
      });
      mockPrisma.courseOffering.findUnique.mockImplementation(({ where }: any) => ({
        id: where.id,
        capacity: 40,
        course: { code: where.id === 'off-1' ? 'CS101' : 'MATH101' },
        section: 'Sec-A',
        term: { isCurrent: true },
      }));
      mockPrisma.enrollment.findUnique.mockResolvedValue(null);
      mockPrisma.enrollment.count.mockResolvedValue(10);
      mockPrisma.enrollment.create.mockImplementation(({ data }: any) => ({
        id: `enr-${data.courseOfferingId}`,
        ...data,
      }));

      const res = await service.bulkEnroll(
        { studentId: 'student-1', courseOfferingIds: ['off-1', 'off-2'] },
        studentUser,
      );

      expect(res.enrolledCount).toBe(2);
      expect(res.skippedCount).toBe(0);
      expect(res.enrollments).toHaveLength(2);
    });
  });

  describe('delete', () => {
    it('should throw ConflictException if enrollment already has an associated grade', async () => {
      mockPrisma.enrollment.findUnique.mockResolvedValue({
        id: 'enr-1',
        grade: { id: 'grade-1', numericGrade: 1.5 },
      });

      await expect(service.delete('enr-1')).rejects.toThrow(ConflictException);
    });
  });
});
