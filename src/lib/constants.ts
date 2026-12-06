// ===== APP CONSTANTS =====

export const APP_NAME = 'EduFlow';
export const APP_DESCRIPTION = 'Khám phá khóa học, thực hành từng bước và phát triển kỹ năng của bạn';
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

// ===== NAVIGATION =====

export const NAV_LINKS = [
  { href: '/', label: 'Trang chủ' },
  { href: '/courses', label: 'Khóa học' },
  { href: '/about', label: 'Về EduFlow' },
  { href: '/contact', label: 'Liên hệ' },
] as const;

export const DASHBOARD_NAV = [
  { href: '/dashboard', label: 'Góc học tập', icon: 'LayoutDashboard' },
  { href: '/my-courses', label: 'Khóa học của tôi', icon: 'BookOpen' },
  { href: '/certificates', label: 'Chứng chỉ', icon: 'Award' },
  { href: '/my-courses?tab=favorites', label: 'Yêu thích', icon: 'Heart' },
  { href: '/leaderboard', label: 'Bảng xếp hạng', icon: 'Trophy' },
  { href: '/profile', label: 'Hồ sơ cá nhân', icon: 'User' },
] as const;

export const ADMIN_NAV = [
  { href: '/admin', label: 'Tổng quan', icon: 'BarChart3' },
  { href: '/admin/courses', label: 'Khóa học', icon: 'BookOpen' },
  { href: '/admin/lessons', label: 'Bài học', icon: 'PlayCircle' },
  { href: '/admin/users', label: 'Người dùng', icon: 'Users' },
  { href: '/admin/quizzes', label: 'Bài kiểm tra', icon: 'FileQuestion' },
  { href: '/admin/reviews', label: 'Đánh giá', icon: 'MessageSquare' },
] as const;

// ===== COURSE FILTERS =====

export const DIFFICULTY_OPTIONS = [
  { value: 'beginner', label: 'Cơ bản', color: '#22C55E' },
  { value: 'intermediate', label: 'Trung cấp', color: '#F59E0B' },
  { value: 'advanced', label: 'Nâng cao', color: '#EF4444' },
] as const;

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'popular', label: 'Phổ biến' },
  { value: 'rating', label: 'Đánh giá cao' },
  { value: 'price-asc', label: 'Giá tăng dần' },
  { value: 'price-desc', label: 'Giá giảm dần' },
] as const;

// ===== PAGINATION =====

export const DEFAULT_PAGE_SIZE = 12;
export const PAGE_SIZE_OPTIONS = [6, 12, 24, 48] as const;

// ===== CATEGORIES (MOCK FOR LANDING) =====

export const LANDING_CATEGORIES = [
  { name: 'Web Development', icon: 'Code2', color: '#2563EB', count: 156 },
  { name: 'UI/UX Design', icon: 'Palette', color: '#8B5CF6', count: 89 },
  { name: 'Digital Marketing', icon: 'Megaphone', color: '#EC4899', count: 124 },
  { name: 'Data Science & AI', icon: 'Database', color: '#06B6D4', count: 97 },
  { name: 'Mobile Development', icon: 'Smartphone', color: '#22C55E', count: 73 },
  { name: 'DevOps & Cloud', icon: 'Cloud', color: '#F59E0B', count: 45 },
  { name: 'Machine Learning', icon: 'Brain', color: '#EF4444', count: 68 },
  { name: 'Business & Management', icon: 'Briefcase', color: '#14B8A6', count: 112 },
] as const;

// ===== TESTIMONIALS (MOCK) =====

