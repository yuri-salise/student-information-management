import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { CreateStudentDto } from './dto/create-student.dto.js';
import { UpdateStudentDto } from './dto/update-student.dto.js';
import { StudentQueryDto } from './dto/student-query.dto.js';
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
        orderBy: { [orderByField]: sortOrder },
        include: {
          program: {
            select: {
              id: true,
              code: true,
              name: true,
              department: true,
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

  async create(dto: CreateStudentDto) {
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
        userId: dto.userId,
      },
      include: {
        program: true,
      },
    });

    if (dto.userId && this.prisma.user) {
      await this.prisma.user
        .update({
          where: { id: dto.userId },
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

  async update(id: string, dto: UpdateStudentDto) {
    const student = await this.findById(id);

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
