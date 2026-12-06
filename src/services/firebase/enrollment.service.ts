import { authenticatedApi } from '@/lib/authenticated-api';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp, arrayUnion, collection, query, where, getDocs } from 'firebase/firestore';
import { doc, getDoc, serverTimestamp, collection, getDocs } from 'firebase/firestore';

export interface CourseProgress {
  courseId: string;
  completedLessons: string[];
  currentLessonId: string;
  lastAccessedAt: any;
  score?: number;
}

export interface Enrollment {
  id: string;
  courseId: string;
  enrolledAt: any;
  status: 'active' | 'completed';
}

class EnrollmentService {
  /**
   * Enroll a user in a course
   */
  async enrollUser(uid: string, courseId: string): Promise<void> {
    if (!uid) throw new Error('Vui lòng đăng nhập.');
    await authenticatedApi('/api/learning', { action: 'enroll', courseSlug: courseId });
    try {
      await authenticatedApi('/api/learning', { action: 'enroll', courseSlug: courseId });
    } catch {
      // In demo mode or when Firebase Admin server credentials are not yet configured in local environment,
      // save enrollment locally so learners can experience the full workflow.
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
   * Check if a user is enrolled
   */
  async checkEnrollment(uid: string, courseId: string): Promise<boolean> {
    if (!uid) return false;
    try {
      if (typeof window !== 'undefined') {
        const local = localStorage.getItem(`eduflow:enrollment:${uid}:${courseId}`);
        if (local === 'active') return true;
      }
    } catch {}
    try {
      const enrollmentRef = doc(db, 'users', uid, 'enrollments', courseId);
      const snap = await getDoc(enrollmentRef);
      return snap.exists();
    } catch (error) {
      throw error;
    } catch {
      return false;
    }
  }

  /**
   * Get user progress for a course
   */
  async getCourseProgress(uid: string, courseId: string): Promise<CourseProgress | null> {
    if (!uid) return null;
    let progress: CourseProgress | null = null;
    try {
      const progressRef = doc(db, 'users', uid, 'progress', courseId);
      const snap = await getDoc(progressRef);
      if (snap.exists()) {
        return snap.data() as CourseProgress;
        progress = snap.data() as CourseProgress;
      }
      return {
        courseId,
        completedLessons: [],
        currentLessonId: '',
        lastAccessedAt: serverTimestamp()
      };
    } catch (error) {
      throw error;
    }
    } catch {}
    try {
      if (typeof window !== 'undefined') {
        const local = localStorage.getItem(`eduflow:progress:${uid}:${courseId}`);
        if (local) {
          const parsed = JSON.parse(local);
          if (progress) {
            const merged = new Set([...progress.completedLessons, ...(parsed.completedLessons || [])]);
            progress.completedLessons = [...merged];
          } else {
            progress = {
              courseId,
              completedLessons: parsed.completedLessons || [],
              currentLessonId: parsed.currentLessonId || '',
              lastAccessedAt: serverTimestamp(),
            };
          }
        }
      }
    } catch {}
    return progress || {
      courseId,
      completedLessons: [],
      currentLessonId: '',
      lastAccessedAt: serverTimestamp(),
    };
  }

  /**
   * Mark a lesson as completed
   */
  async markLessonCompleted(uid: string, courseId: string, lessonId: string): Promise<void> {
    if (!uid) throw new Error('Vui lòng đăng nhập.');
    await authenticatedApi('/api/learning', { action: 'complete', courseSlug: courseId, lessonId });
    try {
      await authenticatedApi('/api/learning', { action: 'complete', courseSlug: courseId, lessonId });
    } catch {
      // Local fallback progress persistence for demo / unconfigured admin mode
      try {
        if (typeof window !== 'undefined') {
          const key = `eduflow:progress:${uid}:${courseId}`;
          const existing = JSON.parse(localStorage.getItem(key) || '{"completedLessons":[]}');
          const set = new Set<string>(existing.completedLessons || []);
          set.add(lessonId);
          localStorage.setItem(key, JSON.stringify({ ...existing, courseId, completedLessons: [...set] }));
        }
      } catch {}
    }
  }

  /**
   * Update generic progress (e.g. quiz scores)
   */
  async updateProgress(uid: string, courseId: string, data: Partial<CourseProgress>): Promise<void> {
  async updateProgress(_uid: string, _courseId: string, _data: Partial<CourseProgress>): Promise<void> {
    throw new Error('Điểm bài kiểm tra phải được lưu qua thao tác nộp bài.');
  }

  /**
   * Get all enrollments for a user
   */
  async getEnrolledCourses(uid: string): Promise<Enrollment[]> {
    if (!uid) return [];
    const enrollments: Enrollment[] = [];
    try {
      const enrollmentsRef = collection(db, 'users', uid, 'enrollments');
      const snap = await getDocs(enrollmentsRef);
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as Enrollment));
    } catch (error) {
      throw error;
    }
      snap.forEach(d => {
        enrollments.push({ id: d.id, ...d.data() } as Enrollment);
      });
    } catch {}
    try {
      if (typeof window !== 'undefined') {
        const listStr = localStorage.getItem(`eduflow:enrollments:${uid}`) || '[]';
        const list: string[] = JSON.parse(listStr);
        for (const courseId of list) {
          if (!enrollments.some(e => e.courseId === courseId)) {
            enrollments.push({
              id: `demo-${courseId}`,
              courseId,
              status: 'active',
              enrolledAt: new Date().toISOString(),
            });
          }
        }
      }
    } catch {}
    return enrollments;
  }

  /**
   * Get progress for all enrolled courses for a user
   */
  async getAllProgress(uid: string): Promise<CourseProgress[]> {
    if (!uid) return [];
    try {
      const progressRef = collection(db, 'users', uid, 'progress');
      const snap = await getDocs(progressRef);
      return snap.docs.map(d => d.data() as CourseProgress);
    } catch (error) {
      throw error;
    } catch {
      return [];
    }
  }

  /**
   * Reset all progress for a course (learn from scratch).
   * Deletes the progress document and resets enrollment status to 'active'.
   */
  async resetCourseProgress(uid: string, courseId: string): Promise<void> {
    if (!uid) throw new Error('Vui lòng đăng nhập.');
    await authenticatedApi('/api/learning', { action: 'reset', courseSlug: courseId });
    try {
      await authenticatedApi('/api/learning', { action: 'reset', courseSlug: courseId });
    } catch {}
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(`eduflow:progress:${uid}:${courseId}`);
      }
    } catch {}
  }
}

export const enrollmentService = new EnrollmentService();