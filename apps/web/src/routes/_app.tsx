import { createFileRoute, redirect } from '@tanstack/react-router';
import { AppLayout } from '@/components/layout/AppLayout';
import { meQuery } from '@/features/auth/api';
import { isUnauthorized } from '@/features/auth/auth-helpers';

/** layout ของทุกหน้าหลัง login (ชื่อขึ้นต้นด้วย _ จึงไม่เพิ่ม path ใน URL) */
export const Route = createFileRoute('/_app')({
  // ไม่มี session ให้ไปหน้า login แล้วกลับมาหน้าเดิมหลัง login
  beforeLoad: async ({ context, location }) => {
    try {
      await context.queryClient.ensureQueryData(meQuery);
    } catch (error) {
      if (isUnauthorized(error)) {
        throw redirect({ to: '/login', search: { redirect: location.href } });
      }
      throw error;
    }
  },
  component: AppLayout,
});
