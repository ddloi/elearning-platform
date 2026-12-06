import 'server-only';
import { cmsFetch, ownedCourse } from '@/lib/server/cms';
import { requireActor } from '@/lib/server/auth';
import { AccessError, requireRole, courseUpdateSchema } from '@/lib/security';
import { z } from 'zod';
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
    z.object({ title: z.string().trim().min(3).max(200), slug: z.string().regex(/^[a-z0-9-]+$/), description: z.string().min(1).max(100000), price: z.number().min(0).optional(), difficulty: z.enum(['beginner', 'intermediate', 'advanced']) }).parse(data);
    const instructors = await cmsFetch('/instructors', { filters: { firebaseUid: { $eq: actor.uid } } });
    const instructorId = actor.role === 'admin' ? data.instructorId : instructors.data?.[0]?.documentId;
    if (!instructorId) throw new AccessError('Tài khoản chưa được liên kết với hồ sơ giảng viên. Vui lòng liên hệ quản trị viên.', 409);
    const payload = {
      title: data.title,
      slug: data.slug,
      shortDescription: data.shortDescription,
      description: data.description,
      price: data.price,
      difficulty: data.difficulty,
      duration: data.duration,
      category: data.categoryId,
      instructor: instructorId,
      isPublished: false,
      publishedAt: null,
    };
    
    // Strapi POST format: { data: { ...fields } }
    // Our StrapiClient handles wrapping it in `{ data }` in the `.post()` method
    const response = await cmsFetch<{ data: Course }>('/courses', {}, 'POST', payload);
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
    return ownedCourse(documentId, await requireActor());
  }

  async updateCourse(documentId: string, data: Partial<CreateCourseData & { isPublished: boolean }>): Promise<Course> {
    const parsed = courseUpdateSchema.safeParse(data);
    if (!parsed.success) throw new AccessError('Thông tin cập nhật không hợp lệ hoặc chứa trường được bảo vệ.', 400);
    data = parsed.data;
    const actor = await requireActor();
    await ownedCourse(documentId, actor);
    if (data.isPublished !== undefined) requireRole(actor, ['admin']);
    const payload = {
      ...data,
      category: data.categoryId,
    };
    // Remove undefined/mapped fields
    delete payload.categoryId;
    delete payload.instructorId;
    
    const response = await cmsFetch<{ data: Course }>(`/courses/${documentId}`, {}, 'PUT', payload);
    return response.data;
  }

  async deleteCourse(documentId: string): Promise<void> {
    await ownedCourse(documentId, await requireActor());
    await cmsFetch(`/courses/${documentId}`, {}, 'DELETE');
  }
}

export const instructorApi = new InstructorApi();
