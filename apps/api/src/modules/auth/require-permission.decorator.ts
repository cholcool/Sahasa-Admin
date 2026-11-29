import { applyDecorators, UseGuards } from '@nestjs/common';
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
