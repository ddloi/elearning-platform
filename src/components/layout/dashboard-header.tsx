'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/stores/auth-store';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ChevronRight, Menu, Sun, Moon, ArrowUpRight, Search } from 'lucide-react';
import { openCommandPalette } from '@/components/shared/command-palette';
import { Button } from '@/components/ui/button';
import { useTheme } from 'next-themes';
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet';
import { Sidebar } from './sidebar';

const titles: Record<string, string> = {
  dashboard: 'Góc học tập', 'my-courses': 'Khóa học của tôi', certificates: 'Chứng chỉ', leaderboard: 'Bảng xếp hạng',
  profile: 'Hồ sơ cá nhân', quiz: 'Bài kiểm tra', admin: 'Quản trị', instructor: 'Giảng dạy',
};

export function DashboardHeader() {
  const { user } = useAuthStore();
  const { resolvedTheme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const role = user?.role ?? 'student';
  const profileHref = role === 'student' ? '/profile' : `/${role}/profile`;
  const roleName = role === 'admin' ? 'Quản trị viên' : role === 'instructor' ? 'Giảng viên' : 'Học viên';

  return (
    <header className="sticky top-0 z-30 flex h-20 shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4 sm:px-6 lg:px-8 print:hidden">
      <div className="flex min-w-0 items-center gap-3">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger render={<Button variant="outline" size="icon" className="size-11 rounded-xl lg:hidden" aria-label="Mở menu điều hướng" />}><Menu className="size-5" /></SheetTrigger>
          <SheetContent side="left" className="w-72 max-w-[85vw] p-0">
            <SheetTitle className="sr-only">Điều hướng {roleName.toLowerCase()}</SheetTitle>
            <Sidebar role={role} onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>
        <span className="truncate text-sm font-semibold sm:text-base">{titles[pathname.split('/')[1]] ?? 'EduFlow'}</span>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <Button
          type="button"
          variant="outline"
          onClick={openCommandPalette}
          className="hidden min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-normal text-muted-foreground sm:inline-flex"
          aria-label="Tìm nhanh khóa học và trang (Ctrl+K)"
        >
          <Search className="size-4" aria-hidden="true" />
          <span>Tìm nhanh</span>
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
            Ctrl K
          </kbd>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={openCommandPalette}
          className="size-11 rounded-xl sm:hidden"
          aria-label="Tìm nhanh (Ctrl+K)"
        >
          <Search className="size-5" aria-hidden="true" />
        </Button>
        <Link href="/courses" className="hidden items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary md:inline-flex">Khám phá <ArrowUpRight className="size-4" /></Link>
        <Button variant="ghost" size="icon" onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')} className="size-11 rounded-xl" aria-label="Chuyển giao diện sáng hoặc tối">
          <Sun className="hidden size-5 dark:block" /><Moon className="size-5 dark:hidden" />
        </Button>
        <Link href={profileHref} aria-label={`Hồ sơ của ${user?.displayName || roleName}`} className="flex items-center gap-2 rounded-xl p-1.5 transition-colors hover:bg-muted">
          <Avatar className="size-9 border border-border"><AvatarImage src={user?.avatarUrl || undefined} alt="" /><AvatarFallback className="bg-primary/10 font-semibold text-primary">{user?.displayName?.charAt(0)?.toUpperCase() || 'E'}</AvatarFallback></Avatar>
          <span className="hidden max-w-40 text-left text-sm sm:block"><span className="block truncate font-semibold">{user?.displayName || roleName}</span><span className="block text-xs text-muted-foreground">{roleName}</span></span>
          <ChevronRight className="hidden size-4 text-muted-foreground sm:block" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
