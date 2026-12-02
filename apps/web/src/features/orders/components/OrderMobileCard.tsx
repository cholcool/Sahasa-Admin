import { Group, Stack, Text } from '@mantine/core';
import { AnchorLink } from '@/components/ui/links';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { carrierName, roundLabel } from '@/features/mock/selectors';
import { MOCK_PRODUCTS } from '@/features/mock/catalog';
import type { MockOrder, MockOrderLine } from '@/features/mock/types';
import { CHANNEL_LABEL_TH, PAYMENT_STATE } from '@/features/orders/labels';
import { formatBaht, formatNumber } from '@/lib/format';
import classes from './OrderMobileCard.module.css';
import { OrderStatusBadge } from './OrderStatusBadge';

/**
 * Compact order card for the order list on mobile (4 short lines instead of one line per column):
 * number + status · contact + channel (recipient below) · total + payment · round and carrier,
 * with the items and quantities in a narrow right-aligned column under the status.
 * Order date and delivery state are left out; they are on the order page.
 * Tapping anywhere on the card opens the order (the selection checkbox stays separate).
 */
/** "เต้าหู้ 140 ชิ้น": short product name so the item column stays narrow */
function lineText(line: MockOrderLine): string {
  const product = MOCK_PRODUCTS.find((p) => p.id === line.productId);
  return `${product?.shortName ?? line.name} ${formatNumber(line.qty)}${product ? ` ${product.unit}` : ''}`;
}

export function OrderMobileCard({ order, today }: { order: MockOrder; today: string }) {
  const payment = PAYMENT_STATE[order.payment];
  return (
    <Stack gap={4}>
      <Group justify="space-between" wrap="nowrap" gap="xs">
        <AnchorLink
          to="/orders/$orderId"
          params={{ orderId: order.orderNumber }}
          fw={600}
          className={classes.cardLink}
        >
          {order.orderNumber}
        </AnchorLink>
        <OrderStatusBadge status={order.status} />
      </Group>
      <Group justify="space-between" wrap="nowrap" align="flex-start" gap="xs">
        <Stack gap={4} className={classes.details}>
          {/* Contact name + channel, then the recipient on its own short line */}
          <div>
            <Text size="sm" truncate>
              {order.customerName}
              <Text span size="xs" c="dimmed">
                {' · '}
                {CHANNEL_LABEL_TH[order.channel]}
              </Text>
            </Text>
            {order.recipientName && (
              <Text size="xs" c="dimmed" truncate>
                ชื่อผู้รับ: {order.recipientName}
              </Text>
            )}
          </div>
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
        <Stack gap={2} className={classes.items} aria-label="รายการสินค้า">
          {order.lines.map((line) => (
            <Text key={line.productId} size="xs" ta="right" truncate>
              {lineText(line)}
            </Text>
          ))}
        </Stack>
      </Group>
    </Stack>
  );
}
