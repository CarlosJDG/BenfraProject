import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeDocumentId } from "@/lib/identity";
import { createAdminClient } from "@/lib/supabase/admin";
import type { StudentResult } from "@/lib/types";
import { resultLabel } from "@/lib/types";
import { normalizeEmail } from "@/lib/send-email";

export type StudentResultRow = {
  studentId: string;
  rowNumber: number;
  fullName: string;
  phoneWhatsapp: string | null;
  email: string | null;
  levelScorePercent: number | null;
  resultStatus: StudentResult | null;
  resultLabelText: string;
};

export type ReportStudentSummary = {
  rows: StudentResultRow[];
  counts: { aprobado: number; en_riesgo: number; reprobado: number; sin_calificar: number };
};

export async function getReportStudentSummary(
  supabase: SupabaseClient,
  reportId: string
): Promise<ReportStudentSummary | null> {
  const { data: report } = await supabase
    .from("reports")
    .select("course_id")
    .eq("id", reportId)
    .single();

  if (!report) return null;

  const [{ data: students }, { data: entries }] = await Promise.all([
    supabase
      .from("students")
      .select("id, row_number, full_name, phone_whatsapp, ci")
      .eq("course_id", report.course_id)
      .order("row_number"),
    supabase
      .from("report_entries")
      .select("student_id, level_score_percent, result_status")
      .eq("report_id", reportId),
  ]);

  const normalizedCis = (students ?? [])
    .map((s) => normalizeDocumentId(s.ci ?? ""))
    .filter(Boolean);

  const emailByCi: Record<string, string | null> = {};
  if (normalizedCis.length) {
    try {
      const admin = createAdminClient();
      const { data: portals } = await admin
        .from("student_portal")
        .select("ci_normalized, email")
        .in("ci_normalized", normalizedCis);

      for (const portal of portals ?? []) {
        emailByCi[portal.ci_normalized] = normalizeEmail(portal.email);
      }
    } catch {
      /* sin service role no se pueden leer correos del portal */
    }
  }

  const entryMap = Object.fromEntries((entries ?? []).map((e) => [e.student_id, e]));

  const rows: StudentResultRow[] = (students ?? []).map((s) => {
    const entry = entryMap[s.id];
    const status = (entry?.result_status as StudentResult | null) ?? null;
    const ciKey = normalizeDocumentId(s.ci ?? "");
    return {
      studentId: s.id,
      rowNumber: s.row_number,
      fullName: s.full_name,
      phoneWhatsapp: s.phone_whatsapp ?? null,
      email: ciKey ? emailByCi[ciKey] ?? null : null,
      levelScorePercent: entry?.level_score_percent ?? null,
      resultStatus: status,
      resultLabelText: resultLabel(status),
    };
  });

  return {
    rows,
    counts: {
      aprobado: rows.filter((r) => r.resultStatus === "aprobado").length,
      en_riesgo: rows.filter((r) => r.resultStatus === "en_riesgo").length,
      reprobado: rows.filter((r) => r.resultStatus === "reprobado").length,
      sin_calificar: rows.filter((r) => !r.resultStatus).length,
    },
  };
}
