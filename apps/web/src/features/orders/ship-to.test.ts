import { describe, expect, it } from 'vitest';
import { shipToText } from './ship-to';

const shipping = { text: '112/65 ถ.ลาดพร้าว' };

describe('shipToText', () => {
  it('ค่าเริ่มต้นใช้ที่อยู่จัดส่ง', () => {
    expect(shipToText('shipping', {}, shipping)).toBe('112/65 ถ.ลาดพร้าว');
  });

  it('เลือกที่อยู่จัดส่งเอกสารหรือหมายเหตุได้', () => {
    const customer = { documentAddress: 'ตู้ ปณ. 100', note: 'ส่งที่ 45/2' };
    expect(shipToText('document', customer, shipping)).toBe('ตู้ ปณ. 100');
    expect(shipToText('note', customer, shipping)).toBe('ส่งที่ 45/2');
  });

  it('ลูกค้าไม่มีข้อมูลช่องนั้น (หรือเป็นช่องว่าง) ได้ undefined', () => {
    expect(shipToText('document', {}, shipping)).toBeUndefined();
    expect(shipToText('note', { note: '  ' }, shipping)).toBeUndefined();
    expect(shipToText('shipping', {}, undefined)).toBeUndefined();
  });
});
