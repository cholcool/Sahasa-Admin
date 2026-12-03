import type { MockOrder, MockProduct, ProductKind } from '@/features/mock/types';

/**
 * Packing list: one order is packed as one set, described by how many tofu pieces
 * and sauce sets it holds (e.g. "เต้าหู้ 10 ชิ้น · น้ำจิ้ม 6 ชุด").
 * Above these limits the levels are grouped as "more than" (>100 ชิ้น, >10 ชุด).
 */
export const PACK_MAX = { tofu: 100, sauce: 10 } as const satisfies Record<ProductKind, number>;

/** Quantity of one product kind in a pack, or 'over' when above PACK_MAX */
export type PackLevel = number | 'over';

export interface PackSpec {
  tofu: PackLevel;
  sauce: PackLevel;
}

export interface PackRow extends PackSpec {
  /** Orders (sets) packed this way */
  count: number;
}

type PackOrder = Pick<MockOrder, 'lines'>;
type KindProducts = Pick<MockProduct, 'id' | 'kind'>[];

export function packLevel(qty: number, max: number): PackLevel {
  return qty > max ? 'over' : qty;
}

/** Tofu pieces and sauce sets of one order, grouped into pack levels */
export function orderPack(order: PackOrder, products: KindProducts): PackSpec {
  const qty: Record<ProductKind, number> = { tofu: 0, sauce: 0 };
  for (const l of order.lines) {
    const kind = products.find((p) => p.id === l.productId)?.kind;
    if (kind) qty[kind] += l.qty;
  }
  return { tofu: packLevel(qty.tofu, PACK_MAX.tofu), sauce: packLevel(qty.sauce, PACK_MAX.sauce) };
}

/** Whether the order is packed as `spec`; a level left out matches any quantity */
export function matchesPack(
  order: PackOrder,
  spec: Partial<PackSpec>,
  products: KindProducts,
): boolean {
  if (spec.tofu === undefined && spec.sauce === undefined) return true;
  const pack = orderPack(order, products);
  return (
    (spec.tofu === undefined || pack.tofu === spec.tofu) &&
    (spec.sauce === undefined || pack.sauce === spec.sauce)
  );
}

/** Sort key: numbers ascending, 'over' last */
const levelRank = (l: PackLevel) => (l === 'over' ? Number.POSITIVE_INFINITY : l);

/**
 * Sets per pack for the given orders, only packs that occur, ordered like the
 * packing list sheet (tofu ascending, then sauce ascending).
 */
export function packingList(orders: PackOrder[], products: KindProducts): PackRow[] {
  const rows = new Map<string, PackRow>();
  for (const o of orders) {
    const pack = orderPack(o, products);
    const key = `${pack.tofu}|${pack.sauce}`;
    const row = rows.get(key);
    if (row) row.count += 1;
    else rows.set(key, { ...pack, count: 1 });
  }
  return [...rows.values()].toSorted(
    (a, b) => levelRank(a.tofu) - levelRank(b.tofu) || levelRank(a.sauce) - levelRank(b.sauce),
  );
}

/** "10" or ">100" for one level */
export function packLevelText(level: PackLevel, kind: ProductKind): string {
  return level === 'over' ? `>${PACK_MAX[kind]}` : String(level);
}

const PACK_KINDS: ProductKind[] = ['tofu', 'sauce'];

/**
 * "เต้าหู้ 10 ชิ้น · น้ำจิ้ม 6 ชุด". Levels left out or zero are skipped,
 * so a pack without sauce reads "เต้าหู้ 10 ชิ้น".
 */
export function packText(
  spec: Partial<PackSpec>,
  products: Pick<MockProduct, 'kind' | 'shortName' | 'unit'>[],
): string {
  const parts = PACK_KINDS.flatMap((kind) => {
    const level = spec[kind];
    if (level === undefined || level === 0) return [];
    const p = products.find((x) => x.kind === kind);
    return [`${p?.shortName ?? kind} ${packLevelText(level, kind)} ${p?.unit ?? ''}`.trim()];
  });
  return parts.length > 0 ? parts.join(' · ') : 'ไม่มีสินค้า';
}
