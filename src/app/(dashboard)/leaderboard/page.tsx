'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, Medal, Trophy } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { firestoreService } from '@/services/firebase/firestore.service';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LearningError, LearningSkeleton } from '../dashboard/learning-ui';

interface LeaderboardUser { id: string; isCurrentUser?: boolean; name?: string; displayName?: string; completedCourses?: number; photoURL?: string | null; avatarUrl?: string | null; }

export default function LeaderboardPage() {
  const { user } = useAuthStore();
  const [leaders, setLeaders] = useState<LeaderboardUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    firestoreService.getLeaderboard(10).then(result => { if (active) setLeaders(result); }).catch(() => { if (active) setError('Không thể tải bảng xếp hạng lúc này.'); }).finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, []);
  const rank = leaders.findIndex(person => person.isCurrentUser || person.id === user?.uid);
  const userCompleted = rank >= 0 ? (leaders[rank].completedCourses ?? user?.completedCourses ?? 0) : (user?.completedCourses ?? 0);
  return <div className="space-y-7"><div><h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Cùng nhau tiến bộ</h1><p className="mt-2 text-sm text-muted-foreground">Bảng xếp hạng theo tổng số khóa học đã hoàn thành.</p></div>
    <div className="grid items-start gap-6 lg:grid-cols-[280px_1fr]"><section className="rounded-3xl bg-[var(--surface-lilac)] p-6 text-[var(--ink-lilac)]"><Trophy className="mb-5 size-9" /><h2 className="text-lg font-bold">Hành trình của bạn</h2><p className="mt-4 text-3xl font-bold">{isLoading ? '…' : rank >= 0 ? `#${rank + 1}` : 'Tiếp tục nhé!'}</p><p className="mt-2 text-sm">{isLoading ? 'Đang lấy thứ hạng…' : rank >= 0 ? 'trong danh sách đang hiển thị' : 'Thứ hạng của bạn chưa có trong danh sách này.'}</p><div className="mt-6 border-t border-current/15 pt-4"><p className="flex items-center gap-2 text-sm"><Award className="size-4" />{userCompleted} khóa học đã hoàn thành</p><Link href="/my-courses" className="mt-4 inline-flex min-h-10 items-center text-sm font-semibold underline underline-offset-4">Trở lại học tập</Link></div></section>
      <section aria-label="Danh sách học viên" className="overflow-hidden rounded-2xl border border-border bg-background"><div className="border-b border-border p-5"><h2 className="text-lg font-bold">Bảng thành tích</h2><p className="mt-1 text-xs text-muted-foreground">Số khóa hoàn thành được ghi nhận trên hệ thống, không giới hạn theo tuần.</p></div><div className="p-3 sm:p-5">{error ? <LearningError message={error} /> : isLoading ? <LearningSkeleton /> : leaders.length ? <ol className="divide-y divide-border">{leaders.map((leader, index) => { const name = leader.displayName || leader.name || 'Học viên'; const isMe = Boolean(leader.isCurrentUser || user?.uid === leader.id); return <li key={leader.id} className={`flex items-center gap-3 rounded-xl px-2 py-4 ${isMe ? 'bg-primary/5' : ''}`}><span className="w-7 shrink-0 text-center text-sm font-bold text-muted-foreground">{index < 3 ? <><span className="sr-only">Hạng {index + 1}</span><Medal aria-hidden="true" className="mx-auto size-6 text-[var(--ink-peach)]" /></> : index + 1}</span><Avatar className="size-10 shrink-0"><AvatarImage src={leader.avatarUrl || leader.photoURL || undefined} alt="" /><AvatarFallback className="bg-[var(--surface-blue)] text-[var(--ink-blue)]">{name.charAt(0)}</AvatarFallback></Avatar><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{name}</span>{isMe && <span className="text-xs font-medium text-primary">Bạn</span>}</span><span className="shrink-0 text-right"><span className="block text-lg font-bold tabular-nums">{leader.completedCourses ?? 0}</span><span className="text-xs text-muted-foreground">khóa học</span></span></li>; })}</ol> : <div className="px-4 py-12 text-center"><Trophy className="mx-auto mb-4 size-9 text-primary" /><h3 className="font-semibold">Chưa có thành tích để hiển thị</h3><p className="mt-2 text-sm text-muted-foreground">Hãy hoàn thành khóa học đầu tiên để ghi dấu hành trình của bạn.</p></div>}</div></section>
    </div>
  </div>;
}
