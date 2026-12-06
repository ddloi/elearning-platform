import { auth } from '@/lib/firebase';

/** Send Firebase identity to a same-origin API; never trust a caller-supplied uid. */
export async function authenticatedApi<T = Record<string, unknown>>(path: string, body: unknown): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập để tiếp tục.');
  const token = await user.getIdToken();
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Không thể lưu thay đổi. Vui lòng thử lại.');
  return data as T;
}
