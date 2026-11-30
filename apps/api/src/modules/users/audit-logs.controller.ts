import { Controller, Get, Query } from '@nestjs/common';
import { auditLogQuerySchema, type AuditLogQuery } from '@sahasa/shared';
import { RequirePermission } from '#src/modules/auth/require-permission.decorator.js';
import { AuditLogsService } from './audit-logs.service.js';

@Controller('audit-logs')
export class AuditLogsController {
  constructor(private readonly auditLogs: AuditLogsService) {}

  @Get()
  @RequirePermission('users', 'view')
  list(@Query({ schema: auditLogQuerySchema }) query: AuditLogQuery) {
    return this.auditLogs.list(query);
  }
}
