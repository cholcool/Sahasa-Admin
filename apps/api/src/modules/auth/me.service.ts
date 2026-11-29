import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '#src/prisma/prisma.service.js';

export interface MenuPermission {
  menu: string;
  path: string | null;
  view: boolean;
  create: boolean;
  edit: boolean;
  confirm: boolean;
  cancel: boolean;
  addAfterCutoff: boolean;
}

// TODO: move this response shape to packages/shared when the web starts using it
export interface MeResponse {
  user: { id: string; email: string; username: string; name: string };
  role: { code: string; name: string };
  permissions: MenuPermission[];
}

/** The logged-in user with role and per-menu permissions (role_permissions) */
@Injectable()
export class MeService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string): Promise<MeResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: BigInt(userId) },
      include: {
        role: {
          include: {
            permissions: { include: { menu: true }, orderBy: { menu: { sortOrder: 'asc' } } },
          },
        },
      },
    });
    if (!user) throw new NotFoundException();

    return {
      user: { id: String(user.id), email: user.email, username: user.username, name: user.name },
      role: { code: user.role.code, name: user.role.name },
      permissions: user.role.permissions
        .filter((p) => p.canView)
        .map((p) => ({
          menu: p.menu.code,
          path: p.menu.path,
          view: p.canView,
          create: p.canCreate,
          edit: p.canEdit,
          confirm: p.canConfirm,
          cancel: p.canCancel,
          addAfterCutoff: p.canAddAfterCutoff,
        })),
    };
  }
}
