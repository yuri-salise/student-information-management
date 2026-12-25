import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GradesService } from './grades.service.js';
import { ConflictException, ForbiddenException } from '@nestjs/common';

describe('GradesService', () => {
  let service: GradesService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      grade: {
        count: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
      enrollment: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      $transaction: vi.fn((callback) => callback(mockPrisma)),
    };
    service = new GradesService(mockPrisma);
  });

  describe('create - Instructor Authorization & Grade Semantics', () => {
    it('should throw ForbiddenException if instructor attempts to grade an unassigned offering', async () => {
      const unauthorizedInstructor = { id: 'instr-other', role: 'INSTRUCTOR' };
      mockPrisma.enrollment.findUnique.mockResolvedValue({
        id: 'enr-1',
        courseOffering: {
          id: 'offering-1',
          instructorId: 'instr-assigned-smith', // Assigned to smith, not this user
        },
        grade: null,
      });

      await expect(
        service.create(
          { enrollmentId: 'enr-1', numericGrade: 1.5 },
          unauthorizedInstructor,
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should calculate Passed remarks and A- letter grade for collegiate grade 1.5', async () => {
      const authorizedInstructor = { id: 'instr-smith', role: 'INSTRUCTOR' };
      mockPrisma.enrollment.findUnique.mockResolvedValue({
        id: 'enr-1',
        courseOffering: {
          id: 'offering-1',
          instructorId: 'instr-smith',
        },
        grade: null,
      });

      mockPrisma.grade.create.mockResolvedValue({
        id: 'g1',
        enrollmentId: 'enr-1',
        numericGrade: 1.5,
        letterGrade: 'A-',
        remarks: 'Passed',
      });

      const _result = await service.create(
        { enrollmentId: 'enr-1', numericGrade: 1.5 },
        authorizedInstructor,
      );

      expect(mockPrisma.grade.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            letterGrade: 'A-',
            remarks: 'Passed',
            numericGrade: 1.5,
          }),
        }),
      );
      // Verify enrollment marked as COMPLETED
      expect(mockPrisma.enrollment.update).toHaveBeenCalledWith({
        where: { id: 'enr-1' },
        data: { status: 'COMPLETED' },
      });
    });

    it('should derive Failed remarks and F letter grade for grade > 3.0', async () => {
      const admin = { id: 'admin-1', role: 'ADMIN' };
      mockPrisma.enrollment.findUnique.mockResolvedValue({
        id: 'enr-2',
        courseOffering: { instructorId: 'any' },
        grade: null,
      });

      mockPrisma.grade.create.mockResolvedValue({
        id: 'g2',
        numericGrade: 5.0,
        letterGrade: 'F',
        remarks: 'Failed',
      });

      await service.create({ enrollmentId: 'enr-2', numericGrade: 5.0 }, admin);

      expect(mockPrisma.grade.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            letterGrade: 'F',
            remarks: 'Failed',
          }),
        }),
      );
    });

    it('should throw ConflictException if grade already exists for this enrollment', async () => {
      const admin = { id: 'admin-1', role: 'ADMIN' };
      mockPrisma.enrollment.findUnique.mockResolvedValue({
        id: 'enr-1',
        courseOffering: { instructorId: 'any' },
        grade: { id: 'existing-grade', numericGrade: 2.0 },
      });

      await expect(
        service.create({ enrollmentId: 'enr-1', numericGrade: 1.75 }, admin),
      ).rejects.toThrow(ConflictException);
    });
  });

  it('refuses to grade a dropped enrollment', async () => {
    mockPrisma.enrollment.findUnique.mockResolvedValue({
      id: 'enr-1',
      status: 'DROPPED',
      courseOffering: { instructorId: 'instr-smith' },
      grade: null,
    });
    await expect(
      service.create({ enrollmentId: 'enr-1', numericGrade: 1.5 }, { id: 'admin-1', role: 'ADMIN' }),
    ).rejects.toThrow(ConflictException);
  });

  it('refuses remarks that contradict the grade', async () => {
    mockPrisma.enrollment.findUnique.mockResolvedValue({
      id: 'enr-1',
      courseOffering: { instructorId: 'instr-smith' },
      grade: null,
    });
    await expect(
      service.create(
        { enrollmentId: 'enr-1', numericGrade: 5, remarks: 'Passed' },
        { id: 'admin-1', role: 'ADMIN' },
      ),
    ).rejects.toThrow(/cannot be recorded as Passed/);
  });

  describe('update', () => {
    const smith = { id: 'instr-smith', role: 'INSTRUCTOR' };
    const failed = {
      id: 'g1',
      numericGrade: 5,
      letterGrade: 'F',
      remarks: 'Failed',
      enrollment: { courseOffering: { instructorId: 'instr-smith' } },
    };

    it('derives the letter and remarks again when the number changes', async () => {
      mockPrisma.grade.findUnique.mockResolvedValue(failed);
      await service.update('g1', { numericGrade: 1.5 }, smith);
      expect(mockPrisma.grade.update.mock.calls[0][0].data).toMatchObject({
        numericGrade: 1.5,
        letterGrade: 'A-',
        remarks: 'Passed',
      });
    });

    it('stops an instructor reading or changing a grade in another section', async () => {
      mockPrisma.grade.findUnique.mockResolvedValue(failed);
      const other = { id: 'instr-other', role: 'INSTRUCTOR' };
      await expect(service.findById('g1', other)).rejects.toThrow(ForbiddenException);
      await expect(service.update('g1', { numericGrade: 1 }, other)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  it('keeps the instructor filter when a term filter is added', async () => {
    mockPrisma.grade.count.mockResolvedValue(0);
    mockPrisma.grade.findMany.mockResolvedValue([]);
    await service.findAll({ termId: 'term-1' }, { id: 'instr-smith', role: 'INSTRUCTOR' });
    expect(mockPrisma.grade.findMany.mock.calls[0][0].where).toEqual({
      enrollment: { courseOffering: { instructorId: 'instr-smith', termId: 'term-1' } },
    });
  });
});
