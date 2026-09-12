import {
  IsNotEmpty,
  IsString,
  IsEmail,
  MinLength,
  MaxLength,
  IsIn,
  IsOptional,
  IsBoolean,
  IsUUID,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({ example: 'faculty@sims.edu', description: 'Unique user login email address' })
  @IsNotEmpty({ message: 'Email is required' })
  @IsEmail({}, { message: 'Must be a valid email address' })
  email: string;

  @ApiProperty({ example: 'Secret123!', description: 'User account initial password (min 6 chars)' })
  @IsNotEmpty({ message: 'Password is required' })
  @IsString({ message: 'Password must be a string' })
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  @MaxLength(100, { message: 'Password cannot exceed 100 characters' })
  password: string;

  @ApiProperty({ example: 'Alan', description: 'User first name' })
  @IsNotEmpty({ message: 'First name is required' })
  @IsString({ message: 'First name must be a string' })
  firstName: string;

  @ApiProperty({ example: 'Turing', description: 'User last name' })
  @IsNotEmpty({ message: 'Last name is required' })
  @IsString({ message: 'Last name must be a string' })
  lastName: string;

  @ApiProperty({
    example: 'INSTRUCTOR',
    enum: ['ADMIN', 'REGISTRAR', 'INSTRUCTOR', 'STUDENT'],
    description: 'System authorization role',
  })
  @IsNotEmpty({ message: 'Role is required' })
  @IsIn(['ADMIN', 'REGISTRAR', 'INSTRUCTOR', 'STUDENT'], {
    message: 'Role must be one of: ADMIN, REGISTRAR, INSTRUCTOR, STUDENT',
  })
  role: 'ADMIN' | 'REGISTRAR' | 'INSTRUCTOR' | 'STUDENT';

  @ApiPropertyOptional({ example: true, description: 'Whether the account is active for login', default: true })
  @IsOptional()
  @IsBoolean({ message: 'isActive must be a boolean' })
  isActive?: boolean = true;

  @ApiPropertyOptional({
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    description: 'Student UUID to associate if role is STUDENT',
  })
  @IsOptional()
  @IsUUID('4', { message: 'studentId must be a valid UUID' })
  studentId?: string;
}
