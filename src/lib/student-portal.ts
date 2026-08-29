import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeDocumentId } from "@/lib/identity";
import { programGroupLabel } from "@/lib/program-groups";
import { resultLabel, type StudentResult } from "@/lib/types";

export type StudentPortalRecord = {
  ci_normalized: string;
  full_name: string;
  pin_hash: string | null;
  phone_whatsapp: string | null;
  email: string | null;
  enrolled_avanzado?: boolean;
  portal_access_enabled?: boolean;
};

export function isStudentPortalAccessEnabled(portal: StudentPortalRecord | null): boolean {
  return portal?.portal_access_enabled !== false;
}

export async function assertStudentPortalAccess(
  supabase: SupabaseClient,
  ci: string
): Promise<{ allowed: true } | { allowed: false; message: string }> {
  const portal = await getStudentPortal(supabase, ci);
  if (!isStudentPortalAccessEnabled(portal)) {
    return {
      allowed: false,
      message: "Tu acceso al portal está suspendido. Contacta a dirección académica.",
    };
  }
  return { allowed: true };
}

export type StudentReportItem = {
  reportId: string;
  studentId: string;
  levelNumber: number;
  programGroup: string;
  scheduleTime: string;
  bookName: string;
  submittedAt: string | null;
  levelScorePercent: number | null;
  resultStatus: StudentResult | null;
  resultLabelText: string;
  groupLabel: string;
};

export async function findStudentsByDocument(supabase: SupabaseClient, documentId: string) {
  const normalized = normalizeDocumentId(documentId);
  if (!normalized) return [];

  const { data } = await supabase
    .from("students")
    .select("id, full_name, ci, course_id, phone_whatsapp")
    .not("ci", "is", null);

  return (data ?? []).filter(
    (s) => normalizeDocumentId(s.ci ?? "") === normalized
  );
}

/** @deprecated */
export async function findStudentsByCi(supabase: SupabaseClient, ci: string) {
  return findStudentsByDocument(supabase, ci);
}

export async function getStudentPortal(
  supabase: SupabaseClient,
  ci: string
): Promise<StudentPortalRecord | null> {
  const normalized = normalizeDocumentId(ci);
  const { data } = await supabase
    .from("student_portal")
    .select("*")
    .eq("ci_normalized", normalized)
    .maybeSingle();
  return data as StudentPortalRecord | null;
}

export async function ensureStudentPortal(
  supabase: SupabaseClient,
  ci: string
): Promise<StudentPortalRecord | null> {
  const normalized = normalizeDocumentId(ci);
  const matches = await findStudentsByDocument(supabase, ci);
  if (!matches.length) return null;

  const existing = await getStudentPortal(supabase, ci);
  if (existing) return existing;

  const { data, error } = await supabase
    .from("student_portal")
    .insert({
      ci_normalized: normalized,
      full_name: matches[0].full_name,
      phone_whatsapp: matches[0].phone_whatsapp ?? null,
    })
    .select("*")
    .single();

  if (error) return null;
  return data as StudentPortalRecord;
}

export async function getStudentSubmittedReports(
  supabase: SupabaseClient,
  ci: string
): Promise<StudentReportItem[]> {
  const matches = await findStudentsByDocument(supabase, ci);
  if (!matches.length) return [];

  const studentIds = matches.map((s) => s.id);

  const { data: entries } = await supabase
    .from("report_entries")
    .select(
      `
      student_id,
      level_score_percent,
      result_status,
      reports!inner (
        id,
        status,
        level_number,
        program_group,
        schedule_time,
        submitted_at,
        courses!inner (
          levels ( book_name )
        )
      )
    `
    )
    .in("student_id", studentIds)
    .eq("reports.status", "submitted");

  if (!entries?.length) return [];

  return entries
    .map((entry) => {
      const rawReport = entry.reports;
      const report = (Array.isArray(rawReport) ? rawReport[0] : rawReport) as unknown as {
        id: string;
        status: string;
        level_number: number;
        program_group: string;
        schedule_time: string;
        submitted_at: string | null;
        courses: { levels: { book_name: string } | { book_name: string }[] | null } | { levels: { book_name: string } | { book_name: string }[] | null }[] | null;
      };
      const courseRaw = report.courses;
      const course = Array.isArray(courseRaw) ? courseRaw[0] : courseRaw;
      const levels = course?.levels;
      const levelRow = Array.isArray(levels) ? levels[0] : levels;
      const bookName = levelRow?.book_name ?? "—";
      const resultStatus = entry.result_status as StudentResult | null;
      return {
        reportId: report.id,
        studentId: entry.student_id as string,
        levelNumber: report.level_number,
        programGroup: report.program_group,
        scheduleTime: report.schedule_time,
        bookName,
        submittedAt: report.submitted_at,
        levelScorePercent: entry.level_score_percent as number | null,
        resultStatus,
        resultLabelText: resultLabel(resultStatus),
        groupLabel: programGroupLabel(report.program_group),
      };
    })
    .sort((a, b) => {
      const da = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
      const db = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
      return db - da;
    });
}
