import { redirect } from "next/navigation";
import {
  EstudiantesHistoricoManager,
  type EnrollmentHistoryItem,
  type StudentHistoricRow,
} from "@/components/EstudiantesHistoricoManager";
import { BackLink } from "@/components/ui";
import { normalizeDocumentId } from "@/lib/identity";
import { programGroupLabel } from "@/lib/program-groups";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export default async function HistoricoEstudiantesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login/director");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "director") redirect("/profesor");

  const [{ data: enrollments }, { data: courses }] = await Promise.all([
    supabase
      .from("students")
      .select(
        "id, ci, full_name, phone_whatsapp, created_at, course_id, courses(id, level_number, schedule_time, program_group, academic_period, is_active)"
      )
      .not("ci", "is", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("courses")
      .select("id, level_number, schedule_time, program_group, is_active")
      .eq("is_active", true)
      .order("level_number"),
  ]);

  const admin = createAdminClient();
  const { data: portalRows } = await admin
    .from("student_portal")
    .select("ci_normalized, full_name, phone_whatsapp, enrollment_active, updated_at");

  const portalByCi = new Map(
    (portalRows ?? []).map((p) => [p.ci_normalized, p])
  );

  const byCi = new Map<string, StudentHistoricRow>();

  for (const row of enrollments ?? []) {
    if (!row.ci) continue;
    const ciNormalized = normalizeDocumentId(row.ci);
    const courseRaw = row.courses;
    const course = (Array.isArray(courseRaw) ? courseRaw[0] : courseRaw) as {
      id: string;
      level_number: number;
      schedule_time: string;
      program_group: string;
      academic_period: string;
      is_active: boolean;
    } | null;

    if (!course) continue;

    const historyItem: EnrollmentHistoryItem = {
      courseId: course.id,
      period: course.academic_period,
      programGroup: course.program_group,
      levelNumber: course.level_number,
      scheduleTime: course.schedule_time,
      courseActive: course.is_active,
      enrolledAt: row.created_at,
    };

    const portal = portalByCi.get(ciNormalized);
    const existing = byCi.get(ciNormalized);

    if (!existing) {
      byCi.set(ciNormalized, {
        ciNormalized,
        documentDisplay: row.ci.toUpperCase(),
        fullName: portal?.full_name ?? row.full_name,
        phone: portal?.phone_whatsapp ?? row.phone_whatsapp ?? null,
        enrollmentActive: portal?.enrollment_active !== false,
        currentCourseLabel: course.is_active
          ? `${programGroupLabel(course.program_group)} · Nivel ${String(course.level_number).padStart(2, "0")} · ${course.schedule_time}`
          : null,
        history: [historyItem],
        lastSeenAt: row.created_at,
      });
      continue;
    }

    existing.history.push(historyItem);
    if (!existing.lastSeenAt || row.created_at > existing.lastSeenAt) {
      existing.lastSeenAt = row.created_at;
    }
    if (course.is_active && existing.enrollmentActive) {
      existing.currentCourseLabel = `${programGroupLabel(course.program_group)} · Nivel ${String(course.level_number).padStart(2, "0")} · ${course.schedule_time}`;
    }
    if (portal?.full_name) existing.fullName = portal.full_name;
    if (portal?.phone_whatsapp) existing.phone = portal.phone_whatsapp;
    if (portal) existing.enrollmentActive = portal.enrollment_active !== false;
  }

  for (const portal of portalRows ?? []) {
    if (byCi.has(portal.ci_normalized)) continue;
    byCi.set(portal.ci_normalized, {
      ciNormalized: portal.ci_normalized,
      documentDisplay: portal.ci_normalized,
      fullName: portal.full_name,
      phone: portal.phone_whatsapp,
      enrollmentActive: portal.enrollment_active !== false,
      currentCourseLabel: null,
      history: [],
      lastSeenAt: portal.updated_at ?? null,
    });
  }

  const initialRows = [...byCi.values()].sort((a, b) =>
    a.fullName.localeCompare(b.fullName, "es")
  );

  const activeCourses = (courses ?? []).map((c) => ({
    id: c.id,
    label: `${programGroupLabel(c.program_group)} · Nivel ${String(c.level_number).padStart(2, "0")} · ${c.schedule_time}`,
  }));

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <BackLink href="/director" label="Panel" />
      <EstudiantesHistoricoManager initialRows={initialRows} activeCourses={activeCourses} />
    </div>
  );
}
