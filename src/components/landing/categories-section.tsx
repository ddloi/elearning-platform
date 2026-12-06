import Link from "next/link";
import {
  ArrowUpRight,
  Code2,
  Palette,
  Database,
  Smartphone,
  Cloud,
  Megaphone,
} from "lucide-react";

const topics = [
  {
    name: "Lập trình web",
    note: "Tạo nên những trải nghiệm trên web",
    slug: "web-development",
    icon: Code2,
    color: "bg-[oklch(0.93_0.04_260)] text-[oklch(0.35_0.15_260)]",
  },
  {
    name: "Thiết kế UI/UX",
    note: "Hiểu người dùng, thiết kế có chủ đích",
    slug: "ui-ux-design",
    icon: Palette,
    color: "bg-[oklch(0.93_0.05_310)] text-[oklch(0.35_0.12_310)]",
  },
  {
    name: "Dữ liệu & AI",
    note: "Tìm câu trả lời từ dữ liệu",
    slug: "data-science-ai",
    icon: Database,
    color: "bg-[oklch(0.94_0.05_155)] text-[oklch(0.32_0.08_155)]",
  },
  {
    name: "Ứng dụng di động",
    note: "Đưa ý tưởng lên màn hình nhỏ",
    slug: "mobile-app",
    icon: Smartphone,
    color: "bg-[oklch(0.94_0.06_70)] text-[oklch(0.35_0.09_50)]",
  },
  {
    name: "DevOps & Cloud",
    note: "Vận hành ứng dụng vững vàng",
    slug: "devops-cloud",
    icon: Cloud,
    color: "bg-[oklch(0.94_0.04_220)] text-[oklch(0.34_0.08_230)]",
  },
  {
    name: "Digital Marketing",
    note: "Kết nối sản phẩm với đúng người",
    slug: "digital-marketing-2",
    icon: Megaphone,
    color: "bg-[oklch(0.94_0.04_20)] text-[oklch(0.38_0.1_20)]",
  },
];

export function CategoriesSection() {
  return (
    <section className="py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-9 max-w-xl">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Bạn muốn giỏi hơn ở đâu?
          </h2>
          <p className="mt-3 text-muted-foreground">
            Đi theo sự tò mò của bạn. Mỗi chủ đề là một hướng đi mới.
          </p>
        </div>
        <div className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map(({ icon: Icon, ...topic }) => (
            <Link
              key={topic.slug}
              href={"/courses?category=" + topic.slug}
              className="group flex items-center gap-4 border-b border-border py-6"
            >
              <span
                className={
                  "flex size-14 shrink-0 items-center justify-center rounded-2xl " +
                  topic.color
                }
              >
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold group-hover:text-primary">
                  {topic.name}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                  {topic.note}
                </span>
              </span>
              <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
