import type { Billing, VatMode } from '@/features/mock/types';

/** Order VAT options in display order; the first (No Vat) is the default (orders.vat_mode) */
export const VAT_MODES: { value: VatMode; label: string }[] = [
  { value: 'none', label: 'No Vat' },
  { value: 'included', label: 'Include Vat' },
  { value: 'excluded', label: 'Exclude Vat' },
];

export function toVatMode(value: string): VatMode {
  return VAT_MODES.find((m) => m.value === value)?.value ?? 'none';
}

/** Summary-row label for the VAT amount, or null when there is no VAT */
export function vatRowLabel(mode: VatMode): string | null {
  if (mode === 'included') return 'VAT 7% (รวมในราคาแล้ว)';
  if (mode === 'excluded') return 'VAT 7%';
  return null;
}

/** Bill type that follows the VAT option: any VAT option issues a VAT bill */
export function billingOf(mode: VatMode): Billing {
  return mode === 'none' ? 'NOVAT' : 'VAT';
}
