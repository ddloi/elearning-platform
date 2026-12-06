import Link from "next/link";
import {
  ArrowUpRight,
  Mail,
  KeyRound,
  BookOpen,
  MessageCircle,
} from "lucide-react";

const help = [
  {
    icon: KeyRound,
    title: "Mình quên mật khẩu",
    detail: "Yêu cầu liên kết đặt lại mật khẩu qua email đã đăng ký.",
    href: "/forgot-password",
    action: "Khôi phục tài khoản",
  },
  {
    icon: BookOpen,
    title: "Mình muốn tìm lại khóa học",
    detail: "Đăng nhập đúng tài khoản và kiểm tra danh sách đã ghi danh.",
    href: "/my-courses",
    action: "Mở khóa học của tôi",
  },
  {
    icon: MessageCircle,
    title: "Mình có câu hỏi về cách học",
    detail: "Xem hướng dẫn bắt đầu, học thử và lưu tiến độ.",
    href: "/#faq",
    action: "Xem câu hỏi thường gặp",
  },
];

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
      <div className="max-w-2xl">
        <span className="inline-flex rounded-full bg-[var(--surface-mint)] px-4 py-2 text-sm font-semibold text-[var(--ink-mint)]">
          Góc hỗ trợ
        </span>
        <h1 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-5xl">
          Bạn cần một chút
          <br />
          trợ giúp?
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
          Chọn vấn đề bạn đang gặp. Chúng mình sẽ giúp bạn tìm bước tiếp theo.
        </p>
      </div>
      <div className="mt-12 divide-y divide-border border-y border-border">
        {help.map(({ icon: Icon, ...item }) => (
          <div
            key={item.title}
            className="flex flex-col gap-4 py-7 sm:flex-row sm:items-center sm:gap-6"
          >
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
              <Icon className="size-6" />
            </span>
            <div className="flex-1">
              <h2 className="text-lg font-bold">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.detail}
              </p>
            </div>
            <Link
              href={item.href}
              className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary hover:underline"
            >
              {item.action}
              <ArrowUpRight className="size-4" />
            </Link>
          </div>
        ))}
      </div>
      <section className="mt-12 grid gap-8 rounded-3xl bg-[var(--surface-lilac)] p-8 text-[var(--ink-lilac)] sm:p-12 md:grid-cols-[1.2fr_1fr]">
        <div>
          <Mail className="size-8" />
          <h2 className="mt-5 text-2xl font-bold">Vẫn cần trao đổi thêm?</h2>
          <p className="mt-4 max-w-lg text-sm leading-7">
            Gửi góp ý hoặc mô tả lỗi cho người phát triển. Nếu có thể, hãy kèm
            tên khóa học, thời điểm gặp lỗi và ảnh chụp màn hình. Không gửi mật
            khẩu hoặc thông tin thanh toán.
          </p>
        </div>
        <div className="flex flex-col items-start justify-center">
          <p className="text-sm font-semibold">
            Đặng Đại Lợi · Người phát triển EduFlow
          </p>
          <a
            href="mailto:dangdailoi732006@gmail.com?subject=Ho%20tro%20EduFlow"
            className="mt-4 inline-flex min-h-12 max-w-full items-center gap-2 rounded-xl bg-background px-5 font-bold text-foreground"
          >
            Mở ứng dụng email <ArrowUpRight className="size-4 shrink-0" />
          </a>
          <p className="mt-3 break-all text-sm">dangdailoi732006@gmail.com</p>
          <p className="mt-2 text-xs leading-relaxed">
            Liên kết mở bản nháp email để bạn kiểm tra trước khi gửi.
          </p>
        </div>
      </section>
    </div>
  );
}
