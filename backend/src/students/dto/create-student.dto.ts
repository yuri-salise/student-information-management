import {
  IsNotEmpty,
  IsString,
  IsEmail,
  IsOptional,
  IsInt,
  Min,
  Max,
  IsIn,
  IsDateString,
  IsUUID,
  IsBoolean,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateStudentDto {
  @ApiProperty({ example: '2024-00101', description: 'Unique institutional student number' })
  @IsNotEmpty({ message: 'Student number is required' })
  @IsString({ message: 'Student number must be a string' })
  studentNumber: string;

  @ApiProperty({ example: 'Maria', description: 'Student first name' })
  @IsNotEmpty({ message: 'First name is required' })
  @IsString({ message: 'First name must be a string' })
  firstName: string;

  @ApiProperty({ example: 'Santos', description: 'Student last name' })
  @IsNotEmpty({ message: 'Last name is required' })
  @IsString({ message: 'Last name must be a string' })
  lastName: string;

  @ApiProperty({ example: 'maria.santos@sims.edu', description: 'Student institutional or personal email' })
  @IsNotEmpty({ message: 'Email is required' })
  @IsEmail({}, { message: 'Must be a valid email address' })
  email: string;

  @ApiPropertyOptional({ example: '2004-05-14T00:00:00.000Z', description: 'Date of birth' })
  @IsOptional()
  @IsDateString({}, { message: 'Date of birth must be an ISO-8601 string' })
  dateOfBirth?: string;

  @ApiPropertyOptional({ example: 'Female', description: 'Gender identity' })
  @IsOptional()
  @IsString({ message: 'Gender must be a string' })
  gender?: string;

  @ApiPropertyOptional({ example: '123 Academic Blvd, Manila', description: 'Current residential address' })
  @IsOptional()
  @IsString({ message: 'Address must be a string' })
  address?: string;

  @ApiPropertyOptional({ example: '+63 917 123 4567', description: 'Primary contact phone number' })
  @IsOptional()
  @IsString({ message: 'Contact number must be a string' })
  contactNumber?: string;

  @ApiProperty({ example: 1, description: 'Academic year level (1-5)', default: 1 })
  @IsNotEmpty({ message: 'Year level is required' })
  @Type(() => Number)
  @IsInt({ message: 'Year level must be an integer' })
  @Min(1, { message: 'Year level must be at least 1' })
  @Max(5, { message: 'Year level cannot exceed 5' })
  yearLevel: number = 1;

  @ApiPropertyOptional({
    example: 'ACTIVE',
    enum: ['ACTIVE', 'INACTIVE', 'GRADUATED', 'SUSPENDED'],
    description: 'Current academic standing status',
    default: 'ACTIVE',
  })
  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE', 'GRADUATED', 'SUSPENDED'], {
    message: 'Status must be one of: ACTIVE, INACTIVE, GRADUATED, SUSPENDED',
  })
  status?: string = 'ACTIVE';

  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', description: 'Foreign key to degree program' })
  @IsNotEmpty({ message: 'Program ID is required' })
  @IsUUID('4', { message: 'Program ID must be a valid UUID' })
  programId: string;

  @ApiPropertyOptional({ example: 'user-uuid-here', description: 'Optional linked login user account UUID' })
  @IsOptional()
  @IsUUID('4', { message: 'User ID must be a valid UUID' })
  userId?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Whether to automatically provision a portal login user account for the student',
  })
  @IsOptional()
  @IsBoolean({ message: 'createPortalAccount must be a boolean' })
  createPortalAccount?: boolean;

  @ApiPropertyOptional({
    example: 'StudentPass123!',
    description: 'Initial portal login password if createPortalAccount is true (min 6 chars)',
  })
  @IsOptional()
  @IsString({ message: 'portalPassword must be a string' })
  @MinLength(6, { message: 'portalPassword must be at least 6 characters long' })
  portalPassword?: string;
}
