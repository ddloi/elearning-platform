'use client';

import { useEffect, useState } from 'react';
import { BookmarkPlus, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/auth-store';
import { notesService, type LessonNote } from '@/services/firebase/notes.service';

export function NotesPanel({ lessonId }: { lessonId: string }) {
  const uid = useAuthStore(state => state.user?.uid);
  return <NotesPanelContent key={`${uid || 'guest'}:${lessonId}`} uid={uid} lessonId={lessonId} />;
}

function NotesPanelContent({ uid, lessonId }: { uid?: string; lessonId: string }) {
  const draftKey = `eduflow:note-draft:${uid || 'guest'}:${lessonId}`;
  const [content, setContent] = useState(() => {
    try {
      return sessionStorage.getItem(draftKey) || '';
    } catch {
      return '';
    }
  });
  const [notes, setNotes] = useState<LessonNote[]>([]);
  const [loading, setLoading] = useState(Boolean(uid));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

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
      await notesService.add(uid, lessonId, content);
      try { sessionStorage.removeItem(draftKey); } catch { /* Cloud save already succeeded. */ }
      setContent(''); setStatus('Đã lưu ghi chú vào tài khoản của bạn.');
    } catch { setError('Chưa lưu được ghi chú. Nội dung vẫn ở đây để bạn thử lại.'); }
    finally { setBusy(null); }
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

  return <section aria-label="Ghi chú cá nhân" className="flex h-full flex-col">
    <div className="border-b border-border bg-surface-peach p-4 text-ink-peach">
      <h3 className="flex items-center gap-2 font-semibold"><BookmarkPlus className="size-5" />Ý hay, ghi lại ngay</h3>
      <p className="mt-1 text-xs">Chỉ bạn xem được ghi chú của mình.</p>
    </div>
    <form onSubmit={save} className="space-y-2 border-b border-border p-4">
      <label htmlFor="lesson-note" className="text-sm font-medium">Ghi chú cho bài học này</label>
      <textarea id="lesson-note" maxLength={4000} rows={3} value={content} disabled={busy === 'save'} onChange={event => updateDraft(event.target.value)}
        placeholder="Điều bạn vừa hiểu, câu hỏi hoặc ý tưởng muốn thử…"
        className="w-full resize-y rounded-xl border border-input bg-background p-3 text-sm placeholder:text-muted-foreground" />
      <div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{content.length}/4.000</span>
        <Button type="submit" disabled={!uid || !content.trim() || busy !== null}>{busy === 'save' && <Loader2 className="size-4 animate-spin" />}Lưu ghi chú</Button>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <p role="status" className="text-xs text-success">{status}</p>
    </form>
    <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-busy={loading}>
      {loading ? <p role="status" className="text-sm text-muted-foreground">Đang tải ghi chú…</p> : notes.length === 0 && <p className="py-4 text-sm text-muted-foreground">Một ý tưởng nhỏ cũng đáng lưu lại. Ghi chú đầu tiên của bạn sẽ xuất hiện ở đây.</p>}
      {notes.map(note => <article key={note.id} className="rounded-xl border border-border bg-card p-3">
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
