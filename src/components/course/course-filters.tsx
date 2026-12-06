"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { useCourseStore } from "@/stores/course-store";
import { DIFFICULTY_OPTIONS, SORT_OPTIONS } from "@/lib/constants";
import type { CourseDifficulty } from "@/types";
import { useQuery } from "@tanstack/react-query";
import { coursesApi } from "@/services/api/courses.api";

export function CourseFilters({ onReset }: { onReset?: () => void }) {
  const {
    filters,
    setSearch,
    setCategory,
    setDifficulty,
    setSort,
    resetFilters,
  } = useCourseStore();
  const [draft, setDraft] = useState<{ base: string; value: string } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInput = draft && draft.base === filters.search ? draft.value : filters.search;

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: () => coursesApi.getCategories(),
  });
  const handleReset = onReset ?? resetFilters;
  const hasFilters = Boolean(
    searchInput ||
    filters.search ||
    filters.category ||
    filters.difficulty ||
    filters.sort !== "newest",
  );
  const selectClass =
    "min-h-12 w-full rounded-xl border border-border bg-background px-3 pr-8 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_0.8fr_1fr]">
        <div>
          <label
            htmlFor="course-search"
            className="mb-2 block text-xs font-semibold"
          >
            Tìm kiếm
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-4 size-4 text-muted-foreground"
            />
            <input
              id="course-search"
              type="search"
              placeholder="Tên khóa học, kỹ năng..."
              value={searchInput}
              onChange={(e) => {
                const nextValue = e.target.value;
                setDraft({ base: filters.search, value: nextValue });
                if (timerRef.current) clearTimeout(timerRef.current);
                timerRef.current = setTimeout(() => {
                  setDraft(null);
                  setSearch(nextValue);
                }, 220);
              }}
              className={selectClass + " pl-9"}
            />
          </div>
        </div>
        <div>
          <label
            htmlFor="course-category"
            className="mb-2 block text-xs font-semibold"
          >
            Chủ đề
          </label>
          <select
            id="course-category"
            value={filters.category}
            onChange={(e) => setCategory(e.target.value)}
            className={selectClass}
          >
            <option value="">Tất cả chủ đề</option>
            {categories.map((category) => (
              <option key={category.slug} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="course-level"
            className="mb-2 block text-xs font-semibold"
          >
            Cấp độ
          </label>
          <select
            id="course-level"
            value={filters.difficulty}
            onChange={(e) =>
              setDifficulty(e.target.value as CourseDifficulty | "")
            }
            className={selectClass}
          >
            <option value="">Mọi cấp độ</option>
            {DIFFICULTY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.value === "beginner"
                  ? "Cơ bản"
                  : option.value === "intermediate"
                    ? "Trung cấp"
                    : "Nâng cao"}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="course-sort"
            className="mb-2 block text-xs font-semibold"
          >
            Sắp xếp
          </label>
          <select
            id="course-sort"
            value={filters.sort}
            onChange={(e) => setSort(e.target.value)}
            className={selectClass}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {
                  {
                    newest: "Mới nhất",
                    popular: "Nhiều người học",
                    rating: "Đánh giá cao",
                    "price-asc": "Giá tăng dần",
                    "price-desc": "Giá giảm dần",
                  }[option.value]
                }
              </option>
            ))}
          </select>
        </div>
      </div>
      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            if (timerRef.current) clearTimeout(timerRef.current);
            setDraft(null);
            handleReset();
          }}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-primary hover:bg-primary/5"
        >
          <X className="size-4" /> Xóa tất cả bộ lọc
        </button>
      )}
    </div>
  );
}
