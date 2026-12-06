'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, BookOpen, CheckCircle2, Heart, Play, RotateCcw, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useEnrollments, type EnrolledCourseWithProgress } from '@/hooks/use-enrollments';
import { useAuthStore } from '@/stores/auth-store';
import { useFavoritesStore } from '@/stores/favorites-store';
import { coursesApi } from '@/services/api/courses.api';
import { CourseGrid } from '@/components/course/course-grid';
import type { CourseCard } from '@/types';
import { enrollmentService } from '@/services/firebase/enrollment.service';
import { cn } from '@/lib/utils';
import { LearningError, LearningSkeleton, lessonHref } from '../dashboard/learning-ui';

const EMPTY_SLUGS: string[] = [];

function EnrolledCourseCard({ item, onReset }: { item: EnrolledCourseWithProgress; onReset: (id: string) => Promise<void> }) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState('');
  if (!item.course) return <div className="rounded-2xl border border-border bg-background p-5 text-sm text-muted-foreground">Chưa tải được nội dung khóa học này. Vui lòng thử lại sau.</div>;
  const course = item.course;
  async function reset() {
    setResetting(true); setError('');
    try { await onReset(item.enrollment.courseId); setConfirmReset(false); }
    catch (err) { setError(err instanceof Error ? err.message : 'Chưa thể đặt lại tiến độ. Vui lòng thử lại.'); }
    finally { setResetting(false); }
  }
  return <article className="overflow-hidden rounded-2xl border border-border bg-background transition-colors hover:border-primary/30">
    <div className="flex flex-col sm:flex-row"><div className="flex min-h-28 items-center gap-4 bg-[var(--surface-lilac)] p-5 text-[var(--ink-lilac)] sm:w-40 sm:flex-col sm:justify-center sm:text-center"><BookOpen className="size-9 shrink-0" /><span className="text-xs font-semibold">{course.category?.name ?? 'Khám phá kiến thức'}</span></div>
      <div className="min-w-0 flex-1 p-5"><div className="flex flex-wrap items-start justify-between gap-2"><h2 className="max-w-2xl text-lg font-bold leading-snug"><Link href={lessonHref(item)} className="hover:text-primary">{course.title}</Link></h2>{item.progressPercent === 100 && <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-mint)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-mint)]"><CheckCircle2 className="size-3.5" />Hoàn thành</span>}</div><p className="mt-1 text-sm text-muted-foreground">{course.instructor?.name ?? 'Giảng viên EduFlow'}</p>
      <div className="mt-5 flex justify-between gap-3 text-xs text-muted-foreground"><span>{item.completedLessonCount} / {course.lessons?.length ?? 0} bài học</span><span className="font-semibold text-primary">{item.progressPercent}%</span></div><div role="progressbar" aria-label={`Tiến độ ${course.title}`} aria-valuenow={item.progressPercent} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${item.progressPercent}%` }} /></div>
      <div className="mt-5 flex flex-wrap items-center gap-2"><Link href={lessonHref(item)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"><Play className="size-4" />{item.progressPercent === 0 ? 'Bắt đầu học' : item.progressPercent === 100 ? 'Ôn lại bài học' : 'Tiếp tục học'}</Link>{item.progressPercent === 100 && <Link href={`/certificates/${course.slug}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-medium hover:bg-muted"><Award className="size-4" />Xem chứng chỉ</Link>}{item.progressPercent > 0 && !confirmReset && <button type="button" onClick={() => setConfirmReset(true)} className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm text-muted-foreground hover:text-destructive"><RotateCcw className="size-4" />Học lại từ đầu</button>}</div>
      {confirmReset && <div className="mt-4 rounded-xl bg-muted p-4"><p className="text-sm leading-relaxed">Đặt lại tiến độ về 0? Bạn vẫn giữ quyền truy cập khóa học nhưng danh sách bài đã hoàn thành sẽ được xóa.</p><div className="mt-3 flex flex-wrap gap-2"><Button disabled={resetting} variant="destructive" onClick={reset} className="min-h-11 rounded-xl">{resetting ? 'Đang đặt lại…' : 'Đặt lại tiến độ'}</Button><Button disabled={resetting} variant="outline" onClick={() => setConfirmReset(false)} className="min-h-11 rounded-xl">Giữ tiến độ</Button></div></div>}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      </div></div>
  </article>;
}

