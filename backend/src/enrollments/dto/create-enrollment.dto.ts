import { IsNotEmpty, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateEnrollmentDto {
  @ApiProperty({ example: 'student-uuid', description: 'Student UUID to be enrolled' })
  @IsNotEmpty({ message: 'Student ID is required' })
  @IsUUID('4', { message: 'Student ID must be a valid UUID' })
  studentId: string;

  @ApiProperty({ example: 'offering-uuid', description: 'Course offering / section UUID' })
  @IsNotEmpty({ message: 'Course offering ID is required' })
  @IsUUID('4', { message: 'Course offering ID must be a valid UUID' })
  courseOfferingId: string;
}
