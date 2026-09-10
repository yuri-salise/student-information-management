import { IsNotEmpty, IsString, IsOptional, IsBoolean, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAcademicTermDto {
  @ApiProperty({ example: '2024-2025-1S', description: 'Unique term code' })
  @IsNotEmpty({ message: 'Term code is required' })
  @IsString({ message: 'Term code must be a string' })
  code: string;

  @ApiProperty({ example: '1st Semester A.Y. 2024-2025', description: 'Descriptive term name' })
  @IsNotEmpty({ message: 'Term name is required' })
  @IsString({ message: 'Term name must be a string' })
  name: string;

  @ApiProperty({ example: '2024-2025', description: 'Academic year (e.g. 2024-2025)' })
  @IsNotEmpty({ message: 'Academic year is required' })
  @IsString({ message: 'Academic year must be a string' })
  academicYear: string;

  @ApiProperty({ example: '1st', description: 'Semester (1st, 2nd, Summer)' })
  @IsNotEmpty({ message: 'Semester is required' })
  @IsString({ message: 'Semester must be a string' })
  semester: string;

  @ApiProperty({ example: '2024-08-15T00:00:00.000Z', description: 'Term start date' })
  @IsNotEmpty({ message: 'Start date is required' })
  @IsDateString({}, { message: 'Start date must be an ISO-8601 date string' })
  startDate: string;

  @ApiProperty({ example: '2024-12-20T00:00:00.000Z', description: 'Term end date' })
  @IsNotEmpty({ message: 'End date is required' })
  @IsDateString({}, { message: 'End date must be an ISO-8601 date string' })
  endDate: string;

  @ApiPropertyOptional({ example: true, description: 'Designates this as the currently active academic term', default: false })
  @IsOptional()
  @IsBoolean({ message: 'isCurrent must be a boolean' })
  isCurrent?: boolean = false;
}
