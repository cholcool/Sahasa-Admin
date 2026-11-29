import {
  Alert,
  Button,
  ColorSwatch,
  Group,
  Paper,
  Progress,
  SimpleGrid,
  Stack,
  Text,
} from '@mantine/core';
import { createFileRoute, Link, linkOptions } from '@tanstack/react-router';
import { useState } from 'react';
import { AlertItem } from '@/components/ui/AlertItem';
import { DrillCard } from '@/components/ui/DrillCard';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatGrid } from '@/components/ui/StatCard';
import { RoleViewSwitch } from '@/features/dashboard/components/RoleViewSwitch';
import { EditedAfterAcceptModal } from '@/features/factory/components/FactoryModals';
import { type CarrierQueue, roundQueueByCarrier } from '@/features/factory/round-summary';
import { OrderStatusStats } from '@/features/orders/components/OrderStatusStats';
import { nextCutoff, productQty, roundOrders } from '@/features/mock/selectors';
import { useMockDb } from '@/features/mock/store';
import { ORDER_STATUS_COLOR } from '@/features/orders/components/OrderStatusBadge';
import type { MockOrder } from '@/features/mock/types';
import { formatThaiDate, todayIso } from '@/lib/dayjs';

/** 02-02 Dashboard: factory view (SRS 6, pending client confirmation) */
export const Route = createFileRoute('/_app/dashboard/factory')({
  component: FactoryDashboardPage,
});

function FactoryDashboardPage() {
  const db = useMockDb();
  const today = todayIso();
  const cutoff = nextCutoff();
  const [flagged, setFlagged] = useState<MockOrder | null>(null);

  const round = roundOrders(db, today);
  const queues = roundQueueByCarrier(
    db.orders,
    today,
    db.carriers.map((c) => c.id),
  ).toSorted((a, b) => b.total - a.total);
  const queueTotal = queues.reduce((sum, q) => sum + q.total, 0);
  const qty = productQty(round);
  const shippedToday = db.orders.filter((o) => o.shippedAt?.slice(0, 10) === today).length;

  const edited = round.filter((o) => o.editedAfterAccept);
  const inserted = round.filter((o) => o.insertedAfterCutoff);
  const cancelledAfter = db.orders
    .filter((o) => o.status === 'cancelled' && o.acceptedAt && o.roundDate >= today)
    .slice(-3);

  return (
    <Stack>
      <PageHeader title="แดชบอร์ดโรงงาน" pending />
      <RoleViewSwitch value="/dashboard/factory" />
      <OrderStatusStats orders={db.orders} />
      <Alert color="gold" variant="light">
        <Group justify="space-between">
          <Text size="sm">
            รอบตัดถัดไป: {cutoff.isToday ? 'วันนี้' : formatThaiDate(cutoff.roundDate, 'D MMM')} 12:00 น.
            · Order ในรอบนี้ {roundOrders(db, cutoff.roundDate).length} รายการ
          </Text>
          <Button size="xs" variant="default" component={Link} to="/factory">
            ไปที่คิว Order
          </Button>
        </Group>
      </Alert>
      <StatGrid
        items={[
          {
            label: 'รอโรงงานรับ',
            value: db.orders.filter((o) => o.status === 'awaiting_confirm' && o.roundDate <= today)
              .length,
            color: 'blue',
            to: '/factory',
          },
          {
            label: 'โรงงานรับแล้ว',
            value: db.orders.filter((o) => ['in_production', 'ready_to_ship'].includes(o.status))
              .length,
            color: ORDER_STATUS_COLOR.in_production,
            to: '/factory',
          },
          {
            label: 'รอจัดส่ง',
            value: db.orders.filter((o) => o.status === 'ready_to_ship').length,
            color: ORDER_STATUS_COLOR.ready_to_ship,
            to: '/factory/shipping',
          },
          { label: 'จัดส่งแล้ววันนี้', value: shippedToday, color: 'green', to: '/factory/shipping' },
        ]}
      />
      <SectionCard
        title={`คิวรอบ ${formatThaiDate(today, 'D MMM')} 12:00 แยกตามขนส่ง`}
        actions={
          <Button size="xs" variant="subtle" component={Link} to="/factory">
            ดูคิวทั้งหมด ({queueTotal})
          </Button>
        }
      >
        {queueTotal === 0 ? (
          <Text c="dimmed">ไม่มี Order ในคิวรอบนี้</Text>
        ) : (
          <SimpleGrid cols={{ base: 1, xs: 2, lg: 3 }} spacing="xs">
            {queues.map((q) => (
              <CarrierQueueCard
                key={q.carrierId}
                queue={q}
                name={db.carriers.find((c) => c.id === q.carrierId)?.name ?? q.carrierId}
                round={today}
              />
            ))}
          </SimpleGrid>
        )}
      </SectionCard>
      <SimpleGrid cols={{ base: 1, md: 2 }}>
        <SectionCard
          title="สรุปยอดผลิตรอบนี้"
          actions={
            <Button size="xs" variant="subtle" component={Link} to="/factory/production">
              ดูทั้งหมด
            </Button>
          }
        >
          <Stack gap="xs">
            {db.products.map((p) => (
              <Paper key={p.id} withBorder p="sm" radius="md">
                <Group justify="space-between">
                  <Text>{p.name}</Text>
                  <Group gap={6}>
                    <Text fz={22} fw={600}>
                      {qty[p.id] ?? 0}
                    </Text>
                    <Text c="dimmed">{p.unit}</Text>
                  </Group>
                </Group>
              </Paper>
            ))}
          </Stack>
        </SectionCard>
      </SimpleGrid>
      <SectionCard title="แจ้งเตือนโรงงาน">
        <Stack gap="xs">
          {edited.map((o) => (
            <AlertItem
              key={o.orderNumber}
              color="orange"
              title="Order ถูกแก้ไขหลังโรงงานรับ"
              description={`${o.orderNumber} · ${o.history.filter((h) => h.type === 'edited').at(-1)?.text ?? ''}`}
              onClick={() => setFlagged(o)}
            />
          ))}
          {inserted.map((o) => (
            <AlertItem
              key={o.orderNumber}
              color="blue"
              title="Order แทรกหลังตัดรอบ"
              description={`${o.orderNumber} · เพิ่มเข้ารอบ ${formatThaiDate(o.roundDate, 'D MMM')} 12:00`}
              to="/factory"
            />
          ))}
          {cancelledAfter.map((o) => (
            <AlertItem
              key={o.orderNumber}
              color="brand"
              title="Order ถูกยกเลิกหลังโรงงานรับ"
              description={`${o.orderNumber} · ${o.cancelReason ?? ''}`}
              to={`/orders/${o.orderNumber}`}
            />
          ))}
          {edited.length + inserted.length + cancelledAfter.length === 0 && (
            <Text c="dimmed">ไม่มีแจ้งเตือน</Text>
          )}
        </Stack>
      </SectionCard>

      <EditedAfterAcceptModal
        opened={flagged !== null}
        onClose={() => setFlagged(null)}
        order={flagged}
      />
    </Stack>
  );
}

