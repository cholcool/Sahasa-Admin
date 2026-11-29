import type { DataTableColumn } from 'mantine-datatable';
import type { Key, ReactNode } from 'react';

// Helpers for showing table rows as cards on mobile (ResponsiveDataTable, ResponsiveTable)

/** Card label of a column: its title when it is plain text, '' for action columns without a title */
export function columnLabel<T>(column: Pick<DataTableColumn<T>, 'title' | 'accessor'>): string {
  if (column.title === undefined) return humanize(String(column.accessor));
  return typeof column.title === 'string' || typeof column.title === 'number'
    ? String(column.title)
    : '';
}

/** "orderNumber" → "Order Number" (mantine-datatable's default header text) */
export function humanize(accessor: string): string {
  const last = accessor.split('.').at(-1) ?? accessor;
  const words = last.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Value at a dotted accessor path, e.g. "customer.name" */
export function cellValue(record: unknown, accessor: PropertyKey): ReactNode {
  let value: unknown = record;
  for (const part of String(accessor).split('.')) {
    if (value === null || typeof value !== 'object') return null;
    value = Reflect.get(value, part);
  }
  if (value === null || value === undefined) return null;
  if (typeof value === 'string' || typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 'ใช่' : 'ไม่ใช่';
  return null;
}

/** Stable React key for a record, using the table's idAccessor (default "id") */
export function recordKey<T>(
  record: T,
  index: number,
  idAccessor?: keyof T | string | ((record: T) => Key),
): Key {
  if (typeof idAccessor === 'function') return idAccessor(record);
  const value = cellValue(record, idAccessor ?? 'id');
  return typeof value === 'string' || typeof value === 'number' ? value : index;
}
