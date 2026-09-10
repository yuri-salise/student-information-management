import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export class CourseOfferingQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by Academic Term UUID' })
  @IsOptional()
  @IsString()
  termId?: string;

  @ApiPropertyOptional({ description: 'Filter by Course UUID' })
  @IsOptional()
  @IsString()
  courseId?: string;

  @ApiPropertyOptional({ description: 'Filter by Instructor User UUID' })
  @IsOptional()
  @IsString()
  instructorId?: string;
}
