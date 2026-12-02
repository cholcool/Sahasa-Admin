import { describe, expect, it } from 'vitest';
import { shippingSearchSchema, shipTabOn } from './shipping-filter';

const DAY = '2026-12-02';

describe('shipTabOn', () => {
  it('รอเลข Tracking: Order ระหว่างจัดส่งของรอบวันนั้นและรอบก่อนหน้าที่ยังค้าง', () => {
    expect(shipTabOn({ status: 'in_transit', roundDate: DAY }, DAY)).toBe('wait');
    expect(shipTabOn({ status: 'in_transit', roundDate: '2026-11-30' }, DAY)).toBe('wait');
    expect(shipTabOn({ status: 'in_transit', roundDate: '2026-12-03' }, DAY)).toBeNull();
  });

  it('จัดส่งสำเร็จ: เฉพาะที่ส่งออกในวันนั้น', () => {
    const shipped = { status: 'delivered', roundDate: '2026-12-01' } as const;
    expect(shipTabOn({ ...shipped, shippedAt: '2026-12-02T15:10:00+07:00' }, DAY)).toBe('done');
    expect(shipTabOn({ ...shipped, shippedAt: '2026-12-01T15:10:00+07:00' }, DAY)).toBeNull();
  });

  it('สถานะอื่นไม่อยู่ในหน้าจัดส่ง', () => {
    expect(shipTabOn({ status: 'confirmed', roundDate: DAY }, DAY)).toBeNull();
    expect(shipTabOn({ status: 'cancelled', roundDate: DAY }, DAY)).toBeNull();
  });
});

describe('shippingSearchSchema', () => {
  it('ค่าที่ผิดถูกทิ้ง (กลับไปใช้ค่าเริ่มต้น)', () => {
    expect(shippingSearchSchema.parse({ tab: 'done', date: DAY })).toEqual({
      tab: 'done',
      date: DAY,
    });
    expect(shippingSearchSchema.parse({ tab: 'short', date: 'x' })).toEqual({});
  });
});
