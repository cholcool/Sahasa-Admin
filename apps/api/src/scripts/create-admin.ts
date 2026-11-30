/**
 * Creates the first admin user (there is no public sign-up).
 *
 *   ADMIN_EMAIL=... ADMIN_NAME=... ADMIN_PASSWORD=... pnpm --filter @sahasa/api user:create-admin
 *
 * Reads ADMIN_* from the environment or apps/api/.env.
 * Optional: ADMIN_USERNAME (default "admin"), ADMIN_ROLE (default "admin").
 * It refuses to create a duplicate email/username.
 *
 * `--if-missing` (used by `db:seed`): does nothing when ADMIN_EMAIL is not set or the user
 * already exists, so seeding stays safe to run many times.
 */
// ADMIN_* are not part of the app's env schema, so read apps/api/.env directly
import 'dotenv/config';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { validateEnv } from '#src/config/env.js';
import { UsersModule } from '#src/modules/users/users.module.js';
import { UsersService } from '#src/modules/users/users.service.js';
import { PrismaModule } from '#src/prisma/prisma.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    PrismaModule,
    UsersModule,
  ],
})
class CreateAdminModule {}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

const ifMissing = process.argv.includes('--if-missing');

const app = await NestFactory.createApplicationContext(CreateAdminModule, { logger: ['error'] });
try {
  if (ifMissing && !process.env['ADMIN_EMAIL']?.trim()) {
    console.log('ADMIN_EMAIL is not set: skipped creating the admin user');
  } else if (ifMissing && (await app.get(UsersService).exists(required('ADMIN_EMAIL')))) {
    console.log('Admin user already exists: skipped');
  } else {
    const user = await app.get(UsersService).createWithPassword({
      email: required('ADMIN_EMAIL'),
      name: required('ADMIN_NAME'),
      password: required('ADMIN_PASSWORD'),
      username: process.env['ADMIN_USERNAME']?.trim() || 'admin',
      roleCode: process.env['ADMIN_ROLE']?.trim() || 'admin',
    });
    console.log(`Created user #${user.id} ${user.email} (${user.username})`);
  }
} finally {
  await app.close();
}
