import { NextResponse } from 'next/server';
import { adminAuth } from '@/lib/server/firebase-admin';
import { SESSION_COOKIE, errorResponse } from '@/lib/server/auth';
import { AccessError, assertSameOrigin } from '@/lib/security';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request.headers.get('origin'), request.url);
    const { token } = await request.json();
    if (typeof token !== 'string' || token.length > 10000) throw new AccessError('Yêu cầu không hợp lệ.', 400);
    const identity = await adminAuth().verifyIdToken(token, true);
    const response = NextResponse.json({ success: true });
    response.cookies.set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: Math.max(0, identity.exp - Math.floor(Date.now() / 1000)) });
    return response;
  } catch (error) { return errorResponse(error); }
}

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request.headers.get('origin'), request.url);
    const response = NextResponse.json({ success: true });
    response.cookies.set(SESSION_COOKIE, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
    return response;
  } catch (error) { return errorResponse(error); }
}
