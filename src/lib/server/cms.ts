import 'server-only';
import qs from 'qs';
import { AccessError, requireOwnership, requireRole, safeId, redactCms, courseUpdateSchema, lessonUpdateSchema, type Actor } from '@/lib/security';
import { optionalActor, requireActor } from './auth';
import { adminDb } from './firebase-admin';

export async function cmsFetch<T = any>(path: string, params: Record<string, unknown> = {}, method = 'GET', data?: unknown): Promise<T> {
  const token = process.env.STRAPI_API_TOKEN;
  if (!token) throw new AccessError('Nội dung trực tuyến chưa được kết nối. Vui lòng liên hệ quản trị viên.', 503);
  const url = new URL(`/api${path}`, process.env.STRAPI_URL || process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337');
  url.search = qs.stringify(params, { encodeValuesOnly: true });
  const response = await fetch(url, { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, ...(data === undefined ? {} : { body: JSON.stringify({ data }) }), cache: 'no-store', signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new AccessError(response.status === 404 ? 'Không tìm thấy nội dung.' : 'Không thể cập nhật nội dung. Vui lòng thử lại.', response.status === 404 ? 404 : 502);
  return response.status === 204 ? undefined as T : response.json();
}

export async function ownedCourse(id: string, actor: Actor) {
  const { data } = await cmsFetch(`/courses/${safeId(id)}`, { populate: { instructor: true, lessons: { populate: { quiz: true } } } });
  requireOwnership(actor, data?.instructor?.firebaseUid);
  return data;
}

export async function requireEnrollment(actor: Actor, course: any): Promise<void> {
  if (actor.role === 'admin' || (actor.role === 'instructor' && course.instructor?.firebaseUid === actor.uid)) return;
  const enrollment = await adminDb().doc(`users/${actor.uid}/enrollments/${safeId(course.slug)}`).get();
  if (!enrollment.exists || !['active', 'completed'].includes(enrollment.data()?.status)) throw new AccessError('Vui lòng ghi danh khóa học để xem nội dung này.');
}

export async function readCms(path: string, params: Record<string, any> = {}) {
  if (!/^\/(courses|categories|instructors|lessons|quizzes)(\/[a-zA-Z0-9_-]+)?$/.test(path)) throw new AccessError('Nội dung không hợp lệ.', 400);
  const actor = await optionalActor();
  if (params.publicationState === 'preview') {
    if (!actor) throw new AccessError('Vui lòng đăng nhập để quản lý nội dung.', 401);
    requireRole(actor, ['admin', 'instructor']);
    if (actor.role !== 'admin' && !path.startsWith('/courses') && !path.startsWith('/lessons')) throw new AccessError('Không có quyền truy cập bản nháp này.');
    if (path.startsWith('/courses')) {
      if (path.split('/').length === 3) await ownedCourse(path.split('/')[2], actor);
      else if (actor.role === 'instructor') params = { ...params, filters: { $and: [params.filters || {}, { instructor: { firebaseUid: { $eq: actor.uid } } }] } };
    }
    if (path.startsWith('/lessons')) {
      const result = await cmsFetch(path, { ...params, populate: { course: { populate: { instructor: true } }, quiz: true, attachments: true } });
      for (const item of Array.isArray(result.data) ? result.data : [result.data]) requireOwnership(actor, item?.course?.instructor?.firebaseUid);
      return redactCms(result);
    }
    const populate = path.startsWith('/courses') ? { instructor: true, category: true, thumbnail: true, lessons: { fields: ['title', 'slug', 'duration', 'order', 'isFree', 'chapter'] } } : {};
    return redactCms(await cmsFetch(path, { ...params, populate, status: 'draft' }));
  }
  if (path.startsWith('/lessons') || path.startsWith('/quizzes')) {
    const quiz = path.startsWith('/quizzes');
    const populate = quiz ? { questions: { populate: { options: true } }, lesson: { populate: { course: { populate: { instructor: true } } } } } : { course: { populate: { instructor: true } }, quiz: true, attachments: true };
    const result = await cmsFetch(path, { ...params, populate, status: 'published' });
    for (const item of Array.isArray(result.data) ? result.data : [result.data]) {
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
  const populate = path.startsWith('/courses') ? { category: true, instructor: { populate: { avatar: true } }, thumbnail: true, lessons: { fields: ['title', 'slug', 'duration', 'order', 'isFree', 'chapter'] }, reviews: { fields: ['rating', 'comment', 'userName', 'userAvatar', 'createdAt'], filters: { isApproved: { $eq: true } } } } : path.startsWith('/instructors') ? { avatar: true } : {};
  const filters = path.startsWith('/courses') ? { $and: [params.filters || {}, { isPublished: { $eq: true } }] } : params.filters;
  const result = await cmsFetch(path, { ...params, filters, populate, status: 'published', pagination: { ...params.pagination, pageSize: Math.min(100, Number(params.pagination?.pageSize) || 12) } });
  if (path.startsWith('/courses')) {
    if (Array.isArray(result.data)) result.data = result.data.filter((course: any) => course.isPublished === true && course.publishedAt);
    else if (!result.data?.isPublished || !result.data?.publishedAt) throw new AccessError('Khóa học chưa được xuất bản.', 404);
  }
  return redactCms(result);
}

export async function mutateCms(method: string, path: string, input: Record<string, unknown> = {}) {
  const actor = await requireActor();
  const match = path.match(/^\/(courses|lessons)\/([a-zA-Z0-9_-]+)$/);
  if (!match || !['PUT', 'DELETE'].includes(method)) throw new AccessError('Thao tác không được hỗ trợ.', 400);
  if (match[1] === 'courses') {
    await ownedCourse(match[2], actor);
    if ('isPublished' in input || 'publishedAt' in input) requireRole(actor, ['admin']);
  } else {
    const { data } = await cmsFetch(path, { populate: { course: { populate: { instructor: true } } } });
    requireOwnership(actor, data?.course?.instructor?.firebaseUid);
  }
  const schema = match[1] === 'courses' ? courseUpdateSchema.omit({ categoryId: true }).extend({ category: courseUpdateSchema.shape.categoryId, publishedAt: courseUpdateSchema.shape.title.nullable() }) : lessonUpdateSchema;
  if (method === 'PUT' && !schema.safeParse(input).success) throw new AccessError('Dữ liệu cập nhật không hợp lệ.', 400);
  const allowed = match[1] === 'courses' ? ['title', 'slug', 'description', 'shortDescription', 'price', 'duration', 'difficulty', 'category', 'isPublished', 'publishedAt'] : ['title', 'slug', 'content', 'videoUrl', 'duration', 'order', 'chapter', 'isFree'];
  const data = Object.fromEntries(Object.entries(input).filter(([key]) => allowed.includes(key)));
  if (match[1] === 'courses' && method === 'PUT' && typeof input.isPublished === 'boolean') {
    delete data.publishedAt;
    await cmsFetch(path, {}, method, data);
    return cmsFetch(`${path}/${input.isPublished ? 'publish' : 'unpublish'}`, {}, 'POST', {});
  }
  return cmsFetch(path, {}, method, method === 'DELETE' ? undefined : data);
}
