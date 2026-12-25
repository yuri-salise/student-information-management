import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../database/prisma.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UserQueryDto } from './dto/user-query.dto.js';
import { ProvisionAccountDto } from './dto/provision-account.dto.js';
import { PaginatedResult } from '../common/dto/paginated-result.dto.js';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: {
        student: {
          select: {
            id: true,
            studentNumber: true,
            programId: true,
            yearLevel: true,
            status: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });
  }

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        student: {
          select: {
            id: true,
            studentNumber: true,
            programId: true,
            yearLevel: true,
            status: true,
            firstName: true,
            lastName: true,
          },
        },
        _count: {
          select: {
            offerings: true,
          },
        },
      },
    });
    if (!user) return null;
    return this.sanitizeUser(user);
  }

  async findAll(query: UserQueryDto): Promise<PaginatedResult<any>> {
    const {
      page = 1,
      limit = 10,
      search,
      role,
      isActive,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * limit;
    const where: any = {};

    if (search && search.trim()) {
      const term = search.trim();
      where.OR = [
        { firstName: { contains: term, mode: 'insensitive' } },
        { lastName: { contains: term, mode: 'insensitive' } },
        { email: { contains: term, mode: 'insensitive' } },
      ];
    }

    if (role) {
      if (role.includes(',')) {
        const roles = role.split(',').map((r) => r.trim()).filter(Boolean);
        where.role = { in: roles };
      } else {
        where.role = role;
      }
    }

    if (typeof isActive === 'boolean') {
      where.isActive = isActive;
    }

    const validSortFields = ['firstName', 'lastName', 'email', 'role', 'isActive', 'createdAt'];
    const orderByField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';

    const [total, users] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        // Ties need a fixed order, or a row can show up on two pages
        orderBy: [
          { [orderByField]: sortOrder },
          { lastName: 'asc' },
          { firstName: 'asc' },
          { id: 'asc' },
        ],
        include: {
          student: {
            select: {
              id: true,
              studentNumber: true,
              programId: true,
              yearLevel: true,
              status: true,
              firstName: true,
              lastName: true,
              program: {
                select: {
                  code: true,
                  name: true,
                },
              },
            },
          },
          _count: {
            select: {
              offerings: true,
            },
          },
        },
      }),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      data: users.map((u) => this.sanitizeUser(u)),
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  async create(dto: CreateUserDto, currentRole?: string) {
    if ((dto.role === 'ADMIN' || dto.role === 'REGISTRAR') && currentRole !== 'ADMIN') {
      throw new ForbiddenException(
        'Only system administrators can create Admin or Registrar user accounts.',
      );
    }

    const normalizedEmail = dto.email.toLowerCase().trim();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      throw new ConflictException(`User with email "${dto.email}" already exists.`);
    }

    let linkedStudentId: string | null = null;
    if (dto.role === 'STUDENT') {
      if (dto.studentId) {
        const student = await this.prisma.student.findUnique({
          where: { id: dto.studentId },
        });
        if (!student) {
          throw new NotFoundException(`Student profile with ID "${dto.studentId}" not found.`);
        }
        if (student.userId) {
          throw new ConflictException(`Student already has a linked login user account.`);
        }
        linkedStudentId = student.id;
      } else {
        // Check if a student profile exists with matching email
        const studentByEmail = await this.prisma.student.findUnique({
          where: { email: normalizedEmail },
        });
        if (studentByEmail && !studentByEmail.userId) {
          linkedStudentId = studentByEmail.id;
        }
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const createdUser = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        role: dto.role,
        isActive: dto.isActive ?? true,
      },
    });

    if (linkedStudentId) {
      await this.prisma.student.update({
        where: { id: linkedStudentId },
        data: { userId: createdUser.id },
      });
    }

    return this.findById(createdUser.id);
  }

  async update(id: string, dto: UpdateUserDto, currentRole?: string) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`User with ID "${id}" was not found.`);
    }

    if (
      (existing.role === 'ADMIN' || existing.role === 'REGISTRAR') &&
      currentRole !== 'ADMIN'
    ) {
      throw new ForbiddenException(
        'Only system administrators can modify Admin or Registrar accounts.',
      );
    }

    if (
      (dto.role === 'ADMIN' || dto.role === 'REGISTRAR') &&
      currentRole !== 'ADMIN'
    ) {
      throw new ForbiddenException(
        'Only system administrators can assign the Admin or Registrar role.',
      );
    }

    const updateData: any = {};

    if (dto.firstName !== undefined) updateData.firstName = dto.firstName.trim();
    if (dto.lastName !== undefined) updateData.lastName = dto.lastName.trim();
    if (dto.role !== undefined) updateData.role = dto.role;
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;

    if (dto.email !== undefined) {
      const normalizedEmail = dto.email.toLowerCase().trim();
      if (normalizedEmail !== existing.email) {
        const duplicate = await this.prisma.user.findUnique({
          where: { email: normalizedEmail },
        });
        if (duplicate) {
          throw new ConflictException(`Email "${dto.email}" is already taken by another account.`);
        }
        updateData.email = normalizedEmail;
      }
    }

    if (dto.password) {
      updateData.passwordHash = await bcrypt.hash(dto.password, 10);
    }

    await this.prisma.user.update({
      where: { id },
      data: updateData,
    });

    if (dto.studentId) {
      const student = await this.prisma.student.findUnique({
        where: { id: dto.studentId },
      });
      if (!student) {
        throw new NotFoundException(`Student profile with ID "${dto.studentId}" not found.`);
      }
      await this.prisma.student.update({
        where: { id: dto.studentId },
        data: { userId: id },
      });
    }

    return this.findById(id);
  }

  async toggleStatus(id: string, currentUserId?: string, currentRole?: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User with ID "${id}" was not found.`);
    }

    if (currentUserId && user.id === currentUserId) {
      throw new ConflictException('You cannot deactivate your own logged-in account.');
    }

    if (
      (user.role === 'ADMIN' || user.role === 'REGISTRAR') &&
      currentRole !== 'ADMIN'
    ) {
      throw new ForbiddenException(
        'Only system administrators can modify Admin or Registrar account status.',
      );
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
    });

    return this.sanitizeUser(updated);
  }

  async provisionStudentAccount(studentId: string, dto: ProvisionAccountDto) {
    const student = await this.prisma.student.findUnique({
      where: { id: studentId },
    });
    if (!student) {
      throw new NotFoundException(`Student profile with ID "${studentId}" was not found.`);
    }

    if (student.userId) {
      const existingLinkedUser = await this.prisma.user.findUnique({
        where: { id: student.userId },
      });
      if (existingLinkedUser) {
        throw new ConflictException(
          `Student already has an active portal user account (${existingLinkedUser.email}).`,
        );
      }
    }

    const targetEmail = (dto.email || student.email).toLowerCase().trim();
    const existingUser = await this.prisma.user.findUnique({
      where: { email: targetEmail },
    });
    if (existingUser) {
      throw new ConflictException(
        `Email "${targetEmail}" is already registered to an existing user account.`,
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const newUser = await this.prisma.user.create({
      data: {
        email: targetEmail,
        passwordHash,
        firstName: student.firstName,
        lastName: student.lastName,
        role: 'STUDENT',
        isActive: true,
      },
    });

    await this.prisma.student.update({
      where: { id: student.id },
      data: { userId: newUser.id },
    });

    return this.findById(newUser.id);
  }

  sanitizeUser(user: any) {
    if (!user) return null;
    const { passwordHash: _passwordHash, ...sanitized } = user;
    return sanitized;
  }
}
