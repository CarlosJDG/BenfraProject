import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfesorPanelData } from "@/lib/profesor-dashboard";
import { loadRankingForPortal } from "@/lib/load-ranking";
import { ProfesorPanelShell } from "@/components/panel/ProfesorPanelShell";

export default async function ProfesorInicioPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login/profesor");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (profile?.role === "director") redirect("/director");

  const { courses, reports, groups } = await getProfesorPanelData(user.id);
  const enviados = reports.filter((r) => r.status === "submitted").length;
  const borradores = reports.filter((r) => r.status === "draft").length;
  const totalStudents = courses.reduce((n, c) => n + (c.student_count ?? 0), 0);
  const firstName = profile?.full_name?.split(/\s+/)[0] ?? "Profesor";
  const { ranking } = await loadRankingForPortal();

  return (
    <ProfesorPanelShell
      firstName={firstName}
      courses={courses}
      reports={reports}
      groups={groups}
      enviados={enviados}
      borradores={borradores}
      totalStudents={totalStudents}
      ranking={ranking}
    />
  );
}
