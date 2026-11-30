import { Group, Paper, Select, Stack, Text } from '@mantine/core';
import { auditLogQuerySchema } from '@sahasa/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { PageHeader } from '@/components/ui/PageHeader';
import { ResponsiveDataTable } from '@/components/ui/ResponsiveDataTable';
import { SearchInput } from '@/components/ui/SearchInput';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { auditLogQuery } from '@/features/users/api';
import { actionInfo, AUDIT_FILTERS, auditDetail } from '@/features/users/audit-actions';
import { apiErrorMessage } from '@/lib/api-errors';
import { formatThaiDate } from '@/lib/dayjs';

/** 10-03 Audit log (SRS 62) from audit_logs. Order events join it when orders use the real API. */
export const Route = createFileRoute('/_app/users/audit')({
  validateSearch: auditLogQuerySchema,
  component: AuditLogPage,
});

const PERIODS = [
  { value: '1', label: 'วันนี้' },
  { value: '7', label: '7 วันล่าสุด' },
  { value: '30', label: '30 วัน' },
  { value: 'all', label: 'ทั้งหมด' },
];

function AuditLogPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const logs = useQuery({ ...auditLogQuery(search), placeholderData: keepPreviousData });

  const setSearch = (patch: Partial<typeof search>) =>
    void navigate({ search: (prev) => ({ ...prev, ...patch, page: patch.page ?? 1 }) });

  return (
    <Stack>
      <PageHeader
        title="Audit log"
        description="ประวัติการเข้าสู่ระบบ การจัดการผู้ใช้ และการแก้สิทธิ์ พร้อมเวลาและ IP"
      />
      <Paper withBorder radius="lg" p="md">
        <Stack>
          <Group grow preventGrowOverflow={false} wrap="wrap">
            <SearchInput
              miw={220}
              placeholder="ค้นหาชื่อหรืออีเมลผู้ใช้ หรือรหัสรายการ"
              value={search.q ?? ''}
              onSearch={(q) => setSearch({ q: q || undefined })}
            />
            <Select
              placeholder="ทุกการกระทำ"
              clearable
              data={AUDIT_FILTERS}
              value={search.action ?? null}
              onChange={(action) => setSearch({ action: action ?? undefined })}
            />
            <Select
              aria-label="ช่วงเวลา"
              data={PERIODS}
              value={search.days ? String(search.days) : 'all'}
              onChange={(v) => setSearch({ days: v && v !== 'all' ? Number(v) : undefined })}
              allowDeselect={false}
            />
          </Group>
          <ResponsiveDataTable
            withTableBorder
            borderRadius="md"
            minHeight={200}
            idAccessor="id"
            fetching={logs.isFetching}
            records={logs.data?.items ?? []}
            totalRecords={logs.data?.total ?? 0}
            recordsPerPage={search.pageSize}
            page={search.page}
            onPageChange={(page) => setSearch({ page })}
            paginationText={({ from, to, totalRecords }) => `${from}–${to} จาก ${totalRecords}`}
            noRecordsText={logs.isError ? apiErrorMessage(logs.error) : 'ไม่มีรายการ'}
            columns={[
              {
                accessor: 'at',
                title: 'เวลา',
                render: (r) => formatThaiDate(r.at, 'D MMM BBBB HH:mm:ss'),
              },
              {
                accessor: 'user',
                title: 'ผู้ใช้',
                render: (r) =>
                  r.user ? (
                    <Stack gap={0}>
                      <Text size="sm" fw={600}>
                        {r.user.name}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {r.user.email}
                      </Text>
                    </Stack>
                  ) : (
                    '-'
                  ),
              },
              {
                accessor: 'action',
                title: 'การกระทำ',
                render: (r) => {
                  const info = actionInfo(r.action);
                  return <StatusBadge color={info.color}>{info.label}</StatusBadge>;
                },
              },
              { accessor: 'details', title: 'รายละเอียด', render: (r) => auditDetail(r) },
              { accessor: 'ipAddress', title: 'IP', render: (r) => r.ipAddress ?? '-' },
            ]}
          />
        </Stack>
      </Paper>
    </Stack>
  );
}
