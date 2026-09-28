import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  generateStudentResultPdf,
  pdfResponse,
  studentResultPdfFilename,
} from "@/lib/generate-student-result-pdf";
import { formatReportStudentName, composeFullName } from "@/lib/person-name";
import { getStudentSession, normalizeCi } from "@/lib/student-session";
import { assertStudentPortalAccess, findStudentsByCi } from "@/lib/student-portal";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ reportId: string }> }
) {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { reportId } = await params;

  try {
    const supabase = createAdminClient();
    const access = await assertStudentPortalAccess(supabase, session.ci);
    if (!access.allowed) {
      return NextResponse.json({ error: access.message }, { status: 403 });
    }
    const matches = await findStudentsByCi(supabase, session.ci);
    const studentIds = matches.map((s) => s.id);
    if (!studentIds.length) {
      return NextResponse.json({ error: "Estudiante no encontrado" }, { status: 404 });
    }

    const { data: entry } = await supabase
      .from("report_entries")
      .select(
        `
        *,
        students ( full_name, first_names, paternal_surname, maternal_surname, ci ),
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
      .eq("report_id", reportId)
      .in("student_id", studentIds)
      .eq("reports.status", "submitted")
      .maybeSingle();

    if (!entry) {
      return NextResponse.json({ error: "Informe no disponible" }, { status: 404 });
    }

    const rawReport = entry.reports;
    const report = (Array.isArray(rawReport) ? rawReport[0] : rawReport) as {
      level_number: number;
      program_group: string;
      schedule_time: string;
      submitted_at: string | null;
      courses: { levels: { book_name: string } | { book_name: string }[] | null } | null;
    };
    const studentRaw = entry.students;
    const student = (Array.isArray(studentRaw) ? studentRaw[0] : studentRaw) as {
      full_name: string;
      first_names?: string | null;
      paternal_surname?: string | null;
      maternal_surname?: string | null;
      ci: string | null;
    };
    const levels = report.courses?.levels;
    const levelRow = Array.isArray(levels) ? levels[0] : levels;

    const studentName =
      composeFullName({
        firstNames: student.first_names ?? "",
        paternalSurname: student.paternal_surname ?? "",
        maternalSurname: student.maternal_surname ?? "",
      }) || formatReportStudentName(student.full_name);

    const pdfData = {
      studentName,
      ci: normalizeCi(student.ci ?? session.ci),
      programGroup: report.program_group,
      levelNumber: report.level_number,
      scheduleTime: report.schedule_time,
      bookName: levelRow?.book_name ?? "—",
      submittedAt: report.submitted_at,
      classPerformanceScore: entry.class_performance_score as number | null,
      finalOralGrade: entry.final_oral_grade as number | null,
      finalWrittenGrade: entry.final_written_grade as number | null,
      levelScorePercent: entry.level_score_percent as number | null,
      resultStatus: entry.result_status as string | null,
      observations: entry.observations as string | null,
    };

    const buffer = generateStudentResultPdf(pdfData);
    const filename = studentResultPdfFilename(pdfData);
    return pdfResponse(buffer, filename);
  } catch {
    return NextResponse.json({ error: "Servicio no disponible" }, { status: 503 });
  }
}
