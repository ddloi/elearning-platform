'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertCircle, Home, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    void error;
  }, [error]);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center gap-4 px-6 py-20 text-center"
    >
      <div className="flex size-16 items-center justify-center rounded-2xl bg-[var(--surface-peach)] text-[var(--ink-peach)]">
        <AlertCircle className="size-8" aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
        Có sự cố nhỏ vừa xảy ra
      </h1>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
        Trang này tạm thời chưa thể hiển thị. Bạn hãy thử tải lại hoặc quay về trang chủ nhé.
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
        <Button type="button" onClick={() => reset()} className="min-h-11 gap-2 rounded-xl px-5">
          <RotateCcw className="size-4" aria-hidden="true" />
          Thử lại
        </Button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-5 text-sm font-semibold text-foreground hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Home className="size-4" aria-hidden="true" />
          Về trang chủ
        </Link>
      </div>
    </main>
  );
}
