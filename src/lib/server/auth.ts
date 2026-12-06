import 'server-only';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from './firebase-admin';
import { AccessError, assertSameOrigin, resolveActor, type Actor } from '@/lib/security';

export const SESSION_COOKIE = 'eduflow_session';

export async function readJsonObject(request: Request): Promise<Record<string, unknown>> {
  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    throw new AccessError('Dữ liệu yêu cầu không hợp lệ.', 400);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new AccessError('Dữ liệu yêu cầu không hợp lệ.', 400);
  }
  return parsed as Record<string, unknown>;
}

export async function requireActor(request?: Request): Promise<Actor> {
  const bearer = request?.headers.get('authorization');
  if (request && !bearer?.startsWith('Bearer ') && !['GET', 'HEAD'].includes(request.method)) assertSameOrigin(request.headers.get('origin'), request.url);
  const token = bearer?.startsWith('Bearer ') ? bearer.slice(7) : (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) throw new AccessError('Vui lòng đăng nhập để tiếp tục.', 401);
  let decoded;
  try {
    decoded = await adminAuth().verifyIdToken(token, true);
  } catch (error) {
    if (error instanceof AccessError) throw error;
    throw new AccessError('Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.', 401);
  }
  let profile;
  try {
    profile = await adminDb().doc(`users/${decoded.uid}`).get();
  } catch (error) {
    if (error instanceof AccessError) throw error;
    throw new AccessError('Không thể kết nối hồ sơ người dùng lúc này. Vui lòng thử lại.', 503);
  }
  return resolveActor(decoded.uid, decoded.email || '', decoded.email_verified === true, profile.data() || {});
}

export async function optionalActor(): Promise<Actor | null> {
  if (!(await cookies()).get(SESSION_COOKIE)?.value) return null;
  try { return await requireActor(); } catch { return null; }
}

export function errorResponse(error: unknown) {
  return NextResponse.json({ error: error instanceof AccessError ? error.message : 'Không thể xử lý yêu cầu lúc này. Vui lòng thử lại.' }, { status: error instanceof AccessError ? error.status : 500 });
}
