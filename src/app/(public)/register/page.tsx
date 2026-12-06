'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Loader2, MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authService } from '@/services/firebase/auth.service';
import { SocialAuthButtons } from '@/components/auth/social-auth-buttons';
import { AuthFrame, AuthLoading, PasswordInput, safeRedirect } from '../login/auth-frame';

function RegisterForm() {
  const params = useSearchParams();
  const redirectUrl = safeRedirect(params.get('redirect'));
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const loginLink = `/login${redirectUrl ? `?redirect=${encodeURIComponent(redirectUrl)}` : ''}`;

  async function handleRegister(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    if (!fullName.trim()) { setError('Bạn hãy điền họ và tên.'); return; }
    if (password.length < 6) { setError('Mật khẩu cần có ít nhất 6 ký tự.'); return; }
    if (password !== confirmPassword) { setError('Mật khẩu xác nhận chưa khớp. Bạn kiểm tra lại nhé.'); return; }
    setIsLoading(true);
    try {
      await authService.registerWithEmail({ displayName: fullName.trim(), email: email.trim(), password });
      setIsSuccess(true);
    } catch (err) { setError(err instanceof Error ? err.message : 'Chưa thể tạo tài khoản. Vui lòng thử lại.'); }
    finally { setIsLoading(false); }
  }

  if (isSuccess) return <div role="status" className="space-y-6"><span className="flex size-16 items-center justify-center rounded-2xl bg-[var(--surface-mint)] text-[var(--ink-mint)]"><MailCheck className="size-8" /></span><h1 className="text-3xl font-bold tracking-tight">Còn một bước nữa thôi!</h1><p className="leading-relaxed text-muted-foreground">Mở email gửi đến <strong className="break-all text-foreground">{email}</strong> và chọn liên kết xác minh để kích hoạt tài khoản. Nhớ kiểm tra cả thư mục thư rác nhé.</p><Link href={loginLink} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary px-6 font-semibold text-primary-foreground hover:bg-primary/90">Đi đến đăng nhập <ArrowRight className="size-4" /></Link></div>;

  return <div className="space-y-6">
    <div><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Bắt đầu điều mới.</h1><p className="mt-3 leading-relaxed text-muted-foreground">Tạo tài khoản miễn phí để lưu khóa học yêu thích và theo dõi hành trình học của bạn.</p></div>
    {error && <div id="register-error" role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm leading-relaxed text-destructive">{error}</div>}
    <form onSubmit={handleRegister} className="space-y-4" aria-busy={isLoading} aria-describedby={error ? 'register-error' : undefined}>
      <div className="space-y-2"><label htmlFor="register-name" className="text-sm font-semibold">Họ và tên</label><Input id="register-name" name="name" autoComplete="name" placeholder="Tên bạn muốn mọi người gọi" value={fullName} onChange={e => setFullName(e.target.value)} required maxLength={100} disabled={isLoading} className="h-12 rounded-xl bg-background" /></div>
      <div className="space-y-2"><label htmlFor="register-email" className="text-sm font-semibold">Email</label><Input id="register-email" name="email" type="email" autoComplete="email" placeholder="ban@example.com" value={email} onChange={e => setEmail(e.target.value)} required disabled={isLoading} className="h-12 rounded-xl bg-background" /></div>
      <div className="space-y-2"><label htmlFor="register-password" className="text-sm font-semibold">Mật khẩu</label><PasswordInput id="register-password" name="password" autoComplete="new-password" placeholder="Ít nhất 6 ký tự" minLength={6} aria-describedby="password-hint" value={password} onChange={e => setPassword(e.target.value)} required disabled={isLoading} /><p id="password-hint" className="text-xs text-muted-foreground">Nên kết hợp chữ, số và ký tự đặc biệt.</p></div>
      <div className="space-y-2"><label htmlFor="register-confirm" className="text-sm font-semibold">Nhập lại mật khẩu</label><PasswordInput id="register-confirm" name="confirmPassword" autoComplete="new-password" placeholder="Nhập lại mật khẩu vừa tạo" minLength={6} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required disabled={isLoading} /></div>
      <Button type="submit" disabled={isLoading} className="mt-2 h-12 w-full rounded-xl text-base font-semibold">{isLoading ? <><Loader2 className="size-4 motion-safe:animate-spin" />Đang tạo tài khoản…</> : <>Tạo tài khoản <ArrowRight className="size-4" /></>}</Button>
      <div className="flex items-center gap-4 py-1 text-sm text-muted-foreground"><span className="h-px flex-1 bg-border" />hoặc<span className="h-px flex-1 bg-border" /></div>
      <SocialAuthButtons isLoading={isLoading} onLoadingChange={setIsLoading} onError={setError} redirectUrl={redirectUrl} />
    </form>
    <p className="text-center text-sm text-muted-foreground">Đã có tài khoản? <Link href={loginLink} className="font-semibold text-primary underline-offset-4 hover:underline">Đăng nhập</Link></p>
  </div>;
}

export default function RegisterPage() { return <AuthFrame mode="register"><Suspense fallback={<AuthLoading />}><RegisterForm /></Suspense></AuthFrame>; }
