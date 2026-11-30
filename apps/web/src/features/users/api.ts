import type {
  AuditLogQuery,
  AuditLogRow,
  CreateUserInput,
  MenuPermission,
  Paged,
  RoleRow,
  UpdateUserInput,
  UserListQuery,
  UserRow,
} from '@sahasa/shared';
import { queryOptions } from '@tanstack/react-query';
import { api, toQueryString } from '@/lib/api-client';

export const userListQuery = (query: UserListQuery) =>
  queryOptions({
    queryKey: ['users', 'list', query],
    queryFn: () => api<Paged<UserRow>>(`/users${toQueryString(query)}`),
  });

export const roleListQuery = queryOptions({
  queryKey: ['roles'],
  queryFn: () => api<RoleRow[]>('/roles'),
});

export const auditLogQuery = (query: AuditLogQuery) =>
  queryOptions({
    queryKey: ['audit-logs', query],
    queryFn: () => api<Paged<AuditLogRow>>(`/audit-logs${toQueryString(query)}`),
  });

const send = <T>(method: string, path: string, body?: unknown) =>
  api<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });

export const usersApi = {
  create: (input: CreateUserInput) => send<UserRow>('POST', '/users', input),
  update: (id: string, input: UpdateUserInput) => send<UserRow>('PATCH', `/users/${id}`, input),
  sendPasswordReset: (id: string) => send<void>('POST', `/users/${id}/password-reset`),
  updatePermissions: (code: string, permissions: MenuPermission[]) =>
    send<RoleRow>('PUT', `/roles/${encodeURIComponent(code)}/permissions`, { permissions }),
};
