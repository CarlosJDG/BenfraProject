import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserRole } from "@/lib/types";

export async function canAccessReport(
  supabase: SupabaseClient,
  reportId: string,
  userId: string,
  role: UserRole | undefined
): Promise<boolean> {
  if (role === "director") return true;

  const { data } = await supabase
    .from("reports")
    .select("teacher_id")
    .eq("id", reportId)
    .maybeSingle();

  return data?.teacher_id === userId;
}

export async function canAccessCourseTemplate(
  supabase: SupabaseClient,
  courseId: string,
  userId: string,
  role: UserRole | undefined
): Promise<boolean> {
  if (role === "director") return true;

  const { data } = await supabase
    .from("courses")
    .select("teacher_id")
    .eq("id", courseId)
    .maybeSingle();

  return data?.teacher_id === userId;
}

export async function canUploadReportScan(
  supabase: SupabaseClient,
  reportId: string,
  userId: string,
  role: UserRole | undefined
): Promise<boolean> {
  if (role === "director") return true;

  const { data } = await supabase
    .from("reports")
    .select("teacher_id, status")
    .eq("id", reportId)
    .maybeSingle();

  return data?.teacher_id === userId && data.status === "draft";
}
