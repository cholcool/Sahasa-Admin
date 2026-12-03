import { Button, Group, Paper, SimpleGrid, Stack, Text } from '@mantine/core';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { AlertItem } from '@/components/ui/AlertItem';
import { DrillCard } from '@/components/ui/DrillCard';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatGrid } from '@/components/ui/StatCard';
import { CutoffBanner } from '@/features/dashboard/components/CutoffBanner';
import { DashboardDayHeader } from '@/features/dashboard/components/DashboardDayHeader';
import { RoleViewSwitch } from '@/features/dashboard/components/RoleViewSwitch';
import { dashboardDateSearch, dashboardSearchSchema } from '@/features/dashboard/dashboard-search';
import { EditedAfterAcceptModal } from '@/features/factory/components/FactoryModals';
import {
  PackingListModal,
  type PackingListTarget,
} from '@/features/factory/components/PackingListModal';
import { type CarrierQueue, roundQueueByCarrier } from '@/features/factory/round-summary';
import { nextCutoff, productQty, roundOrders } from '@/features/mock/selectors';
import { useMockDb } from '@/features/mock/store';
import { ORDER_STATUS_COLOR } from '@/features/orders/components/OrderStatusBadge';
import type { MockOrder, MockProduct } from '@/features/mock/types';
import { formatThaiDate, todayIso } from '@/lib/dayjs';
import { formatNumber } from '@/lib/format';

/** 02-02 Dashboard: factory view (SRS 6, confirmed) */
export const Route = createFileRoute('/_app/dashboard/factory')({
  validateSearch: dashboardSearchSchema,
  component: FactoryDashboardPage,
});

