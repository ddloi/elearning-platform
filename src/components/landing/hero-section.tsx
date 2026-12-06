"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  BookOpen,
  Code2,
  Palette,
  Search,
  Sparkles,
} from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";

/** A learning-first welcome with a locally rendered, accessible course illustration. */
export function HeroSection() {
  const { isAuthenticated } = useAuthStore();
  return (
    <section className="overflow-hidden bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-2 text-sm font-semibold text-primary">
              <Sparkles className="size-4" aria-hidden="true" /> Một chút tò mò.
              Một bước tiến mới.
            </span>
            <h1 className="mt-7 max-w-xl text-[2.75rem] font-extrabold leading-[1.12] tracking-[-0.035em] text-foreground sm:text-6xl lg:text-[4.25rem]">
              Hôm nay học
              <br />
              một điều{" "}
              <span className="relative inline-block text-primary">
                mới.
                <svg
                  aria-hidden="true"
                  viewBox="0 0 150 12"
                  className="absolute -bottom-2 left-0 h-3 w-full text-[oklch(0.78_0.15_65)]"
                >
                  <path
                    d="M4 8Q70 0 146 6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
            <p className="mt-7 max-w-lg text-lg leading-relaxed text-muted-foreground">
              Biến điều bạn muốn biết thành điều bạn làm được. Khám phá khóa
              học, học theo nhịp riêng và nhìn thấy mình tiến bộ mỗi ngày.
            </p>
            <form
              action="/courses"
              className="mt-8 flex max-w-xl items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-sm"
              role="search"
            >
              <Search
                className="ml-3 size-5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <label className="sr-only" htmlFor="hero-search">
                Bạn muốn học gì?
              </label>
              <input
                id="hero-search"
                name="search"
                type="search"
                placeholder="Bạn muốn học gì hôm nay?"
                className="min-w-0 flex-1 bg-transparent px-1 py-3 text-sm outline-none placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                aria-label="Tìm khóa học"
              >
                <ArrowRight className="size-5" />
              </button>
            </form>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <span className="text-muted-foreground">Thử khám phá:</span>
              <Link
                className="font-medium underline decoration-border underline-offset-4 hover:text-primary"
                href="/courses?search=React"
              >
                React
              </Link>
              <Link
                className="font-medium underline decoration-border underline-offset-4 hover:text-primary"
                href="/courses?search=Figma"
              >
                Figma
              </Link>
              <Link
                className="font-medium underline decoration-border underline-offset-4 hover:text-primary"
                href="/courses?search=Python"
              >
                Python
              </Link>
            </div>
            <Link
              href={isAuthenticated ? "/my-courses" : "/courses"}
              className="mt-8 inline-flex min-h-11 items-center gap-2 font-semibold text-primary hover:underline underline-offset-4"
            >
              {isAuthenticated
                ? "Tiếp tục hành trình học của bạn"
                : "Khám phá tất cả khóa học"}{" "}
              <ArrowUpRight className="size-4" />
            </Link>
          </div>
          <div
            className="relative mx-auto w-full max-w-xl"
            aria-label="Minh họa những kỹ năng có thể khám phá trên EduFlow"
          >
            <div className="relative overflow-hidden rounded-[2.5rem] bg-[oklch(0.48_0.22_265)] px-6 pb-7 pt-9 text-white sm:px-10 sm:pb-10 sm:pt-12">
              <div
                aria-hidden="true"
                className="absolute -right-12 -top-12 size-48 rounded-full border-[28px] border-white/10"
              />
              <div className="relative flex items-center justify-between">
                <span className="text-lg font-bold">
                  Không gian của những ý tưởng
                </span>
                <Sparkles
                  aria-hidden="true"
                  className="ml-3 size-7 shrink-0 text-[oklch(0.86_0.17_90)]"
                />
              </div>
              <div className="relative mt-8 grid grid-cols-2 gap-4">
                <Link
                  href="/courses?category=web-development"
                  className="group col-span-2 rounded-2xl bg-[oklch(0.94_0.05_155)] p-5 text-[oklch(0.24_0.04_265)] transition-transform duration-200 hover:-translate-y-1 motion-reduce:transform-none"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      <Code2 className="size-5" /> Lập trình
                    </span>
                    <ArrowUpRight className="size-5" />
                  </div>
                  <svg
                    viewBox="0 0 360 130"
                    className="mt-4 w-full"
                    role="img"
                    aria-label="Minh họa cửa sổ lập trình và trang web"
                  >
                    <rect
                      x="6"
                      y="4"
                      width="218"
                      height="120"
                      rx="12"
                      fill="#193d38"
                    />
                    <circle cx="22" cy="20" r="4" fill="#f5bba7" />
                    <circle cx="36" cy="20" r="4" fill="#f9da75" />
                    <circle cx="50" cy="20" r="4" fill="#8acbb2" />
                    <path
                      d="M25 46h55M40 62h108M40 78h77M25 94h45"
                      stroke="#b6ead2"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                    <rect
                      x="188"
                      y="37"
                      width="166"
                      height="88"
                      rx="10"
                      fill="#fff"
                      stroke="#193d38"
                      strokeWidth="2"
                    />
                    <rect
                      x="200"
                      y="49"
                      width="142"
                      height="12"
                      rx="4"
                      fill="#e7ebf4"
                    />
                    <rect
                      x="200"
                      y="72"
                      width="48"
                      height="40"
                      rx="6"
                      fill="#7394f5"
                    />
                    <path
                      d="M262 79h65M262 93h48M262 107h57"
                      stroke="#9aa8c2"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  </svg>
                  <p className="mt-3 text-xl font-bold">
                    Từ ý tưởng đến sản phẩm.
                  </p>
                </Link>
                <Link
                  href="/courses?category=ui-ux-design"
                  className="rounded-2xl bg-[oklch(0.88_0.08_310)] p-5 text-[oklch(0.26_0.07_305)] transition-transform duration-200 hover:-translate-y-1 motion-reduce:transform-none"
                >
                  <div className="flex items-center justify-between">
                    <Palette className="size-6" />
                    <ArrowUpRight className="size-4" />
                  </div>
                  <div aria-hidden="true" className="my-5 flex -space-x-3">
                    <span className="size-10 rounded-full bg-[#ad6bcc]" />
                    <span className="size-10 rounded-full bg-[#ffb899]" />
                    <span className="size-10 rounded-full bg-[#fae88d]" />
                  </div>
                  <p className="font-bold">Thiết kế & sáng tạo</p>
                </Link>
                <Link
                  href="/courses?category=data-science-ai"
                  className="rounded-2xl bg-[oklch(0.9_0.07_65)] p-5 text-[oklch(0.28_0.06_40)] transition-transform duration-200 hover:-translate-y-1 motion-reduce:transform-none"
                >
                  <div className="flex items-center justify-between">
                    <BookOpen className="size-6" />
                    <ArrowUpRight className="size-4" />
                  </div>
                  <div
                    aria-hidden="true"
                    className="my-5 flex h-10 items-end gap-2"
                  >
                    <span className="h-4 w-5 rounded-t bg-[#dc825b]" />
                    <span className="h-7 w-5 rounded-t bg-[#b65d41]" />
                    <span className="h-10 w-5 rounded-t bg-[#81412e]" />
                    <span className="h-8 w-5 rounded-t bg-[#dc825b]" />
                  </div>
                  <p className="font-bold">Dữ liệu & AI</p>
                </Link>
              </div>
              <p className="relative mt-6 text-sm text-white/90">
                Chọn điều bạn thích. Bắt đầu từ điều cơ bản.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
