import { NextResponse } from 'next/server';
import { z } from 'zod';
import { FieldValue } from 'firebase-admin/firestore';
import { adminAuth, adminDb } from '@/lib/server/firebase-admin';
import { requireActor, errorResponse } from '@/lib/server/auth';
import { requireRole, AccessError } from '@/lib/security';
import { cmsFetch } from '@/lib/server/cms';

export async function POST(request: Request) {
  let createdUid: string | undefined;
  try {
    const actor = await requireActor(request);
    requireRole(actor, ['admin']);
    const input = z.object({ email: z.email(), password: z.string().min(12).max(128), fullName: z.string().trim().min(2).max(100) }).safeParse(await request.json());
    if (!input.success) throw new AccessError('Email, họ tên hoặc mật khẩu chưa hợp lệ (mật khẩu tối thiểu 12 ký tự).', 400);
    if (!process.env.STRAPI_API_TOKEN) throw new AccessError('Vui lòng kết nối CMS trước khi tạo giảng viên.', 503);
    const user = await adminAuth().createUser({ email: input.data.email, password: input.data.password, displayName: input.data.fullName, emailVerified: false });
    createdUid = user.uid;
    const instructor = await cmsFetch<{ data: { documentId: string } }>('/instructors', { status: 'published' }, 'POST', { name: input.data.fullName, slug: `instructor-${user.uid.toLowerCase()}`, firebaseUid: user.uid });
    await adminDb().doc(`users/${user.uid}`).set({ uid: user.uid, email: input.data.email, name: input.data.fullName, role: 'instructor', status: 'active', instructorDocumentId: instructor.data.documentId, points: 0, completedCourses: 0, createdAt: FieldValue.serverTimestamp() });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (createdUid) await adminAuth().deleteUser(createdUid).catch(() => undefined);
    return errorResponse(error);
  }
}
