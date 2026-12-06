import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { requireActor, errorResponse } from '@/lib/server/auth';
import { adminDb } from '@/lib/server/firebase-admin';
import { cmsFetch, requireEnrollment, type CmsCourseRef } from '@/lib/server/cms';
import { reconcileCompletion, loadCourse } from '@/lib/server/learning';
import { AccessError, safeId, gradeQuiz, redactCms, type GradingQuestion } from '@/lib/security';

interface LoadedQuiz {
  id: number;
  documentId?: string;
  title: string;
  timeLimit?: number;
  passingScore?: number;
  updatedAt?: string;
  questions?: GradingQuestion[];
  lesson?: {
    course?: CmsCourseRef | null;
  } | null;
}

async function loadQuiz(id: string): Promise<LoadedQuiz> {
  const populate = { questions: { populate: { options: true }, sort: ['order:asc'] }, lesson: { populate: { course: { populate: { instructor: true } } } } };
  const result = /^\d+$/.test(id)
    ? await cmsFetch<{ data: LoadedQuiz[] }>('/quizzes', { filters: { id: { $eq: id } }, populate, status: 'published' })
    : await cmsFetch<{ data: LoadedQuiz }>(`/quizzes/${safeId(id)}`, { populate, status: 'published' });
  const quiz = Array.isArray(result.data) ? result.data[0] : result.data;
  if (!quiz?.lesson?.course || !quiz.questions?.length) throw new AccessError('Bài kiểm tra chưa sẵn sàng.', 404);
  if (!quiz.lesson.course.isPublished || !quiz.lesson.course.publishedAt) {
    throw new AccessError('Khóa học chưa được xuất bản.', 404);
  }
  return quiz;
}

export async function POST(request: Request) {
  try {
    const actor = await requireActor(request);
    const input = await request.json();
    const db = adminDb();
    if (input.action === 'start') {
      const quiz = await loadQuiz(safeId(input.quizId));
      const course = quiz.lesson!.course!;
      if (input.courseSlug && course.slug !== input.courseSlug) throw new AccessError('Bài kiểm tra không thuộc khóa học này.', 400);
      await requireEnrollment(actor, course);
      const attempt = db.collection(`users/${actor.uid}/quizAttempts`).doc();
      const deadline = (quiz.timeLimit ?? 0) > 0 ? Date.now() + quiz.timeLimit! * 60000 : null;
      await attempt.set({
        quizId: quiz.documentId || String(quiz.id),
        quizTitle: quiz.title,
        courseSlug: course.slug,
        startedAt: FieldValue.serverTimestamp(),
        deadline,
        status: 'started',
        quizVersion: quiz.updatedAt || null,
      });
      return NextResponse.json({ attemptId: attempt.id, deadline, courseSlug: course.slug, quiz: redactCms(quiz) });
    }
    if (input.action !== 'submit') throw new AccessError('Thao tác không hợp lệ.', 400);
    const ref = db.doc(`users/${actor.uid}/quizAttempts/${safeId(input.attemptId)}`);
    const previous = await ref.get();
    if (!previous.exists) throw new AccessError('Không tìm thấy lượt làm bài.', 404);
    if (previous.data()?.status === 'completed') return NextResponse.json(previous.data()?.result);
    const quiz = await loadQuiz(previous.data()!.quizId);
    const course = quiz.lesson!.course!;
    await requireEnrollment(actor, course);
    if (quiz.updatedAt && previous.data()?.quizVersion !== quiz.updatedAt) throw new AccessError('Bài kiểm tra đã thay đổi. Vui lòng bắt đầu lượt mới.', 409);
    if (!input.answers || typeof input.answers !== 'object' || Array.isArray(input.answers)) throw new AccessError('Câu trả lời không hợp lệ.', 400);
    const passingScore = Number.isFinite(quiz.passingScore) ? quiz.passingScore! : 80;
    const result = gradeQuiz(quiz.questions!, input.answers, passingScore);
    const saved = await db.runTransaction(async tx => {
      const attempt = await tx.get(ref);
      if (attempt.data()?.status === 'completed') return attempt.data()!.result;
      if (attempt.data()?.deadline && Date.now() > attempt.data()!.deadline + 10000) throw new AccessError('Lượt làm bài đã hết thời gian. Vui lòng bắt đầu lại.', 409);
      tx.update(ref, { status: 'completed', result, ...result, completedAt: FieldValue.serverTimestamp() });
      tx.set(db.doc(`users/${actor.uid}/progress/${course.slug}`), { courseId: course.slug, score: result.score, lastAccessedAt: FieldValue.serverTimestamp() }, { merge: true });
      return result;
    });
    await reconcileCompletion(actor, await loadCourse(course.slug));
    return NextResponse.json(saved);
  } catch (error) { return errorResponse(error); }
}
