import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { GradesService } from './grades.service.js';
import { CreateGradeDto } from './dto/create-grade.dto.js';
import { UpdateGradeDto } from './dto/update-grade.dto.js';
import { GradeQueryDto } from './dto/grade-query.dto.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';

@ApiTags('Grades')
@ApiBearerAuth('JWT-auth')
@Controller('grades')
export class GradesController {
  constructor(private readonly gradesService: GradesService) {}

  @Get()
  @Roles('ADMIN', 'REGISTRAR', 'INSTRUCTOR', 'STUDENT')
  @ApiOperation({
    summary: 'List grades (Instructors see assigned offerings, Students see only own grades)',
  })
  @ApiResponse({ status: 200, description: 'Grades retrieved successfully.' })
  findAll(@Query() query: GradeQueryDto, @CurrentUser() currentUser: any) {
    return this.gradesService.findAll(query, currentUser);
  }

  @Get(':id')
  @Roles('ADMIN', 'REGISTRAR', 'INSTRUCTOR', 'STUDENT')
  @ApiOperation({ summary: 'Get grade details by ID' })
  @ApiParam({ name: 'id', description: 'Grade UUID' })
  @ApiResponse({ status: 200, description: 'Grade found.' })
  @ApiResponse({ status: 403, description: 'Forbidden if student accesses another student grade.' })
  @ApiResponse({ status: 404, description: 'Grade not found.' })
  findById(@Param('id') id: string, @CurrentUser() currentUser: any) {
    return this.gradesService.findById(id, currentUser);
  }

  @Post()
  @Roles('ADMIN', 'REGISTRAR', 'INSTRUCTOR')
  @ApiOperation({
    summary: 'Submit a grade for an enrollment (Instructors may only submit for their assigned offerings)',
  })
  @ApiResponse({ status: 201, description: 'Grade submitted successfully.' })
  @ApiResponse({ status: 403, description: 'Instructor not authorized for this offering.' })
  @ApiResponse({ status: 409, description: 'Grade already submitted for this enrollment.' })
  @ApiResponse({ status: 422, description: 'Validation failed.' })
  create(@Body() dto: CreateGradeDto, @CurrentUser() currentUser: any) {
    return this.gradesService.create(dto, currentUser);
  }

  @Patch(':id')
  @Roles('ADMIN', 'REGISTRAR', 'INSTRUCTOR')
  @ApiOperation({
    summary: 'Update a grade (Instructors may only update grades for their assigned offerings)',
  })
  @ApiParam({ name: 'id', description: 'Grade UUID' })
  @ApiResponse({ status: 200, description: 'Grade updated successfully.' })
  @ApiResponse({ status: 403, description: 'Instructor not authorized for this offering.' })
  @ApiResponse({ status: 404, description: 'Grade not found.' })
  @ApiResponse({ status: 422, description: 'Validation failed.' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateGradeDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.gradesService.update(id, dto, currentUser);
  }
}
