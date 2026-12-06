import 'server-only';
import sanitizeHtml from 'sanitize-html';

export function sanitizeRichText(content: string): string {
  return sanitizeHtml(content || '', { allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img'], allowedAttributes: { ...sanitizeHtml.defaults.allowedAttributes, img: ['src', 'alt', 'width', 'height'], a: ['href', 'name', 'target', 'rel'] }, allowedSchemes: ['https', 'http', 'mailto'], transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }) } });
}
export function safeMediaUrl(value: string): string {
  if (typeof value !== 'string' || !value || value.includes('\\') || /[\u0000-\u001f\u007f]/.test(value)) {
    return '';
  }
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? value : '';
  } catch {
    return value.startsWith('/') && !value.startsWith('//') ? value : '';
  }
}
