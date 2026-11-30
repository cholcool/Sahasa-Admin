import { createFileRoute, redirect } from '@tanstack/react-router';
import { meQuery } from '@/features/auth/api';
import { safeRedirect } from '@/features/auth/auth-helpers';
import { AuthLayout } from '@/features/auth/components/AuthLayout';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { loginSearchSchema } from '@/features/auth/login-search';

/** 01-01 Login */
export const Route = createFileRoute('/login')({
  validateSearch: loginSearchSchema,
  // Already logged in: go straight to the app
  beforeLoad: async ({ context, search }) => {
    const me = await context.queryClient.fetchQuery(meQuery).catch(() => null);
    if (me) throw redirect({ href: safeRedirect(search.redirect) });
  },
  component: LoginPage,
});

function LoginPage() {
  const { redirect: target } = Route.useSearch();
  return (
    <AuthLayout>
      <LoginForm redirect={target} />
    </AuthLayout>
  );
}
