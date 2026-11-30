import { Button, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconLock } from '@tabler/icons-react';
import { Link } from '@tanstack/react-router';

/** Shown instead of a page the user's role cannot view */
export function NoAccess({ hasAnyMenu }: { hasAnyMenu: boolean }) {
  return (
    <Stack align="center" ta="center" gap="sm" py={64}>
      <ThemeIcon size={64} radius="xl" variant="light" color="gray">
        <IconLock size={32} />
      </ThemeIcon>
      <Title order={3}>ไม่มีสิทธิ์เข้าหน้านี้</Title>
      <Text c="dimmed" maw={420}>
        {hasAnyMenu
          ? 'Role ของคุณยังไม่ได้รับสิทธิ์ดูเมนูนี้ ถ้าต้องใช้งาน กรุณาติดต่อผู้ดูแลระบบ'
          : 'บัญชีของคุณยังไม่ได้รับสิทธิ์ใช้งานเมนูใด กรุณาติดต่อผู้ดูแลระบบ'}
      </Text>
      {hasAnyMenu && (
        <Button variant="default" component={Link} to="/">
          กลับหน้าแรก
        </Button>
      )}
    </Stack>
  );
}
