import { z } from 'zod';
import { menuPermissionSchema } from './auth.js';

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('อีเมลไม่ถูกต้อง'))
  .pipe(z.string().max(255));
const usernameSchema = z
  .string()
  .trim()
  .min(3, 'ชื่อผู้ใช้อย่างน้อย 3 ตัวอักษร')
  .max(50)
  .regex(/^[a-zA-Z0-9._-]+$/, 'ชื่อผู้ใช้ใช้ได้เฉพาะ a-z, 0-9, . _ -');
const nameSchema = z.string().trim().min(1, 'กรุณากรอกชื่อ').max(100);
const roleCodeSchema = z.string().trim().min(1, 'กรุณาเลือก Role').max(50);

/** GET /api/users */
export const userListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(10).max(200).default(50),
  q: z.string().trim().max(100).optional(),
  role: z.string().trim().max(50).optional(),
});
export type UserListQuery = z.infer<typeof userListQuerySchema>;

export interface UserRow {
  id: string;
  email: string;
  username: string;
  name: string;
  role: { code: string; name: string };
  isActive: boolean;
  /** ISO datetime (UTC) */
  lastLoginAt: string | null;
}

/**
 * POST /api/users. With `sendInvite` the user gets an email link to set a password;
 * otherwise the admin sets `password` (checked against the password policy).
 */
export const createUserSchema = z
  .object({
    email: emailSchema,
    username: usernameSchema,
    name: nameSchema,
    roleCode: roleCodeSchema,
    sendInvite: z.boolean().default(true),
    password: z.string().max(128).optional(),
  })
  .refine((v) => v.sendInvite || !!v.password, {
    message: 'กรุณากำหนดรหัสผ่าน หรือเลือกส่งอีเมลให้ผู้ใช้ตั้งเอง',
    path: ['password'],
  });
export type CreateUserInput = z.input<typeof createUserSchema>;

/** PATCH /api/users/:id */
export const updateUserSchema = z.object({
  email: emailSchema.optional(),
  username: usernameSchema.optional(),
  name: nameSchema.optional(),
  roleCode: roleCodeSchema.optional(),
  isActive: z.boolean().optional(),
});
export type UpdateUserInput = z.input<typeof updateUserSchema>;

/** GET /api/roles */
export interface RoleRow {
  code: string;
  name: string;
  description: string | null;
  /** admin always has every permission and cannot be edited */
  locked: boolean;
  userCount: number;
  permissions: z.infer<typeof menuPermissionSchema>[];
}

/** PUT /api/roles/:code/permissions */
export const rolePermissionsSchema = z.object({
  permissions: z.array(menuPermissionSchema).max(50),
});
export type RolePermissionsInput = z.infer<typeof rolePermissionsSchema>;

/** GET /api/audit-logs */
export const auditLogQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(10).max(200).default(30),
  /** Searches the user's name/email and the entity id */
  q: z.string().trim().max(100).optional(),
  /** Prefix match, e.g. "auth." or "auth.login_failed" */
  action: z.string().trim().max(50).optional(),
  /** Only the last N days (Thai time); omit for all */
  days: z.coerce.number().int().min(1).max(3650).optional(),
});
export type AuditLogQuery = z.infer<typeof auditLogQuerySchema>;

export interface AuditLogRow {
  id: string;
  /** ISO datetime (UTC) */
  at: string;
  action: string;
  user: { id: string; name: string; email: string } | null;
  entityType: string | null;
  entityId: string | null;
  ipAddress: string | null;
  details: unknown;
}
