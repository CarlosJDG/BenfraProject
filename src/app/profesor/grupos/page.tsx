import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTeacherActiveCourses } from "@/lib/queries";
import { GrupoCards } from "@/components/profesor/GrupoCards";
import { PageHeader } from "@/components/ui";

export default async function ProfesorGruposPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role, is_active").eq("id", user.id).single();
  if (profile?.role === "director") redirect("/director");

  const courses = await getTeacherActiveCourses(supabase, user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mis grupos"
        description="Cada grupo = programa + nivel + horario. Los alumnos los registra el director."
      />
      <GrupoCards courses={courses} />
    </div>
  );
}
