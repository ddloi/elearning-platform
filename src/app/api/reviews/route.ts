import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireActor, errorResponse } from '@/lib/server/auth';
import { cmsFetch, requireEnrollment, type CmsCourseRef } from '@/lib/server/cms';
import { AccessError } from '@/lib/security';
import { adminDb } from '@/lib/server/firebase-admin';

export async function POST(request: Request) {
  try {
    const actor = await requireActor(request);
    const parsed = z.object({ courseDocumentId: z.string().regex(/^[a-zA-Z0-9_-]+$/), rating: z.number().int().min(1).max(5), comment: z.string().trim().min(10).max(3000) }).safeParse(await request.json());
    if (!parsed.success) throw new AccessError('Vui lòng chọn số sao và viết nhận xét từ 10 đến 3.000 ký tự.', 400);
    const { data: course } = await cmsFetch<{ data: CmsCourseRef }>(`/courses/${parsed.data.courseDocumentId}`, { populate: { instructor: true } });
    await requireEnrollment(actor, course);
    const profile = await adminDb().doc(`users/${actor.uid}`).get();
    const result = await cmsFetch<{ data?: { documentId?: string } }>('/reviews', {}, 'POST', { course: course.documentId, rating: parsed.data.rating, comment: parsed.data.comment, userName: profile.data()?.name || 'Học viên', userEmail: actor.email, firebaseUid: actor.uid, isApproved: false });
    return NextResponse.json({ success: true, id: result.data?.documentId });
  } catch (error) { return errorResponse(error); }
}
