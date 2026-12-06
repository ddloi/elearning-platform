'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, FileSpreadsheet, Users, BookOpen, Loader2, CheckCircle } from 'lucide-react';
import { firestoreService } from '@/services/firebase/firestore.service';
import { loadManagedCourses, serializeCSV } from './report-utils';

function downloadCSV(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) throw new Error('Không có dữ liệu để xuất.');
  const blob = new Blob(['\uFEFF' + serializeCSV(rows)], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Trang Báo Cáo (Admin): Xem các báo cáo doanh thu, lượt truy cập chi tiết của nền tảng.
 */
import { parseFirestoreDate, type FirestoreDateLike } from '@/services/firebase/enrollment.service';

interface ReportEnrollmentDoc {
  courseId?: string;
  mode?: string;
  status?: string;
  enrolledAt?: FirestoreDateLike;
  createdAt?: FirestoreDateLike;
}

interface ReportUserDoc {
  name?: string;
  displayName?: string;
  email?: string;
  role?: string;
  status?: string;
  createdAt?: FirestoreDateLike;
}

function formatReportDate(value: FirestoreDateLike): string {
  if (!value) return '';
  const parsed = parseFirestoreDate(value);
  return parsed.getTime() > 0 ? parsed.toLocaleDateString('vi-VN') : '';
}

export default function AdminReportsPage() {
  const [exporting, setExporting] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState('');

  const showSuccess = (key: string) => {
    setSuccess(key);
    setTimeout(() => setSuccess(null), 3000);
  };

  const handleExportRevenue = async () => {
    setExporting('revenue'); setError(''); setSuccess(null);
    try {
      // Fetch enrollments using collection group
      const enrollments = await firestoreService.getCollectionGroupDocuments<ReportEnrollmentDoc>('enrollments');
      
      const courses = await loadManagedCourses();
      const courseMap = new Map(courses.flatMap(course => [[course.slug, course], [String(course.documentId || course.id), course]] as const));

      const rows = enrollments.map(e => {
        const course = e.courseId ? courseMap.get(e.courseId) : undefined;
        const timeVal = e.enrolledAt ?? e.createdAt;
        return {
          'Mã Khóa học': e.courseId || '',
          'Tên Khóa học': course?.title || 'Không rõ',
          'Hình thức đăng ký': e.mode === 'demo' ? 'Trải nghiệm' : e.mode === 'free' ? 'Miễn phí' : 'Chưa xác định',
          'Ngày đăng ký': formatReportDate(timeVal),
          'Trạng thái': e.status || 'active',
        };
      });
      downloadCSV('bao-cao-dang-ky.csv', rows);
      showSuccess('revenue');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xuất báo cáo thất bại. Vui lòng thử lại.');
    } finally {
      setExporting(null);
    }
  };

  const handleExportUsers = async () => {
    setExporting('users'); setError(''); setSuccess(null);
    try {
      const users = await firestoreService.getDocuments<ReportUserDoc>('users');
      const rows = users
        .filter(u => u.role !== 'admin')
        .map(u => ({
          'Tên': u.name || u.displayName || '',
          'Email': u.email || '',
          'Vai trò': u.role === 'instructor' ? 'Giảng viên' : 'Học viên',
          'Trạng thái': u.status === 'locked' ? 'Bị khóa' : 'Hoạt động',
          'Ngày tham gia': formatReportDate(u.createdAt),
        }));
      downloadCSV('danh-sach-nguoi-dung.csv', rows);
      showSuccess('users');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xuất báo cáo thất bại. Vui lòng thử lại.');
    } finally {
      setExporting(null);
    }
  };

  const handleExportCourses = async () => {
    setExporting('courses'); setError(''); setSuccess(null);
    try {
      const courses = await loadManagedCourses();

      const rows = courses.map(c => ({
        'Tên khóa học': c.title || '',
        'Giảng viên': c.instructor?.name || '',
        'Danh mục': c.category?.name || '',
        'Độ khó': c.difficulty || '',
        'Giá (VNĐ)': c.price || 0,
        'Học viên': c.totalStudents || 0,
        'Đánh giá TB': c.averageRating || 0,
        'Trạng thái': c.isPublished ? 'Đã duyệt' : 'Chờ duyệt',
      }));
      downloadCSV('danh-sach-khoa-hoc.csv', rows);
      showSuccess('courses');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xuất báo cáo thất bại. Vui lòng thử lại.');
    } finally {
      setExporting(null);
    }
  };

  const reports = [
    {
      key: 'revenue',
      title: 'Lượt đăng ký khóa học',
      desc: 'Xuất khóa học, ngày đăng ký, hình thức và trạng thái ghi danh. Báo cáo này không xác nhận thanh toán.',
      icon: FileSpreadsheet,
      color: 'text-emerald-500',
      action: handleExportRevenue,
      btnText: 'Xuất Đăng ký (.csv)',
      btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    },
    {
      key: 'users',
      title: 'Báo cáo Người dùng',
      desc: 'Danh sách toàn bộ học viên và giảng viên, thông tin liên hệ và trạng thái tài khoản.',
      icon: Users,
      color: 'text-blue-500',
      action: handleExportUsers,
      btnText: 'Xuất Người dùng (.csv)',
      btnClass: 'bg-blue-600 hover:bg-blue-700 text-white',
    },
    {
      key: 'courses',
      title: 'Báo cáo Khóa học',
      desc: 'Toàn bộ danh sách khóa học trên hệ thống kèm thông tin giảng viên, giá niêm yết và số học viên.',
      icon: BookOpen,
      color: 'text-purple-500',
      action: handleExportCourses,
      btnText: 'Xuất Khóa học (.csv)',
      btnClass: 'bg-purple-600 hover:bg-purple-700 text-white',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Báo cáo &amp; Thống kê</h1>
          <p className="text-muted-foreground">Xuất dữ liệu hệ thống ra file CSV để phân tích.</p>
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}
      {success && <p role="status" className="text-sm text-success">Đã tạo tệp báo cáo. Kiểm tra thư mục tải xuống của bạn.</p>}
      <div className="grid gap-6 md:grid-cols-3">
        {reports.map(r => {
          const Icon = r.icon;
          const isExporting = exporting === r.key;
          const isDone = success === r.key;
          return (
            <Card key={r.key} className="border-border/50 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Icon className={`w-5 h-5 ${r.color}`} />
                  {r.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">{r.desc}</p>
                <Button
                  className={`w-full rounded-xl ${r.btnClass}`}
                  onClick={r.action}
                  disabled={isExporting || !!exporting}
                >
                  {isExporting ? (
                    <><Loader2 className="w-4 h-4 mr-2 motion-safe:animate-spin" /> Đang xuất...</>
                  ) : isDone ? (
                    <><CheckCircle className="w-4 h-4 mr-2" /> Đã xuất thành công!</>
                  ) : (
                    <><Download className="w-4 h-4 mr-2" /> {r.btnText}</>
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="border-border/50 shadow-sm p-6">
        <h3 className="font-semibold mb-2">📌 Hướng dẫn sử dụng báo cáo</h3>
        <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
          <li>File CSV được mã hóa UTF-8 BOM, mở trực tiếp bằng Excel không bị lỗi tiếng Việt.</li>
          <li>Dữ liệu được lấy trực tiếp từ hệ thống, phản ánh tình trạng thời điểm xuất.</li>
          <li>Giá khóa học là giá niêm yết hiện tại; dữ liệu đăng ký không được dùng để suy ra doanh thu.</li>
          <li>Khóa học bao gồm cả khóa đang chờ duyệt để admin theo dõi toàn diện.</li>
        </ul>
      </Card>
    </div>
  );
}
