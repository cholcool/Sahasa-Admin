/**
 * Creates the first admin user (there is no public sign-up).
 *
 *   ADMIN_EMAIL=... ADMIN_NAME=... ADMIN_PASSWORD=... pnpm --filter @sahasa/api user:create-admin
 *
 * Optional: ADMIN_USERNAME (default "admin"), ADMIN_ROLE (default "admin").
 * Run once per environment; it refuses to create a duplicate email/username.
 */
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

const app = await NestFactory.createApplicationContext(CreateAdminModule, { logger: ['error'] });
try {
  const user = await app.get(UsersService).createWithPassword({
    email: required('ADMIN_EMAIL'),
    name: required('ADMIN_NAME'),
    password: required('ADMIN_PASSWORD'),
    username: process.env['ADMIN_USERNAME']?.trim() || 'admin',
    roleCode: process.env['ADMIN_ROLE']?.trim() || 'admin',
  });
  console.log(`Created user #${user.id} ${user.email} (${user.username})`);
} finally {
  await app.close();
}
