import {
  Controller,
  Get,
  Post,
  Patch,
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
import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UserQueryDto } from './dto/user-query.dto.js';
import { ProvisionAccountDto } from './dto/provision-account.dto.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';

@ApiTags('Users')
@ApiBearerAuth('JWT-auth')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles('ADMIN', 'REGISTRAR')
  @ApiOperation({
    summary: 'List user accounts with search, role filters, active status filter, and pagination',
  })
  @ApiResponse({ status: 200, description: 'Paginated user accounts retrieved.' })
  @ApiResponse({ status: 403, description: 'Forbidden for Instructor or Student roles.' })
  findAll(@Query() query: UserQueryDto) {
    return this.usersService.findAll(query);
  }

  @Get(':id')
  @Roles('ADMIN', 'REGISTRAR')
  @ApiOperation({ summary: 'Get user account details by ID' })
  @ApiParam({ name: 'id', description: 'User UUID' })
  @ApiResponse({ status: 200, description: 'User account details found.' })
  @ApiResponse({ status: 404, description: 'User not found.' })
  findById(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  @Post()
  @Roles('ADMIN', 'REGISTRAR')
  @ApiOperation({ summary: 'Create a new user account (Instructor, Staff, Student, Admin)' })
  @ApiResponse({ status: 201, description: 'User account created successfully.' })
  @ApiResponse({ status: 400, description: 'Validation failure.' })
  @ApiResponse({ status: 403, description: 'Non-admin cannot create Admin role.' })
  @ApiResponse({ status: 409, description: 'Email address already in use.' })
  create(@Body() dto: CreateUserDto, @CurrentUser() currentUser: any) {
    return this.usersService.create(dto, currentUser?.role);
  }

  @Patch(':id')
  @Roles('ADMIN', 'REGISTRAR')
  @ApiOperation({ summary: 'Update user account profile or credentials' })
  @ApiParam({ name: 'id', description: 'User UUID' })
  @ApiResponse({ status: 200, description: 'User account updated successfully.' })
  @ApiResponse({ status: 404, description: 'User not found.' })
  @ApiResponse({ status: 409, description: 'Email conflict.' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.usersService.update(id, dto, currentUser?.role);
  }

  @Patch(':id/status')
  @Roles('ADMIN', 'REGISTRAR')
  @ApiOperation({ summary: 'Toggle active status (activate/deactivate account)' })
  @ApiParam({ name: 'id', description: 'User UUID' })
  @ApiResponse({ status: 200, description: 'Account status toggled successfully.' })
  @ApiResponse({ status: 404, description: 'User not found.' })
  @ApiResponse({ status: 409, description: 'Cannot deactivate own logged-in account.' })
  toggleStatus(@Param('id') id: string, @CurrentUser() currentUser: any) {
    return this.usersService.toggleStatus(id, currentUser?.id, currentUser?.role);
  }

  @Post('students/:studentId/provision')
  @Roles('ADMIN', 'REGISTRAR')
  @ApiOperation({ summary: 'Provision a student portal login user account for an existing student' })
  @ApiParam({ name: 'studentId', description: 'Student UUID' })
  @ApiResponse({ status: 201, description: 'Portal account created and linked to student.' })
  @ApiResponse({ status: 404, description: 'Student not found.' })
  @ApiResponse({ status: 409, description: 'Student already has account or email conflict.' })
  provisionStudentAccount(
    @Param('studentId') studentId: string,
    @Body() dto: ProvisionAccountDto,
  ) {
    return this.usersService.provisionStudentAccount(studentId, dto);
  }
}
