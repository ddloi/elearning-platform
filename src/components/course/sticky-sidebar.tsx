"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Heart,
  Loader2,
  BookOpen,
  Clock,
  ArrowRight,
  Info,
  PlayCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPrice, formatDuration } from "@/lib/utils";
import { CourseCover } from "./course-card";
import type { Course } from "@/types";
import { useAuthStore } from "@/stores/auth-store";
import { enrollmentService } from "@/services/firebase/enrollment.service";
import { useFavoritesStore } from "@/stores/favorites-store";

export function StickySidebar({ course }: { course: Course }) {
  const router = useRouter();
  const { user } = useAuthStore();
  const { isFavorite, toggleFavorite } = useFavoritesStore();
  const favorite = isFavorite(course.slug, user?.uid || "guest");
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState("");
  const firstFreeLesson =
    course.lessons?.find((l) => l.isFree) ||
    (course.isDemo && course.lessons && course.lessons.length > 0
      ? course.lessons[0]
      : undefined);
  const {
    data: enrolled = false,
    isLoading: loading,
    error: enrollmentError,
  } = useQuery({
    queryKey: ["course-enrollment", user?.uid, course.slug],
    queryFn: () => enrollmentService.checkEnrollment(user!.uid, course.slug),
    enabled: Boolean(user),
  });
  const displayError =
    error ||
    (enrollmentError
      ? "Chưa kiểm tra được trạng thái ghi danh. Vui lòng thử lại."
      : "");

  async function handleEnroll() {
    setError("");
    if (!user) {
      router.push(
        "/login?redirect=" + encodeURIComponent("/courses/" + course.slug),
      );
      return;
    }
    if (enrolled) {
      const firstLesson = course.lessons?.[0];
      router.push(
        firstLesson
          ? `/learn/${course.slug}/${firstLesson.slug}`
          : `/learn/${course.slug}`
      );
      return;
    }
    if (course.price > 0) {
    if (course.isDemo || course.price > 0) {
      router.push("/checkout/" + course.slug);
      return;
    }
    setEnrolling(true);
    try {
      await enrollmentService.enrollUser(user.uid, course.slug);
      const firstLesson = course.lessons?.[0];
      router.push(
        firstLesson
          ? `/learn/${course.slug}/${firstLesson.slug}`
          : `/learn/${course.slug}`
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Chưa ghi danh được. Vui lòng thử lại.",
      );
    } finally {
      setEnrolling(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <CourseCover course={course} className="hidden lg:flex" />
      <div className="p-6">
        {course.isDemo && (
          <div className="mb-5 flex gap-2 rounded-xl bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" />
            <p>
              Khóa học minh họa. Giá và nội dung dùng để trải nghiệm danh mục,
              không xác nhận giao dịch thật.
              Khóa học minh họa. Bạn có thể ghi danh để trải nghiệm đầy đủ giao diện, nội dung bài học và tiến độ học tập.
            </p>
          </div>
        )}
        <div className="mb-5">
          <p className="text-sm text-muted-foreground">
            Học phí khóa học{course.isDemo ? " · minh họa" : ""}
          </p>
          <p className="mt-1 text-3xl font-extrabold tracking-tight">
            {course.price === 0 ? "Miễn phí" : formatPrice(course.price)}
            {course.isDemo ? "Miễn phí trải nghiệm" : course.price === 0 ? "Miễn phí" : formatPrice(course.price)}
          </p>
        </div>
        <Button
          onClick={handleEnroll}
          disabled={loading || enrolling}
          className="h-12 w-full rounded-xl font-semibold"
        >
          {loading || enrolling ? (
            <Loader2 className="mr-2 size-4 animate-spin motion-reduce:animate-none" />
          ) : null}
          {loading
            ? "Đang kiểm tra..."
            : enrolling
              ? "Đang ghi danh..."
              : enrolled
                ? "Tiếp tục học"
                : course.isDemo
                  ? "Xem lựa chọn ghi danh"
                  ? "Ghi danh trải nghiệm"
                  : course.price === 0
                    ? "Ghi danh miễn phí"
                    : "Đăng ký khóa học"}
          {!loading && !enrolling && <ArrowRight className="ml-2 size-4" />}
        </Button>
        {firstFreeLesson && !enrolled && (
          <Link
            href={`/learn/${course.slug}/${firstFreeLesson.slug}`}
            className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/5 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
          >
            <PlayCircle className="size-4" />
            Học thử bài giảng miễn phí
          </Link>
        )}
        {displayError && (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-destructive/10 p-3 text-sm leading-relaxed text-destructive"
          >
            {displayError}
          </p>
        )}
        <button
          onClick={() => toggleFavorite(course.slug, user?.uid || "guest")}
          aria-pressed={favorite}
          className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border text-sm font-medium hover:bg-muted"
        >
          <Heart
            className={
              "size-4 " + (favorite ? "fill-primary text-primary" : "")
              "size-4 " +
              (favorite
                ? "fill-destructive text-destructive"
                : "text-muted-foreground")
            }
          />
          {favorite ? "Đã lưu vào yêu thích" : "Lưu để học sau"}
          {favorite ? "Đã lưu vào danh sách thích" : "Lưu vào danh sách thích"}
        </button>
        <dl className="mt-6 space-y-4 border-t border-border pt-5 text-sm">
          <div className="flex items-center gap-3">
            <BookOpen className="size-4 text-muted-foreground" />
            <dt className="sr-only">Nội dung</dt>
            <dd>{course.lessons?.length || 0} bài học</dd>
          </div>
          {course.duration > 0 && (
            <div className="flex items-center gap-3">
              <Clock className="size-4 text-muted-foreground" />
              <dt className="sr-only">Thời lượng</dt>
              <dd>{formatDuration(course.duration)} nội dung học</dd>
            </div>
          )}
        </dl>
        <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
          Xem nội dung và các bài học thử trước khi quyết định ghi danh.
        </p>
        <div className="mt-6 space-y-3 border-t border-border pt-6 text-sm text-muted-foreground">
          <p className="flex items-center gap-2">
            <BookOpen className="size-4 text-primary" />
            {course.lessons?.length || 0} bài học trong chương trình
          </p>
          <p className="flex items-center gap-2">
            <Clock className="size-4 text-primary" />
            {formatDuration(course.duration)} thời lượng học tập
          </p>
        </div>
      </div>
    </div>
  );
}
