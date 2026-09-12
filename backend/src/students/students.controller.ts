import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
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
import { StudentsService } from './students.service.js';
import { CreateStudentDto } from './dto/create-student.dto.js';
import { UpdateStudentDto } from './dto/update-student.dto.js';
import { StudentQueryDto } from './dto/student-query.dto.js';
import { ProvisionAccountDto } from '../users/dto/provision-account.dto.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { StudentIsolationGuard } from '../common/guards/student-isolation.guard.js';

@ApiTags('Students')
@ApiBearerAuth('JWT-auth')
@Controller('students')
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get()
  @Roles('ADMIN', 'REGISTRAR', 'INSTRUCTOR')
  @ApiOperation({
    summary: 'List students with search, filters (program, status, yearLevel), sorting, and pagination',
  })
  @ApiResponse({ status: 200, description: 'Paginated student records retrieved.' })
  @ApiResponse({ status: 403, description: 'Forbidden for Student role.' })
  findAll(@Query() query: StudentQueryDto) {
    return this.studentsService.findAll(query);
  }

  @Get(':id')
  @Roles('ADMIN', 'REGISTRAR', 'INSTRUCTOR', 'STUDENT')
  @UseGuards(StudentIsolationGuard)
  @ApiOperation({ summary: 'Get student details by ID (with student object-level isolation)' })
  @ApiParam({ name: 'id', description: 'Student UUID' })
  @ApiResponse({ status: 200, description: 'Student details found.' })
  @ApiResponse({ status: 403, description: 'Forbidden if a student accesses another student ID.' })
  @ApiResponse({ status: 404, description: 'Student not found.' })
  findById(@Param('id') id: string) {
    return this.studentsService.findById(id);
  }

  @Post()
  @Roles('ADMIN', 'REGISTRAR')
  @ApiOperation({ summary: 'Register a new student (Admin / Registrar)' })
  @ApiResponse({ status: 201, description: 'Student created successfully.' })
  @ApiResponse({ status: 409, description: 'Student number or email already exists.' })
  @ApiResponse({ status: 422, description: 'Validation failed.' })
  create(@Body() dto: CreateStudentDto) {
    return this.studentsService.create(dto);
  }

  @Patch(':id')
  @Roles('ADMIN', 'REGISTRAR')
  @ApiOperation({ summary: 'Update student information (Admin / Registrar)' })
  @ApiParam({ name: 'id', description: 'Student UUID' })
  @ApiResponse({ status: 200, description: 'Student updated successfully.' })
  @ApiResponse({ status: 404, description: 'Student not found.' })
  @ApiResponse({ status: 409, description: 'Student number or email conflict.' })
  @ApiResponse({ status: 422, description: 'Validation failed.' })
  update(@Param('id') id: string, @Body() dto: UpdateStudentDto) {
    return this.studentsService.update(id, dto);
  }

  @Post(':id/account')
  @Roles('ADMIN', 'REGISTRAR')
  @ApiOperation({ summary: 'Provision a student portal user login account (Admin / Registrar)' })
  @ApiParam({ name: 'id', description: 'Student UUID' })
  @ApiResponse({ status: 201, description: 'Student portal account provisioned successfully.' })
  @ApiResponse({ status: 404, description: 'Student not found.' })
  @ApiResponse({ status: 409, description: 'Student already has user account or email conflict.' })
  provisionAccount(@Param('id') id: string, @Body() dto: ProvisionAccountDto) {
    return this.studentsService.provisionAccount(id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN', 'REGISTRAR')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete or deactivate a student (Admin / Registrar). Deactivates if student has enrollments.',
  })
  @ApiParam({ name: 'id', description: 'Student UUID' })
  @ApiResponse({ status: 200, description: 'Student deleted or deactivated successfully.' })
  @ApiResponse({ status: 404, description: 'Student not found.' })
  delete(@Param('id') id: string) {
    return this.studentsService.delete(id);
  }
}
