export type UserRole = "director" | "teacher";
export type ReportStatus = "draft" | "submitted";
export type StudentResult = "aprobado" | "en_riesgo" | "reprobado";

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  phone_whatsapp?: string | null;
}

export interface Level {
  level_number: number;
  book_name: string;
  units_range: string;
  cefr_level: string;
  passing_threshold: number;
}

export interface Course {
  id: string;
  level_number: number;
  program_group: string;
  schedule_time: string;
  teacher_id: string;
  academic_period: string;
  is_active: boolean;
}

export interface Student {
  id: string;
  course_id: string;
  row_number: number;
  ci: string | null;
  full_name: string;
  first_names?: string | null;
  paternal_surname?: string | null;
  maternal_surname?: string | null;
  phone_whatsapp?: string | null;
}

export interface Report {
  id: string;
  course_id: string;
  teacher_id: string;
  status: ReportStatus;
  level_number: number;
  program_group: string;
  schedule_time: string;
  oral_test_date: string | null;
  written_test_date: string | null;
  general_observations: string | null;
  submitted_at: string | null;
  created_at: string;
  scan_storage_path?: string | null;
  scan_original_name?: string | null;
  scan_uploaded_at?: string | null;
  scan_uploaded_by?: string | null;
  director_feedback?: string | null;
  director_feedback_sent_at?: string | null;
  director_feedback_by?: string | null;
}

export interface ReportEntry {
  id?: string;
  report_id: string;
  student_id: string;
  attendance_01: boolean;
  attendance_02: boolean;
  attendance_03: boolean;
  attendance_04: boolean;
  attendance_05: boolean;
  attendance_06: boolean;
  attendance_07: boolean;
  attendance_08: boolean;
  attendance_09: boolean;
  attendance_10: boolean;
  attendance_11: boolean;
  attendance_12: boolean;
  class_perf_1: number | null;
  class_perf_2: number | null;
  class_perf_3: number | null;
  class_performance_score: number | null;
  final_oral_grade: number | null;
  final_written_grade: number | null;
  level_score_percent: number | null;
  result_status: StudentResult | null;
  observations: string | null;
}

export const ATTENDANCE_FIELDS = [
  "attendance_01",
  "attendance_02",
  "attendance_03",
  "attendance_04",
  "attendance_05",
  "attendance_06",
  "attendance_07",
  "attendance_08",
  "attendance_09",
  "attendance_10",
  "attendance_11",
  "attendance_12",
] as const;

export function countAttendance(entry: Pick<ReportEntry, (typeof ATTENDANCE_FIELDS)[number]>): number {
  return ATTENDANCE_FIELDS.filter((f) => entry[f]).length;
}

export function resultLabel(status: StudentResult | null): string {
  switch (status) {
    case "aprobado":
      return "Aprobado";
    case "en_riesgo":
      return "En riesgo";
    case "reprobado":
      return "Reprobado";
    default:
      return "—";
  }
}

export function resultColor(status: StudentResult | null): string {
  switch (status) {
    case "aprobado":
      return "bg-green-100 text-green-800";
    case "en_riesgo":
      return "bg-yellow-100 text-yellow-800";
    case "reprobado":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-600";
  }
}
