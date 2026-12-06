'use client';

import { useState, useEffect } from 'react';
import { PasswordInput } from '@/app/(public)/login/auth-frame';
import { useAuthStore } from '@/stores/auth-store';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AvatarUpload } from '@/components/shared/avatar-upload';
import { firestoreService } from '@/services/firebase/firestore.service';
import { auth } from '@/lib/firebase';
import { updateProfile, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import { useEnrollments } from '@/hooks/use-enrollments';
import { parseFirestoreDate } from '@/services/firebase/enrollment.service';
import { History, User as UserIcon, ReceiptText } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';

/**
 * Trang Hồ Sơ Cá Nhân: Nơi người dùng chỉnh sửa thông tin (Tên, Ảnh đại diện, Mật khẩu).
 */
export function ProfileClient() {
  const { user, setUser } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [isPwdLoading, setIsPwdLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [formData, setFormData] = useState({
    name: user?.displayName || '',
    phone: '',
    bio: '',
  });
  const [savedData, setSavedData] = useState(formData);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileLoadError, setProfileLoadError] = useState(false);
  const [pwdData, setPwdData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  
  const [activeTab, setActiveTab] = useState<'profile' | 'transactions'>('profile');
  const { data: enrollments, isLoading: isEnrollmentsLoading, error: enrollmentsError } = useEnrollments();

  useEffect(() => {
    if (!user?.uid) return;
    let active = true;
    firestoreService.getDocument<{ name?: string; phone?: string; bio?: string }>('users', user.uid).then(data => {
      if (!active) return;
      const loaded = { name: data?.name || user.displayName || '', phone: data?.phone || '', bio: data?.bio || '' };
      setFormData(loaded);
      setSavedData(loaded);
    }).catch(() => { if (active) { setProfileLoadError(true); setError('Chưa tải được hồ sơ. Vui lòng tải lại trang trước khi chỉnh sửa.'); } })
      .finally(() => { if (active) setProfileLoading(false); });
    return () => { active = false; };
  }, [user?.uid, user?.displayName]);

  const handleUpdateAvatar = async (url: string) => {
    if (!user || !auth.currentUser) return;
    setError('');
    setSuccess('');
    try {
      await updateProfile(auth.currentUser, { photoURL: url });
      await firestoreService.updateDocument('users', user.uid, { photoURL: url });
      setUser({ ...user, avatarUrl: url });
      setSuccess('Cập nhật ảnh đại diện thành công!');
    } catch {
      setError('Chưa lưu được ảnh đại diện vào hồ sơ. Vui lòng thử lại.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !auth.currentUser) return;
    if (!formData.name.trim()) { setError('Vui lòng nhập họ và tên.'); return; }
    setIsLoading(true);
    setError('');
    setSuccess('');
    try {
      await updateProfile(auth.currentUser, { displayName: formData.name.trim() });
      await firestoreService.updateDocument('users', user.uid, {
        name: formData.name.trim(),
        phone: formData.phone,
        bio: formData.bio,
      });
      setUser({ ...user, displayName: formData.name.trim() });
      setSavedData({ ...formData, name: formData.name.trim() });
      setSuccess('Cập nhật hồ sơ thành công!');
    } catch {
      setError('Chưa lưu được hồ sơ. Vui lòng thử lại.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !user?.email) return;
    setPwdError('');
    setPwdSuccess('');

    if (pwdData.newPassword !== pwdData.confirmPassword) {
      setPwdError('Mật khẩu mới không khớp.');
      return;
    }
    if (pwdData.newPassword.length < 6) {
      setPwdError('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }

    setIsPwdLoading(true);
    try {
      const credential = EmailAuthProvider.credential(user.email, pwdData.currentPassword);
      await reauthenticateWithCredential(auth.currentUser, credential);
      await updatePassword(auth.currentUser, pwdData.newPassword);
      setPwdSuccess('Đổi mật khẩu thành công!');
      setPwdData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'code' in err && (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential')) {
        setPwdError('Mật khẩu hiện tại không đúng.');
      } else {
        setPwdError('Chưa đổi được mật khẩu. Hãy đăng nhập lại rồi thử lại.');
      }
    } finally {
      setIsPwdLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Góc của bạn</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Một chút về bạn, hành trình học và cài đặt tài khoản.
        </p>
      </div>

      <div role="tablist" aria-label="Quản lý tài khoản" className="flex border-b border-border overflow-x-auto">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'profile'}
          onClick={() => setActiveTab('profile')}
          className={cn(
            'flex items-center gap-2 px-4 py-3 border-b-2 font-medium text-sm transition-colors whitespace-nowrap',
            activeTab === 'profile'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          <UserIcon className="w-4 h-4" />
          Hồ sơ cá nhân
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'transactions'}
          onClick={() => setActiveTab('transactions')}
          className={cn(
            'flex items-center gap-2 px-4 py-3 border-b-2 font-medium text-sm transition-colors whitespace-nowrap',
            activeTab === 'transactions'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          <History className="w-4 h-4" />
          Lịch sử đăng ký
        </button>
      </div>

      {activeTab === 'profile' ? (
        <div className="space-y-6">
        {error && <div role="alert" className="text-sm text-destructive bg-destructive/10 px-4 py-3 rounded-xl border border-destructive/20">{error}</div>}
        {success && <div role="status" className="text-sm text-success bg-success/10 px-4 py-3 rounded-xl border border-success/20">{success}</div>}
        <Card className="border-border/50 shadow-sm">
          <CardHeader>
            <CardTitle>Ảnh đại diện</CardTitle>
            <CardDescription>
              Ảnh đại diện sẽ được hiển thị công khai trên hồ sơ và các bình luận của bạn.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {user && (
              <AvatarUpload
                userId={user.uid}
                userName={user.displayName}
                currentUrl={user.avatarUrl}
                onUploadSuccess={handleUpdateAvatar}
              />
            )}
          </CardContent>
        </Card>

        {profileLoadError && <Button variant="outline" onClick={() => window.location.reload()}>Tải lại hồ sơ</Button>}
        <form onSubmit={handleSubmit} className="space-y-6"><fieldset disabled={profileLoading || profileLoadError || isLoading} className="space-y-6">
          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle>Thông tin cá nhân</CardTitle>
              <CardDescription>Cập nhật thông tin cá nhân của bạn.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="profile-name" className="text-sm font-medium">Họ và tên</label>
                  <Input
                    id="profile-name" autoComplete="name" required maxLength={100} value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="Nguyễn Văn A"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="profile-email" className="text-sm font-medium">Email</label>
                  <Input id="profile-email" value={user?.email || ''} disabled className="bg-muted" />
                  <p className="text-xs text-muted-foreground">Email không thể thay đổi.</p>
                </div>
              </div>
              <div className="space-y-2">
                <label htmlFor="profile-phone" className="text-sm font-medium">Số điện thoại</label>
                <Input
                  id="profile-phone" type="tel" autoComplete="tel" maxLength={30} value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  placeholder="09xx xxx xxx"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="profile-bio" className="text-sm font-medium">Giới thiệu ngắn (Bio)</label>
                <textarea
                  className="w-full flex min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  id="profile-bio" maxLength={500} value={formData.bio}
                  onChange={(e) => setFormData({...formData, bio: e.target.value})}
                  placeholder="Giới thiệu một chút về bản thân bạn..."
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button type="button" variant="outline" onClick={() => setFormData(savedData)}>Hủy thay đổi</Button>
            <Button type="submit" disabled={isLoading} >
              {profileLoading ? 'Đang tải hồ sơ…' : isLoading ? 'Đang lưu…' : 'Lưu thay đổi'}
            </Button>
          </div>
        </fieldset></form>

        {/* Password Change Section */}
        {auth.currentUser?.providerData.some(provider => provider.providerId === 'password') ? <form onSubmit={handleChangePassword}>
          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle>Đổi mật khẩu</CardTitle>
              <CardDescription>Để bảo mật, hãy sử dụng mật khẩu mạnh có ít nhất 6 ký tự.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {pwdError && <div role="alert" className="text-sm text-destructive bg-destructive/10 px-4 py-2 rounded-lg border border-destructive/20">{pwdError}</div>}
              {pwdSuccess && <div role="status" className="text-sm text-success bg-success/10 px-4 py-2 rounded-lg border border-success/20">{pwdSuccess}</div>}

              <div className="space-y-2">
                <label htmlFor="current-password" className="text-sm font-medium">Mật khẩu hiện tại</label>
                <PasswordInput
                  id="current-password" autoComplete="current-password"
                  value={pwdData.currentPassword}
                  onChange={(e) => setPwdData({...pwdData, currentPassword: e.target.value})}
                  placeholder="••••••••"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="new-password" className="text-sm font-medium">Mật khẩu mới</label>
                  <PasswordInput
                    id="new-password" autoComplete="new-password"
                    value={pwdData.newPassword}
                    onChange={(e) => setPwdData({...pwdData, newPassword: e.target.value})}
                    placeholder="••••••••"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="confirm-password" className="text-sm font-medium">Xác nhận mật khẩu mới</label>
                  <PasswordInput
                    id="confirm-password" autoComplete="new-password"
                    value={pwdData.confirmPassword}
                    onChange={(e) => setPwdData({...pwdData, confirmPassword: e.target.value})}
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={isPwdLoading} variant="outline" className="border-primary text-primary hover:bg-primary/5">
                  {isPwdLoading ? 'Đang cập nhật...' : 'Đổi mật khẩu'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form> : <p className="rounded-2xl bg-[var(--surface-lilac)] p-5 text-sm text-[var(--ink-lilac)]">Bạn đăng nhập qua nhà cung cấp bên ngoài. Hãy quản lý mật khẩu trong tài khoản của nhà cung cấp đó.</p>}
      </div>
      ) : (
        <div className="space-y-6">
          <Card className="border-border/50 shadow-sm overflow-hidden">
            <CardHeader className="bg-muted/30 border-b border-border">
              <CardTitle className="text-lg flex items-center gap-2">
                <ReceiptText className="w-5 h-5 text-primary" />
                Lịch sử đăng ký khóa học
              </CardTitle>
              <CardDescription>Các khóa học đã đăng ký trong tài khoản của bạn.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {enrollmentsError ? <p role="alert" className="p-6 text-destructive">Chưa tải được lịch sử đăng ký. Vui lòng tải lại trang.</p> : isEnrollmentsLoading ? (
                <div className="p-8 flex justify-center items-center">
                  <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full motion-safe:animate-spin" />
                </div>
              ) : enrollments.length === 0 ? (
                <div className="p-12 flex flex-col items-center text-center text-muted-foreground gap-3">
                  <ReceiptText className="w-12 h-12 opacity-20" />
                  <p>Bạn chưa đăng ký khóa học nào.</p>
                  <Link href="/courses" className={buttonVariants({ variant: 'outline', size: 'sm', className: 'mt-2 rounded-xl min-h-10' })}>
                    Khám phá khóa học
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-muted-foreground bg-muted/20 uppercase border-b border-border">
                      <tr>
                        <th className="px-6 py-4 font-medium">Khóa học</th>
                        <th className="px-6 py-4 font-medium">Ngày đăng ký</th>
                        <th className="px-6 py-4 font-medium">Trạng thái</th>
                        
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {[...enrollments].sort((a, b) => {
                        const dateA = parseFirestoreDate(a.enrollment.enrolledAt);
                        const dateB = parseFirestoreDate(b.enrollment.enrolledAt);
                        return dateB.getTime() - dateA.getTime();
                      }).map((item) => {
                        const date = parseFirestoreDate(item.enrollment.enrolledAt);
                        const hasValidDate = date.getTime() > 0 && !Number.isNaN(date.getTime());
                        const isCompleted = item.enrollment.status === 'completed';
                        return (
                          <tr key={item.enrollment.courseId} className="hover:bg-muted/10 transition-colors">
                            <td className="px-6 py-4 font-medium text-foreground">
                              {item.course?.title || `Khóa học chưa xác định (${item.enrollment.courseId})`}
                            </td>
                            <td className="px-6 py-4 text-muted-foreground">
                              {hasValidDate
                                ? `${date.toLocaleDateString('vi-VN')} ${date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
                                : 'Chưa ghi nhận'}
                            </td>
                            <td className="px-6 py-4">
                              <span className="px-2.5 py-1 bg-success/10 text-success text-xs rounded-full font-medium">
                                {isCompleted ? 'Hoàn thành' : 'Đã đăng ký'}
                              </span>
                            </td>

                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
