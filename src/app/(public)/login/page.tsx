'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authService } from '@/services/firebase/auth.service';
import { useAuthRedirect } from '@/hooks/use-auth-redirect';
import { SocialAuthButtons } from '@/components/auth/social-auth-buttons';
import { AuthFrame, AuthLoading, PasswordInput, safeRedirect } from './auth-frame';

function LoginForm() {
  const params = useSearchParams();
  const redirectUrl = safeRedirect(params.get('redirect'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(params.get('error') === 'locked' ? 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.' : '');
  const [isLoading, setIsLoading] = useState(false);
  const { handleRedirect } = useAuthRedirect();

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const user = await authService.loginWithEmail({ email: email.trim(), password });
      await handleRedirect(user, redirectUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Chưa thể đăng nhập. Bạn thử lại nhé.');
    } finally { setIsLoading(false); }
  }

  return <div className="space-y-7">
    <div><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Mừng bạn trở lại!</h1><p className="mt-3 text-base leading-relaxed text-muted-foreground">Bài học tiếp theo đang chờ bạn. Đăng nhập để tiếp tục hành trình nhé.</p></div>
    {error && <div id="login-error" role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm leading-relaxed text-destructive">{error}</div>}
    <form onSubmit={handleLogin} className="space-y-5" aria-busy={isLoading} aria-describedby={error ? 'login-error' : undefined}>
      <div className="space-y-2"><label htmlFor="login-email" className="text-sm font-semibold">Email</label><Input id="login-email" name="email" type="email" autoComplete="email" placeholder="ban@example.com" value={email} onChange={e => setEmail(e.target.value)} required disabled={isLoading} className="h-12 rounded-xl bg-background" /></div>
      <div className="space-y-2"><div className="flex items-center justify-between gap-2"><label htmlFor="login-password" className="text-sm font-semibold">Mật khẩu</label><Link href="/forgot-password" className="text-sm font-medium text-primary underline-offset-4 hover:underline">Quên mật khẩu?</Link></div><PasswordInput id="login-password" name="password" autoComplete="current-password" placeholder="Nhập mật khẩu của bạn" value={password} onChange={e => setPassword(e.target.value)} required disabled={isLoading} /></div>
      <Button type="submit" disabled={isLoading} className="h-12 w-full rounded-xl text-base font-semibold">{isLoading ? <><Loader2 className="size-4 motion-safe:animate-spin" />Đang đăng nhập…</> : <>Đăng nhập <ArrowRight className="size-4" /></>}</Button>
      <div className="flex items-center gap-4 py-1 text-sm text-muted-foreground"><span className="h-px flex-1 bg-border" />hoặc<span className="h-px flex-1 bg-border" /></div>
      <SocialAuthButtons isLoading={isLoading} onLoadingChange={setIsLoading} onError={setError} redirectUrl={redirectUrl} />
    </form>
    <p className="text-center text-sm text-muted-foreground">Lần đầu đến EduFlow? <Link href={`/register${redirectUrl ? `?redirect=${encodeURIComponent(redirectUrl)}` : ''}`} className="font-semibold text-primary underline-offset-4 hover:underline">Tạo tài khoản</Link></p>
  </div>;
}

export default function LoginPage() {
  return <AuthFrame><Suspense fallback={<AuthLoading />}><LoginForm /></Suspense></AuthFrame>;
}
