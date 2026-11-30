import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import {
  createUserSchema,
  updateUserSchema,
  userListQuerySchema,
  type UserListQuery,
} from '@sahasa/shared';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { z } from 'zod';
import { RequirePermission } from '#src/modules/auth/require-permission.decorator.js';
import { parseId } from './parse-id.js';
import { PasswordLinkService } from './password-link.service.js';
import { UsersService } from './users.service.js';

/** 10-01 Users (SRS 60): only roles with permission on the "users" menu */
@Controller('users')
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly passwordLink: PasswordLinkService,
  ) {}

  @Get()
  @RequirePermission('users', 'view')
  list(@Query({ schema: userListQuerySchema }) query: UserListQuery) {
    return this.users.list(query);
  }

  @Post()
  @RequirePermission('users', 'create')
  async create(
    @Body({ schema: createUserSchema }) body: z.output<typeof createUserSchema>,
    @Session() session: UserSession,
  ) {
    const user = await this.users.createWithPassword({
      email: body.email,
      username: body.username,
      name: body.name,
      roleCode: body.roleCode,
      password: body.sendInvite ? undefined : body.password,
      createdBy: BigInt(session.user.id),
    });
    if (body.sendInvite) await this.passwordLink.send(user.email);
    return this.users.get(user.id);
  }

  @Patch(':id')
  @RequirePermission('users', 'edit')
  update(
    @Param('id') id: string,
    @Body({ schema: updateUserSchema }) body: z.output<typeof updateUserSchema>,
    @Session() session: UserSession,
  ) {
    return this.users.update(parseId(id), body, BigInt(session.user.id));
  }

  /** Emails the user a link to set a new password (admin cannot see or set it directly) */
  @Post(':id/password-reset')
  @HttpCode(204)
  @RequirePermission('users', 'edit')
  async sendPasswordReset(@Param('id') id: string) {
    const user = await this.users.get(parseId(id));
    await this.passwordLink.send(user.email);
  }
}
