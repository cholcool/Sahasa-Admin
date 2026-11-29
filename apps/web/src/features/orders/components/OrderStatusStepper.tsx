import { Paper, Stepper } from '@mantine/core';
import { ORDER_STATUS_LABEL_TH, type OrderStatus } from '@sahasa/shared';

/** The 6 main steps of an order (Q6). Cancelled / shipped-short are shown as badges instead. */
const STEPS: OrderStatus[] = [
  'received',
  'awaiting_confirm',
  'in_production',
  'ready_to_ship',
  'in_transit',
  'delivered',
];

export function OrderStatusStepper({ status }: { status: OrderStatus }) {
  const index = STEPS.indexOf(status);
  return (
    <Paper withBorder radius="lg" p="md">
      <Stepper active={Math.max(index, 0)} size="sm">
        {STEPS.map((s) => (
          <Stepper.Step key={s} label={ORDER_STATUS_LABEL_TH[s]} />
        ))}
      </Stepper>
    </Paper>
  );
}
