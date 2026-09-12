import {
  IsString,
  IsEmail,
  MinLength,
  MaxLength,
  IsIn,
  IsOptional,
  IsBoolean,
  IsUUID,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'faculty@sims.edu', description: 'Updated email address' })
  @IsOptional()
  @IsEmail({}, { message: 'Must be a valid email address' })
  email?: string;

  @ApiPropertyOptional({ example: 'NewSecret123!', description: 'Updated password (min 6 chars)' })
  @IsOptional()
  @IsString({ message: 'Password must be a string' })
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  @MaxLength(100, { message: 'Password cannot exceed 100 characters' })
  password?: string;

  @ApiPropertyOptional({ example: 'Alan', description: 'User first name' })
  @IsOptional()
  @IsString({ message: 'First name must be a string' })
  firstName?: string;

  @ApiPropertyOptional({ example: 'Turing', description: 'User last name' })
  @IsOptional()
  @IsString({ message: 'Last name must be a string' })
  lastName?: string;

  @ApiPropertyOptional({
    example: 'INSTRUCTOR',
    enum: ['ADMIN', 'REGISTRAR', 'INSTRUCTOR', 'STUDENT'],
    description: 'System authorization role',
  })
  @IsOptional()
  @IsIn(['ADMIN', 'REGISTRAR', 'INSTRUCTOR', 'STUDENT'], {
    message: 'Role must be one of: ADMIN, REGISTRAR, INSTRUCTOR, STUDENT',
  })
  role?: 'ADMIN' | 'REGISTRAR' | 'INSTRUCTOR' | 'STUDENT';

  @ApiPropertyOptional({ example: true, description: 'Whether the account is active' })
  @IsOptional()
  @IsBoolean({ message: 'isActive must be a boolean' })
  isActive?: boolean;

  @ApiPropertyOptional({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsOptional()
  @IsUUID('4', { message: 'studentId must be a valid UUID' })
  studentId?: string;
}
