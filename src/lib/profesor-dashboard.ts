import { createClient } from "@/lib/supabase/server";
import { getTeacherActiveCourses } from "@/lib/queries";

export async function getProfesorPanelData(userId: string) {
  const supabase = await createClient();
  const courses = await getTeacherActiveCourses(supabase, userId);
  const courseIds = courses.map((c) => c.id);

  const [{ data: reports }, { data: students }] = await Promise.all([
    supabase
      .from("reports")
      .select(
        "id, course_id, status, level_number, schedule_time, program_group, submitted_at, created_at, director_feedback_sent_at"
      )
      .eq("teacher_id", userId)
      .order("created_at", { ascending: false }),
    courseIds.length
      ? supabase
          .from("students")
          .select("id, course_id, row_number, ci, full_name")
          .in("course_id", courseIds)
          .order("row_number")
      : Promise.resolve({
          data: [] as {
            id: string;
            course_id: string;
            row_number: number;
            ci: string | null;
            full_name: string;
          }[],
        }),
  ]);

  const groups = courses.map((course) => ({
    courseId: course.id,
    program_group: course.program_group,
    level_number: course.level_number,
    schedule_time: course.schedule_time,
    book_name: (course.levels as { book_name: string } | null)?.book_name ?? "—",
    students: (students ?? []).filter((s) => s.course_id === course.id),
  }));

  return {
    courses: courses.map((c) => ({
      ...c,
      levels: c.levels as { book_name: string; cefr_level: string | null } | null,
    })),
    reports: reports ?? [],
    groups,
  };
}
