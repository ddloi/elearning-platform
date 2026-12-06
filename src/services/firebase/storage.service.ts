import { storage } from '@/lib/firebase';
import { 
  ref, 
  uploadBytesResumable, 
  getDownloadURL, 
  deleteObject,
  UploadTaskSnapshot
} from 'firebase/storage';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

class StorageService {
  /**
   * Upload an image file to Firebase Storage
   * @param file File object from input
   * @param path Storage path (e.g., "avatars/userId.png")
   * @param onProgress Optional callback for upload progress
   * @returns Download URL of the uploaded file
   */
  async uploadFile(
    file: File, 
    path: string, 
    onProgress?: (progress: number) => void
  ): Promise<string> {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      throw new Error('Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP.');
    }
    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      throw new Error('Kích thước ảnh không hợp lệ (tối đa 5MB).');
    }
    return new Promise((resolve, reject) => {
      const storageRef = ref(storage, path);
      const uploadTask = uploadBytesResumable(storageRef, file, { contentType: file.type });

      uploadTask.on(
        'state_changed',
        (snapshot: UploadTaskSnapshot) => {
          const progress = snapshot.totalBytes > 0 ? (snapshot.bytesTransferred / snapshot.totalBytes) * 100 : 0;
          if (onProgress) {
            onProgress(progress);
          }
        },
        (error) => {
          console.error('Upload failed:', error);
          reject(error);
        },
        async () => {
          try {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            resolve(downloadURL);
          } catch (error) {
            reject(error);
          }
        }
      );
    });
  }

  /**
   * Delete a file from Firebase Storage
   * @param pathOrUrl Storage path (e.g., "avatars/userId.png") or download URL
   */
  async deleteFile(pathOrUrl: string): Promise<void> {
    try {
      const fileRef = ref(storage, pathOrUrl);
      await deleteObject(fileRef);
    } catch (error) {
      console.error('Delete failed:', error);
      throw error;
    }
  }
}

export const storageService = new StorageService();
