import { Group, Stack, Text } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { ORDER_STATUSES, ORDER_STATUS_LABEL_TH } from '@sahasa/shared';
import { IconCalendar } from '@tabler/icons-react';
import { linkOptions } from '@tanstack/react-router';
import { useState } from 'react';
import { StatGrid } from '@/components/ui/StatCard';
import { statusCounts } from '@/features/mock/selectors';
import type { MockOrder } from '@/features/mock/types';
import { formatThaiDate, todayIso } from '@/lib/dayjs';
import { ORDER_STATUS_COLOR } from './OrderStatusBadge';

/**
 * Order count per status for one day (by order date), one compact tile each.
 * Opens on today; the date picker shows other days.
 * Shown at the top of every dashboard view; each tile opens the order list for that status and day.
 */
export function OrderStatusStats({ orders }: { orders: MockOrder[] }) {
  const today = todayIso();
  const [day, setDay] = useState(today);
  const counts = statusCounts(orders.filter((o) => o.orderDate === day));
  return (
    <Stack gap={6}>
      <Group justify="space-between" gap="xs">
        <Text size="sm" fw={600}>
          สถานะ Order {day === today ? 'วันนี้ ' : ''}({formatThaiDate(day, 'D MMM BBBB')})
        </Text>
        <DatePickerInput
          size="xs"
          w={150}
          aria-label="เลือกวัน"
          leftSection={<IconCalendar size={14} />}
          valueFormat="D MMM BBBB"
          monthLabelFormat="MMMM BBBB"
          yearLabelFormat="BBBB"
          decadeLabelFormat="BBBB"
          value={day}
          onChange={(value) => setDay(value ?? today)}
        />
      </Group>
      <StatGrid
        items={[
          ...ORDER_STATUSES.map((status) => ({
            label: ORDER_STATUS_LABEL_TH[status],
            value: counts[status],
            color: ORDER_STATUS_COLOR[status],
            link: linkOptions({
              to: '/orders',
              search: { status, orderDateFrom: day, orderDateTo: day },
            }),
          })),
          // Work queue for sales/admin: factory has accepted these (in_transit) and they
          // need a tracking number; entering it moves the order to delivered
          {
            label: 'Update Tracking',
            value: counts.in_transit,
            color: 'gold',
            tint: 'gold',
            link: linkOptions({ to: '/factory/shipping' }),
          },
        ]}
      />
    </Stack>
  );
}
