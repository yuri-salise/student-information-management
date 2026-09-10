import { IsNotEmpty, IsString, IsOptional, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCourseDto {
  @ApiProperty({ example: 'CS101', description: 'Unique course code' })
  @IsNotEmpty({ message: 'Course code is required' })
  @IsString({ message: 'Course code must be a string' })
  code: string;

  @ApiProperty({ example: 'Introduction to Computer Science', description: 'Course title' })
  @IsNotEmpty({ message: 'Course title is required' })
  @IsString({ message: 'Course title must be a string' })
  title: string;

  @ApiPropertyOptional({ example: 'Foundational concepts of computing, programming, and algorithms', description: 'Course description' })
  @IsOptional()
  @IsString({ message: 'Course description must be a string' })
  description?: string;

  @ApiProperty({ example: 3, description: 'Academic credit units', default: 3 })
  @IsNotEmpty({ message: 'Credits is required' })
  @Type(() => Number)
  @IsInt({ message: 'Credits must be an integer' })
  @Min(1, { message: 'Credits must be at least 1' })
  @Max(10, { message: 'Credits cannot exceed 10' })
  credits: number = 3;

  @ApiProperty({ example: 'Computer Science', description: 'Academic department managing the course' })
  @IsNotEmpty({ message: 'Department is required' })
  @IsString({ message: 'Department must be a string' })
  department: string;
}
