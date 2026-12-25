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
import { CourseOfferingsService } from './course-offerings.service.js';
import { CreateCourseOfferingDto } from './dto/create-course-offering.dto.js';
import { UpdateCourseOfferingDto } from './dto/update-course-offering.dto.js';
import { CourseOfferingQueryDto } from './dto/course-offering-query.dto.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';

@ApiTags('Course Offerings')
@ApiBearerAuth('JWT-auth')
@Controller('course-offerings')
export class CourseOfferingsController {
  constructor(private readonly courseOfferingsService: CourseOfferingsService) {}

  @Get()
  @ApiOperation({
    summary: 'List course offerings with search, capacity tracking, and term/course/instructor filters',
  })
  @ApiResponse({ status: 200, description: 'Course offerings retrieved successfully.' })
  findAll(@Query() query: CourseOfferingQueryDto) {
    return this.courseOfferingsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get course offering details by ID (including enrolled students)' })
  @ApiParam({ name: 'id', description: 'Course offering UUID' })
  @ApiResponse({ status: 200, description: 'Course offering found.' })
  @ApiResponse({ status: 404, description: 'Course offering not found.' })
  findById(@Param('id') id: string, @CurrentUser() currentUser: any) {
    return this.courseOfferingsService.findById(id, currentUser);
  }

  @Post()
  @Roles('ADMIN', 'REGISTRAR')
  @ApiOperation({ summary: 'Create a new course offering / section (Admin / Registrar)' })
  @ApiResponse({ status: 201, description: 'Course offering created successfully.' })
  @ApiResponse({ status: 409, description: 'Offering already exists for this course, term, and section.' })
  @ApiResponse({ status: 422, description: 'Validation failed.' })
  create(@Body() dto: CreateCourseOfferingDto) {
    return this.courseOfferingsService.create(dto);
  }

  @Patch(':id')
  @Roles('ADMIN', 'REGISTRAR')
  @ApiOperation({ summary: 'Update course offering details (Admin / Registrar)' })
  @ApiParam({ name: 'id', description: 'Course offering UUID' })
  @ApiResponse({ status: 200, description: 'Course offering updated successfully.' })
  @ApiResponse({ status: 404, description: 'Course offering not found.' })
  @ApiResponse({ status: 409, description: 'Section conflict.' })
  update(@Param('id') id: string, @Body() dto: UpdateCourseOfferingDto) {
    return this.courseOfferingsService.update(id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a course offering (Admin only)' })
  @ApiParam({ name: 'id', description: 'Course offering UUID' })
  @ApiResponse({ status: 200, description: 'Course offering deleted successfully.' })
  @ApiResponse({ status: 404, description: 'Course offering not found.' })
  @ApiResponse({ status: 409, description: 'Cannot delete offering with active enrollments.' })
  delete(@Param('id') id: string) {
    return this.courseOfferingsService.delete(id);
  }
}
