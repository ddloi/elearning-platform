/**
 * Layout Học Tập (Learn): Giao diện phòng học, bọc Video player và danh sách bài giảng bên cạnh.
 */
export default function LearnLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Lesson server pages enforce access; free previews do not require a login.
  return <main id="main-content" tabIndex={-1}>{children}</main>;
}

