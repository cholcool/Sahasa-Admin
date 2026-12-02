import { useState } from 'react';

/** Page sizes offered on every list (same as the order list) */
export const PAGE_SIZE_OPTIONS = [20, 50, 100, 200];
export const DEFAULT_PAGE_SIZE = 50;

/** Records of one page; a page past the end falls back to the last page */
export function pageSlice<T>(records: T[], page: number, pageSize: number) {
  const lastPage = Math.max(1, Math.ceil(records.length / pageSize));
  const current = Math.min(Math.max(1, page), lastPage);
  return { page: current, items: records.slice((current - 1) * pageSize, current * pageSize) };
}

/**
 * Client-side paging for a ResponsiveDataTable, with the same controls as the order list
 * (page size 20/50/100/200, "1–50 จาก 120"). Spread the result into the table props.
 * `resetKey` (e.g. the filters) sends the list back to page 1 when it changes.
 */
export function useClientPagination<T>(records: T[], resetKey = '') {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [key, setKey] = useState(resetKey);
  if (key !== resetKey) {
    setKey(resetKey);
    setPage(1);
  }
  const slice = pageSlice(records, page, pageSize);
  return {
    records: slice.items,
    totalRecords: records.length,
    recordsPerPage: pageSize,
    page: slice.page,
    onPageChange: setPage,
    recordsPerPageOptions: PAGE_SIZE_OPTIONS,
    onRecordsPerPageChange: (n: number) => {
      setPageSize(n);
      setPage(1);
    },
    recordsPerPageLabel: 'ต่อหน้า',
    paginationText: ({
      from,
      to,
      totalRecords,
    }: {
      from: number;
      to: number;
      totalRecords: number;
    }) => `${from}–${to} จาก ${totalRecords}`,
  };
}
