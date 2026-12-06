'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { createLessonAction, updateLessonAction } from '@/actions/lesson.actions';
import { slugifyTitle } from '@/lib/security';
import type { Lesson } from '@/types';

export function LessonFormClient({ courseId, initialData, documentId }: { courseId: string; initialData?: Partial<Lesson>; documentId?: string }) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    title: initialData?.title || '',
    content: initialData?.content || '',
    videoUrl: initialData?.videoUrl || '',
    duration: initialData?.duration || 0,
    order: initialData?.order || 1,
    chapter: initialData?.chapter || '',
    isFree: initialData?.isFree || false,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    let finalValue: string | number | boolean = value;
    
    if (type === 'checkbox') {
      finalValue = (e.target as HTMLInputElement).checked;
    } else if (name === 'duration' || name === 'order') {
      finalValue = Number(value);
    }
    
    setFormData(prev => ({ ...prev, [name]: finalValue }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (formData.videoUrl.trim()) {
      try {
        const video = new URL(formData.videoUrl.trim());
        if (!['http:', 'https:'].includes(video.protocol) || /(^|\.)(youtube\.com|youtu\.be)$/.test(video.hostname)) throw new Error();
      } catch { setError('Dùng đường dẫn trực tiếp đến tệp video MP4 hoặc WebM. Liên kết trang YouTube chưa được hỗ trợ.'); return; }
    }
    setIsSubmitting(true);

    try {
      let result;
      if (documentId) {
        result = await updateLessonAction(documentId, formData, courseId);
      } else {
        const slug = slugifyTitle(formData.title);
        result = await createLessonAction({ ...formData, slug, courseId });
      }

      if (result.success) {
        router.push(`/instructor/courses/${courseId}/lessons`);
      } else {
        setError(result.error || 'Đã có lỗi xảy ra');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Đã có lỗi xảy ra');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="p-6 mt-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-4">
          <div>
            <label htmlFor="lesson-title" className="text-sm font-medium mb-1.5 block">Tên bài học *</label>
            <Input id="lesson-title" name="title" value={formData.title} onChange={handleChange} required className="h-10" />
          </div>

          <div>
            <label htmlFor="lesson-chapter" className="text-sm font-medium mb-1.5 block">Chương (Chapter)</label>
            <Input id="lesson-chapter" name="chapter" value={formData.chapter} onChange={handleChange} placeholder="Ví dụ: Chương 1: Giới thiệu" className="h-10" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="lesson-order" className="text-sm font-medium mb-1.5 block">Thứ tự bài học *</label>
              <Input type="number" id="lesson-order" name="order" value={formData.order} onChange={handleChange} required min={1} className="h-10" />
            </div>

            <div>
              <label htmlFor="lesson-duration" className="text-sm font-medium mb-1.5 block">Thời lượng (phút)</label>
              <Input type="number" id="lesson-duration" name="duration" value={formData.duration} onChange={handleChange} min={0} className="h-10" />
            </div>
          </div>

          <div>
            <label htmlFor="lesson-videoUrl" className="text-sm font-medium mb-1.5 block">Đường dẫn tệp video (không bắt buộc)</label>
            <Input id="lesson-videoUrl" name="videoUrl" value={formData.videoUrl} onChange={handleChange} type="url" aria-describedby="video-help" placeholder="https://example.com/bai-hoc.mp4" className="h-10" />
          </div>

          <p id="video-help" className="text-sm text-muted-foreground">Dùng liên kết trực tiếp MP4/WebM có thể phát trên trình duyệt. Để trống nếu bài học chỉ có nội dung đọc. Chưa hỗ trợ liên kết trang YouTube.</p>
          <div>
            <label htmlFor="lesson-content" className="text-sm font-medium mb-1.5 block">Nội dung chi tiết (Mô tả) *</label>
            <textarea
              id="lesson-content" name="content"
              value={formData.content}
              onChange={handleChange}
              required
              rows={5}
              className="w-full min-w-0 rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-3"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isFree"
              name="isFree"
              checked={formData.isFree}
              onChange={handleChange}
              className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
            />
            <label htmlFor="isFree" className="text-sm font-medium cursor-pointer">
              Cho phép học thử miễn phí (Không cần đăng ký/mua khóa học)
            </label>
          </div>
        </div>

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

        <div className="flex justify-end gap-3 pt-4 border-t border-border">
          <Button type="button" variant="outline" onClick={() => router.back()} className="h-10 px-6 rounded-xl">
            Hủy
          </Button>
          <Button type="submit" disabled={isSubmitting} className="h-10 px-6 rounded-xl gradient-primary text-white border-0">
            {isSubmitting ? 'Đang lưu...' : (documentId ? 'Cập nhật bài học' : 'Tạo bài học')}
          </Button>
        </div>
      </form>
    </Card>
  );
}
