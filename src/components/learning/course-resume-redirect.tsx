'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { enrollmentService } from '@/services/firebase/enrollment.service';
import {
  getLastVisitedLessonSlug,
  resolveResumeLesson,
  type ResumableLesson,
} from '@/lib/learning-resume';

export function CourseResumeRedirect({
  courseSlug,
  lessons,
}: {
  courseSlug: string;
  lessons: ResumableLesson[];
}) {
  const router = useRouter();
  const uid = useAuthStore((state) => state.user?.uid);
  const fallbackSlug = lessons[0]?.slug ?? '';

  useEffect(() => {
    let cancelled = false;
    async function resolveTarget() {
      const lastVisitedSlug = getLastVisitedLessonSlug(courseSlug, uid);
      let progress = null;
      if (uid) {
        try {
          progress = await enrollmentService.getCourseProgress(uid, courseSlug);
        } catch {
          progress = null;
        }
      }
      if (cancelled) return;
      const target = resolveResumeLesson(lessons, progress, lastVisitedSlug) ?? lessons[0];
      if (target?.slug) {
        router.replace(`/learn/${courseSlug}/${target.slug}`);
      } else {
        router.replace('/my-courses');
      }
    }
    void resolveTarget();
    return () => {
      cancelled = true;
    };
  }, [courseSlug, lessons, router, uid]);

  return (
    <div
      role="status"
      className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center"
    >
      <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
      <p className="text-sm font-medium text-foreground">Đang mở đúng bài học bạn đang theo dõi…</p>
      {fallbackSlug && (
        <Link
          href={`/learn/${courseSlug}/${fallbackSlug}`}
          className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold text-primary hover:bg-muted"
        >
          Mở bài học ngay
        </Link>
      )}
    </div>
  );
}
