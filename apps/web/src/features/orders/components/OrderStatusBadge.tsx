import { Badge, type MantineColor } from '@mantine/core';
import { ORDER_STATUS_LABEL_TH, type OrderStatus } from '@sahasa/shared';

// One clearly different hue per step, used for badges, dots and bars everywhere
export const ORDER_STATUS_COLOR: Record<OrderStatus, MantineColor> = {
  received: 'orange',
  awaiting_confirm: 'blue',
  in_production: 'violet',
  ready_to_ship: 'teal',
  in_transit: 'indigo',
  delivered: 'green',
  cancelled: 'brand',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge color={ORDER_STATUS_COLOR[status]} variant="light" radius="xl" tt="none" fw={500}>
      {ORDER_STATUS_LABEL_TH[status]}
    </Badge>
  );
}
