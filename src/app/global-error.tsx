'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-background text-foreground antialiased">
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4 px-6 py-20 text-center"
        >
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Hệ thống tạm gián đoạn
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            Đã có lỗi không mong muốn xảy ra khi tải ứng dụng. Vui lòng thử tải lại trang.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-2 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Tải lại trang
          </button>
        </main>
      </body>
    </html>
  );
}
