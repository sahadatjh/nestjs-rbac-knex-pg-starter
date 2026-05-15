import { Injectable, Inject } from '@nestjs/common';
import { Knex } from 'knex';
import { KNEX_CONNECTION } from '../database/database.module';

/**
 * RbacService — shared service used by guards to query roles and permissions.
 * Inject into any guard or service that needs RBAC lookups.
 * Tip: wrap with a Redis cache (TTL ~60s) to avoid per-request DB hits.
 */
@Injectable()
export class RbacService {
  constructor(@Inject(KNEX_CONNECTION) private readonly knex: Knex) {}

  /** Get all role names assigned to a user */
  async getUserRoles(userId: number): Promise<string[]> {
    const rows = await this.knex('user_roles')
      .join('roles', 'roles.id', 'user_roles.role_id')
      .where('user_roles.user_id', userId)
      .select('roles.name');
    return rows.map((r) => r.name);
  }

  /** Get all permission names a user has (via all their roles) */
  async getUserPermissions(userId: number): Promise<string[]> {
    const rows = await this.knex('user_roles')
      .join('role_permissions', 'role_permissions.role_id', 'user_roles.role_id')
      .join('permissions', 'permissions.id', 'role_permissions.permission_id')
      .where('user_roles.user_id', userId)
      .distinct('permissions.name')
      .select('permissions.name');
    return rows.map((r) => r.name);
  }

  /** Check if a user has ALL of the specified roles */
  async userHasRoles(userId: number, roles: string[]): Promise<boolean> {
    const userRoles = await this.getUserRoles(userId);
    // Super Admin bypasses all role checks
    if (userRoles.includes('super_admin')) return true;
    return roles.every((r) => userRoles.includes(r));
  }

  /** Check if a user has ALL of the specified permissions */
  async userHasPermissions(userId: number, permissions: string[]): Promise<boolean> {
    const userRoles = await this.getUserRoles(userId);
    // Super Admin bypasses all permission checks
    if (userRoles.includes('super_admin')) return true;
    const userPerms = await this.getUserPermissions(userId);
    return permissions.every((p) => userPerms.includes(p));
  }

  /** Check if a user has ANY of the specified permissions */
  async userHasAnyPermission(userId: number, permissions: string[]): Promise<boolean> {
    const userRoles = await this.getUserRoles(userId);
    if (userRoles.includes('super_admin')) return true;
    const userPerms = await this.getUserPermissions(userId);
    return permissions.some((p) => userPerms.includes(p));
  }

  /** Get all roles for a user with their permissions */
  async getUserRolesWithPermissions(userId: number) {
    return this.knex('user_roles')
      .join('roles', 'roles.id', 'user_roles.role_id')
      .leftJoin('role_permissions', 'role_permissions.role_id', 'roles.id')
      .leftJoin('permissions', 'permissions.id', 'role_permissions.permission_id')
      .where('user_roles.user_id', userId)
      .select(
        'roles.id as role_id',
        'roles.name as role_name',
        'permissions.name as permission_name',
      );
  }
}
