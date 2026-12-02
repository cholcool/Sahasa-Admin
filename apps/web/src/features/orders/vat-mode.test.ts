import { describe, expect, it } from 'vitest';
import { billingOf, toVatMode, VAT_MODES, vatRowLabel } from './vat-mode';

describe('vat-mode', () => {
  it('มี 3 ตัวเลือกเรียง No Vat, Include Vat, Exclude Vat', () => {
    expect(VAT_MODES.map((m) => m.label)).toEqual(['No Vat', 'Include Vat', 'Exclude Vat']);
  });

  it('NOVAT ออกบิล NOVAT ส่วนแบบมี VAT ออกบิล VAT', () => {
    expect(billingOf('none')).toBe('NOVAT');
    expect(billingOf('excluded')).toBe('VAT');
    expect(billingOf('included')).toBe('VAT');
  });

  it('แถว VAT ในสรุป: No Vat ไม่แสดง', () => {
    expect(vatRowLabel('none')).toBeNull();
    expect(vatRowLabel('included')).toBe('VAT 7% (รวมในราคาแล้ว)');
    expect(vatRowLabel('excluded')).toBe('VAT 7%');
  });

  it('ค่าที่ไม่รู้จักถือเป็น NOVAT', () => {
    expect(toVatMode('included')).toBe('included');
    expect(toVatMode('xxx')).toBe('none');
  });
});
