import { NextRequest, NextResponse } from 'next/server';
import { coursesApi } from '@/services/api/courses.api';
import { AccessError, safeId } from '@/lib/security';
import { cmsFetch, type CmsCourseRef } from '@/lib/server/cms';

/**
 * GET /api/course-exists?slug=<courseSlug>
 *
 * Endpoint nhẹ dùng cho polling ở client — kiểm tra xem khóa học còn tồn tại không.
 * Trả về { exists: boolean } thay vì toàn bộ dữ liệu để giảm băng thông.
 */
export async function GET(request: NextRequest) {
  const rawSlug = request.nextUrl.searchParams.get('slug');

  if (!rawSlug) {
    return NextResponse.json({ exists: false }, { status: 400 });
  }

  let slug: string;
  try {
    slug = safeId(rawSlug);
  } catch {
    return NextResponse.json({ exists: false }, { status: 400 });
  }

  try {
    if (process.env.STRAPI_API_TOKEN) {
      const result = await cmsFetch<{ data: CmsCourseRef[] }>('/courses', {
        filters: { slug: { $eq: slug }, isPublished: { $eq: true } },
        status: 'published',
        fields: ['id', 'isPublished', 'publishedAt'],
      });
      const course = result.data?.[0];
      const exists = Boolean(course && course.isPublished === true && course.publishedAt);
      return NextResponse.json({ exists });
    }
    const course = await coursesApi.getCourseBySlug(slug);
    const exists = course !== null && course.isPublished !== false;
    return NextResponse.json({ exists });
  } catch (error) {
    if (error instanceof AccessError && error.status === 404) {
      return NextResponse.json({ exists: false });
    }
    // Nếu lỗi mạng / Strapi down → coi như vẫn còn (tránh false positive)
    return NextResponse.json({ exists: true });
  }
}
