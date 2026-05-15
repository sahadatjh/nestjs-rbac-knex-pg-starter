import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RolesRepository } from './roles.repository';
import { PermissionsRepository } from '../permissions/permissions.repository';
import { UsersRepository } from '../users/users.repository';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { AssignPermissionsDto } from './dto/assign-permissions.dto';
import { AssignRolesDto } from './dto/assign-roles.dto';

@Injectable()
export class RolesService {
  constructor(
    private readonly rolesRepository: RolesRepository,
    private readonly permissionsRepository: PermissionsRepository,
    private readonly usersRepository: UsersRepository,
  ) {}

  // ─── Role CRUD ────────────────────────────────────────────────────────────

  async findAll() {
    return this.rolesRepository.findAll();
  }

  async findById(id: number) {
    const role = await this.rolesRepository.findById(id);
    if (!role) throw new NotFoundException(`Role #${id} not found`);
    return role;
  }

  async findByIdWithPermissions(id: number) {
    const role = await this.findById(id);
    const permissions = await this.rolesRepository.getPermissions(id);
    return { ...role, permissions };
  }

  async create(dto: CreateRoleDto) {
    const existing = await this.rolesRepository.findByName(dto.name);
    if (existing) throw new ConflictException(`Role "${dto.name}" already exists`);
    return this.rolesRepository.create(dto);
  }

  async update(id: number, dto: UpdateRoleDto) {
    const role = await this.findById(id);
    if (role.is_system) {
      throw new BadRequestException('System roles cannot be modified');
    }
    if (dto.name && dto.name !== role.name) {
      const existing = await this.rolesRepository.findByName(dto.name);
      if (existing) throw new ConflictException(`Role "${dto.name}" already exists`);
    }
    return this.rolesRepository.update(id, dto);
  }

  async remove(id: number) {
    const role = await this.findById(id);
    if (role.is_system) {
      throw new BadRequestException('System roles cannot be deleted');
    }
    await this.rolesRepository.delete(id);
    return { message: `Role "${role.name}" deleted` };
  }

  // ─── Assign Permissions to Role ───────────────────────────────────────────

  async syncPermissions(roleId: number, dto: AssignPermissionsDto) {
    await this.findById(roleId);
    await this.validatePermissionIds(dto.permissionIds);
    await this.rolesRepository.syncPermissions(roleId, dto.permissionIds);
    return this.findByIdWithPermissions(roleId);
  }

  async addPermissions(roleId: number, dto: AssignPermissionsDto) {
    await this.findById(roleId);
    await this.validatePermissionIds(dto.permissionIds);
    await this.rolesRepository.addPermissions(roleId, dto.permissionIds);
    return this.findByIdWithPermissions(roleId);
  }

  async removePermissions(roleId: number, dto: AssignPermissionsDto) {
    await this.findById(roleId);
    await this.rolesRepository.removePermissions(roleId, dto.permissionIds);
    return this.findByIdWithPermissions(roleId);
  }

  // ─── Assign Roles to User ─────────────────────────────────────────────────

  async getUserRoles(userId: number) {
    await this.getUserOrFail(userId);
    return this.rolesRepository.getUserRoles(userId);
  }

  async syncUserRoles(userId: number, dto: AssignRolesDto) {
    await this.getUserOrFail(userId);
    await this.validateRoleIds(dto.roleIds);
    await this.rolesRepository.syncUserRoles(userId, dto.roleIds);
    return this.getUserRoles(userId);
  }

  async addUserRoles(userId: number, dto: AssignRolesDto) {
    await this.getUserOrFail(userId);
    await this.validateRoleIds(dto.roleIds);
    await this.rolesRepository.addUserRoles(userId, dto.roleIds);
    return this.getUserRoles(userId);
  }

  async removeUserRoles(userId: number, dto: AssignRolesDto) {
    await this.getUserOrFail(userId);
    await this.rolesRepository.removeUserRoles(userId, dto.roleIds);
    return this.getUserRoles(userId);
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private async validatePermissionIds(ids: number[]) {
    const found = await this.permissionsRepository.findByIds(ids);
    if (found.length !== ids.length) {
      throw new BadRequestException('One or more permission IDs are invalid');
    }
  }

  private async validateRoleIds(ids: number[]) {
    const found = await this.rolesRepository.findByIds(ids);
    if (found.length !== ids.length) {
      throw new BadRequestException('One or more role IDs are invalid');
    }
  }

  private async getUserOrFail(userId: number) {
    const user = await this.usersRepository.findById(userId);
    if (!user) throw new NotFoundException(`User #${userId} not found`);
    return user;
  }
}
