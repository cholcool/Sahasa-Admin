import {
  Affix,
  Alert,
  Badge,
  Button,
  Group,
  Paper,
  Pill,
  Select,
  Stack,
  Text,
  UnstyledButton,
} from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar, IconFilterOff } from '@tabler/icons-react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { ResponsiveDataTable } from '@/components/ui/ResponsiveDataTable';
import classes from '@/features/orders/orders.module.css';
import { useClientPagination } from '@/components/ui/client-pagination';
import { useState } from 'react';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { AnchorLink } from '@/components/ui/links';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EditedAfterAcceptModal } from '@/features/factory/components/FactoryModals';
import { packText } from '@/features/factory/packing-list';
import { filterQueue, type QueueFilter } from '@/features/factory/queue-filter';
import { factoryQueueSearchSchema, QUEUE_STATUSES } from '@/features/factory/queue-search';
import { acceptOrders } from '@/features/mock/actions';
import { carrierName, itemsText } from '@/features/mock/selectors';
import { useMockDb } from '@/features/mock/store';
import type { MockOrder } from '@/features/mock/types';
import { OrderStatusBadge } from '@/features/orders/components/OrderStatusBadge';
import { CHANNEL_LABEL_TH } from '@/features/orders/labels';
import { ORDER_STATUS_LABEL_TH } from '@sahasa/shared';
import { SearchInput } from '@/components/ui/SearchInput';
import { formatNumber } from '@/lib/format';
import { todayIso } from '@/lib/dayjs';

/** 04-01 Factory order queue (SRS 20, 21, 28) */
export const Route = createFileRoute('/_app/factory/')({
  validateSearch: factoryQueueSearchSchema,
  component: FactoryQueuePage,
});

const selectable = (r: MockOrder) => r.status === 'confirmed';

