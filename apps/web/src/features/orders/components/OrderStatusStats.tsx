import { Group, Stack, Text } from '@mantine/core';
import { MonthPickerInput } from '@mantine/dates';
import { ORDER_STATUSES, ORDER_STATUS_LABEL_TH } from '@sahasa/shared';
import { IconCalendarMonth } from '@tabler/icons-react';
import { linkOptions } from '@tanstack/react-router';
import { useState } from 'react';
import { StatGrid } from '@/components/ui/StatCard';
import { statusCounts } from '@/features/mock/selectors';
import type { MockOrder } from '@/features/mock/types';
import { monthRange } from '@/features/orders/links';
import { dayjs, formatThaiDate, todayIso } from '@/lib/dayjs';
import { ORDER_STATUS_COLOR } from './OrderStatusBadge';

/**
 * Order count per status for one month (by order date), one compact tile each.
 * Opens on the current month, so counting starts again on the 1st of every month;
 * the month picker shows other months.
 * Shown at the top of every dashboard view; each tile opens the order list for that status and month.
 */
export function OrderStatusStats({ orders }: { orders: MockOrder[] }) {
  const today = todayIso();
  const [month, setMonth] = useState(monthRange(today).from);
  const { from, to } = monthRange(month);
  const counts = statusCounts(orders.filter((o) => o.orderDate >= from && o.orderDate <= to));
  return (
    <Stack gap={6}>
      <Group justify="space-between" gap="xs">
        <Text size="sm" fw={600}>
          สถานะ Order เดือน{formatThaiDate(month, 'MMMM BBBB')}
        </Text>
        <MonthPickerInput
          size="xs"
          w={150}
          aria-label="เลือกเดือน"
          leftSection={<IconCalendarMonth size={14} />}
          valueFormat="MMMM BBBB"
          monthsListFormat="MMM"
          yearLabelFormat="BBBB"
          decadeLabelFormat="BBBB"
          value={month}
          onChange={(value) =>
            setMonth(value ? dayjs(value).format('YYYY-MM-01') : monthRange(today).from)
          }
        />
      </Group>
      <StatGrid
        items={ORDER_STATUSES.map((status) => ({
          label: ORDER_STATUS_LABEL_TH[status],
          value: counts[status],
          color: ORDER_STATUS_COLOR[status],
          link: linkOptions({
            to: '/orders',
            search: { status, orderDateFrom: from, orderDateTo: to },
          }),
        }))}
      />
    </Stack>
  );
}
