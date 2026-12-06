'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, BookOpen, Clock, ArrowRight, CheckCircle2 } from 'lucide-react';
import { firestoreService } from '@/services/firebase/firestore.service';
import { parseFirestoreDate, type FirestoreDateLike } from '@/services/firebase/enrollment.service';
import type { Course } from '@/types';
import { loadManagedCourses } from './reports/report-utils';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as PieTooltip, Legend, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as LineTooltip } from 'recharts';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#ffc658'];

interface AdminEnrollmentDoc {
  id: string;
  enrolledAt?: FirestoreDateLike;
  createdAt?: FirestoreDateLike;
}

interface AdminUserDoc {
  id: string;
  name?: string;
  displayName?: string;
  email?: string;
  role?: string;
  createdAt?: FirestoreDateLike;
}

interface CategoryDatum {
  name: string;
  value: number;
}

interface RevenueDatum {
  name: string;
  enrollments: number;
}

/**
 * Trang Tổng Quan (Admin): Thống kê toàn hệ thống (tổng user, tổng doanh thu, khóa học mới).
 */
export default function AdminDashboardOverview() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    users: 0,
    courses: 0,
    enrollments: 0,
    drafts: 0
  });
  
  const [categoryData, setCategoryData] = useState<CategoryDatum[]>([]);
  const [revenueData, setRevenueData] = useState<RevenueDatum[]>([]);
  const [pendingCourses, setPendingCourses] = useState<Course[]>([]);
  const [recentUsers, setRecentUsers] = useState<AdminUserDoc[]>([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // 1. Fetch Users from Firebase
        const users = await firestoreService.getDocuments<AdminUserDoc>('users');
        
        // 2. Fetch Enrollments for Revenue
        const enrollments = await firestoreService.getCollectionGroupDocuments<AdminEnrollmentDoc>('enrollments');

        
        const courses = await loadManagedCourses();
        const drafts = courses.filter(course => !course.isPublished);
        setPendingCourses(drafts.slice(0, 5));
        const dateValue = (value: FirestoreDateLike) => parseFirestoreDate(value).getTime();
        const nonAdminUsers = users.filter(user => user.role !== 'admin');
        setRecentUsers([...nonAdminUsers].sort((a, b) => dateValue(b.createdAt) - dateValue(a.createdAt)).slice(0, 5));
        setStats({ users: nonAdminUsers.length, courses: courses.length, enrollments: enrollments.length, drafts: drafts.length });
        const categories = new Map<string, number>();
        courses.forEach(course => { const name = course.category?.name || 'Chưa phân loại'; categories.set(name, (categories.get(name) || 0) + 1); });
        setCategoryData([...categories].map(([name, value]) => ({ name, value })));

        // 5. Build Revenue/Growth Chart data from enrollments grouped by month
        const now = new Date();
        const monthlyData: Record<string, { enrollments: number }> = {};
        for (let i = 6; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const key = `T${d.getMonth() + 1}/${d.getFullYear().toString().slice(2)}`;
          monthlyData[key] = { enrollments: 0 };
        }
        enrollments.forEach((e) => {
          // Fallback to createdAt if enrolledAt is missing, but typically it is enrolledAt
          const timeVal = e.enrolledAt ?? e.createdAt;
          if (!timeVal) return;
          const ts = parseFirestoreDate(timeVal);
          if (ts.getTime() > 0) {
            const key = `T${ts.getMonth() + 1}/${ts.getFullYear().toString().slice(2)}`;
            if (monthlyData[key]) {
              monthlyData[key].enrollments += 1;
            }
          }
        });
        setRevenueData(Object.entries(monthlyData).map(([name, val]) => ({ name, ...val })));

      } catch {
        setError('Chưa tải được thống kê. Vui lòng thử lại.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return <LoadingSkeleton type="dashboard" />;
  }

  if (error) return <div role="alert" className="rounded-2xl border border-border p-6"><p>{error}</p><Button className="mt-4" onClick={() => window.location.reload()}>Tải lại thống kê</Button></div>;

  const statCards = [
    { title: 'Tổng Người dùng', value: stats.users.toLocaleString(), icon: Users, trend: 'Thành viên đăng ký', color: 'bg-blue-100 text-blue-600' },
    { title: 'Tổng Khóa học', value: stats.courses.toLocaleString(), icon: BookOpen, trend: 'Khóa học trong hệ thống', color: 'bg-purple-100 text-purple-600' },
    { title: 'Lượt đăng ký', value: stats.enrollments.toLocaleString(), icon: Users, trend: 'Tất cả hình thức ghi danh', color: 'bg-surface-mint text-ink-mint' },
    { title: 'Chờ duyệt', value: stats.drafts.toLocaleString(), icon: Clock, trend: 'Khóa học nháp', color: 'bg-amber-100 text-amber-600' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Thống kê toàn hệ thống</h1>
        <p className="text-muted-foreground">Theo dõi các chỉ số quan trọng của nền tảng.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <Card key={i} className="border-border/50 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5">
                <Icon className="w-16 h-16" />
              </div>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${stat.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{stat.value}</div>
                <p className="text-xs text-muted-foreground mt-1">{stat.trend}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Admin Charts */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2 border-border/50 shadow-sm p-4 h-[400px]">
          <h3 className="font-semibold mb-4 text-sm text-muted-foreground">Lượt đăng ký trong 7 tháng gần nhất</h3>
          <div className="w-full h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="name" fontSize={12} tickMargin={10} />
                <YAxis yAxisId="left" fontSize={12} />

                <LineTooltip wrapperClassName="rounded-xl shadow-lg border-0" />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="enrollments" name="Lượt đăng ký" stroke="var(--primary)" isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        
        <Card className="col-span-1 border-border/50 shadow-sm p-4 h-[400px]">
          <h3 className="font-semibold mb-4 text-sm text-muted-foreground">Phân bổ khóa học theo danh mục</h3>
          <div className="w-full h-[320px]">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    isAnimationActive={false}
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    fill="#8884d8"
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <PieTooltip wrapperClassName="rounded-xl shadow-lg border-0" />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                Chưa có dữ liệu danh mục
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Pending Courses + Recent Users */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Pending Courses */}
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              Khóa học chờ duyệt
            </CardTitle>
            <Button variant="ghost" size="sm" className="text-xs" onClick={() => router.push('/admin/courses?filter=draft')}>
              Xem tất cả <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {pendingCourses.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground text-sm">
                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-400" />
                Không có khóa học nào chờ duyệt!
              </div>
            ) : (
              pendingCourses.map((c) => (
                <div key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{c.title}</div>
                    <div className="text-xs text-muted-foreground">{c.instructor?.name || 'Không rõ GV'}</div>
                  </div>
                  <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                    Chờ duyệt
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent Users */}
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-500" />
              Thành viên gần đây
            </CardTitle>
            <Button variant="ghost" size="sm" className="text-xs" onClick={() => router.push('/admin/users')}>
              Xem tất cả <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentUsers.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground text-sm">Chưa có thành viên nào.</div>
            ) : (
              recentUsers.map((u) => (
                <div key={u.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                    {(u.name || u.email || '?')[0].toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{u.name || u.displayName || 'Không rõ tên'}</div>
                    <div className="text-xs text-muted-foreground truncate">{u.email}</div>
                  </div>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                    u.role === 'instructor' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                  }`}>
                    {u.role === 'instructor' ? 'GV' : 'HV'}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
