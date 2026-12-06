'use client';

import { useState, type HTMLAttributes } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Award, BookOpen, FileBarChart, GraduationCap, LayoutDashboard, LogOut, MessageSquare, Settings, Trophy, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { authService } from '@/services/firebase/auth.service';
import type { UserRole } from '@/types';

const navigation = {
  student: [
    { label: 'Góc học tập', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Khóa học của tôi', href: '/my-courses', icon: BookOpen },
    { label: 'Chứng chỉ', href: '/certificates', icon: Award },
    { label: 'Bảng xếp hạng', href: '/leaderboard', icon: Trophy },
    { label: 'Hồ sơ cá nhân', href: '/profile', icon: Settings },
  ],
  instructor: [
    { label: 'Tổng quan', href: '/instructor', icon: LayoutDashboard },
    { label: 'Khóa học của tôi', href: '/instructor/courses', icon: BookOpen },
    { label: 'Học viên', href: '/instructor/students', icon: Users },
    { label: 'Hỏi đáp & thảo luận', href: '/instructor/comments', icon: MessageSquare },
    { label: 'Hồ sơ giảng viên', href: '/instructor/profile', icon: Settings },
  ],
  admin: [
    { label: 'Tổng quan', href: '/admin', icon: LayoutDashboard },
    { label: 'Quản lý người dùng', href: '/admin/users', icon: Users },
    { label: 'Quản lý khóa học', href: '/admin/courses', icon: BookOpen },
    { label: 'Báo cáo & thống kê', href: '/admin/reports', icon: FileBarChart },
    { label: 'Hồ sơ quản trị', href: '/admin/profile', icon: Settings },
  ],
};

interface SidebarProps extends HTMLAttributes<HTMLDivElement> {
  role?: UserRole;
  onNavigate?: () => void;
}

/** Shared role-aware navigation for desktop and mobile. */
export function Sidebar({ className, role = 'student', onNavigate, ...props }: SidebarProps) {
  const pathname = usePathname();
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState('');
  const title = role === 'admin' ? 'Không gian quản trị' : role === 'instructor' ? 'Không gian giảng dạy' : 'Không gian của bạn';

  async function handleLogout() {
    setLoggingOut(true);
    setError('');
    try {
      await authService.logout();
      window.location.assign('/');
    } catch {
      setError('Chưa thể đăng xuất. Bạn thử lại nhé.');
      setLoggingOut(false);
    }
  }

  return (
    <div className={cn('flex h-full flex-col border-r border-border bg-background', className)} {...props}>
      <Link href="/" onClick={onNavigate} className="flex h-20 shrink-0 items-center gap-3 px-6">
        <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground"><GraduationCap className="size-6" /></span>
        <span className="text-xl font-extrabold tracking-tight">EduFlow<span className="text-primary">.</span></span>
      </Link>
      <nav aria-label={title} className="flex-1 overflow-y-auto px-3 py-5">
        <p className="mb-4 px-3 text-xs font-semibold text-muted-foreground">{title}</p>
        <div className="space-y-1.5">
          {navigation[role].map(({ href, label, icon: Icon }, index) => {
            const active = pathname === href || (index > 0 && pathname.startsWith(`${href}/`));
            return (
              <Link key={href} href={href} onClick={onNavigate} aria-current={active ? 'page' : undefined}
                className={cn('flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors', active ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
                <Icon className="size-5 shrink-0" aria-hidden="true" />{label}
              </Link>
            );
          })}
        </div>
      </nav>
      <div className="px-5 pb-5">
        <div className="rounded-2xl bg-[var(--surface-mint)] p-4 text-[var(--ink-mint)]">
          <BookOpen className="mb-2 size-5" aria-hidden="true" />
          <p className="text-sm font-semibold">Luôn có điều mới để học</p>
          <Link href="/courses" onClick={onNavigate} className="mt-2 inline-flex min-h-9 items-center gap-1 text-sm underline underline-offset-4">Khám phá khóa học <ArrowUpRight className="size-4" /></Link>
        </div>
      </div>
      <div className="border-t border-border p-3">
        {error && <p role="alert" className="px-3 pb-2 text-xs text-destructive">{error}</p>}
        <button type="button" disabled={loggingOut} onClick={handleLogout} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50">
          <LogOut className="size-5" />{loggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'}
        </button>
      </div>
    </div>
  );
}
