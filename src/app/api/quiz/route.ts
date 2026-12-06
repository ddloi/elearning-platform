import { NextResponse } from 'next/server';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { FieldValue } from 'firebase-admin/firestore';
import { requireActor, errorResponse, readJsonObject, SESSION_COOKIE } from '@/lib/server/auth';
import { adminDb } from '@/lib/server/firebase-admin';
import { cmsFetch, requireEnrollment, type CmsCourseRef } from '@/lib/server/cms';
import { reconcileCompletion, loadCourse } from '@/lib/server/learning';
import { AccessError, safeId, gradeQuiz, redactCms, type Actor, type GradingQuestion } from '@/lib/security';
import { MOCK_QUIZZES } from '@/data/mock-quizzes.server';
import { MOCK_COURSES, getMockCourseBySlug } from '@/data/mock-courses';

interface LoadedQuiz {
  id: number;
  documentId?: string;
  title: string;
  description?: string;
  timeLimit?: number;
  passingScore?: number;
  updatedAt?: string;
  questions?: GradingQuestion[];
  isDemo?: boolean;
  lesson?: {
    course?: CmsCourseRef | null;
  } | null;
}

const EPHEMERAL_DEMO_KEY = createHash('sha256')
  .update(process.env.FIREBASE_PRIVATE_KEY || process.env.STRAPI_API_TOKEN || `${process.pid}-${Date.now()}`)
  .digest();

function computeQuizVersion(quiz: LoadedQuiz): string {
  const payload = {
    passingScore: Number.isFinite(quiz.passingScore) ? quiz.passingScore : 80,
    questions: (quiz.questions || []).map(q => ({
      id: q.id,
      type: q.type,
      points: q.points,
      options: (q.options || []).map((o, idx) => ({ id: o.id ?? idx, isCorrect: o.isCorrect === true })),
    })),
  };
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

function loadMockQuiz(id: string, requestedCourseSlug?: string): LoadedQuiz | null {
  const quiz = MOCK_QUIZZES.find(q => q.documentId === id || String(q.id) === id);
  if (!quiz || !quiz.questions?.length) return null;

  let courseSlug = requestedCourseSlug;
  let matchingCourse = requestedCourseSlug ? getMockCourseBySlug(requestedCourseSlug) : undefined;
  if (!matchingCourse) {
    matchingCourse = MOCK_COURSES.find(c =>
      c.lessons?.some(l => l.quiz && (l.quiz.documentId === id || String(l.quiz.id) === id))
    );
    courseSlug = matchingCourse?.slug;
  }
  if (!matchingCourse || !courseSlug) return null;

  return {
    id: quiz.id,
    documentId: quiz.documentId,
    title: quiz.title,
    description: quiz.description,
    timeLimit: quiz.timeLimit,
    passingScore: quiz.passingScore,
    isDemo: true,
    questions: quiz.questions.map(q => ({
      id: q.id,
      points: q.points,
      type: q.type,
      options: (q.options || []).map((o, idx) => ({ id: idx, text: o.text, isCorrect: o.isCorrect })),
    })),
    lesson: {
      course: {
        id: matchingCourse.id,
        documentId: matchingCourse.documentId,
        slug: courseSlug,
        title: matchingCourse.title,
        isPublished: true,
        publishedAt: matchingCourse.publishedAt || '2026-01-01T00:00:00.000Z',
      },
    },
  };
}

async function loadQuiz(id: string, requestedCourseSlug?: string): Promise<LoadedQuiz> {
  const populate = { questions: { populate: { options: true }, sort: ['order:asc'] }, lesson: { populate: { course: { populate: { instructor: true } } } } };
  try {
    const result = /^\d+$/.test(id)
      ? await cmsFetch<{ data: LoadedQuiz[] }>('/quizzes', { filters: { id: { $eq: id } }, populate, status: 'published' })
      : await cmsFetch<{ data: LoadedQuiz }>(`/quizzes/${safeId(id)}`, { populate, status: 'published' });
    const quiz = Array.isArray(result.data) ? result.data[0] : result.data;
    if (!quiz?.lesson?.course || !quiz.questions?.length) throw new AccessError('Bài kiểm tra chưa sẵn sàng.', 404);
    if (!quiz.lesson.course.isPublished || !quiz.lesson.course.publishedAt) {
      throw new AccessError('Khóa học chưa được xuất bản.', 404);
    }
    return quiz;
  } catch (error) {
    if (error instanceof AccessError && [404, 502, 503].includes(error.status)) {
      const mock = loadMockQuiz(id, requestedCourseSlug);
      if (mock) return mock;
    }
    throw error;
  }
}

function signDemoAttempt(payload: { quizId: string; courseSlug: string; deadline: number | null; quizVersion: string }): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = createHmac('sha256', EPHEMERAL_DEMO_KEY).update(body).digest('base64url');
  return `demo.${body}.${sig}`;
}

