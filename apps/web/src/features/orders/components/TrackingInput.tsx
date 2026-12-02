import { Button, Group, TextInput } from '@mantine/core';
import { type FormEvent, useState } from 'react';
import { recordTracking } from '@/features/mock/actions';
import { useMockDb } from '@/features/mock/store';
import type { MockOrder } from '@/features/mock/types';
import { notifyDone } from '@/lib/notify';

/**
 * Tracking number field for an order in transit (factory accepted). Saving it marks the
 * order as delivered (จัดส่งสำเร็จ). Sits in the order's "การจัดส่ง" card.
 */
export function TrackingInput({ order }: { order: MockOrder }) {
  const db = useMockDb();
  const [tracking, setTracking] = useState('');
  const prefix = db.carriers.find((c) => c.id === order.carrierId)?.trackingPrefix ?? '';
  const value = tracking.trim();

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!value) return;
    recordTracking(order.orderNumber, order.carrierId, value);
    notifyDone(`บันทึก Tracking ${value} แล้ว · จัดส่งสำเร็จ`);
  };

  return (
    <form onSubmit={save}>
      <Group gap="xs" wrap="nowrap" align="flex-start">
        <TextInput
          size="xs"
          aria-label="เลข Tracking"
          placeholder={prefix ? `${prefix}…` : 'ใส่เลข Tracking'}
          value={tracking}
          onChange={(e) => setTracking(e.currentTarget.value)}
          style={{ flex: 1 }}
        />
        <Button type="submit" size="xs" disabled={!value}>
          บันทึก
        </Button>
      </Group>
    </form>
  );
}
