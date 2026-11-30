import { Controller, Get } from '@nestjs/common';
import type { MeResponse } from '@sahasa/shared';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { MeService } from './me.service.js';
import { LoggedInOnly } from './require-permission.decorator.js';

@Controller('me')
export class MeController {
  constructor(private readonly me: MeService) {}

  /** Current user, role and menu permissions. Protected by the global AuthGuard. */
  @Get()
  @LoggedInOnly()
  get(@Session() session: UserSession): Promise<MeResponse> {
    return this.me.get(session.user.id);
  }
}
