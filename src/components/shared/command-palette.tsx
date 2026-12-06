"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Heart,
  Home,
  Info,
  LayoutDashboard,
  LifeBuoy,
  Loader2,
  Moon,
  Search,
  Shield,
  Sun,
  User,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDebounce } from "@/hooks/use-debounce";
import { cn, formatPrice } from "@/lib/utils";
import { coursesApi } from "@/services/api/courses.api";
import { useAuthStore } from "@/stores/auth-store";
import type { CourseCard } from "@/types";

const OPEN_EVENT = "eduflow:open-command-palette";

export function openCommandPalette() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_EVENT));
  }
}

interface PaletteItem {
  id: string;
  group: "course" | "nav" | "action";
  label: string;
  subtitle?: string;
  href?: string;
  keywords?: string;
  onSelect?: () => void;
  icon: "home" | "courses" | "favorites" | "about" | "contact" | "dashboard" | "instructor" | "admin" | "profile" | "theme" | "course";
}

interface SearchState {
  query: string;
  courses: CourseCard[];
  error: boolean;
}

function renderItemIcon(icon: PaletteItem["icon"]) {
  switch (icon) {
    case "home":
      return <Home className="size-4 shrink-0" aria-hidden="true" />;
    case "courses":
      return <Compass className="size-4 shrink-0" aria-hidden="true" />;
    case "favorites":
      return <Heart className="size-4 shrink-0" aria-hidden="true" />;
    case "about":
      return <Info className="size-4 shrink-0" aria-hidden="true" />;
    case "contact":
      return <LifeBuoy className="size-4 shrink-0" aria-hidden="true" />;
    case "dashboard":
      return <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />;
    case "instructor":
    case "course":
      return <BookOpen className="size-4 shrink-0" aria-hidden="true" />;
    case "admin":
      return <Shield className="size-4 shrink-0" aria-hidden="true" />;
    case "profile":
      return <User className="size-4 shrink-0" aria-hidden="true" />;
    case "theme":
      return <Sun className="size-4 shrink-0 dark:hidden" aria-hidden="true" />;
  }
}

