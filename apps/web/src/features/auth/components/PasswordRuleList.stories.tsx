import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { PasswordRuleList } from './PasswordRuleList';

const meta = {
  title: 'Auth/PasswordRuleList',
  component: PasswordRuleList,
  args: { password: '' },
} satisfies Meta<typeof PasswordRuleList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('อย่างน้อย 8 ตัวอักษร')).toBeInTheDocument();
  },
};

export const Strong: Story = {
  args: { password: 'Abcdefg1' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('มีตัวเลขอย่างน้อย 1 ตัว')).toBeInTheDocument();
    await expect(canvas.getByText('มีตัวอักษรพิมพ์ใหญ่อย่างน้อย 1 ตัว')).toBeInTheDocument();
  },
};
