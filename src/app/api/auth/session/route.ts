import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/server/firebase-admin';
import { SESSION_COOKIE, errorResponse, readJsonObject } from '@/lib/server/auth';
import { AccessError, assertSameOrigin } from '@/lib/security';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request.headers.get('origin'), request.url);
    const { token } = await readJsonObject(request);
    if (typeof token !== 'string' || !token || token.length > 10000) throw new AccessError('Yêu cầu không hợp lệ.', 400);
    let identity;
    try {
      identity = await adminAuth().verifyIdToken(token, true);
    } catch (error) {
      if (error instanceof AccessError) throw error;
      throw new AccessError('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.', 401);
    }
    if (identity.email_verified !== true) {
      throw new AccessError('Vui lòng xác minh email trước khi khởi tạo phiên đăng nhập.', 403);
    }
    const profileSnap = await adminDb().doc(`users/${identity.uid}`).get();
    if (profileSnap.exists && profileSnap.data()?.status !== 'active') {
      throw new AccessError(
        profileSnap.data()?.status === 'locked'
          ? 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.'
          : 'Tài khoản chưa được kích hoạt hoặc đang bị tạm ngưng.',
        403
      );
    }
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
