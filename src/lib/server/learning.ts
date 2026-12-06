import 'server-only';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from './firebase-admin';
import { cmsFetch, requireEnrollment } from './cms';
import { AccessError, enrollmentMode, safeId, type Actor } from '@/lib/security';

export async function loadCourse(slug: string) {
  const result = await cmsFetch('/courses', { filters: { slug: { $eq: safeId(slug) }, isPublished: { $eq: true } }, status: 'published', populate: { instructor: true, lessons: { populate: { quiz: true } } } });
  if (!result.data?.[0]) throw new AccessError('Khóa học chưa được mở hoặc không tồn tại.', 404);
  return result.data[0];
}

export async function enroll(actor: Actor, slug: string) {
  const course = await loadCourse(slug);
  const ref = adminDb().doc(`users/${actor.uid}/enrollments/${slug}`);
  const existing = await ref.get();
  if (existing.exists && ['active', 'completed'].includes(existing.data()?.status)) return { mode: existing.data()?.mode || 'existing' };
  const mode = enrollmentMode(course.price ?? 0, process.env.ENABLE_DEMO_ENROLLMENT === 'true', process.env.NODE_ENV === 'production');
  await adminDb().runTransaction(async tx => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists) tx.set(ref, { courseId: slug, status: 'active', mode, enrolledAt: FieldValue.serverTimestamp() });
    else if (!['active', 'completed'].includes(snapshot.data()?.status)) throw new AccessError('Ghi danh đã bị hủy. Vui lòng liên hệ hỗ trợ.', 409);
  });
  return { mode };
}

/** Mark an actual course lesson complete; completion credit is awarded once per course. */
export async function markComplete(actor: Actor, slug: string, lessonId: string) {
  const course = await loadCourse(slug);
  await requireEnrollment(actor, course);
  const lesson = course.lessons?.find((item: any) => item.slug === lessonId || item.documentId === lessonId || String(item.id) === lessonId);
  if (!lesson) throw new AccessError('Bài học không thuộc khóa học.', 400);
  const progressRef = adminDb().doc(`users/${actor.uid}/progress/${slug}`);
  await adminDb().runTransaction(async tx => {
    const current = await tx.get(progressRef);
    const completed = new Set<string>(current.data()?.completedLessons || []);
    completed.add(lesson.slug);
    tx.set(progressRef, { courseId: slug, completedLessons: [...completed], currentLessonId: lesson.slug, lastAccessedAt: FieldValue.serverTimestamp() }, { merge: true });
  });
  return reconcileCompletion(actor, course);
}

export async function reconcileCompletion(actor: Actor, course: any) {
  const db = adminDb();
  const base = `users/${actor.uid}`;
  const enrollmentRef = db.doc(`${base}/enrollments/${course.slug}`);
  const progressRef = db.doc(`${base}/progress/${course.slug}`);
  const certRef = db.doc(`${base}/certificates/${course.slug}`);
  return db.runTransaction(async tx => {
    const [progress, enrollment, certificate, attempts] = await Promise.all([tx.get(progressRef), tx.get(enrollmentRef), tx.get(certRef), tx.get(db.collection(`${base}/quizAttempts`).where('courseSlug', '==', course.slug))]);
    const lessons = course.lessons || [];
    const completed = new Set(progress.data()?.completedLessons || []);
    const lessonsDone = lessons.length > 0 && lessons.every((l: any) => completed.has(l.slug));
    const quizzesPassed = lessons.every((l: any) => !l.quiz || attempts.docs.some(a => String(a.data().quizId) === String(l.quiz.documentId || l.quiz.id) && a.data().passed));
    if (!enrollment.exists || !lessonsDone || !quizzesPassed) return { completed: false };
    if (!certificate.exists) {
      const record = { certificateId: `EF-${actor.uid.slice(0, 8)}-${course.documentId}`, courseSlug: course.slug, courseTitle: course.title, instructorName: course.instructor?.name || '', issuedAt: FieldValue.serverTimestamp(), mode: enrollment.data()?.mode || 'free' };
      tx.set(certRef, record);
      tx.set(db.doc(base), { completedCourses: FieldValue.increment(1), points: FieldValue.increment(100) }, { merge: true });
    }
    tx.update(enrollmentRef, { status: 'completed', completedAt: FieldValue.serverTimestamp() });
    return { completed: true };
  });
}
