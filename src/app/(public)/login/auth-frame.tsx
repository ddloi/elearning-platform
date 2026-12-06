'use client';

import { useState, type ReactNode, type ComponentProps } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, BookOpen, Check, Eye, EyeOff, GraduationCap, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';

export function AuthFrame({ children, mode = 'login' }: { children: ReactNode; mode?: 'login' | 'register' | 'reset' }) {
  return (
    <div className="mx-auto grid min-h-[calc(100svh-5rem)] w-full max-w-7xl items-center gap-8 px-5 py-10 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:py-14">
      <div className="mx-auto w-full max-w-md py-2 sm:py-6">
        <Link href="/courses" className="mb-9 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary"><ArrowLeft className="size-4" />Trở về khám phá</Link>
        {children}
      </div>
      <aside aria-label="Học tập cùng EduFlow" className="relative hidden min-h-[600px] flex-col justify-between overflow-hidden rounded-[2.5rem] bg-[var(--surface-lilac)] p-10 text-[var(--ink-lilac)] lg:flex xl:p-12">
        <div className="flex items-center gap-2 text-lg font-bold"><GraduationCap className="size-6" />EduFlow.</div>
        <div className="relative py-8">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full bg-background/70 px-4 py-2 text-sm font-medium"><Sparkles className="size-4" />Một chút tò mò. Rất nhiều khả năng.</span>
          <h2 className="max-w-md text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">{mode === 'register' ? 'Hành trình mới, bắt đầu từ bạn.' : mode === 'reset' ? 'Sẵn sàng trở lại với điều bạn thích.' : 'Học một điều mới. Mở một cánh cửa.'}</h2>
          <p className="mt-5 max-w-sm text-base leading-relaxed">Chọn điều bạn muốn khám phá, học theo nhịp riêng và nhìn thấy tiến bộ qua từng bài học.</p>
        </div>
        <div aria-hidden="true" className="relative h-44">
          <div className="absolute bottom-2 left-0 flex h-32 w-[65%] -rotate-3 flex-col justify-between rounded-2xl border border-[var(--ink-mint)]/10 bg-[var(--surface-mint)] p-5 text-[var(--ink-mint)]"><BookOpen className="size-7" /><span className="font-semibold">Từng bài học, từng bước tiến.</span></div>
          <div className="absolute right-0 top-0 flex size-24 rotate-6 items-center justify-center rounded-[1.75rem] bg-[var(--surface-peach)] text-[var(--ink-peach)]"><ArrowUpRight className="size-12" /></div>
          <span className="absolute bottom-0 right-1 flex size-12 items-center justify-center rounded-full bg-[var(--ink-lilac)] text-[var(--surface-lilac)]"><Check className="size-6" /></span>
        </div>
      </aside>
    </div>
  );
}

export function PasswordInput({ id, ...props }: Omit<ComponentProps<typeof Input>, 'type'>) {
  const [visible, setVisible] = useState(false);
  return <div className="relative">
    <Input id={id} {...props} type={visible ? 'text' : 'password'} className="h-12 rounded-xl bg-background pr-12" />
    <button type="button" disabled={props.disabled} aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={visible} aria-controls={id} onClick={() => setVisible(!visible)} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-muted-foreground hover:text-primary disabled:opacity-50">{visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}</button>
  </div>;
}

export function AuthLoading() {
  return <div role="status" className="space-y-5"><span className="sr-only">Đang tải biểu mẫu…</span><div className="h-10 w-2/3 rounded-xl bg-muted motion-safe:animate-pulse" /><div className="h-14 rounded-xl bg-muted motion-safe:animate-pulse" /><div className="h-14 rounded-xl bg-muted motion-safe:animate-pulse" /></div>;
}

export function safeRedirect(value: string | null): string | null {
  return value?.startsWith('/') && !value.startsWith('//') && !value.includes('\\') ? value : null;
}
