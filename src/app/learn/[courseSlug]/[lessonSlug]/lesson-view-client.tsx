'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle,
  Download,
  FileText,
  HelpCircle,
  Keyboard,
  ListVideo,
  Maximize2,
  Minimize2,
  PlayCircle,
  Trophy,
} from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useAuthStore } from '@/stores/auth-store';
import { enrollmentService } from '@/services/firebase/enrollment.service';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { NotesPanel } from '@/components/learning/notes-panel';
import { CommentsPanel } from '@/components/learning/comments-panel';
import { PLAYBACK_RATES, VideoPlayer, type VideoPlayerHandle } from '@/components/learning/video-player';
import { useVideoProgress } from '@/hooks/use-video-progress';
import { saveLastVisitedLessonSlug } from '@/lib/learning-resume';
import { cn } from '@/lib/utils';
import type { Course, Lesson } from '@/types';

const THEATER_STORAGE_KEY = 'eduflow:theater-mode';

const LEARNING_SHORTCUTS = [
  { keys: 'Space / K', label: 'Phát hoặc tạm dừng video' },
  { keys: 'J / ←', label: 'Tua lùi 10 giây' },
  { keys: 'L / →', label: 'Tua tới 10 giây' },
  { keys: '< / >', label: 'Giảm / tăng tốc độ phát' },
  { keys: 'M', label: 'Bật / tắt tiếng' },
  { keys: 'F', label: 'Toàn màn hình' },
  { keys: 'T', label: 'Bật / tắt chế độ rạp phim' },
  { keys: 'N', label: 'Ghi chú nhanh theo mốc video' },
  { keys: 'Shift + N', label: 'Chuyển sang bài tiếp theo' },
  { keys: 'Shift + P', label: 'Quay lại bài trước' },
  { keys: '?', label: 'Mở bảng phím tắt' },
] as const;

interface LessonViewClientProps {
  course: Course;
  currentLesson: Lesson;
  sortedLessons: Lesson[];
  previousLesson: Lesson | null;
  nextLesson: Lesson | null;
  videoUrl: string | null;
}

