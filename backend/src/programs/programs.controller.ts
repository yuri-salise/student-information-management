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
import { ProgramsService } from './programs.service.js';
import { CreateProgramDto } from './dto/create-program.dto.js';
import { UpdateProgramDto } from './dto/update-program.dto.js';
import { ProgramQueryDto } from './dto/program-query.dto.js';
import { Roles } from '../common/decorators/roles.decorator.js';

@ApiTags('Programs')
@ApiBearerAuth('JWT-auth')
@Controller('programs')
export class ProgramsController {
  constructor(private readonly programsService: ProgramsService) {}

  @Get()
  @ApiOperation({ summary: 'List all degree programs with student counts (supports search query)' })
  @ApiResponse({ status: 200, description: 'Programs retrieved successfully.' })
  findAll(@Query() query: ProgramQueryDto) {
    return this.programsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get program details by ID' })
  @ApiParam({ name: 'id', description: 'Program UUID' })
  @ApiResponse({ status: 200, description: 'Program found.' })
  @ApiResponse({ status: 404, description: 'Program not found.' })
  findById(@Param('id') id: string) {
    return this.programsService.findById(id);
  }

  @Post()
  @Roles('ADMIN', 'REGISTRAR')
  @ApiOperation({ summary: 'Create a new degree program (Admin / Registrar)' })
  @ApiResponse({ status: 201, description: 'Program created successfully.' })
  @ApiResponse({ status: 409, description: 'Program code already exists.' })
  @ApiResponse({ status: 422, description: 'Validation failed.' })
  create(@Body() dto: CreateProgramDto) {
    return this.programsService.create(dto);
  }

  @Patch(':id')
  @Roles('ADMIN', 'REGISTRAR')
  @ApiOperation({ summary: 'Update an existing program (Admin / Registrar)' })
  @ApiParam({ name: 'id', description: 'Program UUID' })
  @ApiResponse({ status: 200, description: 'Program updated successfully.' })
  @ApiResponse({ status: 404, description: 'Program not found.' })
  @ApiResponse({ status: 409, description: 'Program code conflict.' })
  update(@Param('id') id: string, @Body() dto: UpdateProgramDto) {
    return this.programsService.update(id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a degree program (Admin only)' })
  @ApiParam({ name: 'id', description: 'Program UUID' })
  @ApiResponse({ status: 200, description: 'Program deleted successfully.' })
  @ApiResponse({ status: 404, description: 'Program not found.' })
  @ApiResponse({ status: 409, description: 'Cannot delete program with existing enrolled students.' })
  delete(@Param('id') id: string) {
    return this.programsService.delete(id);
  }
}
