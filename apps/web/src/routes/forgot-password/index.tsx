import { Alert, Button, Stack, Text, TextInput, Title } from '@mantine/core';
import { IconAlertCircle, IconMail } from '@tabler/icons-react';
import { useMutation } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { authApi } from '@/features/auth/api';
import { authErrorMessage, lastEmail } from '@/features/auth/auth-helpers';
import { AuthLayout } from '@/features/auth/components/AuthLayout';

/** 01-02 Forgot password */
export const Route = createFileRoute('/forgot-password/')({
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState(lastEmail.get() ?? '');
  // The API answers the same whether or not the email exists, so the page does too
  const request = useMutation({
    mutationFn: () => authApi.requestPasswordReset(email),
    onSuccess: () => {
      lastEmail.set(email);
      void navigate({ to: '/forgot-password/sent' });
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    request.mutate();
  };

  return (
    <AuthLayout>
      <form onSubmit={submit}>
        <Stack gap="md">
          <Stack gap={2}>
            <Title order={2}>ลืมรหัสผ่าน</Title>
            <Text c="dimmed">กรอกอีเมลที่ใช้เข้าสู่ระบบ ระบบจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ไปที่อีเมลนี้</Text>
          </Stack>
          {request.isError && (
            <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
              {authErrorMessage(request.error)}
            </Alert>
          )}
          <TextInput
            label="อีเมล"
            type="email"
            autoComplete="username"
            placeholder="name@sahasa.co.th"
            required
            value={email}
            onChange={(e) => setEmail(e.currentTarget.value)}
            leftSection={<IconMail size={16} />}
          />
          <Button type="submit" size="md" fullWidth loading={request.isPending}>
            ส่งลิงก์ตั้งรหัสผ่าน
          </Button>
          <Button variant="subtle" component={Link} to="/login">
            กลับไปหน้าเข้าสู่ระบบ
          </Button>
        </Stack>
      </form>
    </AuthLayout>
  );
}
