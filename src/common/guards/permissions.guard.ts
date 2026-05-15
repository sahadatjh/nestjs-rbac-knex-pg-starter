import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { RbacService } from '../../shared/rbac.service';
import type { JwtPayload } from '../decorators/user.decorator';

/**
 * PermissionsGuard — checks if the authenticated user has ALL of the required permissions.
 * Super Admin (role name: 'super_admin') bypasses all checks.
 *
 * Must be used AFTER AuthGuard so request.user is populated.
 * Usage: @UseGuards(AuthGuard, PermissionsGuard) + @Permissions('user.create')
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rbacService: RbacService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    // No @Permissions() decorator — pass through
    if (!requiredPermissions || requiredPermissions.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user: JwtPayload = request.user;

    if (!user?.sub) {
      throw new ForbiddenException('Access denied');
    }

    const hasAll = await this.rbacService.userHasPermissions(
      user.sub,
      requiredPermissions,
    );

    if (!hasAll) {
      throw new ForbiddenException(
        `Access denied. Required permission(s): ${requiredPermissions.join(', ')}`,
        //Forbiden
      );
    }

    return true;
  }
}
