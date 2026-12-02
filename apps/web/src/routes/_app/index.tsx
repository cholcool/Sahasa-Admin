import { SimpleGrid, Stack, Text } from '@mantine/core';
import { createFileRoute, linkOptions, useNavigate } from '@tanstack/react-router';
import { BarList } from '@/components/ui/BarList';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { CutoffBanner } from '@/features/dashboard/components/CutoffBanner';
import { RoleViewSwitch } from '@/features/dashboard/components/RoleViewSwitch';
import { dashboardDateSearch, dashboardSearchSchema } from '@/features/dashboard/dashboard-search';
import { countByChannel, nextCutoff, roundOrders } from '@/features/mock/selectors';
import { useMockDb } from '@/features/mock/store';
import { OrderStatusStats } from '@/features/orders/components/OrderStatusStats';
import { CHANNEL_DISPLAY_ORDER, CHANNEL_LABEL_TH } from '@/features/orders/labels';
import { ordersByChannelOnDateSearch } from '@/features/orders/links';
import { formatThaiDate, todayIso } from '@/lib/dayjs';

/** 02-01 Dashboard: Sales/Admin view (SRS 3, 4, 5) */
export const Route = createFileRoute('/_app/')({
  validateSearch: dashboardSearchSchema,
  component: AdminDashboardPage,
});

function AdminDashboardPage() {
  const db = useMockDb();
  const today = todayIso();
  const cutoff = nextCutoff();
  // The day the whole page shows (?date=YYYY-MM-DD, default today), picked in the status header
  const day = Route.useSearch().date ?? today;
  const navigate = useNavigate({ from: Route.fullPath });
  const setDay = (picked: string | null) =>
    void navigate({ search: dashboardDateSearch(picked, today), replace: true });
  const isToday = day === today;
  const dayOrders = db.orders.filter((o) => o.orderDate === day);
  const perChannel = countByChannel(dayOrders);

  // Fixed display order (manual channels first); each bar opens the order list
  // filtered to that channel, ordered on the chosen day
  const byChannel = CHANNEL_DISPLAY_ORDER.map((c) => ({
    label: CHANNEL_LABEL_TH[c],
    value: perChannel[c],
    link: linkOptions({ to: '/orders', search: ordersByChannelOnDateSearch(c, day) }),
  }));

  return (
    <Stack>
      <PageHeader title="แดชบอร์ด Sales/Admin" />
      <RoleViewSwitch value="/" />
      <CutoffBanner
        roundDate={cutoff.roundDate}
        isToday={cutoff.isToday}
        orders={roundOrders(db, cutoff.roundDate).length}
        right={
          <Text fz={{ base: 'xs', sm: 'sm' }} c="dimmed">
            เหลือ {cutoff.left}
          </Text>
        }
      />
      <OrderStatusStats orders={db.orders} day={day} onDayChange={setDay} />
      <SimpleGrid cols={{ base: 1, md: 2 }}>
        <SectionCard
          title="Order ตามช่องทางการขาย"
          actions={<Text fw={700}>รวม {dayOrders.length}</Text>}
        >
          {dayOrders.length === 0 ? (
            <Text c="dimmed">
              ยังไม่มี Order {isToday ? 'วันนี้' : `วันที่ ${formatThaiDate(day, 'D MMM BBBB')}`}
            </Text>
          ) : (
            <BarList items={byChannel} />
          )}
        </SectionCard>
        {/* Alerts cleared for now; new alert types will be added here later */}
        <SectionCard title="แจ้งเตือน">
          <Text c="dimmed">ไม่มีแจ้งเตือน</Text>
        </SectionCard>
      </SimpleGrid>
    </Stack>
  );
}
