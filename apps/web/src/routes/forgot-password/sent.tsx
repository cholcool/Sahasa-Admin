import { Alert, Button, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { useInterval } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { IconMailCheck } from '@tabler/icons-react';
import { useMutation } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { authApi } from '@/features/auth/api';
import { authErrorMessage, lastEmail, maskEmail } from '@/features/auth/auth-helpers';
import { AuthLayout } from '@/features/auth/components/AuthLayout';
import { formatCountdown } from '@/features/auth/session-timeout';

/** 01-03 Reset link sent */
export const Route = createFileRoute('/forgot-password/sent')({
  component: ResetLinkSentPage,
});

const RESEND_COOLDOWN = 45;

function ResetLinkSentPage() {
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);
  const ticker = useInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000, {
    autoInvoke: true,
  });

  useEffect(() => ticker.stop, [ticker]);

  const [email] = useState(() => lastEmail.get());
  const resend = useMutation({
    mutationFn: () => authApi.requestPasswordReset(email ?? ''),
    onSuccess: () => {
      notifications.show({ message: 'ส่งลิงก์อีกครั้งแล้ว', color: 'green' });
      setCooldown(RESEND_COOLDOWN);
    },
    onError: (error) => notifications.show({ message: authErrorMessage(error), color: 'red' }),
  });

  return (
    <AuthLayout>
      <ThemeIcon size={56} radius="xl" color="green" variant="light">
        <IconMailCheck size={28} />
      </ThemeIcon>
      <Stack gap={2}>
        <Title order={2}>ตรวจสอบอีเมลของคุณ</Title>
        <Text c="dimmed">
          ถ้า {email ? maskEmail(email) : 'อีเมลนี้'} มีบัญชีอยู่ในระบบ เราได้ส่งลิงก์ตั้งรหัสผ่านใหม่ไปแล้ว ลิงก์มีอายุ 30
          นาที
        </Text>
      </Stack>
      <Alert color="gold" variant="light">
        ไม่พบอีเมล? ตรวจสอบในโฟลเดอร์ Junk/Spam
      </Alert>
      <Button
        size="md"
        variant="default"
        fullWidth
        disabled={cooldown > 0 || !email}
        loading={resend.isPending}
        onClick={() => resend.mutate()}
      >
        {cooldown > 0 ? `ส่งอีกครั้ง (${formatCountdown(cooldown)})` : 'ส่งอีกครั้ง'}
      </Button>
      <Button variant="subtle" component={Link} to="/login">
        กลับไปหน้าเข้าสู่ระบบ
      </Button>
    </AuthLayout>
  );
}
