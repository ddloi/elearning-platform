import 'server-only';
import qs from 'qs';
import { revalidatePath, revalidateTag } from 'next/cache';
import { z } from 'zod';
import { AccessError, requireOwnership, requireRole, safeId, sanitizeCmsQuery, redactCms, courseUpdateSchema, lessonUpdateSchema, type Actor } from '@/lib/security';
import { safeMediaUrl } from './rich-text';
import { optionalActor, requireActor } from './auth';
import { adminDb } from './firebase-admin';

export interface CmsInstructor {
  id?: number;
  documentId?: string;
  name?: string;
  firebaseUid?: string;
}

export interface CmsQuizSummary {
  id?: number;
  documentId?: string;
  title?: string;
}

export interface CmsCourseRef {
  id?: number;
  documentId?: string;
  slug: string;
  title?: string;
  price?: number;
  isPublished?: boolean;
  publishedAt?: string | null;
  instructor?: CmsInstructor | null;
  lessons?: Array<{
    id?: number;
    documentId?: string;
    slug: string;
    order?: number;
    quiz?: CmsQuizSummary | null;
  }>;
}

export interface CmsLessonRef {
  id?: number;
  documentId?: string;
  slug?: string;
  isFree?: boolean;
  course?: CmsCourseRef | null;
}

export interface CmsQuizRef {
  id?: number;
  documentId?: string;
  lesson?: CmsLessonRef | null;
}

export type CmsFetchOptions = {
  cache?: RequestCache;
  next?: { revalidate?: number; tags?: string[] };
};

export function revalidatePublicCms(): void {
  try {
    revalidateTag('cms-public', 'max');
    revalidatePath('/');
    revalidatePath('/courses');
  } catch {
    // Ignore outside Next.js request/action context (e.g., standalone tests).
  }
}

