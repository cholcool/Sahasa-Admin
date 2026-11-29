import 'dotenv/config';
import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '#src/app.module.js';
import { AuthCleanupService } from '#src/modules/jobs/auth-cleanup.service.js';
import { MailService, type MailMessage } from '#src/modules/mail/mail.service.js';
import { UsersService } from '#src/modules/users/users.service.js';
import { PrismaService } from '#src/prisma/prisma.service.js';

/**
 * Runs against the local MariaDB (docker compose up -d + prisma migrate dev + db:seed).
 *   pnpm --filter @sahasa/api test:e2e
 */
describe('API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const sent: MailMessage[] = [];
  const stamp = Date.now();
  const email = `e2e-${stamp}@example.test`;
  const password = 'E2e-Pass-1';

  beforeAll(async () => {
    process.env.DATABASE_URL ??= 'mysql://sahasa:sahasa-dev-only@localhost:3306/sahasa_admin';
    process.env.CRON_SECRET ??= 'test-secret-at-least-16';
    process.env.BETTER_AUTH_SECRET ??= 'e2e-secret-e2e-secret-e2e-secret-e2e';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService)
      .useValue({ send: (m: MailMessage) => Promise.resolve(void sent.push(m)) })
      .compile();
    app = moduleRef.createNestApplication({ bodyParser: false });
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
    prisma = app.get(PrismaService);
    await app.get(UsersService).createWithPassword({
      email,
      username: `e2e${stamp}`,
      name: 'ทดสอบ e2e',
      roleCode: 'sales',
      password,
    });
  });

  afterAll(async () => {
    const e2eUsers = { email: { startsWith: 'e2e-' } };
    const ids = (await prisma.user.findMany({ where: e2eUsers, select: { id: true } })).map((u) =>
      String(u.id),
    );
    await prisma.auditLog.deleteMany({
      where: { OR: [{ user: e2eUsers }, { entityType: 'user', entityId: { in: ids } }] },
    });
    await prisma.user.deleteMany({ where: e2eUsers });
    await prisma.role.deleteMany({ where: { code: { startsWith: 'e2e-' } } });
    await app.close();
  });

  const actionsOf = async (action: string) => {
    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    return prisma.auditLog.findMany({ where: { userId: user.id, action } });
  };

  const signIn = (pw = password) =>
    request(app.getHttpServer()).post('/api/auth/sign-in/email').send({ email, password: pw });

  it('GET /api/health เข้าได้โดยไม่ต้อง login', () => {
    return request(app.getHttpServer()).get('/api/health').expect(200);
  });

  it('POST /api/jobs/run ต้องมี x-cron-secret', () => {
    return request(app.getHttpServer()).post('/api/jobs/run').expect(401);
  });

  it('ยังไม่ login เรียก /api/orders และ /api/me ไม่ได้', async () => {
    await request(app.getHttpServer()).get('/api/orders').expect(401);
    await request(app.getHttpServer()).get('/api/me').expect(401);
  });

  it('สมัครสมาชิกเองไม่ได้ (Admin เป็นคนสร้างผู้ใช้)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .send({ email: `e2e-x-${stamp}@example.test`, password, name: 'x' });
    expect(res.status).toBeGreaterThanOrEqual(400);
  });

  it('รหัสผ่านผิด login ไม่ได้', async () => {
    const res = await signIn('Wrong-Pass-1');
    expect(res.status).toBe(401);
    const failed = await actionsOf('auth.login_failed');
    expect(failed).toHaveLength(1);
    expect(failed[0]?.afterData).toMatchObject({ email, reason: 'INVALID_EMAIL_OR_PASSWORD' });
    expect(JSON.stringify(failed[0]?.afterData)).not.toContain('Wrong-Pass-1');
  });

  it('login แล้วเรียก API ได้ และ /api/me คืน Role กับสิทธิ์', async () => {
    const res = await signIn().expect(200);
    const cookie = res.headers['set-cookie'] as unknown as string[];
    expect(cookie.join(';')).toContain('HttpOnly');

    const me = await request(app.getHttpServer()).get('/api/me').set('Cookie', cookie).expect(200);
    expect(me.body).toMatchObject({ user: { email }, role: { code: 'sales' } });
    expect(Array.isArray(me.body.permissions)).toBe(true);

    await request(app.getHttpServer())
      .get('/api/orders?page=2')
      .set('Cookie', cookie)
      .expect(200)
      .expect((r) => expect(r.body).toMatchObject({ page: 2, pageSize: 50 }));

    await request(app.getHttpServer())
      .get('/api/orders?status=lost')
      .set('Cookie', cookie)
      .expect(400);

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(user.lastLoginAt).not.toBeNull();
    expect(
      await prisma.auditLog.count({ where: { userId: user.id, action: 'auth.login' } }),
    ).toBeGreaterThan(0);

    await request(app.getHttpServer()).post('/api/auth/sign-out').set('Cookie', cookie).expect(200);
    await request(app.getHttpServer()).get('/api/me').set('Cookie', cookie).expect(401);
    expect(await actionsOf('auth.logout')).toHaveLength(1);
  });

  it('ลืมรหัสผ่าน: ส่งลิงก์ทางอีเมล ตั้งรหัสใหม่ตามกฎ แล้ว login ด้วยรหัสใหม่ได้', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/request-password-reset')
      .send({ email, redirectTo: '/reset-password' })
      .expect(200);
    const mail = sent.find((m) => m.to === email);
    const token = /token=([^\s&]+)/.exec(mail?.text ?? '')?.[1];
    expect(token).toBeTruthy();
    expect(mail?.text).toContain('/reset-password?token=');

    const weak = await request(app.getHttpServer())
      .post('/api/auth/reset-password')
      .send({ token: decodeURIComponent(token!), newPassword: 'alllowercase' });
    expect(weak.status).toBe(400);

    await request(app.getHttpServer())
      .post('/api/auth/reset-password')
      .send({ token: decodeURIComponent(token!), newPassword: 'New-Pass-2' })
      .expect(200);
    expect((await signIn()).status).toBe(401);
    expect((await signIn('New-Pass-2')).status).toBe(200);
    expect(await actionsOf('auth.password_reset_requested')).toHaveLength(1);
    expect(await actionsOf('auth.password_reset')).toHaveLength(1);
  });

  it('เปลี่ยนรหัสผ่านขณะ login อยู่ ต้องผ่านกฎรหัสผ่าน และบันทึก audit log', async () => {
    const cookie = (await signIn('New-Pass-2').expect(200)).headers[
      'set-cookie'
    ] as unknown as string[];
    const weak = await request(app.getHttpServer())
      .post('/api/auth/change-password')
      .set('Cookie', cookie)
      .send({ currentPassword: 'New-Pass-2', newPassword: 'alllowercase' });
    expect(weak.status).toBe(400);
    expect(weak.body.message).toContain('รหัสผ่านต้อง');

    await request(app.getHttpServer())
      .post('/api/auth/change-password')
      .set('Cookie', cookie)
      .send({ currentPassword: 'New-Pass-2', newPassword: 'New-Pass-3' })
      .expect(200);
    expect(await actionsOf('auth.password_changed')).toHaveLength(1);
  });

  it('ปิดใช้งานผู้ใช้ที่ login อยู่ ถูก logout ทันที และ login ใหม่ไม่ได้', async () => {
    const cookie = (await signIn('New-Pass-3').expect(200)).headers[
      'set-cookie'
    ] as unknown as string[];
    await request(app.getHttpServer()).get('/api/me').set('Cookie', cookie).expect(200);

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    const admin = await app.get(UsersService).createWithPassword({
      email: `e2e-admin-${stamp}@example.test`,
      username: `e2eadmin${stamp}`,
      name: 'ผู้ดูแล e2e',
      roleCode: 'admin',
      password,
    });
    const result = await app.get(UsersService).setActive(user.id, false, admin.id);
    expect(result.revokedSessions).toBeGreaterThan(0);

    await request(app.getHttpServer()).get('/api/me').set('Cookie', cookie).expect(401);
    const res = await signIn('New-Pass-3');
    expect(res.status).toBe(403);
    const failed = await actionsOf('auth.login_failed');
    expect(failed.at(-1)?.afterData).toMatchObject({ reason: 'FORBIDDEN' });
  });

  it('cron ลบ session ของผู้ใช้ที่ถูกปิดใช้งาน แม้ไม่ได้ปิดผ่าน UsersService', async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    await prisma.user.update({ where: { id: user.id }, data: { isActive: true } });
    await signIn('New-Pass-3').expect(200);
    await prisma.user.update({ where: { id: user.id }, data: { isActive: false } });

    const result = await app.get(AuthCleanupService).run();
    expect(result.sessions).toBeGreaterThan(0);
    expect(await prisma.authSession.count({ where: { userId: user.id } })).toBe(0);
  });

  it('Role ที่ไม่มีสิทธิ์ดูออเดอร์ เรียก /api/orders ได้ 403 แต่ /api/me ยังได้', async () => {
    await prisma.role.create({ data: { code: `e2e-none-${stamp}`, name: 'ไม่มีสิทธิ์ e2e' } });
    const noAccess = `e2e-none-${stamp}@example.test`;
    await app.get(UsersService).createWithPassword({
      email: noAccess,
      username: `e2enone${stamp}`,
      name: 'ไม่มีสิทธิ์',
      roleCode: `e2e-none-${stamp}`,
      password,
    });
    const res = await request(app.getHttpServer())
      .post('/api/auth/sign-in/email')
      .send({ email: noAccess, password })
      .expect(200);
    const cookie = res.headers['set-cookie'] as unknown as string[];

    const denied = await request(app.getHttpServer())
      .get('/api/orders')
      .set('Cookie', cookie)
      .expect(403);
    expect(denied.body.message).toBe('คุณไม่มีสิทธิ์ทำรายการนี้');
    const me = await request(app.getHttpServer()).get('/api/me').set('Cookie', cookie).expect(200);
    expect(me.body.permissions).toEqual([]);
  });
});
