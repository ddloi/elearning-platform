import { z } from 'zod';

/** Shared, side-effect-free authorization and grading rules. */
export const courseUpdateSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  slug: z.string().regex(/^[a-z0-9-]{1,160}$/).optional(),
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
  slug: z.string().regex(/^[a-z0-9-]{1,160}$/),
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
  slug: z.string().regex(/^[a-z0-9-]{1,160}$/).optional(),
  content: z.string().max(200000).optional(),
  videoUrl: z.string().max(2000).optional(),
  duration: z.number().int().nonnegative().optional(),
  order: z.number().int().nonnegative().optional(),
  chapter: z.string().max(200).optional(),
  isFree: z.boolean().optional(),
}).strict();

export const lessonCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().regex(/^[a-z0-9-]{1,160}$/),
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
  subject: z.string().trim().min(1).max(200).refine(v => !/[\r\n]/.test(v), 'Tiêu đề email không hợp lệ.'),
  html: z.string().trim().min(1).max(20000),
}).strict();

export class AccessError extends Error {
  constructor(message: string, public status = 403) { super(message); }
}

export interface Actor { uid: string; email: string; role: 'student' | 'instructor' | 'admin' }

export function resolveActor(uid: string, email: string, verified: boolean, profile: Record<string, unknown>): Actor {
  if (!verified) throw new AccessError('Vui lòng xác minh email trước khi tiếp tục.');
  if (profile.status === 'locked') throw new AccessError('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');
  if (profile.status !== 'active') throw new AccessError('Tài khoản chưa được kích hoạt hoặc đang bị tạm ngưng.');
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
  if (!origin) throw new AccessError('Nguồn yêu cầu không hợp lệ.');
  const allowedOrigins = new Set<string>([new URL(requestUrl).origin]);
  for (const envUrl of [process.env.APP_ORIGIN, process.env.NEXT_PUBLIC_APP_URL]) {
    if (envUrl) {
      try {
        allowedOrigins.add(new URL(envUrl).origin);
      } catch {
        // Ignore invalid configured URL
      }
    }
  }
  if (!allowedOrigins.has(origin)) throw new AccessError('Nguồn yêu cầu không hợp lệ.');
}

/** Validate a relative client redirect path, blocking external or backslash protocol-relative URLs. */
export function safeRedirectPath(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || /[\u0000-\u001f\u007f]/.test(value)) {
    return null;
  }
  return value;
}

const CMS_PATH_RE = /^\/(courses|categories|instructors|lessons|quizzes)(\/[a-zA-Z0-9_-]{1,160})?$/;
const cmsPaginationSchema = z.object({
  page: z.number().int().min(1).max(1000).optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
}).strict();

const coursesFilterSchema = z.object({
  $or: z.array(z.union([
    z.object({ title: z.object({ $containsi: z.string().max(120) }).strict() }).strict(),
    z.object({ shortDescription: z.object({ $containsi: z.string().max(120) }).strict() }).strict(),
  ])).max(2).optional(),
  category: z.object({ slug: z.object({ $eq: z.string().regex(/^[a-z0-9-]{1,160}$/) }).strict() }).strict().optional(),
  difficulty: z.object({ $eq: z.enum(['beginner', 'intermediate', 'advanced']) }).strict().optional(),
  slug: z.object({ $eq: z.string().regex(/^[a-zA-Z0-9_-]{1,160}$/) }).strict().optional(),
}).strict();

const publicLessonFilterSchema = z.object({
  slug: z.object({ $eq: z.string().regex(/^[a-zA-Z0-9_-]{1,160}$/) }).strict().optional(),
}).strict();

const previewLessonFilterSchema = z.object({
  slug: z.object({ $eq: z.string().regex(/^[a-zA-Z0-9_-]{1,160}$/) }).strict().optional(),
  course: z.object({ documentId: z.object({ $eq: z.string().regex(/^[a-zA-Z0-9_-]{1,160}$/) }).strict() }).strict().optional(),
}).strict();

const quizFilterSchema = z.object({
  id: z.object({ $eq: z.union([z.number().int().positive(), z.string().regex(/^\d{1,20}$/)]) }).strict().optional(),
}).strict();

const SORT_ALLOWLIST: Record<string, Set<string>> = {
  courses: new Set(['createdAt:desc', 'totalStudents:desc', 'averageRating:desc', 'price:asc', 'price:desc']),
  categories: new Set(['name:asc']),
  lessons: new Set(['order:asc']),
  instructors: new Set([]),
  quizzes: new Set([]),
};

const cmsTopLevelSchema = z.object({
  filters: z.record(z.string(), z.unknown()).optional(),
  sort: z.array(z.string().max(64)).max(3).optional(),
  pagination: cmsPaginationSchema.optional(),
  publicationState: z.literal('preview').optional(),
  status: z.enum(['published', 'draft']).optional(),
  populate: z.unknown().optional(),
}).strict();

export interface SanitizedCmsQuery {
  filters?: Record<string, unknown>;
  sort?: string[];
  pagination?: { page?: number; pageSize?: number };
  publicationState?: 'preview';
}

/** Validate and rebuild CMS query params from an explicit per-endpoint allowlist. */
export function sanitizeCmsQuery(path: string, rawParams: unknown = {}): SanitizedCmsQuery {
  const pathMatch = path.match(CMS_PATH_RE);
  if (!pathMatch) throw new AccessError('Nội dung không hợp lệ.', 400);
  const resource = pathMatch[1];

  if (rawParams === undefined) return {};
  if (rawParams === null || typeof rawParams !== 'object' || Array.isArray(rawParams)) {
    throw new AccessError('Tham số truy vấn không hợp lệ.', 400);
  }

  const normalizedInput = Object.fromEntries(Object.entries(rawParams).filter(([, v]) => v !== undefined));
  const top = cmsTopLevelSchema.safeParse(normalizedInput);
  if (!top.success) throw new AccessError('Tham số truy vấn không hợp lệ.', 400);

  const out: SanitizedCmsQuery = {};
  if (top.data.publicationState === 'preview') out.publicationState = 'preview';
  if (top.data.pagination) out.pagination = top.data.pagination;

  if (top.data.sort) {
    const allowed = SORT_ALLOWLIST[resource];
    if (!top.data.sort.every(item => allowed.has(item))) {
      throw new AccessError('Tham số sắp xếp không hợp lệ.', 400);
    }
    if (top.data.sort.length > 0) out.sort = top.data.sort;
  }

  if (top.data.filters) {
    let parsedFilters: { success: boolean; data?: Record<string, unknown> };
    if (resource === 'courses') parsedFilters = coursesFilterSchema.safeParse(top.data.filters);
    else if (resource === 'lessons') {
      parsedFilters = (out.publicationState === 'preview' ? previewLessonFilterSchema : publicLessonFilterSchema).safeParse(top.data.filters);
    } else if (resource === 'quizzes') parsedFilters = quizFilterSchema.safeParse(top.data.filters);
    else parsedFilters = z.object({}).strict().safeParse(top.data.filters);

    if (!parsedFilters.success) throw new AccessError('Bộ lọc truy vấn không hợp lệ.', 400);
    if (parsedFilters.data && Object.keys(parsedFilters.data).length > 0) {
      out.filters = parsedFilters.data;
    }
  }

  return out;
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
    if (!Array.isArray(q.options) || q.options.length === 0) throw new AccessError('Bài kiểm tra chưa được cấu hình đáp án.', 409);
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
    .replace(/^-+|-+$/g, '')
    .slice(0, 150)
    .replace(/-+$/, '');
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
