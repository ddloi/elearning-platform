import Link from 'next/link';
import { notFound } from 'next/navigation';
import { coursesApi } from '@/services/api/courses.api';
import { CheckoutClient } from './checkout-client';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Thanh toán khóa học',
  description: 'Xác nhận ghi danh khóa học trên EduFlow',
};

export default async function CheckoutPage(props: { params: Promise<{ courseSlug: string }> }) {
  const params = await props.params;

  let course;
  try {
    course = await coursesApi.getCourseBySlug(params.courseSlug);
  } catch {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-2xl font-bold">Chưa tải được thông tin ghi danh</h1>
        <p className="text-muted-foreground">
          Kết nối đang gián đoạn. Vui lòng thử lại sau hoặc quay về trang danh sách khóa học.
        </p>
        <Link href="/courses" className="rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">
          Khám phá khóa học
        </Link>
      </div>
    );
  }

  if (!course) {
    notFound();
  }

  return <CheckoutClient course={course} demoEnabled={process.env.ENABLE_DEMO_ENROLLMENT === 'true' && process.env.NODE_ENV !== 'production'} />;
}
