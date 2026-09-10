import { IsNotEmpty, IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateEnrollmentDto {
  @ApiProperty({
    example: 'DROPPED',
    enum: ['ENROLLED', 'DROPPED', 'COMPLETED'],
    description: 'Updated enrollment status',
  })
  @IsNotEmpty({ message: 'Status is required' })
  @IsIn(['ENROLLED', 'DROPPED', 'COMPLETED'], {
    message: 'Status must be one of: ENROLLED, DROPPED, COMPLETED',
  })
  status: string;
}
