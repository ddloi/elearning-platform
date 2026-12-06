'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/auth-store';
import { enrollmentService } from '@/services/firebase/enrollment.service';
import type { Course } from '@/types';
import { Loader2, ShieldCheck } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { getCourseImage } from '@/lib/utils';

interface CheckoutClientProps {
  course: Course;
  demoEnabled?: boolean;
}

export function CheckoutClient({ course, demoEnabled = false }: CheckoutClientProps) {
  const router = useRouter();
  const { user, initialized } = useAuthStore();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sortedLessons = useMemo(
    () => [...(course.lessons || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [course.lessons]
  );
  const firstLesson = sortedLessons[0];
  const learnTarget = firstLesson ? `/learn/${course.slug}/${firstLesson.slug}` : `/learn/${course.slug}`;

  const { data: isAlreadyEnrolled = false } = useQuery({
    queryKey: ['course-enrollment', user?.uid, course.slug],
    queryFn: () => enrollmentService.checkEnrollment(user!.uid, course.slug),
    enabled: Boolean(user?.uid),
  });

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);

  const canEnroll = course.isDemo || course.price === 0 || demoEnabled;

  const handleCheckout = async () => {
    if (!user) {
      router.push(`/login?redirect=${encodeURIComponent(`/checkout/${course.slug}`)}`);
      return;
    }
    if (isAlreadyEnrolled) {
      router.push(learnTarget);
      return;
    }
    if (!canEnroll) return;
    setIsProcessing(true);
    setError(null);
    try {
      await enrollmentService.enrollUser(user.uid, course.slug, { isDemo: course.isDemo });
      router.push(sortedLessons.length > 0 ? learnTarget : '/my-courses');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi ghi danh. Vui lòng thử lại!');
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Hoàn tất đăng ký</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Kiểm tra lại thông tin và xác nhận để bắt đầu học ngay.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Left: Details */}
          <div className="lg:col-span-3 space-y-6">
            {/* Enrollment method */}
            <div className="border border-border rounded-xl p-5">
              <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-4">
                Phương thức ghi danh
              </h2>
              <div className="flex items-start gap-3 p-4 border-2 border-primary/50 bg-primary/[0.03] rounded-lg">
                <div className="w-4 h-4 rounded-full border-[3px] border-primary bg-background mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {course.isDemo
                      ? 'Khóa học trải nghiệm (Minh họa)'
                      : course.price === 0
                        ? 'Ghi danh miễn phí'
                        : demoEnabled
                          ? 'Ghi danh thử nghiệm'
                          : 'Thanh toán chưa được mở'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {course.isDemo
                      ? 'Khóa học đang dùng dữ liệu mẫu. Bạn có thể ghi danh trải nghiệm để khám phá giao diện học tập; không phải giao dịch thanh toán thật.'
                      : course.price === 0
                        ? 'Không thu phí. Khóa học sẽ được thêm vào tài khoản sau khi xác nhận.'
                        : demoEnabled
                          ? 'Chế độ thử nghiệm, không thu tiền thật.'
                          : 'Liên hệ hỗ trợ để được tư vấn ghi danh. Không có khoản tiền nào được thu trên trang này.'}
                  </p>
                </div>
              </div>
            </div>

            {/* User info */}
            <div className="border border-border rounded-xl p-5">
              <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-4">
                Thông tin học viên
              </h2>
              {!initialized ? (
                <div className="h-16 rounded-lg bg-muted animate-pulse" aria-hidden="true" />
              ) : user ? (
                <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-lg">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-base flex-shrink-0">
                    {user.displayName?.charAt(0) || user.email?.charAt(0) || 'U'}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{user.displayName}</p>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                  </div>
                </div>
              ) : (
                <div className="text-sm text-warning bg-warning/10 p-4 rounded-lg border border-warning/20">
                  Vui lòng{' '}
                  <Link href={`/login?redirect=${encodeURIComponent(`/checkout/${course.slug}`)}`} className="font-semibold underline underline-offset-2 hover:text-warning/80">
                    đăng nhập
                  </Link>{' '}
                  để tiến hành ghi danh.
                </div>
              )}
            </div>
          </div>

          {/* Right: Order summary */}
          <div className="lg:col-span-2">
            <div className="border border-border rounded-xl p-5 sticky top-24">
              <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-4">
                Tóm tắt đăng ký
              </h2>

              {/* Course preview */}
              <div className="flex gap-3 mb-5 pb-5 border-b border-border">
                <div className="w-20 h-14 bg-muted rounded-lg overflow-hidden flex-shrink-0 relative">
                  <Image
                    src={getCourseImage(course)}
                    alt={course.title}
                    fill
                    unoptimized
                    sizes="80px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-medium text-foreground line-clamp-2 leading-snug">{course.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{course.instructor?.name || 'Giảng viên'}</p>
                </div>
              </div>

              {/* Price breakdown */}
              <div className="space-y-2 text-sm mb-5">
                {course.originalPrice && course.originalPrice > course.price ? (
                  <div className="flex justify-between text-muted-foreground">
                    <span>Giá niêm yết</span>
                    <span className="line-through">{formatPrice(course.originalPrice)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between font-medium text-foreground">
                  <span>Học phí</span>
                  <span>{course.isDemo ? 'Trải nghiệm' : course.price === 0 ? 'Miễn phí' : formatPrice(course.price)}</span>
                </div>
              </div>

              <div className="flex justify-between items-baseline pt-4 border-t border-border mb-5">
                <span className="text-sm font-semibold text-foreground">Tổng cộng</span>
                <span className="text-xl font-bold text-foreground">
                  {course.isDemo ? '0 ₫ (Mẫu)' : formatPrice(course.price)}
                </span>
              </div>

              <Button
                className="w-full h-11 font-semibold rounded-lg"
                onClick={handleCheckout}
                disabled={isProcessing || !initialized || (Boolean(user) && !isAlreadyEnrolled && !canEnroll)}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Đang xử lý...
                  </>
                ) : !initialized ? (
                  'Đang kiểm tra tài khoản...'
                ) : !user ? (
                  'Đăng nhập để ghi danh'
                ) : isAlreadyEnrolled ? (
                  'Vào học ngay'
                ) : course.isDemo ? (
                  'Ghi danh trải nghiệm & Vào học'
                ) : course.price === 0 ? (
                  'Xác nhận ghi danh miễn phí'
                ) : demoEnabled ? (
                  'Xác nhận ghi danh thử nghiệm'
                ) : (
                  'Chưa mở thanh toán'
                )}
              </Button>

              {error && (
                <div role="alert" className="mt-3 p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">
                  {error}
                </div>
              )}

              <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="w-3.5 h-3.5 text-success" />
                {course.isDemo ? 'Chế độ minh họa cục bộ' : 'Thông tin ghi danh được xác nhận trên máy chủ'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
