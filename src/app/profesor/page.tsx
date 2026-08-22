import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProfesorInicioView } from "@/components/profesor/ProfesorInicioView";
import { getTeacherActiveCourses } from "@/lib/queries";
export default async function ProfesorInicioPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (profile?.role === "director") redirect("/director");

  const courses = await getTeacherActiveCourses(supabase, user.id);

  const { count: enviados } = await supabase
    .from("reports")
    .select("*", { count: "exact", head: true })
    .eq("teacher_id", user.id)
    .eq("status", "submitted");

  const { count: borradores } = await supabase
    .from("reports")
    .select("*", { count: "exact", head: true })
    .eq("teacher_id", user.id)
    .eq("status", "draft");

  const totalStudents = courses.reduce((n, c) => n + (c.student_count ?? 0), 0);

  return (
    <ProfesorInicioView
      grupos={courses.length}
      alumnos={totalStudents}
      enviados={enviados ?? 0}
      borradores={borradores ?? 0}
    />
  );
}
