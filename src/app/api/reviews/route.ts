import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireActor, errorResponse, readJsonObject } from '@/lib/server/auth';
import { cmsFetch, requireEnrollment, type CmsCourseRef } from '@/lib/server/cms';
import { AccessError, safeId } from '@/lib/security';
import { adminDb } from '@/lib/server/firebase-admin';

export async function POST(request: Request) {
  try {
    const actor = await requireActor(request);
    const parsed = z.object({
      courseDocumentId: z.string().regex(/^[a-zA-Z0-9_-]{1,160}$/),
      rating: z.number().int().min(1).max(5),
      comment: z.string().trim().min(10).max(3000),
    }).safeParse(await readJsonObject(request));
    if (!parsed.success) throw new AccessError('Vui lòng chọn số sao và viết nhận xét từ 10 đến 3.000 ký tự.', 400);

    const courseId = safeId(parsed.data.courseDocumentId);
    const { data: course } = await cmsFetch<{ data: CmsCourseRef }>(`/courses/${courseId}`, { populate: { instructor: true }, status: 'published' });
    if (!course?.isPublished || !course.publishedAt) throw new AccessError('Khóa học chưa được xuất bản.', 404);
    if (course.instructor?.firebaseUid === actor.uid) {
      throw new AccessError('Giảng viên không thể tự đánh giá khóa học của mình.', 403);
    }
    await requireEnrollment(actor, course);

    const existing = await cmsFetch<{ data: Array<{ documentId?: string }> }>('/reviews', {
      filters: { firebaseUid: { $eq: actor.uid }, course: { documentId: { $eq: course.documentId || courseId } } },
      pagination: { page: 1, pageSize: 1 },
    });
    if (existing.data?.length) {
      throw new AccessError('Bạn đã gửi đánh giá cho khóa học này rồi.', 409);
    }

    const profile = await adminDb().doc(`users/${actor.uid}`).get();
    const result = await cmsFetch<{ data?: { documentId?: string } }>('/reviews', {}, 'POST', { course: course.documentId, rating: parsed.data.rating, comment: parsed.data.comment, userName: profile.data()?.name || 'Học viên', userEmail: actor.email, firebaseUid: actor.uid, isApproved: false });
    return NextResponse.json({ success: true, id: result.data?.documentId });
  } catch (error) { return errorResponse(error); }
}
