import type { SupabaseClient } from "@supabase/supabase-js";
import type { Report, ReportEntry, Student } from "@/lib/types";

export type ReportPrintData = {
  report: Report;
  teacherName: string;
  bookName: string;
  passingThreshold: number;
  students: Student[];
  entries: Record<string, ReportEntry>;
};

export async function getReportPrintData(
  supabase: SupabaseClient,
  reportId: string
): Promise<ReportPrintData | null> {
  const { data: report } = await supabase
    .from("reports")
    .select("*")
    .eq("id", reportId)
    .single();

  if (!report) return null;

  const [{ data: teacher }, { data: course }, { data: studentList }, { data: entryList }] =
    await Promise.all([
      supabase.from("profiles").select("full_name").eq("id", report.teacher_id).single(),
      supabase
        .from("courses")
        .select("*, levels(book_name, passing_threshold)")
        .eq("id", report.course_id)
        .single(),
      supabase
        .from("students")
        .select("*")
        .eq("course_id", report.course_id)
        .order("row_number"),
      supabase.from("report_entries").select("*").eq("report_id", reportId),
    ]);

  const entries: Record<string, ReportEntry> = {};
  entryList?.forEach((entry) => {
    entries[entry.student_id] = entry as ReportEntry;
  });

  const level = course?.levels as { book_name: string; passing_threshold: number } | null;

  return {
    report: report as Report,
    teacherName: teacher?.full_name ?? "—",
    bookName: level?.book_name ?? "—",
    passingThreshold: level?.passing_threshold ?? 70,
    students: studentList ?? [],
    entries,
  };
}

export async function getBlankTemplatePrintData(
  supabase: SupabaseClient,
  courseId: string
): Promise<ReportPrintData | null> {
  const { data: course } = await supabase
    .from("courses")
    .select("*, levels(book_name, passing_threshold)")
    .eq("id", courseId)
    .single();

  if (!course) return null;

  const [{ data: teacher }, { data: studentList }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", course.teacher_id).single(),
    supabase
      .from("students")
      .select("*")
      .eq("course_id", courseId)
      .order("row_number"),
  ]);

  const level = course.levels as { book_name: string; passing_threshold: number } | null;

  const report: Report = {
    id: "blank-template",
    course_id: courseId,
    teacher_id: course.teacher_id,
    status: "draft",
    level_number: course.level_number,
    program_group: course.program_group,
    schedule_time: course.schedule_time,
    oral_test_date: null,
    written_test_date: null,
    general_observations: null,
    submitted_at: null,
    created_at: new Date().toISOString(),
  };

  return {
    report,
    teacherName: teacher?.full_name ?? "—",
    bookName: level?.book_name ?? "—",
    passingThreshold: level?.passing_threshold ?? 70,
    students: studentList ?? [],
    entries: {},
  };
}
