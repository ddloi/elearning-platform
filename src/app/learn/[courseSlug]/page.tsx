import { redirect } from 'next/navigation';
import { coursesApi } from '@/services/api/courses.api';
import { CourseResumeRedirect } from '@/components/learning/course-resume-redirect';

export default async function CourseLearnRedirectPage(props: { params: Promise<{ courseSlug: string }> }) {
  const { courseSlug } = await props.params;

  const course = await coursesApi.getCourseBySlug(courseSlug);
  if (course && course.lessons && course.lessons.length > 0) {
    const sortedLessons = [...course.lessons]
      .sort((a, b) => a.order - b.order)
      .map(({ id, slug, title, order }) => ({ id, slug, title, order }));
    return <CourseResumeRedirect courseSlug={course.slug} lessons={sortedLessons} />;
  }

  redirect('/my-courses');
}
