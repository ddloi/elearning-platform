import Link from "next/link";
import { BookOpen, Compass, Home } from "lucide-react";

export default function NotFound() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center gap-4 px-6 py-20 text-center"
    >
      <div className="flex size-16 items-center justify-center rounded-2xl bg-[var(--surface-blue)] text-[var(--ink-blue)]">
        <BookOpen className="size-8" aria-hidden="true" />
      </div>
      <p className="text-sm font-semibold text-primary">404</p>
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        Không tìm thấy trang này
      </h1>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
        Liên kết bạn mở có thể đã thay đổi hoặc không còn tồn tại trên EduFlow.
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Home className="size-4" aria-hidden="true" />
          Về trang chủ
        </Link>
        <Link
          href="/courses"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-5 text-sm font-semibold text-foreground hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Compass className="size-4" aria-hidden="true" />
          Khám phá khóa học
        </Link>
      </div>
    </main>
  );
}
