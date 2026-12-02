import { describe, expect, it } from 'vitest';
import {
  EMPTY_ADDRESS,
  EMPTY_PARTS,
  formatThaiAddress,
  isAddressComplete,
  isAddressEmpty,
  isComplete,
  optionsFor,
  pickPart,
  toEntries,
  type ThaiAddressData,
} from './thai-address';
import raw from './thai-address.json';

const data: ThaiAddressData = {
  source: 'test',
  provinces: ['กรุงเทพมหานคร', 'สงขลา'],
  districts: [
    ['พระนคร', 0],
    ['หาดใหญ่', 1],
    ['สะเดา', 1],
  ],
  subdistricts: [
    ['พระบรมมหาราชวัง', 0, '10200'],
    ['หาดใหญ่', 1, '90110'],
    ['คอหงส์', 1, '90110'],
    ['สะเดา', 2, '90120'],
  ],
};
const entries = toEntries(data);

describe('thai-address', () => {
  it('ข้อมูลจริงครบ 77 จังหวัด และทุกตำบลมีรหัสไปรษณีย์ 5 หลัก', () => {
    const all = toEntries(raw as ThaiAddressData);
    expect(new Set(all.map((e) => e.province)).size).toBe(77);
    expect(all.every((e) => /^\d{5}$/.test(e.postcode))).toBe(true);
  });

  it('เลือกจังหวัดแล้ว dropdown อำเภอเหลือเฉพาะของจังหวัดนั้น', () => {
    const parts = pickPart(entries, EMPTY_PARTS, 'province', 'สงขลา');
    expect(optionsFor(entries, parts, 'district')).toEqual(['สะเดา', 'หาดใหญ่']);
  });

  it('เลือกตำบลก่อน แล้วเติมอำเภอ จังหวัด และรหัสไปรษณีย์ให้เอง', () => {
    const parts = pickPart(entries, EMPTY_PARTS, 'subdistrict', 'คอหงส์');
    expect(parts).toEqual({
      subdistrict: 'คอหงส์',
      district: 'หาดใหญ่',
      province: 'สงขลา',
      postcode: '90110',
    });
    expect(isComplete(parts)).toBe(true);
  });

  it('พิมพ์รหัสไปรษณีย์ที่มีหลายตำบล เติมให้เฉพาะส่วนที่มีค่าเดียว', () => {
    const parts = pickPart(entries, EMPTY_PARTS, 'postcode', '90110');
    expect(parts.province).toBe('สงขลา');
    expect(parts.district).toBe('หาดใหญ่');
    expect(parts.subdistrict).toBe('');
    expect(optionsFor(entries, parts, 'subdistrict')).toEqual(['คอหงส์', 'หาดใหญ่']);
  });

  it('เปลี่ยนจังหวัดแล้วล้างอำเภอและตำบลที่ไม่ตรง', () => {
    const songkhla = pickPart(entries, EMPTY_PARTS, 'subdistrict', 'สะเดา');
    const bkk = pickPart(entries, songkhla, 'province', 'กรุงเทพมหานคร');
    expect(bkk.district).toBe('พระนคร');
    expect(bkk.subdistrict).toBe('พระบรมมหาราชวัง');
    expect(bkk.postcode).toBe('10200');
  });

  it('รวมเป็นที่อยู่บรรทัดเดียว กทม. ใช้ แขวง/เขต', () => {
    const bkk = pickPart(entries, EMPTY_PARTS, 'subdistrict', 'พระบรมมหาราชวัง');
    expect(formatThaiAddress('1 ถ.หน้าพระลาน', bkk)).toBe(
      '1 ถ.หน้าพระลาน แขวงพระบรมมหาราชวัง เขตพระนคร กรุงเทพมหานคร 10200',
    );
    const hy = pickPart(entries, EMPTY_PARTS, 'subdistrict', 'คอหงส์');
    expect(formatThaiAddress('9/9 ซ.1', hy)).toBe('9/9 ซ.1 ตำบลคอหงส์ อำเภอหาดใหญ่ จังหวัดสงขลา 90110');
  });

  it('ที่อยู่ไม่บังคับ: ว่างทั้งหมดผ่าน กรอกครึ่งเดียวไม่ครบ', () => {
    expect(isAddressEmpty(EMPTY_ADDRESS)).toBe(true);
    const lineOnly = { ...EMPTY_ADDRESS, line: '9/9' };
    expect(isAddressEmpty(lineOnly)).toBe(false);
    expect(isAddressComplete(lineOnly)).toBe(false);
    const full = { line: '9/9', parts: pickPart(entries, EMPTY_PARTS, 'subdistrict', 'คอหงส์') };
    expect(isAddressComplete(full)).toBe(true);
  });
});
