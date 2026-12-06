import Link from 'next/link';
import { BookOpen, ArrowRight, Plus, MessageSquare, Users } from 'lucide-react';
import { strapi } from '@/lib/strapi';
import type { Course } from '@/types';

export default async function InstructorDashboardOverview() {
  const courses: Course[] = [];
  try {
    let page = 1;
    while (true) {
      const result = await strapi.findMany<Course>('courses', { publicationState: 'preview', sort: ['createdAt:desc'], pagination: { page, pageSize: 100 } });
      courses.push(...result.data);
      if (page >= (result.meta?.pagination?.pageCount ?? 1)) break;
      page++;
    }
  } catch {
    return <section className="rounded-2xl border border-border p-6"><h1 className="text-2xl font-bold">Góc giảng dạy</h1><p role="alert" className="mt-3 text-muted-foreground">Chưa tải được khóa học. Kiểm tra kết nối và thử mở lại trang.</p><Link href="/instructor" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-primary-foreground">Thử lại</Link></section>;
  }
  const approved = courses.filter(course => course.isPublished).length;
  const stats = [{ label: 'Khóa học của bạn', value: courses.length, color: 'bg-surface-blue text-ink-blue' }, { label: 'Đã duyệt', value: approved, color: 'bg-surface-mint text-ink-mint' }, { label: 'Bản nháp / chờ duyệt', value: courses.length - approved, color: 'bg-surface-peach text-ink-peach' }];
  return <div className="space-y-7"><section className="flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-surface-lilac p-6 text-ink-lilac sm:p-8"><div><p className="text-sm font-semibold">Không gian giảng viên</p><h1 className="mt-2 text-3xl font-extrabold">Cùng chia sẻ điều bạn biết.</h1><p className="mt-3 text-sm">Chuẩn bị bài học, theo dõi khóa học và giải đáp cho học viên.</p></div><Link href="/instructor/courses/new" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground"><Plus className="size-5" />Tạo khóa học</Link></section>
  <div className="grid gap-4 sm:grid-cols-3">{stats.map(stat => <section key={stat.label} className={`rounded-2xl p-5 ${stat.color}`}><p className="text-sm font-medium">{stat.label}</p><p className="mt-3 text-3xl font-bold tabular-nums">{stat.value}</p></section>)}</div>
  <section className="rounded-2xl border border-border bg-card p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Khóa học gần đây</h2><Link href="/instructor/courses" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary">Xem tất cả <ArrowRight className="size-4" /></Link></div>{courses.length ? <div className="mt-4 divide-y divide-border">{courses.slice(0, 5).map(course => <Link key={course.documentId || course.id} href={`/instructor/courses/${course.documentId || course.id}/lessons`} className="flex items-center gap-4 rounded-xl py-4 hover:bg-muted"><BookOpen className="size-6 shrink-0 text-primary" /><span className="min-w-0 flex-1"><span className="block font-semibold">{course.title}</span><span className="mt-1 block text-xs text-muted-foreground">{course.isPublished ? 'Đã duyệt' : 'Bản nháp / chờ duyệt'} · {course.lessons?.length ?? 0} bài học</span></span><ArrowRight className="size-4 shrink-0" /></Link>)}</div> : <div className="py-8 text-center"><BookOpen className="mx-auto mb-3 size-10 text-primary" /><p className="font-semibold">Bắt đầu với khóa học đầu tiên</p><p className="mt-2 text-sm text-muted-foreground">Tạo bản nháp, thêm nội dung rồi gửi quản trị viên duyệt.</p></div>}</section>
  <div className="grid gap-4 sm:grid-cols-2">{[{ href: '/instructor/comments', title: 'Trả lời câu hỏi', description: 'Đồng hành cùng học viên trong từng bài học.', icon: MessageSquare }, { href: '/instructor/students', title: 'Theo dõi học viên', description: 'Xem dữ liệu đăng ký đang có trong hệ thống.', icon: Users }].map(item => <Link key={item.href} href={item.href} className="flex items-start gap-4 rounded-2xl border border-border p-5 hover:bg-muted"><item.icon className="size-6 shrink-0 text-primary" /><span><span className="block font-semibold">{item.title}</span><span className="mt-1 block text-sm text-muted-foreground">{item.description}</span></span></Link>)}</div></div>;
}
