import { Progress, SimpleGrid, Stack, Text } from '@mantine/core';
import { CHANNELS } from '@sahasa/shared';
import { createFileRoute, linkOptions } from '@tanstack/react-router';
import { AlertItem } from '@/components/ui/AlertItem';
import { DrillCard } from '@/components/ui/DrillCard';
import { ButtonLink } from '@/components/ui/links';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatGrid } from '@/components/ui/StatCard';
import { RoleViewSwitch } from '@/features/dashboard/components/RoleViewSwitch';
import {
  cancelledNeedingCreditNote,
  countByChannel,
  ordersAwaitingDocument,
  salesByChannel,
} from '@/features/mock/selectors';
import { useMockDb } from '@/features/mock/store';
import { OrderStatusStats } from '@/features/orders/components/OrderStatusStats';
import { CHANNEL_LABEL_TH } from '@/features/orders/labels';
import { ordersByChannelOnDateSearch } from '@/features/orders/links';
import { todayIso } from '@/lib/dayjs';
import { formatBaht } from '@/lib/format';

/** 02-03 Dashboard: accounting view (SRS 6, pending client confirmation) */
export const Route = createFileRoute('/_app/dashboard/accounting')({
  component: AccountingDashboardPage,
});

function AccountingDashboardPage() {
  const db = useMockDb();
  const today = todayIso();
  const todayOrders = db.orders.filter((o) => o.orderDate === today);
  const sales = salesByChannel(todayOrders);
  const total = CHANNELS.reduce((s, c) => s + sales[c], 0);

  const orderCount = countByChannel(todayOrders.filter((o) => o.status !== 'cancelled'));

  // Each card opens the order list filtered to that channel, ordered today
  const byChannel = CHANNELS.map((c) => ({
    channel: c,
    sales: sales[c],
    orders: orderCount[c],
    share: total === 0 ? 0 : Math.round((sales[c] / total) * 100),
  })).toSorted((a, b) => b.sales - a.sales);

  const awaitingDoc = ordersAwaitingDocument(db);
  const issuedToday = db.documents.filter((d) => d.issuedAt.slice(0, 10) === today).length;
  const awaitingPay = db.orders.filter((o) => o.payment === 'awaiting' && o.status !== 'cancelled');
  const mismatched = db.settlements.filter((s) => {
    const expected = Math.round((s.amount + s.fee + s.shipping) * 100);
    return Math.round(s.received * 100) !== expected;
  });
  const mismatchTotal = mismatched.reduce(
    (sum, s) => sum + (s.received - (s.amount + s.fee + s.shipping)),
    0,
  );
  const needCn = cancelledNeedingCreditNote(db);
  const payCounts = countByChannel(awaitingPay);

  return (
    <Stack>
      <PageHeader title="แดชบอร์ดบัญชี" pending />
      <RoleViewSwitch value="/dashboard/accounting" />
      <OrderStatusStats orders={db.orders} />
      <StatGrid
        items={[
          {
            label: 'รอออกบิล',
            value: awaitingDoc.length,
            color: 'orange',
            to: '/accounting/documents',
          },
          { label: 'ออกบิลแล้ววันนี้', value: issuedToday, color: 'green', to: '/accounting/documents' },
          { label: 'รอยืนยันรับเงิน', value: awaitingPay.length, color: 'gold', to: '/orders' },
          {
            label: 'ยอดไม่ตรง (กระทบยอด)',
            value: mismatched.length,
            color: 'brand',
            to: '/accounting/reconcile',
          },
        ]}
      />
      <SectionCard
        title="ยอดขายวันนี้ตามช่องทาง"
        actions={
          <ButtonLink
            size="xs"
            variant="subtle"
            to="/orders"
            search={{ orderDateFrom: today, orderDateTo: today }}
          >
            รวม {formatBaht(total)}
          </ButtonLink>
        }
      >
        {total === 0 ? (
          <Text c="dimmed">ยังไม่มียอดขายวันนี้</Text>
        ) : (
          <SimpleGrid cols={{ base: 2, sm: 3, lg: 4 }} spacing="sm">
            {byChannel.map((c) => (
              <DrillCard
                key={c.channel}
                title={CHANNEL_LABEL_TH[c.channel]}
                value={formatBaht(c.sales)}
                badge={c.sales > 0 ? `${c.share}%` : undefined}
                muted={c.sales === 0}
                link={linkOptions({
                  to: '/orders',
                  search: ordersByChannelOnDateSearch(c.channel, today),
                })}
                linkLabel={`ยอดขาย ${CHANNEL_LABEL_TH[c.channel]} ${formatBaht(c.sales)} — ดูรายการ Order`}
              >
                <Progress value={c.share} color="gold" size="sm" radius="xl" />
                <Text size="xs" c="dimmed">
                  {c.orders} Order
                  {c.orders > 0 && ` · เฉลี่ย ${formatBaht(Math.round(c.sales / c.orders))}`}
                </Text>
              </DrillCard>
            ))}
          </SimpleGrid>
        )}
      </SectionCard>
      <SectionCard title="งานที่ต้องทำ">
        <Stack gap="xs">
          {mismatched.length > 0 && (
            <AlertItem
              color="brand"
              title={`กระทบยอด Marketplace ไม่ตรง ${mismatched.length} รายการ`}
              description={`ส่วนต่างรวม ${formatBaht(mismatchTotal, { decimals: true })}`}
              to="/accounting/reconcile"
            />
          )}
          {needCn.length > 0 && (
            <AlertItem
              color="orange"
              title={`Order ยกเลิกหลังออกบิล ${needCn.length} รายการ`}
              description={`ต้องออกใบลดหนี้ อ้างอิง ${needCn.map((n) => n.doc.no).join(', ')}`}
              to="/accounting/credit-notes"
            />
          )}
          {awaitingPay.length > 0 && (
            <AlertItem
              color="gold"
              title={`Order Manual รอยืนยันรับเงิน ${awaitingPay.length} รายการ`}
              description={CHANNELS.filter((c) => payCounts[c] > 0)
                .map((c) => `${CHANNEL_LABEL_TH[c]} ${payCounts[c]}`)
                .join(' · ')}
              to="/orders"
            />
          )}
          {awaitingDoc.length > 0 && (
            <AlertItem
              color="orange"
              title={`รอออกเอกสาร ${awaitingDoc.length} รายการ`}
              description="Order ที่จัดส่งแล้วแต่ยังไม่มีใบกำกับ/ใบเสร็จ"
              to="/accounting/documents"
            />
          )}
        </Stack>
      </SectionCard>
    </Stack>
  );
}
