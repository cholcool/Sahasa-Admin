import { Table, type TableProps } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { useLayoutEffect, useRef } from 'react';
import { MOBILE_QUERY } from './ResponsiveDataTable';
import classes from './ui.module.css';

/**
 * Mantine Table that turns into cards on mobile instead of scrolling sideways.
 * Each body/footer cell gets its column header as a label (data-label), so pages keep writing
 * ordinary <Table.Thead>/<Table.Tbody> markup. `minWidth` is only used on desktop.
 */
export function ResponsiveTable({
  minWidth,
  className,
  children,
  ...props
}: TableProps & { minWidth?: number }) {
  const isMobile = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false });
  const ref = useRef<HTMLTableElement>(null);

  // Runs after every render so rows added later also get their labels
  useLayoutEffect(() => {
    if (isMobile && ref.current) labelCells(ref.current);
  });

  if (isMobile) {
    return (
      <Table
        ref={ref}
        {...props}
        className={[classes.stackTable, className].filter(Boolean).join(' ')}
      >
        {children}
      </Table>
    );
  }
  const table = (
    <Table {...props} className={className}>
      {children}
    </Table>
  );
  return minWidth ? (
    <Table.ScrollContainer minWidth={minWidth}>{table}</Table.ScrollContainer>
  ) : (
    table
  );
}

/** Copy each column's header text onto the body and footer cells under it */
export function labelCells(table: HTMLTableElement) {
  const headerRow = table.tHead?.rows[table.tHead.rows.length - 1];
  const headers: string[] = [];
  for (const th of headerRow?.cells ?? []) {
    const text = th.textContent?.trim() ?? '';
    for (let i = 0; i < th.colSpan; i++) headers.push(i === 0 ? text : '');
  }
  const rows = [
    ...[...table.tBodies].flatMap((b) => [...b.rows]),
    ...(table.tFoot ? [...table.tFoot.rows] : []),
  ];
  for (const row of rows) {
    let col = 0;
    [...row.cells].forEach((cell, i) => {
      cell.dataset.label = cell.colSpan > 1 ? '' : (headers[col] ?? '');
      if (i === 0 && row.cells.length > 1) cell.dataset.first = '';
      else delete cell.dataset.first;
      col += cell.colSpan;
    });
  }
}
