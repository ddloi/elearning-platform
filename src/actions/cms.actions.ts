'use server';
import { readCms, mutateCms } from '@/lib/server/cms';
export async function readCmsAction(path: string, params?: Record<string, unknown>) { return readCms(path, params); }
export async function mutateCmsAction(method: string, path: string, data?: Record<string, unknown>) { return mutateCms(method, path, data); }
