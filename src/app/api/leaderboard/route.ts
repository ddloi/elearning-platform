import { NextResponse } from 'next/server';
import { requireActor, errorResponse } from '@/lib/server/auth';
import { adminDb } from '@/lib/server/firebase-admin';

export async function POST(request: Request) {
  try {
    await requireActor(request);
    const snapshot = await adminDb().collection('users').orderBy('completedCourses', 'desc').limit(100).get();
    const users = snapshot.docs.filter(doc => doc.data().role === 'student' && doc.data().status !== 'locked').map(doc => {
      const data = doc.data();
      return { id: doc.id, uid: doc.id, name: data.name || 'Học viên', displayName: data.name || 'Học viên', photoURL: data.photoURL || null, points: data.points || 0, completedCourses: data.completedCourses || 0 };
    });
    return NextResponse.json({ users });
  } catch (error) { return errorResponse(error); }
}
