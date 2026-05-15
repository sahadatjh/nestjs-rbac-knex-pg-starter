import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';

/**
 * Restrict route access to users who have ALL of the specified permissions.
 * Super Admin bypasses this check automatically.
 *
 * Permission format: module.action
 *
 * Usage: @Permissions('user.create', 'user.update')
 */
export const Permissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
