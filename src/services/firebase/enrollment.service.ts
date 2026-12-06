import { ApiError, authenticatedApi } from '@/lib/authenticated-api';
import { db } from '@/lib/firebase';
import { doc, getDoc, serverTimestamp, collection, getDocs } from 'firebase/firestore';

export type FirestoreDateLike =
  | string
  | number
  | Date
  | { toDate?: () => Date; toMillis?: () => number }
  | ReturnType<typeof serverTimestamp>
  | null
  | undefined;

export function parseFirestoreDate(value: FirestoreDateLike): Date {
  if (!value) return new Date(0);
  if (value instanceof Date) return value;
  if (typeof value === 'string' || typeof value === 'number') return new Date(value);
  if (typeof value === 'object') {
    if ('toDate' in value && typeof value.toDate === 'function') return value.toDate();
    if ('toMillis' in value && typeof value.toMillis === 'function') return new Date(value.toMillis());
  }
  return new Date(0);
}

export interface CourseProgress {
  courseId: string;
  completedLessons: string[];
  currentLessonId: string;
  lastAccessedAt: FirestoreDateLike;
  score?: number;
}

export interface Enrollment {
  id: string;
  courseId: string;
  enrolledAt: FirestoreDateLike;
  status: 'active' | 'completed';
}

function shouldUseDemoFallback(error: unknown, isDemo?: boolean): boolean {
  if (error instanceof ApiError) {
    // Only fall back when the server CMS/Admin SDK is unconfigured (503) or when explicitly in demo showcase mode and course wasn't found on CMS (404).
    if (error.status === 503) return true;
    if (isDemo && error.status === 404) return true;
    return false;
  }
  return Boolean(isDemo);
}