function FactoryQueuePage() {
  const db = useMockDb();
  const today = todayIso();
  // Round and filters live in the URL so dashboard cards can open a filtered queue
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const round = search.round ?? today;
  const filter: QueueFilter = {
    q: search.q,
    carrier: search.carrier,
    status: search.status,
    tofu: search.tofu,
    sauce: search.sauce,
  };
  const hasPack = filter.tofu !== undefined || filter.sauce !== undefined;
  const setFilter = (patch: Partial<QueueFilter>) => {
    setSelected([]);
    void navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true });
  };
  const hasFilter = Boolean(filter.q || filter.carrier || filter.status || hasPack);
  const setRound = (value: string) =>
    void navigate({ search: (prev) => ({ ...prev, round: value === today ? undefined : value }) });
  const [selected, setSelected] = useState<MockOrder[]>([]);
  const [toAccept, setToAccept] = useState<MockOrder[]>([]);
  const [flagged, setFlagged] = useState<MockOrder | null>(null);

  // Queue = confirmed orders of the round plus those the factory already accepted
  const inRound = db.orders
    .filter(
      (o) =>
        o.roundDate === round &&
        (['confirmed', 'in_transit'].includes(o.status) ||
          (o.status === 'cancelled' && o.acceptedAt)),
    )
    .toSorted((a, b) => a.orderedAt.localeCompare(b.orderedAt));
  const rows = filterQueue(inRound, filter, undefined, db.products);
  const paging = useClientPagination(
    rows,
    `${round}|${filter.q}|${filter.carrier}|${filter.status}|${filter.tofu}|${filter.sauce}`,
  );
  // Option counts follow the other filters, like the order list
  const byCarrier = filterQueue(inRound, filter, 'carrier', db.products);
  const byStatus = filterQueue(inRound, filter, 'status', db.products);

  return (
    <Stack>
      <PageHeader title="คิว Order" />
      <Paper withBorder radius="lg" p="md">
        <Stack>
          <Group grow preventGrowOverflow={false} wrap="wrap">
            <SearchInput
              miw={240}
              placeholder="ค้นหาเลข Order, ชื่อติดต่อ, ชื่อผู้รับ, เบอร์โทร"
              aria-label="ค้นหา Order"
              value={filter.q ?? ''}
              onSearch={(v) => setFilter({ q: v || undefined })}
            />
            {/* Ship round (?round=, default today) */}
            <DatePickerInput
              aria-label="รอบส่ง"
              leftSection={<IconCalendar size={16} />}
              valueFormat="D MMM BBBB"
              monthLabelFormat="MMMM BBBB"
              yearLabelFormat="BBBB"
              decadeLabelFormat="BBBB"
              value={round}
              onChange={(v) => {
                setRound(v ?? today);
                setSelected([]);
              }}
            />
            <Select
              placeholder={`ทุกขนส่ง (${formatNumber(byCarrier.length)})`}
              aria-label="ขนส่ง"
              clearable
              data={db.carriers.map((c) => ({
                value: c.id,
                label: `${c.name} (${formatNumber(byCarrier.filter((o) => o.carrierId === c.id).length)})`,
              }))}
              value={filter.carrier ?? null}
              onChange={(v) => setFilter({ carrier: db.carriers.find((c) => c.id === v)?.id })}
            />
            <Select
              placeholder={`ทุกสถานะ (${formatNumber(byStatus.length)})`}
              aria-label="สถานะ"
              clearable
              data={QUEUE_STATUSES.map((st) => ({
                value: st,
                label: `${ORDER_STATUS_LABEL_TH[st]} (${formatNumber(byStatus.filter((o) => o.status === st).length)})`,
              }))}
              value={filter.status ?? null}
              onChange={(v) => setFilter({ status: QUEUE_STATUSES.find((st) => st === v) })}
            />
          </Group>
          {/* Packing-list filter, set from the factory dashboard (no field of its own) */}
          {hasPack && (
            <Group gap="xs">
              <Text size="sm" c="dimmed">
                Packing list
              </Text>
              <Pill
                size="md"
                withRemoveButton
                removeButtonProps={{ 'aria-label': 'ล้างตัวกรอง Packing list' }}
                onRemove={() => setFilter({ tofu: undefined, sauce: undefined })}
              >
                {packText(filter, db.products)}
              </Pill>
            </Group>
          )}
          <Group justify="space-between">
            <Group gap="xs">
              <Text size="sm">
                พบ <b>{formatNumber(rows.length)}</b> รายการ · เลือก <b>{selected.length}</b> รายการ
              </Text>
              {hasFilter && (
                <Button
                  size="compact-xs"
                  variant="subtle"
                  color="gray"
                  leftSection={<IconFilterOff size={14} />}
                  onClick={() =>
                    setFilter({
                      q: undefined,
                      carrier: undefined,
                      status: undefined,
                      tofu: undefined,
                      sauce: undefined,
                    })
                  }
                >
                  ล้างตัวกรอง
                </Button>
              )}
            </Group>
            <Group gap="xs">
              <Button
                size="xs"
                variant="default"
                disabled={!rows.some(selectable)}
                onClick={() => setSelected(rows.filter(selectable))}
              >
                เลือกที่รอรับทั้งหมด
              </Button>
            </Group>
          </Group>
          <ResponsiveDataTable
            cardLink={(r) => ({
              link: { to: '/orders/$orderId', params: { orderId: r.orderNumber } },
              label: `เปิด ${r.orderNumber}`,
            })}
            withTableBorder
            borderRadius="md"
            highlightOnHover
            minHeight={200}
            idAccessor="orderNumber"
            {...paging}
            noRecordsText="ไม่มี Order ในรอบนี้"
            renderMobileCard={(r) => (
              <QueueCard order={r} items={itemsText(r, db.products)} onFlag={setFlagged} />
            )}
            selectedRecords={selected}
            onSelectedRecordsChange={setSelected}
            isRecordSelectable={selectable}
            rowColor={(r) =>
              r.editedAfterAccept || r.status === 'cancelled' ? 'brand' : undefined
            }
            columns={[
              {
                accessor: 'orderNumber',
                title: 'เลข Order',
                render: (r) => (
                  <AnchorLink
                    to="/orders/$orderId"
                    params={{ orderId: r.orderNumber }}
                    fw={600}
                    size="sm"
                  >
                    {r.orderNumber}
                  </AnchorLink>
                ),
              },
              { accessor: 'channel', title: 'ช่องทาง', render: (r) => CHANNEL_LABEL_TH[r.channel] },
              { accessor: 'customerName', title: 'ชื่อติดต่อ' },
              {
                accessor: 'recipientName',
                title: 'ชื่อผู้รับ',
                // Recipient on the shipping address; older/marketplace orders may not have one
                render: (r) => r.recipientName ?? '—',
              },
              { accessor: 'items', title: 'สินค้า', render: (r) => itemsText(r, db.products) },
              { accessor: 'carrierId', title: 'ขนส่ง', render: (r) => carrierName(r.carrierId) },
              {
                accessor: 'status',
                title: 'สถานะ',
                render: (r) => <OrderStatusBadge status={r.status} />,
              },
              {
                accessor: 'note',
                title: 'หมายเหตุ',
                render: (r) => (hasNote(r) ? <QueueNote order={r} onFlag={setFlagged} /> : '—'),
              },
            ]}
          />
        </Stack>
      </Paper>

      <ConfirmModal
        opened={toAccept.length > 0}
        onClose={() => setToAccept([])}
        title={`รับ Order ${toAccept.length} รายการ`}
        confirmLabel="ยืนยันรับ Order"
        doneMessage={`รับ Order ${toAccept.length} รายการแล้ว`}
        onConfirm={() => {
          acceptOrders(toAccept.map((o) => o.orderNumber));
          setSelected([]);
        }}
      >
        {toAccept.slice(0, 20).map((o) => (
          <Paper key={o.orderNumber} withBorder p="sm" radius="md">
            <Group justify="space-between">
              <div>
                <Text fw={600}>{o.orderNumber}</Text>
                <Text size="xs" c="dimmed">
                  {CHANNEL_LABEL_TH[o.channel]} · {o.customerName}
                  {o.insertedAfterCutoff && ' · แทรกหลังตัดรอบ'}
                </Text>
              </div>
              <Text size="sm">{carrierName(o.carrierId)}</Text>
            </Group>
          </Paper>
        ))}
        {toAccept.length > 20 && (
          <Text size="sm" c="dimmed">
            และอีก {toAccept.length - 20} รายการ
          </Text>
        )}
        <Alert color="blue" variant="light">
          สถานะจะเปลี่ยนเป็น &quot;ระหว่างจัดส่ง&quot; · หลังจากนี้ถ้า Sales แก้ไขหรือยกเลิก ระบบจะแจ้งเตือนโรงงาน
        </Alert>
      </ConfirmModal>
      <EditedAfterAcceptModal
        opened={flagged !== null}
        onClose={() => setFlagged(null)}
        order={flagged}
      />
      {/* Shown only while orders are ticked; floats bottom-right above the mobile bottom nav,
          like "ยืนยันและส่งโรงงาน" on the order list */}
      {selected.length > 0 && (
        <Affix
          position={{ bottom: 'calc(var(--app-shell-footer-offset, 0rem) + 16px)', right: 16 }}
        >
          <Button
            color="gold"
            autoContrast
            size="md"
            radius="xl"
            className={classes.floatingAction}
            onClick={() => setToAccept(selected)}
          >
            รับ Order ({formatNumber(selected.length)})
          </Button>
        </Affix>
      )}
    </Stack>
  );
}

