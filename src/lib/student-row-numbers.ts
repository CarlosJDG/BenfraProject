import type { SupabaseClient } from "@supabase/supabase-js";

/** Renumera alumnos del grupo en secuencia 1..n (respeta unique course_id + row_number). */
export async function renumberCourseStudents(
  supabase: SupabaseClient,
  courseId: string
): Promise<void> {
  const { data: remaining } = await supabase
    .from("students")
    .select("id")
    .eq("course_id", courseId)
    .order("row_number", { ascending: true })
    .order("full_name", { ascending: true });

  if (!remaining?.length) return;

  for (let i = 0; i < remaining.length; i++) {
    await supabase
      .from("students")
      .update({ row_number: 1000 + i })
      .eq("id", remaining[i].id);
  }

  for (let i = 0; i < remaining.length; i++) {
    await supabase.from("students").update({ row_number: i + 1 }).eq("id", remaining[i].id);
  }
}
