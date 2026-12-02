import type { OrderInput } from './actions';
import { isMarketplace } from './catalog';
import { SAUCE_ID, TOFU_ID } from './pricing';
import { linePrice } from './selectors';
import type { CarrierId, MockDb } from './types';

/** Tofu quantity per seeded order (varied so the factory cards show different totals) */
const TOFU_QTY = [20, 40, 30, 60, 50, 25, 35, 45];

/**
 * Inputs for `count` manual orders shipping on `roundDate`, spread over the regular
 * customers and the carriers. The caller creates, confirms and accepts them, so they end
 * up "ระหว่างจัดส่ง" (in transit) and wait for a tracking number.
 */
export function inTransitSeedInputs(db: MockDb, roundDate: string, count = 5): OrderInput[] {
  const customers = db.customers.filter(
    (c) => c.regular && !isMarketplace(c.channel) && c.addresses.some((a) => a.isDefault),
  );
  const carriers: CarrierId[] = db.carriers.map((c) => c.id).filter((id) => id !== 'store');
  if (customers.length === 0 || carriers.length === 0) return [];
  const product = (id: string) => db.products.find((p) => p.id === id);
  const tofu = product(TOFU_ID);
  const sauce = product(SAUCE_ID);
  if (!tofu) return [];

  return Array.from({ length: count }, (_, i) => {
    const customer = customers[i % customers.length];
    const tofuQty = TOFU_QTY[i % TOFU_QTY.length];
    const lines = [
      {
        productId: tofu.id,
        name: tofu.name,
        qty: tofuQty,
        price: linePrice(db, tofu.id, customer.channel, tofuQty, customer.priceGroup),
      },
    ];
    // Every other order also has sauce
    if (sauce && i % 2 === 1) {
      lines.push({
        productId: sauce.id,
        name: sauce.name,
        qty: 2,
        price: linePrice(db, sauce.id, customer.channel, 2, customer.priceGroup),
      });
    }
    return {
      channel: customer.channel,
      customerId: customer.id,
      billing: customer.billing,
      lines,
      carrierId: carriers[i % carriers.length],
      roundDate,
      paymentMethod: 'transfer',
      paid: true,
    };
  });
}
