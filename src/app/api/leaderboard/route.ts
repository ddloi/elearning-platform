import { NextResponse } from 'next/server';
import { requireActor, errorResponse } from '@/lib/server/auth';
import { adminDb } from '@/lib/server/firebase-admin';

export async function POST(request: Request) {
  try {
    const actor = await requireActor(request);
    const snapshot = await adminDb()
      .collection('users')
      .where('role', '==', 'student')
      .where('status', '==', 'active')
      .get();

    const users = snapshot.docs
      .map(doc => ({ doc, data: doc.data() }))
      .sort((a, b) => {
        const cDiff = (b.data.completedCourses || 0) - (a.data.completedCourses || 0);
        if (cDiff !== 0) return cDiff;
        return (b.data.points || 0) - (a.data.points || 0);
      })
      .slice(0, 100)
      .map(({ doc, data }, index) => {
        const isCurrentUser = doc.id === actor.uid;
        return {
          id: isCurrentUser ? doc.id : `student-${index + 1}`,
          isCurrentUser,
          name: data.name || 'Học viên',
          displayName: data.name || 'Học viên',
          photoURL: data.photoURL || null,
          points: data.points || 0,
          completedCourses: data.completedCourses || 0,
        };
      });
    return NextResponse.json({ users });
  } catch (error) { return errorResponse(error); }
}
