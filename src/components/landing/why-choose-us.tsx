import Link from "next/link";
import { ArrowRight, Check, Bookmark, Play } from "lucide-react";

export function WhyChooseUs() {
  return (
    <section className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl overflow-hidden rounded-3xl bg-[oklch(0.94_0.04_155)] text-[oklch(0.24_0.04_155)] md:grid-cols-2">
        <div className="p-8 sm:p-12 lg:p-16">
          <h2 className="max-w-md text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Học theo nhịp của bạn.
            <br />
            Tiến bộ theo cách của bạn.
          </h2>
          <p className="mt-5 max-w-md leading-relaxed text-[oklch(0.37_0.04_155)]">
            Không cần biết hết mọi thứ để bắt đầu. Chia nhỏ mục tiêu, tập trung
            từng bài học và dành chỗ cho việc thực hành.
          </p>
          <Link
            href="/register"
            className="mt-7 inline-flex min-h-12 items-center gap-3 rounded-xl bg-[oklch(0.29_0.05_155)] px-6 font-semibold text-white hover:bg-[oklch(0.24_0.05_155)]"
          >
            Tạo không gian học của bạn <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="flex flex-col justify-center gap-7 border-t border-[oklch(0.82_0.04_155)] p-8 sm:p-12 md:border-l md:border-t-0 lg:p-16">
          {[
            {
              icon: Play,
              title: "Bắt đầu với bài học phù hợp",
              text: "Xem nội dung và cấp độ khóa học trước khi ghi danh.",
            },
            {
              icon: Bookmark,
              title: "Ghi lại điều đáng nhớ",
              text: "Lưu ghi chú ngay trong không gian học để dễ xem lại.",
            },
            {
              icon: Check,
              title: "Nhìn thấy hành trình của mình",
              text: "Theo dõi bài đã hoàn thành và tiếp tục khi bạn sẵn sàng.",
            },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-4">
              <Icon className="mt-1 size-6 shrink-0" />
              <div>
                <h3 className="font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[oklch(0.37_0.04_155)]">
                  {text}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
