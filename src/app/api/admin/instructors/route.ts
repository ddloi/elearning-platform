import { NextResponse } from 'next/server';
import { z } from 'zod';
import { FieldValue } from 'firebase-admin/firestore';
import { adminAuth, adminDb } from '@/lib/server/firebase-admin';
import { requireActor, errorResponse, readJsonObject } from '@/lib/server/auth';
import { requireRole, AccessError } from '@/lib/security';
import { cmsFetch } from '@/lib/server/cms';

export async function POST(request: Request) {
  let createdUid: string | undefined;
  let createdInstructorDocId: string | undefined;
  try {
    const actor = await requireActor(request);
    requireRole(actor, ['admin']);
    const input = z.object({ email: z.email(), password: z.string().min(12).max(128), fullName: z.string().trim().min(2).max(100) }).safeParse(await readJsonObject(request));
    if (!input.success) throw new AccessError('Email, họ tên hoặc mật khẩu chưa hợp lệ (mật khẩu tối thiểu 12 ký tự).', 400);
    if (!process.env.STRAPI_API_TOKEN) throw new AccessError('Vui lòng kết nối CMS trước khi tạo giảng viên.', 503);

    const normalizedEmail = input.data.email.trim().toLowerCase();
    let user;
    try {
      user = await adminAuth().createUser({ email: normalizedEmail, password: input.data.password, displayName: input.data.fullName, emailVerified: false });
    } catch (error: unknown) {
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
      if (code === 'auth/email-already-exists') {
        throw new AccessError('Email này đã tồn tại trên hệ thống.', 409);
      }
      throw error;
    }
    createdUid = user.uid;
    const instructor = await cmsFetch<{ data: { documentId: string } }>('/instructors', { status: 'published' }, 'POST', { name: input.data.fullName, slug: `instructor-${user.uid.toLowerCase()}`, firebaseUid: user.uid });
    createdInstructorDocId = instructor.data?.documentId;
    await adminDb().doc(`users/${user.uid}`).set({ uid: user.uid, email: normalizedEmail, name: input.data.fullName, role: 'instructor', status: 'active', instructorDocumentId: createdInstructorDocId, points: 0, completedCourses: 0, createdAt: FieldValue.serverTimestamp() });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (createdInstructorDocId) await cmsFetch(`/instructors/${createdInstructorDocId}`, {}, 'DELETE').catch(() => undefined);
    if (createdUid) await adminAuth().deleteUser(createdUid).catch(() => undefined);
    return errorResponse(error);
  }
}
