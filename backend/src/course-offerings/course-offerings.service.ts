import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { CreateCourseOfferingDto } from './dto/create-course-offering.dto.js';
import { UpdateCourseOfferingDto } from './dto/update-course-offering.dto.js';
import { CourseOfferingQueryDto } from './dto/course-offering-query.dto.js';
import { PaginatedResult } from '../common/dto/paginated-result.dto.js';

@Injectable()
export class CourseOfferingsService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: CourseOfferingQueryDto): Promise<PaginatedResult<any>> {
    const {
      page = 1,
      limit = 10,
      search,
      termId,
      courseId,
      instructorId,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * limit;
    const where: any = {};

    if (search) {
      where.OR = [
        { section: { contains: search, mode: 'insensitive' } },
        { course: { code: { contains: search, mode: 'insensitive' } } },
        { course: { title: { contains: search, mode: 'insensitive' } } },
      ];
    }

    if (termId) where.termId = termId;
    if (courseId) where.courseId = courseId;
    if (instructorId) where.instructorId = instructorId;

    const [total, offerings] = await Promise.all([
      this.prisma.courseOffering.count({ where }),
      this.prisma.courseOffering.findMany({
        where,
        skip,
        take: limit,
        orderBy: [
          sortBy === 'course' ? { course: { code: sortOrder } } : { [sortBy]: sortOrder },
          { section: 'asc' },
          { id: 'asc' },
        ],
        include: {
          course: true,
          term: true,
          instructor: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              role: true,
            },
          },
          enrollments: {
            where: { status: { not: 'DROPPED' } },
            select: { grade: { select: { id: true } } },
          },
        },
      }),
    ]);

    const data = offerings.map((item) => {
      const enrolledCount = item.enrollments.length;
      const { enrollments, ...rest } = item;
      return {
        ...rest,
        enrolledCount,
        gradedCount: enrollments.filter((e) => e.grade).length,
        availableSeats: Math.max(0, item.capacity - enrolledCount),
        isFull: enrolledCount >= item.capacity,
      };
    });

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
    const offering = await this.loadOffering(id);
    return { ...offering, enrollments: this.visibleRoster(offering, currentUser) };
  }

  /** Rosters carry names, emails and grades, so anyone not listed here gets none. */
  private visibleRoster<T extends { studentId: string }>(
    offering: { instructorId: string | null; enrollments: T[] },
    currentUser: any,
  ): T[] {
    switch (currentUser?.role) {
      case 'ADMIN':
      case 'REGISTRAR':
        return offering.enrollments;
      case 'INSTRUCTOR':
        return offering.instructorId === currentUser.id ? offering.enrollments : [];
      case 'STUDENT':
        return offering.enrollments.filter((e) => e.studentId === currentUser.student?.id);
      default:
        return [];
    }
  }

  private async assertInstructor(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (user?.role !== 'INSTRUCTOR') {
      throw new NotFoundException(`Instructor with ID "${id}" does not exist.`);
    }
  }

  private async loadOffering(id: string) {
    const offering = await this.prisma.courseOffering.findUnique({
      where: { id },
      include: {
        course: true,
        term: true,
        instructor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
          },
        },
        enrollments: {
          include: {
            student: {
              select: {
                id: true,
                studentNumber: true,
                firstName: true,
                lastName: true,
                email: true,
                yearLevel: true,
              },
            },
            grade: true,
          },
        },
      },
    });

    if (!offering) {
      throw new NotFoundException(`Course offering with ID "${id}" was not found.`);
    }

    const activeEnrollments = offering.enrollments.filter((e) => e.status !== 'DROPPED');
    const enrolledCount = activeEnrollments.length;

    return {
      ...offering,
      enrolledCount,
      availableSeats: Math.max(0, offering.capacity - enrolledCount),
      isFull: enrolledCount >= offering.capacity,
    };
  }

  async create(dto: CreateCourseOfferingDto) {
    const [course, term] = await Promise.all([
      this.prisma.course.findUnique({ where: { id: dto.courseId } }),
      this.prisma.academicTerm.findUnique({ where: { id: dto.termId } }),
    ]);

    if (!course) {
      throw new NotFoundException(`Course with ID "${dto.courseId}" does not exist.`);
    }
    if (!term) {
      throw new NotFoundException(`Academic term with ID "${dto.termId}" does not exist.`);
    }

    if (dto.instructorId) await this.assertInstructor(dto.instructorId);

    const existingOffering = await this.prisma.courseOffering.findFirst({
      where: {
        courseId: dto.courseId,
        termId: dto.termId,
      },
    });

    if (existingOffering) {
      throw new ConflictException(
        `Course "${course.code}" is already offered in academic term "${term.code}" (Section: ${existingOffering.section}). A course cannot have multiple offerings in the same academic term.`,
      );
    }

    return this.prisma.courseOffering.create({
      data: {
        courseId: dto.courseId,
        termId: dto.termId,
        section: dto.section.trim().toUpperCase(),
        instructorId: dto.instructorId,
        capacity: dto.capacity,
        schedule: dto.schedule?.trim(),
        room: dto.room?.trim(),
      },
      include: {
        course: true,
        term: true,
        instructor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
          },
        },
      },
    });
  }

  async update(id: string, dto: UpdateCourseOfferingDto) {
    const offering = await this.loadOffering(id);

    const targetCourseId = dto.courseId ?? offering.courseId;
    const targetTermId = dto.termId ?? offering.termId;
    const targetSection = dto.section ? dto.section.trim().toUpperCase() : offering.section;

    if (dto.courseId || dto.termId) {
      const existing = await this.prisma.courseOffering.findFirst({
        where: {
          courseId: targetCourseId,
          termId: targetTermId,
          NOT: { id },
        },
      });
      if (existing) {
        throw new ConflictException(
          `Course is already offered in this academic term (Section: ${existing.section}). A course cannot have multiple offerings in the same academic term.`,
        );
      }
    } else if (dto.section) {
      const existing = await this.prisma.courseOffering.findUnique({
        where: {
          courseId_termId_section: {
            courseId: targetCourseId,
            termId: targetTermId,
            section: targetSection,
          },
        },
      });
      if (existing && existing.id !== id) {
        throw new ConflictException(
          `Another course offering already exists with the same course, term, and section (${targetSection}).`,
        );
      }
    }

    if (dto.instructorId) await this.assertInstructor(dto.instructorId);

    return this.prisma.courseOffering.update({
      where: { id },
      data: {
        ...(dto.courseId && { courseId: dto.courseId }),
        ...(dto.termId && { termId: dto.termId }),
        ...(dto.section && { section: dto.section.trim().toUpperCase() }),
        ...(dto.instructorId !== undefined && { instructorId: dto.instructorId }),
        ...(dto.capacity !== undefined && { capacity: dto.capacity }),
        ...(dto.schedule !== undefined && { schedule: dto.schedule?.trim() }),
        ...(dto.room !== undefined && { room: dto.room?.trim() }),
      },
      include: {
        course: true,
        term: true,
        instructor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
          },
        },
      },
    });
  }

  async delete(id: string) {
    await this.loadOffering(id);

    const enrollmentsCount = await this.prisma.enrollment.count({
      where: { courseOfferingId: id },
    });

    if (enrollmentsCount > 0) {
      throw new ConflictException(
        `Cannot delete course offering because it has ${enrollmentsCount} student enrollment(s). Drop or reassign enrollments first.`,
      );
    }

    await this.prisma.courseOffering.delete({
      where: { id },
    });

    return { message: 'Course offering successfully deleted.' };
  }
}
