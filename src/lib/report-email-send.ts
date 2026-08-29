import { randomBytes } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getDirectorContact, getProfileAuthEmail } from "@/lib/auth-emails";
import {
  buildDirectorReportSubmittedEmail,
  buildFeedbackEmail,
  buildInformePdfEmail,
  buildStudentResultEmail,
} from "@/lib/email-messages";
import {
  buildReportPdfFilename,
  generateReportPdf,
} from "@/lib/generate-report-pdf";
import { getReportPrintData } from "@/lib/report-print-data";
import { programGroupLabel } from "@/lib/program-groups";
import { getReportStudentSummary } from "@/lib/report-student-summary";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAppBaseUrl } from "@/lib/whatsapp";
import { normalizeEmail, sendEmail } from "@/lib/send-email";

export type ReportEmailKind =
  | "teacher_feedback"
  | "teacher_informe_pdf"
  | "student_result"
  | "director_report_submitted";

async function loadReportContext(supabase: SupabaseClient, reportId: string) {
  const { data: report } = await supabase
    .from("reports")
    .select(
      "id, course_id, teacher_id, status, level_number, schedule_time, program_group, director_feedback, director_feedback_sent_at"
    )
    .eq("id", reportId)
    .single();

  if (!report) return null;

  const [{ data: teacher }, { data: course }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", report.teacher_id).single(),
    supabase
      .from("courses")
      .select("*, levels(book_name)")
      .eq("id", report.course_id)
      .single(),
  ]);

  return {
    report,
    teacherName: teacher?.full_name ?? "Profesor",
    teacherEmail: await getProfileAuthEmail(report.teacher_id),
    groupLabel: programGroupLabel(report.program_group),
    bookName: (course?.levels as { book_name: string } | null)?.book_name,
  };
}

async function createShareUrl(supabase: SupabaseClient, reportId: string): Promise<string | null> {
  const token = randomBytes(24).toString("hex");
  const expires = new Date();
  expires.setDate(expires.getDate() + 7);

  const { error } = await supabase
    .from("reports")
    .update({
      share_token: token,
      share_token_expires: expires.toISOString(),
    })
    .eq("id", reportId);

  if (error) return null;
  return `${getAppBaseUrl()}/api/compartir/${token}/informe.pdf`;
}

async function buildReportPdfAttachment(reportId: string) {
  const admin = createAdminClient();
  const data = await getReportPrintData(admin, reportId);
  if (!data) return null;
  const buffer = generateReportPdf(data);
  return {
    filename: buildReportPdfFilename(data, false),
    content: buffer,
  };
}

export async function sendReportEmail(opts: {
  supabase: SupabaseClient;
  reportId: string;
  kind: ReportEmailKind;
  studentId?: string;
  actorRole: "director" | "teacher";
  actorUserId: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await loadReportContext(opts.supabase, opts.reportId);
  if (!ctx) return { ok: false, error: "Informe no encontrado." };

  const { report, teacherName, teacherEmail, groupLabel, bookName } = ctx;
  const levelNumber = report.level_number;
  const scheduleTime = report.schedule_time;

  if (opts.kind === "teacher_feedback") {
    if (opts.actorRole !== "director") {
      return { ok: false, error: "Solo el director puede enviar retroalimentación." };
    }
    if (!report.director_feedback_sent_at || !report.director_feedback?.trim()) {
      return { ok: false, error: "Primero envía la retroalimentación desde el formulario." };
    }
    if (!teacherEmail) {
      return { ok: false, error: "El profesor no tiene correo registrado (cuenta de acceso)." };
    }

    const mail = buildFeedbackEmail({
      teacherName,
      groupLabel,
      levelNumber,
      scheduleTime,
      feedback: report.director_feedback,
    });

    return sendEmail({ to: teacherEmail, ...mail });
  }

  if (opts.kind === "teacher_informe_pdf") {
    if (opts.actorRole !== "director") {
      return { ok: false, error: "Solo el director puede enviar el informe al profesor." };
    }
    if (report.status !== "submitted") {
      return { ok: false, error: "El informe debe estar enviado por el profesor." };
    }
    if (!teacherEmail) {
      return { ok: false, error: "El profesor no tiene correo registrado (cuenta de acceso)." };
    }

    const downloadUrl = await createShareUrl(opts.supabase, opts.reportId);
    const attachment = await buildReportPdfAttachment(opts.reportId);
    const mail = buildInformePdfEmail({
      teacherName,
      groupLabel,
      levelNumber,
      scheduleTime,
      downloadUrl: downloadUrl ?? undefined,
    });

    return sendEmail({
      to: teacherEmail,
      ...mail,
      attachments: attachment ? [attachment] : undefined,
    });
  }

  if (opts.kind === "student_result") {
    if (opts.actorRole !== "director") {
      return { ok: false, error: "Solo el director puede notificar a estudiantes." };
    }
    if (report.status !== "submitted") {
      return { ok: false, error: "El informe debe estar enviado." };
    }

    const summary = await getReportStudentSummary(opts.supabase, opts.reportId);
    const rows = opts.studentId
      ? summary?.rows.filter((r) => r.studentId === opts.studentId) ?? []
      : summary?.rows.filter((r) => r.email) ?? [];

    if (!rows.length) {
      return {
        ok: false,
        error: opts.studentId
          ? "Este alumno no tiene correo registrado en el portal."
          : "Ningún alumno tiene correo registrado.",
      };
    }

    for (const row of rows) {
      if (!row.email) continue;
      const mail = buildStudentResultEmail({
        studentName: row.fullName,
        groupLabel,
        levelNumber,
        scheduleTime,
        bookName,
      });
      const result = await sendEmail({ to: row.email, ...mail });
      if (!result.ok) return result;
    }

    return { ok: true };
  }

  if (opts.kind === "director_report_submitted") {
    if (opts.actorRole !== "teacher") {
      return { ok: false, error: "Solo el profesor puede notificar al director." };
    }
    if (report.teacher_id !== opts.actorUserId) {
      return { ok: false, error: "No puedes enviar este informe." };
    }
    if (report.status !== "submitted") {
      return { ok: false, error: "El informe aún no está enviado." };
    }

    const director = await getDirectorContact();
    if (!director.email) {
      return { ok: false, error: "El director no tiene correo registrado (cuenta de acceso)." };
    }

    const attachment = await buildReportPdfAttachment(opts.reportId);
    const mail = buildDirectorReportSubmittedEmail({
      directorName: director.fullName.split(/\s+/)[0] ?? "Director",
      teacherName,
      groupLabel,
      levelNumber,
      scheduleTime,
    });

    return sendEmail({
      to: director.email,
      ...mail,
      attachments: attachment ? [attachment] : undefined,
    });
  }

  return { ok: false, error: "Tipo de envío no válido." };
}
