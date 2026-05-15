import { Injectable, Inject } from '@nestjs/common';
import { Knex } from 'knex';
import { KNEX_CONNECTION } from '../../database/database.module';
import { Role } from './role.entity';
import { Permission } from '../permissions/permission.entity';
import { BaseRepository } from '../../database/base.repository';

@Injectable()
export class RolesRepository extends BaseRepository<Role> {
  constructor(@Inject(KNEX_CONNECTION) knex: Knex) {
    super(knex, 'roles');
  }

  // Override findAll to include default sorting
  async findAll(includeDeleted = false): Promise<Role[]> {
    return this.applySorting(this.getQueryBuilder(includeDeleted), {
      column: 'id',
      order: 'asc',
    });
  }

  async findByName(name: string, includeDeleted = false): Promise<Role | undefined> {
    return this.getQueryBuilder(includeDeleted)
      .where(`${this.tableName}.name`, name)
      .first();
  }

  async findByIds(ids: number[], includeDeleted = false): Promise<Role[]> {
    return this.getQueryBuilder(includeDeleted).whereIn(`${this.tableName}.id`, ids);
  }

  // ─── Permissions relationship ─────────────────────────────────────────────

  async getPermissions(roleId: number): Promise<Permission[]> {
    return this.knex('role_permissions')
      .join('permissions', 'permissions.id', 'role_permissions.permission_id')
      .where('role_permissions.role_id', roleId)
      .select('permissions.*');
  }

  /** Replace all permissions for a role (sync) */
  async syncPermissions(roleId: number, permissionIds: number[]): Promise<void> {
    await this.knex.transaction(async (trx) => {
      await trx('role_permissions').where({ role_id: roleId }).delete();
      if (permissionIds.length > 0) {
        const rows = permissionIds.map((permission_id) => ({
          role_id: roleId,
          permission_id,
        }));
        await trx('role_permissions').insert(rows);
      }
    });
  }

  /** Add a specific set of permissions without removing existing ones */
  async addPermissions(roleId: number, permissionIds: number[]): Promise<void> {
    const rows = permissionIds.map((permission_id) => ({
      role_id: roleId,
      permission_id,
    }));
    await this.knex('role_permissions')
      .insert(rows)
      .onConflict(['role_id', 'permission_id'])
      .ignore();
  }

  /** Remove specific permissions from a role */
  async removePermissions(roleId: number, permissionIds: number[]): Promise<void> {
    await this.knex('role_permissions')
      .where({ role_id: roleId })
      .whereIn('permission_id', permissionIds)
      .delete();
  }

  // ─── User-Roles relationship ──────────────────────────────────────────────

  async getUserRoles(userId: number): Promise<Role[]> {
    return this.knex('user_roles')
      .join('roles', 'roles.id', 'user_roles.role_id')
      .where('user_roles.user_id', userId)
      .select('roles.*');
  }

  /** Sync roles for a user (replace all) */
  async syncUserRoles(userId: number, roleIds: number[]): Promise<void> {
    await this.knex.transaction(async (trx) => {
      await trx('user_roles').where({ user_id: userId }).delete();
      if (roleIds.length > 0) {
        const rows = roleIds.map((role_id) => ({ user_id: userId, role_id }));
        await trx('user_roles').insert(rows);
      }
    });
  }

  /** Add roles to a user without removing existing ones */
  async addUserRoles(userId: number, roleIds: number[]): Promise<void> {
    const rows = roleIds.map((role_id) => ({ user_id: userId, role_id }));
    await this.knex('user_roles')
      .insert(rows)
      .onConflict(['user_id', 'role_id'])
      .ignore();
  }

  /** Remove specific roles from a user */
  async removeUserRoles(userId: number, roleIds: number[]): Promise<void> {
    await this.knex('user_roles')
      .where({ user_id: userId })
      .whereIn('role_id', roleIds)
      .delete();
  }
}
