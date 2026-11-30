import { Alert, Button, Group, Modal, PasswordInput, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { isStrongPassword } from '@sahasa/shared';
import { IconAlertCircle } from '@tabler/icons-react';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { authApi } from '@/features/auth/api';
import { authErrorMessage } from '@/features/auth/auth-helpers';
import { PasswordRuleList } from './PasswordRuleList';

/** Change password while logged in (from the user menu); other devices are signed out */
export function ChangePasswordModal({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  return (
    <Modal opened={opened} onClose={onClose} title="เปลี่ยนรหัสผ่าน" size="sm" centered>
      {/* Remount on open so the fields start empty every time */}
      {opened && <ChangePasswordForm onDone={onClose} />}
    </Modal>
  );
}

function ChangePasswordForm({ onDone }: { onDone: () => void }) {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const mismatch = confirm.length > 0 && confirm !== password;
  const sameAsCurrent = password.length > 0 && password === current;

  const change = useMutation({
    mutationFn: () => authApi.changePassword(current, password),
    onSuccess: () => {
      notifications.show({
        color: 'green',
        message: 'เปลี่ยนรหัสผ่านแล้ว เครื่องอื่นที่ login บัญชีนี้ไว้ถูกออกจากระบบ',
      });
      onDone();
    },
    onError: () => setCurrent(''),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    change.mutate();
  };

  return (
    <form onSubmit={submit}>
      <Stack>
        {change.isError && (
          <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
            {authErrorMessage(change.error)}
          </Alert>
        )}
        <PasswordInput
          label="รหัสผ่านปัจจุบัน"
          autoComplete="current-password"
          required
          value={current}
          onChange={(e) => setCurrent(e.currentTarget.value)}
        />
        <PasswordInput
          label="รหัสผ่านใหม่"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.currentTarget.value)}
          error={sameAsCurrent ? 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านปัจจุบัน' : undefined}
        />
        <PasswordInput
          label="ยืนยันรหัสผ่านใหม่"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.currentTarget.value)}
          error={mismatch ? 'รหัสผ่านไม่ตรงกัน' : undefined}
        />
        <PasswordRuleList password={password} />
        <Text size="xs" c="dimmed">
          เมื่อบันทึกแล้ว เครื่องอื่นที่ login บัญชีนี้ค้างไว้จะถูกออกจากระบบ เครื่องนี้ใช้งานต่อได้
        </Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={onDone}>
            ยกเลิก
          </Button>
          <Button
            type="submit"
            loading={change.isPending}
            disabled={
              !current || !isStrongPassword(password) || password !== confirm || sameAsCurrent
            }
          >
            บันทึก
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