const hasNote = (o: MockOrder) =>
  o.status === 'cancelled' || Boolean(o.editedAfterAccept) || Boolean(o.insertedAfterCutoff);

/** Why an order in the queue needs attention (cancelled / edited / inserted after cut-off) */
function QueueNote({ order, onFlag }: { order: MockOrder; onFlag: (o: MockOrder) => void }) {
  if (order.status === 'cancelled') return <StatusBadge color="brand">ยกเลิกหลังรับ</StatusBadge>;
  if (order.editedAfterAccept)
    return (
      <UnstyledButton onClick={() => onFlag(order)}>
        <Badge color="brand" variant="light" radius="xl" tt="none">
          แก้ไขหลังรับ · ดู
        </Badge>
      </UnstyledButton>
    );
  if (order.insertedAfterCutoff) return <StatusBadge color="orange">แทรกหลังตัดรอบ</StatusBadge>;
  return null;
}

/** Compact mobile card: number + status · customer + channel · items · carrier and note */
function QueueCard({
  order,
  items,
  onFlag,
}: {
  order: MockOrder;
  items: string;
  onFlag: (o: MockOrder) => void;
}) {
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
          {order.recipientName && ` · ชื่อผู้รับ ${order.recipientName}`}
          {' · '}
          {CHANNEL_LABEL_TH[order.channel]}
        </Text>
      </Text>
      <Text size="sm" fw={600}>
        {items}
      </Text>
      <Group gap={6} wrap="wrap" miw={0}>
        <Text size="xs" c="dimmed">
          {carrierName(order.carrierId)}
        </Text>
        <QueueNote order={order} onFlag={onFlag} />
      </Group>
    </Stack>
  );
}
