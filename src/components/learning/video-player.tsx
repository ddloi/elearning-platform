'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { AlertCircle } from 'lucide-react';

interface VideoPlayerProps {
  videoUrl: string | null;
  /** Vị trí (giây) cần resume — đọc từ localStorage bởi component cha */
  savedTime?: number;
  /** Cho phép tua tự do (ví dụ bài đã hoàn thành hoặc giảng viên xem trước) */
  allowFreeSeek?: boolean;
  /** Callback để cha lưu vị trí vào localStorage */
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onComplete?: () => void;
  onError?: () => void;
}

const COMPLETION_THRESHOLD = 0.95;
const SAVE_INTERVAL_MS = 1_000;

/**
 * Seek video đến vị trí target nếu hợp lệ.
 * Trả về true nếu đã seek, false nếu không cần.
 */
function seekTo(video: HTMLVideoElement, targetTime: number): boolean {
  if (targetTime <= 0) return false;
  if (video.readyState < 1) return false; // metadata chưa load
  const clampedTime = Math.min(targetTime, Math.max(0, video.duration - 0.5));
  if (clampedTime <= 0) return false;
  video.currentTime = clampedTime;
  return true;
}

export function VideoPlayer(props: VideoPlayerProps) {
  return <VideoPlayerInner key={props.videoUrl || 'none'} {...props} />;
}

function VideoPlayerInner({ videoUrl, savedTime = 0, allowFreeSeek = false, onTimeUpdate, onComplete, onError }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const maxTimeWatchedRef = useRef(0);
  const lastTickAtRef = useRef(0);
  const [hasError, setHasError] = useState(false);
  const hasTriggeredComplete = useRef(false);
  const lastSaveAt = useRef(0);
  const savedTimeRef = useRef(savedTime);

  useEffect(() => {
    savedTimeRef.current = savedTime;
  }, [savedTime]);

  useEffect(() => {
    if (savedTime <= 0) return;
    const video = videoRef.current;
    if (!video) return;
    if (video.currentTime < savedTime * 0.5) {
      const didSeek = seekTo(video, savedTime);
      if (didSeek) {
        maxTimeWatchedRef.current = Math.max(maxTimeWatchedRef.current, savedTime);
      }
    }
  }, [savedTime]);

  const handleLoadedMetadata = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const resumeTo = savedTimeRef.current;
    const didSeek = seekTo(video, resumeTo);
    if (didSeek) {
      maxTimeWatchedRef.current = Math.max(maxTimeWatchedRef.current, resumeTo);
    }
  }, []);

  const saveNow = useCallback(() => {
    const video = videoRef.current;
    if (!video || !onTimeUpdate || video.currentTime <= 0) return;
    onTimeUpdate(video.currentTime, video.duration || 0);
  }, [onTimeUpdate]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') saveNow();
    };
    const handleUnload = () => saveNow();

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);

    return () => {
      saveNow();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
    };
  }, [saveNow]);

  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current;
    if (!video || hasError) return;

    const now = Date.now();
    const rate = video.playbackRate || 1;
    const elapsedSec = lastTickAtRef.current > 0 ? (now - lastTickAtRef.current) / 1000 : 0;
    lastTickAtRef.current = now;

    // Account for natural elapsed playback across throttled background tabs or >1x playback speeds
    if (!allowFreeSeek && !video.paused && elapsedSec > 0 && elapsedSec < 300) {
      maxTimeWatchedRef.current = Math.max(maxTimeWatchedRef.current, video.currentTime);
    }

    const currentTime = video.currentTime;
    const duration = video.duration;
    const allowedAhead = Math.max(2.5, rate * 2.5);

    if (!allowFreeSeek && currentTime > maxTimeWatchedRef.current + allowedAhead) {
      video.currentTime = maxTimeWatchedRef.current;
      return;
    }

    maxTimeWatchedRef.current = Math.max(maxTimeWatchedRef.current, currentTime);

    if (onTimeUpdate && now - lastSaveAt.current >= SAVE_INTERVAL_MS) {
      lastSaveAt.current = now;
      onTimeUpdate(currentTime, duration);
    }

    if (duration > 0 && !hasTriggeredComplete.current) {
      if (currentTime / duration >= COMPLETION_THRESHOLD) {
        hasTriggeredComplete.current = true;
        onComplete?.();
      }
    }
  }, [allowFreeSeek, hasError, onTimeUpdate, onComplete]);

  const handleSeeking = useCallback(() => {
    const video = videoRef.current;
    if (!video || hasError || allowFreeSeek) return;
    const allowedAhead = Math.max(2.5, (video.playbackRate || 1) * 2.5);
    if (video.currentTime > maxTimeWatchedRef.current + allowedAhead) {
      video.currentTime = maxTimeWatchedRef.current;
    }
  }, [allowFreeSeek, hasError]);

  const handlePause = useCallback(() => {
    saveNow();
  }, [saveNow]);

  const handleEnded = useCallback(() => {
    const video = videoRef.current;
    if (onTimeUpdate && video) {
      onTimeUpdate(video.currentTime, video.duration);
    }
    if (!hasTriggeredComplete.current) {
      hasTriggeredComplete.current = true;
      onComplete?.();
    }
  }, [onTimeUpdate, onComplete]);

  const handleError = useCallback(() => {
    setHasError(true);
    onError?.();
  }, [onError]);

  if (!videoUrl) return null;

  return (
    <div className="overflow-hidden bg-black w-full aspect-video relative group flex items-center justify-center">
      {hasError ? (
        <div role="alert" className="flex flex-col items-center justify-center p-6 text-center text-white">
          <AlertCircle className="w-12 h-12 mb-4 opacity-80" />
          <p className="font-medium text-lg">Không thể tải video</p>
          <p className="text-sm mt-2 max-w-md opacity-80">
            Kiểm tra kết nối mạng hoặc thử tải lại video. Nếu lỗi vẫn xảy ra, hãy báo giảng viên qua phần Hỏi đáp.
          </p>
          <button type="button" onClick={() => setHasError(false)} className="mt-4 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-950 focus-visible:outline-white">Thử tải lại</button>
        </div>
      ) : (
        <video
          ref={videoRef}
          src={videoUrl}
          className="w-full h-full object-contain"
          controls
          aria-label="Video bài học"
          preload="metadata"
          controlsList="nodownload"
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          onSeeking={handleSeeking}
          onPause={handlePause}
          onEnded={handleEnded}
          onError={handleError}
          playsInline
        >
          Trình duyệt của bạn không hỗ trợ thẻ video.
        </video>
      )}
    </div>
  );
}
