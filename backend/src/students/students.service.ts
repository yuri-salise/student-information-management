import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../database/prisma.service.js';
import { CreateStudentDto } from './dto/create-student.dto.js';
import { UpdateStudentDto } from './dto/update-student.dto.js';
import { StudentQueryDto } from './dto/student-query.dto.js';
import { ProvisionAccountDto } from '../users/dto/provision-account.dto.js';
import { PaginatedResult } from '../common/dto/paginated-result.dto.js';

@Injectable()
export class StudentsService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: StudentQueryDto): Promise<PaginatedResult<any>> {
    const {
      page = 1,
      limit = 10,
      search,
      programId,
      status,
      yearLevel,
      portalLogin,
      sortBy = 'studentNumber',
      sortOrder = 'asc',
    } = query;

    const skip = (page - 1) * limit;
    const where: any = {};

    if (search) {
      where.OR = [
        { studentNumber: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (programId) {
      where.programId = programId;
    }

    if (status) {
      where.status = status;
    }

    if (yearLevel) {
      where.yearLevel = yearLevel;
    }

    if (portalLogin) {
      where.userId = portalLogin === 'yes' ? { not: null } : null;
    }

    const validSortFields = [
      'studentNumber',
      'lastName',
      'firstName',
      'yearLevel',
      'status',
      'createdAt',
    ];
    const orderByField = validSortFields.includes(sortBy) ? sortBy : 'studentNumber';

    const [total, data] = await Promise.all([
      this.prisma.student.count({ where }),
      this.prisma.student.findMany({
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
          program: {
            select: {
              id: true,
              code: true,
              name: true,
              department: true,
            },
          },
          user: {
            select: {
              id: true,
              email: true,
              role: true,
              isActive: true,
            },
          },
          _count: {
            select: { enrollments: true },
          },
        },
      }),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      data,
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

  async findById(id: string) {
    const student = await this.prisma.student.findUnique({
      where: { id },
      include: {
        program: true,
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            isActive: true,
          },
        },
        _count: {
          select: { enrollments: true },
        },
      },
    });

    if (!student) {
      throw new NotFoundException(`Student with ID "${id}" was not found.`);
    }

    return student;
  }

  /** Name and email edits are copied to the linked login, so it must be a student login. */
  private async assertStudentLogin(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (user?.role !== 'STUDENT') {
      throw new BadRequestException('Only a student login can be linked to a student record.');
    }
  }

  async create(dto: CreateStudentDto) {
    if (dto.userId) await this.assertStudentLogin(dto.userId);
    if (dto.createPortalAccount && !dto.portalPassword) {
      throw new BadRequestException('Set an initial password for the portal account.');
    }

    // 1. Verify program exists
    const program = await this.prisma.program.findUnique({
      where: { id: dto.programId },
    });
    if (!program) {
      throw new NotFoundException(`Program with ID "${dto.programId}" does not exist.`);
    }

    // 2. Check student number uniqueness
    const existingNum = await this.prisma.student.findUnique({
      where: { studentNumber: dto.studentNumber.trim() },
    });
    if (existingNum) {
      throw new ConflictException(
        `Student with student number "${dto.studentNumber}" already exists.`,
      );
    }

    // 3. Check email uniqueness
    const existingEmail = await this.prisma.student.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
    });
    if (existingEmail) {
      throw new ConflictException(`Student with email "${dto.email}" already exists.`);
    }

    let finalUserId = dto.userId;
    if (dto.createPortalAccount) {
      const normalizedEmail = dto.email.trim().toLowerCase();
      const existingUser = await this.prisma.user.findUnique({
        where: { email: normalizedEmail },
      });
      if (existingUser) {
        throw new ConflictException(
          `A user account with email "${dto.email}" already exists.`,
        );
      }
      const passwordHash = await bcrypt.hash(dto.portalPassword!, 10);
      const user = await this.prisma.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          firstName: dto.firstName.trim(),
          lastName: dto.lastName.trim(),
          role: 'STUDENT',
          isActive: true,
        },
      });
      finalUserId = user.id;
    }

    const created = await this.prisma.student.create({
      data: {
        studentNumber: dto.studentNumber.trim(),
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        email: dto.email.trim().toLowerCase(),
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
        gender: dto.gender?.trim(),
        address: dto.address?.trim(),
        contactNumber: dto.contactNumber?.trim(),
        yearLevel: dto.yearLevel,
        status: dto.status ?? 'ACTIVE',
        programId: dto.programId,
        userId: finalUserId,
      },
      include: {
        program: true,
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            isActive: true,
          },
        },
      },
    });

    if (finalUserId && this.prisma.user) {
      await this.prisma.user
        .update({
          where: { id: finalUserId },
          data: {
            firstName: dto.firstName.trim(),
            lastName: dto.lastName.trim(),
            email: dto.email.trim().toLowerCase(),
          },
        })
        .catch(() => {});
    }

    return created;
  }

  async provisionAccount(id: string, dto: ProvisionAccountDto) {
    const student = await this.prisma.student.findUnique({ where: { id } });
    if (!student) {
      throw new NotFoundException(`Student with ID "${id}" was not found.`);
    }

    if (student.userId) {
      const existing = await this.prisma.user.findUnique({ where: { id: student.userId } });
      if (existing) {
        throw new ConflictException(
          `Student already has an active linked login account (${existing.email}).`,
        );
      }
    }

    const email = (dto.email || student.email).toLowerCase().trim();
    const existingUser = await this.prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new ConflictException(
        `Email "${email}" is already registered to an existing user account.`,
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName: student.firstName,
        lastName: student.lastName,
        role: 'STUDENT',
        isActive: true,
      },
    });

    await this.prisma.student.update({
      where: { id: student.id },
      data: { userId: user.id },
    });

    return this.findById(student.id);
  }

  async update(id: string, dto: UpdateStudentDto) {
    const student = await this.findById(id);
    if (dto.userId) await this.assertStudentLogin(dto.userId);

    if (dto.programId) {
      const program = await this.prisma.program.findUnique({
        where: { id: dto.programId },
      });
      if (!program) {
        throw new NotFoundException(`Program with ID "${dto.programId}" does not exist.`);
      }
    }

    if (dto.studentNumber) {
      const existing = await this.prisma.student.findUnique({
        where: { studentNumber: dto.studentNumber.trim() },
      });
      if (existing && existing.id !== id) {
        throw new ConflictException(
          `Student with student number "${dto.studentNumber}" already exists.`,
        );
      }
    }

    if (dto.email) {
      const existing = await this.prisma.student.findUnique({
        where: { email: dto.email.trim().toLowerCase() },
      });
      if (existing && existing.id !== id) {
        throw new ConflictException(`Student with email "${dto.email}" already exists.`);
      }
    }

    const updated = await this.prisma.student.update({
      where: { id },
      data: {
        ...(dto.studentNumber && { studentNumber: dto.studentNumber.trim() }),
        ...(dto.firstName && { firstName: dto.firstName.trim() }),
        ...(dto.lastName && { lastName: dto.lastName.trim() }),
        ...(dto.email && { email: dto.email.trim().toLowerCase() }),
        ...(dto.dateOfBirth !== undefined && {
          dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
        }),
        ...(dto.gender !== undefined && { gender: dto.gender?.trim() }),
        ...(dto.address !== undefined && { address: dto.address?.trim() }),
        ...(dto.contactNumber !== undefined && { contactNumber: dto.contactNumber?.trim() }),
        ...(dto.yearLevel !== undefined && { yearLevel: dto.yearLevel }),
        ...(dto.status && { status: dto.status }),
        ...(dto.programId && { programId: dto.programId }),
        ...(dto.userId !== undefined && { userId: dto.userId }),
      },
      include: {
        program: true,
      },
    });

    const targetUserId = updated.userId || student.userId;
    if (targetUserId && (dto.firstName || dto.lastName || dto.email) && this.prisma.user) {
      await this.prisma.user
        .update({
          where: { id: targetUserId },
          data: {
            ...(dto.firstName && { firstName: dto.firstName.trim() }),
            ...(dto.lastName && { lastName: dto.lastName.trim() }),
            ...(dto.email && { email: dto.email.trim().toLowerCase() }),
          },
        })
        .catch(() => {});
    }

    return updated;
  }

  async delete(id: string) {
    const student = await this.findById(id);

    const enrollmentsCount = await this.prisma.enrollment.count({
      where: { studentId: id },
    });

    if (enrollmentsCount > 0) {
      // Soft deactivation to preserve historical academic integrity
      await this.prisma.student.update({
        where: { id },
        data: { status: 'INACTIVE' },
      });
      return {
        message: `Student "${student.studentNumber}" has existing enrollment records and was deactivated instead of permanently deleted.`,
        status: 'INACTIVE',
      };
    }

    await this.prisma.student.delete({
      where: { id },
    });

    return { message: `Student "${student.studentNumber}" successfully deleted.` };
  }
}
