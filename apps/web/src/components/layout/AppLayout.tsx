import {
  ActionIcon,
  AppShell,
  Avatar,
  Badge,
  Burger,
  Group,
  Indicator,
  Menu,
  NavLink,
  ScrollArea,
  Stack,
  Tabs,
  Text,
  UnstyledButton,
  useMantineColorScheme,
} from '@mantine/core';
import { useDisclosure, useMediaQuery } from '@mantine/hooks';
import {
  IconBell,
  IconChevronRight,
  IconKey,
  IconLogout,
  IconMoon,
  IconSun,
} from '@tabler/icons-react';
import { Link, Outlet, useLocation, useNavigate } from '@tanstack/react-router';
import { ChangePasswordModal } from '@/features/auth/components/ChangePasswordModal';
import { SessionTimeoutModal } from '@/features/auth/components/SessionTimeoutModal';
import { useLogout, useMe, useSessionWatch } from '@/features/auth/session';
import classes from './AppLayout.module.css';
import { NoAccess } from './NoAccess';
import { canOpenPath, findNavMatch, visibleNavItems } from './nav-items';

/**
 * Desktop: red sidebar with sub-menus + white header with breadcrumb
 * Mobile (< sm): sidebar becomes a drawer (burger), bottom nav + sub-menu tabs on top of the page
 */
export function AppLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { toggleColorScheme, colorScheme } = useMantineColorScheme();
  const [mobileOpened, { toggle: toggleMobile, close: closeMobile }] = useDisclosure(false);
  const [passwordOpened, passwordModal] = useDisclosure(false);
  // Bottom nav is shown below sm (48em) only, so desktop does not reserve footer space
  const isMobile = useMediaQuery('(max-width: 48em)');
  const { item: current, child: currentChild } = findNavMatch(pathname);
  const me = useMe();
  const logout = useLogout();
  useSessionWatch();
  const navItems = visibleNavItems(me.permissions);
  // Hidden menus can still be typed into the URL; the API refuses their data anyway
  const allowed = canOpenPath(me.permissions, pathname);

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 248, breakpoint: 'sm', collapsed: { mobile: !mobileOpened } }}
      footer={{ height: 64, collapsed: !isMobile }}
      padding="md"
    >
      <AppShell.Header px="md">
        <Group h="100%" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Burger opened={mobileOpened} onClick={toggleMobile} hiddenFrom="sm" size="sm" />
            <Text fw={700} c="brand" visibleFrom="sm">
              สหัสา
            </Text>
            <Group gap={6} wrap="nowrap" className={classes.crumb}>
              {current && (
                <Text size="sm" c="dimmed" visibleFrom="sm">
                  {current.label}
                </Text>
              )}
              {current && currentChild && (
                <IconChevronRight size={14} className={classes.crumbSep} />
              )}
              <Text size="sm" fw={600} truncate>
                {currentChild?.label ?? current?.label ?? 'Sahasa Admin'}
              </Text>
            </Group>
          </Group>
          <Group gap="xs" wrap="nowrap">
            <ActionIcon variant="subtle" onClick={toggleColorScheme} aria-label="สลับโหมดสี">
              {colorScheme === 'dark' ? <IconSun size={18} /> : <IconMoon size={18} />}
            </ActionIcon>
            <Indicator color="brand" size={8} offset={4}>
              <ActionIcon
                variant="subtle"
                aria-label="ศูนย์แจ้งเตือน"
                onClick={() => void navigate({ to: '/users/notifications' })}
              >
                <IconBell size={18} />
              </ActionIcon>
            </Indicator>
            <Menu position="bottom-end" width={220} withinPortal>
              <Menu.Target>
                <UnstyledButton aria-label="เมนูผู้ใช้">
                  <Group gap="xs" wrap="nowrap">
                    <Avatar color="brand" radius="xl" size="sm">
                      {me.user.name.trim().charAt(0).toUpperCase()}
                    </Avatar>
                    <Text size="sm" fw={500} visibleFrom="sm" truncate maw={160}>
                      {me.user.name}
                    </Text>
                  </Group>
                </UnstyledButton>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Label>
                  <Text size="sm" fw={600} c="var(--mantine-color-text)" truncate>
                    {me.user.name}
                  </Text>
                  <Text size="xs" c="dimmed" truncate>
                    {me.user.email}
                  </Text>
                  <Badge size="sm" variant="light" mt={4}>
                    {me.role.name}
                  </Badge>
                </Menu.Label>
                <Menu.Divider />
                <Menu.Item leftSection={<IconKey size={16} />} onClick={passwordModal.open}>
                  เปลี่ยนรหัสผ่าน
                </Menu.Item>
                <Menu.Item
                  color="red"
                  leftSection={<IconLogout size={16} />}
                  onClick={() => void logout()}
                >
                  ออกจากระบบ
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar className={classes.navbar}>
        <AppShell.Section p="md">
          <Text className={classes.logo}>สหัสา</Text>
          <Text size="xs" className={classes.logoSub}>
            Sahasa
          </Text>
        </AppShell.Section>
        <AppShell.Section grow component={ScrollArea} px="sm" pb="md">
          <Stack gap={2}>
            {navItems.map((item) => {
              const active = current?.to === item.to;
              const label = item.draft ? (
                <Group gap={6}>
                  {item.label}
                  <Badge size="xs" variant="white" color="brand">
                    ร่าง
                  </Badge>
                </Group>
              ) : (
                item.label
              );
              if (!item.children) {
                return (
                  <NavLink
                    key={item.to}
                    component={Link}
                    to={item.to}
                    label={label}
                    leftSection={<item.icon size={18} />}
                    active={active}
                    onClick={closeMobile}
                    className={classes.navLink}
                  />
                );
              }
              return (
                <NavLink
                  key={item.to}
                  label={label}
                  leftSection={<item.icon size={18} />}
                  defaultOpened={active}
                  active={active && !currentChild}
                  className={classes.navLink}
                  childrenOffset={28}
                >
                  {item.children.map((c) => (
                    <NavLink
                      key={c.to}
                      component={Link}
                      to={c.to}
                      label={c.label}
                      active={currentChild?.to === c.to}
                      onClick={closeMobile}
                      className={classes.subLink}
                    />
                  ))}
                </NavLink>
              );
            })}
          </Stack>
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main>
        {current?.children && (
          <Tabs
            value={currentChild?.to ?? null}
            onChange={(to) => to && void navigate({ to })}
            hiddenFrom="sm"
            mb="md"
            variant="pills"
            radius="xl"
          >
            <ScrollArea type="never">
              <Tabs.List className={classes.subTabs}>
                {current.children.map((c) => (
                  <Tabs.Tab key={c.to} value={c.to}>
                    {c.label}
                  </Tabs.Tab>
                ))}
              </Tabs.List>
            </ScrollArea>
          </Tabs>
        )}
        {allowed ? <Outlet /> : <NoAccess hasAnyMenu={navItems.length > 0} />}
      </AppShell.Main>

      <AppShell.Footer hiddenFrom="sm">
        <nav className={classes.bottomNav}>
          {navItems
            .filter((item) => item.mobile)
            .map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={classes.bottomItem}
                data-active={current?.to === item.to || undefined}
              >
                <item.icon size={22} />
                {item.label}
              </Link>
            ))}
        </nav>
      </AppShell.Footer>

      <SessionTimeoutModal />
      <ChangePasswordModal opened={passwordOpened} onClose={passwordModal.close} />
    </AppShell>
  );
}
