'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authService } from '@/services/firebase/auth.service';
import { AuthFrame } from '../login/auth-frame';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setIsLoading(true);
    try { await authService.resetPassword(email.trim()); setSuccess(true); }
    catch (err) { setError(err instanceof Error ? err.message : 'Chưa thể gửi yêu cầu. Vui lòng thử lại.'); }
    finally { setIsLoading(false); }
  }

  return <AuthFrame mode="reset"><div className="space-y-7">
    <span className="flex size-14 items-center justify-center rounded-2xl bg-[var(--surface-peach)] text-[var(--ink-peach)]"><MailCheck className="size-7" /></span>
    <div><h1 className="text-3xl font-extrabold tracking-tight">Quên mật khẩu?</h1><p className="mt-3 leading-relaxed text-muted-foreground">Không sao cả. Nhập email đã đăng ký để nhận hướng dẫn đặt lại mật khẩu.</p></div>
    {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{error}</p>}
    {success ? <div role="status" className="space-y-4 rounded-2xl bg-[var(--surface-mint)] p-5 text-[var(--ink-mint)]"><h2 className="font-semibold">Kiểm tra hộp thư của bạn</h2><p className="text-sm leading-relaxed">Nếu <strong className="break-all">{email}</strong> có tài khoản phù hợp, bạn sẽ nhận được hướng dẫn khôi phục. Kiểm tra thư rác nếu chưa thấy email.</p><button type="button" onClick={() => setSuccess(false)} className="min-h-10 text-sm font-semibold underline underline-offset-4">Dùng email khác</button></div> : <form onSubmit={handleSubmit} className="space-y-5" aria-busy={isLoading}><div className="space-y-2"><label htmlFor="reset-email" className="text-sm font-semibold">Email của bạn</label><Input id="reset-email" name="email" type="email" autoComplete="email" placeholder="ban@example.com" value={email} onChange={e => setEmail(e.target.value)} required disabled={isLoading} className="h-12 rounded-xl bg-background" /></div><Button type="submit" disabled={isLoading} className="h-12 w-full rounded-xl font-semibold">{isLoading ? <><Loader2 className="size-4 motion-safe:animate-spin" />Đang gửi…</> : 'Gửi hướng dẫn khôi phục'}</Button></form>}
    <Link href="/login" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary hover:underline"><ArrowLeft className="size-4" />Quay lại đăng nhập</Link>
  </div></AuthFrame>;
}
