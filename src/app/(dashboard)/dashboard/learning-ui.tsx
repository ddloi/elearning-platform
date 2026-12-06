import Link from 'next/link';
import { ArrowRight, BookOpen, CircleAlert } from 'lucide-react';
import type { EnrolledCourseWithProgress } from '@/hooks/use-enrollments';

export function lessonHref(item: EnrolledCourseWithProgress): string {
  const course = item.course;
  if (!course) return '/my-courses';
  const current = course.lessons?.find(lesson => String(lesson.id) === String(item.progress?.currentLessonId) || lesson.slug === item.progress?.currentLessonId);
  const slug = current?.slug ?? course.lessons?.[0]?.slug;
  return slug ? `/learn/${course.slug}/${slug}` : `/courses/${course.slug}`;
}

export function LearningSkeleton() {
  return <div role="status" className="space-y-4"><span className="sr-only">Đang tải khóa học…</span>{[1, 2, 3].map(i => <div key={i} className="h-28 rounded-2xl bg-muted motion-safe:animate-pulse" />)}</div>;
}

export function LearningError({ message }: { message: string }) {
  return <div role="alert" className="flex items-start gap-3 rounded-2xl border border-destructive/25 bg-destructive/5 p-5"><CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" /><div><p className="font-semibold">Chưa tải được dữ liệu học tập</p><p className="mt-1 text-sm text-muted-foreground">{message}</p><button type="button" onClick={() => window.location.reload()} className="mt-2 min-h-10 text-sm font-semibold text-primary underline underline-offset-4">Tải lại trang</button></div></div>;
}

export function LearningRow({ item }: { item: EnrolledCourseWithProgress }) {
  if (!item.course) return <div className="rounded-2xl border border-border p-5 text-sm text-muted-foreground">Khóa học này tạm thời chưa tải được. Vui lòng thử lại sau.</div>;
  return <Link href={lessonHref(item)} className="group flex items-center gap-4 rounded-2xl border border-border bg-background p-4 transition-colors hover:border-primary/40 sm:p-5">
    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--surface-blue)] text-[var(--ink-blue)]"><BookOpen className="size-6" /></span>
    <div className="min-w-0 flex-1"><p className="mb-1 text-xs text-muted-foreground">{item.course.category?.name ?? 'Khóa học'}</p><h3 className="line-clamp-2 text-sm font-semibold group-hover:text-primary sm:text-base">{item.course.title}</h3><div className="mt-3 flex items-center gap-3"><div role="progressbar" aria-label={`Tiến độ ${item.course.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={item.progressPercent} className="h-1.5 max-w-64 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${item.progressPercent}%` }} /></div><span className="text-xs font-semibold text-muted-foreground">{item.progressPercent}%</span></div></div>
    <ArrowRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 motion-reduce:transform-none" />
  </Link>;
}