function verifyDemoAttempt(token: string): { quizId: string; courseSlug: string; deadline: number | null; quizVersion: string } {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'demo') throw new AccessError('Không tìm thấy lượt làm bài.', 404);
  const expectedSig = createHmac('sha256', EPHEMERAL_DEMO_KEY).update(parts[1]).digest('base64url');
  const a = Buffer.from(parts[2], 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new AccessError('Mã lượt làm bài không hợp lệ.', 400);
  return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
    quizId: string;
    courseSlug: string;
    deadline: number | null;
    quizVersion: string;
  };
}

export async function POST(request: Request) {
  try {
    let actor: Actor | null = null;
    let adminUnavailable = false;
    try {
      actor = await requireActor(request);
    } catch (error) {
      const hasToken = Boolean(
        request.headers.get('authorization')?.startsWith('Bearer ') ||
        (await cookies()).get(SESSION_COOKIE)?.value
      );
      if (error instanceof AccessError && error.status === 503 && hasToken) {
        adminUnavailable = true;
      } else {
        throw error;
      }
    }

    const input = await readJsonObject(request);
    if (input.action === 'start') {
      const requestedCourseSlug = typeof input.courseSlug === 'string' && input.courseSlug ? safeId(input.courseSlug) : undefined;
      const quiz = await loadQuiz(safeId(input.quizId), requestedCourseSlug);
      if (adminUnavailable && !quiz.isDemo) {
        throw new AccessError('Chức năng này cần cấu hình Firebase Admin trên máy chủ. Vui lòng liên hệ quản trị viên.', 503);
      }
      const course = quiz.lesson!.course!;
      if (requestedCourseSlug && course.slug !== requestedCourseSlug) throw new AccessError('Bài kiểm tra không thuộc khóa học này.', 400);
      if (!quiz.isDemo && actor) await requireEnrollment(actor, course);

      const serverNow = Date.now();
      const deadline = (quiz.timeLimit ?? 0) > 0 ? serverNow + quiz.timeLimit! * 60000 : null;
      const quizVersion = computeQuizVersion(quiz);

      if (quiz.isDemo || adminUnavailable || !actor) {
        const demoAttemptId = signDemoAttempt({
          quizId: quiz.documentId || String(quiz.id),
          courseSlug: course.slug,
          deadline,
          quizVersion,
        });
        return NextResponse.json({ attemptId: demoAttemptId, deadline, serverNow, courseSlug: course.slug, quiz: redactCms(quiz) });
      }

      const db = adminDb();
      const openStarted = await db
        .collection(`users/${actor.uid}/quizAttempts`)
        .where('quizId', '==', quiz.documentId || String(quiz.id))
        .where('status', '==', 'started')
        .limit(5)
        .get();
      if (!openStarted.empty) {
        const batch = db.batch();
        openStarted.docs.forEach(doc => batch.update(doc.ref, { status: 'abandoned' }));
        await batch.commit();
      }

      const attempt = db.collection(`users/${actor.uid}/quizAttempts`).doc();
      await attempt.set({
        quizId: quiz.documentId || String(quiz.id),
        quizTitle: quiz.title,
        courseSlug: course.slug,
        startedAt: FieldValue.serverTimestamp(),
        deadline,
        status: 'started',
        quizVersion,
      });
      return NextResponse.json({ attemptId: attempt.id, deadline, serverNow, courseSlug: course.slug, quiz: redactCms(quiz) });
    }

    if (input.action !== 'submit') throw new AccessError('Thao tác không hợp lệ.', 400);
    if (!input.answers || typeof input.answers !== 'object' || Array.isArray(input.answers)) {
      throw new AccessError('Câu trả lời không hợp lệ.', 400);
    }

    if (typeof input.attemptId === 'string' && input.attemptId.startsWith('demo.')) {
      const demoAttempt = verifyDemoAttempt(input.attemptId);
      const quiz = await loadQuiz(demoAttempt.quizId, demoAttempt.courseSlug);
      if (!quiz.isDemo) throw new AccessError('Lượt làm bài không hợp lệ.', 400);
      if (computeQuizVersion(quiz) !== demoAttempt.quizVersion) {
        throw new AccessError('Bài kiểm tra đã thay đổi. Vui lòng bắt đầu lượt mới.', 409);
      }
      if (demoAttempt.deadline && Date.now() > demoAttempt.deadline + 10000) {
        throw new AccessError('Lượt làm bài đã hết thời gian. Vui lòng bắt đầu lại.', 409);
      }
      const passingScore = Number.isFinite(quiz.passingScore) ? quiz.passingScore! : 80;
      const result = gradeQuiz(quiz.questions!, input.answers as Record<string, number[] | number>, passingScore);
      return NextResponse.json(result);
    }

    if (adminUnavailable || !actor) {
      throw new AccessError('Chức năng này cần cấu hình Firebase Admin trên máy chủ. Vui lòng liên hệ quản trị viên.', 503);
    }

    const db = adminDb();
    const ref = db.doc(`users/${actor.uid}/quizAttempts/${safeId(input.attemptId)}`);
    const previous = await ref.get();
    if (!previous.exists) throw new AccessError('Không tìm thấy lượt làm bài.', 404);
    if (previous.data()?.status === 'completed') return NextResponse.json(previous.data()?.result);

    const quiz = await loadQuiz(previous.data()!.quizId, previous.data()?.courseSlug);
    const course = quiz.lesson!.course!;
    const courseKey = safeId(course.slug);
    await requireEnrollment(actor, course);
    if (previous.data()?.quizVersion && previous.data()!.quizVersion !== computeQuizVersion(quiz)) {
      throw new AccessError('Bài kiểm tra đã thay đổi. Vui lòng bắt đầu lượt mới.', 409);
    }

    const passingScore = Number.isFinite(quiz.passingScore) ? quiz.passingScore! : 80;
    const result = gradeQuiz(quiz.questions!, input.answers as Record<string, number[] | number>, passingScore);
    const progressRef = db.doc(`users/${actor.uid}/progress/${courseKey}`);

    const saved = await db.runTransaction(async tx => {
      const [attempt, progressSnap] = await Promise.all([tx.get(ref), tx.get(progressRef)]);
      if (!attempt.exists) throw new AccessError('Không tìm thấy lượt làm bài.', 404);
      if (attempt.data()?.status === 'completed') return attempt.data()!.result;
      if (attempt.data()?.deadline && Date.now() > attempt.data()!.deadline + 10000) {
        throw new AccessError('Lượt làm bài đã hết thời gian. Vui lòng bắt đầu lại.', 409);
      }
      const prevData = progressSnap.data() || {};
      const prevScore = typeof prevData.score === 'number' && Number.isFinite(prevData.score) ? prevData.score : 0;
      const completedLessons = Array.isArray(prevData.completedLessons) ? prevData.completedLessons : [];
      tx.update(ref, { status: 'completed', result, ...result, completedAt: FieldValue.serverTimestamp() });
      tx.set(progressRef, {
        courseId: courseKey,
        completedLessons,
        score: Math.max(prevScore, result.score),
        lastAccessedAt: FieldValue.serverTimestamp(),
      }, { merge: true });
      return result;
    });
    await reconcileCompletion(actor, await loadCourse(course.slug));
    return NextResponse.json(saved);
  } catch (error) { return errorResponse(error); }
}
