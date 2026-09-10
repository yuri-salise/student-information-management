import {
  Controller,
  Get,
  Param,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { AcademicRecordsService } from './academic-records.service.js';
import { AcademicRecordDto } from './dto/academic-record.dto.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { StudentIsolationGuard } from '../common/guards/student-isolation.guard.js';

@ApiTags('Academic Records')
@ApiBearerAuth('JWT-auth')
@Controller('students')
export class AcademicRecordsController {
  constructor(private readonly academicRecordsService: AcademicRecordsService) {}

  @Get(':studentId/academic-record')
  @Roles('ADMIN', 'REGISTRAR', 'INSTRUCTOR', 'STUDENT')
  @UseGuards(StudentIsolationGuard)
  @ApiOperation({
    summary: 'Get full academic record and transcript aggregate for a student (Object-level guarded)',
  })
  @ApiParam({ name: 'studentId', description: 'Student UUID' })
  @ApiResponse({
    status: 200,
    description: 'Academic record retrieved successfully.',
    type: AcademicRecordDto,
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden if a student account queries another student record.',
  })
  @ApiResponse({ status: 404, description: 'Student not found.' })
  getRecord(@Param('studentId') studentId: string) {
    return this.academicRecordsService.getStudentAcademicRecord(studentId);
  }
}
