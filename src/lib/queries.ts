import type { createClient } from "@/lib/supabase/server";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

/** Cuenta alumnos por course_id (tabla students) */
export async function countStudentsByCourse(supabase: ServerClient, courseIds: string[]) {
  if (!courseIds.length) return {} as Record<string, number>;

  const { data } = await supabase.from("students").select("course_id").in("course_id", courseIds);

  const counts: Record<string, number> = {};
  for (const row of data ?? []) {
    counts[row.course_id] = (counts[row.course_id] ?? 0) + 1;
  }
  return counts;
}

/** Grupos activos del profesor con conteo de alumnos */
export async function getTeacherActiveCourses(supabase: ServerClient, teacherId: string) {
  const { data: courses } = await supabase
    .from("courses")
    .select("*, levels(level_number, book_name, cefr_level, passing_threshold)")
    .eq("teacher_id", teacherId)
    .eq("is_active", true)
    .order("level_number");

  const list = courses ?? [];
  const counts = await countStudentsByCourse(
    supabase,
    list.map((c) => c.id)
  );

  return list.map((c) => ({
    ...c,
    student_count: counts[c.id] ?? 0,
  }));
}

/** Valida que el curso pertenezca al profesor, esté activo y tenga alumnos (lógica Julio) */
export async function validateCourseForReport(
  supabase: ServerClient,
  courseId: string,
  teacherId: string
) {
  const { data: course, error } = await supabase
    .from("courses")
    .select("id, teacher_id, is_active, level_number, schedule_time, program_group, academic_period")
    .eq("id", courseId)
    .single();

  if (error || !course) {
    return { ok: false as const, reason: "Grupo no encontrado." };
  }
  if (course.teacher_id !== teacherId) {
    return { ok: false as const, reason: "Este grupo no está asignado a tu cuenta." };
  }
  if (!course.is_active) {
    return {
      ok: false as const,
      reason: "Este grupo está inactivo. El director debe reactivarlo o asignarte otro.",
    };
  }

  const { count } = await supabase
    .from("students")
    .select("*", { count: "exact", head: true })
    .eq("course_id", courseId);

  if (!count || count === 0) {
    return {
      ok: false as const,
      reason:
        "Este grupo aún no tiene alumnos. El director debe registrarlos en Grupos y alumnos → Gestionar.",
    };
  }

  const { data: existingDraft } = await supabase
    .from("reports")
    .select("id")
    .eq("course_id", courseId)
    .eq("teacher_id", teacherId)
    .eq("status", "draft")
    .maybeSingle();

  return { ok: true as const, course, existingDraftId: existingDraft?.id ?? null, studentCount: count };
}
