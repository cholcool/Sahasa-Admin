import {
  Alert,
  Anchor,
  Button,
  Group,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { IconAlertCircle, IconLock, IconMail } from '@tabler/icons-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useRouter } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { authApi, meQuery } from '@/features/auth/api';
import { authErrorMessage, lastEmail, safeRedirect } from '@/features/auth/auth-helpers';
import { MOCK_LOGIN, USE_MOCK_API } from '@/lib/api-client';

interface LoginFormProps {
  /** Show the "session expired" banner (prototype 01-05) */
  expired?: boolean;
  defaultEmail?: string;
  /** Where to go after logging in (from ?redirect=, checked by safeRedirect) */
  redirect?: string;
}

export function LoginForm({ expired, defaultEmail, redirect }: LoginFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  // Mock mode (no database): prefill a test account so pressing "เข้าสู่ระบบ" is enough
  const [email, setEmail] = useState(defaultEmail || (USE_MOCK_API ? MOCK_LOGIN.email : ''));
  const [password, setPassword] = useState(USE_MOCK_API ? MOCK_LOGIN.password : '');

  const login = useMutation({
    mutationFn: () => authApi.signIn(email, password),
    onSuccess: async () => {
      lastEmail.set(email);
      // Load the new user before entering the app, so _app does not see the old 401
      await queryClient.fetchQuery(meQuery);
      router.history.push(safeRedirect(redirect));
    },
    onError: () => setPassword(''),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    login.mutate();
  };

  return (
    <form onSubmit={submit}>
      <Stack gap="md">
        <Stack gap={2}>
          <Title order={2}>เข้าสู่ระบบ</Title>
          <Text c="dimmed">ระบบจัดการออเดอร์ สหัสา</Text>
        </Stack>
        {USE_MOCK_API && (
          <Alert color="gray" variant="light">
            โหมดทดสอบ (ข้อมูล Mockup): ใส่บัญชีทดสอบไว้ให้แล้ว กดเข้าสู่ระบบได้เลย
          </Alert>
        )}
        {expired && (
          <Alert color="orange" variant="light">
            เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง
          </Alert>
        )}
        {login.isError && (
          <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
            {authErrorMessage(login.error)}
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
        <PasswordInput
          label="รหัสผ่าน"
          placeholder="กรอกรหัสผ่าน"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.currentTarget.value)}
          leftSection={<IconLock size={16} />}
        />
        {!expired && (
          <Group justify="flex-end">
            <Anchor component={Link} to="/forgot-password" size="sm">
              ลืมรหัสผ่าน?
            </Anchor>
          </Group>
        )}
        <Button type="submit" size="md" fullWidth loading={login.isPending}>
          เข้าสู่ระบบ
        </Button>
        {!expired && (
          <Text size="sm" c="dimmed">
            ระบบจะออกจากระบบอัตโนมัติเมื่อไม่มีการใช้งานตามเวลาที่กำหนด
          </Text>
        )}
      </Stack>
    </form>
  );
}
