import { Paper, Stepper } from '@mantine/core';
import { ORDER_STATUS_LABEL_TH, type OrderStatus } from '@sahasa/shared';

/** The 4 steps of an order (flow 2026-12-01). Cancelled / shipped-short are shown as badges instead. */
const STEPS: OrderStatus[] = ['received', 'confirmed', 'in_transit', 'delivered'];

export function OrderStatusStepper({ status }: { status: OrderStatus }) {
  // Delivered is the last step, so show every step as done
  const index = status === 'delivered' ? STEPS.length : STEPS.indexOf(status);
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
