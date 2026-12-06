import type { StrapiResponse, StrapiSingleResponse } from '@/types';
import { readCmsAction, mutateCmsAction } from '@/actions/cms.actions';
const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';
interface ReadOptions { cache?: RequestCache; next?: NextFetchRequestConfig; token?: string }
/** The browser never receives a privileged CMS credential. */
class StrapiClient {
  async get<T>(endpoint: string, params?: Record<string, unknown>, options?: ReadOptions): Promise<T> {
    void options;
    return readCmsAction(endpoint, params) as Promise<T>;
  }
  async post<T>(endpoint: string, data: unknown): Promise<T> { return mutateCmsAction('POST', endpoint, data as Record<string, unknown>) as Promise<T>; }
  async put<T>(endpoint: string, data: unknown): Promise<T> { return mutateCmsAction('PUT', endpoint, data as Record<string, unknown>) as Promise<T>; }
  async delete(endpoint: string): Promise<void> { await mutateCmsAction('DELETE', endpoint); }
  async findMany<T>(contentType: string, params?: Record<string, unknown>, options?: ReadOptions): Promise<StrapiResponse<T[]>> { return this.get(`/${contentType}`, params, options); }
  async findOne<T>(contentType: string, id: string, params?: Record<string, unknown>, options?: ReadOptions): Promise<StrapiSingleResponse<T>> { return this.get(`/${contentType}/${id}`, params, options); }
}
export const strapi = new StrapiClient();
export { STRAPI_URL };
