'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/stores/auth-store';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';

/**
 * Component bảo vệ Route Giảng viên (Chỉ cho phép tài khoản có role='instructor' truy cập).
 */
export function InstructorGuard({ children }: { children: React.ReactNode }) {
  const { user, initialized } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (initialized) {
      if (!user || !user.emailVerified) {
        const search = typeof window !== 'undefined' ? window.location.search : '';
        router.replace(`/login?redirect=${encodeURIComponent(`${pathname}${search}`)}`);
      } else if (user.role !== 'instructor' && user.role !== 'admin') {
        // Only instructors and admins can access this area
        // Students are redirected to their dashboard
        router.replace('/dashboard');
      }
    }
  }, [user, initialized, router, pathname]);

  if (!initialized) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <LoadingSkeleton type="dashboard" />
      </div>
    );
  }

  if (!user || !user.emailVerified || (user.role !== 'instructor' && user.role !== 'admin')) {
    return null;
  }

  return <>{children}</>;
}
