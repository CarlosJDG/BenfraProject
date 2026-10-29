import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { countStudentsByCourse } from "@/lib/queries";
import { loadRankingForPortal } from "@/lib/load-ranking";
import { DirectorPanelShell } from "@/components/panel/DirectorPanelShell";

export default async function DirectorPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login/director");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "director") redirect("/profesor");

  const firstName = profile.full_name?.split(/\s+/)[0] ?? "Director";

  const [{ data: reports }, { data: teachers }, { data: courses }, { data: entries }, rankingData] =
    await Promise.all([
      supabase
        .from("reports")
        .select(
          "id, course_id, status, level_number, schedule_time, program_group, submitted_at, created_at, teacher_id, scan_original_name"
        )
        .order("created_at", { ascending: false }),
      supabase.from("profiles").select("id, full_name").eq("role", "teacher"),
      supabase
        .from("courses")
        .select("id, level_number, schedule_time, program_group, is_active, teacher_id, created_at")
        .order("created_at", { ascending: false }),
      supabase.from("report_entries").select("result_status"),
      loadRankingForPortal({ includeHistory: true, institutionWide: true }),
    ]);

  const teacherMap = Object.fromEntries((teachers ?? []).map((t) => [t.id, t.full_name]));
  const courseIds = (courses ?? []).map((c) => c.id);
  const studentCounts = await countStudentsByCourse(supabase, courseIds);

  const total = entries?.length ?? 0;
  const aprobados = entries?.filter((e) => e.result_status === "aprobado").length ?? 0;
  const enRiesgo = entries?.filter((e) => e.result_status === "en_riesgo").length ?? 0;
  const reprobados = entries?.filter((e) => e.result_status === "reprobado").length ?? 0;
  const enviados = reports?.filter((r) => r.status === "submitted").length ?? 0;
  const pendientes = reports?.filter((r) => r.status === "draft").length ?? 0;

  return (
    <DirectorPanelShell
      firstName={firstName}
      courses={courses ?? []}
      reports={reports ?? []}
      teacherMap={teacherMap}
      studentCounts={studentCounts}
      stats={{ enviados, pendientes, aprobados, enRiesgo, reprobados, total }}
      ranking={rankingData.ranking}
      rankingHistory={rankingData.history}
    />
  );
}
