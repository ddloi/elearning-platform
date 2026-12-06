import { NextResponse } from 'next/server';
import { requireActor, errorResponse } from '@/lib/server/auth';
import { enroll, loadCourse, markComplete } from '@/lib/server/learning';
import { adminDb } from '@/lib/server/firebase-admin';
import { requireEnrollment } from '@/lib/server/cms';
import { AccessError, safeId } from '@/lib/security';

export async function POST(request: Request) {
  try {
    const actor = await requireActor(request);
    const { action, courseSlug, lessonId } = await request.json();
    const slug = safeId(courseSlug);
    if (action === 'enroll') return NextResponse.json(await enroll(actor, slug));
    if (action === 'complete') return NextResponse.json(await markComplete(actor, slug, safeId(lessonId)));
    if (action === 'reset') {
      await requireEnrollment(actor, await loadCourse(slug));
      await adminDb().doc(`users/${actor.uid}/progress/${slug}`).delete();
      // Keep earned certificates and completion credit; resetting study progress is not revocation.
      return NextResponse.json({ success: true });
    }
    throw new AccessError('Thao tác không hợp lệ.', 400);
  } catch (error) { return errorResponse(error); }
}
