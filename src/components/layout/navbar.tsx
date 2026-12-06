"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, Moon, Sun, Menu, ArrowUpRight, Search } from "lucide-react";
import { openCommandPalette } from "@/components/shared/command-palette";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";

const links = [
  { href: "/", label: "Trang chủ" },
  { href: "/courses", label: "Khám phá khóa học" },
  { href: "/about", label: "Về EduFlow" },
  { href: "/contact", label: "Hỗ trợ" },
];

const subscribeToHydration = () => () => {};

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const mounted = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const { resolvedTheme, setTheme } = useTheme();
  const { user, isAuthenticated } = useAuthStore();
  const pathname = usePathname();
  const destination =
    user?.role === "admin"
      ? "/admin"
      : user?.role === "instructor"
        ? "/instructor"
        : "/dashboard";
  const dark = resolvedTheme === "dark";
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);
  const themeToggle = (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(dark ? "light" : "dark")}
      className="size-11 rounded-xl"
      aria-label={
        mounted && dark
          ? "Chuyển sang giao diện sáng"
          : "Chuyển sang giao diện tối"
      }
    >
      {mounted && dark ? (
        <Sun className="size-5" />
      ) : (
        <Moon className="size-5" />
      )}
    </Button>
  );
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border bg-background">
      <nav
        aria-label="Điều hướng chính"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-20 lg:px-8"
      >
        <Link
          href="/"
          aria-label="EduFlow — Trang chủ"
          className="flex shrink-0 items-center gap-2 text-xl font-extrabold tracking-tight"
        >
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <GraduationCap className="size-6" />
          </span>
          EduFlow<span className="-ml-1 text-primary">.</span>
        </Link>
        <div className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={cn(
                "rounded-xl px-4 py-3 text-sm font-semibold transition-colors",
                isActive(link.href)
                  ? "bg-primary/8 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {link.label}
            </Link>
          ))}
        </div>
        <div className="hidden items-center gap-2 lg:flex">
          <Button
            type="button"
            variant="outline"
            onClick={openCommandPalette}
            className="min-h-11 gap-2 rounded-xl px-3 text-sm font-normal text-muted-foreground"
            aria-label="Tìm nhanh khóa học và trang (Ctrl+K)"
          >
            <Search className="size-4" aria-hidden="true" />
            <span>Tìm nhanh</span>
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              Ctrl K
            </kbd>
          </Button>
          {themeToggle}
          {mounted && isAuthenticated ? (
            <Link
              href={destination}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Không gian của tôi <ArrowUpRight className="size-4" />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold hover:bg-muted"
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Bắt đầu học
              </Link>
            </>
          )}
        </div>
        <div className="flex items-center lg:hidden">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={openCommandPalette}
            className="size-11 rounded-xl"
            aria-label="Tìm nhanh (Ctrl+K)"
          >
            <Search className="size-5" aria-hidden="true" />
          </Button>
          {themeToggle}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11"
                  aria-label="Mở menu điều hướng"
                />
              }
            >
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent side="right" className="w-[min(90vw,340px)] p-6">
              <SheetTitle className="flex items-center gap-2 text-xl">
                <GraduationCap className="size-6 text-primary" /> EduFlow
              </SheetTitle>
              <nav
                aria-label="Điều hướng trên điện thoại"
                className="mt-8 flex flex-col gap-2"
              >
                {links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={isActive(link.href) ? "page" : undefined}
                    className={cn(
                      "rounded-xl px-4 py-3 font-medium",
                      isActive(link.href)
                        ? "bg-primary/10 text-primary"
                        : "hover:bg-muted",
                    )}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
              <div className="mt-8 flex flex-col gap-3 border-t border-border pt-6">
                {mounted && isAuthenticated ? (
                  <Link
                    href={destination}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl bg-primary p-3 text-center font-semibold text-primary-foreground"
                  >
                    Không gian của tôi
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/register"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl bg-primary p-3 text-center font-semibold text-primary-foreground"
                    >
                      Tạo tài khoản
                    </Link>
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl border border-border p-3 text-center font-semibold"
                    >
                      Đăng nhập
                    </Link>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}
