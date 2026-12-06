'use server';

import { cmsFetch, ownedCourse, revalidatePublicCms, type CmsLessonRef } from '@/lib/server/cms';
import { requireActor } from '@/lib/server/auth';
import { AccessError, safeId, lessonCreateSchema, lessonUpdateSchema } from '@/lib/security';
import { safeMediaUrl } from '@/lib/server/rich-text';
import { revalidatePath } from 'next/cache';

export interface CreateLessonData {
  title: string;
  slug: string;
  content: string;
  videoUrl?: string;
  duration?: number;
  order: number;
  chapter?: string;
  isFree?: boolean;
  courseId: string;
}

function assertValidVideoUrl(videoUrl?: string): void {
  if (videoUrl?.trim() && !safeMediaUrl(videoUrl.trim())) {
    throw new AccessError('Đường dẫn video không hợp lệ.', 400);
  }
}

/**
 * Nhận dữ liệu từ form để tạo một bài học (lesson/video) mới và liên kết nó vào khóa học.
 * Gọi API lên CMS Strapi và xóa cache của Next.js để UI cập nhật ngay.
 */
export async function createLessonAction(data: CreateLessonData) {
  try {
    const parsed = lessonCreateSchema.safeParse(data);
    if (!parsed.success) throw new AccessError('Thông tin bài học không hợp lệ.', 400);
    const valid = parsed.data;
    assertValidVideoUrl(valid.videoUrl);
    await ownedCourse(valid.courseId, await requireActor());
    const payload = {
      title: valid.title,
      slug: valid.slug,
      content: valid.content,
      videoUrl: valid.videoUrl?.trim() || '',
      duration: valid.duration,
      order: valid.order,
      chapter: valid.chapter,
      isFree: valid.isFree,
      course: valid.courseId,
    };
    await cmsFetch('/lessons', {}, 'POST', payload);
    revalidatePath(`/instructor/courses/${valid.courseId}/lessons`);
    revalidatePublicCms();
    return { success: true };
  } catch (error: unknown) {
    console.error('Failed to create lesson:', error);
    return { success: false, error: error instanceof AccessError ? error.message : 'Tạo bài học thất bại' };
  }
}

/**
 * Cập nhật thông tin bài học (đổi tên, thay link video, sửa nội dung bài giảng...).
 * Gọi API update của Strapi và xóa cache trang danh sách bài học.
 */
export async function updateLessonAction(documentId: string, data: Partial<CreateLessonData>, courseId: string) {
  try {
    await verifyLessonOwnership(documentId, courseId);
    const fields = { ...data };
    delete fields.courseId;
    const parsed = lessonUpdateSchema.safeParse(fields);
    if (!parsed.success) throw new AccessError('Thông tin bài học không hợp lệ hoặc chứa trường được bảo vệ.', 400);
    assertValidVideoUrl(parsed.data.videoUrl);
    const payload = {
      ...parsed.data,
      ...(parsed.data.videoUrl !== undefined ? { videoUrl: parsed.data.videoUrl.trim() } : {}),
    };
    await cmsFetch(`/lessons/${safeId(documentId)}`, { status: 'draft' }, 'PUT', payload);
    revalidatePath(`/instructor/courses/${courseId}/lessons`);
    revalidatePublicCms();
    return { success: true };
  } catch (error: unknown) {
    console.error('Failed to update lesson:', error);
    return { success: false, error: error instanceof AccessError ? error.message : 'Cập nhật bài học thất bại' };
  }
}

/**
 * Xóa một bài học khỏi hệ thống dựa vào documentId của bài học đó.
 */
export async function deleteLessonAction(documentId: string, courseId: string) {
  try {
    await verifyLessonOwnership(documentId, courseId);
    await cmsFetch(`/lessons/${safeId(documentId)}`, {}, 'DELETE');
    revalidatePath(`/instructor/courses/${courseId}/lessons`);
    revalidatePublicCms();
    return { success: true };
  } catch (error: unknown) {
    console.error('Failed to delete lesson:', error);
    return { success: false, error: error instanceof AccessError ? error.message : 'Xóa bài học thất bại' };
  }
}

async function verifyLessonOwnership(id: string, courseId: string): Promise<void> {
  const course = await ownedCourse(courseId, await requireActor());
  const { data } = await cmsFetch<{ data: CmsLessonRef }>(`/lessons/${safeId(id)}`, { populate: { course: true }, status: 'draft' });
  if (data?.course?.documentId !== course.documentId) throw new AccessError('Bài học không thuộc khóa học này.');
}
