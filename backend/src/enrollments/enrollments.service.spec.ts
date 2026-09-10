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
