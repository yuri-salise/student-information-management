import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export class CourseQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by department name' })
  @IsOptional()
  @IsString()
  department?: string;
}
