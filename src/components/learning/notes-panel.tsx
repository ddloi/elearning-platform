'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BookmarkPlus, Clock, Download, Loader2, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/auth-store';
import { notesService, type LessonNote } from '@/services/firebase/notes.service';

export interface NotesPanelProps {
  lessonId: string;
  courseTitle?: string;
  lessonTitle?: string;
  courseSlug?: string;
  lessonSlug?: string;
  getCurrentTime?: () => number;
  onSeekTo?: (seconds: number) => void;
  captureSignal?: number;
}

function formatTimestamp(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function NotesPanel(props: NotesPanelProps) {
  const uid = useAuthStore(state => state.user?.uid);
  return <NotesPanelContent key={`${uid || 'guest'}:${props.lessonId}`} uid={uid} {...props} />;
}

function NotesPanelContent({
  uid,
  lessonId,
  courseTitle,
  lessonTitle,
  courseSlug,
  lessonSlug,
  getCurrentTime,
  onSeekTo,
  captureSignal = 0,
}: NotesPanelProps & { uid?: string }) {
  const draftKey = `eduflow:note-draft:${uid || 'guest'}:${lessonId}`;
  const [content, setContent] = useState('');
  const [attachedTime, setAttachedTime] = useState<number | null>(null);
  const [notes, setNotes] = useState<LessonNote[]>([]);
  const [loading, setLoading] = useState(Boolean(uid));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastCaptureSignalRef = useRef(captureSignal);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = sessionStorage.getItem(draftKey);
        if (saved) setContent(saved);
      } catch {
        // Ignore unavailable sessionStorage
      }
    });
  }, [draftKey]);

  useEffect(() => {
    if (!captureSignal || captureSignal === lastCaptureSignalRef.current) return;
    lastCaptureSignalRef.current = captureSignal;
    queueMicrotask(() => {
      const current = getCurrentTime?.();
      if (typeof current === 'number' && Number.isFinite(current) && current >= 0) {
        setAttachedTime(Math.floor(current));
      }
      textareaRef.current?.focus();
    });
  }, [captureSignal, getCurrentTime]);

  useEffect(() => {
    if (!uid) {
      return;
    }
    return notesService.subscribe(uid, lessonId, data => {
      setNotes(data);
      setLoading(false);
    }, () => {
      setError('Chưa tải được ghi chú. Kiểm tra kết nối hoặc quyền truy cập tài khoản.');
      setLoading(false);
    });
  }, [uid, lessonId]);

  function updateDraft(value: string) {
    setContent(value);
    try { sessionStorage.setItem(draftKey, value); } catch { /* The text remains editable when browser storage is unavailable. */ }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!uid || busy || !content.trim()) return;
    setBusy('save'); setError(null);
    try {
      await notesService.add(uid, lessonId, content, attachedTime ?? undefined);
      try { sessionStorage.removeItem(draftKey); } catch { /* Cloud save already succeeded. */ }
      setContent('');
      setAttachedTime(null);
      setStatus('Đã lưu ghi chú vào tài khoản của bạn.');
    } catch { setError('Chưa lưu được ghi chú. Nội dung vẫn ở đây để bạn thử lại.'); }
    finally { setBusy(null); }
  }

  function attachCurrentTimestamp() {
    const t = getCurrentTime?.();
    if (typeof t === 'number' && Number.isFinite(t) && t >= 0) {
      setAttachedTime(Math.floor(t));
    } else {
      setAttachedTime(0);
    }
    textareaRef.current?.focus();
  }

  function exportMarkdown() {
    if (notes.length === 0) return;
    const header = [
      `# ${lessonTitle || 'Ghi chú bài học'}`,
      courseTitle ? `**Khóa học:** ${courseTitle}` : '',
      `**Số ghi chú:** ${notes.length}`,
      '',
    ].filter(Boolean).join('\n');

    const body = notes
      .map((note) => {
        const ts = typeof note.timestampSeconds === 'number' ? `[${formatTimestamp(note.timestampSeconds)}] ` : '';
        return `- ${ts}${note.content.replace(/\n+/g, '\n  ')}`;
      })
      .join('\n\n');

    const blob = new Blob([`${header}\n${body}\n`], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${lessonSlug || lessonId}-notes.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatus('Đã xuất tệp ghi chú Markdown (.md).');
  }

  async function remove(note: LessonNote) {
    if (!uid || busy) return;
    setBusy(note.id); setError(null);
    try {
      await notesService.remove(uid, lessonId, note);
      setDeleting(null); setStatus('Đã xóa ghi chú.');
    } catch { setError('Chưa xóa được ghi chú. Vui lòng thử lại.'); }
    finally { setBusy(null); }
  }

  const redirectTarget = courseSlug && lessonSlug ? `/learn/${courseSlug}/${lessonSlug}` : '/my-courses';

  return <section aria-label="Ghi chú cá nhân" className="flex h-full flex-col">
    <div className="flex items-start justify-between gap-2 border-b border-border bg-surface-peach p-4 text-ink-peach">
      <div>
        <h3 className="flex items-center gap-2 font-semibold"><BookmarkPlus className="size-5" aria-hidden="true" />Ý hay, ghi lại ngay</h3>
        <p className="mt-1 text-xs">Chỉ bạn xem được ghi chú của mình.</p>
      </div>
      {notes.length > 0 && (
        <Button type="button" variant="outline" size="sm" onClick={exportMarkdown} className="min-h-9 shrink-0 gap-1.5 bg-background/90 text-foreground">
          <Download className="size-3.5" aria-hidden="true" />Xuất .md
        </Button>
      )}
    </div>
    {!uid ? (
      <div className="border-b border-border p-4 text-sm text-muted-foreground">
        <p>Đăng nhập để lưu ghi chú của bạn.</p>
        <Link href={`/login?redirect=${encodeURIComponent(redirectTarget)}`} className="mt-2 inline-flex min-h-10 items-center font-semibold text-primary underline underline-offset-4">
          Đăng nhập ngay
        </Link>
      </div>
    ) : (
      <form onSubmit={save} className="space-y-2 border-b border-border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="lesson-note" className="text-sm font-medium">Ghi chú cho bài học này</label>
          {getCurrentTime && (
            <button
              type="button"
              onClick={attachCurrentTimestamp}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border bg-muted/60 px-2.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              <Clock className="size-3.5" aria-hidden="true" />
              Gắn mốc thời gian
            </button>
          )}
        </div>
        {attachedTime !== null && (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface-blue)] px-3 py-1.5 text-xs font-medium text-[var(--ink-blue)]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden="true" />
              Đính kèm mốc {formatTimestamp(attachedTime)}
            </span>
            <button
              type="button"
              onClick={() => setAttachedTime(null)}
              aria-label="Gỡ mốc thời gian"
              className="inline-flex size-6 items-center justify-center rounded hover:bg-black/10"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
        <textarea ref={textareaRef} id="lesson-note" maxLength={4000} rows={3} value={content} disabled={busy === 'save'} onChange={event => updateDraft(event.target.value)}
          placeholder="Điều bạn vừa hiểu, câu hỏi hoặc ý tưởng muốn thử…"
          className="w-full resize-y rounded-xl border border-input bg-background p-3 text-sm placeholder:text-muted-foreground" />
        <div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{content.length}/4.000</span>
          <Button type="submit" disabled={!uid || !content.trim() || busy !== null}>{busy === 'save' && <Loader2 className="size-4 animate-spin" />}Lưu ghi chú</Button>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <p role="status" className="text-xs text-success">{status}</p>
      </form>
    )}
    <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-busy={loading}>
      {loading ? <p role="status" className="text-sm text-muted-foreground">Đang tải ghi chú…</p> : notes.length === 0 && <p className="py-4 text-sm text-muted-foreground">Một ý tưởng nhỏ cũng đáng lưu lại. Ghi chú đầu tiên của bạn sẽ xuất hiện ở đây.</p>}
      {notes.map(note => <article key={note.id} className="rounded-xl border border-border bg-card p-3">
        {typeof note.timestampSeconds === 'number' && (
          <button
            type="button"
            onClick={() => onSeekTo?.(note.timestampSeconds!)}
            aria-label={`Tua video đến ${formatTimestamp(note.timestampSeconds)}`}
            className="mb-2 inline-flex min-h-8 items-center gap-1 rounded-md bg-[var(--surface-blue)] px-2 py-0.5 text-xs font-semibold text-[var(--ink-blue)] hover:opacity-90"
          >
            <Clock className="size-3" aria-hidden="true" />
            {formatTimestamp(note.timestampSeconds)}
          </button>
        )}
        <p className="whitespace-pre-wrap break-words text-sm">{note.content}</p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <time dateTime={note.createdAt} className="text-xs text-muted-foreground">{Number.isNaN(Date.parse(note.createdAt)) ? 'Đã lưu' : new Date(note.createdAt).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</time>
          <Button type="button" variant="ghost" size="icon" aria-label="Xóa ghi chú" onClick={() => setDeleting(note.id)} disabled={busy !== null}><Trash2 className="size-4" /></Button>
        </div>
        {deleting === note.id && <div className="mt-2 rounded-lg bg-muted p-3"><p className="mb-2 text-xs">Xóa ghi chú này khỏi tài khoản?</p><div className="flex gap-2"><Button type="button" variant="destructive" size="sm" disabled={busy !== null} onClick={() => remove(note)}>Xóa ghi chú</Button><Button type="button" variant="ghost" size="sm" onClick={() => setDeleting(null)}>Giữ lại</Button></div></div>}
      </article>)}
    </div>
  </section>;
}
