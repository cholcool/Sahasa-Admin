import { Controller, Get } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { MeService } from './me.service.js';

@Controller('me')
export class MeController {
  constructor(private readonly me: MeService) {}

  /** Current user, role and menu permissions. Protected by the global AuthGuard. */
  @Get()
  get(@Session() session: UserSession) {
    return this.me.get(session.user.id);
  }
}
