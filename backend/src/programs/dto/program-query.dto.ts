import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class ProgramQueryDto {
  @ApiPropertyOptional({ description: 'Search term across program code, name, and department' })
  @IsOptional()
  @IsString()
  search?: string;
}
