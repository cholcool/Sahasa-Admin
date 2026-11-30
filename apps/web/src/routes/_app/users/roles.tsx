import {
  Alert,
  Button,
  Checkbox,
  Group,
  Paper,
  SegmentedControl,
  ScrollArea,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  can,
  PERMISSION_ACTION_LABEL,
  PERMISSION_ACTIONS,
  type MenuPermission,
  type RoleRow,
} from '@sahasa/shared';
import { IconAlertCircle, IconLock } from '@tabler/icons-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { ResponsiveTable } from '@/components/ui/ResponsiveTable';
import { meQuery } from '@/features/auth/api';
import { useMe } from '@/features/auth/session';
import { roleListQuery, usersApi } from '@/features/users/api';
import { MENU_LABEL, setPermission } from '@/features/users/roles';
import { apiErrorMessage } from '@/lib/api-errors';

/** 10-02 Roles and permissions (SRS 61): role_permissions per menu */
export const Route = createFileRoute('/_app/users/roles')({
  component: RolesPage,
});

function RolesPage() {
  const roles = useQuery(roleListQuery);
  const [selected, setSelected] = useState<string | null>(null);
  const role = roles.data?.find((r) => r.code === selected) ?? roles.data?.[0];

  return (
    <Stack>
      <PageHeader
        title="Role และสิทธิ์"
        description="กำหนดว่าแต่ละ Role เห็นเมนูไหน และทำอะไรได้บ้าง มีผลทันทีที่บันทึก"
      />
      {roles.isError && (
        <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
          {apiErrorMessage(roles.error)}
        </Alert>
      )}
      {roles.data && role && (
        <>
          <ScrollArea type="auto" offsetScrollbars>
            <SegmentedControl
              value={role.code}
              onChange={setSelected}
              data={roles.data.map((r) => ({ value: r.code, label: `${r.name} (${r.userCount})` }))}
            />
          </ScrollArea>
          <RoleEditor key={role.code} role={role} />
        </>
      )}
    </Stack>
  );
}

function RoleEditor({ role }: { role: RoleRow }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const [permissions, setPermissions] = useState<MenuPermission[]>(role.permissions);
  const canEdit = can(me.permissions, 'users', 'edit') && !role.locked;
  const dirty = JSON.stringify(permissions) !== JSON.stringify(role.permissions);

  const save = useMutation({
    mutationFn: () => usersApi.updatePermissions(role.code, permissions),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: roleListQuery.queryKey });
      // The logged-in user's own menus may have changed
      if (role.code === me.role.code)
        await queryClient.invalidateQueries({ queryKey: meQuery.queryKey });
      notifications.show({ color: 'green', message: `บันทึกสิทธิ์ของ ${role.name} แล้ว` });
    },
  });

  return (
    <Paper withBorder radius="lg" p="md">
      <Stack>
        <Group justify="space-between" align="flex-start">
          <Stack gap={2}>
            <Text fw={700}>{role.name}</Text>
            {role.description && (
              <Text size="sm" c="dimmed">
                {role.description}
              </Text>
            )}
          </Stack>
          {canEdit && (
            <Group gap="xs">
              <Button
                variant="default"
                disabled={!dirty || save.isPending}
                onClick={() => setPermissions(role.permissions)}
              >
                ยกเลิกการแก้ไข
              </Button>
              <Button disabled={!dirty} loading={save.isPending} onClick={() => save.mutate()}>
                บันทึก
              </Button>
            </Group>
          )}
        </Group>
        {role.locked && (
          <Alert color="gray" variant="light" icon={<IconLock size={18} />}>
            Admin มีทุกสิทธิ์เสมอและแก้ไขไม่ได้
          </Alert>
        )}
        {save.isError && (
          <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
            {apiErrorMessage(save.error)}
          </Alert>
        )}
        <ResponsiveTable minWidth={720} striped highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>เมนู</Table.Th>
              {PERMISSION_ACTIONS.map((a) => (
                <Table.Th key={a} ta="center">
                  {PERMISSION_ACTION_LABEL[a]}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {permissions.map((p) => (
              <Table.Tr key={p.menu}>
                <Table.Td>
                  <Text size="sm">{MENU_LABEL[p.menu]}</Text>
                  <Text size="xs" c="dimmed" ff="monospace">
                    {p.menu}
                  </Text>
                </Table.Td>
                {PERMISSION_ACTIONS.map((a) => (
                  <Table.Td key={a}>
                    <Checkbox
                      mx="auto"
                      w="fit-content"
                      checked={p[a]}
                      disabled={!canEdit}
                      onChange={(e) =>
                        setPermissions((all) =>
                          setPermission(all, p.menu, a, e.currentTarget.checked),
                        )
                      }
                      aria-label={`${role.name} · ${MENU_LABEL[p.menu]} · ${PERMISSION_ACTION_LABEL[a]}`}
                    />
                  </Table.Td>
                ))}
              </Table.Tr>
            ))}
          </Table.Tbody>
        </ResponsiveTable>
        <Text size="xs" c="dimmed">
          ทุกสิทธิ์ต้องมีสิทธิ์ "ดู" ก่อน · ปิด "ดู" แล้วสิทธิ์อื่นของเมนูนั้นจะปิดด้วย · ตารางเลื่อนแนวนอนได้บนมือถือ
        </Text>
      </Stack>
    </Paper>
  );
}
