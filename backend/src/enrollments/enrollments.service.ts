import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto.js';
import { UpdateEnrollmentDto } from './dto/update-enrollment.dto.js';
import { BulkEnrollmentDto } from './dto/bulk-enrollment.dto.js';
import { EnrollmentQueryDto } from './dto/enrollment-query.dto.js';
import { PaginatedResult } from '../common/dto/paginated-result.dto.js';

@Injectable()
export class EnrollmentsService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: EnrollmentQueryDto, currentUser: any): Promise<PaginatedResult<any>> {
    const {
      page = 1,
      limit = 10,
      studentId,
      courseOfferingId,
      termId,
      status,
      sortBy = 'enrolledAt',
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * limit;
    const where: any = {};

    // 1. Strict object-level isolation for students
    if (currentUser.role === 'STUDENT') {
      const studentProfileId = currentUser.student?.id;
      if (!studentProfileId) {
        throw new ForbiddenException('No student profile associated with this account.');
      }
      where.studentId = studentProfileId;
    } else if (studentId) {
      where.studentId = studentId;
    }

    if (courseOfferingId) {
      where.courseOfferingId = courseOfferingId;
    }

    if (status) {
      where.status = status;
    }

    if (termId) {
      where.courseOffering = { termId };
    }

    const [total, data] = await Promise.all([
      this.prisma.enrollment.count({ where }),
      this.prisma.enrollment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          student: {
            select: {
              id: true,
              studentNumber: true,
              firstName: true,
              lastName: true,
              email: true,
              yearLevel: true,
              status: true,
            },
          },
          courseOffering: {
            include: {
              course: true,
              term: true,
              instructor: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
          grade: true,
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

  async findById(id: string, currentUser: any) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id },
      include: {
        student: {
          select: {
            id: true,
            studentNumber: true,
            firstName: true,
            lastName: true,
            email: true,
            yearLevel: true,
            status: true,
          },
        },
        courseOffering: {
          include: {
            course: true,
            term: true,
            instructor: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        grade: true,
      },
    });

    if (!enrollment) {
      throw new NotFoundException(`Enrollment with ID "${id}" was not found.`);
    }

    // Object-level isolation check
    if (currentUser.role === 'STUDENT' && enrollment.studentId !== currentUser.student?.id) {
      throw new ForbiddenException(
        'Object-level access violation: You cannot access enrollments of another student.',
      );
    }

    return enrollment;
  }

  async create(dto: CreateEnrollmentDto, currentUser: any) {
    // 1. Role verification for student role
    if (currentUser.role === 'STUDENT') {
      const studentProfileId = currentUser.student?.id;
      if (!studentProfileId || dto.studentId !== studentProfileId) {
        throw new ForbiddenException('Students can only enroll themselves into course offerings.');
      }
    }

    // 2. Validate student exists and is eligible
    const student = await this.prisma.student.findUnique({
      where: { id: dto.studentId },
    });
    if (!student) {
      throw new NotFoundException(`Student with ID "${dto.studentId}" does not exist.`);
    }
    if (student.status !== 'ACTIVE') {
      throw new ConflictException(
        `Cannot enroll student "${student.studentNumber}" because their status is ${student.status}.`,
      );
    }

    // 3. Validate course offering exists
    const offering = await this.prisma.courseOffering.findUnique({
      where: { id: dto.courseOfferingId },
      include: {
        course: true,
        term: true,
      },
    });
    if (!offering) {
      throw new NotFoundException(
        `Course offering with ID "${dto.courseOfferingId}" does not exist.`,
      );
    }

    // 4. INVARIANT: Duplicate Enrollment Prevention
    const existingEnrollment = await this.prisma.enrollment.findUnique({
      where: {
        studentId_courseOfferingId: {
          studentId: dto.studentId,
          courseOfferingId: dto.courseOfferingId,
        },
      },
    });

    if (existingEnrollment) {
      if (existingEnrollment.status === 'ENROLLED') {
        throw new ConflictException(
          `Student "${student.studentNumber}" is already actively enrolled in course "${offering.course.code} - ${offering.section}".`,
        );
      }
      if (existingEnrollment.status === 'COMPLETED') {
        throw new ConflictException(
          `Student "${student.studentNumber}" has already completed course offering "${offering.course.code} - ${offering.section}".`,
        );
      }
      // Re-enroll if previously dropped
      return this.prisma.enrollment.update({
        where: { id: existingEnrollment.id },
        data: { status: 'ENROLLED', enrolledAt: new Date() },
        include: {
          courseOffering: { include: { course: true, term: true } },
          student: true,
        },
      });
    }

    // 5. INVARIANT: Capacity validation
    const activeEnrollmentsCount = await this.prisma.enrollment.count({
      where: {
        courseOfferingId: dto.courseOfferingId,
        status: { not: 'DROPPED' },
      },
    });

    if (activeEnrollmentsCount >= offering.capacity) {
      throw new ConflictException(
        `Course offering "${offering.course.code} - ${offering.section}" has reached its maximum capacity of ${offering.capacity} students.`,
      );
    }

    return this.prisma.enrollment.create({
      data: {
        studentId: dto.studentId,
        courseOfferingId: dto.courseOfferingId,
        status: 'ENROLLED',
      },
      include: {
        student: true,
        courseOffering: {
          include: {
            course: true,
            term: true,
          },
        },
      },
    });
  }

  async bulkEnroll(dto: BulkEnrollmentDto, currentUser: any) {
    if (currentUser.role === 'INSTRUCTOR') {
      throw new ForbiddenException('Instructors are not authorized to perform enrollments.');
    }

    const pairs: Array<{ studentId: string; courseOfferingId: string }> = [];

    if (dto.studentId && dto.courseOfferingIds && dto.courseOfferingIds.length > 0) {
      for (const offeringId of dto.courseOfferingIds) {
        pairs.push({ studentId: dto.studentId, courseOfferingId: offeringId });
      }
    } else if (dto.courseOfferingId && dto.studentIds && dto.studentIds.length > 0) {
      for (const studId of dto.studentIds) {
        pairs.push({ studentId: studId, courseOfferingId: dto.courseOfferingId });
      }
    } else {
      throw new BadRequestException(
        'Invalid bulk enrollment request: Must provide either (studentId + courseOfferingIds) or (courseOfferingId + studentIds).',
      );
    }

    // Role verification for students
    if (currentUser.role === 'STUDENT') {
      const studentProfileId = currentUser.student?.id;
      if (!studentProfileId) {
        throw new ForbiddenException('No student profile associated with this account.');
      }
      for (const pair of pairs) {
        if (pair.studentId !== studentProfileId) {
          throw new ForbiddenException('Students can only enroll themselves into course offerings.');
        }
      }
    }

    const enrollments: any[] = [];
    const errors: string[] = [];

    for (const pair of pairs) {
      try {
        const student = await this.prisma.student.findUnique({
          where: { id: pair.studentId },
        });
        if (!student) {
          errors.push(`Student with ID "${pair.studentId}" does not exist.`);
          continue;
        }
        if (student.status !== 'ACTIVE') {
          errors.push(`Student ${student.studentNumber} is ${student.status} and cannot be enrolled.`);
          continue;
        }

        const offering = await this.prisma.courseOffering.findUnique({
          where: { id: pair.courseOfferingId },
          include: { course: true, term: true },
        });
        if (!offering) {
          errors.push(`Course offering "${pair.courseOfferingId}" does not exist.`);
          continue;
        }

        // Duplicate check
        const existingEnrollment = await this.prisma.enrollment.findUnique({
          where: {
            studentId_courseOfferingId: {
              studentId: pair.studentId,
              courseOfferingId: pair.courseOfferingId,
            },
          },
        });

        if (existingEnrollment) {
          if (existingEnrollment.status === 'ENROLLED') {
            errors.push(
              `Student ${student.studentNumber} is already enrolled in ${offering.course.code} - ${offering.section}.`,
            );
            continue;
          }
          if (existingEnrollment.status === 'COMPLETED') {
            errors.push(
              `Student ${student.studentNumber} has already completed ${offering.course.code} - ${offering.section}.`,
            );
            continue;
          }
          // Re-enroll if previously dropped
          const updated = await this.prisma.enrollment.update({
            where: { id: existingEnrollment.id },
            data: { status: 'ENROLLED', enrolledAt: new Date() },
            include: {
              courseOffering: { include: { course: true, term: true } },
              student: true,
            },
          });
          enrollments.push(updated);
          continue;
        }

        // Capacity check
        const activeCount = await this.prisma.enrollment.count({
          where: {
            courseOfferingId: pair.courseOfferingId,
            status: { not: 'DROPPED' },
          },
        });

        if (activeCount >= offering.capacity) {
          errors.push(
            `Offering ${offering.course.code} - ${offering.section} is at full capacity (${offering.capacity}/${offering.capacity}).`,
          );
          continue;
        }

        const created = await this.prisma.enrollment.create({
          data: {
            studentId: pair.studentId,
            courseOfferingId: pair.courseOfferingId,
            status: 'ENROLLED',
          },
          include: {
            student: true,
            courseOffering: {
              include: { course: true, term: true },
            },
          },
        });
        enrollments.push(created);
      } catch (err: any) {
        errors.push(err.message || `Failed to enroll student ${pair.studentId}`);
      }
    }

    return {
      enrolledCount: enrollments.length,
      skippedCount: errors.length,
      enrollments,
      errors,
    };
  }

  async update(id: string, dto: UpdateEnrollmentDto, currentUser: any) {
    if (currentUser.role === 'INSTRUCTOR') {
      throw new ForbiddenException('Instructors are not authorized to modify course enrollments.');
    }

    const enrollment = await this.findById(id, currentUser);

    if (currentUser.role === 'STUDENT') {
      // Students may only DROP their own enrollment
      if (dto.status !== 'DROPPED') {
        throw new ForbiddenException('Students are only authorized to drop course enrollments.');
      }
      if (enrollment.studentId !== currentUser.student?.id) {
        throw new ForbiddenException('Students can only drop their own course enrollments.');
      }
    }

    return this.prisma.enrollment.update({
      where: { id },
      data: {
        status: dto.status,
      },
      include: {
        student: true,
        courseOffering: {
          include: {
            course: true,
            term: true,
          },
        },
        grade: true,
      },
    });
  }

  async delete(id: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id },
      include: { grade: true },
    });

    if (!enrollment) {
      throw new NotFoundException(`Enrollment with ID "${id}" was not found.`);
    }

    if (enrollment.grade) {
      throw new ConflictException(
        'Cannot permanently delete an enrollment that already has an associated academic grade.',
      );
    }

    await this.prisma.enrollment.delete({
      where: { id },
    });

    return { message: 'Enrollment record successfully deleted.' };
  }
}
