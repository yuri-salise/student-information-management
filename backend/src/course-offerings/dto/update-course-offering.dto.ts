import { PartialType } from '@nestjs/swagger';
import { CreateCourseOfferingDto } from './create-course-offering.dto.js';

export class UpdateCourseOfferingDto extends PartialType(CreateCourseOfferingDto) {}
