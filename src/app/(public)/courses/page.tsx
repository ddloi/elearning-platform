"use client";

import { Suspense, useCallback, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, RefreshCw } from "lucide-react";
import { CourseFilters } from "@/components/course/course-filters";
import { CourseGrid } from "@/components/course/course-grid";
import { Pagination } from "@/components/shared/pagination";
import { useCourseStore } from "@/stores/course-store";
import { useCourses } from "@/hooks/use-courses";
import type { CourseQueryParams } from "@/types";

function CoursesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { filters, setCategory, setSearch, setPage, resetFilters } =
    useCourseStore();
  const categoryParam = searchParams.get("category") || "";
  const queryParam = searchParams.get("search") || "";
  useEffect(() => {
    resetFilters();
    if (categoryParam) setCategory(categoryParam);
    if (queryParam) setSearch(queryParam);
  }, [categoryParam, queryParam, setCategory, setSearch, resetFilters]);

  const handleResetFilters = useCallback(() => {
    resetFilters();
    if (categoryParam || queryParam) {
      router.replace("/courses", { scroll: false });
    }
  }, [resetFilters, categoryParam, queryParam, router]);

  const { data, isLoading, isFetching, isError, refetch } = useCourses({
    page: filters.page,
    pageSize: 12,
    search: filters.search,
    category: filters.category,
    difficulty: filters.difficulty || undefined,
    sort: filters.sort as CourseQueryParams["sort"],
  });
  return (
    <div className="min-h-screen pb-20">
      <section className="border-b border-border bg-[var(--surface-lilac)] py-12 text-[var(--ink-lilac)] lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <BookOpen className="size-5" /> Không gian khám phá
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Kỹ năng mới. Khả năng mới.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed">
            Tìm khóa học phù hợp với mục tiêu và nhịp học của bạn. Bắt đầu từ
            điều bạn tò mò nhất.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <CourseFilters onReset={handleResetFilters} />
        {data?.meta.source === "demo" && (
          <p
            role="status"
            className="rounded-xl border border-border bg-muted/50 px-4 py-3 text-sm leading-relaxed text-muted-foreground"
          >
            Bạn đang khám phá danh mục minh họa. Nội dung và học phí mẫu không
            xác nhận khóa học đang mở bán.
          </p>
        )}
        <div
          aria-live="polite"
          aria-atomic="true"
          className="min-h-6 text-sm text-muted-foreground"
        >
          {isLoading ? (
            "Đang tìm khóa học phù hợp..."
          ) : data ? (
            <>
              <strong className="font-semibold text-foreground">
                {data.meta.pagination?.total || data.data.length}
              </strong>{" "}
              khóa học{isFetching ? " · Đang cập nhật..." : " để bạn khám phá"}
            </>
          ) : null}
        </div>
        {isError ? (
          <div
            role="alert"
            className="rounded-2xl border border-border p-8 text-center"
          >
            <h2 className="text-xl font-bold">Chưa tải được khóa học</h2>
            <p className="mt-3 text-muted-foreground">
              Kiểm tra kết nối và thử lại. Các bộ lọc của bạn vẫn được giữ.
            </p>
            <button
              onClick={() => refetch()}
              className="mx-auto mt-5 flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground"
            >
              <RefreshCw className="size-4" />
              Thử lại
            </button>
          </div>
        ) : (
          <CourseGrid
            courses={data?.data || []}
            isLoading={isLoading}
            skeletonCount={12}
            onReset={handleResetFilters}
          />
        )}
        {data?.meta.pagination && data.meta.pagination.pageCount > 1 && (
          <Pagination
            currentPage={data.meta.pagination.page}
            totalPages={data.meta.pagination.pageCount}
            onPageChange={(page) => {
              setPage(page);
              document.getElementById("course-search")?.focus();
            }}
          />
        )}
      </div>
    </div>
  );
}

export default function CoursesPage() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          className="min-h-[60vh] px-6 py-20 text-center text-muted-foreground"
        >
          Đang mở không gian khám phá...
        </div>
      }
    >
      <CoursesContent />
    </Suspense>
  );
}
