import { auth } from '@/lib/firebase';

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/** Send Firebase identity to a same-origin API; never trust a caller-supplied uid. */
export async function authenticatedApi<T = Record<string, unknown>>(path: string, body: unknown): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new ApiError('Vui lòng đăng nhập để tiếp tục.', 401);
  const token = await user.getIdToken();
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError((data as { error?: string }).error || 'Không thể lưu thay đổi. Vui lòng thử lại.', response.status);
  return data as T;
}
