import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { AssignPermissionsDto } from './dto/assign-permissions.dto';
import { AssignRolesDto } from './dto/assign-roles.dto';
import { AuthGuard } from '../../common/guards/auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';

@ApiTags('Roles')
@ApiBearerAuth('JWT-auth')
// @UseGuards(AuthGuard, PermissionsGuard)
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  // ─── Role CRUD ─────────────────────────────────────────────────────────────

  @Get()
  // @Permissions('role.read')
  @ApiOperation({ summary: 'List all roles' })
  @ApiResponse({ status: 200, description: 'Roles list' })
  findAll() {
    return this.rolesService.findAll();
  }

  @Get(':id')
  @Permissions('role.read')
  @ApiOperation({ summary: 'Get a role with its permissions' })
  @ApiParam({ name: 'id', type: Number })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.rolesService.findByIdWithPermissions(id);
  }

  @Post()
  @Permissions('role.create')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new role' })
  @ApiResponse({ status: 201, description: 'Role created' })
  @ApiResponse({ status: 409, description: 'Role name already exists' })
  create(@Body() dto: CreateRoleDto) {
    return this.rolesService.create(dto);
  }

  @Patch(':id')
  @Permissions('role.update')
  @ApiOperation({ summary: 'Update a role' })
  @ApiParam({ name: 'id', type: Number })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRoleDto,
  ) {
    return this.rolesService.update(id, dto);
  }

  @Delete(':id')
  @Permissions('role.delete')
  @ApiOperation({ summary: 'Delete a role (non-system roles only)' })
  @ApiParam({ name: 'id', type: Number })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.rolesService.remove(id);
  }

  // ─── Role → Permissions ───────────────────────────────────────────────────

  @Put(':id/permissions/sync')
  @Permissions('role.assign')
  @ApiOperation({
    summary: 'Sync permissions for a role (replaces all existing)',
  })
  @ApiParam({ name: 'id', type: Number })
  syncPermissions(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignPermissionsDto,
  ) {
    return this.rolesService.syncPermissions(id, dto);
  }

  @Post(':id/permissions')
  @Permissions('role.assign')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Add permissions to a role (additive)' })
  @ApiParam({ name: 'id', type: Number })
  addPermissions(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignPermissionsDto,
  ) {
    return this.rolesService.addPermissions(id, dto);
  }

  @Delete(':id/permissions')
  @Permissions('role.assign')
  @ApiOperation({ summary: 'Remove permissions from a role' })
  @ApiParam({ name: 'id', type: Number })
  removePermissions(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignPermissionsDto,
  ) {
    return this.rolesService.removePermissions(id, dto);
  }

  // ─── User → Roles ─────────────────────────────────────────────────────────

  @Get('user/:userId')
  @Permissions('role.read')
  @ApiOperation({ summary: 'Get all roles assigned to a user' })
  @ApiParam({ name: 'userId', type: Number })
  getUserRoles(@Param('userId', ParseIntPipe) userId: number) {
    return this.rolesService.getUserRoles(userId);
  }

  @Put('user/:userId/sync')
  @Permissions('role.assign')
  @ApiOperation({ summary: 'Sync roles for a user (replaces all existing)' })
  @ApiParam({ name: 'userId', type: Number })
  syncUserRoles(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: AssignRolesDto,
  ) {
    return this.rolesService.syncUserRoles(userId, dto);
  }

  @Post('user/:userId')
  @Permissions('role.assign')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Add roles to a user (additive)' })
  @ApiParam({ name: 'userId', type: Number })
  addUserRoles(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: AssignRolesDto,
  ) {
    return this.rolesService.addUserRoles(userId, dto);
  }

  @Delete('user/:userId')
  @Permissions('role.assign')
  @ApiOperation({ summary: 'Remove roles from a user' })
  @ApiParam({ name: 'userId', type: Number })
  removeUserRoles(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: AssignRolesDto,
  ) {
    return this.rolesService.removeUserRoles(userId, dto);
  }
}
