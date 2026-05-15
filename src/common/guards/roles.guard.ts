import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { RbacService } from '../../shared/rbac.service';
import type { JwtPayload } from '../decorators/user.decorator';

/**
 * RolesGuard — checks if the authenticated user has ANY of the required roles.
 * Super Admin (role name: 'super_admin') bypasses all checks.
 *
 * Must be used AFTER AuthGuard so request.user is populated.
 * Usage: @UseGuards(AuthGuard, RolesGuard) + @Roles('admin')
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rbacService: RbacService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // No @Roles() decorator — route is accessible to any authenticated user
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user: JwtPayload = request.user;

    if (!user?.sub) {
      throw new ForbiddenException('Access denied');
    }

    const hasRole = await this.rbacService.userHasRoles(user.sub, requiredRoles);
    if (!hasRole) {
      throw new ForbiddenException(
        `Access denied. Required role(s): ${requiredRoles.join(', ')}`,
        // 'Forbidden', //for production
      );
    }

    return true;
  }
}
