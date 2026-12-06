import Link from "next/link";
import { ArrowUpRight, BookOpen, Compass, Sprout } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary">
            <Sprout className="size-4" /> Về EduFlow
          </span>
          <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Việc học bắt đầu
            <br />
            từ một câu hỏi.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground">
            “Nếu mình thử thì sao?” EduFlow được tạo ra để biến sự tò mò đó
            thành một hành trình học rõ ràng, từng bước một.
          </p>
          <Link
            href="/courses"
            className="mt-8 inline-flex min-h-12 items-center gap-3 rounded-xl bg-primary px-6 font-semibold text-primary-foreground"
          >
            Khám phá hành trình của bạn <ArrowUpRight className="size-5" />
          </Link>
        </div>
        <div className="rounded-[2rem] bg-[var(--surface-peach)] p-8 text-[var(--ink-peach)] sm:p-12">
          <Compass className="size-12" aria-hidden="true" />
          <p className="mt-8 text-3xl font-bold leading-snug">
            Không cần biết hết.
            <br />
            Chỉ cần muốn bắt đầu.
          </p>
          <p className="mt-6 leading-relaxed">
            Một nơi để tìm khóa học, lưu lại điều đã hiểu, đặt câu hỏi và trở
            lại bài học khi bạn sẵn sàng.
          </p>
        </div>
      </div>
      <section className="mt-20 border-t border-border pt-12">
        <h2 className="text-2xl font-bold sm:text-3xl">
          Chúng tôi muốn việc học trở nên...
        </h2>
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {[
            {
              title: "Dễ bắt đầu",
              text: "Nội dung, cấp độ và cấu trúc khóa học được đặt ở nơi bạn dễ tìm. Bạn có thể chọn điểm xuất phát phù hợp với mình.",
            },
            {
              title: "Có sự tiếp nối",
              text: "Tiến độ và ghi chú giúp bạn quay lại đúng chỗ, thay vì phải bắt đầu lại từ đầu mỗi lần mở bài học.",
            },
            {
              title: "Thành thật và rõ ràng",
              text: "Thông tin minh họa được phân biệt với nội dung đang sử dụng. Trạng thái lưu, lỗi và kết quả học tập được thể hiện rõ.",
            },
          ].map((item) => (
            <div key={item.title}>
              <h3 className="text-lg font-bold">{item.title}</h3>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-16 flex flex-col justify-between gap-6 rounded-2xl bg-muted p-8 sm:flex-row sm:items-center">
        <div>
          <BookOpen className="mb-3 size-6 text-primary" />
          <h2 className="text-xl font-bold">
            Một sản phẩm đang tiếp tục lớn lên
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            EduFlow là dự án học tập được phát triển bởi Đặng Đại Lợi. Những
            phản hồi cụ thể giúp chúng tôi cải thiện trải nghiệm từng ngày.
          </p>
        </div>
        <Link
          href="/contact"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 font-semibold text-primary"
        >
          Gửi góp ý <ArrowUpRight className="size-4" />
        </Link>
      </section>
    </div>
  );
}
