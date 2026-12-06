import type { Category, Course, CourseCard, CourseQueryParams, StrapiResponse } from '@/types';
import { strapi } from '@/lib/strapi';
import { redactCms } from '@/lib/security';
import {
  getMockCourses,
  getMockFeaturedCourses,
  getMockCourseBySlug,
  getMockCategories,
} from '@/data/mock-courses';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';
const isLocalhostStrapi = STRAPI_URL.includes('localhost') || STRAPI_URL.includes('127.0.0.1');

function shouldBypassStrapi(): boolean {
  if (typeof window !== 'undefined') {
    // If running on HTTPS (like Vercel), browser blocks http://localhost requests (Mixed Content)
    if (window.location.protocol === 'https:' && isLocalhostStrapi) {
      return true;
    }
  }
  return false;
}

class CoursesApi {
  async getCourses(params: CourseQueryParams): Promise<StrapiResponse<CourseCard[]>> {
    if (shouldBypassStrapi()) {
      return { ...getMockCourses(params), data: getMockCourses(params).data.map(c => ({ ...c, isDemo: true })), meta: { ...getMockCourses(params).meta, source: 'demo' } };
    }

    try {
      const filters: Record<string, unknown> = {};
      if (params.search) {
        filters['$or'] = [
          { title: { $containsi: params.search } },
          { shortDescription: { $containsi: params.search } },
        ];
      }
      if (params.category && params.category !== 'all') {
        filters.category = { slug: { $eq: params.category } };
      }
      if (params.difficulty && (params.difficulty as string) !== 'all') {
        filters.difficulty = { $eq: params.difficulty };
      }
      const sort: string[] = [];
      switch (params.sort) {
        case 'newest': sort.push('createdAt:desc'); break;
        case 'popular': sort.push('totalStudents:desc'); break;
        case 'rating': sort.push('averageRating:desc'); break;
        case 'price-asc': sort.push('price:asc'); break;
        case 'price-desc': sort.push('price:desc'); break;
        default: sort.push('createdAt:desc'); break;
      }
      const strapiParams = {
        filters,
        sort,
        pagination: { page: params.page || 1, pageSize: params.pageSize || 12 },
        populate: {
          category: { fields: ['id', 'name', 'slug', 'color'] },
          instructor: true,
          thumbnail: true,
        },
      };
      const res = await strapi.findMany<CourseCard>('courses', strapiParams, { cache: 'no-store' });
      if (res && res.data) {
        return { ...res, meta: { ...res.meta, source: 'live' } };
      }
      return { ...getMockCourses(params), data: getMockCourses(params).data.map(c => ({ ...c, isDemo: true })), meta: { ...getMockCourses(params).meta, source: 'demo' } };
    } catch {
      return { ...getMockCourses(params), data: getMockCourses(params).data.map(c => ({ ...c, isDemo: true })), meta: { ...getMockCourses(params).meta, source: 'demo' } };
    }
  }

  async getFeaturedCourses(): Promise<CourseCard[]> {
    if (shouldBypassStrapi()) {
      return getMockFeaturedCourses().map(c => ({ ...c, isDemo: true }));
    }

    try {
      const params = {
        sort: ['averageRating:desc', 'totalStudents:desc'],
        pagination: { page: 1, pageSize: 4 },
        populate: {
          category: { fields: ['id', 'name', 'slug', 'color'] },
          instructor: { fields: ['id', 'name'] },
          thumbnail: true,
        },
      };
      const res = await strapi.findMany<CourseCard>('courses', params, { cache: 'no-store' });
      if (res && res.data) return res.data;
      return getMockFeaturedCourses().map(c => ({ ...c, isDemo: true }));
    } catch {
      return getMockFeaturedCourses().map(c => ({ ...c, isDemo: true }));
    }
  }

  async getCategories(): Promise<Category[]> {
    if (shouldBypassStrapi()) {
      return getMockCategories();
    }

    try {
      const res = await strapi.findMany<Category>('categories', { sort: ['name:asc'] }, { cache: 'no-store' });
      if (res && res.data) return res.data;
      return getMockCategories();
    } catch {
      return getMockCategories();
    }
  }

  async getCourseBySlug(slug: string): Promise<Course | null> {
    if (shouldBypassStrapi()) {
      const course = getMockCourseBySlug(slug);
      return course ? redactCms({ ...course, isDemo: true, lessons: course.lessons.map(({ id, documentId, title, slug, duration, order, isFree, chapter }) => ({ id, documentId, title, slug, duration, order, isFree, chapter })) }) as Course : null;
    }

    try {
      const params = {
        filters: { slug: { $eq: slug } },
        status: 'published',
        populate: {
          category: true,
          instructor: true,
          thumbnail: true,
          lessons: {
            fields: ['id', 'title', 'slug', 'duration', 'order', 'isFree', 'chapter'],
            sort: ['order:asc'],
          },
          reviews: {
            fields: ['id', 'rating', 'comment', 'userName', 'userAvatar', 'createdAt'],
            sort: ['createdAt:desc'],
          },
        },
      };
      const res = await strapi.findMany<Course>('courses', params, { cache: 'no-store' });
      if (res && res.data) return res.data[0] || null;
      const course = getMockCourseBySlug(slug);
      return course ? redactCms({ ...course, isDemo: true, lessons: course.lessons.map(({ id, documentId, title, slug, duration, order, isFree, chapter }) => ({ id, documentId, title, slug, duration, order, isFree, chapter })) }) as Course : null;
    } catch {
      const course = getMockCourseBySlug(slug);
      return course ? redactCms({ ...course, isDemo: true, lessons: course.lessons.map(({ id, documentId, title, slug, duration, order, isFree, chapter }) => ({ id, documentId, title, slug, duration, order, isFree, chapter })) }) as Course : null;
    }
  }
}

export const coursesApi = new CoursesApi();
