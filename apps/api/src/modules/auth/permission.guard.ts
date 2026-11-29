import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { PrismaService } from '#src/prisma/prisma.service.js';
import { hasPermission, type RequiredPermission } from './permissions.js';

/** Set by @RequirePermission() */
export const REQUIRED_PERMISSION = Reflector.createDecorator<RequiredPermission>();

/**
 * Checks role_permissions for routes marked with @RequirePermission().
 * Runs after the global Better Auth AuthGuard, which puts the session on the request.
 */
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride(REQUIRED_PERMISSION, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required) return true;

    const request = context.switchToHttp().getRequest<{ session?: UserSession | null }>();
    const userId = request.session?.user.id;
    if (!userId) throw new UnauthorizedException();

    if (!(await hasPermission(this.prisma, BigInt(userId), required))) {
      throw new ForbiddenException('คุณไม่มีสิทธิ์ทำรายการนี้');
    }
    return true;
  }
}
