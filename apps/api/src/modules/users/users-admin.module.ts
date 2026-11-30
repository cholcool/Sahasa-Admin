import { Module } from '@nestjs/common';
import { AuditLogsController } from './audit-logs.controller.js';
import { AuditLogsService } from './audit-logs.service.js';
import { PasswordLinkService } from './password-link.service.js';
import { RolesController } from './roles.controller.js';
import { RolesService } from './roles.service.js';
import { UsersController } from './users.controller.js';
import { UsersModule } from './users.module.js';

/**
 * Menu "ผู้ใช้และสิทธิ์" (SRS 60–62): users, roles and audit log endpoints.
 * Kept apart from UsersModule because scripts/create-admin.ts uses UsersModule
 * without Better Auth (PasswordLinkService needs it).
 */
@Module({
  imports: [UsersModule],
  controllers: [UsersController, RolesController, AuditLogsController],
  providers: [PasswordLinkService, RolesService, AuditLogsService],
})
export class UsersAdminModule {}
