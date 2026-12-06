import { strapi } from '@/lib/strapi';
import type { Course } from '@/types';

/** Management endpoints are paginated even when the caller asks for a large page. */
export async function loadManagedCourses(): Promise<Course[]> {
  const courses: Course[] = [];
  let page = 1;
  while (true) {
    const result = await strapi.findMany<Course>('courses', { publicationState: 'preview', pagination: { page, pageSize: 100 }, sort: ['createdAt:desc'] });
    courses.push(...result.data);
    if (page >= (result.meta?.pagination?.pageCount ?? 1)) return courses;
    page++;
  }
}

export function csvCell(value: unknown): string {
  let text = value == null ? '' : String(value);
  // Keep untrusted names/titles as text when opened by spreadsheet programs.
  if (/^[\s]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

export function serializeCSV(rows: Record<string, unknown>[]): string {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  return [headers.map(csvCell).join(','), ...rows.map(row => headers.map(key => csvCell(row[key])).join(','))].join('\r\n');
}
