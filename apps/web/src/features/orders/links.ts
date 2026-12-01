import type { Channel, OrderListQuery } from '@sahasa/shared';
import { dayjs, todayIso } from '@/lib/dayjs';

/** Order list filter for one sales channel on one order date (defaults to today, Thai time) */
export function ordersByChannelOnDateSearch(
  channel: Channel,
  date: string = todayIso(),
): Pick<OrderListQuery, 'channel' | 'orderDateFrom' | 'orderDateTo'> {
  return { channel, orderDateFrom: date, orderDateTo: date };
}

/**
 * First and last order date (YYYY-MM-DD) of the month that contains `date`.
 * Dashboard status tiles count only this month, so they start again from 0 each new month.
 */
export function monthRange(date: string = todayIso()): { from: string; to: string } {
  const d = dayjs(date);
  return {
    from: d.startOf('month').format('YYYY-MM-DD'),
    to: d.endOf('month').format('YYYY-MM-DD'),
  };
}