function FactoryDashboardPage() {
  const db = useMockDb();
  const today = todayIso();
  // The day the whole page shows (?date=YYYY-MM-DD, default today)
  const date = Route.useSearch().date ?? today;
  const isToday = date === today;
  const dayText = isToday ? 'วันนี้' : `วันที่ ${formatThaiDate(date, 'D MMM')}`;
  const navigate = useNavigate({ from: Route.fullPath });
  const cutoff = nextCutoff();
  const [flagged, setFlagged] = useState<MockOrder | null>(null);
  const [packing, setPacking] = useState<PackingListTarget | null>(null);

  const round = roundOrders(db, date);
  const queues = roundQueueByCarrier(
    db.orders,
    date,
    db.carriers.map((c) => c.id),
  ).toSorted((a, b) => b.total - a.total);
  const queueTotal = queues.reduce((sum, q) => sum + q.total, 0);
  const qty = productQty(round);
  const shippedOnDate = db.orders.filter((o) => o.shippedAt?.slice(0, 10) === date).length;

  const edited = round.filter((o) => o.editedAfterAccept);
  const inserted = round.filter((o) => o.insertedAfterCutoff);
  const cancelledAfter = db.orders
    .filter((o) => o.status === 'cancelled' && o.acceptedAt && o.roundDate === date)
    .slice(-3);

  return (
    <Stack>
      <PageHeader title="แดชบอร์ดโรงงาน" />
      <RoleViewSwitch value="/dashboard/factory" />
      <CutoffBanner
        roundDate={cutoff.roundDate}
        isToday={cutoff.isToday}
        orders={roundOrders(db, cutoff.roundDate).length}
        right={
          <Button size="compact-xs" variant="default" component={Link} to="/factory">
            ไปที่คิว Order
          </Button>
        }
      />
      {/* Same header as the Sales/Admin view: the picked day drives the whole page */}
      <Stack gap={6}>
        <DashboardDayHeader
          day={date}
          onChange={(v) => void navigate({ search: dashboardDateSearch(v, today), replace: true })}
        />
        <StatGrid
          items={[
            {
              label: 'รอโรงงานรับ',
              value: (
                <OrderCount
                  n={
                    db.orders.filter((o) => o.status === 'confirmed' && o.roundDate <= date).length
                  }
                />
              ),
              color: ORDER_STATUS_COLOR.confirmed,
              link: { to: '/factory', search: { round: date } },
            },
            {
              // Factory has accepted (in_transit) but not shipped yet
              label: 'รับแล้ว',
              value: (
                <OrderCount
                  n={
                    db.orders.filter((o) => o.status === 'in_transit' && o.roundDate <= date).length
                  }
                />
              ),
              color: ORDER_STATUS_COLOR.in_transit,
              to: '/factory/shipping',
            },
            {
              // Accepted, packed, label printed and handed to the carrier (tracking recorded)
              label: `จัดส่งแล้ว${dayText}`,
              value: <OrderCount n={shippedOnDate} />,
              color: 'green',
              to: '/factory/shipping',
            },
          ]}
        />
      </Stack>
      <SectionCard
        title={`คิว${dayText} แยกตามขนส่ง`}
        actions={
          <Button
            size="xs"
            variant="subtle"
            renderRoot={(props) => <Link {...props} to="/factory" search={{ round: date }} />}
          >
            ดูคิวทั้งหมด ({queueTotal})
          </Button>
        }
      >
        {queueTotal === 0 ? (
          <Text c="dimmed">ไม่มี Order ในคิว{dayText}</Text>
        ) : (
          <SimpleGrid cols={{ base: 1, xs: 2, lg: 3 }} spacing="xs">
            {queues.map((q) => {
              const name = db.carriers.find((c) => c.id === q.carrierId)?.name ?? q.carrierId;
              return (
                <CarrierQueueCard
                  key={q.carrierId}
                  queue={q}
                  name={name}
                  products={db.products}
                  onOpen={() => setPacking({ carrierId: q.carrierId, name })}
                />
              );
            })}
          </SimpleGrid>
        )}
      </SectionCard>
      <SimpleGrid cols={{ base: 1, md: 2 }}>
        <SectionCard
          title={`สรุปยอดส่งทั้งหมด${isToday ? dayText : ` ${dayText}`}`}
          actions={
            <Button
              size="xs"
              variant="subtle"
              renderRoot={(props) => (
                <Link
                  {...props}
                  to="/factory/shipping"
                  search={{ date: isToday ? undefined : date }}
                />
              )}
            >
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
      <PackingListModal
        target={packing}
        round={date}
        orders={db.orders}
        products={db.products}
        onClose={() => setPacking(null)}
      />
    </Stack>
  );
}

/**
 * One carrier's queue for the day: name, order count and units per product.
 * Opens the carrier's packing list (sets per tofu × sauce pack) in a modal.
 */
function CarrierQueueCard({
  queue,
  name,
  products,
  onOpen,
}: {
  queue: CarrierQueue;
  name: string;
  products: MockProduct[];
  onOpen: () => void;
}) {
  const { total } = queue;
  // Units to ship per product, in catalog order (e.g. เต้าหู้ 40 ชิ้น · น้ำจิ้ม 2 ชุด)
  const units = products.filter((p) => (queue.qty[p.id] ?? 0) > 0);
  return (
    <DrillCard
      title={name}
      value={total}
      unit="Order"
      muted={total === 0}
      compact
      onClick={total > 0 ? onOpen : undefined}
      linkLabel={`ดู Packing list ${name} ${total} Order`}
    >
      {units.length > 0 && (
        <Group gap="md" wrap="wrap">
          {units.map((p) => (
            <Text key={p.id} size="sm">
              {p.shortName}{' '}
              <Text span fw={700}>
                {formatNumber(queue.qty[p.id] ?? 0)}
              </Text>{' '}
              <Text span size="xs" c="dimmed">
                {p.unit}
              </Text>
            </Text>
          ))}
        </Group>
      )}
    </DrillCard>
  );
}

/** Figure with a small "Order" unit after it, for the stat tiles */
function OrderCount({ n }: { n: number }) {
  return (
    <>
      {n}{' '}
      <Text span fz="xs" fw={500} c="dimmed">
        Order
      </Text>
    </>
  );
}
