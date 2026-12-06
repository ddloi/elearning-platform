import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CourseCard } from "@/components/course/course-card";
import type { CourseCard as CourseCardType } from "@/types";

export function FeaturedCoursesClient({
  courses,
}: {
  courses: CourseCardType[];
}) {
  return (
    <section
      className="border-y border-border bg-muted/30 py-16 lg:py-20"
      id="featured"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Bắt đầu từ một khóa học.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Tìm chủ đề khiến bạn muốn mở bài học tiếp theo.
            </p>
          </div>
          <Link
            href="/courses"
            className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary hover:underline underline-offset-4"
          >
            Xem tất cả <ArrowUpRight className="size-4" />
          </Link>
        </div>
        {courses.some((course) => course.isDemo) && (
          <p className="mb-5 text-sm text-muted-foreground">
            Danh mục minh họa để bạn khám phá trải nghiệm học tập.
          </p>
        )}
        {courses.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center">
            <p className="text-muted-foreground">
              Danh sách khóa học chưa sẵn sàng. Bạn có thể thử lại trong mục
              khám phá.
            </p>
            <Link
              href="/courses"
              className="mt-4 inline-block font-semibold text-primary underline"
            >
              Mở danh sách khóa học
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
