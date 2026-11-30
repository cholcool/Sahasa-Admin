import { Group, Stack, Text } from '@mantine/core';
import { PASSWORD_RULES } from '@sahasa/shared';
import { IconCheck, IconX } from '@tabler/icons-react';

/** Live checklist of the password policy (SRS 2) under a new-password field */
export function PasswordRuleList({ password }: { password: string }) {
  return (
    <Stack gap={6}>
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(password);
        return (
          <Group key={rule.label} gap={8} wrap="nowrap">
            {ok ? (
              <IconCheck size={16} color="var(--mantine-color-green-6)" />
            ) : (
              <IconX size={16} />
            )}
            <Text size="sm" c={ok ? 'green' : 'dimmed'}>
              {rule.label}
            </Text>
          </Group>
        );
      })}
    </Stack>
  );
}
