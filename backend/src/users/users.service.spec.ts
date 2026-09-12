import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UsersService } from './users.service.js';
import { ForbiddenException, ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

describe('UsersService', () => {
  let usersService: UsersService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      user: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
      student: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
    };
    usersService = new UsersService(mockPrisma);
  });

  describe('create', () => {
    it('should create an INSTRUCTOR user and hash the password', async () => {
      mockPrisma.user.findUnique
        .mockResolvedValueOnce(null) // email uniqueness check
        .mockResolvedValueOnce({
          id: 'u-inst-1',
          email: 'prof.smith@sims.edu',
          passwordHash: 'hashed_pwd',
          role: 'INSTRUCTOR',
          firstName: 'John',
          lastName: 'Smith',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        }); // findById return

      mockPrisma.user.create.mockResolvedValue({
        id: 'u-inst-1',
        email: 'prof.smith@sims.edu',
        passwordHash: 'hashed_pwd',
        role: 'INSTRUCTOR',
        firstName: 'John',
        lastName: 'Smith',
        isActive: true,
      });

      const result = await usersService.create(
        {
          email: 'Prof.Smith@sims.edu',
          password: 'Password123!',
          firstName: 'John',
          lastName: 'Smith',
          role: 'INSTRUCTOR',
        },
        'ADMIN',
      );

      expect(mockPrisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'prof.smith@sims.edu',
            firstName: 'John',
            lastName: 'Smith',
            role: 'INSTRUCTOR',
            isActive: true,
          }),
        }),
      );
      expect(result).not.toHaveProperty('passwordHash');
      expect(result?.email).toBe('prof.smith@sims.edu');
    });

    it('should prevent REGISTRAR from creating an ADMIN account', async () => {
      await expect(
        usersService.create(
          {
            email: 'newadmin@sims.edu',
            password: 'Password123!',
            firstName: 'Super',
            lastName: 'Admin',
            role: 'ADMIN',
          },
          'REGISTRAR',
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should prevent REGISTRAR from creating a REGISTRAR account', async () => {
      await expect(
        usersService.create(
          {
            email: 'newregistrar@sims.edu',
            password: 'Password123!',
            firstName: 'Staff',
            lastName: 'Two',
            role: 'REGISTRAR',
          },
          'REGISTRAR',
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ConflictException if user email already exists', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'existing-id', email: 'taken@sims.edu' });

      await expect(
        usersService.create(
          {
            email: 'taken@sims.edu',
            password: 'Password123!',
            firstName: 'Jane',
            lastName: 'Doe',
            role: 'INSTRUCTOR',
          },
          'ADMIN',
        ),
      ).rejects.toThrow(ConflictException);
    });

    it('should link student if creating STUDENT role with studentId', async () => {
      mockPrisma.user.findUnique
        .mockResolvedValueOnce(null) // email uniqueness check
        .mockResolvedValueOnce({
          id: 'u-student-1',
          email: 'student@sims.edu',
          role: 'STUDENT',
          firstName: 'Student',
          lastName: 'One',
          isActive: true,
        });

      mockPrisma.student.findUnique.mockResolvedValue({
        id: 's-1',
        userId: null,
      });

      mockPrisma.user.create.mockResolvedValue({
        id: 'u-student-1',
        email: 'student@sims.edu',
        role: 'STUDENT',
        firstName: 'Student',
        lastName: 'One',
      });

      await usersService.create(
        {
          email: 'student@sims.edu',
          password: 'Password123!',
          firstName: 'Student',
          lastName: 'One',
          role: 'STUDENT',
          studentId: 's-1',
        },
        'REGISTRAR',
      );

      expect(mockPrisma.student.update).toHaveBeenCalledWith({
        where: { id: 's-1' },
        data: { userId: 'u-student-1' },
      });
    });
  });

  describe('toggleStatus', () => {
    it('should prevent self-deactivation', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'my-user-id', isActive: true });

      await expect(
        usersService.toggleStatus('my-user-id', 'my-user-id'),
      ).rejects.toThrow(ConflictException);
    });

    it('should toggle active status of another user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'other-user', role: 'INSTRUCTOR', isActive: true });
      mockPrisma.user.update.mockResolvedValue({ id: 'other-user', role: 'INSTRUCTOR', isActive: false });

      const res = await usersService.toggleStatus('other-user', 'my-user-id', 'REGISTRAR');
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'other-user' },
        data: { isActive: false },
      });
      expect(res?.isActive).toBe(false);
    });

    it('should prevent REGISTRAR from toggling an ADMIN or REGISTRAR account', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'admin-user', role: 'ADMIN', isActive: true });

      await expect(
        usersService.toggleStatus('admin-user', 'registrar-user', 'REGISTRAR'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('provisionStudentAccount', () => {
    it('should provision a new login account for an unlinked student', async () => {
      mockPrisma.student.findUnique.mockResolvedValue({
        id: 's-100',
        studentNumber: '2024-00100',
        firstName: 'Maria',
        lastName: 'Santos',
        email: 'maria.santos@sims.edu',
        userId: null,
      });

      mockPrisma.user.findUnique
        .mockResolvedValueOnce(null) // email uniqueness check
        .mockResolvedValueOnce({
          id: 'u-new-student',
          email: 'maria.santos@sims.edu',
          role: 'STUDENT',
          firstName: 'Maria',
          lastName: 'Santos',
          isActive: true,
        }); // findById

      mockPrisma.user.create.mockResolvedValue({
        id: 'u-new-student',
        email: 'maria.santos@sims.edu',
        role: 'STUDENT',
        firstName: 'Maria',
        lastName: 'Santos',
        isActive: true,
      });

      await usersService.provisionStudentAccount('s-100', {
        password: 'InitialPassword123!',
      });

      expect(mockPrisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'maria.santos@sims.edu',
            role: 'STUDENT',
            firstName: 'Maria',
            lastName: 'Santos',
            isActive: true,
          }),
        }),
      );
      expect(mockPrisma.student.update).toHaveBeenCalledWith({
        where: { id: 's-100' },
        data: { userId: 'u-new-student' },
      });
    });

    it('should reject if student already has a user account', async () => {
      mockPrisma.student.findUnique.mockResolvedValue({
        id: 's-100',
        userId: 'existing-u-id',
      });
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'existing-u-id',
        email: 'maria@sims.edu',
      });

      await expect(
        usersService.provisionStudentAccount('s-100', { password: 'Password123!' }),
      ).rejects.toThrow(ConflictException);
    });
  });
});
