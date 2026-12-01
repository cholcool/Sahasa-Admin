import type { MockAddress, MockCustomer } from '@/features/mock/types';

/** Which of the customer's saved texts an order ships to (create order › ที่อยู่จัดส่ง › เปลี่ยน) */
export const SHIP_TO_SOURCES = ['shipping', 'document', 'note'] as const;
export type ShipToSource = (typeof SHIP_TO_SOURCES)[number];

const SHIP_TO_LABEL: Record<ShipToSource, string> = {
  shipping: 'ที่อยู่จัดส่ง',
  document: 'ที่อยู่จัดส่งเอกสาร',
  note: 'หมายเหตุ',
};

export function shipToLabel(source: ShipToSource): string {
  return SHIP_TO_LABEL[source];
}

/** Text to ship to for the chosen source; undefined when the customer has nothing saved there */
export function shipToText(
  source: ShipToSource,
  customer: Pick<MockCustomer, 'documentAddress' | 'note'>,
  shipping: Pick<MockAddress, 'text'> | undefined,
): string | undefined {
  const text =
    source === 'document'
      ? customer.documentAddress
      : source === 'note'
        ? customer.note
        : shipping?.text;
  return text?.trim() ? text : undefined;
}
