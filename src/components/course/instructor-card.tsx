import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface InstructorCardProps {
  instructor: {
    id: number;
    name: string;
    avatar?: string | null;
    title?: string;
    bio?: string;
    stats: {
      rating: number;
      reviews: number;
      students: number;
      courses: number;
    };
  };
}

export function InstructorCard({ instructor }: InstructorCardProps) {
  const bio = instructor.bio
    ?.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ");
  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold tracking-tight">
        Người đồng hành cùng bạn
      </h2>
      <div className="flex flex-col gap-5 rounded-2xl border border-border bg-muted/30 p-6 sm:flex-row sm:gap-7 sm:p-8">
        <Avatar className="size-20 shrink-0">
          {instructor.avatar && <AvatarImage src={instructor.avatar} alt="" />}
          <AvatarFallback className="bg-[var(--surface-lilac)] text-2xl font-bold text-[var(--ink-lilac)]">
            {instructor.name.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <h3 className="text-xl font-bold">{instructor.name}</h3>
          <p className="mt-1 text-sm font-medium text-primary">
            {instructor.title || "Giảng viên khóa học"}
          </p>
          <p className="mt-4 whitespace-pre-line text-sm leading-7 text-muted-foreground">
            {bio || "Thông tin giới thiệu giảng viên đang được cập nhật."}
          </p>
        </div>
      </div>
    </div>
  );
}
