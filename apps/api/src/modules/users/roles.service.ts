import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MENU_CODES, type MenuPermission, type RoleRow } from '@sahasa/shared';
import { toMenuPermission, toPermissionColumns } from '#src/modules/auth/permissions.js';
import { PrismaService } from '#src/prisma/prisma.service.js';

/** admin always has every permission; the roles page cannot change it */
export const LOCKED_ROLE = 'admin';

const NONE = {
  view: false,
  create: false,
  edit: false,
  confirm: false,
  cancel: false,
  addAfterCutoff: false,
};

/** 10-02 Roles and permissions (SRS 61): role_permissions per menu */
@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<RoleRow[]> {
    const roles = await this.prisma.role.findMany({
      where: { deletedAt: null },
      orderBy: { id: 'asc' },
      include: {
        permissions: { include: { menu: true } },
        _count: { select: { users: { where: { deletedAt: null } } } },
      },
    });
    return roles.map((role) => {
      const byMenu = new Map(
        role.permissions.flatMap((row) => {
          const p = toMenuPermission(row);
          return p ? [[p.menu, p] as const] : [];
        }),
      );
      return {
        code: role.code,
        name: role.name,
        description: role.description,
        locked: role.code === LOCKED_ROLE,
        userCount: role._count.users,
        // Every menu, in menu order, even when the role has no row for it yet
        permissions: MENU_CODES.map((menu) => byMenu.get(menu) ?? { menu, ...NONE }),
      };
    });
  }

  /** Replaces the role's permissions for the menus given (others keep their values) */
  async updatePermissions(code: string, permissions: MenuPermission[], by: bigint) {
    if (code === LOCKED_ROLE) throw new BadRequestException('สิทธิ์ของ Admin แก้ไขไม่ได้');
    const role = await this.prisma.role.findFirst({ where: { code, deletedAt: null } });
    if (!role) throw new NotFoundException('ไม่พบ Role');

    const menus = await this.prisma.menu.findMany({ select: { id: true, code: true } });
    const menuId = new Map(menus.map((m) => [m.code, m.id]));
    const before = (await this.list()).find((r) => r.code === code)?.permissions ?? [];

    await this.prisma.$transaction([
      ...permissions.flatMap((p) => {
        const id = menuId.get(p.menu);
        if (id === undefined) return [];
        const columns = toPermissionColumns(p);
        return [
          this.prisma.rolePermission.upsert({
            where: { roleId_menuId: { roleId: role.id, menuId: id } },
            create: { roleId: role.id, menuId: id, ...columns, createdBy: by },
            update: { ...columns, updatedBy: by },
          }),
        ];
      }),
      this.prisma.auditLog.create({
        data: {
          userId: by,
          action: 'role.permissions_updated',
          entityType: 'role',
          entityId: code,
          beforeData: before,
          afterData: permissions,
          createdBy: by,
        },
      }),
    ]);
    return (await this.list()).find((r) => r.code === code);
  }
}
