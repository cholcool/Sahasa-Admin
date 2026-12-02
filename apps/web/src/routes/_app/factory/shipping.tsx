import { Group, Paper, Stack, Tabs, Text } from '@mantine/core';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { ResponsiveDataTable } from '@/components/ui/ResponsiveDataTable';
import { useClientPagination } from '@/components/ui/client-pagination';
import { AnchorLink } from '@/components/ui/links';
import { PageHeader } from '@/components/ui/PageHeader';
import { DashboardDayHeader } from '@/features/dashboard/components/DashboardDayHeader';
import { type ShipTab, shippingSearchSchema, shipTabOn } from '@/features/factory/shipping-filter';
import { carrierName } from '@/features/mock/selectors';
import { useMockDb } from '@/features/mock/store';
import type { MockOrder } from '@/features/mock/types';
import { OrderStatusBadge } from '@/features/orders/components/OrderStatusBadge';
import { todayIso } from '@/lib/dayjs';

/** 04-04 Shipping: orders waiting for a tracking number and shipped orders (SRS 25–27, pending) */
export const Route = createFileRoute('/_app/factory/shipping')({
  validateSearch: shippingSearchSchema,
  component: ShippingPage,
});

function ShippingPage() {
  const db = useMockDb();
  const today = todayIso();
  const search = Route.useSearch();
  // Defaults: รอเลข Tracking, today (left out of the URL)
  const tab: ShipTab = search.tab ?? 'wait';
  const date = search.date ?? today;
  const navigate = useNavigate({ from: Route.fullPath });
  const setSearch = (next: { tab?: ShipTab; date?: string | null }) => {
    const nextTab = next.tab ?? tab;
    const nextDate = next.date === undefined ? date : (next.date ?? today);
    void navigate({
      search: {
        tab: nextTab === 'wait' ? undefined : nextTab,
        date: nextDate === today ? undefined : nextDate,
      },
      replace: true,
    });
  };

  const shippable = db.orders.filter((o) => shipTabOn(o, date) !== null);
  const count = (t: ShipTab) => shippable.filter((o) => shipTabOn(o, date) === t).length;
  const rows = shippable
    .filter((o) => shipTabOn(o, date) === tab)
    .toSorted((a, b) =>
      tab === 'wait'
        ? a.roundDate.localeCompare(b.roundDate)
        : (b.shippedAt ?? b.orderedAt).localeCompare(a.shippedAt ?? a.orderedAt),
    );
  const paging = useClientPagination(rows, `${tab}|${date}`);

  const tabs: { value: ShipTab; label: string }[] = [
    { value: 'wait', label: `รอเลข Tracking (${count('wait')})` },
    { value: 'done', label: `จัดส่งสำเร็จ (${count('done')})` },
  ];

  return (
    <Stack>
      <PageHeader title="การจัดส่ง" />
      <Paper withBorder radius="lg" p="md">
        <Stack>
          {/* Same day header as the dashboards, above the tabs */}
          <DashboardDayHeader label="การจัดส่ง" day={date} onChange={(v) => setSearch({ date: v })} />
          <Tabs value={tab} onChange={(v) => setSearch({ tab: v === 'done' ? 'done' : 'wait' })}>
            <Tabs.List>
              {tabs.map((t) => (
                <Tabs.Tab key={t.value} value={t.value}>
                  {t.label}
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs>
          <ResponsiveDataTable
            cardLink={(r) => ({
              link: { to: '/orders/$orderId', params: { orderId: r.orderNumber } },
              label: `เปิด ${r.orderNumber}`,
            })}
            withTableBorder
            borderRadius="md"
            minHeight={200}
            idAccessor="orderNumber"
            {...paging}
            noRecordsText="ไม่มีรายการ"
            renderMobileCard={(r) => <ShipCard order={r} />}
            columns={[
              {
                accessor: 'orderNumber',
                title: 'เลข Order',
                render: (r) => (
                  <AnchorLink
                    to="/orders/$orderId"
                    params={{ orderId: r.orderNumber }}
                    fw={600}
                    size="sm"
                  >
                    {r.orderNumber}
                  </AnchorLink>
                ),
              },
              { accessor: 'customerName', title: 'ชื่อติดต่อ' },
              {
                accessor: 'recipientName',
                title: 'ชื่อผู้รับ',
                // Recipient on the shipping address; older/marketplace orders may not have one
                render: (r) => r.recipientName ?? '—',
              },
              { accessor: 'carrierId', title: 'ขนส่ง', render: (r) => carrierName(r.carrierId) },
              {
                accessor: 'tracking',
                title: 'เลข Tracking',
                render: (r) =>
                  r.tracking ? (
                    <Text ff="monospace" size="sm">
                      {r.tracking}
                    </Text>
                  ) : (
                    '—'
                  ),
              },
              {
                accessor: 'status',
                title: 'สถานะ',
                render: (r) => <OrderStatusBadge status={r.status} />,
              },
            ]}
          />
        </Stack>
      </Paper>
    </Stack>
  );
}

/** Compact mobile card, two lines: number + status · customer, recipient, carrier, tracking */
function ShipCard({ order }: { order: MockOrder }) {
  return (
    <Stack gap={2}>
      <Group justify="space-between" wrap="nowrap" gap="xs">
        <AnchorLink to="/orders/$orderId" params={{ orderId: order.orderNumber }} fw={600}>
          {order.orderNumber}
        </AnchorLink>
        <OrderStatusBadge status={order.status} />
      </Group>
      <Group justify="space-between" wrap="nowrap" gap="xs">
        <Text size="sm" truncate miw={0}>
          {order.customerName}
          <Text span size="xs" c="dimmed">
            {order.recipientName && ` · ชื่อผู้รับ ${order.recipientName}`}
            {' · '}
            {carrierName(order.carrierId)}
          </Text>
        </Text>
        <Group gap={6} wrap="nowrap" style={{ flexShrink: 0 }}>
          {order.tracking && (
            <Text ff="monospace" size="xs" fw={600}>
              {order.tracking}
            </Text>
          )}
        </Group>
      </Group>
    </Stack>
  );
}
