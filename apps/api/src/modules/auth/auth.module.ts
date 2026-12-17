import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthModule as BetterAuthModule } from '@thallesp/nestjs-better-auth';
import type { Env } from '#src/config/env.js';
import { MailModule } from '#src/modules/mail/mail.module.js';
import { MailService } from '#src/modules/mail/mail.service.js';
import { PrismaService } from '#src/prisma/prisma.service.js';
import { createAuth } from './auth.factory.js';
import { MeController } from './me.controller.js';
import { MeService } from './me.service.js';

/**
 * Mounts Better Auth at /api/auth/* and registers its AuthGuard globally:
 * every route needs a session unless marked @AllowAnonymous().
 * main.ts must create the app with `bodyParser: false` (the library re-adds it for other routes).
 */
@Module({
  imports: [
    BetterAuthModule.forRootAsync({
      imports: [MailModule],
      inject: [PrismaService, MailService, ConfigService],
      useFactory: (prisma: PrismaService, mail: MailService, config: ConfigService<Env, true>) => ({
        auth: createAuth({
          prisma,
          mail,
          env: {
            NODE_ENV: config.get('NODE_ENV', { infer: true }),
            BETTER_AUTH_SECRET: config.get('BETTER_AUTH_SECRET', { infer: true }),
            BETTER_AUTH_URL: config.get('BETTER_AUTH_URL', { infer: true }),
            WEB_ORIGIN: config.get('WEB_ORIGIN', { infer: true }),
            SESSION_IDLE_MINUTES: config.get('SESSION_IDLE_MINUTES', { infer: true }),
            TRUSTED_PROXIES: config.get('TRUSTED_PROXIES', { infer: true }),
          },
        }),
      }),
    }),
  ],
  controllers: [MeController],
  providers: [MeService],
})
export class AuthModule {}
