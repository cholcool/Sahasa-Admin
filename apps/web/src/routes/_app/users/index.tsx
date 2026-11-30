import { Button, Group, Paper, Select, Stack, Text } from '@mantine/core';
import { can, userListQuerySchema, type UserRow } from '@sahasa/shared';
import { IconPlus } from '@tabler/icons-react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { ResponsiveDataTable } from '@/components/ui/ResponsiveDataTable';
import { SearchInput } from '@/components/ui/SearchInput';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useMe } from '@/features/auth/session';
import { roleListQuery, userListQuery } from '@/features/users/api';
import { UserFormModal } from '@/features/users/components/UserFormModal';
import { roleColor } from '@/features/users/roles';
import { apiErrorMessage } from '@/lib/api-errors';
import { formatThaiDate } from '@/lib/dayjs';

/** 10-01 Users (SRS 60) */
export const Route = createFileRoute('/_app/users/')({
  validateSearch: userListQuerySchema,
  component: UsersPage,
});

function UsersPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const me = useMe();
  const users = useQuery({ ...userListQuery(search), placeholderData: keepPreviousData });
  const roles = useQuery(roleListQuery);
  const [editing, setEditing] = useState<UserRow | 'new' | null>(null);
  const canCreate = can(me.permissions, 'users', 'create');
  const canEdit = can(me.permissions, 'users', 'edit');

  const setSearch = (patch: Partial<typeof search>) =>
    void navigate({ search: (prev) => ({ ...prev, ...patch, page: patch.page ?? 1 }) });

  return (
    <Stack>
      <PageHeader
        title="ผู้ใช้"
        description="เพิ่ม แก้ไข และปิดการใช้งานผู้ใช้"
        actions={
          canCreate && (
            <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
              เพิ่มผู้ใช้
            </Button>
          )
        }
      />
      <Paper withBorder radius="lg" p="md">
        <Stack>
          <Group grow preventGrowOverflow={false} wrap="wrap">
            <SearchInput
              miw={240}
              placeholder="ค้นหาชื่อ อีเมล หรือชื่อผู้ใช้"
              value={search.q ?? ''}
              onSearch={(q) => setSearch({ q: q || undefined })}
            />
            <Select
              placeholder="ทุก Role"
              clearable
              data={(roles.data ?? []).map((r) => ({ value: r.code, label: r.name }))}
              value={search.role ?? null}
              onChange={(role) => setSearch({ role: role ?? undefined })}
            />
          </Group>
          <ResponsiveDataTable
            withTableBorder
            borderRadius="md"
            minHeight={200}
            idAccessor="id"
            fetching={users.isFetching}
            records={users.data?.items ?? []}
            totalRecords={users.data?.total ?? 0}
            recordsPerPage={search.pageSize}
            page={search.page}
            onPageChange={(page) => setSearch({ page })}
            paginationText={({ from, to, totalRecords }) => `${from}–${to} จาก ${totalRecords}`}
            noRecordsText={users.isError ? apiErrorMessage(users.error) : 'ไม่พบผู้ใช้'}
            columns={[
              {
                accessor: 'name',
                title: 'ชื่อ',
                render: (r) => (
                  <Stack gap={0}>
                    <Text fw={700} size="sm">
                      {r.name}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {r.username}
                    </Text>
                  </Stack>
                ),
              },
              { accessor: 'email', title: 'อีเมล' },
              {
                accessor: 'role',
                title: 'Role',
                render: (r) => (
                  <StatusBadge color={roleColor(r.role.code)}>{r.role.name}</StatusBadge>
                ),
              },
              {
                accessor: 'lastLoginAt',
                title: 'เข้าใช้ล่าสุด',
                render: (r) =>
                  r.lastLoginAt ? formatThaiDate(r.lastLoginAt, 'D MMM BBBB HH:mm') : '-',
              },
              {
                accessor: 'isActive',
                title: 'สถานะ',
                render: (r) =>
                  r.isActive ? (
                    <StatusBadge color="green">ใช้งาน</StatusBadge>
                  ) : (
                    <StatusBadge>ปิดใช้งาน</StatusBadge>
                  ),
              },
              {
                accessor: 'actions',
                title: '',
                textAlign: 'right',
                render: (r) =>
                  canEdit && (
                    <Button size="compact-xs" variant="default" onClick={() => setEditing(r)}>
                      แก้ไข
                    </Button>
                  ),
              },
            ]}
          />
        </Stack>
      </Paper>

      <UserFormModal user={editing} selfId={me.user.id} onClose={() => setEditing(null)} />
    </Stack>
  );
}
