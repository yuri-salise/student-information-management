import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthService } from './auth.service.js';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let authService: AuthService;
  let mockUsersService: any;
  let mockJwtService: any;

  beforeEach(() => {
    mockUsersService = {
      findByEmail: vi.fn(),
      sanitizeUser: vi.fn((u) => {
        const { passwordHash: _passwordHash, ...rest } = u;
        return rest;
      }),
    };
    mockJwtService = {
      sign: vi.fn().mockReturnValue('mock-jwt-token'),
    };
    authService = new AuthService(mockUsersService, mockJwtService);
  });

  it('should authenticate valid credentials and return token + sanitized user', async () => {
    const passwordHash = await bcrypt.hash('Secret123!', 10);
    const mockUser = {
      id: 'u1',
      email: 'user@sims.edu',
      passwordHash,
      role: 'ADMIN',
      firstName: 'Admin',
      lastName: 'User',
      isActive: true,
    };

    mockUsersService.findByEmail.mockResolvedValue(mockUser);

    const result = await authService.login({
      email: 'user@sims.edu',
      password: 'Secret123!',
    });

    expect(result).toHaveProperty('accessToken', 'mock-jwt-token');
    expect(result.user).toHaveProperty('id', 'u1');
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('should throw UnauthorizedException when email is not found', async () => {
    mockUsersService.findByEmail.mockResolvedValue(null);

    await expect(
      authService.login({ email: 'missing@sims.edu', password: 'AnyPassword' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should throw UnauthorizedException when password does not match', async () => {
    const passwordHash = await bcrypt.hash('CorrectPassword!', 10);
    mockUsersService.findByEmail.mockResolvedValue({
      id: 'u1',
      email: 'user@sims.edu',
      passwordHash,
      isActive: true,
    });

    await expect(
      authService.login({ email: 'user@sims.edu', password: 'WrongPassword!' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should throw UnauthorizedException when account is inactive', async () => {
    const passwordHash = await bcrypt.hash('Secret123!', 10);
    mockUsersService.findByEmail.mockResolvedValue({
      id: 'u1',
      email: 'inactive@sims.edu',
      passwordHash,
      isActive: false,
    });

    await expect(
      authService.login({ email: 'inactive@sims.edu', password: 'Secret123!' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
