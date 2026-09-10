import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateGradeDto {
  @ApiProperty({ example: 'enrollment-uuid', description: 'Enrollment UUID to attach the grade to' })
  @IsNotEmpty({ message: 'Enrollment ID is required' })
  @IsUUID('4', { message: 'Enrollment ID must be a valid UUID' })
  enrollmentId: string;

  @ApiProperty({
    example: 1.5,
    description: 'Numeric grade (1.0 to 5.0 Philippine collegiate scale, or 50-100 percentage)',
  })
  @IsNotEmpty({ message: 'Numeric grade is required' })
  @Type(() => Number)
  @IsNumber({}, { message: 'Numeric grade must be a number' })
  @Min(1.0, { message: 'Numeric grade minimum is 1.0' })
  @Max(100.0, { message: 'Numeric grade maximum is 100.0' })
  numericGrade: number;

  @ApiPropertyOptional({ example: 'A-', description: 'Optional letter grade equivalent' })
  @IsOptional()
  @IsString({ message: 'Letter grade must be a string' })
  letterGrade?: string;

  @ApiPropertyOptional({ example: 'Passed', description: 'Academic remarks (Passed, Failed, Incomplete)' })
  @IsOptional()
  @IsString({ message: 'Remarks must be a string' })
  remarks?: string;
}
