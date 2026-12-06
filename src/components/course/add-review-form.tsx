"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth-store";
import { authenticatedApi } from "@/lib/authenticated-api";

export function AddReviewForm({
  courseDocumentId,
  onSuccess,
}: {
  courseDocumentId: string;
  onSuccess?: () => void;
}) {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  if (!user)
    return (
      <div className="rounded-2xl border border-border p-6 text-center">
        <p className="text-sm text-muted-foreground">
          Đã học khóa này? Đăng nhập để chia sẻ trải nghiệm của bạn.
        </p>
        <Link
          href={`/login?redirect=${encodeURIComponent(pathname || "/")}`}
          className="mt-3 inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline"
        >
          Đăng nhập
        </Link>
      </div>
    );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (comment.trim().length < 10) {
      setError("Bạn hãy viết ít nhất 10 ký tự để nhận xét hữu ích hơn nhé.");
      return;
    }
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await authenticatedApi("/api/reviews", {
        courseDocumentId,
        rating,
        comment: comment.trim(),
      });
      setSuccess(
        "Cảm ơn bạn! Đánh giá đã được gửi và sẽ hiển thị sau khi được duyệt.",
      );
      setComment("");
      setRating(5);
      onSuccess?.();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Chưa gửi được đánh giá. Vui lòng thử lại.",
      );
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <div className="rounded-2xl border border-border p-6">
      <h3 className="text-lg font-bold">Trải nghiệm học của bạn thế nào?</h3>
      <p className="mt-2 text-sm text-muted-foreground">
        Học viên đã ghi danh có thể gửi nhận xét về khóa học.
      </p>
      {success && (
        <p
          role="status"
          className="mt-4 rounded-xl bg-[var(--surface-mint)] p-4 text-sm leading-relaxed text-[var(--ink-mint)]"
        >
          {success}
        </p>
      )}
      {error && (
        <p
          id="review-error"
          role="alert"
          className="mt-4 rounded-xl bg-destructive/10 p-4 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      <form onSubmit={submit} className="mt-5 space-y-5">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Điểm đánh giá</legend>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((value) => (
              <label
                key={value}
                className="relative flex size-11 cursor-pointer items-center justify-center rounded-lg hover:bg-muted"
              >
                <input
                  type="radio"
                  name="rating"
                  value={value}
                  checked={rating === value}
                  onChange={() => setRating(value)}
                  aria-label={value + " sao"}
                  className="peer sr-only"
                />
                <Star
                  className={
                    "size-7 rounded-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-primary " +
                    (value <= rating
                      ? "fill-[oklch(0.78_0.16_75)] text-[oklch(0.5_0.14_65)]"
                      : "text-muted-foreground")
                  }
                  aria-hidden="true"
                />
              </label>
            ))}
            <span className="ml-2 text-sm text-muted-foreground">
              {rating}/5
            </span>
          </div>
        </fieldset>
        <div>
          <label
            htmlFor="review-comment"
            className="mb-2 block text-sm font-semibold"
          >
            Nhận xét của bạn
          </label>
          <textarea
            id="review-comment"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            rows={4}
            minLength={10}
            maxLength={3000}
            required
            aria-describedby={error ? "review-error" : "review-hint"}
            className="w-full resize-y rounded-xl border border-input bg-background px-4 py-3 text-sm leading-relaxed placeholder:text-muted-foreground"
            placeholder="Điều gì hữu ích với bạn? Có điều gì khóa học có thể cải thiện?"
          />
          <p id="review-hint" className="mt-2 text-xs text-muted-foreground">
            Từ 10 đến 3.000 ký tự. Nhận xét sẽ được duyệt trước khi hiển thị.
          </p>
        </div>
        <Button
          type="submit"
          disabled={submitting}
          className="h-11 rounded-xl px-6"
        >
          {submitting ? "Đang gửi đánh giá..." : "Gửi đánh giá"}
        </Button>
      </form>
    </div>
  );
}
