'use client';

import React, { useRef, useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Camera, Loader2 } from 'lucide-react';
import { storageService } from '@/services/firebase/storage.service';

interface AvatarUploadProps {
  currentUrl?: string | null;
  userId: string;
  userName: string;
  onUploadSuccess: (url: string) => void | Promise<void>;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

/**
 * Khu vực cho phép người dùng chọn và tải ảnh đại diện (Avatar) lên Firebase Storage.
 */
export function AvatarUpload({ currentUrl, userId, userName, onUploadSuccess }: AvatarUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setUploadError('Vui lòng chọn ảnh định dạng JPG, PNG hoặc WebP.');
      return;
    }
    if (file.size <= 0 || file.size > MAX_AVATAR_BYTES) {
      setUploadError('Dung lượng ảnh không được vượt quá 5MB.');
      return;
    }

    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    setIsUploading(true);
    try {
      const path = `avatars/${userId}/avatar-${Date.now()}.${ext}`;
      const url = await storageService.uploadFile(file, path);
      await onUploadSuccess(url);
    } catch (error) {
      console.error('Error uploading avatar:', error);
      setUploadError(error instanceof Error ? error.message : 'Tải ảnh lên thất bại. Vui lòng thử lại.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-6">
        <div className="relative group">
          <Avatar className="w-24 h-24 border-4 border-background shadow-md">
            <AvatarImage src={currentUrl || undefined} alt={userName} className="object-cover" />
            <AvatarFallback className="bg-primary/10 text-primary text-3xl font-bold">
              {userName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>

          {isUploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/50 rounded-full z-10">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label="Chọn ảnh đại diện"
            className="hidden"
            ref={fileInputRef}
            onChange={handleFileChange}
            disabled={isUploading}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-10 rounded-xl"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
          >
            <Camera className="w-4 h-4 mr-2" />
            {isUploading ? 'Đang tải ảnh…' : 'Thay đổi ảnh đại diện'}
          </Button>
          <p className="text-xs text-muted-foreground">
            Định dạng JPG, PNG, WebP. Dung lượng tối đa 5MB.
          </p>
        </div>
      </div>
      {uploadError && (
        <p role="alert" className="text-sm text-destructive">
          {uploadError}
        </p>
      )}
    </div>
  );
}
