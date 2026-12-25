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
      user: {
        update: vi.fn(),
      },
    };
    service = new StudentsService(mockPrisma);
  });

  describe('findAll', () => {
    it.each([
      ['yes', { not: null }],
      ['no', null],
    ] as const)('should filter by portalLogin=%s', async (portalLogin, userId) => {
      mockPrisma.student.count.mockResolvedValue(0);
      mockPrisma.student.findMany.mockResolvedValue([]);

      await service.findAll({ portalLogin });

      expect(mockPrisma.student.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ userId }) }),
      );
    });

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

  describe('update', () => {
    it('should update student and sync linked user when userId is present', async () => {
      mockPrisma.student.findUnique
        .mockResolvedValueOnce({
          id: 's1',
          studentNumber: '2024-00001',
          firstName: 'Juan',
          lastName: 'Dela Cruz',
          email: 'student.demo@sims.edu',
          userId: 'u1',
        });

      mockPrisma.student.update.mockResolvedValue({
        id: 's1',
        studentNumber: '2024-00001',
        firstName: 'Yuri',
        lastName: 'Salise',
        email: 'student.demo@sims.edu',
        userId: 'u1',
      });
      mockPrisma.user.update.mockResolvedValue({ id: 'u1' });

      const result = await service.update('s1', {
        firstName: 'Yuri',
        lastName: 'Salise',
      });

      expect(result.firstName).toBe('Yuri');
      expect(mockPrisma.student.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 's1' },
          data: expect.objectContaining({ firstName: 'Yuri', lastName: 'Salise' }),
        }),
      );
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'u1' },
        data: expect.objectContaining({ firstName: 'Yuri', lastName: 'Salise' }),
      });
    });

    it('should update student without user update when student has no userId', async () => {
      mockPrisma.student.findUnique
        .mockResolvedValueOnce({
          id: 's2',
          studentNumber: '2024-00002',
          firstName: 'Maria',
          lastName: 'Santos',
          userId: null,
        });

      mockPrisma.student.update.mockResolvedValue({
        id: 's2',
        studentNumber: '2024-00002',
        firstName: 'Maria Clara',
        lastName: 'Santos',
        userId: null,
      });

      const result = await service.update('s2', {
        firstName: 'Maria Clara',
      });

      expect(result.firstName).toBe('Maria Clara');
      expect(mockPrisma.user.update).not.toHaveBeenCalled();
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

  it('only links a student login, so a registrar cannot reach a staff account', async () => {
    mockPrisma.student.findUnique.mockResolvedValue({ id: 's1', studentNumber: '2024-00001' });
    mockPrisma.user.findUnique = vi.fn().mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });

    await expect(
      service.update('s1', { userId: 'admin-1', email: 'new@example.test' }),
    ).rejects.toThrow(/Only a student login/);
    expect(mockPrisma.user.update).not.toHaveBeenCalled();
  });

  it('asks for a portal password instead of using a default one', async () => {
    await expect(
      service.create({ createPortalAccount: true, programId: 'p1' } as any),
    ).rejects.toThrow(/initial password/);
  });
});