export default function MyCoursesPage() {
  const { data, isLoading, error, refetch } = useEnrollments();
  const { user } = useAuthStore();
  const favoritesByUser = useFavoritesStore(s => s.favoritesByUser);
  const favSlugs = favoritesByUser[user?.uid ?? 'guest'] ?? EMPTY_SLUGS;
  const slugsKey = favSlugs.join(',');
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('all');
  const [resetIds, setResetIds] = useState<string[]>([]);
  const [favState, setFavState] = useState<{ key: string; items: CourseCard[]; error: boolean }>({
    key: '',
    items: [],
    error: false,
  });

  useEffect(() => {
    queueMicrotask(() => {
      if (new URLSearchParams(window.location.search).get('tab') === 'favorites') {
        setTab('favorites');
      }
    });
  }, []);

  useEffect(() => {
    if (tab !== 'favorites' || favSlugs.length === 0) return;
    let cancelled = false;
    Promise.all(favSlugs.map(slug => coursesApi.getCourseBySlug(slug)))
      .then(results => {
        if (cancelled) return;
        const items = results.filter((course): course is NonNullable<typeof course> => Boolean(course)) as unknown as CourseCard[];
        setFavState({ key: slugsKey, items, error: false });
      })
      .catch(() => {
        if (!cancelled) setFavState({ key: slugsKey, items: [], error: true });
      });
    return () => {
      cancelled = true;
    };
  }, [tab, favSlugs, slugsKey]);

  const courses = data.map(item => resetIds.includes(item.enrollment.courseId) ? { ...item, progress: null, progressPercent: 0, completedLessonCount: 0 } : item);
  const counts = {
    all: courses.length,
    new: courses.filter(i => i.progressPercent === 0).length,
    active: courses.filter(i => i.progressPercent > 0 && i.progressPercent < 100).length,
    done: courses.filter(i => i.progressPercent === 100).length,
    favorites: favSlugs.length,
  };
  const query = search.trim().toLocaleLowerCase('vi');
  const filtered = courses
    .filter(item => !query || Boolean(item.course && item.course.title.toLocaleLowerCase('vi').includes(query)))
    .filter(item => tab === 'all' || (tab === 'new' && item.progressPercent === 0) || (tab === 'active' && item.progressPercent > 0 && item.progressPercent < 100) || (tab === 'done' && item.progressPercent === 100));
  const loadingFavs = tab === 'favorites' && favSlugs.length > 0 && favState.key !== slugsKey;
  const activeFavs = favState.key === slugsKey ? favState.items : [];
  const filteredFavorites = activeFavs.filter(course => !query || course.title.toLocaleLowerCase('vi').includes(query));
  async function handleReset(id: string) {
    if (!user?.uid) throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    const item = data.find(entry => entry.enrollment.courseId === id);
    await enrollmentService.resetCourseProgress(user.uid, id, { isDemo: item?.course?.isDemo });
    setResetIds(previous => [...previous, id]);
    refetch();
  }
  return <div className="space-y-6"><div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Khóa học của tôi</h1><p className="mt-2 text-sm text-muted-foreground">Mỗi bài học là một bước gần hơn tới mục tiêu của bạn.</p></div><Link href="/courses" className="inline-flex min-h-11 items-center rounded-xl border border-border bg-background px-4 text-sm font-semibold hover:text-primary">Tìm khóa học mới</Link></div>
    <div className="relative max-w-lg"><Search className="pointer-events-none absolute left-4 top-3.5 size-5 text-muted-foreground" /><Input aria-label="Tìm trong khóa học của tôi" placeholder="Tìm khóa học bạn đã đăng ký…" value={search} onChange={e => setSearch(e.target.value)} className="h-12 rounded-xl bg-background pl-12 pr-12" />{search && <button type="button" onClick={() => setSearch('')} aria-label="Xóa từ khóa" className="absolute right-0 top-0 flex size-12 items-center justify-center text-muted-foreground"><X className="size-4" /></button>}</div>
    <div aria-label="Lọc theo tiến độ học" className="flex flex-wrap gap-2">{([{ key: 'all', label: 'Tất cả' }, { key: 'new', label: 'Chưa bắt đầu' }, { key: 'active', label: 'Đang học' }, { key: 'done', label: 'Hoàn thành' }, { key: 'favorites', label: 'Đã lưu' }] as const).map(item => <button key={item.key} type="button" aria-pressed={tab === item.key} onClick={() => setTab(item.key)} className={cn('min-h-11 rounded-full border px-4 text-sm font-medium transition-colors', tab === item.key ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground hover:border-primary hover:text-primary')}>{item.label} <span className="ml-1 tabular-nums">{counts[item.key]}</span></button>)}</div>
    {tab === 'favorites' ? (
      favState.key === slugsKey && favState.error ? (
        <LearningError message="Chưa tải được danh sách khóa học đã lưu." />
      ) : loadingFavs ? (
        <LearningSkeleton />
      ) : filteredFavorites.length > 0 ? (
        <CourseGrid courses={filteredFavorites} />
      ) : (
        <div className="rounded-3xl border border-dashed border-border bg-background px-6 py-14 text-center">
          <Heart className="mx-auto mb-4 size-9 text-primary" />
          <h2 className="text-xl font-bold">{favSlugs.length ? 'Chưa có khóa học đã lưu phù hợp' : 'Chưa có khóa học nào được lưu'}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {favSlugs.length ? 'Thử đổi từ khóa để tìm trong danh sách khóa học đã lưu.' : 'Nhấn biểu tượng trái tim trên bất kỳ khóa học nào để lưu lại xem sau.'}
          </p>
          {favSlugs.length ? (
            <Button variant="outline" onClick={() => setSearch('')} className="mt-5 min-h-11 rounded-xl">Xóa từ khóa</Button>
          ) : (
            <Link href="/courses" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 font-semibold text-primary-foreground">Khám phá khóa học</Link>
          )}
        </div>
      )
    ) : error ? <LearningError message={error} /> : isLoading ? <LearningSkeleton /> : filtered.length ? <div className="space-y-4">{filtered.map(item => <EnrolledCourseCard key={item.enrollment.id} item={item} onReset={handleReset} />)}</div> : <div className="rounded-3xl border border-dashed border-border bg-background px-6 py-14 text-center"><BookOpen className="mx-auto mb-4 size-9 text-primary" /><h2 className="text-xl font-bold">{data.length ? 'Chưa có khóa học phù hợp' : 'Khóa học đầu tiên đang chờ bạn'}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{data.length ? 'Thử đổi từ khóa hoặc chọn trạng thái khác để tìm khóa học.' : 'Chọn một chủ đề bạn thích. Các khóa đã đăng ký và tiến độ học sẽ được lưu ở đây.'}</p>{data.length ? <Button variant="outline" onClick={() => { setSearch(''); setTab('all'); }} className="mt-5 min-h-11 rounded-xl">Xóa bộ lọc</Button> : <Link href="/courses" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 font-semibold text-primary-foreground">Khám phá khóa học</Link>}</div>}
  </div>;
}
