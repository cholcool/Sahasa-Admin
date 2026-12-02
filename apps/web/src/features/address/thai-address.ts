/**
 * Thai address lookup (province → district → sub-district → postcode).
 * Data: thai-address.json, converted from github.com/kongvut/thai-province-data (MIT).
 * It is ~300 KB, so it is loaded only when an address form opens (loadThaiAddress).
 */

export interface ThaiAddressData {
  source: string;
  provinces: string[];
  /** [name, province index] */
  districts: [string, number][];
  /** [name, district index, postcode] */
  subdistricts: [string, number, string][];
}

/** One sub-district with its parents: the unit every dropdown filters on */
export interface AddressEntry {
  subdistrict: string;
  district: string;
  province: string;
  postcode: string;
}

/** What the user picked; empty string = not picked yet */
export interface AddressParts {
  subdistrict: string;
  district: string;
  province: string;
  postcode: string;
}

export type AddressField = keyof AddressParts;

export const EMPTY_PARTS: AddressParts = {
  subdistrict: '',
  district: '',
  province: '',
  postcode: '',
};

export function toEntries(data: ThaiAddressData): AddressEntry[] {
  return data.subdistricts.map(([subdistrict, d, postcode]) => {
    const [district, p] = data.districts[d];
    return { subdistrict, district, province: data.provinces[p], postcode };
  });
}

let loading: Promise<AddressEntry[]> | null = null;

export function loadThaiAddress(): Promise<AddressEntry[]> {
  loading ??= import('./thai-address.json').then((m) => toEntries(m.default as ThaiAddressData));
  return loading;
}

const FIELDS: AddressField[] = ['province', 'district', 'subdistrict', 'postcode'];

/** Entries that match every picked part except `ignore` */
function matching(entries: AddressEntry[], parts: AddressParts, ignore?: AddressField) {
  return entries.filter((e) => FIELDS.every((f) => f === ignore || !parts[f] || e[f] === parts[f]));
}

/**
 * Choices for one dropdown, narrowed by what is picked in the others
 * (e.g. pick a postcode first and the province list shrinks to that postcode).
 */
export function optionsFor(
  entries: AddressEntry[],
  parts: AddressParts,
  field: AddressField,
): string[] {
  const values = new Set(matching(entries, parts, field).map((e) => e[field]));
  return [...values].toSorted((a, b) => a.localeCompare(b, 'th'));
}

/**
 * Set one part and keep the rest consistent: parts that no longer fit are cleared,
 * and any part that now has a single possible value is filled in.
 */
export function pickPart(
  entries: AddressEntry[],
  parts: AddressParts,
  field: AddressField,
  value: string,
): AddressParts {
  let next: AddressParts = { ...parts, [field]: value };
  if (!value) {
    // Clearing a parent also clears what was chosen under it
    for (const f of FIELDS.slice(FIELDS.indexOf(field) + 1)) next[f] = '';
    return next;
  }
  // Drop other parts that conflict with the new value
  for (const f of FIELDS) {
    if (
      f !== field &&
      next[f] &&
      matching(entries, { ...EMPTY_PARTS, [field]: value, [f]: next[f] }).length === 0
    ) {
      next = { ...next, [f]: '' };
    }
  }
  const left = matching(entries, next);
  for (const f of FIELDS) {
    const values = new Set(left.map((e) => e[f]));
    if (!next[f] && values.size === 1) next = { ...next, [f]: [...values][0] };
  }
  return next;
}

export function isComplete(parts: AddressParts): boolean {
  return FIELDS.every((f) => parts[f] !== '');
}

/** What an address form holds: free text for house/road plus the picked parts */
export interface ThaiAddressValue {
  /** House number, building, soi, road: the only free-text part */
  line: string;
  parts: AddressParts;
}

export const EMPTY_ADDRESS: ThaiAddressValue = { line: '', parts: EMPTY_PARTS };

export function isAddressEmpty(value: ThaiAddressValue): boolean {
  return value.line.trim() === '' && FIELDS.every((f) => value.parts[f] === '');
}

/** Filled in enough to save: house/road text and every dropdown */
export function isAddressComplete(value: ThaiAddressValue): boolean {
  return value.line.trim() !== '' && isComplete(value.parts);
}

const BANGKOK = 'กรุงเทพมหานคร';

/** One-line address in Thai postal style (Bangkok uses แขวง/เขต) */
export function formatThaiAddress(line: string, parts: AddressParts): string {
  const bkk = parts.province === BANGKOK;
  return [
    line.trim(),
    parts.subdistrict && `${bkk ? 'แขวง' : 'ตำบล'}${parts.subdistrict}`,
    parts.district && `${bkk ? 'เขต' : 'อำเภอ'}${parts.district}`,
    parts.province && (bkk ? parts.province : `จังหวัด${parts.province}`),
    parts.postcode,
  ]
    .filter(Boolean)
    .join(' ');
}