export function CommandPalette() {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { user, isAuthenticated } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [searchState, setSearchState] = useState<SearchState>({
    query: "",
    courses: [],
    error: false,
  });
  const inputRef = useRef<HTMLInputElement>(null);
  const debouncedQuery = useDebounce(query, 220);
  const normalizedQuery = debouncedQuery.trim();
  const loading = open && normalizedQuery.length > 0 && searchState.query !== normalizedQuery;

  const openPalette = useCallback(() => {
    setQuery("");
    setActiveIndex(0);
    setOpen(true);
  }, []);

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setQuery("");
      setActiveIndex(0);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => {
          const next = !prev;
          if (next) {
            setQuery("");
            setActiveIndex(0);
          }
          return next;
        });
      }
    };
    const onCustomOpen = () => openPalette();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_EVENT, onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_EVENT, onCustomOpen);
    };
  }, [openPalette]);

  useEffect(() => {
    if (!open || !normalizedQuery) return;
    let cancelled = false;
    coursesApi
      .getCourses({ search: normalizedQuery, pageSize: 6 })
      .then((result) => {
        if (cancelled) return;
        const courses = Array.isArray(result) ? result : result.data;
        setSearchState({ query: normalizedQuery, courses: courses.slice(0, 6), error: false });
        setActiveIndex(0);
      })
      .catch(() => {
        if (cancelled) return;
        setSearchState({ query: normalizedQuery, courses: [], error: true });
      });
    return () => {
      cancelled = true;
    };
  }, [open, normalizedQuery]);

  const navAndActionItems = useMemo<PaletteItem[]>(() => {
    const base: PaletteItem[] = [
      { id: "nav-home", group: "nav", label: "Trang chủ", subtitle: "Quay lại trang chủ EduFlow", href: "/", keywords: "home trang chu", icon: "home" },
      { id: "nav-courses", group: "nav", label: "Khám phá khóa học", subtitle: "Tìm kiếm và lọc toàn bộ khóa học", href: "/courses", keywords: "khoa hoc catalog", icon: "courses" },
      { id: "nav-favorites", group: "nav", label: "Khóa học đã lưu", subtitle: "Danh sách khóa học bạn đánh dấu yêu thích", href: "/my-courses?tab=favorites", keywords: "yeu thich bookmark da luu", icon: "favorites" },
      { id: "nav-about", group: "nav", label: "Về EduFlow", subtitle: "Giới thiệu nền tảng học tập", href: "/about", keywords: "gioi thieu about", icon: "about" },
      { id: "nav-contact", group: "nav", label: "Hỗ trợ & Liên hệ", subtitle: "Gửi câu hỏi cho đội ngũ EduFlow", href: "/contact", keywords: "lien he ho tro support", icon: "contact" },
    ];

    if (isAuthenticated) {
      base.splice(
        2,
        0,
        { id: "nav-dashboard", group: "nav", label: "Góc học tập", subtitle: "Tiếp tục bài học gần nhất", href: "/dashboard", keywords: "dashboard goc hoc tap", icon: "dashboard" },
        { id: "nav-profile", group: "nav", label: "Hồ sơ cá nhân", subtitle: "Cập nhật thông tin tài khoản", href: "/profile", keywords: "ho so profile tai khoan", icon: "profile" },
      );
      if (user?.role === "instructor" || user?.role === "admin") {
        base.push({ id: "nav-instructor", group: "nav", label: "Kênh giảng viên", subtitle: "Quản lý khóa học và bài giảng", href: "/instructor", keywords: "giang vien instructor", icon: "instructor" });
      }
      if (user?.role === "admin") {
        base.push({ id: "nav-admin", group: "nav", label: "Quản trị hệ thống", subtitle: "Bảng điều khiển quản trị viên", href: "/admin", keywords: "quan tri admin", icon: "admin" });
      }
    }

    base.push({
      id: "action-theme",
      group: "action",
      label: resolvedTheme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối",
      subtitle: "Đổi chế độ hiển thị Sáng / Tối",
      keywords: "theme dark light giao dien sang toi",
      icon: "theme",
      onSelect: () => setTheme(resolvedTheme === "dark" ? "light" : "dark"),
    });

    return base;
  }, [isAuthenticated, user?.role, resolvedTheme, setTheme]);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLocaleLowerCase("vi");
    const matchingNav = q
      ? navAndActionItems.filter((item) =>
          `${item.label} ${item.subtitle ?? ""} ${item.keywords ?? ""}`.toLocaleLowerCase("vi").includes(q),
        )
      : navAndActionItems;

    const courseItems: PaletteItem[] = normalizedQuery
      ? (searchState.query === normalizedQuery ? searchState.courses : []).map((course) => ({
          id: `course-${course.slug}`,
          group: "course",
          label: course.title,
          subtitle: `${course.category?.name || "Khóa học"} · ${course.price === 0 ? "Miễn phí" : formatPrice(course.price)}`,
          href: `/courses/${course.slug}`,
          icon: "course",
        }))
      : [];

    return [...courseItems, ...matchingNav];
  }, [navAndActionItems, normalizedQuery, query, searchState]);

  const safeActiveIndex = items.length === 0 ? 0 : Math.min(activeIndex, items.length - 1);
  const activeItem = items[safeActiveIndex];

  const executeItem = useCallback(
    (item: PaletteItem) => {
      setOpen(false);
      setQuery("");
      if (item.onSelect) {
        item.onSelect();
      } else if (item.href) {
        router.push(item.href);
      }
    },
    [router],
  );

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (items.length > 0) setActiveIndex((prev) => (prev + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (items.length > 0) setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
    } else if (event.key === "Enter" && activeItem) {
      event.preventDefault();
      executeItem(activeItem);
    }
  };

  const listboxId = "command-palette-listbox";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-w-[calc(100%-2rem)] overflow-hidden p-0 sm:max-w-xl"
        showCloseButton={false}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Tìm kiếm và điều hướng nhanh EduFlow</DialogTitle>
          <DialogDescription>
            Tìm khóa học, mở trang nhanh hoặc chuyển giao diện bằng bàn phím.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            ref={inputRef}
            autoFocus
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Tìm khóa học hoặc đi tới trang..."
            aria-label="Tìm khóa học hoặc đi tới trang"
            role="combobox"
            aria-expanded={open && items.length > 0}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={activeItem ? `cmd-opt-${activeItem.id}` : undefined}
            className="h-9 w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {loading && <Loader2 className="size-4 shrink-0 animate-spin text-primary" aria-hidden="true" />}
          <kbd className="hidden rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-flex">
            ESC
          </kbd>
        </div>

        <div
          id={listboxId}
          role="listbox"
          aria-label="Kết quả tìm kiếm nhanh"
          className={items.length > 0 ? "max-h-80 space-y-1 overflow-y-auto p-2" : "sr-only"}
        >
          {items.map((item, idx) => {
            const isSelected = idx === safeActiveIndex;
            return (
              <div
                key={item.id}
                id={`cmd-opt-${item.id}`}
                role="option"
                tabIndex={-1}
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => executeItem(item)}
                className={cn(
                  "flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  isSelected
                    ? "bg-[var(--surface-blue)] text-[var(--ink-blue)]"
                    : "text-foreground hover:bg-muted/70",
                )}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-lg",
                      isSelected ? "bg-primary/15 text-[var(--ink-blue)]" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {item.icon === "theme" ? (
                      <>
                        <Sun className="size-4 shrink-0 dark:hidden" aria-hidden="true" />
                        <Moon className="hidden size-4 shrink-0 dark:block" aria-hidden="true" />
                      </>
                    ) : (
                      renderItemIcon(item.icon)
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{item.label}</span>
                    {item.subtitle && (
                      <span
                        className={cn(
                          "block truncate text-xs",
                          isSelected ? "text-[var(--ink-blue)]/85" : "text-muted-foreground",
                        )}
                      >
                        {item.subtitle}
                      </span>
                    )}
                  </span>
                </span>
                <ArrowRight
                  className={cn(
                    "size-4 shrink-0 transition-opacity motion-reduce:transition-none",
                    isSelected ? "opacity-100" : "opacity-0",
                  )}
                  aria-hidden="true"
                />
              </div>
            );
          })}
        </div>
        {items.length === 0 && (
          <p role="status" className="px-4 py-8 text-center text-sm text-muted-foreground">
            {loading
              ? "Đang tìm khóa học phù hợp..."
              : searchState.error
                ? "Không thể tải danh sách khóa học lúc này."
                : "Không tìm thấy kết quả phù hợp."}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
          <span>↑↓ để chọn · Enter để mở</span>
          <span>Ctrl+K / Cmd+K để đóng mở nhanh</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
