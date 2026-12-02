import {
  Badge,
  Group,
  Radio,
  ScrollArea,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
  SimpleGrid,
} from '@mantine/core';
import { useState } from 'react';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { SearchInput } from '@/components/ui/SearchInput';
import { createCustomer } from '@/features/mock/actions';
import { ThaiAddressFields } from '@/features/address/components/ThaiAddressFields';
import {
  EMPTY_ADDRESS,
  formatThaiAddress,
  isAddressComplete,
  isAddressEmpty,
} from '@/features/address/thai-address';
import type { MockAddress, MockCustomer } from '@/features/mock/types';
import { CHANNEL_LABEL_TH, MANUAL_CHANNELS } from '@/features/orders/labels';
import {
  SHIP_TO_SOURCES,
  shipToLabel,
  shipToText,
  type ShipToSource,
} from '@/features/orders/ship-to';

interface ModalProps {
  opened: boolean;
  onClose: () => void;
}

/** Modal · เลือกลูกค้า */
export function CustomerPickerModal({
  opened,
  onClose,
  customers,
  initialId,
  onSelect,
}: ModalProps & {
  customers: MockCustomer[];
  initialId?: string;
  onSelect: (id: string) => void;
}) {
  const [value, setValue] = useState(initialId ?? '');
  const [q, setQ] = useState('');
  const query = q.trim().replace(/-/g, '').toLowerCase();
  const found = customers.filter(
    (c) =>
      !query || c.name.toLowerCase().includes(query) || c.phone.replace(/-/g, '').includes(query),
  );
  const picked = customers.find((c) => c.id === value);
  return (
    <ConfirmModal
      opened={opened}
      onClose={onClose}
      title="เลือกลูกค้า"
      confirmLabel="เลือกลูกค้านี้"
      confirmDisabled={!picked}
      doneMessage={picked ? `เลือก ${picked.name} แล้ว` : undefined}
      onConfirm={() => picked && onSelect(picked.id)}
    >
      <SearchInput
        placeholder="ค้นหาเบอร์โทรหรือชื่อ"
        data-autofocus
        value={q}
        onSearch={setQ}
        delay={150}
      />
      <Text size="sm" c="dimmed">
        พบ {found.length} รายการ
      </Text>
      <ScrollArea.Autosize mah={360}>
        <Radio.Group value={value} onChange={setValue}>
          <Stack gap="xs">
            {found.slice(0, 50).map((c) => (
              <Radio.Card key={c.id} value={c.id} p="sm" radius="md">
                <Group wrap="nowrap" align="flex-start">
                  <Radio.Indicator />
                  <div>
                    <Group gap={6}>
                      <Text fw={600}>{c.name}</Text>
                      <Badge size="xs" variant="light" color="gray">
                        {CHANNEL_LABEL_TH[c.channel]}
                      </Badge>
                    </Group>
                    <Text size="xs" c="dimmed">
                      {c.phone} · ที่อยู่ {c.addresses.length} แห่ง · {c.billing}
                    </Text>
                  </div>
                </Group>
              </Radio.Card>
            ))}
          </Stack>
        </Radio.Group>
      </ScrollArea.Autosize>
    </ConfirmModal>
  );
}

