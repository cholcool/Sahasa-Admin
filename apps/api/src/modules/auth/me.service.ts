import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '#src/config/env.js';
import { PrismaService } from '#src/prisma/prisma.service.js';
import { toMenuPermission } from './permissions.js';
import type { MeResponse } from '@sahasa/shared';

/** The logged-in user with role and per-menu permissions (role_permissions) */
@Injectable()
export class MeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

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
      // A soft-deleted role has no permission (same rule as PermissionGuard)
      permissions: user.role.deletedAt
        ? []
        : user.role.permissions.flatMap((row) => {
            const p = row.canView ? toMenuPermission(row) : null;
            return p ? [{ ...p, path: row.menu.path }] : [];
          }),
      session: { idleMinutes: this.config.get('SESSION_IDLE_MINUTES', { infer: true }) },
    };
  }
}
