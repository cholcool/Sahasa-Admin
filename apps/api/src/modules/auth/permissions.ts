import type { PrismaClient } from '#src/generated/prisma/client.js';

// TODO: move MENU_CODES / PermissionAction to packages/shared so the web can hide
// buttons with the same names (needs approval, see CLAUDE.md)

/** `menus.code` from prisma/seed.sql */
export const MENU_CODES = [
  'dashboard',
  'orders',
  'customers',
  'factory',
  'shipments',
  'payments',
  'accounting',
  'reports',
  'platforms',
  'master',
  'users',
  'settings',
] as const;
export type MenuCode = (typeof MENU_CODES)[number];

/** One flag of `role_permissions`, same names as MenuPermission in /api/me */
export type PermissionAction = 'view' | 'create' | 'edit' | 'confirm' | 'cancel' | 'addAfterCutoff';

const COLUMN = {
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
  const column = COLUMN[action];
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
