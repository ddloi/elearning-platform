import type { Timestamp } from 'firebase/firestore';

export interface CertificateRecord {
  certificateId: string;
  courseSlug: string;
  courseTitle: string;
  instructorName: string;
  issuedAt: Timestamp;
  mode?: string;
}

export function issueDate(record: CertificateRecord): string {
  const date = record.issuedAt?.toDate?.();
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Chưa có ngày cấp';
}
