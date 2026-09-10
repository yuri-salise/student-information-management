import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StudentsService } from './students.service.js';
import { ConflictException, NotFoundException } from '@nestjs/common';

describe('StudentsService', () => {
  let service: StudentsService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      student: {
        count: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      program: {
        findUnique: vi.fn(),
      },
      enrollment: {
        count: vi.fn(),
      },
    };
    service = new StudentsService(mockPrisma);
  });

  describe('findAll', () => {
    it('should return paginated students with metadata envelope', async () => {
      mockPrisma.student.count.mockResolvedValue(25);
      mockPrisma.student.findMany.mockResolvedValue([
        { id: 's1', studentNumber: '2024-00001', firstName: 'Alice', lastName: 'Guo' },
      ]);

      const result = await service.findAll({ page: 2, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.meta).toEqual({
        total: 25,
        page: 2,
        limit: 10,
        totalPages: 3,
        hasNextPage: true,
        hasPrevPage: true,
      });
    });

    it('should correctly apply multi-field search and filters', async () => {
      mockPrisma.student.count.mockResolvedValue(1);
      mockPrisma.student.findMany.mockResolvedValue([
        { id: 's1', studentNumber: '2024-00001', firstName: 'John' },
      ]);

      await service.findAll({
        search: 'John',
        programId: 'prog-1',
        status: 'ACTIVE',
        yearLevel: 2,
      });

      expect(mockPrisma.student.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            programId: 'prog-1',
            status: 'ACTIVE',
            yearLevel: 2,
            OR: expect.arrayContaining([
              { studentNumber: { contains: 'John', mode: 'insensitive' } },
              { firstName: { contains: 'John', mode: 'insensitive' } },
            ]),
          }),
        }),
      );
    });
  });

  describe('create', () => {
    it('should create student when program exists and studentNumber/email are unique', async () => {
      mockPrisma.program.findUnique.mockResolvedValue({ id: 'p1', code: 'BSCS' });
      mockPrisma.student.findUnique.mockResolvedValue(null);
      mockPrisma.student.create.mockResolvedValue({
        id: 's1',
        studentNumber: '2024-00001',
        email: 'alice@sims.edu',
      });

      const result = await service.create({
        studentNumber: '2024-00001',
        firstName: 'Alice',
        lastName: 'Guo',
        email: 'alice@sims.edu',
        yearLevel: 1,
        programId: 'p1',
      });

      expect(result).toHaveProperty('id', 's1');
      expect(mockPrisma.student.create).toHaveBeenCalled();
    });

    it('should throw ConflictException if studentNumber already exists', async () => {
      mockPrisma.program.findUnique.mockResolvedValue({ id: 'p1', code: 'BSCS' });
      mockPrisma.student.findUnique.mockResolvedValueOnce({ id: 'existing' });

      await expect(
        service.create({
          studentNumber: '2024-00001',
          firstName: 'Alice',
          lastName: 'Guo',
          email: 'alice@sims.edu',
          yearLevel: 1,
          programId: 'p1',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw NotFoundException if program does not exist', async () => {
      mockPrisma.program.findUnique.mockResolvedValue(null);

      await expect(
        service.create({
          studentNumber: '2024-00001',
          firstName: 'Alice',
          lastName: 'Guo',
          email: 'alice@sims.edu',
          yearLevel: 1,
          programId: 'non-existent',
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('should soft-deactivate student when active enrollments exist', async () => {
      mockPrisma.student.findUnique.mockResolvedValue({
        id: 's1',
        studentNumber: '2024-00001',
        status: 'ACTIVE',
      });
      mockPrisma.enrollment.count.mockResolvedValue(3);
      mockPrisma.student.update.mockResolvedValue({ id: 's1', status: 'INACTIVE' });

      const result = await service.delete('s1');

      expect(result.status).toBe('INACTIVE');
      expect(mockPrisma.student.update).toHaveBeenCalledWith({
        where: { id: 's1' },
        data: { status: 'INACTIVE' },
      });
      expect(mockPrisma.student.delete).not.toHaveBeenCalled();
    });

    it('should permanently delete student if 0 enrollments exist', async () => {
      mockPrisma.student.findUnique.mockResolvedValue({
        id: 's1',
        studentNumber: '2024-00001',
      });
      mockPrisma.enrollment.count.mockResolvedValue(0);
      mockPrisma.student.delete.mockResolvedValue({ id: 's1' });

      const result = await service.delete('s1');

      expect(result.message).toContain('successfully deleted');
      expect(mockPrisma.student.delete).toHaveBeenCalledWith({ where: { id: 's1' } });
    });
  });
});
