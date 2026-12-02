import { type Channel } from '@sahasa/shared';
import {
  Alert,
  Badge,
  Button,
  Divider,
  FileInput,
  Grid,
  Group,
  Paper,
  Radio,
  SegmentedControl,
  Select,
  Stack,
  Text,
  Textarea,
  useMatches,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar, IconSearch, IconUpload } from '@tabler/icons-react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { type ReactNode, useState } from 'react';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { createOrder } from '@/features/mock/actions';
import { minOrderQty, TOFU_ID } from '@/features/mock/pricing';
import { linePrice, productOptions, roundText } from '@/features/mock/selectors';
import { getMockDb, useMockDb } from '@/features/mock/store';
import type { PriceGroup } from '@/features/mock/pricing';
import type { CarrierId, VatMode } from '@/features/mock/types';
import {
  AddressPickerModal,
  CustomerPickerModal,
  NewCustomerModal,
} from '@/features/orders/components/CustomerModals';
import { shipToLabel, shipToText, type ShipToSource } from '@/features/orders/ship-to';
import { LineItemsEditor, type EditableLine } from '@/features/orders/components/LineItemsEditor';
import { CHANNEL_DISPLAY_ORDER, CHANNEL_LABEL_TH } from '@/features/orders/labels';
import classes from '@/features/orders/orders.module.css';
import { orderTotals } from '@/features/orders/order-math';
import { billingOf, toVatMode, VAT_MODES, vatRowLabel } from '@/features/orders/vat-mode';
import { dayjs, formatThaiDate, todayIso } from '@/lib/dayjs';
import { formatBaht, formatNumber } from '@/lib/format';
import { notifyDone } from '@/lib/notify';

/** 03-02 Create manual order (SRS 10–14, pending client confirmation) */
export const Route = createFileRoute('/_app/orders/new')({
  component: CreateOrderPage,
});

const CUTOFF_HOUR = 12;

