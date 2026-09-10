import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsUUID,
  IsInt,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCourseOfferingDto {
  @ApiProperty({ example: 'course-uuid', description: 'Course UUID' })
  @IsNotEmpty({ message: 'Course ID is required' })
  @IsUUID('4', { message: 'Course ID must be a valid UUID' })
  courseId: string;

  @ApiProperty({ example: 'term-uuid', description: 'Academic Term UUID' })
  @IsNotEmpty({ message: 'Term ID is required' })
  @IsUUID('4', { message: 'Term ID must be a valid UUID' })
  termId: string;

  @ApiProperty({ example: 'CS-1A', description: 'Section identifier' })
  @IsNotEmpty({ message: 'Section is required' })
  @IsString({ message: 'Section must be a string' })
  section: string;

  @ApiPropertyOptional({ example: 'instructor-uuid', description: 'Assigned Instructor User UUID' })
  @IsOptional()
  @IsUUID('4', { message: 'Instructor ID must be a valid UUID' })
  instructorId?: string;

  @ApiProperty({ example: 40, description: 'Maximum student capacity', default: 40 })
  @IsNotEmpty({ message: 'Capacity is required' })
  @Type(() => Number)
  @IsInt({ message: 'Capacity must be an integer' })
  @Min(1, { message: 'Capacity must be at least 1' })
  @Max(200, { message: 'Capacity cannot exceed 200' })
  capacity: number = 40;

  @ApiPropertyOptional({ example: 'MWF 09:00 - 10:30', description: 'Class meeting days and hours' })
  @IsOptional()
  @IsString({ message: 'Schedule must be a string' })
  schedule?: string;

  @ApiPropertyOptional({ example: 'Lab 3, ICT Building', description: 'Assigned classroom or laboratory' })
  @IsOptional()
  @IsString({ message: 'Room must be a string' })
  room?: string;
}