/** Bar and legend use the order status colors, so they match the status badges */
const QUEUE_COLOR = {
  waiting: ORDER_STATUS_COLOR.awaiting_confirm,
  inProduction: ORDER_STATUS_COLOR.in_production,
  readyToShip: ORDER_STATUS_COLOR.ready_to_ship,
};

/** One carrier's queue for the round; opens the factory queue filtered to that round and carrier */
function CarrierQueueCard({
  queue,
  name,
  round,
}: {
  queue: CarrierQueue;
  name: string;
  round: string;
}) {
  const { total, waiting, inProduction, readyToShip, progress } = queue;
  const pct = (n: number) => (total === 0 ? 0 : (n / total) * 100);
  return (
    <DrillCard
      title={name}
      value={total}
      unit="Order"
      badge={total > 0 ? `รับแล้ว ${progress}%` : undefined}
      muted={total === 0}
      compact
      link={linkOptions({ to: '/factory', search: { round, carrier: queue.carrierId } })}
      linkLabel={`ดูคิว ${name} ${total} Order`}
    >
      <Progress.Root size={10} radius="xl">
        <Progress.Section value={pct(waiting)} color={QUEUE_COLOR.waiting} />
        <Progress.Section value={pct(inProduction)} color={QUEUE_COLOR.inProduction} />
        <Progress.Section value={pct(readyToShip)} color={QUEUE_COLOR.readyToShip} />
      </Progress.Root>
      <Group gap="sm" wrap="wrap">
        <QueueCount color={QUEUE_COLOR.waiting} label="รอรับ" value={waiting} />
        <QueueCount color={QUEUE_COLOR.inProduction} label="ผลิต" value={inProduction} />
        <QueueCount color={QUEUE_COLOR.readyToShip} label="คีย์ข้อมูลส่ง" value={readyToShip} />
      </Group>
    </DrillCard>
  );
}

function QueueCount({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <Group gap={4} wrap="nowrap">
      <ColorSwatch color={`var(--mantine-color-${color}-6)`} size={8} withShadow={false} />
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text size="xs" fw={700}>
        {value}
      </Text>
    </Group>
  );
}
