import { Checkbox, Group, Pagination, Paper, Stack, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { Link, type LinkProps } from '@tanstack/react-router';
import { DataTable, type DataTableColumn, type DataTableProps } from 'mantine-datatable';
import type { Key, ReactNode } from 'react';
import { cellValue, columnLabel, recordKey } from './responsive-table';
import classes from './ui.module.css';

/** Same breakpoint as the app shell: below it the bottom nav is shown */
export const MOBILE_QUERY = '(max-width: 48em)';

/**
 * Drop-in replacement for mantine-datatable's DataTable.
 * Desktop: the normal table. Mobile: one card per record (no sideways scrolling) —
 * the first column is the card title, columns without a title (row actions) go to the card footer.
 * Pass `renderMobileCard` to draw a page-specific compact card instead (selection still works),
 * and `cardLink` to make the whole card open a page (e.g. the order), with its buttons,
 * links and checkbox still working on their own.
 */
export function ResponsiveDataTable<T>({
  renderMobileCard,
  cardLink,
  ...props
}: DataTableProps<T> & { renderMobileCard?: MobileCardRender<T>; cardLink?: CardLink<T> }) {
  const isMobile = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false });
  if (!isMobile || !('columns' in props) || !props.columns) return <DataTable {...props} />;
  return (
    <DataTableCards
      {...props}
      columns={props.columns}
      renderMobileCard={renderMobileCard}
      cardLink={cardLink}
    />
  );
}

/** Where tapping a mobile card goes, plus a name for screen readers (e.g. "เปิด ORD-000839") */
export type CardLink<T> = (record: T) => { link: LinkProps; label: string };

/** Content of one mobile card; the card frame, accent border and selection checkbox are added around it */
export type MobileCardRender<T> = (record: T, index: number) => ReactNode;

function DataTableCards<T>(
  props: DataTableProps<T> & {
    columns: DataTableColumn<T>[];
    renderMobileCard?: MobileCardRender<T>;
    cardLink?: CardLink<T>;
  },
) {
  const {
    records = [],
    columns,
    idAccessor,
    noRecordsText,
    rowColor,
    renderMobileCard,
    cardLink,
  } = props;
  const visible = columns.filter((c) => !c.hidden);
  const [titleCol, ...rest] = visible;
  const fields = rest.filter((c) => columnLabel(c) !== '');
  const actions = rest.filter((c) => columnLabel(c) === '');

  const selection =
    'selectedRecords' in props && props.selectedRecords && props.onSelectedRecordsChange
      ? {
          selected: props.selectedRecords,
          onChange: props.onSelectedRecordsChange,
          canSelect: props.isRecordSelectable,
        }
      : null;
  const keyOf = (r: T, i: number): Key => recordKey(r, i, idAccessor);
  const isSelected = (r: T, i: number) =>
    selection?.selected.some((s, j) => keyOf(s, j) === keyOf(r, i)) ?? false;
  const toggle = (r: T, i: number) => {
    if (!selection) return;
    const key = keyOf(r, i);
    selection.onChange(
      isSelected(r, i)
        ? selection.selected.filter((s, j) => keyOf(s, j) !== key)
        : [...selection.selected, r],
    );
  };

  const render = (c: DataTableColumn<T>, r: T, i: number): ReactNode =>
    c.render ? c.render(r, i) : cellValue(r, c.accessor);

  const paging =
    'page' in props && props.page !== undefined && props.recordsPerPage && props.totalRecords
      ? props
      : null;

  return (
    <Stack gap="sm">
      {records.length === 0 && (
        <Paper withBorder radius="md" p="lg">
          <Text c="dimmed" ta="center" size="sm">
            {noRecordsText ?? 'ไม่พบข้อมูล'}
          </Text>
        </Paper>
      )}
      {records.map((r, i) => {
        const color = rowColor?.(r, i);
        const accent = typeof color === 'string' ? color : undefined;
        const selectable = selection && (selection.canSelect?.(r, i) ?? true);
        const target = cardLink?.(r);
        return (
          <Paper
            key={keyOf(r, i)}
            withBorder
            radius="md"
            p="sm"
            className={classes.recordCard}
            style={accent ? { borderLeftColor: `var(--mantine-color-${accent}-6)` } : undefined}
            data-accent={accent ? true : undefined}
            data-card-link={target ? true : undefined}
          >
            {/* Covers the whole card; buttons, links and the checkbox sit above it (ui.module.css) */}
            {target && (
              <Link {...target.link} className={classes.cardStretch} aria-label={target.label} />
            )}
            {renderMobileCard ? (
              <Group justify="space-between" wrap="nowrap" gap="xs" align="flex-start">
                <div className={classes.recordCustom}>{renderMobileCard(r, i)}</div>
                {selectable && (
                  <Checkbox
                    className={classes.recordCheckbox}
                    aria-label="เลือกรายการนี้"
                    checked={isSelected(r, i)}
                    onChange={() => toggle(r, i)}
                  />
                )}
              </Group>
            ) : (
              <Stack gap={6}>
                {titleCol && (
                  <Group justify="space-between" wrap="nowrap" gap="xs" align="flex-start">
                    <div className={classes.recordTitle}>{render(titleCol, r, i)}</div>
                    {selectable && (
                      <Checkbox
                        className={classes.recordCheckbox}
                        aria-label="เลือกรายการนี้"
                        checked={isSelected(r, i)}
                        onChange={() => toggle(r, i)}
                      />
                    )}
                  </Group>
                )}
                {fields.map((c) => (
                  <div key={String(c.accessor)} className={classes.recordField}>
                    <Text size="xs" c="dimmed" className={classes.recordLabel}>
                      {columnLabel(c)}
                    </Text>
                    <div className={classes.recordValue}>{render(c, r, i)}</div>
                  </div>
                ))}
                {actions.length > 0 && (
                  <Group justify="flex-end" gap="xs" className={classes.recordActions}>
                    {actions.map((c) => (
                      <div key={String(c.accessor)}>{render(c, r, i)}</div>
                    ))}
                  </Group>
                )}
              </Stack>
            )}
          </Paper>
        );
      })}
      {paging && paging.recordsPerPage && paging.totalRecords ? (
        <Stack gap={4} align="center">
          <Pagination
            size="sm"
            value={paging.page}
            onChange={paging.onPageChange}
            total={Math.ceil(paging.totalRecords / paging.recordsPerPage)}
          />
          {paging.paginationText && (
            <Text size="xs" c="dimmed">
              {paging.paginationText({
                from: (paging.page - 1) * paging.recordsPerPage + 1,
                to: Math.min(paging.page * paging.recordsPerPage, paging.totalRecords),
                totalRecords: paging.totalRecords,
              })}
            </Text>
          )}
        </Stack>
      ) : null}
    </Stack>
  );
}
