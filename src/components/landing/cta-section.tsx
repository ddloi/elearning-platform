import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";

export function CTASection() {
  return (
    <section className="px-4 pb-16 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 rounded-3xl bg-primary p-8 text-primary-foreground sm:p-12 md:flex-row md:items-center">
        <div>
          <Sparkles className="mb-5 size-7" aria-hidden="true" />
          <h2 className="max-w-xl text-3xl font-bold tracking-tight sm:text-4xl">
            Điều tiếp theo bạn học
            <br />
            có thể mở ra điều bất ngờ.
          </h2>
          <p className="mt-4 text-primary-foreground/90">
            Bắt đầu bằng một chủ đề bạn thật sự yêu thích.
          </p>
        </div>
        <Link
          href="/courses"
          className="inline-flex min-h-12 shrink-0 items-center gap-3 rounded-xl bg-white px-6 font-bold text-[oklch(0.4_0.18_265)] transition-transform hover:-translate-y-0.5 motion-reduce:transform-none"
        >
          Tìm khóa học của bạn <ArrowUpRight className="size-5" />
        </Link>
      </div>
    </section>
  );
}
