import { Alert, SimpleGrid, Stack, Text } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar } from '@tabler/icons-react';
import { createFileRoute, linkOptions } from '@tanstack/react-router';
import { useState } from 'react';
import { AlertItem } from '@/components/ui/AlertItem';
import { BarList } from '@/components/ui/BarList';
import { SectionCard } from '@/components/ui/SectionCard';
import { RoleViewSwitch } from '@/features/dashboard/components/RoleViewSwitch';
import { countByChannel, nextCutoff, roundOrders } from '@/features/mock/selectors';
import { useMockDb } from '@/features/mock/store';
import { OrderStatusStats } from '@/features/orders/components/OrderStatusStats';
import { CHANNEL_DISPLAY_ORDER, CHANNEL_LABEL_TH } from '@/features/orders/labels';
import { ordersByChannelOnDateSearch } from '@/features/orders/links';
import { dayjs, formatThaiDate, todayIso } from '@/lib/dayjs';

/** 02-01 Dashboard: Sales/Admin view (SRS 3, 4, 5) */
export const Route = createFileRoute('/_app/')({
  component: AdminDashboardPage,
});

function AdminDashboardPage() {
  const db = useMockDb();
  const today = todayIso();
  const cutoff = nextCutoff();
  // Day shown in "Order by channel"; always starts at today when the dashboard opens
  const [day, setDay] = useState(today);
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

  const awaiting = db.orders.filter((o) => o.payment === 'awaiting' && o.status !== 'cancelled');
  const awaitingCounts = countByChannel(awaiting);
  const awaitingByChannel = CHANNEL_DISPLAY_ORDER.filter((c) => awaitingCounts[c] > 0)
    .map((c) => `${CHANNEL_LABEL_TH[c]} ${awaitingCounts[c]}`)
    .join(' · ');
  const lastError = db.platformLogs.find((l) => !l.ok);
  const cancelledAfterAccept = db.orders
    .filter((o) => o.status === 'cancelled' && o.acceptedAt)
    .toSorted((a, b) => (b.cancelledAt ?? '').localeCompare(a.cancelledAt ?? ''))[0];

  return (
    <Stack>
      <RoleViewSwitch value="/" />
      <Alert color="gold" variant="light">
        รอบตัดถัดไป: {cutoff.isToday ? 'วันนี้' : formatThaiDate(cutoff.roundDate, 'D MMM')} 12:00 น. ·
        Order ในรอบนี้ {roundOrders(db, cutoff.roundDate).length} รายการ · เหลือเวลา {cutoff.left}
      </Alert>
      <OrderStatusStats orders={db.orders} />
      <SimpleGrid cols={{ base: 1, md: 2 }}>
        <SectionCard
          title="Order ตามช่องทางการขาย"
          actions={
            <>
              <DatePickerInput
                size="xs"
                w={150}
                aria-label="วันที่สั่ง"
                leftSection={<IconCalendar size={14} />}
                valueFormat="D MMM BBBB"
                monthLabelFormat="MMMM BBBB"
                yearLabelFormat="BBBB"
                maxDate={today}
                value={day}
                onChange={(value) => setDay(value ? dayjs(value).format('YYYY-MM-DD') : today)}
                presets={[
                  { value: today, label: 'วันนี้' },
                  { value: dayjs(today).subtract(1, 'day').format('YYYY-MM-DD'), label: 'เมื่อวาน' },
                ]}
              />
              <Text fw={700}>รวม {dayOrders.length}</Text>
            </>
          }
        >
          {dayOrders.length === 0 ? (
            <Text c="dimmed">
              ยังไม่มี Order {isToday ? 'วันนี้' : `วันที่ ${formatThaiDate(day, 'D MMM BBBB')}`}
            </Text>
          ) : (
            <BarList items={byChannel} />
          )}
        </SectionCard>
        <SectionCard title="แจ้งเตือน">
          <Stack gap="xs">
            {db.unmappedSkus.length > 0 && (
              <AlertItem
                color="orange"
                title={`SKU จับคู่ไม่ได้ ${db.unmappedSkus.length} รายการ`}
                description={`${[...new Set(db.unmappedSkus.map((u) => u.platform))].join(', ')} · รอ Admin จับคู่รหัสสินค้า`}
                to="/platforms/unmapped-sku"
              />
            )}
            {lastError && (
              <AlertItem
                color="brand"
                title={`API error: ${lastError.platform}`}
                description={`${lastError.message} · ${formatThaiDate(lastError.at, 'D MMM HH:mm')} น.`}
                to="/platforms/logs"
              />
            )}
            {cancelledAfterAccept && (
              <AlertItem
                color="brand"
                title="Order ถูกยกเลิกหลังโรงงานรับ"
                description={`${cancelledAfterAccept.orderNumber} · ${cancelledAfterAccept.cancelReason ?? ''}`}
                to={`/orders/${cancelledAfterAccept.orderNumber}`}
              />
            )}
            {awaiting.length > 0 && (
              <AlertItem
                color="orange"
                title={`Order Manual รอยืนยันรับเงิน ${awaiting.length} รายการ`}
                description={awaitingByChannel}
                to="/orders"
              />
            )}
            {!db.unmappedSkus.length && !lastError && !cancelledAfterAccept && !awaiting.length && (
              <Text c="dimmed">ไม่มีแจ้งเตือน</Text>
            )}
          </Stack>
        </SectionCard>
      </SimpleGrid>
    </Stack>
  );
}
