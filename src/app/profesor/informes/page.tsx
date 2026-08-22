import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { InformesTable } from "@/components/profesor/InformesTable";
import { PageHeader } from "@/components/ui";

export default async function ProfesorInformesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role === "director") redirect("/director");

  const { data: reports } = await supabase
    .from("reports")
    .select("id, course_id, status, level_number, schedule_time, program_group, submitted_at, created_at, director_feedback_sent_at")
    .eq("teacher_id", user.id)
    .order("created_at", { ascending: false });

  const enviados = reports?.filter((r) => r.status === "submitted").length ?? 0;
  const borradores = reports?.filter((r) => r.status === "draft").length ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mis informes"
        description="Historial de informes de nivel — borradores y enviados."
      />

      <div className="flex flex-wrap gap-3">
        <span className="badge bg-emerald-100 text-emerald-800">{enviados} enviados</span>
        <span className="badge bg-amber-100 text-amber-800">{borradores} borradores</span>
      </div>

      <InformesTable reports={reports ?? []} />
    </div>
  );
}
