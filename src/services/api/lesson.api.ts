import type { Lesson, Quiz } from '@/types';
import { strapi } from '@/lib/strapi';

/** Lesson/quiz access and answer-key removal are enforced by the server CMS boundary. */
class LessonApi {
  async getLessonBySlug(slug: string): Promise<Lesson | null> {
    const result = await strapi.findMany<Lesson>('lessons', { filters: { slug: { $eq: slug } } });
    return result.data[0] || null;
  }

  async getQuizByDocumentId(id: string): Promise<Quiz | null> {
    return (await strapi.findOne<Quiz>('quizzes', id)).data;
  }

  async getQuizById(id: string): Promise<Quiz | null> {
    return (await strapi.findMany<Quiz>('quizzes', { filters: { id: { $eq: id } } })).data[0] || null;
  }
}

export const lessonApi = new LessonApi();
