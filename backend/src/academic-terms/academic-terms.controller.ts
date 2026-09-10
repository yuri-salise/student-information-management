import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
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
import { AcademicTermsService } from './academic-terms.service.js';
import { CreateAcademicTermDto } from './dto/create-academic-term.dto.js';
import { UpdateAcademicTermDto } from './dto/update-academic-term.dto.js';
import { Roles } from '../common/decorators/roles.decorator.js';

@ApiTags('Academic Terms')
@ApiBearerAuth('JWT-auth')
@Controller('academic-terms')
export class AcademicTermsController {
  constructor(private readonly academicTermsService: AcademicTermsService) {}

  @Get()
  @ApiOperation({ summary: 'List all academic terms' })
  @ApiResponse({ status: 200, description: 'Academic terms retrieved successfully.' })
  findAll() {
    return this.academicTermsService.findAll();
  }

  @Get('current')
  @ApiOperation({ summary: 'Get currently active academic term' })
  @ApiResponse({ status: 200, description: 'Current active term found.' })
  @ApiResponse({ status: 404, description: 'No active term designated.' })
  findCurrent() {
    return this.academicTermsService.findCurrent();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get academic term by ID' })
  @ApiParam({ name: 'id', description: 'Academic term UUID' })
  @ApiResponse({ status: 200, description: 'Academic term found.' })
  @ApiResponse({ status: 404, description: 'Academic term not found.' })
  findById(@Param('id') id: string) {
    return this.academicTermsService.findById(id);
  }

  @Post()
  @Roles('ADMIN', 'REGISTRAR')
  @ApiOperation({ summary: 'Create an academic term (Admin / Registrar)' })
  @ApiResponse({ status: 201, description: 'Academic term created successfully.' })
  @ApiResponse({ status: 409, description: 'Term code conflict.' })
  @ApiResponse({ status: 422, description: 'Validation failed.' })
  create(@Body() dto: CreateAcademicTermDto) {
    return this.academicTermsService.create(dto);
  }

  @Patch(':id')
  @Roles('ADMIN', 'REGISTRAR')
  @ApiOperation({ summary: 'Update an academic term (Admin / Registrar)' })
  @ApiParam({ name: 'id', description: 'Academic term UUID' })
  @ApiResponse({ status: 200, description: 'Academic term updated successfully.' })
  @ApiResponse({ status: 404, description: 'Academic term not found.' })
  @ApiResponse({ status: 409, description: 'Term code conflict.' })
  update(@Param('id') id: string, @Body() dto: UpdateAcademicTermDto) {
    return this.academicTermsService.update(id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete an academic term (Admin only)' })
  @ApiParam({ name: 'id', description: 'Academic term UUID' })
  @ApiResponse({ status: 200, description: 'Academic term deleted successfully.' })
  @ApiResponse({ status: 404, description: 'Academic term not found.' })
  @ApiResponse({ status: 409, description: 'Cannot delete term with existing offerings.' })
  delete(@Param('id') id: string) {
    return this.academicTermsService.delete(id);
  }
}
