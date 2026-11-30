import { Injectable } from '@nestjs/common';
import type { AuditLogQuery, AuditLogRow, Paged } from '@sahasa/shared';
import type { Prisma } from '#src/generated/prisma/client.js';
import { PrismaService } from '#src/prisma/prisma.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const THAI_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Start of the Thai day `days - 1` days before `now`, as a UTC Date (days=1 → today 00:00 ICT) */
export function sinceThaiDays(days: number, now = new Date()): Date {
  const thaiMidnight = Math.floor((now.getTime() + THAI_OFFSET_MS) / DAY_MS) * DAY_MS;
  return new Date(thaiMidnight - THAI_OFFSET_MS - (days - 1) * DAY_MS);
}

/** 10-03 Audit log (SRS 62) */
@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: AuditLogQuery, now = new Date()): Promise<Paged<AuditLogRow>> {
    const where: Prisma.AuditLogWhereInput = {
      ...(query.action && { action: { startsWith: query.action } }),
      ...(query.days && { createdAt: { gte: sinceThaiDays(query.days, now) } }),
      ...(query.q && {
        OR: [
          { entityId: { contains: query.q } },
          { user: { name: { contains: query.q } } },
          { user: { email: { contains: query.q } } },
        ],
      }),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { id: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return {
      items: rows.map((r) => ({
        id: String(r.id),
        at: r.createdAt.toISOString(),
        action: r.action,
        user: r.user ? { id: String(r.user.id), name: r.user.name, email: r.user.email } : null,
        entityType: r.entityType,
        entityId: r.entityId,
        ipAddress: r.ipAddress,
        details: r.afterData ?? null,
      })),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }
}
