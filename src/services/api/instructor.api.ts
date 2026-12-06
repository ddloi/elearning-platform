import 'server-only';
import { cmsFetch, ownedCourse, revalidatePublicCms } from '@/lib/server/cms';
import { requireActor } from '@/lib/server/auth';
import { AccessError, requireRole, courseCreateSchema, courseUpdateSchema, safeId } from '@/lib/security';
import type { Course } from '@/types';

export interface CreateCourseData {
  title: string;
  slug: string;
  shortDescription?: string;
  description: string;
  price?: number;
  difficulty: string;
  duration?: number;
  categoryId?: number;
  instructorId?: number;
}

class InstructorApi {
  /**
   * Create a new course as draft (isPublished: false).
   */
  async createCourse(data: CreateCourseData): Promise<Course> {
    const actor = await requireActor();
    requireRole(actor, ['admin', 'instructor']);
    const parsed = courseCreateSchema.safeParse(data);
    if (!parsed.success) throw new AccessError('Thông tin khóa học chưa hợp lệ hoặc chứa trường được bảo vệ.', 400);
    const valid = parsed.data;
    const instructors = await cmsFetch<{ data: Array<{ documentId?: string }> }>('/instructors', { filters: { firebaseUid: { $eq: actor.uid } } });
    const instructorId = valid.instructorId ?? instructors.data?.[0]?.documentId;
    if (!instructorId) throw new AccessError('Tài khoản chưa được liên kết với hồ sơ giảng viên. Vui lòng liên hệ quản trị viên.', 409);
    const payload = {
      title: valid.title,
      slug: valid.slug,
      shortDescription: valid.shortDescription,
      description: valid.description,
      price: valid.price,
      difficulty: valid.difficulty,
      duration: valid.duration,
      category: valid.categoryId,
      instructor: instructorId,
      isPublished: false,
    };

    const response = await cmsFetch<{ data: Course }>('/courses', { status: 'draft' }, 'POST', payload);
    return response.data;
  }

  /**
   * Fetch all courses for instructor (including drafts)
   */
  async getCourses(): Promise<Course[]> {
    const actor = await requireActor();
    requireRole(actor, ['admin', 'instructor']);
    const params = {
      populate: ['category', 'instructor'],
      sort: ['createdAt:desc'],
      status: 'draft',
      ...(actor.role === 'instructor' ? { filters: { instructor: { firebaseUid: { $eq: actor.uid } } } } : {}),
    };
    const response = await cmsFetch<{ data: Course[] }>('/courses', params);
    return response.data || [];
  }

  async getCourseById(documentId: string): Promise<Course> {
    return (await ownedCourse(documentId, await requireActor())) as unknown as Course;
  }

  async updateCourse(documentId: string, data: Partial<CreateCourseData & { isPublished: boolean }>): Promise<Course> {
    const parsed = courseUpdateSchema.safeParse(data);
    if (!parsed.success) throw new AccessError('Thông tin cập nhật không hợp lệ hoặc chứa trường được bảo vệ.', 400);
    const valid = parsed.data;
    const actor = await requireActor();
    const id = safeId(documentId);
    const existing = await ownedCourse(id, actor);
    if (valid.isPublished !== undefined) requireRole(actor, ['admin']);
    const { categoryId, ...rest } = valid;
    const payload = {
      ...rest,
      ...(categoryId !== undefined ? { category: categoryId } : {}),
    };

    if (typeof valid.isPublished === 'boolean') {
      await cmsFetch<{ data: Course }>(`/courses/${id}`, { status: 'draft' }, 'PUT', payload);
      const toggled = await cmsFetch<{ data: Course }>(`/courses/${id}/${valid.isPublished ? 'publish' : 'unpublish'}`, {}, 'POST', {});
      revalidatePublicCms();
      return toggled.data;
    }

    const response = await cmsFetch<{ data: Course }>(`/courses/${id}`, { status: existing.isPublished ? 'published' : 'draft' }, 'PUT', payload);
    revalidatePublicCms();
    return response.data;
  }

  async deleteCourse(documentId: string): Promise<void> {
    const id = safeId(documentId);
    await ownedCourse(id, await requireActor());
    await cmsFetch(`/courses/${id}`, {}, 'DELETE');
    revalidatePublicCms();
  }
}

export const instructorApi = new InstructorApi();
