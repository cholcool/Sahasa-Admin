import { ORDER_STATUSES, ORDER_STATUS_LABEL_TH } from '@sahasa/shared';
import { linkOptions } from '@tanstack/react-router';
import { StatGrid } from '@/components/ui/StatCard';
import { statusCounts } from '@/features/mock/selectors';
import type { MockOrder } from '@/features/mock/types';
import { ORDER_STATUS_COLOR } from './OrderStatusBadge';

/**
 * Order count per status (Q6 order), one compact tile each.
 * Shown at the top of every dashboard view; each tile opens the order list for that status.
 */
export function OrderStatusStats({ orders }: { orders: MockOrder[] }) {
  const counts = statusCounts(orders);
  return (
    <StatGrid
      items={ORDER_STATUSES.map((status) => ({
        label: ORDER_STATUS_LABEL_TH[status],
        value: counts[status],
        color: ORDER_STATUS_COLOR[status],
        link: linkOptions({ to: '/orders', search: { status } }),
      }))}
    />
  );
}
