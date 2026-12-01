import { z } from 'zod';

/**
 * Order status. Flow decided 2026-12-01 (replaces the 6 steps of Q6):
 * every channel lands in `received` → sales sends selected orders to the factory (`confirmed`)
 * → the factory accepts them (`in_transit`) → staff enter the tracking number (`delivered`).
 * Any open order can be `cancelled`.
 * Must match `enum OrderStatus` in apps/api/prisma/schema.prisma — change both together.
 * "Partially shipped" is not a status; it is derived from shipment_items.
 */
export const ORDER_STATUSES = [
  'received', // รับออเดอร์
  'confirmed', // ยืนยันแล้ว (ส่งไปโรงงานแล้ว รอโรงงานรับ)
  'in_transit', // ระหว่างจัดส่ง (โรงงานรับแล้ว)
  'delivered', // จัดส่งสำเร็จ (กรอกเลข tracking แล้ว)
  'cancelled', // ยกเลิก
] as const;

export const orderStatusSchema = z.enum(ORDER_STATUSES);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const ORDER_STATUS_LABEL_TH: Record<OrderStatus, string> = {
  received: 'รับออเดอร์',
  confirmed: 'ยืนยันแล้ว',
  in_transit: 'ระหว่างจัดส่ง',
  delivered: 'จัดส่งสำเร็จ',
  cancelled: 'ยกเลิก',
};
