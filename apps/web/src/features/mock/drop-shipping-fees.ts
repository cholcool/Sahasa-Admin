import { orderTotals } from '@/features/orders/order-math';
import type { MockDb } from './types';

/**
 * Data saved before shipping fees were removed from the system (2026-12-03) still has
 * `shippingFee` in each order total, shipping rules, and a shipping line in payouts.
 * This takes the fee out so totals match what the pages now calculate (items + VAT only).
 * Returns the same object when there is nothing to change.
 */
export function dropShippingFees(db: MockDb): MockDb {
  const legacy = db as MockDb & { shippingRules?: unknown };
  const hasFee = db.orders.some((o) => 'shippingFee' in o || 'noShippingFee' in o);
  const hasPayoutShipping = db.settlements.some((s) => 'shipping' in s);
  if (!hasFee && !hasPayoutShipping && !('shippingRules' in legacy)) return db;

  const orders = db.orders.map((o) => {
    if (!('shippingFee' in o) && !('noShippingFee' in o)) return o;
    const {
      shippingFee: _fee,
      noShippingFee: _no,
      ...rest
    } = o as typeof o & {
      shippingFee?: number;
      noShippingFee?: boolean;
    };
    return { ...rest, total: orderTotals(rest.lines, rest.vatMode).total };
  });
  const totalOf = new Map(orders.map((o) => [o.orderNumber, o.total]));
  // Invoices/receipts copied the order total; payout amount was the order total and the
  // platform's shipping deduction offset the fee, so `received` stays the same
  const documents = db.documents.map((d) => {
    const total = totalOf.get(d.orderNumber);
    return total === undefined ? d : { ...d, total };
  });
  const settlements = db.settlements.map((s) => {
    const { shipping: _shipping, ...rest } = s as typeof s & { shipping?: number };
    return { ...rest, amount: totalOf.get(s.orderNumber) ?? rest.amount };
  });
  const { shippingRules: _rules, ...restDb } = legacy;
  return { ...restDb, orders, documents, settlements };
}
