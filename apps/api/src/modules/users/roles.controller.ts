import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { rolePermissionsSchema, type RolePermissionsInput } from '@sahasa/shared';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { RequirePermission } from '#src/modules/auth/require-permission.decorator.js';
import { RolesService } from './roles.service.js';

@Controller('roles')
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  @Get()
  @RequirePermission('users', 'view')
  list() {
    return this.roles.list();
  }

  @Put(':code/permissions')
  @RequirePermission('users', 'edit')
  update(
    @Param('code') code: string,
    @Body({ schema: rolePermissionsSchema }) body: RolePermissionsInput,
    @Session() session: UserSession,
  ) {
    return this.roles.updatePermissions(code, body.permissions, BigInt(session.user.id));
  }
}
