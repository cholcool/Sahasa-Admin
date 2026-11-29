import { Group, Stack, Text } from '@mantine/core';
import { AnchorLink } from '@/components/ui/links';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { carrierName, roundLabel } from '@/features/mock/selectors';
import type { MockOrder } from '@/features/mock/types';
import { CHANNEL_LABEL_TH, PAYMENT_STATE } from '@/features/orders/labels';
import { formatBaht } from '@/lib/format';
import { OrderStatusBadge } from './OrderStatusBadge';

/**
 * Compact order card for the order list on mobile (4 short lines instead of one line per column):
 * number + status · customer + channel · total + payment · round and carrier.
 * Order date and delivery state are left out; they are on the order page.
 */
export function OrderMobileCard({ order, today }: { order: MockOrder; today: string }) {
  const payment = PAYMENT_STATE[order.payment];
  return (
    <Stack gap={4}>
      <Group justify="space-between" wrap="nowrap" gap="xs">
        <AnchorLink to="/orders/$orderId" params={{ orderId: order.orderNumber }} fw={600}>
          {order.orderNumber}
        </AnchorLink>
        <OrderStatusBadge status={order.status} />
      </Group>
      <Text size="sm" truncate>
        {order.customerName}
        <Text span size="xs" c="dimmed">
          {' · '}
          {CHANNEL_LABEL_TH[order.channel]}
        </Text>
      </Text>
      <Group gap={6} wrap="nowrap">
        <Text fw={700} size="sm">
          {formatBaht(order.total)}
        </Text>
        <StatusBadge color={payment.color}>{payment.label}</StatusBadge>
      </Group>
      <Text size="xs" c="dimmed">
        รอบส่ง {roundLabel(order.roundDate, today)} · {carrierName(order.carrierId)}
      </Text>
      {order.cancelReason && (
        <Text size="xs" c="dimmed">
          ยกเลิก: {order.cancelReason}
        </Text>
      )}
    </Stack>
  );
}
