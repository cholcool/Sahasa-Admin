import { createFileRoute } from '@tanstack/react-router';
import { lastEmail } from '@/features/auth/auth-helpers';
import { AuthLayout } from '@/features/auth/components/AuthLayout';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { loginSearchSchema } from '@/features/auth/login-search';

/** 01-05 Login after the session timed out */
export const Route = createFileRoute('/session-expired')({
  validateSearch: loginSearchSchema,
  component: SessionExpiredPage,
});

function SessionExpiredPage() {
  const { redirect: target } = Route.useSearch();
  return (
    <AuthLayout>
      <LoginForm expired defaultEmail={lastEmail.get()} redirect={target} />
    </AuthLayout>
  );
}
