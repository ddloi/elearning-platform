import 'server-only';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from './firebase-admin';
import { cmsFetch, requireEnrollment, type CmsCourseRef } from './cms';
import { AccessError, enrollmentMode, evaluateCourseCompletion, safeId, type Actor, type CompletionAttempt } from '@/lib/security';

export async function loadCourse(slug: string): Promise<CmsCourseRef> {
  const result = await cmsFetch<{ data: CmsCourseRef[] }>('/courses', {
    filters: { slug: { $eq: safeId(slug) }, isPublished: { $eq: true } },
    status: 'published',
    populate: { instructor: true, lessons: { fields: ['id', 'documentId', 'slug', 'order'], sort: ['order:asc'], populate: { quiz: true } } },
  });
  if (!result.data?.[0]) throw new AccessError('Khóa học chưa được mở hoặc không tồn tại.', 404);
  return result.data[0];
}

export async function enroll(actor: Actor, slug: string) {
  const course = await loadCourse(slug);
  const courseKey = safeId(course.slug);
  const ref = adminDb().doc(`users/${actor.uid}/enrollments/${courseKey}`);
  const existing = await ref.get();
  if (existing.exists && ['active', 'completed'].includes(existing.data()?.status)) return { mode: existing.data()?.mode || 'existing' };
  const mode = enrollmentMode(course.price ?? 0, process.env.ENABLE_DEMO_ENROLLMENT === 'true', process.env.NODE_ENV === 'production');
  await adminDb().runTransaction(async tx => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists) tx.set(ref, { courseId: courseKey, status: 'active', mode, enrolledAt: FieldValue.serverTimestamp() });
    else if (!['active', 'completed'].includes(snapshot.data()?.status)) throw new AccessError('Ghi danh đã bị hủy. Vui lòng liên hệ hỗ trợ.', 409);
  });
  return { mode };
}

/** Mark an actual course lesson complete; completion credit is awarded once per course. */
export async function markComplete(actor: Actor, slug: string, lessonId: string) {
  const course = await loadCourse(slug);
  const courseKey = safeId(course.slug);
  await requireEnrollment(actor, course);
  const sortedLessons = [...(course.lessons || [])].sort(
    (a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER)
  );
  const lesson = sortedLessons.find(item => item.slug === lessonId || item.documentId === lessonId || String(item.id) === lessonId);
  if (!lesson) throw new AccessError('Bài học không thuộc khóa học.', 400);
  const progressRef = adminDb().doc(`users/${actor.uid}/progress/${courseKey}`);
  await adminDb().runTransaction(async tx => {
    const current = await tx.get(progressRef);
    const prevList = current.data()?.completedLessons;
    const completed = new Set<string>(Array.isArray(prevList) ? prevList : []);
    completed.add(lesson.slug);
    const nextIncomplete = sortedLessons.find(item => !completed.has(item.slug));
    tx.set(progressRef, {
      courseId: courseKey,
      completedLessons: [...completed],
      currentLessonId: nextIncomplete ? nextIncomplete.slug : lesson.slug,
      lastAccessedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
  });
  return reconcileCompletion(actor, course);
}

export async function reconcileCompletion(actor: Actor, course: CmsCourseRef) {
  const db = adminDb();
  const base = `users/${actor.uid}`;
  const courseKey = safeId(course.slug);
  const enrollmentRef = db.doc(`${base}/enrollments/${courseKey}`);
  const progressRef = db.doc(`${base}/progress/${courseKey}`);
  const certRef = db.doc(`${base}/certificates/${courseKey}`);
  return db.runTransaction(async tx => {
    const [progress, enrollment, certificate, attempts] = await Promise.all([
      tx.get(progressRef),
      tx.get(enrollmentRef),
      tx.get(certRef),
      tx.get(db.collection(`${base}/quizAttempts`).where('courseSlug', '==', courseKey).where('passed', '==', true)),
    ]);
    const enrollmentStatus = enrollment.data()?.status;
    if (!enrollment.exists || !['active', 'completed'].includes(enrollmentStatus)) return { completed: false };
    const lessons = course.lessons || [];
    const completedSlugs: string[] = Array.isArray(progress.data()?.completedLessons) ? progress.data()!.completedLessons : [];
    const attemptRecords: CompletionAttempt[] = attempts.docs.map(doc => doc.data() as CompletionAttempt);
    if (!evaluateCourseCompletion(lessons, completedSlugs, attemptRecords)) return { completed: false };
    if (!certificate.exists) {
      const record = {
        certificateId: `EF-${actor.uid.slice(0, 8)}-${course.documentId}`,
        courseSlug: courseKey,
        courseTitle: course.title || '',
        instructorName: course.instructor?.name || '',
        issuedAt: FieldValue.serverTimestamp(),
        mode: enrollment.data()?.mode || 'free',
      };
      tx.set(certRef, record);
      tx.set(db.doc(base), { completedCourses: FieldValue.increment(1), points: FieldValue.increment(100) }, { merge: true });
    }
    if (enrollmentStatus !== 'completed') {
      tx.update(enrollmentRef, { status: 'completed', completedAt: FieldValue.serverTimestamp() });
    }
    return { completed: true };
  });
}