export function LessonViewClient({
  course,
  currentLesson,
  sortedLessons,
  previousLesson,
  nextLesson,
  videoUrl,
}: LessonViewClientProps) {
  const { user } = useAuthStore();
  const router = useRouter();
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [isMarking, setIsMarking] = useState(false);
  const [isInitialLoaded, setIsInitialLoaded] = useState(false);
  const [videoFinishedLessonId, setVideoFinishedLessonId] = useState<string | null>(null);
  const [videoLoadFailed, setVideoLoadFailed] = useState(false);
  const [savedTime, setSavedTime] = useState(0);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'playlist' | 'notes' | 'comments'>('playlist');
  const [theaterMode, setTheaterMode] = useState(false);
  const [mobilePlaylistOpen, setMobilePlaylistOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [noteCaptureSignal, setNoteCaptureSignal] = useState(0);
  // Trạng thái thông báo khóa học bị xóa
  const [isCourseRemoved, setIsCourseRemoved] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const videoPlayerRef = useRef<VideoPlayerHandle>(null);

  const lessonId = currentLesson.id.toString();
  const { getSavedTime, saveTime, clearSavedTime } = useVideoProgress(user?.uid, lessonId);

  // --- Polling kiểm tra khóa học còn tồn tại (30 giây / lần) ---
  useEffect(() => {
    if (course.isDemo) return;
    pollingRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/course-exists?slug=${encodeURIComponent(course.slug)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.exists === false) {
          setIsCourseRemoved(true);
          if (pollingRef.current) clearInterval(pollingRef.current);
        }
      } catch {
        // Lỗi mạng: bỏ qua, thử lại lần sau
      }
    }, 30_000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [course.slug, course.isDemo]);

  // --- Đếm ngược 5 giây rồi redirect khi khóa học bị xóa ---
  useEffect(() => {
    if (!isCourseRemoved) return;
    if (countdown <= 0) {
      router.push('/my-courses');
      return;
    }
    const timer = setTimeout(() => setCountdown(prev => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [isCourseRemoved, countdown, router]);

  // Check if current user is the instructor of this course
  // Role only controls preview presentation; the server enforces course ownership.
  const isAuthor = user?.role === 'instructor' || user?.role === 'admin';

  useEffect(() => {
    let cancelled = false;
    async function loadProgress() {
      setIsInitialLoaded(false);
      setProgressError(null);
      try {
        const progress = user?.uid ? await enrollmentService.getCourseProgress(user.uid, course.slug) : null;
        if (cancelled) return;
        setCompletedLessons(progress?.completedLessons || []);
        setSavedTime(getSavedTime());
      } catch {
        if (!cancelled) setProgressError('Chưa tải được tiến độ. Hãy kiểm tra kết nối và tải lại trang.');
      } finally {
        if (!cancelled) setIsInitialLoaded(true);
      }
    }
    loadProgress();
    return () => { cancelled = true; };
  }, [user?.uid, course.slug, getSavedTime]);

  const isLessonCompleted = (lesson: Lesson) => completedLessons.includes(lesson.slug) || completedLessons.includes(String(lesson.id));
  const completedCount = sortedLessons.filter(isLessonCompleted).length;
  const isCurrentCompleted = isLessonCompleted(currentLesson);
  
  const isVideoCompleted = isCurrentCompleted || videoFinishedLessonId === lessonId;

  const progressPercentage = sortedLessons.length > 0
    ? Math.round((completedCount / sortedLessons.length) * 100)
    : 0;

  const handleMarkComplete = async () => {
    if (!user?.uid || isMarking) return;
    setProgressError(null);
    setIsMarking(true);
    try {
      await enrollmentService.markLessonCompleted(user.uid, course.slug, lessonId, {
        isDemo: course.isDemo,
        nextLessonSlug: nextLesson?.slug,
      });
      if (!isCurrentCompleted) {
        setCompletedLessons(prev => [...prev, currentLesson.slug]);
      }
      // Xóa checkpoint khi bài đã hoàn thành
      clearSavedTime();
    } catch (error) {
      setProgressError(error instanceof Error ? error.message : 'Chưa lưu được tiến độ. Vui lòng thử lại.');
    } finally {
      setIsMarking(false);
    }
  };

  /** Callback throttled từ VideoPlayer — lưu vị trí vào localStorage */
  const handleVideoTimeUpdate = useCallback(
    (currentTime: number, duration: number) => {
      saveTime(currentTime, duration);
    },
    [saveTime]
  );

  const getVideoCurrentTime = useCallback(() => videoPlayerRef.current?.getCurrentTime() ?? 0, []);
  const handleSeekTo = useCallback((seconds: number) => videoPlayerRef.current?.seekTo(seconds), []);

  useEffect(() => {
    saveLastVisitedLessonSlug(course.slug, currentLesson.slug, user?.uid);
  }, [course.slug, currentLesson.slug, user?.uid]);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        if (window.localStorage.getItem(THEATER_STORAGE_KEY) === 'true') {
          setTheaterMode(true);
        }
      } catch {
        // Ignore unavailable localStorage
      }
    });
  }, []);

  const toggleTheaterMode = useCallback(() => {
    setTheaterMode(prev => {
      const next = !prev;
      try {
        window.localStorage.setItem(THEATER_STORAGE_KEY, String(next));
      } catch {
        // Ignore unavailable localStorage
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || isCourseRemoved) return;
      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return;
        if (target.closest('[role="dialog"]')) return;
      }

      const key = event.key;
      const lower = key.toLowerCase();

      if (key === '?') {
        event.preventDefault();
        setShortcutsOpen(prev => !prev);
        return;
      }

      if (event.shiftKey && lower === 'n') {
        if (nextLesson) {
          event.preventDefault();
          router.push(`/learn/${course.slug}/${nextLesson.slug}`);
        }
        return;
      }

      if (event.shiftKey && lower === 'p') {
        if (previousLesson) {
          event.preventDefault();
          router.push(`/learn/${course.slug}/${previousLesson.slug}`);
        }
        return;
      }

      if (!event.shiftKey && lower === 't') {
        event.preventDefault();
        toggleTheaterMode();
        return;
      }

      if (!event.shiftKey && lower === 'n') {
        event.preventDefault();
        setActiveTab('notes');
        setNoteCaptureSignal(prev => prev + 1);
        return;
      }

      if (!videoUrl) return;

      if (key === '<' || key === '>') {
        event.preventDefault();
        const current = videoPlayerRef.current?.getPlaybackRate() ?? 1;
        let closestIndex = 0;
        let smallestDiff = Number.POSITIVE_INFINITY;
        PLAYBACK_RATES.forEach((rate, idx) => {
          const diff = Math.abs(rate - current);
          if (diff < smallestDiff) {
            smallestDiff = diff;
            closestIndex = idx;
          }
        });
        const delta = key === '>' ? 1 : -1;
        const nextIdx = Math.max(0, Math.min(PLAYBACK_RATES.length - 1, closestIndex + delta));
        videoPlayerRef.current?.setPlaybackRate(PLAYBACK_RATES[nextIdx]);
        return;
      }

      if (event.shiftKey) return;

      if (event.code === 'Space') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'BUTTON' || activeTag === 'A' || document.activeElement?.getAttribute('role') === 'tab') {
          return;
        }
        event.preventDefault();
        videoPlayerRef.current?.togglePlay();
      } else if (lower === 'k') {
        event.preventDefault();
        videoPlayerRef.current?.togglePlay();
      } else if (lower === 'j' || key === 'ArrowLeft') {
        event.preventDefault();
        videoPlayerRef.current?.seekBy(-10);
      } else if (lower === 'l' || key === 'ArrowRight') {
        event.preventDefault();
        videoPlayerRef.current?.seekBy(10);
      } else if (lower === 'm') {
        event.preventDefault();
        videoPlayerRef.current?.toggleMute();
      } else if (lower === 'f') {
        event.preventDefault();
        videoPlayerRef.current?.toggleFullscreen();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [course.slug, isCourseRemoved, nextLesson, previousLesson, router, toggleTheaterMode, videoUrl]);

  const handleVideoComplete = () => {
    setVideoFinishedLessonId(lessonId);
    // Xóa checkpoint khi xem xong video
    clearSavedTime();
    // Only mark as complete if not already completed and not an author
    if (!isCurrentCompleted && isInitialLoaded && !isAuthor) {
      handleMarkComplete();
    }
  };

  const renderPlaylistItems = (onNavigate?: () => void) =>
    sortedLessons.map((lesson, index) => {
      const isActive = lesson.slug === currentLesson.slug;
      const isCompleted = isLessonCompleted(lesson);
      return (
        <Link
          key={lesson.id}
          href={`/learn/${course.slug}/${lesson.slug}`}
          onClick={onNavigate}
          className={cn(
            'flex items-start gap-3 px-4 py-3.5 border-b border-border/60 transition-colors duration-150',
            isActive
              ? 'bg-surface-blue text-ink-blue'
              : 'hover:bg-muted/40'
          )}
        >
          <div className="mt-0.5 shrink-0">
            {isCompleted ? (
              <CheckCircle className="w-4 h-4 text-success" />
            ) : isActive ? (
              <PlayCircle className="w-4 h-4 text-ink-blue" />
            ) : (
              <div className="w-4 h-4 rounded-full border border-border/80 flex items-center justify-center">
                <span className="text-[9px] font-bold text-muted-foreground">{index + 1}</span>
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className={cn(
              'text-xs font-medium line-clamp-2 leading-snug',
              isActive ? 'text-ink-blue font-semibold' : isCompleted ? 'text-muted-foreground' : 'text-foreground'
            )}>
              {lesson.title}
            </p>
            <p className="text-[10px] text-muted-foreground mt-1">{lesson.duration} phút</p>
          </div>
        </Link>
      );
    });

  return (
    <div
      data-theater-mode={theaterMode ? 'true' : 'false'}
      className={cn('flex flex-col min-h-screen bg-background', !theaterMode && 'lg:flex-row')}
    >

      {/* ── Modal thông báo khóa học bị xóa ─────────────────── */}
      {isCourseRemoved && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4 text-center animate-in fade-in zoom-in-95 duration-300">
            {/* Icon cảnh báo */}
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-5">
              <svg className="w-8 h-8 text-destructive" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
            </div>

            <h2 className="text-xl font-bold text-foreground mb-2">
              Khóa học không còn tồn tại
            </h2>
            <p className="text-muted-foreground text-sm mb-1">
              Khóa học <span className="font-semibold text-foreground">“{course.title}”</span> đã bị gỡ bỏ bởi quản trị viên.
            </p>
            <p className="text-muted-foreground text-sm mb-6">
              Bạn sẽ được chuyển đến trang khóa học của mình sau{' '}
              <span className="font-bold text-primary">{countdown}</span> giây.
            </p>

            {/* Progress bar đếm ngược */}
            <div className="w-full bg-muted rounded-full h-1.5 mb-6 overflow-hidden">
              <div
                className="bg-primary h-1.5 rounded-full transition-all duration-1000"
                style={{ width: `${(countdown / 5) * 100}%` }}
              />
            </div>

            <button
              onClick={() => router.push('/my-courses')}
              className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors text-sm"
            >
              Đi đến Khóa học của tôi ngay
            </button>
          </div>
        </div>
      )}

      {/* ── Left: Video + Content ─────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">

        {/* Top bar */}
        <div className="h-14 border-b border-border bg-card flex items-center gap-2 px-3 md:px-6 justify-between shrink-0">
          <Link
            href={user ? '/my-courses' : `/courses/${course.slug}`}
            aria-label={user ? 'Về khóa học của tôi' : 'Về trang khóa học'}
            className="flex min-h-11 shrink-0 items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden md:inline">{user ? 'Khóa học của tôi' : 'Về trang khóa học'}</span>
          </Link>

          <h1 className="min-w-0 flex-1 text-center font-semibold text-foreground truncate text-sm md:text-base">
            {course.title}
          </h1>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-xs text-muted-foreground">Tiến độ</span>
              <span className="text-sm font-bold text-primary">{progressPercentage}%</span>
            </div>
            <div className="hidden sm:flex w-8 h-8 rounded-lg bg-primary/10 items-center justify-center text-primary">
              <Trophy className="w-4 h-4" />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShortcutsOpen(true)}
              className="size-11 rounded-xl"
              aria-label="Phím tắt học tập (?)"
            >
              <Keyboard className="size-5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheaterMode}
              aria-pressed={theaterMode}
              aria-label={theaterMode ? 'Thoát chế độ rạp phim (T)' : 'Bật chế độ rạp phim (T)'}
              className="hidden lg:inline-flex size-11 rounded-xl"
            >
              {theaterMode ? <Minimize2 className="size-5" aria-hidden="true" /> : <Maximize2 className="size-5" aria-hidden="true" />}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setMobilePlaylistOpen(true)}
              aria-label="Mở danh sách bài học"
              className="size-11 rounded-xl lg:hidden"
            >
              <ListVideo className="size-5" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {course.isDemo && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-peach px-5 py-2.5 text-xs text-ink-peach">
            <span>Khóa học minh họa — nội dung mẫu để trải nghiệm giao diện; tiến độ lưu cục bộ trên trình duyệt này.</span>
          </div>
        )}
        {!user && <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-blue px-5 py-3 text-sm text-ink-blue"><span>Bạn đang xem bài học thử. Đăng nhập để ghi danh và lưu tiến độ.</span><Link href={`/login?redirect=${encodeURIComponent(`/learn/${course.slug}/${currentLesson.slug}`)}`} className="font-semibold underline underline-offset-4">Đăng nhập</Link></div>}

        {/* Video player */}
        <div className="w-full bg-black relative">
          {videoUrl ? (
            <VideoPlayer
              ref={videoPlayerRef}
              videoUrl={videoUrl}
              savedTime={savedTime}
              allowFreeSeek={isCurrentCompleted || isAuthor}
              onTimeUpdate={handleVideoTimeUpdate}
              onComplete={handleVideoComplete}
              onError={() => setVideoLoadFailed(true)}
            />
          ) : (
            <div className="w-full aspect-video flex flex-col items-center justify-center bg-surface-lilac text-ink-lilac gap-4">
              <BookOpen className="w-14 h-14 opacity-20" />
              <p className="text-sm">Đọc nội dung và thực hành bên dưới</p>
            </div>
          )}
        </div>

        {/* Lesson content */}
        <div className="p-6 md:p-10 max-w-4xl w-full flex-1">
          <div className="flex items-center gap-2.5 mb-4">
            <span className="px-2.5 py-1 bg-primary/10 text-primary rounded-md text-xs font-semibold tracking-wide">
              Bài {currentLesson.order}
            </span>
            {currentLesson.chapter && (
              <span className="text-xs text-muted-foreground">{currentLesson.chapter}</span>
            )}
          </div>

          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-5 tracking-tight leading-snug">
            {currentLesson.title}
          </h2>

          <div className="flex items-center gap-5 text-sm text-muted-foreground mb-10 pb-8 border-b border-border">
            <div className="flex items-center gap-1.5">
              <PlayCircle className="w-4 h-4" />
              <span>{currentLesson.duration} phút</span>
            </div>
            {currentLesson.quiz && (
              <div className="flex items-center gap-1.5 text-warning font-medium">
                <HelpCircle className="w-4 h-4" />
                <span>Có bài kiểm tra</span>
              </div>
            )}
          </div>

          <div
            className="lesson-prose mb-10"
            dangerouslySetInnerHTML={{
              __html: currentLesson.content || '<p class="text-muted-foreground italic">Chưa có mô tả cho bài học này.</p>',
            }}
          />

          {/* Attachments Section */}
          {currentLesson.attachments && currentLesson.attachments.length > 0 && (
            <div className="mb-16">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-foreground">
                <FileText className="w-5 h-5 text-primary" />
                Tài liệu đính kèm
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentLesson.attachments.map((file) => (
                  <a
                    key={file.id}
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center p-3 rounded-lg border border-border/50 bg-card hover:bg-muted/50 hover:border-primary/50 transition-all group"
                  >
                    <div className="w-10 h-10 rounded bg-primary/10 flex items-center justify-center text-primary shrink-0 mr-3">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                        {file.name || 'Tài liệu'}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {file.ext?.replace('.', '').toUpperCase()} • {(file.size || 0).toFixed(2)} KB
                      </p>
                    </div>
                    <Download aria-hidden="true" className="w-4 h-4 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {progressError && <p role="alert" className="mb-5 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{progressError}</p>}

          {/* Bottom navigation */}
          <div className="flex flex-col sm:flex-row items-center justify-between pt-8 border-t border-border gap-4">
            {previousLesson ? (
              <Link href={`/learn/${course.slug}/${previousLesson.slug}`} className={buttonVariants({ variant: 'outline', className: 'w-full sm:w-auto gap-2' })}>
                <ArrowLeft className="w-4 h-4" />Bài trước
              </Link>
            ) : <div />}

            <div className="flex flex-wrap gap-3 w-full sm:w-auto">
              {/* Manual completion fallback when video completes, fails to load, or lesson is article-only */}
              {!isCurrentCompleted && isInitialLoaded && !isAuthor && lessonId && (
                <Button
                  onClick={handleMarkComplete}
                  disabled={!user || isMarking || (!isVideoCompleted && !!videoUrl && !videoLoadFailed)}
                  variant="outline"
                  className="flex-1 sm:flex-none gap-2 h-11 px-5 rounded-lg border-success/50 text-success hover:bg-success/10 transition-colors"
                >
                  <CheckCircle className="w-4 h-4" />
                  {isMarking ? 'Đang lưu...' : (!isVideoCompleted && !!videoUrl && !videoLoadFailed) ? 'Đang xem...' : 'Hoàn thành'}
                </Button>
              )}

              {currentLesson.quiz && (
                <Link href={`/quiz/${currentLesson.quiz.documentId || currentLesson.quiz.id}?courseSlug=${encodeURIComponent(course.slug)}`} className={buttonVariants({ className: 'flex-1 sm:flex-none gap-2 bg-warning text-warning-foreground hover:bg-warning/90' })}>
                  <HelpCircle className="w-4 h-4" />Bài kiểm tra
                </Link>
              )}
              {nextLesson ? (
                <Link href={`/learn/${course.slug}/${nextLesson.slug}`} className={buttonVariants({ className: 'flex-1 sm:flex-none gap-2' })}>
                  Bài tiếp theo<ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <Link href={`/certificates/${encodeURIComponent(course.slug)}`} className={buttonVariants({ className: 'flex-1 sm:flex-none gap-2 bg-success text-success-foreground hover:bg-success/90' })}>
                  <CheckCircle className="w-4 h-4" />Xem điều kiện hoàn thành
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Right: Sidebar ────────────────────────────── */}
      <div
        className={cn(
          'w-full flex-shrink-0 bg-card border-t border-border flex flex-col',
          theaterMode
            ? 'h-[32rem]'
            : 'lg:w-[320px] xl:w-[360px] lg:border-t-0 lg:border-l h-[28rem] lg:h-screen lg:sticky lg:top-0',
        )}
      >
        <Tabs
          value={activeTab}
          onValueChange={(value) => {
            if (value === 'playlist' || value === 'notes' || value === 'comments') {
              setActiveTab(value);
            }
          }}
          className="flex flex-col h-full"
        >

          {/* Tab header */}
          <div className="p-3 border-b border-border shrink-0">
            <TabsList className="grid w-full grid-cols-3 h-9 bg-muted/50 rounded-lg p-0.5">
              <TabsTrigger value="playlist" className="rounded-md text-xs font-medium">Nội dung</TabsTrigger>
              <TabsTrigger value="notes" className="rounded-md text-xs font-medium">Ghi chú</TabsTrigger>
              <TabsTrigger value="comments" className="rounded-md text-xs font-medium">Hỏi đáp</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="playlist" className="flex-1 flex flex-col m-0 overflow-hidden data-[state=inactive]:hidden">
            {/* Progress bar */}
            <div className="px-4 py-3 border-b border-border shrink-0">
              <div className="w-full bg-muted rounded-full h-1.5 mb-2 overflow-hidden">
                <div
                  className="bg-primary h-1.5 rounded-full transition-all duration-700"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{completedCount}/{sortedLessons.length} bài đã hoàn thành</span>
                <span className="text-primary font-medium">{progressPercentage}%</span>
              </div>
            </div>

            {/* Lesson list */}
            <div className="flex-1 overflow-y-auto">
              {renderPlaylistItems()}
            </div>
          </TabsContent>

          <TabsContent value="notes" className="flex-1 m-0 overflow-hidden data-[state=inactive]:hidden">
            <NotesPanel
              lessonId={currentLesson.id.toString()}
              courseTitle={course.title}
              lessonTitle={currentLesson.title}
              courseSlug={course.slug}
              lessonSlug={currentLesson.slug}
              getCurrentTime={videoUrl ? getVideoCurrentTime : undefined}
              onSeekTo={videoUrl ? handleSeekTo : undefined}
              captureSignal={noteCaptureSignal}
            />
          </TabsContent>
          <TabsContent value="comments" className="flex-1 m-0 overflow-hidden data-[state=inactive]:hidden">
            <CommentsPanel 
              lessonId={currentLesson.id.toString()} 
              courseId={course.documentId || course.id.toString()}
              courseTitle={course.title}
              instructorName={course.instructor?.name}
            />
          </TabsContent>
        </Tabs>
      </div>

      <Sheet open={mobilePlaylistOpen} onOpenChange={setMobilePlaylistOpen}>
        <SheetContent side="right" className="w-[min(90vw,360px)] p-0 flex flex-col">
          <SheetTitle className="px-4 py-3.5 border-b border-border text-base font-bold">
            Nội dung khóa học
          </SheetTitle>
          <div className="flex-1 overflow-y-auto">
            {renderPlaylistItems(() => setMobilePlaylistOpen(false))}
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Phím tắt học tập</DialogTitle>
            <DialogDescription>
              Dùng bàn phím để điều khiển video, ghi chú và chuyển bài nhanh hơn.
            </DialogDescription>
          </DialogHeader>
          <dl className="grid grid-cols-1 gap-2 text-sm">
            {LEARNING_SHORTCUTS.map((shortcut) => (
              <div
                key={shortcut.keys}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/40 px-3 py-2"
              >
                <dt className="text-foreground">{shortcut.label}</dt>
                <dd>
                  <kbd className="rounded border border-border bg-background px-2 py-0.5 text-xs font-semibold text-foreground">
                    {shortcut.keys}
                  </kbd>
                </dd>
              </div>
            ))}
          </dl>
        </DialogContent>
      </Dialog>
    </div>
  );
}
