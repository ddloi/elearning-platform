export interface ResumableLesson {
  id: number | string;
  slug: string;
  title: string;
  order: number;
}

export interface ResumableProgress {
  currentLessonId?: string | null;
  completedLessons?: string[];
}

export function lastLessonStorageKey(courseSlug: string, uid?: string): string {
  return `eduflow:last-lesson:${uid || 'guest'}:${courseSlug}`;
}

export function getLastVisitedLessonSlug(courseSlug: string, uid?: string): string | null {
  if (typeof window === 'undefined' || !courseSlug) return null;
  try {
    return window.localStorage.getItem(lastLessonStorageKey(courseSlug, uid));
  } catch {
    return null;
  }
}

export function saveLastVisitedLessonSlug(courseSlug: string, lessonSlug: string, uid?: string): void {
  if (typeof window === 'undefined' || !courseSlug || !lessonSlug) return;
  try {
    window.localStorage.setItem(lastLessonStorageKey(courseSlug, uid), lessonSlug);
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function resolveResumeLesson<T extends ResumableLesson>(
  lessons: T[] | undefined,
  progress?: ResumableProgress | null,
  lastVisitedSlug?: string | null,
): T | null {
  if (!lessons || lessons.length === 0) return null;

  const sorted = [...lessons].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const completed = new Set((progress?.completedLessons ?? []).map(String));
  const isDone = (lesson: T) => completed.has(lesson.slug) || completed.has(String(lesson.id));

  const lastVisited = lastVisitedSlug ? sorted.find((lesson) => lesson.slug === lastVisitedSlug) : undefined;
  if (lastVisited && !isDone(lastVisited)) return lastVisited;

  const currentId = progress?.currentLessonId ? String(progress.currentLessonId) : '';
  const currentLesson = currentId
    ? sorted.find((lesson) => String(lesson.id) === currentId || lesson.slug === currentId)
    : undefined;
  if (currentLesson && !isDone(currentLesson)) return currentLesson;

  const firstIncomplete = sorted.find((lesson) => !isDone(lesson));
  if (firstIncomplete) return firstIncomplete;

  return lastVisited ?? currentLesson ?? sorted[0];
}
