import Link from "next/link";
import { PlayCircle, Lock, ChevronDown } from "lucide-react";

interface LessonItem {
  id: number;
  title: string;
  slug: string;
  duration: number;
  order: number;
  isFree: boolean;
  chapter?: string;
}

export function Curriculum({
  lessons = [],
  courseSlug,
}: {
  lessons?: LessonItem[];
  courseSlug?: string;
}) {
  const chapters: Record<string, LessonItem[]> = {};
  [...lessons]
    .sort((a, b) => a.order - b.order)
    .forEach((lesson) => {
      (chapters[lesson.chapter || "Nội dung khóa học"] ||= []).push(lesson);
    });
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-2xl font-bold tracking-tight">
          Bạn sẽ học những gì?
        </h2>
        <p className="text-sm text-muted-foreground">
          {Object.keys(chapters).length} chương · {lessons.length} bài học
        </p>
      </div>
      {lessons.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-7 text-center text-muted-foreground">
          Nội dung đang được giảng viên cập nhật.
        </p>
      ) : (
        <div className="space-y-3">
          {Object.entries(chapters).map(([title, chapter], i) => (
            <details
              key={title}
              open={i === 0}
              className="group overflow-hidden rounded-xl border border-border"
            >
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 bg-muted/40 px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                <span>
                  {title}
                  <span className="ml-3 text-xs font-normal text-muted-foreground">
                    {chapter.length} bài
                  </span>
                </span>
                <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
              </summary>
              <ul className="divide-y divide-border px-5">
                {chapter.map((lesson) => (
                  <li
                    key={lesson.id}
                    className="flex items-center justify-between gap-4 py-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {lesson.isFree ? (
                      {lesson.isFree && courseSlug ? (
                        <Link
                          href={"/learn/" + courseSlug + "/" + lesson.slug}
                          className="text-primary transition-transform hover:scale-110"
                          aria-label={`Học thử ${lesson.title}`}
                        >
                          <PlayCircle className="size-4 shrink-0" />
                        </Link>
                      ) : lesson.isFree ? (
                        <PlayCircle className="size-4 shrink-0 text-primary" />
                      ) : (
                        <Lock className="size-4 shrink-0 text-muted-foreground" />
                      )}
                      {lesson.isFree && courseSlug ? (
                        <Link
                          href={"/learn/" + courseSlug + "/" + lesson.slug}
                          className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                        >
                          {lesson.title}
                        </Link>
                      ) : (
                        <span className="text-sm">{lesson.title}</span>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
                      {lesson.isFree && (
                        <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
                      {lesson.isFree && courseSlug ? (
                        <Link
                          href={"/learn/" + courseSlug + "/" + lesson.slug}
                          className="rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                        >
                          Học thử
                        </Link>
                      ) : lesson.isFree ? (
                        <span className="rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                          Học thử
                        </span>
                      )}
                      ) : null}
                      {lesson.duration > 0 && (
                        <span className="text-xs text-muted-foreground">
                          {Math.floor(lesson.duration)} phút
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