export async function cmsFetch<T = { data: unknown; meta?: unknown }>(
  path: string,
  params: Record<string, unknown> = {},
  method = 'GET',
  data?: unknown,
  fetchOptions?: CmsFetchOptions
): Promise<T> {
  const token = process.env.STRAPI_API_TOKEN;
  if (!token) throw new AccessError('Nội dung trực tuyến chưa được kết nối. Vui lòng liên hệ quản trị viên.', 503);
  const url = new URL(`/api${path}`, process.env.STRAPI_URL || process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337');
  url.search = qs.stringify(params, { encodeValuesOnly: true });
  const cacheConfig: RequestInit & { next?: { revalidate?: number; tags?: string[] } } =
    method === 'GET' && fetchOptions?.next ? { next: fetchOptions.next } : { cache: fetchOptions?.cache || 'no-store' };
  const response = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    ...(data === undefined ? {} : { body: JSON.stringify({ data }) }),
    ...cacheConfig,
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new AccessError(response.status === 404 ? 'Không tìm thấy nội dung.' : 'Không thể cập nhật nội dung. Vui lòng thử lại.', response.status === 404 ? 404 : 502);
  return response.status === 204 ? undefined as T : response.json();
}

export async function ownedCourse(id: string, actor: Actor): Promise<CmsCourseRef> {
  const { data } = await cmsFetch<{ data: CmsCourseRef }>(`/courses/${safeId(id)}`, { populate: { instructor: true, lessons: { populate: { quiz: true } } }, status: 'draft' });
  requireOwnership(actor, data?.instructor?.firebaseUid);
  return data;
}

export async function requireEnrollment(actor: Actor, course: { slug?: string; instructor?: CmsInstructor | null }): Promise<void> {
  if (actor.role === 'admin' || (actor.role === 'instructor' && course.instructor?.firebaseUid === actor.uid)) return;
  const enrollment = await adminDb().doc(`users/${actor.uid}/enrollments/${safeId(course.slug)}`).get();
  if (!enrollment.exists || !['active', 'completed'].includes(enrollment.data()?.status)) throw new AccessError('Vui lòng ghi danh khóa học để xem nội dung này.');
}

export async function readCms(path: string, rawParams: Record<string, unknown> = {}) {
  const cleanParams = sanitizeCmsQuery(path, rawParams);
  const actor = await optionalActor();
  const safePagination = {
    page: cleanParams.pagination?.page ?? 1,
    pageSize: Math.max(1, Math.min(100, cleanParams.pagination?.pageSize ?? (cleanParams.publicationState === 'preview' ? 100 : 12))),
  };

  if (cleanParams.publicationState === 'preview') {
    if (!actor) throw new AccessError('Vui lòng đăng nhập để quản lý nội dung.', 401);
    requireRole(actor, ['admin', 'instructor']);
    if (actor.role !== 'admin' && !path.startsWith('/courses') && !path.startsWith('/lessons')) throw new AccessError('Không có quyền truy cập bản nháp này.');

    let filters = cleanParams.filters;
    if (path.startsWith('/courses')) {
      if (path.split('/').length === 3) await ownedCourse(path.split('/')[2], actor);
      else if (actor.role === 'instructor') {
        filters = filters ? { $and: [filters, { instructor: { firebaseUid: { $eq: actor.uid } } }] } : { instructor: { firebaseUid: { $eq: actor.uid } } };
      }
    }
    if (path.startsWith('/lessons')) {
      if (actor.role === 'instructor') {
        filters = filters ? { $and: [filters, { course: { instructor: { firebaseUid: { $eq: actor.uid } } } }] } : { course: { instructor: { firebaseUid: { $eq: actor.uid } } } };
      }
      const result = await cmsFetch<{ data: CmsLessonRef | CmsLessonRef[] | null }>(path, {
        ...(filters ? { filters } : {}),
        ...(cleanParams.sort ? { sort: cleanParams.sort } : {}),
        pagination: safePagination,
        populate: { course: { populate: { instructor: true } }, quiz: true, attachments: true },
        status: 'draft',
      });
      const items = Array.isArray(result.data) ? result.data : result.data ? [result.data] : [];
      if (!Array.isArray(result.data) && !result.data) throw new AccessError('Không tìm thấy bài học.', 404);
      for (const item of items) requireOwnership(actor, item?.course?.instructor?.firebaseUid);
      return redactCms(result);
    }
    const populate = path.startsWith('/courses') ? { instructor: true, category: true, thumbnail: true, lessons: { fields: ['title', 'slug', 'duration', 'order', 'isFree', 'chapter'] } } : {};
    return redactCms(await cmsFetch(path, {
      ...(filters ? { filters } : {}),
      ...(cleanParams.sort ? { sort: cleanParams.sort } : {}),
      pagination: safePagination,
      populate,
      status: 'draft',
    }));
  }

  if (path.startsWith('/lessons') || path.startsWith('/quizzes')) {
    const quiz = path.startsWith('/quizzes');
    if (quiz && !actor) throw new AccessError('Vui lòng đăng nhập để làm bài kiểm tra.', 401);
    const populate = quiz
      ? { questions: { populate: { options: true } }, lesson: { populate: { course: { populate: { instructor: true } } } } }
      : { course: { populate: { instructor: true } }, quiz: true, attachments: true };
    const result = await cmsFetch<{ data: (CmsLessonRef & CmsQuizRef) | (CmsLessonRef & CmsQuizRef)[] | null }>(path, {
      ...(cleanParams.filters ? { filters: cleanParams.filters } : {}),
      ...(cleanParams.sort ? { sort: cleanParams.sort } : {}),
      pagination: { page: safePagination.page, pageSize: Math.min(25, safePagination.pageSize) },
      populate,
      status: 'published',
    });
    if (!Array.isArray(result.data) && !result.data) throw new AccessError('Không tìm thấy nội dung.', 404);
    const items = Array.isArray(result.data) ? result.data : [result.data];
    for (const item of items) {
      if (!item) continue;
      const course = quiz ? item?.lesson?.course : item?.course;
      if (course && (!course.isPublished || !course.publishedAt)) throw new AccessError('Khóa học chưa được xuất bản.', 404);
      if (!course) throw new AccessError('Nội dung chưa được liên kết với khóa học.', 409);
      if (quiz || !item.isFree) {
        if (!actor) throw new AccessError('Vui lòng đăng nhập để học tiếp.', 401);
        await requireEnrollment(actor, course);
      }
    }
    return redactCms(result);
  }

  const populate = path.startsWith('/courses')
    ? { category: true, instructor: { populate: { avatar: true } }, thumbnail: true, lessons: { fields: ['title', 'slug', 'duration', 'order', 'isFree', 'chapter'] }, reviews: { fields: ['rating', 'comment', 'userName', 'userAvatar', 'createdAt'], filters: { isApproved: { $eq: true } } } }
    : path.startsWith('/instructors')
      ? { avatar: true }
      : {};
  const existingFilters = cleanParams.filters;
  const filters = path.startsWith('/courses')
    ? (existingFilters ? { $and: [existingFilters, { isPublished: { $eq: true } }] } : { isPublished: { $eq: true } })
    : existingFilters;
  const result = await cmsFetch<{ data: CmsCourseRef | CmsCourseRef[] | null; meta?: unknown }>(
    path,
    {
      ...(filters ? { filters } : {}),
      ...(cleanParams.sort ? { sort: cleanParams.sort } : {}),
      populate,
      status: 'published',
      pagination: safePagination,
    },
    'GET',
    undefined,
    { next: { revalidate: 60, tags: ['cms-public'] } }
  );
  if (path.startsWith('/courses')) {
    if (Array.isArray(result.data)) result.data = result.data.filter(course => course.isPublished === true && course.publishedAt);
    else if (!result.data?.isPublished || !result.data?.publishedAt) throw new AccessError('Khóa học chưa được xuất bản.', 404);
  }
  return redactCms(result);
}

export async function mutateCms(method: string, path: string, input: Record<string, unknown> = {}) {
  const actor = await requireActor();
  const match = path.match(/^\/(courses|lessons)\/([a-zA-Z0-9_-]+)$/);
  if (!match || !['PUT', 'DELETE'].includes(method)) throw new AccessError('Thao tác không được hỗ trợ.', 400);
  if (input === null || typeof input !== 'object' || Array.isArray(input)) throw new AccessError('Dữ liệu cập nhật không hợp lệ.', 400);
  let targetCoursePublished = false;
  if (match[1] === 'courses') {
    const owned = await ownedCourse(match[2], actor);
    targetCoursePublished = owned.isPublished === true;
    if ('isPublished' in input || 'publishedAt' in input) requireRole(actor, ['admin']);
  } else {
    const { data } = await cmsFetch<{ data: CmsLessonRef }>(path, { populate: { course: { populate: { instructor: true } } }, status: 'draft' });
    requireOwnership(actor, data?.course?.instructor?.firebaseUid);
  }
  const schema = match[1] === 'courses'
    ? courseUpdateSchema.omit({ categoryId: true }).extend({ category: courseUpdateSchema.shape.categoryId, publishedAt: z.string().max(100).nullable().optional() })
    : lessonUpdateSchema;
  if (method === 'PUT' && !schema.safeParse(input).success) throw new AccessError('Dữ liệu cập nhật không hợp lệ.', 400);
  const allowed = match[1] === 'courses'
    ? ['title', 'slug', 'description', 'shortDescription', 'price', 'duration', 'difficulty', 'category', 'isPublished', 'publishedAt']
    : ['title', 'slug', 'content', 'videoUrl', 'duration', 'order', 'chapter', 'isFree'];
  const data = Object.fromEntries(Object.entries(input).filter(([key]) => allowed.includes(key)));
  if (match[1] === 'lessons' && method === 'PUT' && typeof data.videoUrl === 'string' && data.videoUrl.trim() && !safeMediaUrl(data.videoUrl.trim())) {
    throw new AccessError('Đường dẫn video không hợp lệ.', 400);
  }
  if (match[1] === 'courses' && method === 'PUT' && typeof input.isPublished === 'boolean') {
    delete data.publishedAt;
    await cmsFetch(path, { status: 'draft' }, method, data);
    const updated = await cmsFetch(`${path}/${input.isPublished ? 'publish' : 'unpublish'}`, {}, 'POST', {});
    revalidatePublicCms();
    return updated;
  }
  const updateParams = method === 'PUT' && match[1] === 'courses' ? { status: targetCoursePublished ? 'published' : 'draft' } : {};
  const result = await cmsFetch(path, updateParams, method, method === 'DELETE' ? undefined : data);
  revalidatePublicCms();
  return result;
}
