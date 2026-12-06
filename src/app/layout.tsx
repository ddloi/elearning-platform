import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/providers/theme-provider";
import { QueryProvider } from "@/providers/query-provider";
import { AuthProvider } from "@/providers/auth-provider";
import { CommandPalette } from "@/components/shared/command-palette";

const inter = Inter({ subsets: ["latin", "vietnamese"], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  title: { default: "EduFlow — Học điều mới, mở lối riêng", template: "%s | EduFlow" },
  description: "Khám phá khóa học, thực hành từng bước và theo dõi hành trình học tập của bạn cùng EduFlow.",
};

/**
 * Root Layout: Wraps the Next.js application with global providers (Theme, Auth, Query).
 * Configures global Inter typography and base HTML/Body structure.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans min-h-screen flex flex-col antialiased bg-background text-foreground`}>
        <a href="#main-content" className="fixed left-4 top-4 z-[80] -translate-y-24 rounded-xl bg-foreground px-5 py-3 font-semibold text-background focus:translate-y-0">Đến nội dung chính</a>
        <ThemeProvider>
          <QueryProvider>
            <AuthProvider>
              {children}
              <CommandPalette />
            </AuthProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
