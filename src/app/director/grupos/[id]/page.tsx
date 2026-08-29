import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeDocumentId } from "@/lib/identity";
import { programGroupLabel } from "@/lib/program-groups";
import GrupoDetalle from "@/components/GrupoDetalle";

export default async function GrupoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login/director");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "director") redirect("/profesor");

  const { data: course } = await supabase
    .from("courses")
    .select("*, levels(book_name, units_range)")
    .eq("id", id)
    .single();

  if (!course) notFound();

  const [
    { data: teacherProfile },
    { data: students },
    { data: teachers },
    { data: levels },
    { data: allCourses },
  ] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", course.teacher_id).single(),
    supabase.from("students").select("*").eq("course_id", id).order("row_number"),
    supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "teacher")
      .eq("is_active", true)
      .order("full_name"),
    supabase.from("levels").select("level_number, book_name").order("level_number"),
    supabase
      .from("courses")
      .select("id, level_number, schedule_time, program_group, is_active")
      .neq("id", id)
      .order("level_number"),
  ]);

  const admin = createAdminClient();
  const normalizedCis = (students ?? [])
    .map((s) => (s.ci ? normalizeDocumentId(s.ci) : ""))
    .filter(Boolean);

  const portalAccessByCi: Record<string, boolean> = {};
  if (normalizedCis.length) {
    const { data: portals } = await admin
      .from("student_portal")
      .select("ci_normalized, portal_access_enabled")
      .in("ci_normalized", normalizedCis);

    for (const s of students ?? []) {
      if (!s.ci) continue;
      const norm = normalizeDocumentId(s.ci);
      const row = portals?.find((p) => p.ci_normalized === norm);
      portalAccessByCi[s.ci.toUpperCase()] = row?.portal_access_enabled !== false;
    }
  }

  const otherCourses = (allCourses ?? []).map((c) => ({
    id: c.id,
    label: `${programGroupLabel(c.program_group)} · Nivel ${String(c.level_number).padStart(2, "0")} · ${c.schedule_time}${c.is_active ? "" : " (archivado)"}`,
  }));

  const teacherName = teacherProfile?.full_name ?? "—";
  const levelInfo = course.levels as { book_name: string; units_range: string } | null;
  const bookName = levelInfo?.book_name ?? "—";
  const unitsRange = levelInfo?.units_range ?? "";

  return (
    <GrupoDetalle
      course={{
        id: course.id,
        teacher_id: course.teacher_id,
        level_number: course.level_number,
        schedule_time: course.schedule_time,
        program_group: course.program_group,
        is_active: course.is_active,
        academic_period: course.academic_period,
      }}
      students={students ?? []}
      teacherName={teacherName}
      bookName={bookName}
      unitsRange={unitsRange}
      teachers={teachers ?? []}
      levels={levels ?? []}
      otherCourses={otherCourses}
      portalAccessByCi={portalAccessByCi}
    />
  );
}
