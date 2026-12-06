import { InstructorSidebar } from '@/components/layout/instructor-sidebar';
import { DashboardHeader } from '@/components/layout/dashboard-header';
import { InstructorGuard } from '@/components/auth/instructor-guard';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <InstructorGuard>
      <div className="flex min-h-screen bg-muted/35">
        <aside aria-label="Điều hướng chính" className="fixed inset-y-0 z-40 hidden w-64 lg:block print:hidden"><InstructorSidebar /></aside>
        <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-64 print:pl-0">
          <DashboardHeader />
          <main id="main-content" tabIndex={-1} className="flex-1 p-4 outline-none sm:p-6 lg:p-8 print:p-0">
            <div className="mx-auto w-full max-w-7xl">{children}</div>
          </main>
        </div>
      </div>
    </InstructorGuard>
  );
}
