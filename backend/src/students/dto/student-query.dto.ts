import { IsOptional, IsString, IsInt, Min, Max, IsIn } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export class StudentQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by degree program UUID' })
  @IsOptional()
  @IsString()
  programId?: string;

  @ApiPropertyOptional({
    description: 'Filter by student status',
    enum: ['ACTIVE', 'INACTIVE', 'GRADUATED', 'SUSPENDED'],
  })
  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE', 'GRADUATED', 'SUSPENDED'])
  status?: string;

  @ApiPropertyOptional({ description: 'Filter by year level (1-5)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  yearLevel?: number;

  @ApiPropertyOptional({
    description: 'Only students with a portal login, or only students without one',
    enum: ['yes', 'no'],
  })
  @IsOptional()
  @IsIn(['yes', 'no'])
  portalLogin?: 'yes' | 'no';
}
