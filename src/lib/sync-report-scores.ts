import type { SupabaseClient } from "@supabase/supabase-js";
import {
  academicTrackForLevel,
  certificationDisplayLevel,
} from "@/lib/advanced-levels";
import { normalizeDocumentId } from "@/lib/identity";

/**
 * Tras enviar un informe, escribe level_score_percent en student_level_scores
 * para que el récord académico (director y estudiante) refleje la nota.
 */
export async function syncSubmittedReportToAcademicRecords(
  admin: SupabaseClient,
  reportId: string
): Promise<{ synced: number }> {
  const { data: report } = await admin
    .from("reports")
    .select("id, status, level_number, program_group")
    .eq("id", reportId)
    .maybeSingle();

  if (!report || report.status !== "submitted") {
    return { synced: 0 };
  }

  const track = academicTrackForLevel(report.level_number, report.program_group);
  const displayLevel = certificationDisplayLevel(report.level_number);

  const { data: entries } = await admin
    .from("report_entries")
    .select("student_id, level_score_percent, students ( ci, full_name )")
    .eq("report_id", reportId);

  let synced = 0;

  for (const entry of entries ?? []) {
    if (entry.level_score_percent == null) continue;

    const studentRaw = entry.students;
    const student = (Array.isArray(studentRaw) ? studentRaw[0] : studentRaw) as {
      ci: string | null;
      full_name: string;
    } | null;

    const ci = normalizeDocumentId(student?.ci ?? "");
    if (!ci) continue;

    const score = Math.max(0, Math.min(100, Number(entry.level_score_percent)));

    const { error } = await admin.from("student_level_scores").upsert(
      {
        ci_normalized: ci,
        track,
        display_level: displayLevel,
        level_number: report.level_number,
        score_percent: score,
      },
      { onConflict: "ci_normalized,track,display_level" }
    );

    if (error) continue;

    if (track === "avanzado") {
      await admin.from("student_portal").upsert(
        {
          ci_normalized: ci,
          full_name: student?.full_name ?? ci,
          enrolled_avanzado: true,
        },
        { onConflict: "ci_normalized" }
      );
    }

    synced += 1;
  }

  return { synced };
}
