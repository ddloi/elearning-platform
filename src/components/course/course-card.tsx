"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Clock, Heart, Star } from "lucide-react";
import type { CourseCard as CourseCardType } from "@/types";
import { cn, formatPrice, formatDuration } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { useFavoritesStore } from "@/stores/favorites-store";

const themes = [
  {
    surface: "bg-[oklch(0.91_0.07_260)]",
    ink: "text-[oklch(0.34_0.15_260)]",
    fill: "#5276d9",
    light: "#f0f4ff",
  },
  {
    surface: "bg-[oklch(0.9_0.07_310)]",
    ink: "text-[oklch(0.34_0.12_310)]",
    fill: "#a068c0",
    light: "#f8effc",
  },
  {
    surface: "bg-[oklch(0.91_0.07_155)]",
    ink: "text-[oklch(0.3_0.08_155)]",
    fill: "#3f9976",
    light: "#eafff4",
  },
  {
    surface: "bg-[oklch(0.91_0.07_65)]",
    ink: "text-[oklch(0.35_0.1_50)]",
    fill: "#ca7a4a",
    light: "#fff2e8",
  },
];

const difficultyLabels = {
  beginner: "Cơ bản",
  intermediate: "Trung cấp",
  advanced: "Nâng cao",
};

/** Shared cover renders real thumbnails when supplied; otherwise a local vector topic cover. */
export function CourseCover({
  course,
  className,
}: {
  course: CourseCardType;
  className?: string;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const category = course.category?.slug || course.slug;
  const index =
    [...category].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) %
    themes.length;
  const theme = themes[index];
  const image = course.thumbnail?.url;
  return (
    <div
      className={cn(
        "relative flex aspect-[16/10] overflow-hidden p-5",
        theme.surface,
        theme.ink,
        className,
      )}
    >
      {image && !imageFailed ? (
        <Image
          src={image}
          onError={() => setImageFailed(true)}
          alt=""
          loading="lazy"
          fill
          unoptimized
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <>
          <span className="relative z-10 max-w-[75%] text-sm font-bold">
            {course.category?.name || "Khám phá điều mới"}
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 260 140"
            className="absolute bottom-0 left-0 h-[85%] w-full"
          >
            {index === 1 ? (
              <>
                <circle cx="100" cy="80" r="50" fill={theme.fill} />
                <rect
                  x="110"
                  y="40"
                  width="80"
                  height="80"
                  rx="16"
                  fill={theme.light}
                  transform="rotate(12 150 80)"
                />
                <path d="M150 60l25 40h-50z" fill={theme.fill} />
                <circle cx="206" cy="104" r="13" fill="#f2b475" />
              </>
            ) : index === 2 ? (
              <>
                <path d="M45 119H220" stroke={theme.fill} strokeWidth="3" />
                <rect
                  x="60"
                  y="83"
                  width="28"
                  height="35"
                  rx="6"
                  fill={theme.fill}
                />
                <rect
                  x="102"
                  y="56"
                  width="28"
                  height="62"
                  rx="6"
                  fill={theme.fill}
                />
                <rect
                  x="144"
                  y="32"
                  width="28"
                  height="86"
                  rx="6"
                  fill={theme.fill}
                />
                <circle cx="200" cy="48" r="20" fill={theme.light} />
                <path
                  d="M189 49l8 8 15-17"
                  stroke={theme.fill}
                  strokeWidth="4"
                  fill="none"
                />
              </>
            ) : (
              <>
                <rect
                  x="48"
                  y="34"
                  width="166"
                  height="93"
                  rx="12"
                  fill={theme.fill}
                />
                <rect
                  x="58"
                  y="49"
                  width="146"
                  height="68"
                  rx="6"
                  fill={theme.light}
                />
                <path
                  d="M104 67L88 82l16 15m50-30l16 15-16 15m-23-33l-9 37"
                  stroke={theme.fill}
                  strokeWidth="6"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="218" cy="40" r="16" fill="#fae8a1" />
              </>
            )}
          </svg>
        </>
      )}
    </div>
  );
}

const subscribeNoop = () => () => {};

export function CourseCard({
  course,
  className,
}: {
  course: CourseCardType;
  className?: string;
}) {
  const userId = useAuthStore((s) => s.user?.uid ?? "guest");
  const favorites = useFavoritesStore((s) => s.favoritesByUser[userId]);
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const favorite = mounted && Boolean(favorites?.includes(course.slug));
  const hasReviews = course.totalReviews > 0 && !course.isDemo;
  return (
    <div
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg motion-reduce:transform-none",
        className,
      )}
    >
      <div className="relative">
        <Link
          href={"/courses/" + course.slug}
          tabIndex={-1}
          aria-hidden="true"
          className="block"
        >
          <CourseCover course={course} />
        </Link>
        {course.isDemo && (
          <span className="pointer-events-none absolute right-3 top-3 rounded-md bg-white px-2 py-1 text-[10px] font-bold text-slate-700">
            Minh họa
          </span>
        )}
        <button
          type="button"
          onClick={() => toggleFavorite(course.slug, userId)}
          aria-pressed={favorite}
          aria-label={
            favorite
              ? `Bỏ lưu khóa học ${course.title}`
              : `Lưu khóa học ${course.title}`
          }
          className="absolute bottom-3 right-3 z-10 flex size-11 items-center justify-center rounded-full border border-border bg-background/90 text-foreground shadow-sm transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Heart
            className={cn(
              "size-4",
              favorite ? "fill-rose-500 text-rose-500" : "",
            )}
            aria-hidden="true"
          />
        </button>
      </div>
      <Link
        href={"/courses/" + course.slug}
        className="flex flex-1 flex-col p-5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      >
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="rounded-md bg-muted px-2 py-1">
              {difficultyLabels[course.difficulty] || "Cơ bản"}
            </span>
            {course.duration > 0 && (
              <span className="flex items-center gap-1">
                <Clock className="size-3.5" />
                {formatDuration(course.duration)}
              </span>
            )}
          </div>
          <h3 className="line-clamp-2 text-base font-bold leading-relaxed group-hover:text-primary">
            {course.title}
          </h3>
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {course.shortDescription ||
              "Khám phá nội dung và bắt đầu hành trình học của bạn."}
          </p>
          <p className="mb-4 mt-4 text-xs text-muted-foreground">
            {course.instructor?.name ||
              course.instructor?.username ||
              "Giảng viên EduFlow"}
          </p>
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-4">
            <div>
              <p className="font-bold text-foreground">
                {course.price === 0 ? "Miễn phí" : formatPrice(course.price)}
              </p>
              {hasReviews && (
                <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <Star className="size-3 fill-[oklch(0.77_0.16_75)] text-[oklch(0.5_0.13_65)]" />
                  {course.averageRating.toFixed(1)} · {course.totalReviews} đánh
                  giá
                </span>
              )}
            </div>
            <span className="flex size-9 items-center justify-center rounded-full bg-muted text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <ArrowUpRight className="size-4" />
            </span>
          </div>
      </Link>
    </div>
  );
}
