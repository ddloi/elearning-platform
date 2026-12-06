import { coursesApi } from "@/services/api/courses.api";
import { FeaturedCoursesClient } from "./featured-courses-client";

export async function FeaturedCourses() {
  const courses = await coursesApi.getFeaturedCourses().catch(() => []);
  const uniqueCourses = [
    ...new Map(courses.map((course) => [course.slug, course])).values(),
  ];
  return <FeaturedCoursesClient courses={uniqueCourses.slice(0, 4)} />;
}
