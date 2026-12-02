import { Stack } from '@mantine/core';
import { ORDER_STATUSES, ORDER_STATUS_LABEL_TH } from '@sahasa/shared';
import { linkOptions } from '@tanstack/react-router';
import { StatGrid } from '@/components/ui/StatCard';
import { DashboardDayHeader } from '@/features/dashboard/components/DashboardDayHeader';
import { statusCounts } from '@/features/mock/selectors';
import type { MockOrder } from '@/features/mock/types';
import { ORDER_STATUS_COLOR } from './OrderStatusBadge';

/**
 * Order count per status for one day (by order date), one compact tile each.
 * The day comes from the page (the dashboard's only day picker sits in this header).
 * Each tile opens the order list for that status and day.
 */
export function OrderStatusStats({
  orders,
  day,
  onDayChange,
}: {
  orders: MockOrder[];
  day: string;
  onDayChange: (day: string | null) => void;
}) {
  const counts = statusCounts(orders.filter((o) => o.orderDate === day));
  return (
    <Stack gap={6}>
      <DashboardDayHeader day={day} onChange={onDayChange} />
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
