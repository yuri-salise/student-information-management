import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { CourseQueryDto } from './dto/course-query.dto.js';
import { PaginatedResult } from '../common/dto/paginated-result.dto.js';

@Injectable()
export class CoursesService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: CourseQueryDto): Promise<PaginatedResult<any>> {
    const { page = 1, limit = 10, search, department, sortBy = 'code', sortOrder = 'asc' } = query;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (search) {
      where.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { title: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (department) {
      where.department = { equals: department, mode: 'insensitive' };
    }

    const validSortFields = ['code', 'title', 'credits', 'department', 'createdAt'];
    const orderByField = validSortFields.includes(sortBy) ? sortBy : 'code';

    const [total, data] = await Promise.all([
      this.prisma.course.count({ where }),
      this.prisma.course.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ [orderByField]: sortOrder }, { code: 'asc' }],
        include: {
          _count: {
            select: { offerings: true },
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
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        _count: {
          select: { offerings: true },
        },
      },
    });
    if (!course) {
      throw new NotFoundException(`Course with ID "${id}" was not found.`);
    }
    return course;
  }

  async create(dto: CreateCourseDto) {
    const existing = await this.prisma.course.findUnique({
      where: { code: dto.code.trim().toUpperCase() },
    });
    if (existing) {
      throw new ConflictException(`Course with code "${dto.code}" already exists.`);
    }

    return this.prisma.course.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        title: dto.title.trim(),
        description: dto.description?.trim(),
        credits: dto.credits,
        department: dto.department.trim(),
      },
      include: {
        _count: {
          select: { offerings: true },
        },
      },
    });
  }

  async update(id: string, dto: UpdateCourseDto) {
    await this.findById(id);

    if (dto.code) {
      const existing = await this.prisma.course.findUnique({
        where: { code: dto.code.trim().toUpperCase() },
      });
      if (existing && existing.id !== id) {
        throw new ConflictException(`Course with code "${dto.code}" already exists.`);
      }
    }

    return this.prisma.course.update({
      where: { id },
      data: {
        ...(dto.code && { code: dto.code.trim().toUpperCase() }),
        ...(dto.title && { title: dto.title.trim() }),
        ...(dto.description !== undefined && { description: dto.description?.trim() }),
        ...(dto.credits !== undefined && { credits: dto.credits }),
        ...(dto.department && { department: dto.department.trim() }),
      },
      include: {
        _count: {
          select: { offerings: true },
        },
      },
    });
  }

  async delete(id: string) {
    const course = await this.findById(id);

    const offeringsCount = await this.prisma.courseOffering.count({
      where: { courseId: id },
    });
    if (offeringsCount > 0) {
      throw new ConflictException(
        `Cannot delete course "${course.code}" because it has ${offeringsCount} existing course offering(s).`,
      );
    }

    await this.prisma.course.delete({
      where: { id },
    });

    return { message: `Course "${course.code}" successfully deleted.` };
  }
}
