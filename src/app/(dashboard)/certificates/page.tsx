'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, getDocs } from 'firebase/firestore';
import { ArrowRight, Award, Check } from 'lucide-react';
import { db } from '@/lib/firebase';
import { useAuthStore } from '@/stores/auth-store';
import { LearningError, LearningSkeleton } from '../dashboard/learning-ui';
import { issueDate, type CertificateRecord } from './certificate-data';

export default function CertificatesPage() {
  const { user } = useAuthStore();
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!user?.uid) return;
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setIsLoading(true);
        setError('');
      }
    });
    getDocs(collection(db, 'users', user.uid, 'certificates')).then(snapshot => {
      if (active) setCertificates(snapshot.docs.map(doc => doc.data() as CertificateRecord).sort((a, b) => (b.issuedAt?.toMillis?.() ?? 0) - (a.issuedAt?.toMillis?.() ?? 0)));
    }).catch(() => { if (active) setError('Chưa thể tải chứng chỉ đã cấp. Vui lòng thử lại.'); }).finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [user?.uid]);
  return <div className="space-y-7"><div className="flex flex-wrap items-center gap-4 rounded-3xl bg-[var(--surface-peach)] p-6 text-[var(--ink-peach)] sm:p-8"><span className="flex size-16 items-center justify-center rounded-2xl bg-background/60"><Award className="size-8" /></span><div><h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Những cột mốc của bạn</h1><p className="mt-2 max-w-xl text-sm leading-relaxed">Mỗi chứng chỉ là dấu ấn cho sự kiên trì. Hoàn thành bài học và vượt qua bài kiểm tra để nhận cột mốc tiếp theo.</p></div></div>
    {error ? <LearningError message={error} /> : isLoading ? <LearningSkeleton /> : certificates.length ? <><p className="text-sm text-muted-foreground">{certificates.length} chứng chỉ đã được cấp</p><div className="grid gap-5 md:grid-cols-2">{certificates.map(record => <article key={record.certificateId} className="rounded-2xl border border-border bg-background p-6"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{issueDate(record)}</span><span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-mint)] px-3 py-1 text-xs font-semibold text-[var(--ink-mint)]"><Check className="size-3.5" />Đã cấp</span></div><Award className="my-5 size-9 text-primary" /><h2 className="text-lg font-bold leading-snug">{record.courseTitle}</h2><p className="mt-2 text-sm text-muted-foreground">{record.instructorName || 'Giảng viên EduFlow'}</p>{record.mode === 'demo' && <p className="mt-3 text-xs text-muted-foreground">Chứng chỉ trong môi trường trải nghiệm.</p>}<Link href={`/certificates/${encodeURIComponent(record.courseSlug)}`} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Xem chứng chỉ <ArrowRight className="size-4" /></Link></article>)}</div></> : <div className="rounded-2xl border border-dashed border-border bg-background px-6 py-14 text-center"><Award className="mx-auto mb-4 size-10 text-primary" /><h2 className="text-xl font-bold">Cột mốc đầu tiên đang ở phía trước</h2><p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">Hoàn thành tất cả bài học và đạt yêu cầu các bài kiểm tra của khóa học. Chứng chỉ được cấp sẽ xuất hiện tại đây.</p><Link href="/my-courses" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground">Tiếp tục hành trình <ArrowRight className="size-4" /></Link></div>}
  </div>;
}
