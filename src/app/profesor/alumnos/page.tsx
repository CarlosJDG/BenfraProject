import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTeacherActiveCourses } from "@/lib/queries";
import { AlumnosPorGrupo } from "@/components/profesor/AlumnosPorGrupo";
import { PageHeader } from "@/components/ui";

export default async function ProfesorAlumnosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role, is_active").eq("id", user.id).single();
  if (profile?.role === "director") redirect("/director");

  const courses = await getTeacherActiveCourses(supabase, user.id);
  const courseIds = courses.map((c) => c.id);

  const { data: students } = courseIds.length
    ? await supabase
        .from("students")
        .select("id, course_id, row_number, ci, full_name")
        .in("course_id", courseIds)
        .order("row_number")
    : { data: [] };

  const groups = courses.map((course) => ({
    courseId: course.id,
    program_group: course.program_group,
    level_number: course.level_number,
    schedule_time: course.schedule_time,
    book_name: (course.levels as { book_name: string } | null)?.book_name ?? "—",
    students: (students ?? []).filter((s) => s.course_id === course.id),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mis alumnos"
        description="Lista por grupo (programa + nivel + horario). Solo lectura: el director mantiene esta base; tú calificas en el informe."
      />
      <AlumnosPorGrupo groups={groups} />
    </div>
  );
}
