import { IsOptional, IsString, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export class EnrollmentQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by Student UUID' })
  @IsOptional()
  @IsString()
  studentId?: string;

  @ApiPropertyOptional({ description: 'Filter by Course Offering UUID' })
  @IsOptional()
  @IsString()
  courseOfferingId?: string;

  @ApiPropertyOptional({ description: 'Filter by Academic Term UUID' })
  @IsOptional()
  @IsString()
  termId?: string;

  @ApiPropertyOptional({
    description: 'Filter by enrollment status',
    enum: ['ENROLLED', 'DROPPED', 'COMPLETED'],
  })
  @IsOptional()
  @IsIn(['ENROLLED', 'DROPPED', 'COMPLETED'])
  status?: string;
}
