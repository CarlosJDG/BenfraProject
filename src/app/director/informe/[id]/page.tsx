import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DirectorInformeHub } from "@/components/director/DirectorInformeHub";
import { getReportStudentSummary } from "@/lib/report-student-summary";
import { getProfileAuthEmail } from "@/lib/auth-emails";
import { getT } from "@/lib/i18n/get-t";
import { createClient } from "@/lib/supabase/server";

export default async function DirectorInformePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ desde?: string }>;
}) {
  const { id } = await params;
  const { desde } = await searchParams;
  const t = await getT();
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

  const { data: report } = await supabase
    .from("reports")
    .select(
      "id, course_id, teacher_id, status, level_number, schedule_time, program_group, director_feedback, director_feedback_sent_at, scan_original_name, scan_uploaded_at"
    )
    .eq("id", id)
    .single();

  if (!report) redirect("/director");

  const [{ data: teacher }, { data: course }, studentSummary] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, phone_whatsapp")
      .eq("id", report.teacher_id)
      .single(),
    supabase
      .from("courses")
      .select("*, levels(book_name)")
      .eq("id", report.course_id)
      .single(),
    getReportStudentSummary(supabase, id),
  ]);

  const bookName = (course?.levels as { book_name: string } | null)?.book_name ?? "—";
  const teacherEmail = await getProfileAuthEmail(report.teacher_id);

  const backHref =
    desde === "profesor" && report.teacher_id
      ? `/director/profesores/${report.teacher_id}`
      : "/director";

  return (
    <Suspense fallback={<p className="p-6 text-slate-500">{t("sweep.loadingReport")}</p>}>
      <DirectorInformeHub
        reportId={report.id}
        courseId={report.course_id}
        teacherId={report.teacher_id}
        teacherName={teacher?.full_name ?? "—"}
        teacherPhone={teacher?.phone_whatsapp ?? null}
        teacherEmail={teacherEmail}
        programGroup={report.program_group}
        levelNumber={report.level_number}
        scheduleTime={report.schedule_time}
        bookName={bookName}
        status={report.status}
        feedback={report.director_feedback ?? ""}
        feedbackSentAt={report.director_feedback_sent_at}
        scanName={report.scan_original_name}
        scanUploadedAt={report.scan_uploaded_at}
        studentSummary={studentSummary ?? { rows: [], counts: { aprobado: 0, en_riesgo: 0, reprobado: 0, sin_calificar: 0 } }}
        backHref={backHref}
      />
    </Suspense>
  );
}
