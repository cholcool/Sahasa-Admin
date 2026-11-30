import {
  Alert,
  Button,
  Checkbox,
  Group,
  Modal,
  PasswordInput,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { isStrongPassword, PASSWORD_RULES, type UserRow } from '@sahasa/shared';
import { IconAlertCircle, IconMailForward } from '@tabler/icons-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { roleListQuery, usersApi } from '@/features/users/api';
import { apiErrorMessage } from '@/lib/api-errors';

interface UserFormModalProps {
  /** null = closed, 'new' = add a user, otherwise edit that user */
  user: UserRow | 'new' | null;
  /** The logged-in user's id: they cannot change their own role or turn themselves off */
  selfId: string;
  onClose: () => void;
}

/** Add / edit a user (10-01, SRS 60) */
export function UserFormModal({ user, selfId, onClose }: UserFormModalProps) {
  return (
    <Modal
      opened={user !== null}
      onClose={onClose}
      title={user === 'new' ? 'เพิ่มผู้ใช้' : `แก้ไขผู้ใช้ · ${user?.name ?? ''}`}
      size="md"
      centered
    >
      {user !== null && (
        <UserForm
          key={user === 'new' ? 'new' : user.id}
          user={user === 'new' ? undefined : user}
          isSelf={user !== 'new' && user.id === selfId}
          onDone={onClose}
        />
      )}
    </Modal>
  );
}

function UserForm({
  user,
  isSelf,
  onDone,
}: {
  user: UserRow | undefined;
  isSelf: boolean;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const roles = useQuery(roleListQuery);
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [roleCode, setRoleCode] = useState<string | null>(user?.role.code ?? null);
  const [isActive, setIsActive] = useState(user?.isActive ?? true);
  const [sendInvite, setSendInvite] = useState(true);
  const [password, setPassword] = useState('');

  const save = useMutation({
    mutationFn: () =>
      user
        ? usersApi.update(user.id, {
            name,
            email,
            username,
            roleCode: roleCode ?? undefined,
            isActive,
          })
        : usersApi.create({
            name,
            email,
            username,
            roleCode: roleCode ?? '',
            sendInvite,
            password: sendInvite ? undefined : password,
          }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['users'] });
      await queryClient.invalidateQueries({ queryKey: ['roles'] });
      notifications.show({
        color: 'green',
        message: user ? 'บันทึกผู้ใช้แล้ว' : sendInvite ? 'เพิ่มผู้ใช้แล้ว · ส่งอีเมลให้ตั้งรหัสผ่านแล้ว' : 'เพิ่มผู้ใช้แล้ว',
      });
      onDone();
    },
  });

  const resetLink = useMutation({
    mutationFn: () => usersApi.sendPasswordReset(user!.id),
    onSuccess: () =>
      notifications.show({ color: 'green', message: `ส่งลิงก์ตั้งรหัสผ่านไปที่ ${user!.email} แล้ว` }),
    onError: (error) => notifications.show({ color: 'red', message: apiErrorMessage(error) }),
  });

  const passwordMissing = !user && !sendInvite && !isStrongPassword(password);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate();
  };

  return (
    <form onSubmit={submit}>
      <Stack>
        {save.isError && (
          <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
            {apiErrorMessage(save.error)}
          </Alert>
        )}
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <TextInput
            label="ชื่อที่แสดง"
            required
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
            placeholder="เช่น Sales03"
          />
          <TextInput
            label="ชื่อผู้ใช้"
            description="a-z, 0-9, . _ -"
            required
            value={username}
            onChange={(e) => setUsername(e.currentTarget.value)}
            placeholder="sales03"
          />
          <TextInput
            label="อีเมล"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.currentTarget.value)}
            placeholder="name@sahasa.co.th"
            style={{ gridColumn: '1 / -1' }}
          />
          <Select
            label="Role"
            required
            data={(roles.data ?? []).map((r) => ({ value: r.code, label: r.name }))}
            value={roleCode}
            onChange={setRoleCode}
            disabled={isSelf}
            description={isSelf ? 'เปลี่ยน Role ของตัวเองไม่ได้' : undefined}
            style={{ gridColumn: '1 / -1' }}
          />
        </SimpleGrid>

        {!user && (
          <>
            <Checkbox
              checked={sendInvite}
              onChange={(e) => setSendInvite(e.currentTarget.checked)}
              label="ส่งอีเมลให้ผู้ใช้ตั้งรหัสผ่านเอง (ลิงก์มีอายุ 30 นาที)"
            />
            {!sendInvite && (
              <Stack gap={4}>
                <PasswordInput
                  label="รหัสผ่านเริ่มต้น"
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.currentTarget.value)}
                />
                <Text size="xs" c="dimmed">
                  {PASSWORD_RULES.map((r) => r.label).join(' · ')}
                </Text>
              </Stack>
            )}
          </>
        )}

        {user && (
          <>
            <Switch
              label="เปิดใช้งาน"
              description={isSelf ? 'ปิดบัญชีของตัวเองไม่ได้' : 'ปิดแล้วผู้ใช้จะถูกออกจากระบบทันทีและ login ไม่ได้'}
              checked={isActive}
              disabled={isSelf}
              onChange={(e) => setIsActive(e.currentTarget.checked)}
            />
            <Group>
              <Button
                variant="default"
                size="xs"
                leftSection={<IconMailForward size={14} />}
                loading={resetLink.isPending}
                onClick={() => resetLink.mutate()}
              >
                ส่งลิงก์ตั้งรหัสผ่านใหม่
              </Button>
            </Group>
          </>
        )}

        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={onDone}>
            ยกเลิก
          </Button>
          <Button type="submit" loading={save.isPending} disabled={!roleCode || passwordMissing}>
            บันทึก
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