class EnrollmentService {
  /**
   * Enroll a user in a course (authoritative server API with local fallback only for demo / unconfigured 503 mode).
   */
  async enrollUser(uid: string, courseId: string, options?: { isDemo?: boolean }): Promise<void> {
    if (!uid) throw new Error('Vui lòng đăng nhập.');
    try {
      await authenticatedApi('/api/learning', { action: 'enroll', courseSlug: courseId });
    } catch (error) {
      if (!shouldUseDemoFallback(error, options?.isDemo)) throw error;
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem(`eduflow:enrollment:${uid}:${courseId}`, 'active');
          const listStr = localStorage.getItem(`eduflow:enrollments:${uid}`) || '[]';
          const list: string[] = JSON.parse(listStr);
          if (!list.includes(courseId)) {
            list.push(courseId);
            localStorage.setItem(`eduflow:enrollments:${uid}`, JSON.stringify(list));
          }
        }
      } catch {
        // storage quota or private window
      }
    }
  }

  /**
   * Check if a user is enrolled.
   */
  async checkEnrollment(uid: string, courseId: string): Promise<boolean> {
    if (!uid) return false;
    try {
      const enrollmentRef = doc(db, 'users', uid, 'enrollments', courseId);
      const snap = await getDoc(enrollmentRef);
      if (snap.exists() && ['active', 'completed'].includes(String(snap.data()?.status || ''))) {
        return true;
      }
    } catch {
      // Check local demo enrollment storage below before failing.
    }
    try {
      if (typeof window !== 'undefined') {
        return localStorage.getItem(`eduflow:enrollment:${uid}:${courseId}`) === 'active';
      }
    } catch {
      // Storage unavailable
    }
    return false;
  }

  /**
   * Get user progress for a course.
   */
  async getCourseProgress(uid: string, courseId: string): Promise<CourseProgress | null> {
    if (!uid) return null;
    let progress: CourseProgress | null = null;
    let firestoreError: unknown = null;
    let hasLocalEnrollment = false;
    let hasLocalProgress = false;

    try {
      const progressRef = doc(db, 'users', uid, 'progress', courseId);
      const snap = await getDoc(progressRef);
      if (snap.exists()) {
        progress = snap.data() as CourseProgress;
      }
    } catch (error) {
      firestoreError = error;
    }
    try {
      if (typeof window !== 'undefined') {
        hasLocalEnrollment = localStorage.getItem(`eduflow:enrollment:${uid}:${courseId}`) === 'active';
        const local = localStorage.getItem(`eduflow:progress:${uid}:${courseId}`);
        if (local) {
          hasLocalProgress = true;
          const parsed = JSON.parse(local) as Partial<CourseProgress>;
          if (progress) {
            const existingCompleted = Array.isArray(progress.completedLessons) ? progress.completedLessons : [];
            const localCompleted = Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [];
            const merged = new Set([...existingCompleted, ...localCompleted]);
            progress = { ...progress, completedLessons: [...merged] };
          } else {
            progress = {
              courseId,
              completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
              currentLessonId: parsed.currentLessonId || '',
              lastAccessedAt: parsed.lastAccessedAt || new Date().toISOString(),
            };
          }
        }
      }
    } catch {
      // Storage unavailable
    }
    if (firestoreError && !progress && !hasLocalProgress && !hasLocalEnrollment) {
      throw firestoreError;
    }
    return progress || {
      courseId,
      completedLessons: [],
      currentLessonId: '',
      lastAccessedAt: serverTimestamp(),
    };
  }

  /**
   * Mark a lesson as completed.
   */
  async markLessonCompleted(
    uid: string,
    courseId: string,
    lessonId: string,
    options?: { isDemo?: boolean; nextLessonSlug?: string }
  ): Promise<void> {
    if (!uid) throw new Error('Vui lòng đăng nhập.');
    try {
      await authenticatedApi('/api/learning', { action: 'complete', courseSlug: courseId, lessonId });
    } catch (error) {
      if (!shouldUseDemoFallback(error, options?.isDemo)) throw error;
      try {
        if (typeof window !== 'undefined') {
          const key = `eduflow:progress:${uid}:${courseId}`;
          const existing = JSON.parse(localStorage.getItem(key) || '{"completedLessons":[]}') as {
            completedLessons?: string[];
            currentLessonId?: string;
          };
          const set = new Set<string>(Array.isArray(existing.completedLessons) ? existing.completedLessons : []);
          set.add(lessonId);
          localStorage.setItem(
            key,
            JSON.stringify({
              ...existing,
              courseId,
              completedLessons: [...set],
              currentLessonId: options?.nextLessonSlug || existing.currentLessonId || lessonId,
              lastAccessedAt: new Date().toISOString(),
            })
          );
        }
      } catch {
        // Storage unavailable
      }
    }
  }

  /**
   * Update generic progress is disabled on client; quiz scores are written exclusively by server grading.
   */
  async updateProgress(_uid: string, _courseId: string, _data: Partial<CourseProgress>): Promise<void> {
    void _uid;
    void _courseId;
    void _data;
    throw new Error('Điểm bài kiểm tra phải được lưu qua thao tác nộp bài.');
  }

  /**
   * Get all enrollments for a user.
   */
  async getEnrolledCourses(uid: string): Promise<Enrollment[]> {
    if (!uid) return [];
    const enrollments: Enrollment[] = [];
    let firestoreError: unknown = null;
    try {
      const enrollmentsRef = collection(db, 'users', uid, 'enrollments');
      const snap = await getDocs(enrollmentsRef);
      snap.forEach(d => {
        const data = d.data();
        if (['active', 'completed'].includes(String(data?.status || ''))) {
          enrollments.push({ id: d.id, ...data } as Enrollment);
        }
      });
    } catch (error) {
      firestoreError = error;
    }
    let addedLocal = false;
    try {
      if (typeof window !== 'undefined') {
        const listStr = localStorage.getItem(`eduflow:enrollments:${uid}`) || '[]';
        const list: string[] = JSON.parse(listStr);
        for (const courseId of list) {
          if (!enrollments.some(e => e.courseId === courseId)) {
            addedLocal = true;
            enrollments.push({
              id: `demo-${courseId}`,
              courseId,
              status: 'active',
              enrolledAt: new Date().toISOString(),
            });
          }
        }
      }
    } catch {
      // Storage unavailable
    }
    if (firestoreError && !addedLocal) {
      throw firestoreError;
    }
    return enrollments;
  }

  /**
   * Get progress for all enrolled courses for a user.
   */
  async getAllProgress(uid: string): Promise<CourseProgress[]> {
    if (!uid) return [];
    const results: CourseProgress[] = [];
    let firestoreError: unknown = null;
    try {
      const progressRef = collection(db, 'users', uid, 'progress');
      const snap = await getDocs(progressRef);
      snap.forEach(d => results.push(d.data() as CourseProgress));
    } catch (error) {
      firestoreError = error;
    }
    let addedLocal = false;
    let hasLocalEnrollments = false;
    try {
      if (typeof window !== 'undefined') {
        const localEnrollList = JSON.parse(localStorage.getItem(`eduflow:enrollments:${uid}`) || '[]') as unknown[];
        hasLocalEnrollments = Array.isArray(localEnrollList) && localEnrollList.length > 0;
        const prefix = `eduflow:progress:${uid}:`;
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key?.startsWith(prefix)) {
            const parsed = JSON.parse(localStorage.getItem(key) || 'null') as Partial<CourseProgress> | null;
            const courseId = key.slice(prefix.length);
            if (parsed && !results.some(p => p.courseId === courseId)) {
              addedLocal = true;
              results.push({
                courseId,
                completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
                currentLessonId: parsed.currentLessonId || '',
                lastAccessedAt: parsed.lastAccessedAt || null,
              });
            }
          }
        }
      }
    } catch {
      // Storage unavailable
    }
    if (firestoreError && !addedLocal && !hasLocalEnrollments) {
      throw firestoreError;
    }
    return results;
  }

  /**
   * Reset all progress for a course (learn from scratch).
   */
  async resetCourseProgress(uid: string, courseId: string, options?: { isDemo?: boolean }): Promise<void> {
    if (!uid) throw new Error('Vui lòng đăng nhập.');
    try {
      await authenticatedApi('/api/learning', { action: 'reset', courseSlug: courseId });
    } catch (error) {
      if (!shouldUseDemoFallback(error, options?.isDemo)) throw error;
    }
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(`eduflow:progress:${uid}:${courseId}`);
      }
    } catch {}
  }
}

export const enrollmentService = new EnrollmentService();
