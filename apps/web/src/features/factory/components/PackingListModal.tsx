import { Button, Group, Modal, Paper, Stack, Text } from '@mantine/core';
import { IconChevronRight } from '@tabler/icons-react';
import { Link } from '@tanstack/react-router';
import { packingList, packText } from '@/features/factory/packing-list';
import { roundQueueOrders } from '@/features/factory/round-summary';
import type { CarrierId, MockOrder, MockProduct } from '@/features/mock/types';
import { formatThaiDate } from '@/lib/dayjs';
import { formatNumber } from '@/lib/format';
import classes from '@/components/ui/ui.module.css';

export interface PackingListTarget {
  carrierId: CarrierId;
  name: string;
}

/**
 * Modal · Packing list of one carrier's queue for a ship round: sets per pack
 * (tofu pieces × sauce sets), only packs that occur. Each row opens the factory
 * queue filtered to that round, carrier and pack.
 */
export function PackingListModal({
  target,
  round,
  orders,
  products,
  onClose,
}: {
  target: PackingListTarget | null;
  round: string;
  orders: MockOrder[];
  products: MockProduct[];
  onClose: () => void;
}) {
  const mine = target ? roundQueueOrders(orders, round, target.carrierId) : [];
  const rows = packingList(mine, products);
  return (
    <Modal
      opened={target !== null}
      onClose={onClose}
      title={
        target && (
          <Stack gap={0}>
            <Text fw={700}>Packing list · {target.name}</Text>
            <Text size="xs" c="dimmed">
              รอบ {formatThaiDate(round, 'D MMM BBBB')} · {formatNumber(mine.length)} Order
            </Text>
          </Stack>
        )
      }
      centered
    >
      {target && (
        <Stack gap="xs">
          {rows.length === 0 && <Text c="dimmed">ไม่มี Order ในคิว</Text>}
          {rows.map((r) => {
            const label = packText(r, products);
            return (
              <Link
                key={`${r.tofu}|${r.sauce}`}
                to="/factory"
                search={{ round, carrier: target.carrierId, tofu: r.tofu, sauce: r.sauce }}
                className={classes.drillLink}
                aria-label={`ดู Order ${label} ${r.count} ชุด`}
                onClick={onClose}
              >
                <Paper withBorder radius="md" p="sm" className={classes.statLink}>
                  <Group justify="space-between" wrap="nowrap">
                    <Text size="sm">{label}</Text>
                    <Group gap={6} wrap="nowrap">
                      <Text fw={700} className={classes.num}>
                        {formatNumber(r.count)}
                      </Text>
                      <Text size="xs" c="dimmed">
                        ชุด
                      </Text>
                      <IconChevronRight size={16} className={classes.barChevron} aria-hidden />
                    </Group>
                  </Group>
                </Paper>
              </Link>
            );
          })}
          <Group justify="space-between" mt="xs">
            <Text size="sm">
              รวม <b>{formatNumber(mine.length)}</b> ชุด
            </Text>
            <Button
              size="xs"
              variant="subtle"
              renderRoot={(props) => (
                <Link
                  {...props}
                  to="/factory"
                  search={{ round, carrier: target.carrierId }}
                  onClick={onClose}
                />
              )}
            >
              ดูคิว {target.name} ทั้งหมด
            </Button>
          </Group>
        </Stack>
      )}
    </Modal>
  );
}
