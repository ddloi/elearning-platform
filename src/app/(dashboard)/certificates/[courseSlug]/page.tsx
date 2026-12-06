'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { Award, ArrowLeft, Download, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/auth-store';
import { db } from '@/lib/firebase';
import { LearningError, LearningSkeleton } from '../../dashboard/learning-ui';
import { issueDate, type CertificateRecord } from '../certificate-data';

/** Only render certificates issued and persisted by the authorized server. */
export default function CertificateDetailPage() {
  const params = useParams<{ courseSlug: string }>();
  const { user } = useAuthStore();
  const uid = user?.uid;
  const [record, setRecord] = useState<CertificateRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!uid || !params.courseSlug) return;
    let active = true;
    async function load() {
      setLoading(true); setError(''); setRecord(null);
      try {
        const snapshot = await getDoc(doc(db, 'users', uid!, 'certificates', params.courseSlug));
        if (active) setRecord(snapshot.exists() ? snapshot.data() as CertificateRecord : null);
      } catch { if (active) setError('Chưa thể xác nhận chứng chỉ. Vui lòng thử lại.'); }
      finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [uid, params.courseSlug]);

  if (loading) return <LearningSkeleton />;
  if (error) return <LearningError message={error} />;
  if (!record) return <div className="mx-auto max-w-lg rounded-3xl border border-border bg-background p-7 text-center sm:p-10"><Award className="mx-auto mb-5 size-12 text-primary" /><h1 className="text-2xl font-bold">Chứng chỉ chưa được cấp</h1><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Bạn cần hoàn thành tất cả bài học và đạt yêu cầu các bài kiểm tra. Kết quả được hệ thống xác nhận trước khi cấp chứng chỉ.</p><Link href={`/learn/${encodeURIComponent(params.courseSlug)}`} className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-primary px-5 font-semibold text-primary-foreground">Quay lại khóa học</Link><Link href="/certificates" className="mt-3 block py-3 text-sm font-medium text-primary hover:underline">Xem chứng chỉ đã nhận</Link></div>;

  return <div className="space-y-6"><div className="flex flex-wrap items-center justify-between gap-3 print:hidden"><Link href="/certificates" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary"><ArrowLeft className="size-4" />Tất cả chứng chỉ</Link><Button onClick={() => window.print()} className="min-h-11 rounded-xl"><Download className="size-4" />In / Lưu PDF</Button></div>
    <article id="certificate-print" className="mx-auto max-w-3xl overflow-hidden rounded-3xl border border-border bg-background shadow-sm"><div className="flex items-center justify-between gap-4 bg-[var(--surface-lilac)] p-6 text-[var(--ink-lilac)] sm:px-10"><span className="text-xl font-extrabold">EduFlow.</span><Award className="size-8" /></div><div className="space-y-7 px-5 py-9 text-center sm:px-12 sm:py-12"><div><p className="text-sm font-medium text-muted-foreground">Ghi nhận một hành trình học tập</p><h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">Chứng chỉ hoàn thành</h1></div><div><p className="text-sm text-muted-foreground">Trao cho học viên</p><p className="mt-3 break-words text-2xl font-bold text-primary sm:text-3xl">{user?.displayName || 'Học viên EduFlow'}</p></div><div><p className="text-sm text-muted-foreground">đã hoàn thành bài học và yêu cầu kiểm tra của khóa</p><h2 className="mx-auto mt-4 max-w-xl text-xl font-bold leading-snug sm:text-2xl">{record.courseTitle}</h2>{record.instructorName && <p className="mt-3 text-sm text-muted-foreground">Giảng viên: {record.instructorName}</p>}</div><div className="mx-auto flex max-w-lg flex-col items-center gap-3 border-t border-border pt-6"><p className="inline-flex items-center gap-2 text-sm"><CheckCircle2 className="size-4 text-primary" />Ngày cấp: {issueDate(record)}</p><p className="break-all text-xs text-muted-foreground">Mã chứng chỉ: {record.certificateId}</p></div>{record.mode === 'demo' && <p className="rounded-xl bg-muted p-3 text-xs leading-relaxed text-muted-foreground">Chứng chỉ này được cấp trong môi trường trải nghiệm EduFlow.</p>}</div></article>
    <style>{`@media print { body * { visibility: hidden; } #certificate-print, #certificate-print * { visibility: visible; } #certificate-print { position: absolute; left: 0; top: 0; width: 100%; max-width: none; border: 1px solid #ddd; box-shadow: none; color: #182438; background: white; } }`}</style>
  </div>;
}
