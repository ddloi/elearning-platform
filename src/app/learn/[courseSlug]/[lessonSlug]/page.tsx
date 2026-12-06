import Link from 'next/link';
import { notFound } from 'next/navigation';
import { coursesApi } from '@/services/api/courses.api';
import { lessonApi } from '@/services/api/lesson.api';
import { getMockLessonBySlug } from '@/data/mock-courses';
import { AccessError } from '@/lib/security';
import { sanitizeRichText, safeMediaUrl } from '@/lib/server/rich-text';
import { LessonViewClient } from './lesson-view-client';
import type { Lesson } from '@/types';

export default async function LessonPage(props: { params: Promise<{ courseSlug: string; lessonSlug: string }> }) {
  const { courseSlug, lessonSlug } = await props.params;
  const course = await coursesApi.getCourseBySlug(courseSlug);
  if (!course) notFound();
  const sortedLessons = [...(course.lessons || [])].sort((a, b) => a.order - b.order);
  const currentIndex = sortedLessons.findIndex(lesson => lesson.slug === lessonSlug);
  if (currentIndex < 0) notFound();
  if (course.isDemo) return <div className="mx-auto max-w-xl p-8 space-y-4"><h1 className="text-2xl font-bold">Nội dung giới thiệu</h1><p>Khóa học này dùng dữ liệu mẫu để giới thiệu giao diện. Bài học trực tuyến sẽ mở khi nội dung thật được kết nối.</p><Link className="text-primary underline" href={`/courses/${courseSlug}`}>Quay lại khóa học</Link></div>;
  let currentLesson;
  try {
    // The server CMS boundary verifies publication, identity and enrollment (except free previews).
    currentLesson = await lessonApi.getLessonBySlug(lessonSlug);
  } catch (error) {
    const status = error instanceof AccessError ? error.status : 503;
    return <div className="mx-auto max-w-xl p-8 space-y-4"><h1 className="text-2xl font-bold">Chưa thể mở bài học</h1><p>{error instanceof AccessError ? error.message : 'Không thể kết nối nội dung lúc này. Vui lòng thử lại.'}</p><Link className="text-primary underline" href={status === 401 ? `/login?redirect=${encodeURIComponent(`/learn/${courseSlug}/${lessonSlug}`)}` : `/courses/${courseSlug}`}>{status === 401 ? 'Đăng nhập để học tiếp' : 'Xem khóa học và điều kiện ghi danh'}</Link></div>;

  let currentLesson: Lesson | null = null;
  if (course.isDemo) {
    currentLesson = getMockLessonBySlug(lessonSlug);
  } else {
    try {
      currentLesson = await lessonApi.getLessonBySlug(lessonSlug);
    } catch (error) {
      currentLesson = getMockLessonBySlug(lessonSlug);
      if (!currentLesson) {
        const status = error instanceof AccessError ? error.status : 503;
        return (
          <div className="mx-auto max-w-xl p-8 space-y-4">
            <h1 className="text-2xl font-bold">Chưa thể mở bài học</h1>
            <p>{error instanceof AccessError ? error.message : 'Không thể kết nối nội dung lúc này. Vui lòng thử lại.'}</p>
            <Link className="text-primary underline" href={status === 401 ? `/login?redirect=${encodeURIComponent(`/learn/${courseSlug}/${lessonSlug}`)}` : `/courses/${courseSlug}`}>
              {status === 401 ? 'Đăng nhập để học tiếp' : 'Xem khóa học và điều kiện ghi danh'}
            </Link>
          </div>
        );
      }
    }
  }

  if (!currentLesson || currentLesson.slug !== sortedLessons[currentIndex].slug) notFound();
  currentLesson = { ...currentLesson, content: sanitizeRichText(currentLesson.content || ''), videoUrl: safeMediaUrl(currentLesson.videoUrl || ''), attachments: currentLesson.attachments?.map(file => ({ ...file, url: safeMediaUrl(file.url) })).filter(file => file.url) };
  return <LessonViewClient course={course} currentLesson={currentLesson} sortedLessons={sortedLessons} previousLesson={sortedLessons[currentIndex - 1] || null} nextLesson={sortedLessons[currentIndex + 1] || null} videoUrl={currentLesson.videoUrl || ''} />;
  currentLesson = {
    ...currentLesson,
    content: sanitizeRichText(currentLesson.content || ''),
    videoUrl: safeMediaUrl(currentLesson.videoUrl || ''),
    attachments: currentLesson.attachments?.map(file => ({ ...file, url: safeMediaUrl(file.url) })).filter(file => file.url)
  };

  return (
    <LessonViewClient
      course={course}
      currentLesson={currentLesson}
      sortedLessons={sortedLessons}
      previousLesson={sortedLessons[currentIndex - 1] || null}
      nextLesson={sortedLessons[currentIndex + 1] || null}
      videoUrl={currentLesson.videoUrl || ''}
    />
  );
}
