import {
  menuCodeSchema,
  type MenuCode,
  type MenuPermission,
  type PermissionAction,
} from '@sahasa/shared';
import type { PrismaClient } from '#src/generated/prisma/client.js';

export { MENU_CODES, type MenuCode, type PermissionAction } from '@sahasa/shared';

/** role_permissions column of each action */
export const PERMISSION_COLUMN = {
  view: 'canView',
  create: 'canCreate',
  edit: 'canEdit',
  confirm: 'canConfirm',
  cancel: 'canCancel',
  addAfterCutoff: 'canAddAfterCutoff',
} as const satisfies Record<PermissionAction, string>;

export interface RequiredPermission {
  menu: MenuCode;
  action: PermissionAction;
}

/**
 * Whether the user's role may do `action` on `menu`. Reads the DB on every call
 * (no in-memory cache), so a permission or role change applies on the next request.
 * A soft-deleted role, or a menu without a role_permissions row, has no permission.
 */
export async function hasPermission(
  prisma: PrismaClient,
  userId: bigint,
  { menu, action }: RequiredPermission,
): Promise<boolean> {
  const column = PERMISSION_COLUMN[action];
  const row = await prisma.rolePermission.findFirst({
    where: {
      menu: { code: menu },
      role: { deletedAt: null, users: { some: { id: userId } } },
      [column]: true,
    },
    select: { id: true },
  });
  return row !== null;
}

interface PermissionRow {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canConfirm: boolean;
  canCancel: boolean;
  canAddAfterCutoff: boolean;
  menu: { code: string };
}

/** role_permissions row → API shape; null for a menu code the app does not know */
export function toMenuPermission(row: PermissionRow): MenuPermission | null {
  const menu = menuCodeSchema.safeParse(row.menu.code);
  if (!menu.success) return null;
  return {
    menu: menu.data,
    view: row.canView,
    create: row.canCreate,
    edit: row.canEdit,
    confirm: row.canConfirm,
    cancel: row.canCancel,
    addAfterCutoff: row.canAddAfterCutoff,
  };
}

/** API shape → role_permissions columns */
export function toPermissionColumns(p: MenuPermission) {
  return {
    canView: p.view,
    canCreate: p.create,
    canEdit: p.edit,
    canConfirm: p.confirm,
    canCancel: p.cancel,
    canAddAfterCutoff: p.addAfterCutoff,
  };
}
