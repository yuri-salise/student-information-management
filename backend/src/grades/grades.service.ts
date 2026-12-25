import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { CreateGradeDto } from './dto/create-grade.dto.js';
import { UpdateGradeDto } from './dto/update-grade.dto.js';
import { GradeQueryDto } from './dto/grade-query.dto.js';
import { PaginatedResult } from '../common/dto/paginated-result.dto.js';

@Injectable()
export class GradesService {
  constructor(private prisma: PrismaService) {}

  private deriveGradeDetails(
    numericGrade: number,
    letter?: string | null,
    remarks?: string | null,
  ) {
    let derivedLetter = letter ?? undefined;
    let derivedRemarks = remarks ?? undefined;

    // Collegiate scale: 1.0 (Highest) to 3.0 (Passing), 5.0 (Failed)
    if (!derivedLetter) {
      if (numericGrade <= 1.0) derivedLetter = 'A+';
      else if (numericGrade <= 1.25) derivedLetter = 'A';
      else if (numericGrade <= 1.5) derivedLetter = 'A-';
      else if (numericGrade <= 1.75) derivedLetter = 'B+';
      else if (numericGrade <= 2.0) derivedLetter = 'B';
      else if (numericGrade <= 2.25) derivedLetter = 'B-';
      else if (numericGrade <= 2.5) derivedLetter = 'C+';
      else if (numericGrade <= 2.75) derivedLetter = 'C';
      else if (numericGrade <= 3.0) derivedLetter = 'C-';
      else derivedLetter = 'F';
    }

    if (!derivedRemarks) {
      if (numericGrade <= 3.0) {
        derivedRemarks = 'Passed';
      } else {
        derivedRemarks = 'Failed';
      }
    }

    const contradiction = numericGrade <= 3.0 ? 'Failed' : 'Passed';
    if (derivedRemarks === contradiction) {
      throw new BadRequestException(
        `A grade of ${numericGrade.toFixed(2)} cannot be recorded as ${contradiction}.`,
      );
    }

    return {
      letterGrade: derivedLetter,
      remarks: derivedRemarks,
    };
  }

  async findAll(query: GradeQueryDto, currentUser: any): Promise<PaginatedResult<any>> {
    const {
      page = 1,
      limit = 10,
      studentId,
      courseOfferingId,
      termId,
      sortBy = 'submittedAt',
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * limit;
    const where: any = {};

    // 1. Strict object isolation for Student
    if (currentUser.role === 'STUDENT') {
      const studentProfileId = currentUser.student?.id;
      if (!studentProfileId) {
        throw new ForbiddenException('No student profile associated with this account.');
      }
      where.enrollment = { studentId: studentProfileId };
    } else if (studentId) {
      where.enrollment = { ...where.enrollment, studentId };
    }

    // 2. Instructor boundary: by default filter to offerings taught by this instructor
    if (currentUser.role === 'INSTRUCTOR') {
      where.enrollment = {
        ...where.enrollment,
        courseOffering: { instructorId: currentUser.id },
      };
    }

    if (courseOfferingId) {
      where.enrollment = {
        ...where.enrollment,
        courseOfferingId,
      };
    }

    if (termId) {
      where.enrollment = {
        ...where.enrollment,
        courseOffering: { ...where.enrollment?.courseOffering, termId },
      };
    }

    const [total, data] = await Promise.all([
      this.prisma.grade.count({ where }),
      this.prisma.grade.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ [sortBy]: sortOrder }, { id: 'asc' }],
        include: {
          enrollment: {
            include: {
              student: {
                select: {
                  id: true,
                  studentNumber: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
              courseOffering: {
                include: {
                  course: true,
                  term: true,
                },
              },
            },
          },
          submittedBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              role: true,
            },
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

  async findById(id: string, currentUser: any) {
    const grade = await this.prisma.grade.findUnique({
      where: { id },
      include: {
        enrollment: {
          include: {
            student: {
              select: {
                id: true,
                studentNumber: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
            courseOffering: {
              include: {
                course: true,
                term: true,
              },
            },
          },
        },
        submittedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    if (!grade) {
      throw new NotFoundException(`Grade with ID "${id}" was not found.`);
    }

    if (currentUser.role === 'STUDENT' && grade.enrollment.studentId !== currentUser.student?.id) {
      throw new ForbiddenException(
        'Object-level access violation: You cannot view grades of another student.',
      );
    }
    if (
      currentUser.role === 'INSTRUCTOR' &&
      grade.enrollment.courseOffering.instructorId !== currentUser.id
    ) {
      throw new ForbiddenException('Instructors may only view grades for their own sections.');
    }

    return grade;
  }

  async create(dto: CreateGradeDto, currentUser: any) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: dto.enrollmentId },
      include: {
        courseOffering: true,
        student: true,
        grade: true,
      },
    });

    if (!enrollment) {
      throw new NotFoundException(`Enrollment with ID "${dto.enrollmentId}" does not exist.`);
    }

    if (enrollment.grade) {
      throw new ConflictException(
        'A grade record has already been submitted for this enrollment. Use update instead.',
      );
    }

    // INSTRUCTOR authorization check
    if (currentUser.role === 'INSTRUCTOR') {
      if (enrollment.courseOffering.instructorId !== currentUser.id) {
        throw new ForbiddenException(
          'Unauthorized: Instructors may only submit grades for course offerings assigned to them.',
        );
      }
    }

    if (enrollment.status === 'DROPPED') {
      throw new ConflictException('This student dropped the course, so it cannot be graded.');
    }

    const { letterGrade, remarks } = this.deriveGradeDetails(
      dto.numericGrade,
      dto.letterGrade,
      dto.remarks,
    );

    return this.prisma.$transaction(async (tx) => {
      const grade = await tx.grade.create({
        data: {
          enrollmentId: dto.enrollmentId,
          numericGrade: dto.numericGrade,
          letterGrade,
          remarks,
          submittedById: currentUser.id,
        },
        include: {
          enrollment: {
            include: {
              student: true,
              courseOffering: { include: { course: true, term: true } },
            },
          },
          submittedBy: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
        },
      });

      // Mark enrollment as COMPLETED
      await tx.enrollment.update({
        where: { id: dto.enrollmentId },
        data: { status: 'COMPLETED' },
      });

      return grade;
    });
  }

  async update(id: string, dto: UpdateGradeDto, currentUser: any) {
    const grade = await this.findById(id, currentUser);

    // INSTRUCTOR authorization check
    if (currentUser.role === 'INSTRUCTOR') {
      if (grade.enrollment.courseOffering.instructorId !== currentUser.id) {
        throw new ForbiddenException(
          'Unauthorized: Instructors may only edit grades for course offerings assigned to them.',
        );
      }
    }

    const targetNumericGrade = dto.numericGrade ?? grade.numericGrade;
    // A new number makes the old letter and remarks wrong, so derive them again.
    const kept = targetNumericGrade === grade.numericGrade ? grade : undefined;
    const { letterGrade, remarks } = this.deriveGradeDetails(
      targetNumericGrade,
      dto.letterGrade ?? kept?.letterGrade,
      dto.remarks ?? kept?.remarks,
    );

    return this.prisma.grade.update({
      where: { id },
      data: {
        ...(dto.numericGrade !== undefined && { numericGrade: dto.numericGrade }),
        letterGrade,
        remarks,
        submittedById: currentUser.id,
      },
      include: {
        enrollment: {
          include: {
            student: true,
            courseOffering: { include: { course: true, term: true } },
          },
        },
        submittedBy: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });
  }
}
