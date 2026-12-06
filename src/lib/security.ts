import { z } from 'zod';

/** Shared, side-effect-free authorization and grading rules. */
export const courseUpdateSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  description: z.string().max(100000).optional(),
  shortDescription: z.string().max(3000).optional(),
  price: z.number().finite().nonnegative().optional(),
  duration: z.number().int().nonnegative().optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  categoryId: z.number().int().positive().optional(),
  isPublished: z.boolean().optional(),
}).strict();

export const courseCreateSchema = z.object({
  title: z.string().trim().min(3).max(200),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  description: z.string().trim().min(1).max(100000),
  shortDescription: z.string().max(3000).optional(),
  price: z.number().finite().nonnegative().optional(),
  duration: z.number().int().nonnegative().optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  categoryId: z.number().int().positive().optional(),
  instructorId: z.number().int().positive().optional(),
}).strict();

export const lessonUpdateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  content: z.string().max(200000).optional(),
  videoUrl: z.string().max(2000).optional(),
  duration: z.number().int().nonnegative().optional(),
  order: z.number().int().nonnegative().optional(),
  chapter: z.string().max(200).optional(),
  isFree: z.boolean().optional(),
}).strict();

export const lessonCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  content: z.string().max(200000),
  videoUrl: z.string().max(2000).optional(),
  duration: z.number().int().nonnegative().optional(),
  order: z.number().int().nonnegative(),
  chapter: z.string().max(200).optional(),
  isFree: z.boolean().optional(),
  courseId: z.string().regex(/^[a-zA-Z0-9_-]{1,160}$/),
}).strict();

export const sendEmailSchema = z.object({
  to: z.email().max(254),
  subject: z.string().trim().min(1).max(200),
  html: z.string().trim().min(1).max(20000),
}).strict();

export class AccessError extends Error {
  constructor(message: string, public status = 403) { super(message); }
}

export interface Actor { uid: string; email: string; role: 'student' | 'instructor' | 'admin' }

export function resolveActor(uid: string, email: string, verified: boolean, profile: Record<string, unknown>): Actor {
  if (!verified) throw new AccessError('Vui lòng xác minh email trước khi tiếp tục.');
  if (profile.status === 'locked') throw new AccessError('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');
  const role = profile.role;
  if (role !== 'student' && role !== 'instructor' && role !== 'admin') throw new AccessError('Hồ sơ tài khoản chưa sẵn sàng.');
  return { uid, email, role };
}

export function requireRole(actor: Actor, roles: Actor['role'][]): void {
  if (!roles.includes(actor.role)) throw new AccessError('Bạn không có quyền thực hiện thao tác này.');
}

export function requireOwnership(actor: Actor, ownerUid: unknown): void {
  requireRole(actor, ['admin', 'instructor']);
  if (actor.role !== 'admin' && ownerUid !== actor.uid) throw new AccessError('Bạn chỉ được quản lý khóa học của mình.');
}

export function safeId(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]{1,160}$/.test(value)) throw new AccessError('Mã dữ liệu không hợp lệ.', 400);
  return value;
}

export function assertSameOrigin(origin: string | null, requestUrl: string): void {
  if (!origin || origin !== new URL(requestUrl).origin) throw new AccessError('Nguồn yêu cầu không hợp lệ.');
}

export function enrollmentMode(price: unknown, demoEnabled: boolean, production: boolean): 'free' | 'demo' {
  const amount = Number(price);
  if (!Number.isFinite(amount) || amount < 0) throw new AccessError('Giá khóa học không hợp lệ.', 400);
  if (amount === 0) return 'free';
  if (demoEnabled && !production) return 'demo';
  throw new AccessError('Khóa học có phí chưa mở thanh toán trực tuyến. Vui lòng liên hệ hỗ trợ để được ghi danh.', 409);
}

export interface GradingQuestion { id: number; points?: number; type?: string; options: { id?: number; text: string; isCorrect?: boolean }[] }

export function gradeQuiz(questions: GradingQuestion[], answers: Record<string, number[] | number>, passingScore: number) {
  if (!questions.length) throw new AccessError('Bài kiểm tra chưa có câu hỏi.', 409);
  const known = new Set(questions.map(q => String(q.id)));
  if (Object.keys(answers).some(id => !known.has(id))) throw new AccessError('Câu trả lời không thuộc bài kiểm tra.', 400);
  let correct = 0, earnedPoints = 0, totalPoints = 0;
  for (const q of questions) {
    const points = Number.isFinite(q.points) && (q.points ?? 0) > 0 ? q.points! : 1;
    totalPoints += points;
    const value = answers[q.id];
    const selected = value === undefined ? [] : Array.isArray(value) ? value : [value];
    const options = q.options.map((o, i) => ({ id: o.id ?? i, correct: o.isCorrect === true }));
    if (new Set(selected).size !== selected.length || selected.some(id => !Number.isInteger(id) || !options.some(o => o.id === id))) throw new AccessError('Đáp án không hợp lệ.', 400);
    if (q.type !== 'multiple_choice' && selected.length > 1) throw new AccessError('Câu hỏi chỉ cho phép một đáp án.', 400);
    const expected = options.filter(o => o.correct).map(o => o.id);
    if (!expected.length) throw new AccessError('Bài kiểm tra chưa được cấu hình đáp án.', 409);
    if (selected.length === expected.length && expected.every(id => selected.includes(id))) { correct++; earnedPoints += points; }
  }
  const score = Math.round(earnedPoints / totalPoints * 100);
  return { score, correct, total: questions.length, earnedPoints, totalPoints, passed: score >= passingScore };
}

export interface CompletionLesson {
  slug: string;
  quiz?: { id?: number | string; documentId?: string } | null;
}

export interface CompletionAttempt {
  quizId?: string | number;
  passed?: boolean;
}

/** Verify all course lessons are completed and every linked quiz has at least one passing attempt. */
export function evaluateCourseCompletion(
  lessons: CompletionLesson[],
  completedLessonSlugs: Iterable<string>,
  attempts: CompletionAttempt[]
): boolean {
  if (!lessons.length) return false;
  const completed = new Set(completedLessonSlugs);
  const lessonsDone = lessons.every(lesson => completed.has(lesson.slug));
  if (!lessonsDone) return false;
  return lessons.every(lesson => {
    if (!lesson.quiz) return true;
    const docId = lesson.quiz.documentId !== undefined ? String(lesson.quiz.documentId) : '';
    const numId = lesson.quiz.id !== undefined ? String(lesson.quiz.id) : '';
    return attempts.some(
      attempt => attempt.passed === true && (
        (docId !== '' && String(attempt.quizId) === docId) ||
        (numId !== '' && String(attempt.quizId) === numId)
      )
    );
  });
}

/** Convert Vietnamese or Latin titles into URL-safe lowercase slugs. */
export function slugifyTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Escape untrusted text before inserting into HTML templates. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Remove answer keys and identity linkage from any public CMS payload. */
export function redactCms<T>(value: T): T {
  if (Array.isArray(value)) return value.map(redactCms) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([key]) => !['isCorrect', 'firebaseUid', 'explanation', 'userEmail', 'email'].includes(key)).map(([key, item]) => [key, redactCms(item)])) as T;
  return value;
}
