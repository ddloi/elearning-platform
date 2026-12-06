import { authenticatedApi } from '@/lib/authenticated-api';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  GoogleAuthProvider, 
  signInWithPopup,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
  type User as FirebaseUser
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { firestoreService } from '@/services/firebase/firestore.service';
import type { LoginCredentials, RegisterCredentials } from '@/types';

class AuthService {
  /**
   * Gửi email khôi phục mật khẩu (reset password) cho người dùng.
   */
  async resetPassword(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error: any) {
      console.error('Firebase Reset Password Error:', error);
      throw new Error(this.getAuthErrorMessage(error.code));
    }
  }
  /**
   * Xử lý đăng nhập bằng Email và Mật khẩu thông qua Firebase.
   * Đồng thời kiểm tra xem tài khoản (đối với học viên) đã được xác minh email hay chưa.
   */
  async loginWithEmail(credentials: LoginCredentials): Promise<FirebaseUser> {
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth, 
        credentials.email, 
        credentials.password!
      );
      
      const { role, status } = await firestoreService.getOrCreateUserProfile(
        userCredential.user.uid,
        userCredential.user.email || '',
        userCredential.user.displayName || 'Học viên',
        userCredential.user.photoURL || undefined
      );

      // Kiểm tra tài khoản có bị khóa không
      if (status === 'locked') {
        await signOut(auth);
        throw new Error('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.');
      }

      if (!userCredential.user.emailVerified) {
        await sendEmailVerification(userCredential.user);
        await signOut(auth);
        throw new Error('Vui lòng kiểm tra hộp thư email (và mục Spam) để xác minh tài khoản trước khi đăng nhập.');
      }
      
      return userCredential.user;
    } catch (error: any) {
      console.error('Firebase Email Login Error:', error);
      if (error.message.includes('xác minh tài khoản') || error.message.includes('bị khóa')) {
        throw error;
      }
      throw new Error(this.getAuthErrorMessage(error.code));
    }
  }

  /**
   * Đăng ký tài khoản học viên mới bằng Email và Mật khẩu.
   * Sau khi tạo tài khoản, hệ thống sẽ tự động gửi một email yêu cầu xác minh.
   */
  async registerWithEmail(credentials: RegisterCredentials): Promise<FirebaseUser> {
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth, 
        credentials.email, 
        credentials.password!
      );
      
      await updateProfile(userCredential.user, {
        displayName: credentials.displayName
      });
      try {
        await updateProfile(userCredential.user, {
          displayName: credentials.displayName
        });
      } catch (e) {
        console.warn('updateProfile warning:', e);
      }
      
      await sendEmailVerification(userCredential.user);
      try {
        await sendEmailVerification(userCredential.user);
      } catch (e) {
        console.warn('sendEmailVerification warning:', e);
      }
      await signOut(auth);
      
      return userCredential.user;
    } catch (error: any) {
      console.error('Firebase Email Registration Error:', error);
      throw new Error(this.getAuthErrorMessage(error.code));
      throw new Error(this.getAuthErrorMessage(error.code || error.message));
    }
  }

  /**
   * Xử lý luồng đăng nhập nhanh bằng tài khoản Google (hiển thị popup).
   */
  async loginWithGoogle(): Promise<FirebaseUser> {
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      return userCredential.user;
    } catch (error: any) {
      console.error('Firebase Google Auth Error:', error);
      throw new Error('Đăng nhập bằng Google thất bại. Vui lòng thử lại.');
    }
  }

  /**
   * (Chỉ dành cho Admin): Tạo một tài khoản mới có quyền Giảng viên (Instructor).
   * Lưu ý: Do dùng Client SDK, khi tạo xong Firebase sẽ tự động đổi sang session của user mới.
   * Hàm này sẽ lưu lại thông tin Admin và đăng nhập lại sau khi tạo xong để giữ session.
   */
  async createInstructorAccount(
    email: string,
    password: string,
    fullName: string,
    adminEmail: string,
    adminPassword: string
  ): Promise<void> {
    await authenticatedApi('/api/admin/instructors', { email, password, fullName });
  }

  /**
   * Đăng xuất người dùng hiện tại, xóa bỏ phiên đăng nhập (session).
   */
  async logout(): Promise<void> {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Firebase Logout Error:', error);
      throw new Error('Đăng xuất thất bại.');
    }
  }

  private getAuthErrorMessage(errorCode: string): string {
    if (errorCode && errorCode.includes("requests-from-referer")) {
      return "Cổng hoặc tên miền truy cập chưa được cấp quyền trong Firebase API Key. Vui lòng truy cập qua http://localhost:3000 hoặc thêm domain vào Google Cloud Console.";
  private getAuthErrorMessage(errorCode: string = ''): string {
    const code = String(errorCode);
    if (code.includes('requests-from-referer') || code.includes('API_KEY_HTTP_REFERRER_BLOCKED') || code.includes('blocked')) {
      return 'Cổng hoặc tên miền truy cập chưa được cấp quyền trong Firebase API Key. Vui lòng truy cập chính xác tại http://localhost:3000 (không dùng 127.0.0.1 hay cổng khác).';
    }
    if (errorCode === "auth/operation-not-allowed") {
      return "Phương thức đăng nhập bằng Email/Password chưa được kích hoạt trong Firebase Console.";
    if (code.includes('auth/operation-not-allowed')) {
      return 'Phương thức đăng nhập bằng Email/Password chưa được kích hoạt trong Firebase Console.';
    }
    switch (errorCode) {
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Email hoặc mật khẩu không chính xác.';
      case 'auth/email-already-in-use':
        return 'Email này đã được sử dụng. Vui lòng dùng email khác.';
      case 'auth/weak-password':
        return 'Mật khẩu quá yếu. Vui lòng chọn mật khẩu từ 6 ký tự trở lên.';
      case 'auth/invalid-email':
        return 'Địa chỉ email không hợp lệ.';
      case 'auth/network-request-failed':
        return 'Lỗi kết nối mạng. Vui lòng kiểm tra lại đường truyền.';
      default:
        return 'Đã có lỗi xảy ra. Vui lòng thử lại sau.';
    if (code.includes('auth/email-already-in-use') || code.includes('EMAIL_EXISTS')) {
      return 'Email này đã được đăng ký. Vui lòng bấm "Đăng nhập" ở liên kết phía dưới để tiếp tục.';
    }
    if (
      code.includes('auth/user-not-found') ||
      code.includes('auth/wrong-password') ||
      code.includes('auth/invalid-credential') ||
      code.includes('INVALID_LOGIN_CREDENTIALS')
    ) {
      return 'Email hoặc mật khẩu không chính xác.';
    }
    if (code.includes('auth/weak-password')) {
      return 'Mật khẩu quá yếu. Vui lòng chọn mật khẩu từ 6 ký tự trở lên.';
    }
    if (code.includes('auth/invalid-email')) {
      return 'Địa chỉ email không hợp lệ.';
    }
    if (code.includes('auth/network-request-failed')) {
      return 'Lỗi kết nối mạng. Vui lòng kiểm tra lại đường truyền.';
    }
    if (code.includes('auth/too-many-requests')) {
      return 'Bạn đã thử quá nhiều lần. Vui lòng đợi một lát rồi thử lại.';
    }
    return 'Đã có lỗi xảy ra. Vui lòng kiểm tra lại kết nối và thử lại sau.';
  }
}

export const authService = new AuthService();
