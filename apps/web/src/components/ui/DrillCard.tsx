import { ColorSwatch, Group, Paper, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconChevronRight } from '@tabler/icons-react';
import { Link, type LinkProps } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import classes from './ui.module.css';

export interface DrillCardProps {
  title: ReactNode;
  /** Main figure, e.g. an order count or a baht amount */
  value: ReactNode;
  /** Small text after the value, e.g. "Order" */
  unit?: ReactNode;
  /** Mantine color for the dot before the title */
  color?: string;
  /** Text at the top right, e.g. a share of the total */
  badge?: ReactNode;
  /** Extra content under the value (progress bar, breakdown) */
  children?: ReactNode;
  /** Where the card opens; cards without a link are not clickable */
  link?: LinkProps;
  /** Opens something in place (e.g. a modal) instead of a page; ignored when `link` is set */
  onClick?: () => void;
  /** Accessible name for the link or button, e.g. "ดูคิว Inter Express" */
  linkLabel?: string;
  /** Show the card faded, e.g. when its value is zero */
  muted?: boolean;
  /** Compact layout: value sits on the title line and spacing is tighter */
  compact?: boolean;
}

/** Dashboard card that drills down to a detail page (whole card is the link) */
export function DrillCard({
  title,
  value,
  unit,
  color,
  badge,
  children,
  link,
  onClick,
  linkLabel,
  muted,
  compact,
}: DrillCardProps) {
  const clickable = Boolean(link || onClick);
  const figure = (
    <Group gap={compact ? 4 : 6} align="baseline" wrap="nowrap">
      <Text fz={compact ? 18 : 26} fw={compact ? 700 : 600} lh={1.1} className={classes.num}>
        {value}
      </Text>
      {unit && (
        <Text size={compact ? 'xs' : 'sm'} c="dimmed">
          {unit}
        </Text>
      )}
    </Group>
  );
  const body = (
    <Paper
      withBorder
      radius={compact ? 'md' : 'lg'}
      p={compact ? 'sm' : 'md'}
      h="100%"
      className={clickable ? `${classes.drillCard} ${classes.statLink}` : classes.drillCard}
      data-muted={muted || undefined}
    >
      <Stack gap={compact ? 8 : 'xs'} h="100%">
        <Group justify="space-between" wrap="nowrap" gap="xs">
          <Group gap={8} wrap="nowrap" miw={0}>
            {color && (
              <ColorSwatch color={`var(--mantine-color-${color}-6)`} size={10} withShadow={false} />
            )}
            <Text size="sm" fw={600} truncate>
              {title}
            </Text>
            {compact && figure}
          </Group>
          <Group gap={4} wrap="nowrap">
            {badge && (
              <Text size="xs" c="dimmed">
                {badge}
              </Text>
            )}
            {clickable && <IconChevronRight size={16} className={classes.barChevron} aria-hidden />}
          </Group>
        </Group>
        {!compact && figure}
        {children}
      </Stack>
    </Paper>
  );
  if (!link && onClick)
    return (
      <UnstyledButton
        onClick={onClick}
        className={classes.drillLink}
        w="100%"
        ta="left"
        aria-label={linkLabel}
        aria-haspopup="dialog"
      >
        {body}
      </UnstyledButton>
    );
  if (!link) return body;
  return (
    <Link {...link} className={classes.drillLink} aria-label={linkLabel}>
      {body}
    </Link>
  );
}
