'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { MessageSquare, ThumbsUp, Send, Trash2 } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { commentsService } from '@/services/firebase/comments.service';
import type { Comment } from '@/types';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';

interface CommentsPanelProps {
  lessonId: string;
  courseId: string;
  courseTitle: string;
  instructorName?: string;
}

export function CommentsPanel(props: CommentsPanelProps) {
  const { user } = useAuthStore();
  return <CommentsPanelContent key={`${user?.uid || 'guest'}:${props.courseId}:${props.lessonId}`} {...props} />;
}

function CommentsPanelContent({ lessonId, courseId, courseTitle, instructorName }: CommentsPanelProps) {
  const { user } = useAuthStore();
  const [comments, setComments] = useState<Comment[]>([]);
  const [draft, setDraft] = useState<{ main: string; replies: Record<string, string> }>({ main: '', replies: {} });
  const [draftReady, setDraftReady] = useState(false);
  const storageKey = `eduflow:comment-draft:${user?.uid || 'guest'}:${courseId}:${lessonId}`;
  const commentContent = draft.main;
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const replyContent = replyingTo ? draft.replies[replyingTo] || '' : '';
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retry, setRetry] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [likingIds, setLikingIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const value = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
        if (value && typeof value.main === 'string' && value.replies && typeof value.replies === 'object' && !Array.isArray(value.replies)) {
          setDraft({ main: value.main, replies: Object.fromEntries(Object.entries(value.replies).filter(([, content]) => typeof content === 'string')) as Record<string, string> });
        }
      } catch { /* Draft storage may be disabled; editing remains available. */ }
      setDraftReady(true);
    });
    return () => { active = false; };
  }, [storageKey]);

  const saveDraft = (next: typeof draft) => {
    setDraft(next);
    try { sessionStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Keep the in-memory draft when storage is unavailable. */ }
  };

  useEffect(() => {
    if (!lessonId) return;
    const unsubscribe = commentsService.subscribeToLessonComments(lessonId, (fetchedComments) => {
      setComments(fetchedComments);
      setLoadState('ready');
    }, () => setLoadState('error'));
    return () => unsubscribe();
  }, [lessonId, retry]);

  const handleAddComment = async (e: React.FormEvent, parentId: string | null = null) => {
    e.preventDefault();
    const content = parentId ? replyContent : commentContent;
    if (!content.trim() || !user || isSubmitting || !draftReady) return;

    setIsSubmitting(true);
    setError(null);
    try {
      await commentsService.addComment({
        lessonId,
        courseId: courseId || '',
        courseTitle: courseTitle || '',
        instructorName: instructorName || undefined,
        userId: user.uid,
        userName: user.displayName || 'Học viên',
        userAvatar: user.avatarUrl || null,
        isInstructor: user.role === 'instructor' || user.role === 'admin',
        content: content.trim(),
        parentId
      });

      if (parentId) {
        saveDraft({ ...draft, replies: { ...draft.replies, [parentId]: '' } });
        setReplyingTo(null);
      } else {
        saveDraft({ ...draft, main: '' });
      }
    } catch {
      setError('Chưa gửi được bình luận. Nội dung vẫn được giữ lại để bạn thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleLike = async (comment: Comment) => {
    if (!user) {
      setError('Vui lòng đăng nhập để thích bình luận.');
      return;
    }
    if (likingIds.includes(comment.id)) return;
    setLikingIds(prev => [...prev, comment.id]);
    const isLiked = comment.likedBy?.includes(user.uid);
    try {
      await commentsService.toggleLikeComment(comment.id, user.uid, isLiked);
    } catch {
      setError('Chưa cập nhật được lượt thích. Vui lòng thử lại.');
    } finally {
      setLikingIds(prev => prev.filter(id => id !== comment.id));
    }
  };

  const handleDelete = async (commentId: string) => {
    setIsSubmitting(true);
    setError(null);
    try {
      await commentsService.deleteComment(commentId);
      setDeletingId(null);
    } catch {
      setError('Chưa xóa được bình luận. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTime = (timestamp: Comment['createdAt']) => {
    if (!timestamp) return 'Vừa xong';
    try {
      const date = timestamp.toDate();
      return formatDistanceToNow(date, { addSuffix: true, locale: vi });
    } catch {
      return 'Vừa xong';
    }
  };

  // Organize comments into parent and replies
  const knownIds = new Set(comments.map(c => c.id));
  const parentComments = comments.filter(c => !c.parentId || !knownIds.has(c.parentId));
  const getReplies = (parentId: string) => comments.filter(c => c.parentId === parentId).reverse(); // Oldest replies first

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="p-4 border-b border-border bg-card rounded-t-xl shrink-0">
        <h3 className="font-semibold flex items-center gap-2 text-foreground">
          <MessageSquare className="w-5 h-5 text-primary" />
          Hỏi đáp & Bình luận
        </h3>
      </div>

      <div className="flex-1 p-4 space-y-6 overflow-y-auto">
        {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        {loadState === 'loading' && <p role="status" className="py-8 text-center text-sm text-muted-foreground">Đang tải bình luận...</p>}
        {loadState === 'error' && <div role="alert" className="rounded-xl border border-destructive/30 p-3 text-sm"><p>Chưa tải được bình luận. Bản nháp của bạn vẫn được giữ lại.</p><Button type="button" variant="outline" className="mt-3" onClick={() => { setLoadState('loading'); setRetry(value => value + 1); }}>Thử tải lại</Button></div>}
        {loadState === 'ready' && parentComments.length === 0 ? (
          <div className="text-center text-muted-foreground py-8 text-sm">
            Chưa có bình luận nào. Hãy là người đầu tiên đặt câu hỏi!
          </div>
        ) : (
          parentComments.map((comment) => (
            <div key={comment.id} className="space-y-4">
              {comment.parentId && !knownIds.has(comment.parentId) && <p className="text-xs text-muted-foreground">Bình luận gốc không còn hiển thị. Câu trả lời này vẫn được giữ lại.</p>}
              {/* Parent Comment */}
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg overflow-hidden bg-muted shrink-0">
                  {comment.userAvatar ? <Image unoptimized width={32} height={32} src={comment.userAvatar} alt="" className="w-full h-full object-cover" /> : <span className="flex h-full items-center justify-center text-xs font-semibold">{comment.userName?.charAt(0) || '?'}</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="bg-card p-3 rounded-xl rounded-tl-none border border-border relative group">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-sm text-foreground">{comment.userName}</span>
                      {comment.isInstructor && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-primary/10 text-primary">
                          Giảng viên
                        </span>
                      )}
                      <span className="text-[10px] text-muted-foreground">{formatTime(comment.createdAt)}</span>
                    </div>
                    <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{comment.content}</p>
                    
                    {user?.uid === comment.userId && (
                      <button type="button" aria-label="Xóa bình luận của bạn" onClick={() => setDeletingId(comment.id)} className="flex min-h-9 min-w-9 items-center justify-center rounded-lg text-muted-foreground hover:text-destructive">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-4 mt-1.5 ml-2">
                    <button
                      type="button"
                      disabled={likingIds.includes(comment.id)}
                      aria-pressed={Boolean(user && comment.likedBy?.includes(user.uid))}
                      onClick={() => handleToggleLike(comment)}
                      className={`flex items-center gap-1 text-xs transition-colors font-medium ${comment.likedBy?.includes(user?.uid || '') ? 'text-primary' : 'text-muted-foreground hover:text-primary'}`}
                    >
                      <ThumbsUp className={`w-3.5 h-3.5 ${comment.likedBy?.includes(user?.uid || '') ? 'fill-primary' : ''}`} />
                      {comment.likes > 0 && comment.likes} Thích
                    </button>
                    <button 
                      type="button"
                      disabled={isSubmitting || !draftReady}
                      onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                      className="text-xs text-muted-foreground hover:text-primary transition-colors font-medium"
                    >
                      Phản hồi
                    </button>
                  </div>

                  {deletingId === comment.id && (
                    <div className="mt-2 rounded-xl border border-border bg-muted p-3">
                      <p className="text-xs font-medium">Xóa bình luận này?</p>
                      <div className="mt-2 flex gap-2">
                        <Button type="button" size="sm" variant="destructive" disabled={isSubmitting} onClick={() => handleDelete(comment.id)}>Xóa bình luận</Button>
                        <Button type="button" size="sm" variant="ghost" disabled={isSubmitting} onClick={() => setDeletingId(null)}>Giữ lại</Button>
                      </div>
                    </div>
                  )}

                  {/* Reply Form */}
                  {replyingTo === comment.id && (
                    <form onSubmit={(e) => handleAddComment(e, comment.id)} className="mt-3 flex gap-2">
                      <input
                        type="text"
                        aria-label="Câu trả lời của bạn"
                        maxLength={4000}
                        className="flex-1 h-9 rounded-md border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                        placeholder="Viết câu trả lời..."
                        value={replyContent}
                        onChange={(e) => saveDraft({ ...draft, replies: { ...draft.replies, [comment.id]: e.target.value } })}
                        disabled={isSubmitting || !draftReady}
                        autoFocus
                      />
                      <Button type="submit" size="sm" disabled={!replyContent.trim() || !user || isSubmitting || !draftReady} className="h-9">
                        Gửi
                      </Button>
                    </form>
                  )}
                </div>
              </div>

              {/* Replies */}
              {getReplies(comment.id).length > 0 && (
                <div className="pl-11 space-y-4 relative">
                  <div className="absolute left-6 top-0 bottom-4 w-px bg-border"></div>
                  {getReplies(comment.id).map(reply => (
                    <div key={reply.id} className="flex gap-3 relative">
                      <div className="absolute -left-5 top-4 w-4 h-px bg-border"></div>
                      <div className="w-6 h-6 rounded-md overflow-hidden bg-muted shrink-0 mt-1">
                        {reply.userAvatar ? <Image unoptimized width={24} height={24} src={reply.userAvatar} alt="" className="w-full h-full object-cover" /> : <span className="flex h-full items-center justify-center text-xs font-semibold">{reply.userName?.charAt(0) || '?'}</span>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="bg-card p-2.5 rounded-lg rounded-tl-none border border-border group relative">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold text-xs text-foreground">{reply.userName}</span>
                            {reply.isInstructor && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-primary/10 text-primary">
                                Giảng viên
                              </span>
                            )}
                            <span className="text-[10px] text-muted-foreground">{formatTime(reply.createdAt)}</span>
                          </div>
                          <p className="text-sm text-foreground whitespace-pre-wrap">{reply.content}</p>
                          {user?.uid === reply.userId && (
                            <button type="button" aria-label="Xóa câu trả lời của bạn" onClick={() => setDeletingId(reply.id)} className="flex min-h-9 min-w-9 items-center justify-center rounded-lg text-muted-foreground hover:text-destructive">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-4 mt-1.5 ml-1">
                          <button
                            type="button"
                            disabled={likingIds.includes(reply.id)}
                            aria-pressed={Boolean(user && reply.likedBy?.includes(user.uid))}
                            aria-label="Thích câu trả lời"
                            onClick={() => handleToggleLike(reply)}
                            className={`flex items-center gap-1 text-[11px] transition-colors font-medium ${reply.likedBy?.includes(user?.uid || '') ? 'text-primary' : 'text-muted-foreground hover:text-primary'}`}
                          >
                            <ThumbsUp className={`w-3 h-3 ${reply.likedBy?.includes(user?.uid || '') ? 'fill-primary' : ''}`} />
                            {reply.likes > 0 && reply.likes}
                          </button>
                        </div>
                        {deletingId === reply.id && (
                          <div className="mt-2 rounded-xl border border-border bg-muted p-2.5">
                            <p className="text-xs font-medium">Xóa câu trả lời này?</p>
                            <div className="mt-2 flex gap-2">
                              <Button type="button" size="sm" variant="destructive" disabled={isSubmitting} onClick={() => handleDelete(reply.id)}>Xóa</Button>
                              <Button type="button" size="sm" variant="ghost" disabled={isSubmitting} onClick={() => setDeletingId(null)}>Giữ lại</Button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t border-border bg-card shrink-0">
        <form onSubmit={(e) => handleAddComment(e, null)} className="flex flex-col gap-2">
          <textarea
            aria-label="Bình luận hoặc câu hỏi của bạn"
            maxLength={4000}
            className="w-full min-h-[80px] rounded-lg border border-border bg-background px-4 py-3 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary resize-none"
            placeholder="Viết bình luận hoặc câu hỏi..."
            value={commentContent}
            onChange={(e) => saveDraft({ ...draft, main: e.target.value })}
            disabled={isSubmitting || !draftReady}
          />
          <div className="flex justify-end">
            <Button 
              type="submit" 
              className="rounded-lg h-10 px-5 gap-2 font-medium" 
              disabled={!commentContent.trim() || !user || isSubmitting || !draftReady}
            >
              <Send className="w-4 h-4" /> {isSubmitting ? 'Đang gửi...' : 'Gửi bình luận'}
            </Button>
          </div>
        </form>
        {!user && (
          <p className="text-xs text-warning mt-2 text-center">Vui lòng đăng nhập để gửi bình luận.</p>
        )}
      </div>
    </div>
  );
}

