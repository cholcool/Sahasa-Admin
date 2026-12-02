import { Alert, Group, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import { formatThaiDate } from '@/lib/dayjs';

/**
 * Dashboard banner for the next cut-off, kept to one line on phones too:
 * "ตัดรอบถัดไป 3 ธ.ค. 12:00 · 13 Order" (truncates if still too long) with `right` beside it.
 */
export function CutoffBanner({
  roundDate,
  isToday,
  orders,
  right,
}: {
  roundDate: string;
  isToday: boolean;
  orders: number;
  /** Button or short note on the right; never shrinks */
  right?: ReactNode;
}) {
  return (
    <Alert color="gold" variant="light" py="xs">
      <Group justify="space-between" wrap="nowrap" gap="xs">
        <Text fz={{ base: 'xs', sm: 'sm' }} truncate>
          ตัดรอบถัดไป {isToday ? 'วันนี้' : formatThaiDate(roundDate, 'D MMM')} 12:00 · {orders} Order
        </Text>
        {right && <div style={{ flexShrink: 0 }}>{right}</div>}
      </Group>
    </Alert>
  );
}
