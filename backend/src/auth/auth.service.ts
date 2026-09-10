import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service.js';
import { LoginDto } from './dto/login.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async validateUser(email: string, pass: string): Promise<any> {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      return null;
    }
    const isMatch = await bcrypt.compare(pass, user.passwordHash);
    if (isMatch) {
      return this.usersService.sanitizeUser(user);
    }
    return null;
  }

  async login(loginDto: LoginDto) {
    const userWithHash = await this.usersService.findByEmail(loginDto.email);
    if (!userWithHash) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    if (!userWithHash.isActive) {
      throw new UnauthorizedException('Account has been deactivated. Please contact administrator.');
    }

    const isMatch = await bcrypt.compare(loginDto.password, userWithHash.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const user = this.usersService.sanitizeUser(userWithHash);
    const payload = { sub: user.id, email: user.email, role: user.role };

    return {
      accessToken: this.jwtService.sign(payload),
      user,
    };
  }

  async logout() {
    return {
      message: 'Successfully logged out.',
    };
  }
}
