import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { EnrollmentsService } from './enrollments.service.js';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto.js';
import { BulkEnrollmentDto } from './dto/bulk-enrollment.dto.js';
import { UpdateEnrollmentDto } from './dto/update-enrollment.dto.js';
import { EnrollmentQueryDto } from './dto/enrollment-query.dto.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';

@ApiTags('Enrollments')
@ApiBearerAuth('JWT-auth')
@Controller('enrollments')
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Get()
  @Roles('ADMIN', 'REGISTRAR', 'INSTRUCTOR', 'STUDENT')
  @ApiOperation({
    summary: 'List enrollments (Students are strictly restricted to their own enrollments)',
  })
  @ApiResponse({ status: 200, description: 'Enrollments retrieved.' })
  findAll(@Query() query: EnrollmentQueryDto, @CurrentUser() currentUser: any) {
    return this.enrollmentsService.findAll(query, currentUser);
  }

  @Get(':id')
  @Roles('ADMIN', 'REGISTRAR', 'INSTRUCTOR', 'STUDENT')
  @ApiOperation({ summary: 'Get enrollment details by ID' })
  @ApiParam({ name: 'id', description: 'Enrollment UUID' })
  @ApiResponse({ status: 200, description: 'Enrollment found.' })
  @ApiResponse({ status: 403, description: 'Forbidden if student accesses another student record.' })
  @ApiResponse({ status: 404, description: 'Enrollment not found.' })
  findById(@Param('id') id: string, @CurrentUser() currentUser: any) {
    return this.enrollmentsService.findById(id, currentUser);
  }

  @Post('bulk')
  @Roles('ADMIN', 'REGISTRAR', 'STUDENT')
  @ApiOperation({
    summary: 'Bulk enroll students into offerings (Multi-course by student or multi-student by section)',
  })
  @ApiResponse({ status: 201, description: 'Bulk enrollment process completed.' })
  @ApiResponse({ status: 400, description: 'Invalid payload structure.' })
  @ApiResponse({ status: 403, description: 'Forbidden if unauthorized role or student attempts enrolling others.' })
  bulkEnroll(@Body() dto: BulkEnrollmentDto, @CurrentUser() currentUser: any) {
    return this.enrollmentsService.bulkEnroll(dto, currentUser);
  }

  @Post()
  @Roles('ADMIN', 'REGISTRAR', 'STUDENT')
  @ApiOperation({
    summary: 'Enroll a student into a course offering (Prevents duplicate enrollments and full capacity)',
  })
  @ApiResponse({ status: 201, description: 'Student enrolled successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden if student tries to enroll another student.' })
  @ApiResponse({ status: 409, description: 'Duplicate enrollment or offering at full capacity.' })
  @ApiResponse({ status: 422, description: 'Validation failed.' })
  create(@Body() dto: CreateEnrollmentDto, @CurrentUser() currentUser: any) {
    return this.enrollmentsService.create(dto, currentUser);
  }

  @Patch(':id')
  @Roles('ADMIN', 'REGISTRAR', 'STUDENT')
  @ApiOperation({ summary: 'Update enrollment status (e.g. drop a course offering)' })
  @ApiParam({ name: 'id', description: 'Enrollment UUID' })
  @ApiResponse({ status: 200, description: 'Enrollment status updated.' })
  @ApiResponse({ status: 403, description: 'Students can only drop their own courses.' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateEnrollmentDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.enrollmentsService.update(id, dto, currentUser);
  }

  @Delete(':id')
  @Roles('ADMIN', 'REGISTRAR')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Permanently remove an enrollment record (Admin / Registrar only)' })
  @ApiParam({ name: 'id', description: 'Enrollment UUID' })
  @ApiResponse({ status: 200, description: 'Enrollment deleted.' })
  @ApiResponse({ status: 404, description: 'Enrollment not found.' })
  @ApiResponse({ status: 409, description: 'Cannot delete enrollment with associated grade.' })
  delete(@Param('id') id: string) {
    return this.enrollmentsService.delete(id);
  }
}
