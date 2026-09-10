import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export class GradeQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by student UUID' })
  @IsOptional()
  @IsString()
  studentId?: string;

  @ApiPropertyOptional({ description: 'Filter by course offering UUID' })
  @IsOptional()
  @IsString()
  courseOfferingId?: string;

  @ApiPropertyOptional({ description: 'Filter by academic term UUID' })
  @IsOptional()
  @IsString()
  termId?: string;
}
