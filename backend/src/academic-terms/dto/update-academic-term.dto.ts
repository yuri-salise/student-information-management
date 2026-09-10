import { PartialType } from '@nestjs/swagger';
import { CreateAcademicTermDto } from './create-academic-term.dto.js';

export class UpdateAcademicTermDto extends PartialType(CreateAcademicTermDto) {}