export const TESTIMONIALS = [
  {
    name: 'Alexander Reed',
    role: 'Frontend Engineer at Stripe',
    avatar: '/images/avatars/avatar-1.jpg',
    content: 'EduFlow helped me master modern React and Next.js architecture. The project-driven courses provided immediate value to my engineering workflow.',
    rating: 5,
  },
  {
    name: 'Sophia Martinez',
    role: 'Senior Product Designer at Airbnb',
    avatar: '/images/avatars/avatar-2.jpg',
    content: 'I transitioned from graphic design into UI/UX entirely through EduFlow. The depth of design systems and interactive prototyping is unmatched.',
    rating: 5,
  },
  {
    name: 'David Chen',
    role: 'Lead Data Analyst at Spotify',
    avatar: '/images/avatars/avatar-3.jpg',
    content: 'The Python for Machine Learning course is practical, comprehensive, and up-to-date with modern toolchains. Highly recommended.',
    rating: 5,
  },
  {
    name: 'Emily Watson',
    role: 'Full Stack Cloud Architect',
    avatar: '/images/avatars/avatar-4.jpg',
    content: 'Well-structured curriculum from fundamentals to distributed systems. EduFlow is the best platform to level up technical expertise.',
    rating: 5,
  },
] as const;

// ===== FAQ =====

export const FAQ_ITEMS = [
  {
    question: 'EduFlow giúp tôi học như thế nào?',
    answer: 'EduFlow tập hợp các khóa học theo chủ đề, bài học và bài luyện tập. Bạn có thể khám phá nội dung phù hợp, theo dõi tiến độ và tiếp tục từ bài đang học.',
  },
  {
    question: 'Tôi có thể xem trước nội dung không?',
    answer: 'Bạn có thể xem đề cương và những bài được giảng viên đánh dấu học thử. Các điều kiện ghi danh được hiển thị trước khi xác nhận.',
  },
  {
    question: 'Khi nào tôi nhận được chứng chỉ?',
    answer: 'Hãy hoàn thành các bài học và yêu cầu đánh giá của khóa học. Mục Chứng chỉ trong tài khoản hiển thị kết quả hoàn thành mà hệ thống đã ghi nhận.',
  },
  {
    question: 'Tôi có thể học bằng điện thoại không?',
    answer: 'Bạn có thể truy cập EduFlow bằng trình duyệt trên điện thoại, máy tính bảng hoặc máy tính. Đăng nhập cùng tài khoản để xem tiến độ đã lưu.',
  },
  {
    question: 'Tôi cần làm gì khi gặp khó khăn trong bài học?',
    answer: 'Bạn có thể đặt câu hỏi trong phần thảo luận của bài học. Nếu gặp lỗi tài khoản hoặc truy cập, hãy mở trang Liên hệ để xem cách nhận hỗ trợ.',
  },
] as const;

// ===== FEATURES =====

export const FEATURES = [
  {
    title: 'Learn Anywhere, Anytime',
    description: 'Access video lessons, transcripts, and source code from any device with high-definition streaming.',
    icon: 'Globe',
  },
  {
    title: 'World-Class Instructors',
    description: 'Learn directly from senior software engineers, tech leads, and industry practitioners.',
    icon: 'GraduationCap',
  },
  {
    title: 'Verified Certificates',
    description: 'Earn industry-recognized digital credentials to showcase your expertise to hiring managers.',
    icon: 'Award',
  },
  {
    title: 'Active Tech Community',
    description: 'Engage with fellow developers, participate in code reviews, and expand your professional network.',
    icon: 'Users',
  },
  {
    title: 'Hands-on Projects',
    description: 'Build real-world production applications and portfolio-worthy projects throughout your coursework.',
    icon: 'Code2',
  },
  {
    title: 'Progress Tracking',
    description: 'Monitor learning streaks, quiz scores, and course completion milestones through visual dashboards.',
    icon: 'TrendingUp',
  },
] as const;

// ===== STATS =====

export const LANDING_STATS = [
  { value: '50,000+', label: 'Active Students' },
  { value: '500+', label: 'Expert Courses' },
  { value: '100+', label: 'Verified Instructors' },
  { value: '98%', label: 'Satisfaction Rate' },
] as const;
