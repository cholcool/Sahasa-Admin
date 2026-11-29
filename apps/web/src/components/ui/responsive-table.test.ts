import { describe, expect, it } from 'vitest';
import { cellValue, columnLabel, humanize, recordKey } from './responsive-table';

describe('responsive-table helpers', () => {
  it('ใช้ title เป็นป้ายกำกับ และคอลัมน์ปุ่มที่ไม่มีข้อความได้ป้ายว่าง', () => {
    expect(columnLabel({ accessor: 'total', title: 'ยอดรวม' })).toBe('ยอดรวม');
    expect(columnLabel({ accessor: 'actions', title: '' })).toBe('');
    expect(columnLabel({ accessor: 'orderNumber' })).toBe('Order Number');
  });

  it('humanize แปลงชื่อ accessor แบบ camelCase / snake_case / path', () => {
    expect(humanize('customer.fullName')).toBe('Full Name');
    expect(humanize('platform_order_no')).toBe('Platform order no');
  });

  it('cellValue อ่านค่าตาม path และคืน null เมื่อไม่มีค่า', () => {
    const record = { id: 7, customer: { name: 'มาลี' }, paid: true, missing: null };
    expect(cellValue(record, 'customer.name')).toBe('มาลี');
    expect(cellValue(record, 'paid')).toBe('ใช่');
    expect(cellValue(record, 'missing')).toBeNull();
    expect(cellValue(record, 'customer.phone.mobile')).toBeNull();
  });

  it('recordKey ใช้ idAccessor ก่อน แล้วค่อยใช้ id หรือลำดับ', () => {
    const record = { id: 7, orderNumber: 'ORD-1' };
    expect(recordKey(record, 0, 'orderNumber')).toBe('ORD-1');
    expect(recordKey(record, 0, (r) => `k-${r.id}`)).toBe('k-7');
    expect(recordKey(record, 3)).toBe(7);
    expect(recordKey({ name: 'x' }, 3)).toBe(3);
  });
});
