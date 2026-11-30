import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { PermissionGuard, REQUIRED_PERMISSION } from './permission.guard.js';
import type { MenuCode, PermissionAction } from './permissions.js';

/**
 * Only roles with this flag in role_permissions may call the route (403 otherwise).
 *
 *   @RequirePermission('orders', 'confirm')
 *
 * Put it on a handler, or on a controller to cover every handler in it.
 */
export function RequirePermission(menu: MenuCode, action: PermissionAction) {
  return applyDecorators(REQUIRED_PERMISSION({ menu, action }), UseGuards(PermissionGuard));
}

export const LOGGED_IN_ONLY = 'LOGGED_IN_ONLY';

/**
 * Any logged-in user may call the route, whatever their role (e.g. GET /api/me).
 * Every route must say who may call it: @AllowAnonymous(), @LoggedInOnly() or
 * @RequirePermission() (checked by route-access.spec.ts).
 */
export const LoggedInOnly = () => SetMetadata(LOGGED_IN_ONLY, true);
