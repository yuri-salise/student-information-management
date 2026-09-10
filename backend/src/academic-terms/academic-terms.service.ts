import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { CreateAcademicTermDto } from './dto/create-academic-term.dto.js';
import { UpdateAcademicTermDto } from './dto/update-academic-term.dto.js';

@Injectable()
export class AcademicTermsService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.academicTerm.findMany({
      orderBy: { startDate: 'desc' },
      include: {
        _count: {
          select: { offerings: true },
        },
      },
    });
  }

  async findCurrent() {
    const term = await this.prisma.academicTerm.findFirst({
      where: { isCurrent: true },
      include: {
        _count: {
          select: { offerings: true },
        },
      },
    });
    if (!term) {
      throw new NotFoundException('No active academic term currently designated.');
    }
    return term;
  }

  async findById(id: string) {
    const term = await this.prisma.academicTerm.findUnique({
      where: { id },
      include: {
        _count: {
          select: { offerings: true },
        },
      },
    });
    if (!term) {
      throw new NotFoundException(`Academic Term with ID "${id}" was not found.`);
    }
    return term;
  }

  async create(dto: CreateAcademicTermDto) {
    const existing = await this.prisma.academicTerm.findUnique({
      where: { code: dto.code.trim() },
    });
    if (existing) {
      throw new ConflictException(`Academic Term with code "${dto.code}" already exists.`);
    }

    if (dto.isCurrent) {
      return this.prisma.$transaction(async (tx) => {
        await tx.academicTerm.updateMany({
          where: { isCurrent: true },
          data: { isCurrent: false },
        });
        return tx.academicTerm.create({
          data: {
            code: dto.code.trim(),
            name: dto.name.trim(),
            academicYear: dto.academicYear.trim(),
            semester: dto.semester.trim(),
            startDate: new Date(dto.startDate),
            endDate: new Date(dto.endDate),
            isCurrent: true,
          },
          include: {
            _count: { select: { offerings: true } },
          },
        });
      });
    }

    return this.prisma.academicTerm.create({
      data: {
        code: dto.code.trim(),
        name: dto.name.trim(),
        academicYear: dto.academicYear.trim(),
        semester: dto.semester.trim(),
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        isCurrent: dto.isCurrent ?? false,
      },
      include: {
        _count: { select: { offerings: true } },
      },
    });
  }

  async update(id: string, dto: UpdateAcademicTermDto) {
    await this.findById(id);

    if (dto.code) {
      const existing = await this.prisma.academicTerm.findUnique({
        where: { code: dto.code.trim() },
      });
      if (existing && existing.id !== id) {
        throw new ConflictException(`Academic Term with code "${dto.code}" already exists.`);
      }
    }

    if (dto.isCurrent) {
      return this.prisma.$transaction(async (tx) => {
        await tx.academicTerm.updateMany({
          where: { isCurrent: true, id: { not: id } },
          data: { isCurrent: false },
        });
        return tx.academicTerm.update({
          where: { id },
          data: {
            ...(dto.code && { code: dto.code.trim() }),
            ...(dto.name && { name: dto.name.trim() }),
            ...(dto.academicYear && { academicYear: dto.academicYear.trim() }),
            ...(dto.semester && { semester: dto.semester.trim() }),
            ...(dto.startDate && { startDate: new Date(dto.startDate) }),
            ...(dto.endDate && { endDate: new Date(dto.endDate) }),
            isCurrent: true,
          },
          include: {
            _count: { select: { offerings: true } },
          },
        });
      });
    }

    return this.prisma.academicTerm.update({
      where: { id },
      data: {
        ...(dto.code && { code: dto.code.trim() }),
        ...(dto.name && { name: dto.name.trim() }),
        ...(dto.academicYear && { academicYear: dto.academicYear.trim() }),
        ...(dto.semester && { semester: dto.semester.trim() }),
        ...(dto.startDate && { startDate: new Date(dto.startDate) }),
        ...(dto.endDate && { endDate: new Date(dto.endDate) }),
        ...(dto.isCurrent !== undefined && { isCurrent: dto.isCurrent }),
      },
      include: {
        _count: { select: { offerings: true } },
      },
    });
  }

  async delete(id: string) {
    const term = await this.findById(id);

    const offeringsCount = await this.prisma.courseOffering.count({
      where: { termId: id },
    });
    if (offeringsCount > 0) {
      throw new ConflictException(
        `Cannot delete academic term "${term.code}" because it has ${offeringsCount} course offering(s).`,
      );
    }

    await this.prisma.academicTerm.delete({
      where: { id },
    });

    return { message: `Academic term "${term.code}" successfully deleted.` };
  }
}
