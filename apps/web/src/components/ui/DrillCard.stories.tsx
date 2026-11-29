import { Progress } from '@mantine/core';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { DrillCard } from './DrillCard';

const meta = {
  title: 'UI/DrillCard',
  component: DrillCard,
  args: { title: 'Shopee', value: '฿12,450', badge: '42%', color: 'orange' },
} satisfies Meta<typeof DrillCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: <Progress value={42} color="gold" size="sm" radius="xl" /> },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Shopee')).toBeInTheDocument();
    await expect(canvas.getByText('฿12,450')).toBeInTheDocument();
    await expect(canvas.getByText('42%')).toBeInTheDocument();
  },
};

export const Muted: Story = {
  args: { title: 'หน้าร้าน', value: '฿0', badge: undefined, muted: true },
};

export const Compact: Story = {
  args: {
    title: 'Inter Express',
    value: 7,
    unit: 'Order',
    badge: 'รับแล้ว 57%',
    color: undefined,
    compact: true,
    children: <Progress value={57} color="blue" size={10} radius="xl" />,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Inter Express')).toBeInTheDocument();
    await expect(canvas.getByText('7')).toBeInTheDocument();
  },
};
