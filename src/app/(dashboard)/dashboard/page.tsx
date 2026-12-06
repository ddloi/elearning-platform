'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowRight, Award, BookOpen, Check, Heart, Play, Sparkles } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useEnrollments, type EnrolledCourseWithProgress } from '@/hooks/use-enrollments';
import { parseFirestoreDate } from '@/services/firebase/enrollment.service';
import { getLastVisitedLessonSlug, resolveResumeLesson } from '@/lib/learning-resume';
import { useFavoritesStore } from '@/stores/favorites-store';
import { coursesApi } from '@/services/api/courses.api';
import { CourseGrid } from '@/components/course/course-grid';
import type { CourseCard } from '@/types';
import { LearningError, LearningRow, LearningSkeleton, lessonHref } from './learning-ui';

const subscribeNoop = () => () => {};

function accessedAt(item: EnrolledCourseWithProgress): number {
  const date = parseFirestoreDate(item.progress?.lastAccessedAt);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

export default function DashboardOverviewPage() {
  const { user } = useAuthStore();
  const { data, isLoading, error } = useEnrollments();
  const { favoritesByUser } = useFavoritesStore();
  const [favoriteCourses, setFavoriteCourses] = useState<CourseCard[]>([]);
  const [favoriteError, setFavoriteError] = useState(false);
  const [loadingFavorites, setLoadingFavorites] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadFavorites() {
      setLoadingFavorites(true);
      setFavoriteError(false);
      try {
        const slugs = favoritesByUser[user?.uid ?? 'guest'] ?? [];
        const results = await Promise.all(slugs.map(slug => coursesApi.getCourseBySlug(slug)));
        if (active) setFavoriteCourses(results.filter((course): course is NonNullable<typeof course> => Boolean(course)) as unknown as CourseCard[]);
      } catch { if (active) setFavoriteError(true); }
      finally { if (active) setLoadingFavorites(false); }
    }
    void loadFavorites();
    return () => { active = false; };
  }, [favoritesByUser, user?.uid]);

  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const ongoing = data.filter(item => item.course && item.progressPercent < 100).sort((a, b) => accessedAt(b) - accessedAt(a));
  const next = ongoing[0];
  const nextLastVisited = mounted && next?.course ? getLastVisitedLessonSlug(next.course.slug, user?.uid) : null;
  const nextLesson = next?.course ? resolveResumeLesson(next.course.lessons, next.progress, nextLastVisited) : null;
  const completed = data.filter(item => item.progressPercent === 100).length;
  const lessons = data.reduce((sum, item) => sum + item.completedLessonCount, 0);
  const favoriteCount = (favoritesByUser[user?.uid ?? 'guest'] ?? []).length;

  return <div className="space-y-8 lg:space-y-10">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 text-sm font-medium text-muted-foreground">Một ngày mới, một điều mới</p><h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Chào {user?.displayName?.split(' ').at(-1) || 'bạn'}, học tiếp nhé!</h1></div><Link href="/courses" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold hover:border-primary hover:text-primary">Khám phá khóa học <ArrowRight className="size-4" /></Link></div>
    {error ? <LearningError message={error} /> : isLoading ? <LearningSkeleton /> : <>
      <section aria-labelledby="continue-heading" className="relative overflow-hidden rounded-3xl bg-[oklch(0.46_0.19_266)] p-6 text-white sm:p-8 lg:p-10">
        <div aria-hidden="true" className="pointer-events-none absolute -right-6 -top-10 size-56 rounded-full border-[32px] border-white/10" />
        <div className="relative max-w-2xl"><span className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-sm"><Sparkles className="size-4" />{next ? 'Tiếp nối hành trình' : completed > 0 ? 'Sẵn sàng cho thử thách mới?' : 'Góc nhỏ cho những bước tiến lớn'}</span><h2 id="continue-heading" className="text-2xl font-bold leading-snug sm:text-3xl">{next?.course?.title ?? (completed > 0 ? 'Bạn đã hoàn thành các khóa học hiện tại.' : 'Bắt đầu với điều khiến bạn tò mò.')}</h2>{nextLesson && <p className="mt-2 text-sm font-medium text-white/95">Bài tiếp theo: {nextLesson.title}</p>}<p className="mt-3 max-w-lg text-sm leading-relaxed text-white/90 sm:text-base">{next ? `${next.completedLessonCount} / ${next.course?.lessons?.length ?? 0} bài học đã hoàn thành. Dành một chút thời gian cho mục tiêu của bạn hôm nay.` : 'Khám phá khóa học phù hợp, lưu lại điều yêu thích và học theo nhịp của riêng mình.'}</p>
        {next && <div className="mt-5 flex max-w-md items-center gap-3"><div role="progressbar" aria-label="Tiến độ khóa đang học" aria-valuenow={next.progressPercent} aria-valuemin={0} aria-valuemax={100} className="h-2 flex-1 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-white" style={{ width: `${next.progressPercent}%` }} /></div><span className="text-sm font-semibold">{next.progressPercent}%</span></div>}
        <Link href={next ? lessonHref(next, nextLastVisited) : '/courses'} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-5 font-semibold text-[oklch(0.34_0.15_264)] transition-transform hover:-translate-y-0.5 motion-reduce:transform-none"><Play className="size-4" />{next ? next.progressPercent > 0 ? 'Tiếp tục học' : 'Bắt đầu bài đầu tiên' : 'Tìm khóa học đầu tiên'}</Link></div>
      </section>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-6 rounded-2xl border border-border bg-background p-5 sm:grid-cols-4 sm:p-6">
        {[{ label: 'Khóa đã đăng ký', value: data.length, icon: BookOpen, tone: 'blue' }, { label: 'Bài đã hoàn thành', value: lessons, icon: Check, tone: 'mint' }, { label: 'Khóa đã hoàn thành', value: completed, icon: Award, tone: 'peach' }, { label: 'Khóa yêu thích', value: favoriteCount, icon: Heart, tone: 'lilac' }].map(({ label, value, icon: Icon, tone }) => <div key={label} className="flex items-center gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `var(--surface-${tone})`, color: `var(--ink-${tone})` }}><Icon className="size-5" /></span><div><dd className="text-2xl font-bold tabular-nums">{value}</dd><dt className="mt-0.5 text-xs text-muted-foreground">{label}</dt></div></div>)}
      </dl>
      {ongoing.length > 0 && <section aria-labelledby="courses-heading"><div className="mb-4 flex items-center justify-between gap-3"><h2 id="courses-heading" className="text-xl font-bold">Trong hành trình của bạn</h2><Link href="/my-courses" className="text-sm font-semibold text-primary hover:underline">Xem tất cả</Link></div><div className="space-y-3">{ongoing.slice(0, 3).map(item => <LearningRow key={item.enrollment.id} item={item} />)}</div></section>}
    </>}
    <section aria-labelledby="favorites-heading"><div className="mb-4 flex items-center gap-2"><Heart className="size-5 text-primary" /><h2 id="favorites-heading" className="text-xl font-bold">Để dành cho lần khám phá tiếp</h2></div>{favoriteError ? <p role="alert" className="rounded-2xl border border-border p-5 text-sm text-muted-foreground">Chưa tải được khóa yêu thích. Bạn thử tải lại trang nhé.</p> : loadingFavorites ? <LearningSkeleton /> : favoriteCourses.length ? <CourseGrid courses={favoriteCourses} /> : <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[var(--surface-peach)] p-6 text-[var(--ink-peach)]"><p className="max-w-lg text-sm leading-relaxed">Thấy một khóa học thú vị? Chạm vào biểu tượng trái tim để lưu lại và tìm nhanh ở đây.</p><Link href="/courses" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold underline underline-offset-4">Khám phá ngay <ArrowRight className="size-4" /></Link></div>}</section>
  </div>;
}
