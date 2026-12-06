import Link from "next/link";
import { ArrowUpRight, GraduationCap } from "lucide-react";

const groups = [
  {
    title: "Cùng khám phá",
    links: [
      { href: "/courses", label: "Tất cả khóa học" },
      { href: "/courses?category=web-development", label: "Lập trình web" },
      { href: "/courses?category=ui-ux-design", label: "Thiết kế UI/UX" },
      { href: "/courses?category=data-science-ai", label: "Dữ liệu & AI" },
    ],
  },
  {
    title: "Góc của bạn",
    links: [
      { href: "/my-courses", label: "Khóa học của tôi" },
      { href: "/certificates", label: "Chứng chỉ" },
      { href: "/profile", label: "Tài khoản" },
      { href: "/login", label: "Đăng nhập" },
    ],
  },
  {
    title: "Về EduFlow",
    links: [
      { href: "/about", label: "Câu chuyện của chúng tôi" },
      { href: "/#faq", label: "Câu hỏi thường gặp" },
      { href: "/contact", label: "Hỗ trợ học tập" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-xl font-extrabold"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <GraduationCap className="size-6" />
              </span>
              EduFlow<span className="text-primary">.</span>
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-7 text-muted-foreground">
              Một không gian cho sự tò mò.
              <br />
              Một hành trình học theo cách của bạn.
            </p>
            <Link
              href="/courses"
              className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary"
            >
              Học điều mới hôm nay <ArrowUpRight className="size-4" />
            </Link>
          </div>
          {groups.map((group) => (
            <div key={group.title}>
              <h2 className="mb-4 font-bold">{group.title}</h2>
              <ul className="space-y-1">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-10 items-center text-sm text-muted-foreground transition-colors hover:text-primary"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} EduFlow. Cùng học, cùng tiến bộ.</p>
          <p>Được xây dựng bởi Đặng Đại Lợi.</p>
        </div>
      </div>
    </footer>
  );
}
