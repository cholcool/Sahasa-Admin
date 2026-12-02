/**
 * Order totals for the create/edit forms.
 * Works in satang (integer) to avoid floating point errors; the API remains the source of truth.
 */
export interface LineInput {
  qty: number;
  /** Unit price in baht */
  price: number;
}

const toSatang = (baht: number) => Math.round(baht * 100);

export function lineTotal(line: LineInput): number {
  return (toSatang(line.price) * Math.max(0, Math.trunc(line.qty))) / 100;
}

export const VAT_RATE_PERCENT = 7;

/** How VAT applies to the item prices (same values as orders.vat_mode) */
export type OrderVatMode = 'none' | 'included' | 'excluded';

/**
 * Items, VAT and grand total (no shipping fee is charged). VAT is on the items:
 * - none: no VAT
 * - included: item prices already contain 7% VAT (shown split out, total unchanged)
 * - excluded: 7% VAT is added on top of the item prices
 */
export function orderTotals(lines: LineInput[], vatMode: OrderVatMode = 'none') {
  const itemsSatang = lines.reduce((sum, l) => sum + toSatang(lineTotal(l)), 0);
  const vatSatang =
    vatMode === 'included'
      ? itemsSatang - Math.round((itemsSatang * 100) / (100 + VAT_RATE_PERCENT))
      : vatMode === 'excluded'
        ? Math.round((itemsSatang * VAT_RATE_PERCENT) / 100)
        : 0;
  const addedVat = vatMode === 'excluded' ? vatSatang : 0;
  return {
    items: itemsSatang / 100,
    /** Item amount without VAT */
    itemsBeforeVat: (vatMode === 'included' ? itemsSatang - vatSatang : itemsSatang) / 100,
    vat: vatSatang / 100,
    total: (itemsSatang + addedVat) / 100,
  };
}
