import { notFound } from 'next/navigation';
import { strapi } from '@/lib/strapi';
import { instructorApi } from '@/services/api/instructor.api';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LessonFormClient } from '../lesson-form-client';
import type { Lesson } from '@/types';

type LessonWithCourse = Lesson & {
  course?: { documentId?: string; id?: number } | null;
};

export default async function EditLessonPage({ params }: { params: Promise<{ id: string; lessonId: string }> }) {
  const resolvedParams = await params;
  const courseId = resolvedParams.id;
  const lessonId = resolvedParams.lessonId;

  let lesson: LessonWithCourse | null = null;
  try {
    const [course, res] = await Promise.all([
      instructorApi.getCourseById(courseId),
      strapi.findOne<LessonWithCourse>('lessons', lessonId, {
        populate: ['course'],
        publicationState: 'preview',
      }, { cache: 'no-store' }),
    ]);

    if (!course) return notFound();
    lesson = res.data;
    if (!lesson) return notFound();
    if (lesson.course && String(lesson.course.documentId || lesson.course.id) !== String(course.documentId || course.id)) {
      return notFound();
    }
  } catch (error) {
    console.error('Failed to load lesson for editing:', error);
    return notFound();
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/instructor/courses/${courseId}/lessons`}>
          <Button variant="ghost" size="icon" aria-label="Quay lại" className="rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Chỉnh sửa bài học</h1>
          <p className="text-muted-foreground">{lesson.title}</p>
        </div>
      </div>

      <LessonFormClient courseId={courseId} documentId={lessonId} initialData={lesson} />
    </div>
  );
}
