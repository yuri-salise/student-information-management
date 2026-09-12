import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';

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
      },
    });
    if (!user) return null;
    return this.sanitizeUser(user);
  }

  sanitizeUser(user: any) {
    if (!user) return null;
    const { passwordHash: _passwordHash, ...sanitized } = user;
    return sanitized;
  }
}
