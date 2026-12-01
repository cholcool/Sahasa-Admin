import { ColorSwatch, Group, Paper, SimpleGrid, Text, UnstyledButton } from '@mantine/core';
import { Link, type LinkProps } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import classes from './ui.module.css';

export interface StatItem {
  label: string;
  value: ReactNode;
  /** Mantine color name for the status dot */
  color?: string;
  /** Route to open when clicked */
  to?: string;
  /** Typed link (route + search) to open when clicked; wins over `to` */
  link?: LinkProps;
  hint?: ReactNode;
  /** Mantine color name: tints the tile background to set it apart (light/dark aware) */
  tint?: string;
}

/** Compact KPI tile: small label with a status dot, then the figure */
export function StatCard({ label, value, color, to, link, hint, tint }: StatItem) {
  const body = (
    <Paper
      withBorder
      px="sm"
      py={8}
      radius="md"
      bg={tint ? `var(--mantine-color-${tint}-light)` : undefined}
      className={to || link ? classes.statLink : undefined}
      h="100%"
    >
      <Group gap={6} wrap="nowrap">
        {color && (
          <ColorSwatch color={`var(--mantine-color-${color}-6)`} size={8} withShadow={false} />
        )}
        <Text size="xs" c="dimmed" truncate>
          {label}
        </Text>
      </Group>
      <Text fz={20} fw={700} lh={1.3} className={classes.num}>
        {value}
      </Text>
      {hint && (
        <Text size="xs" c="dimmed" truncate>
          {hint}
        </Text>
      )}
    </Paper>
  );
  if (link) {
    return (
      <Link {...link} className={classes.plainLink}>
        {body}
      </Link>
    );
  }
  if (!to) return body;
  return (
    <UnstyledButton component={Link} to={to} display="block" h="100%">
      {body}
    </UnstyledButton>
  );
}

/** Columns for n tiles: 2 or 4 tiles stay square on phones, otherwise rows of 3 */
export function statGridCols(n: number) {
  return {
    base: n === 2 || n === 4 ? 2 : 3,
    sm: Math.min(n, 4),
    lg: Math.min(n, 7),
  };
}

export function StatGrid({ items }: { items: StatItem[] }) {
  return (
    <SimpleGrid cols={statGridCols(items.length)} spacing="xs" verticalSpacing="xs">
      {items.map((s) => (
        <StatCard key={s.label} {...s} />
      ))}
    </SimpleGrid>
  );
}
