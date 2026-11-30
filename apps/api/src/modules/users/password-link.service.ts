import { Injectable } from '@nestjs/common';
import { AuthService } from '@thallesp/nestjs-better-auth';
import type { Auth } from '#src/modules/auth/auth.factory.js';

/**
 * Sends the "set your password" email through Better Auth (same link and 30-minute token
 * as forgot password). Used to invite a new user and when an admin resets a password.
 */
@Injectable()
export class PasswordLinkService {
  constructor(private readonly auth: AuthService<Auth>) {}

  async send(email: string): Promise<void> {
    await this.auth.api.requestPasswordReset({ body: { email, redirectTo: '/reset-password' } });
  }
}
