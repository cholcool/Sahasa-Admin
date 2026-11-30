import { Alert, Button, PasswordInput, Stack, Text, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconAlertCircle } from '@tabler/icons-react';
import { useMutation } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { z } from 'zod';
import { authApi } from '@/features/auth/api';
import { authErrorMessage } from '@/features/auth/auth-helpers';
import { AuthLayout } from '@/features/auth/components/AuthLayout';
import { isStrongPassword } from '@/features/auth/password-rules';
import { PasswordRuleList } from '@/features/auth/components/PasswordRuleList';

/** 01-04 Set a new password (opened from the email link: /reset-password?token=...) */
export const Route = createFileRoute('/reset-password')({
  validateSearch: z.object({ token: z.string().optional() }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { token } = Route.useSearch();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const mismatch = confirm.length > 0 && confirm !== password;

  const reset = useMutation({
    mutationFn: () => authApi.resetPassword(token ?? '', password),
    onSuccess: () => {
      notifications.show({ message: 'ตั้งรหัสผ่านใหม่แล้ว กรุณาเข้าสู่ระบบ', color: 'green' });
      void navigate({ to: '/login' });
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    reset.mutate();
  };

  if (!token) {
    return (
      <AuthLayout>
        <Title order={2}>ลิงก์ไม่ถูกต้อง</Title>
        <Text c="dimmed">กรุณากดลิงก์จากอีเมลอีกครั้ง หรือขอลิงก์ตั้งรหัสผ่านใหม่</Text>
        <Button component={Link} to="/forgot-password" size="md" fullWidth>
          ขอลิงก์ใหม่
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <form onSubmit={submit}>
        <Stack gap="md">
          <Stack gap={2}>
            <Title order={2}>ตั้งรหัสผ่านใหม่</Title>
            <Text c="dimmed">เมื่อบันทึกแล้ว ทุกเครื่องที่ login บัญชีนี้ค้างไว้จะถูกออกจากระบบ</Text>
          </Stack>
          {reset.isError && (
            <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
              {authErrorMessage(reset.error)}
            </Alert>
          )}
          <PasswordInput
            label="รหัสผ่านใหม่"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.currentTarget.value)}
          />
          <PasswordInput
            label="ยืนยันรหัสผ่านใหม่"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.currentTarget.value)}
            error={mismatch ? 'รหัสผ่านไม่ตรงกัน' : undefined}
          />
          <PasswordRuleList password={password} />
          <Button
            type="submit"
            size="md"
            fullWidth
            loading={reset.isPending}
            disabled={!isStrongPassword(password) || password !== confirm}
          >
            บันทึกรหัสผ่านใหม่
          </Button>
          {reset.isError && (
            <Button variant="subtle" component={Link} to="/forgot-password">
              ขอลิงก์ใหม่
            </Button>
          )}
        </Stack>
      </form>
    </AuthLayout>
  );
}
