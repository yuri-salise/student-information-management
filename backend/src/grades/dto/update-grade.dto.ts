import { IsNumber, IsOptional, IsString, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateGradeDto {
  @ApiPropertyOptional({ example: 1.25, description: 'Updated numeric grade' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Numeric grade must be a number' })
  @Min(1.0, { message: 'Numeric grade minimum is 1.0' })
  @Max(100.0, { message: 'Numeric grade maximum is 100.0' })
  numericGrade?: number;

  @ApiPropertyOptional({ example: 'A', description: 'Updated letter grade' })
  @IsOptional()
  @IsString()
  letterGrade?: string;

  @ApiPropertyOptional({ example: 'Passed', description: 'Updated remarks' })
  @IsOptional()
  @IsString()
  remarks?: string;
}
