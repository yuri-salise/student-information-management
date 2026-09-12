import { IsOptional, IsUUID, IsArray, ArrayMinSize } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class BulkEnrollmentDto {
  @ApiPropertyOptional({
    example: 'student-uuid',
    description: 'Target student UUID when enrolling one student into multiple course offerings',
  })
  @IsOptional()
  @IsUUID('4', { message: 'Student ID must be a valid UUID' })
  studentId?: string;

  @ApiPropertyOptional({
    example: ['offering-uuid-1', 'offering-uuid-2'],
    description: 'Array of Course Offering UUIDs to enroll the student into',
  })
  @IsOptional()
  @IsArray({ message: 'courseOfferingIds must be an array' })
  @IsUUID('4', { each: true, message: 'Each course offering ID must be a valid UUID' })
  courseOfferingIds?: string[];

  @ApiPropertyOptional({
    example: 'offering-uuid',
    description: 'Target course offering UUID when enrolling multiple students into one section',
  })
  @IsOptional()
  @IsUUID('4', { message: 'Course offering ID must be a valid UUID' })
  courseOfferingId?: string;

  @ApiPropertyOptional({
    example: ['student-uuid-1', 'student-uuid-2'],
    description: 'Array of Student UUIDs to enroll into the course offering',
  })
  @IsOptional()
  @IsArray({ message: 'studentIds must be an array' })
  @IsUUID('4', { each: true, message: 'Each student ID must be a valid UUID' })
  studentIds?: string[];
}