function CreateOrderPage() {
  const db = useMockDb();
  const navigate = useNavigate();
  const today = todayIso();
  const now = dayjs().tz('Asia/Bangkok');
  const pastCutoff = now.hour() >= CUTOFF_HOUR;
  const nextRound = pastCutoff ? dayjs(today).add(1, 'day').format('YYYY-MM-DD') : today;

  const [channel, setChannel] = useState<Channel>('line');
  const customers = db.customers.filter((c) => c.regular);
  const [customerId, setCustomerId] = useState<string | undefined>(
    () => customers.find((c) => c.channel === 'line')?.id,
  );
  const customer = db.customers.find((c) => c.id === customerId);
  // Ship to the default shipping address unless staff pick the document address or note
  const [shipTo, setShipTo] = useState<ShipToSource>('shipping');
  const [vatMode, setVatMode] = useState<VatMode>('none');
  const address = customer?.addresses.find((a) => a.isDefault);
  const shipText = customer ? (shipToText(shipTo, customer, address) ?? address?.text) : undefined;
  const [payment, setPayment] = useState('โอน');
  const [slips, setSlips] = useState<File[]>([]);
  const [carrier, setCarrier] = useState<CarrierId>('nim');
  const [round, setRound] = useState<string>(nextRound);
  const [inserted, setInserted] = useState(false);
  const group = customer?.priceGroup;
  const products = productOptions(db, channel, group);

  /** Tier price follows qty/channel/customer; a price typed by hand is kept */
  const reprice = (ls: EditableLine[], ch: Channel, g: PriceGroup | undefined): EditableLine[] =>
    ls.map((l) => {
      const tier = linePrice(db, l.productId, ch, l.qty, g);
      return { ...l, basePrice: tier, price: l.price === l.basePrice ? tier : l.price };
    });
  const [lines, setLines] = useState<EditableLine[]>(() =>
    reprice(
      products.slice(0, 1).map((p) => ({
        productId: p.id,
        name: p.name,
        unit: p.unit,
        basePrice: p.price,
        qty: 10,
        price: p.price,
      })),
      'line',
      customers.find((c) => c.channel === 'line')?.priceGroup,
    ),
  );
  const custBtnSize = useMatches({ base: 'compact-sm', sm: 'sm' });
  const [cutoffOpened, cutoff] = useDisclosure(false);
  const [custOpened, cust] = useDisclosure(false);
  const [newCustOpened, newCust] = useDisclosure(false);
  const [addrOpened, addr] = useDisclosure(false);
  const totals = orderTotals(lines, vatMode);
  const vatLabel = vatRowLabel(vatMode);
  const tofuLine = lines.find((l) => l.productId === TOFU_ID);
  const minTofu = minOrderQty(db.priceRules, TOFU_ID, channel);
  const belowMinimum = !group && tofuLine !== undefined && tofuLine.qty < minTofu;
  // Picking a delivery date sets the round to that date's 12:00 cutoff; today is allowed
  // only before the cutoff or after a supervisor inserts the order into today's round
  const firstRound = inserted ? today : nextRound;
  const roundLabel = `${formatThaiDate(round, 'D MMM')} 12:00`;
  const roundNote = inserted
    ? `แทรกเข้ารอบวันนี้ (${formatThaiDate(today, 'D MMM')}) หลังตัดรอบ · ระบบจะแจ้งเตือนโรงงาน`
    : pastCutoff
      ? `ตอนนี้ ${now.format('HH:mm')} น. เลยเวลาตัดรอบวันนี้แล้ว · Order จะเข้ารอบ ${roundLabel}`
      : `ตัดรอบวันนี้ 12:00 น. · Order จะเข้ารอบ ${roundLabel}`;

  const selectCustomer = (id: string) => {
    // A just-created customer is already saved but may not be in this render's snapshot yet
    const c = getMockDb().customers.find((x) => x.id === id);
    setCustomerId(id);
    setShipTo('shipping');
    setLines((ls) => reprice(ls, channel, c?.priceGroup));
  };

  const changeChannel = (next: Channel) => {
    setChannel(next);
    setLines((ls) => reprice(ls, next, group));
    if (next === 'storefront') setCarrier('store');
  };

  const canSave = Boolean(customer) && lines.some((l) => l.qty > 0) && !belowMinimum;
  const save = () => {
    if (!customer) return;
    const orderNumber = createOrder({
      channel,
      customerId: customer.id,
      addressId: address?.id,
      addressText: shipText,
      billing: billingOf(vatMode),
      vatMode,
      lines: lines.map(({ productId, name, qty, price }) => ({ productId, name, qty, price })),
      carrierId: carrier,
      roundDate: round,
      paymentMethod: payment === 'เงินสด' ? 'cash' : 'transfer',
      paid: payment === 'เงินสด' || slips.length > 0,
      insertedAfterCutoff: inserted,
    });
    notifyDone(`สร้าง ${orderNumber} แล้ว · สถานะรอตรวจสอบ`);
    void navigate({ to: '/orders/$orderId', params: { orderId: orderNumber } });
  };

  // Cancel left; Save right, shown only once all required fields are filled
  const actions = (
    <>
      <Button variant="default" component={Link} to="/orders">
        ยกเลิก
      </Button>
      {canSave && <Button onClick={save}>บันทึก Order</Button>}
    </>
  );

  return (
    <Stack>
      <PageHeader title="สร้าง Order Manual" />
      <Grid>
        <Grid.Col span={{ base: 12, md: 8 }}>
          <Stack>
            <SectionCard
              title="1. เลือกวันที่จัดส่ง *"
              actions={
                pastCutoff &&
                !inserted && (
                  <Button size="compact-xs" variant="subtle" onClick={cutoff.open}>
                    เพิ่มเข้ารอบวันนี้
                  </Button>
                )
              }
            >
              <Stack gap={6}>
                <DatePickerInput
                  aria-label="วันที่จัดส่ง"
                  leftSection={<IconCalendar size={16} />}
                  valueFormat="D MMM BBBB"
                  monthLabelFormat="MMMM BBBB"
                  yearLabelFormat="BBBB"
                  minDate={firstRound}
                  value={round}
                  onChange={(v) => v && setRound(v)}
                  maw={360}
                />
                {/* One line only: font shrinks with the card width (see orders.module.css) */}
                <div className={classes.cutoffLine}>
                  <Text
                    className={classes.cutoffText}
                    c={pastCutoff || inserted ? 'orange' : 'dimmed'}
                  >
                    {roundNote}
                  </Text>
                </div>
              </Stack>
            </SectionCard>

            <SectionCard title="2. เลือกช่องทางการขาย *">
              <Stack gap={6}>
                <Select
                  value={channel}
                  onChange={(v) =>
                    changeChannel(CHANNEL_DISPLAY_ORDER.find((c) => c === v) ?? 'line')
                  }
                  data={CHANNEL_DISPLAY_ORDER.map((c) => ({
                    value: c,
                    label: CHANNEL_LABEL_TH[c],
                  }))}
                  allowDeselect={false}
                  aria-label="ช่องทางการขาย"
                  maw={360}
                />
                <div className={classes.cutoffLine}>
                  <Text className={classes.cutoffText} c="orange">
                    ต้องเลือกช่องทางที่รับ Order ทุกครั้ง
                  </Text>
                </div>
              </Stack>
            </SectionCard>

            <SectionCard title="3. เลือกลูกค้า *">
              <Stack>
                {/* One row on mobile too: smaller buttons below the sm breakpoint */}
                <Group gap="xs" wrap="nowrap">
                  <Button
                    variant="default"
                    size={custBtnSize}
                    leftSection={<IconSearch size={14} />}
                    onClick={cust.open}
                  >
                    ค้นหา / เลือกลูกค้า
                  </Button>
                  <Button variant="default" size={custBtnSize} onClick={newCust.open}>
                    ลูกค้าใหม่
                  </Button>
                </Group>
                {customer ? (
                  <Paper withBorder p="sm" radius="md">
                    <Group justify="space-between">
                      <div>
                        <Text fw={600}>{customer.name}</Text>
                        <Text size="xs" c="dimmed">
                          {customer.phone} · ลูกค้า {CHANNEL_LABEL_TH[customer.channel]}
                        </Text>
                      </div>
                      <Button size="xs" variant="subtle" onClick={cust.open}>
                        เปลี่ยน
                      </Button>
                    </Group>
                  </Paper>
                ) : (
                  <Text c="dimmed" size="sm">
                    ยังไม่ได้เลือกลูกค้า
                  </Text>
                )}
              </Stack>
            </SectionCard>

            <SectionCard title="4. เลือกสินค้า *">
              <LineItemsEditor
                lines={lines}
                onChange={(ls) => setLines(reprice(ls, channel, group))}
                products={products}
              />
              {belowMinimum && (
                <Alert color="orange" variant="light" mt="xs">
                  ช่องทาง {CHANNEL_LABEL_TH[channel]} สั่งเต้าหู้ขั้นต่ำ {minTofu} ชิ้น
                </Alert>
              )}
              <SegmentedControl
                mt="sm"
                size="xs"
                fullWidth
                aria-label="ประเภท VAT"
                data={VAT_MODES}
                value={vatMode}
                onChange={(v) => setVatMode(toVatMode(v))}
              />
            </SectionCard>

            <SectionCard title="5. การจัดส่ง">
              <Stack>
                <Select
                  label="ขนส่ง"
                  data={db.carriers.map((c) => ({ value: c.id, label: c.fullName }))}
                  value={carrier}
                  onChange={(v) => {
                    const next = db.carriers.find((c) => c.id === v);
                    if (next) setCarrier(next.id);
                  }}
                  maw={360}
                />
                <div>
                  <Text size="sm" fw={500} mb={4}>
                    ที่อยู่จัดส่ง
                  </Text>
                  {address && shipText ? (
                    <Paper withBorder p="sm" radius="md">
                      <Group justify="space-between" wrap="nowrap" align="flex-start">
                        <div style={{ minWidth: 0 }}>
                          {shipTo !== 'shipping' && (
                            <Badge size="xs" variant="light" color="gold" mb={4}>
                              ใช้{shipToLabel(shipTo)}
                            </Badge>
                          )}
                          <Text size="sm">
                            {address.name} · {shipText}
                          </Text>
                        </div>
                        <Button
                          size="xs"
                          variant="subtle"
                          onClick={addr.open}
                          style={{ flexShrink: 0 }}
                        >
                          เปลี่ยน
                        </Button>
                      </Group>
                    </Paper>
                  ) : (
                    <Text c="dimmed" size="sm">
                      {customer ? 'ลูกค้ายังไม่มีที่อยู่จัดส่ง' : 'เลือกลูกค้าก่อน'}
                    </Text>
                  )}
                </div>
              </Stack>
            </SectionCard>

            <SectionCard title="6. การชำระเงิน">
              <Stack>
                <SegmentedControl
                  data={['โอน', 'เงินสด']}
                  value={payment}
                  onChange={setPayment}
                  w="fit-content"
                />
                {payment === 'โอน' && (
                  <FileInput
                    multiple
                    clearable
                    label="แนบสลิป (ได้หลายไฟล์)"
                    description="ไม่แนบสลิป = รอยืนยันรับเงิน · Mockup ไม่อัปโหลดไฟล์จริง"
                    placeholder="เลือกไฟล์สลิป"
                    accept="image/png,image/jpeg,application/pdf"
                    leftSection={<IconUpload size={16} />}
                    value={slips}
                    onChange={setSlips}
                  />
                )}
              </Stack>
            </SectionCard>
          </Stack>
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: 4 }}>
          {/* Summary + desktop actions stay fixed on screen while the form scrolls */}
          <Stack gap="sm" pos="sticky" top={72}>
            <Paper withBorder radius="lg" p="md">
              <Stack gap="xs">
                <Text fw={700} size="lg">
                  7. สรุป Order
                </Text>
                <SummaryRow label="วันที่จัดส่ง" value={roundText(round)} />
                <SummaryRow label="ช่องทาง" value={CHANNEL_LABEL_TH[channel]} />
                <SummaryRow label="ชื่อติดต่อ" value={customer?.name ?? '-'} />
                <SummaryRow
                  label="สินค้า"
                  value={`${lines.filter((l) => l.qty > 0).length} รายการ`}
                />
                {/* Sub-lines: each product and its quantity, indented under "สินค้า" */}
                {lines
                  .filter((l) => l.qty > 0)
                  .map((l) => (
                    <Group
                      key={l.productId}
                      justify="space-between"
                      wrap="nowrap"
                      gap="xs"
                      pl="sm"
                      mt={-4}
                    >
                      <Text size="xs" c="dimmed" truncate>
                        · {l.name}
                      </Text>
                      <Text size="xs" c="dimmed" style={{ flexShrink: 0 }}>
                        {formatNumber(l.qty)} {l.unit}
                      </Text>
                    </Group>
                  ))}
                <SummaryRow
                  label="ขนส่ง"
                  value={db.carriers.find((c) => c.id === carrier)?.fullName ?? '-'}
                />
                <SummaryRow label="ชำระเงิน" value={payment} />
                <Divider />
                <SummaryRow label="ยอดสินค้า" value={formatBaht(totals.items)} />
                {vatLabel && (
                  <SummaryRow label={vatLabel} value={formatBaht(totals.vat, { decimals: true })} />
                )}
                <Divider />
                <SummaryRow
                  label="ยอดรวม"
                  value={<b>{formatBaht(totals.total, { decimals: Boolean(vatLabel) })}</b>}
                />
              </Stack>
            </Paper>
            <Group justify="space-between" visibleFrom="md">
              {actions}
            </Group>
          </Stack>
        </Grid.Col>
      </Grid>

      {/* Mobile: actions at the bottom of the page */}
      <Group justify="space-between" hiddenFrom="md">
        {actions}
      </Group>

      <CutoffModal
        opened={cutoffOpened}
        onClose={cutoff.close}
        today={today}
        nextRound={nextRound}
        onChoose={(choice) => {
          setInserted(choice === 'today');
          setRound(choice === 'today' ? today : nextRound);
        }}
      />
      <CustomerPickerModal
        key={`pick-${custOpened}`}
        opened={custOpened}
        onClose={cust.close}
        customers={customers}
        initialId={customerId}
        onSelect={selectCustomer}
      />
      <NewCustomerModal
        key={`new-${newCustOpened}`}
        opened={newCustOpened}
        onClose={newCust.close}
        onCreated={selectCustomer}
      />
      {customer && (
        <AddressPickerModal
          key={`addr-${customer.id}-${addrOpened}`}
          opened={addrOpened}
          onClose={addr.close}
          customer={customer}
          shipping={address}
          initial={shipTo}
          onSelect={setShipTo}
        />
      )}
    </Stack>
  );
}

function SummaryRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Group justify="space-between">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Text size="sm">{value}</Text>
    </Group>
  );
}

/** Modal · เพิ่มหลังตัดรอบ */
function CutoffModal({
  opened,
  onClose,
  today,
  nextRound,
  onChoose,
}: {
  opened: boolean;
  onClose: () => void;
  today: string;
  nextRound: string;
  onChoose: (choice: 'today' | 'next') => void;
}) {
  const [choice, setChoice] = useState<'today' | 'next'>('today');
  const [reason, setReason] = useState('');
  return (
    <ConfirmModal
      opened={opened}
      onClose={onClose}
      title="เพิ่ม Order หลังตัดรอบ"
      confirmLabel="ยืนยัน"
      confirmDisabled={choice === 'today' && reason.trim() === ''}
      doneMessage={choice === 'today' ? 'เพิ่มเข้ารอบวันนี้แล้ว · แจ้งโรงงานเมื่อบันทึก Order' : 'ส่งรอบถัดไป'}
      onConfirm={() => onChoose(choice)}
    >
      <Alert color="orange" variant="light">
        รอบ {formatThaiDate(today, 'D MMM')} 12:00 ตัดรอบไปแล้ว
      </Alert>
      <Radio.Group value={choice} onChange={(v) => setChoice(v === 'next' ? 'next' : 'today')}>
        <Stack gap="xs">
          <Radio.Card value="today" p="sm" radius="md">
            <Group wrap="nowrap" align="flex-start">
              <Radio.Indicator />
              <div>
                <Text fw={600}>เพิ่มเข้ารอบวันนี้ ({formatThaiDate(today, 'D MMM')})</Text>
                <Text size="xs" c="dimmed">
                  เฉพาะหัวหน้า/Admin · ระบบแจ้งเตือนโรงงานและอัปเดตยอดผลิต
                </Text>
              </div>
            </Group>
          </Radio.Card>
          <Radio.Card value="next" p="sm" radius="md">
            <Group wrap="nowrap" align="flex-start">
              <Radio.Indicator />
              <div>
                <Text fw={600}>ส่งรอบถัดไป ({formatThaiDate(nextRound, 'D MMM')} 12:00)</Text>
                <Text size="xs" c="dimmed">
                  ไม่กระทบรอบที่ตัดแล้ว
                </Text>
              </div>
            </Group>
          </Radio.Card>
        </Stack>
      </Radio.Group>
      <Textarea
        label="เหตุผล"
        withAsterisk={choice === 'today'}
        placeholder="เช่น ลูกค้าประจำขอด่วน"
        value={reason}
        onChange={(e) => setReason(e.currentTarget.value)}
      />
      <Text size="xs" c="dimmed">
        Role &quot;หัวหน้า&quot; รอยืนยัน (Q41)
      </Text>
    </ConfirmModal>
  );
}
