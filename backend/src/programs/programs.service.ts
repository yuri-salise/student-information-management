import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { CreateProgramDto } from './dto/create-program.dto.js';
import { UpdateProgramDto } from './dto/update-program.dto.js';
import { ProgramQueryDto } from './dto/program-query.dto.js';

@Injectable()
export class ProgramsService {
  constructor(private prisma: PrismaService) {}

  async findAll(query?: ProgramQueryDto) {
    const where: any = {};
    if (query?.search) {
      where.OR = [
        { code: { contains: query.search, mode: 'insensitive' } },
        { name: { contains: query.search, mode: 'insensitive' } },
        { department: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.program.findMany({
      where,
      orderBy: { code: 'asc' },
      include: {
        _count: {
          select: { students: true },
        },
      },
    });
  }

  async findById(id: string) {
    const program = await this.prisma.program.findUnique({
      where: { id },
      include: {
        _count: {
          select: { students: true },
        },
      },
    });
    if (!program) {
      throw new NotFoundException(`Program with ID "${id}" was not found.`);
    }
    return program;
  }

  async create(dto: CreateProgramDto) {
    const existing = await this.prisma.program.findUnique({
      where: { code: dto.code.trim().toUpperCase() },
    });
    if (existing) {
      throw new ConflictException(`Program with code "${dto.code}" already exists.`);
    }

    return this.prisma.program.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        name: dto.name.trim(),
        description: dto.description?.trim(),
        department: dto.department.trim(),
      },
      include: {
        _count: {
          select: { students: true },
        },
      },
    });
  }

  async update(id: string, dto: UpdateProgramDto) {
    await this.findById(id);

    if (dto.code) {
      const existing = await this.prisma.program.findUnique({
        where: { code: dto.code.trim().toUpperCase() },
      });
      if (existing && existing.id !== id) {
        throw new ConflictException(`Program with code "${dto.code}" already exists.`);
      }
    }

    return this.prisma.program.update({
      where: { id },
      data: {
        ...(dto.code && { code: dto.code.trim().toUpperCase() }),
        ...(dto.name && { name: dto.name.trim() }),
        ...(dto.description !== undefined && { description: dto.description?.trim() }),
        ...(dto.department && { department: dto.department.trim() }),
      },
      include: {
        _count: {
          select: { students: true },
        },
      },
    });
  }

  async delete(id: string) {
    const program = await this.findById(id);

    const studentCount = await this.prisma.student.count({
      where: { programId: id },
    });
    if (studentCount > 0) {
      throw new ConflictException(
        `Cannot delete program "${program.code}" because ${studentCount} student(s) are currently enrolled in it.`,
      );
    }

    await this.prisma.program.delete({
      where: { id },
    });

    return { message: `Program "${program.code}" successfully deleted.` };
  }
}
