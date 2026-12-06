import Link from "next/link";
import { ChevronRight, Clock, BookOpen } from "lucide-react";
import type { CourseCard } from "@/types";
import { formatDuration } from "@/lib/utils";

export function CourseDetailHero({ course }: { course: CourseCard }) {
  return (
    <section className="border-b border-border bg-[var(--surface-blue)] py-10 text-[var(--ink-blue)] lg:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Đường dẫn"
          className="mb-6 flex flex-wrap items-center gap-2 text-sm"
        >
          <Link href="/courses" className="hover:underline">
            Khóa học
          </Link>
          <ChevronRight className="size-4" aria-hidden="true" />
          <span>{course.category?.name || "Khám phá"}</span>
        </nav>
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-lg bg-background px-3 py-1.5 text-sm font-semibold text-foreground">
            <BookOpen className="size-4" />
            {{
              beginner: "Cơ bản",
              intermediate: "Trung cấp",
              advanced: "Nâng cao",
            }[course.difficulty] || "Cơ bản"}
          </span>
          <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            {course.title}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed sm:text-lg">
            {course.shortDescription}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
            <span>
              Giảng viên:{" "}
              <strong>
                {course.instructor?.name ||
                  course.instructor?.username ||
                  "EduFlow"}
              </strong>
            </span>
            {course.duration > 0 && (
              <span className="flex items-center gap-2">
                <Clock className="size-4" />
                {formatDuration(course.duration)}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
