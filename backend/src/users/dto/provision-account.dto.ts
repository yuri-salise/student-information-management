import { IsNotEmpty, IsString, MinLength, MaxLength, IsOptional, IsEmail } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProvisionAccountDto {
  @ApiProperty({ example: 'StudentPass123!', description: 'Initial login password (min 6 characters)' })
  @IsNotEmpty({ message: 'Password is required' })
  @IsString({ message: 'Password must be a string' })
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  @MaxLength(100, { message: 'Password cannot exceed 100 characters' })
  password: string;

  @ApiPropertyOptional({ example: 'custom.student@sims.edu', description: 'Optional override login email' })
  @IsOptional()
  @IsEmail({}, { message: 'Must be a valid email address' })
  email?: string;
}