/** Modal · ลูกค้าใหม่ */
export function NewCustomerModal({
  opened,
  onClose,
  onCreated,
}: ModalProps & { onCreated: (id: string) => void }) {
  const [form, setForm] = useState({
    name: '',
    channel: 'line' as (typeof MANUAL_CHANNELS)[number],
    phone: '',
    recipient: '',
    recipientPhone: '',
    taxId: '',
    note: '',
  });
  const [address, setAddress] = useState(EMPTY_ADDRESS);
  // Optional: either left empty (use the shipping address) or filled in completely
  const [documentAddress, setDocumentAddress] = useState(EMPTY_ADDRESS);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const valid =
    [form.name, form.recipient, form.recipientPhone, form.phone].every((v) => v.trim() !== '') &&
    isAddressComplete(address) &&
    (isAddressEmpty(documentAddress) || isAddressComplete(documentAddress));

  return (
    <ConfirmModal
      opened={opened}
      onClose={onClose}
      title="สร้างลูกค้าใหม่"
      confirmLabel="บันทึกและเลือกลูกค้า"
      doneMessage="สร้างลูกค้าใหม่แล้ว"
      confirmDisabled={!valid}
      onConfirm={() => {
        const id = createCustomer({
          name: form.name.trim(),
          channel: form.channel,
          phone: form.phone.trim(),
          // Bill type is no longer asked when creating a customer; new customers start as NOVAT
          billing: 'NOVAT',
          taxId: form.taxId.trim() || undefined,
          documentAddress: isAddressEmpty(documentAddress)
            ? undefined
            : formatThaiAddress(documentAddress.line, documentAddress.parts),
          note: form.note.trim() || undefined,
          address: {
            name: form.recipient.trim(),
            phone: form.recipientPhone.trim(),
            text: formatThaiAddress(address.line, address.parts),
          },
        });
        onCreated(id);
      }}
    >
      {/* Compact: two columns on wider screens (reading order stays left→right), addresses full width */}
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm" verticalSpacing="xs">
        <TextInput
          label="ชื่อติดต่อ"
          withAsterisk
          placeholder="เช่น ร้านเจ๊หมวย"
          value={form.name}
          onChange={(e) => set({ name: e.currentTarget.value })}
        />
        <TextInput
          label="ชื่อผู้รับ"
          withAsterisk
          value={form.recipient}
          onChange={(e) => set({ recipient: e.currentTarget.value })}
        />
        <TextInput
          label="เบอร์ผู้รับ"
          withAsterisk
          placeholder="08x-xxx-xxxx"
          value={form.recipientPhone}
          onChange={(e) => set({ recipientPhone: e.currentTarget.value })}
        />
        <Select
          label="ช่องทางหลัก"
          withAsterisk
          allowDeselect={false}
          data={MANUAL_CHANNELS.map((c) => ({ value: c, label: CHANNEL_LABEL_TH[c] }))}
          value={form.channel}
          onChange={(v) => set({ channel: MANUAL_CHANNELS.find((c) => c === v) ?? 'line' })}
        />
        <TextInput
          label="เบอร์โทร"
          withAsterisk
          placeholder="08x-xxx-xxxx"
          value={form.phone}
          onChange={(e) => set({ phone: e.currentTarget.value })}
          style={{ gridColumn: '1 / -1' }}
        />
        <div style={{ gridColumn: '1 / -1' }}>
          <ThaiAddressFields label="ที่อยู่จัดส่ง" required value={address} onChange={setAddress} />
        </div>
        <TextInput
          label="เลขประจำตัวผู้เสียภาษี"
          placeholder="13 หลัก"
          value={form.taxId}
          onChange={(e) => set({ taxId: e.currentTarget.value })}
          style={{ gridColumn: '1 / -1' }}
        />
        <div style={{ gridColumn: '1 / -1' }}>
          <ThaiAddressFields
            label="ที่อยู่จัดส่งเอกสาร"
            description="ถ้าว่างใช้ที่อยู่จัดส่ง"
            value={documentAddress}
            onChange={setDocumentAddress}
          />
        </div>
        <Textarea
          label="หมายเหตุ"
          autosize
          minRows={1}
          maxRows={3}
          value={form.note}
          onChange={(e) => set({ note: e.currentTarget.value })}
          style={{ gridColumn: '1 / -1' }}
        />
      </SimpleGrid>
    </ConfirmModal>
  );
}

/** Modal · ที่อยู่จัดส่ง: pick shipping address, document address or note for this order */
export function AddressPickerModal({
  opened,
  onClose,
  customer,
  shipping,
  initial,
  onSelect,
}: ModalProps & {
  customer: MockCustomer;
  /** The customer's default shipping address */
  shipping: MockAddress | undefined;
  initial: ShipToSource;
  onSelect: (source: ShipToSource) => void;
}) {
  const [value, setValue] = useState<ShipToSource>(initial);
  return (
    <ConfirmModal
      opened={opened}
      onClose={onClose}
      title={`ที่อยู่จัดส่ง · ${customer.name}`}
      confirmLabel="ใช้ที่อยู่นี้"
      doneMessage="เปลี่ยนที่อยู่จัดส่งแล้ว"
      onConfirm={() => onSelect(value)}
    >
      <Radio.Group
        value={value}
        onChange={(v) => setValue(SHIP_TO_SOURCES.find((s) => s === v) ?? 'shipping')}
      >
        <Stack gap="xs">
          {SHIP_TO_SOURCES.map((source) => {
            const text = shipToText(source, customer, shipping);
            return (
              <Radio.Card key={source} value={source} p="sm" radius="md" disabled={!text}>
                <Group wrap="nowrap" align="flex-start">
                  <Radio.Indicator disabled={!text} />
                  <div>
                    <Group gap={6}>
                      <Text fw={600} size="sm">
                        {shipToLabel(source)}
                      </Text>
                      {source === 'shipping' && (
                        <Badge size="xs" variant="light">
                          ค่าเริ่มต้น
                        </Badge>
                      )}
                    </Group>
                    <Text size="xs" c="dimmed">
                      {text ?? 'ไม่มีข้อมูล'}
                    </Text>
                  </div>
                </Group>
              </Radio.Card>
            );
          })}
        </Stack>
      </Radio.Group>
    </ConfirmModal>
  );
}
