import { Group, Text } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar } from '@tabler/icons-react';
import { formatThaiDate, todayIso } from '@/lib/dayjs';

/**
 * "สถานะ Order วันนี้ (2 ธ.ค. 2569)" with the page's only day picker on the right.
 * The picked day drives every card on the page.
 */
export function DashboardDayHeader({
  day,
  onChange,
  label = 'สถานะ Order',
}: {
  day: string;
  onChange: (day: string | null) => void;
  /** Text before the day, e.g. "การจัดส่ง" */
  label?: string;
}) {
  const today = todayIso();
  return (
    // One line on phones too: smaller text that truncates, picker never shrinks
    <Group justify="space-between" gap="xs" wrap="nowrap">
      <Text fz={{ base: 'xs', sm: 'sm' }} fw={600} truncate miw={0}>
        {label} {day === today ? 'วันนี้ ' : ''}({formatThaiDate(day, 'D MMM BBBB')})
      </Text>
      <DatePickerInput
        size="xs"
        w={{ base: 128, sm: 150 }}
        style={{ flexShrink: 0 }}
        aria-label="เลือกวัน"
        leftSection={<IconCalendar size={14} />}
        valueFormat="D MMM BBBB"
        monthLabelFormat="MMMM BBBB"
        yearLabelFormat="BBBB"
        decadeLabelFormat="BBBB"
        value={day}
        onChange={onChange}
      />
    </Group>
  );
}
