"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck, Loader2, Timer, Trophy } from 'lucide-react';
import { authenticatedApi } from '@/lib/authenticated-api';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Quiz = { title: string; description?: string; passingScore: number; questions: { id: number; text: string; type: string; options: { id?: number; text: string }[] }[] };
type Start = { quiz: Quiz; attemptId: string; deadline: number | null; serverNow?: number; courseSlug: string };
type Result = { score: number; correct: number; total: number; passed: boolean };

export function QuizClient({ quizId, courseSlug }: { quizId: string; courseSlug?: string }) {
  const [attempt, setAttempt] = useState<Start | null>(null);
  const [answers, setAnswers] = useState<Record<string, number[]>>({});
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [remaining, setRemaining] = useState<number | null>(null);
  const clockOffsetRef = useRef(0);
  const submitting = useRef(false);
  const timeSubmitted = useRef(false);
  const answerRef = useRef(answers);
  useEffect(() => { answerRef.current = answers; }, [answers]);
  const back = courseSlug ? `/learn/${encodeURIComponent(courseSlug)}` : '/my-courses';

  const start = async () => {
    setBusy(true); setError(''); setRemaining(null);
    try {
      const data = await authenticatedApi<Start>('/api/quiz', { action: 'start', quizId, courseSlug });
      clockOffsetRef.current = typeof data.serverNow === 'number' ? data.serverNow - Date.now() : 0;
      setAttempt(data); setAnswers({}); setIndex(0); setResult(null); timeSubmitted.current = false;
    } catch (e) { setError(e instanceof Error ? e.message : 'Không thể mở bài kiểm tra.'); }
    finally { setBusy(false); }
  };

  const submit = useCallback(async () => {
    if (!attempt || submitting.current) return;
    submitting.current = true; setBusy(true); setError('');
    try { setResult(await authenticatedApi<Result>('/api/quiz', { action: 'submit', attemptId: attempt.attemptId, answers: answerRef.current })); }
    catch (e) { setError(e instanceof Error ? e.message : 'Chưa lưu được bài làm. Vui lòng thử lại.'); }
    finally { submitting.current = false; setBusy(false); }
  }, [attempt]);

  useEffect(() => {
    if (!attempt?.deadline || result) return;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((attempt.deadline! - (Date.now() + clockOffsetRef.current)) / 1000));
      setRemaining(seconds);
      if (seconds === 0 && !timeSubmitted.current) { timeSubmitted.current = true; void submit(); }
    };
    tick(); const interval = setInterval(tick, 1000); return () => clearInterval(interval);
  }, [attempt, result, submit]);

  const question = attempt?.quiz.questions[index];
  const count = attempt?.quiz.questions.length || 0;
  const answered = Object.values(answers).filter(value => value.length > 0).length;
  const progressPct = count > 0 ? Math.round((answered / count) * 100) : 0;
  return <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
    <Link href={back} className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary"><ArrowLeft className="size-4" /> Quay lại khóa học</Link>
    {error && <div role="alert" className="mb-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{error}</div>}
    {!attempt ? <section className="rounded-3xl border border-border bg-card p-7 sm:p-12">
      <div className="mb-6 flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary"><ClipboardCheck className="size-8" /></div>
      <h1 className="text-3xl font-bold">Sẵn sàng thử sức?</h1>
      <p className="mt-4 max-w-xl leading-7 text-muted-foreground">Ôn lại kiến thức qua bài kiểm tra. Bạn có thể chuyển giữa các câu trước khi nộp. Nếu bài có giới hạn thời gian, đồng hồ bắt đầu khi bạn chọn bắt đầu.</p>
      <p className="mt-3 text-sm text-muted-foreground">Kết quả chỉ hiển thị sau khi bài làm đã được chấm và lưu thành công.</p>
      <Button onClick={start} disabled={busy} className="mt-8 h-12 rounded-xl px-7">{busy ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />} {busy ? 'Đang mở bài...' : 'Bắt đầu làm bài'}</Button>
    </section> : result ? <section className="rounded-3xl border border-border bg-card p-8 text-center sm:p-12" aria-live="polite">
      <div className="mx-auto mb-6 flex size-20 items-center justify-center rounded-3xl bg-primary/10 text-primary"><Trophy className="size-10" /></div>
      <h1 className="text-3xl font-bold">{result.passed ? 'Bạn đã vượt qua bài kiểm tra!' : 'Thêm một chút luyện tập nữa nhé'}</h1>
      <p className="mt-3 text-muted-foreground">{attempt.quiz.title}</p>
      <p className="my-8 text-6xl font-extrabold text-primary">{result.score}<span className="text-xl font-medium text-muted-foreground"> / 100</span></p>
      <p className="text-muted-foreground">Đúng {result.correct}/{result.total} câu · Điểm đạt: {attempt.quiz.passingScore ?? 80}/100</p>
      <p className="mt-4 inline-flex items-center gap-2 text-sm"><CheckCircle2 className="size-4 text-success" /> Bài làm đã được lưu.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3"><Link href={`/learn/${encodeURIComponent(attempt.courseSlug)}`} className="rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground">Tiếp tục học</Link><Button variant="outline" onClick={start} disabled={busy} className="h-12 rounded-xl">Làm lại bài kiểm tra</Button></div>
    </section> : count === 0 ? <section className="rounded-3xl border border-border bg-card p-7 text-center sm:p-12">
      <h1 className="text-2xl font-bold">Bài kiểm tra chưa có câu hỏi</h1>
      <p className="mt-3 text-sm text-muted-foreground">Nội dung câu hỏi đang được giảng viên cập nhật.</p>
      <Link href={back} className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground">Quay lại khóa học</Link>
    </section> : question && <section>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-bold">{attempt.quiz.title}</h1><p className="mt-2 text-sm text-muted-foreground">Đã trả lời {answered}/{count} câu</p></div>{remaining !== null && <div className="flex items-center gap-2 rounded-xl bg-muted px-4 py-3 font-mono" aria-label="Thời gian còn lại"><Timer className="size-4" />{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</div>}</div>
      <div className="mb-6 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={answered} aria-valuemin={0} aria-valuemax={count} aria-label="Số câu đã trả lời"><div className="h-full bg-primary transition-[width] motion-reduce:transition-none" style={{ width: `${progressPct}%` }} /></div>
      <fieldset disabled={busy || remaining === 0} className="rounded-3xl border border-border bg-card p-5 sm:p-8"><legend className="sr-only">Câu {index + 1}</legend><p className="mb-3 text-sm font-semibold text-primary">Câu {index + 1} / {count}</p><h2 className="mb-2 text-xl font-semibold leading-relaxed">{question.text}</h2><p className="mb-6 text-sm text-muted-foreground">{question.type === 'multiple_choice' ? 'Chọn tất cả đáp án đúng.' : 'Chọn một đáp án đúng.'}</p><div className="space-y-3">{question.options.map((option, i) => {
        const id = option.id ?? i, checked = answers[question.id]?.includes(id) || false;
        return <label key={id} className={cn('flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors focus-within:ring-2 focus-within:ring-ring', checked ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted')}><input type={question.type === 'multiple_choice' ? 'checkbox' : 'radio'} name={`question-${question.id}`} checked={checked} onChange={() => setAnswers(previous => ({ ...previous, [question.id]: question.type === 'multiple_choice' ? checked ? (previous[question.id] || []).filter(value => value !== id) : [...(previous[question.id] || []), id] : [id] }))} className="mt-1 size-4 shrink-0 accent-primary" /><span>{option.text}</span></label>;
      })}</div></fieldset>
      <div className="my-6 flex flex-wrap gap-2" aria-label="Chuyển câu hỏi">{attempt.quiz.questions.map((q, i) => <button key={q.id} type="button" onClick={() => setIndex(i)} aria-current={index === i ? 'step' : undefined} aria-label={`Câu ${i + 1}${answers[q.id]?.length ? ', đã trả lời' : ', chưa trả lời'}`} className={cn('size-11 rounded-xl border text-sm font-semibold', index === i ? 'border-primary bg-primary text-primary-foreground' : answers[q.id]?.length ? 'border-primary/30 bg-primary/10 text-primary' : 'border-border bg-card')}>{i + 1}</button>)}</div>
      <div className="flex flex-wrap justify-between gap-3"><Button variant="outline" onClick={() => setIndex(i => i - 1)} disabled={index === 0 || busy} className="h-11 rounded-xl"><ArrowLeft className="size-4" /> Câu trước</Button>{remaining === 0 ? <Button onClick={submit} disabled={busy} className="h-11 rounded-xl">{busy && <Loader2 className="size-4 animate-spin" />} {busy ? 'Đang lưu bài...' : 'Thử nộp lại bài'}</Button> : index < count - 1 ? <Button onClick={() => setIndex(i => i + 1)} className="h-11 rounded-xl">Câu tiếp <ArrowRight className="size-4" /></Button> : <Button onClick={submit} disabled={busy} className="h-11 rounded-xl">{busy && <Loader2 className="size-4 animate-spin" />} {busy ? 'Đang lưu bài...' : `Nộp bài (${answered}/${count})`}</Button>}</div>
      <p className="mt-4 text-sm text-muted-foreground">Bạn có thể nộp khi chưa trả lời hết. Câu bỏ trống không được tính điểm.</p>
    </section>}
  </div>;
}
