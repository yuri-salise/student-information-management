import { IsNotEmpty, IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProgramDto {
  @ApiProperty({ example: 'BSCS', description: 'Unique program code' })
  @IsNotEmpty({ message: 'Program code is required' })
  @IsString({ message: 'Program code must be a string' })
  code: string;

  @ApiProperty({ example: 'Bachelor of Science in Computer Science', description: 'Program title' })
  @IsNotEmpty({ message: 'Program name is required' })
  @IsString({ message: 'Program name must be a string' })
  name: string;

  @ApiPropertyOptional({ example: 'Undergraduate computing program focused on algorithms and systems', description: 'Program description' })
  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  description?: string;

  @ApiProperty({ example: 'Computer Science Department', description: 'Academic department managing the program' })
  @IsNotEmpty({ message: 'Department is required' })
  @IsString({ message: 'Department must be a string' })
  department: string;
}
