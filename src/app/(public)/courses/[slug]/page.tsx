import type { Metadata } from "next";
import Link from "next/link";
import { CourseDetailHero } from "@/components/course/course-detail-hero";
import { Curriculum } from "@/components/course/curriculum";
import { InstructorCard } from "@/components/course/instructor-card";
import { StickySidebar } from "@/components/course/sticky-sidebar";
import { ReviewSection } from "@/components/course/review-section";
import { AddReviewForm } from "@/components/course/add-review-form";
import { coursesApi } from "@/services/api/courses.api";
import { notFound } from "next/navigation";

/** Render untrusted CMS descriptions as text, never executable HTML. */
function descriptionText(value: string): string {
  return value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<\/(p|div|h[1-6])>/gi, "\n\n")
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const course = await coursesApi.getCourseBySlug(slug);
    if (!course) return { title: "Không tìm thấy khóa học" };
    return {
      title: course.title,
      description:
        course.shortDescription ||
        "Khám phá lộ trình bài học, giảng viên và đánh giá học viên trên EduFlow.",
    };
  } catch {
    return { title: "Khóa học" };
  }
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let course;
  try {
    course = await coursesApi.getCourseBySlug(slug);
  } catch {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-2xl font-bold">Chưa tải được khóa học</h1>
        <p className="text-muted-foreground">
          Kết nối đang gián đoạn. Vui lòng thử lại sau hoặc chọn một khóa học
          khác.
        </p>
        <Link
          href="/courses"
          className="rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground"
        >
          Quay lại danh sách
        </Link>
      </div>
    );
  }
  if (!course) notFound();
  const instructor = course.instructor;
  return (
    <div className="min-h-screen pb-16">
      <CourseDetailHero course={course} />
      <div className="mx-auto grid max-w-7xl items-start gap-9 px-4 py-9 sm:px-6 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-12 lg:px-8 lg:py-12">
        <aside className="lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1">
          <StickySidebar course={course} />
        </aside>
        <div className="min-w-0 space-y-12 lg:col-start-1 lg:row-start-1">
          <nav
            aria-label="Nội dung trang khóa học"
            className="flex flex-wrap gap-2 border-b border-border pb-5"
          >
            {[
              { href: "#overview", text: "Giới thiệu" },
              { href: "#curriculum", text: "Nội dung" },
              { href: "#instructor", text: "Giảng viên" },
              { href: "#reviews", text: "Đánh giá" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-primary"
              >
                {item.text}
              </a>
            ))}
          </nav>
          <section id="overview" className="scroll-mt-28">
            <h2 className="mb-5 text-2xl font-bold tracking-tight">
              Về khóa học này
            </h2>
            <div className="max-w-[70ch] whitespace-pre-line text-base leading-8 text-muted-foreground">
              {descriptionText(
                course.description ||
                  course.shortDescription ||
                  "Nội dung giới thiệu đang được cập nhật.",
              )}
            </div>
          </section>
          <section id="curriculum" className="scroll-mt-28">
            <Curriculum
              lessons={course.lessons || []}
              courseSlug={course.slug}
            />
          </section>
          <section id="instructor" className="scroll-mt-28">
            <InstructorCard
              instructor={{
                id: instructor?.id || 0,
                name: instructor?.name || "Giảng viên EduFlow",
                title: instructor?.title,
                bio: instructor?.bio,
                avatar: instructor?.avatar?.url,
                stats: {
                  rating: instructor?.averageRating || 0,
                  reviews: course.totalReviews || 0,
                  students: instructor?.totalStudents || 0,
                  courses: instructor?.totalCourses || 0,
                },
              }}
            />
          </section>
          <section id="reviews" className="scroll-mt-28">
            {course.isDemo ? (
              <div className="rounded-2xl border border-dashed border-border p-6">
                <h2 className="text-xl font-bold">Đánh giá khóa học</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  Khóa học minh họa chưa thu thập đánh giá thực từ học viên.
                </p>
              </div>
            ) : (
              <>
                <ReviewSection
                  reviews={course.reviews || []}
                  averageRating={course.averageRating || 0}
                  totalReviews={course.totalReviews || 0}
                />
                <div className="mt-8">
                  <AddReviewForm
                    courseDocumentId={course.documentId || String(course.id)}
                  />
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
