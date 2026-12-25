import { IsOptional, IsString, IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export class UserQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by user role (or comma-separated roles e.g. ADMIN,REGISTRAR)',
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (Array.isArray(value)) return value.join(',');
    if (typeof value === 'string') return value.trim();
    return undefined;
  })
  @IsString()
  role?: string;

  @ApiPropertyOptional({ description: 'Filter by account active status' })
  @IsOptional()
  // Read the raw query: implicit conversion has already turned the string "false" into true.
  @Transform(({ obj }) => {
    const value = obj.isActive;
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return undefined;
  })
  @IsBoolean()
  isActive?: boolean;
}
