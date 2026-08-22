import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserRole } from "@/lib/types";

export async function canManageCourseConversational(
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

export async function canManageSessionConversational(
  supabase: SupabaseClient,
  sessionId: string,
  userId: string,
  role: UserRole | undefined
): Promise<{ ok: boolean; courseId: string | null }> {
  // Conversational tables are RLS-blocked for authenticated; callers must pass admin client.
  const { data: session } = await supabase
    .from("conversational_sessions")
    .select("id, course_id")
    .eq("id", sessionId)
    .maybeSingle();

  if (!session?.course_id) return { ok: false, courseId: null };

  if (role === "director") return { ok: true, courseId: session.course_id };

  const { data: course } = await supabase
    .from("courses")
    .select("teacher_id")
    .eq("id", session.course_id)
    .maybeSingle();

  return {
    ok: course?.teacher_id === userId,
    courseId: session.course_id,
  };
}

export type ConversationalSession = {
  id: string;
  course_id: string;
  session_date: string;
  topic: string;
  dynamic: string | null;
  class_number: number | null;
  created_at: string;
};

export type PerformanceRow = {
  student_id: string;
  fluency: number | null;
  accuracy: number | null;
  self_confidence: number | null;
  grammar: number | null;
  pronunciation: number | null;
};

export type StudentGradeInput = {
  studentId: string;
  fluency: number | null;
  accuracy: number | null;
  selfConfidence: number | null;
  grammar: number | null;
  pronunciation: number | null;
};

function clampInt(value: unknown, min: number, max: number): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  const rounded = Math.round(n);
  if (rounded < min || rounded > max) return null;
  return rounded;
}

function clampDecimal(value: unknown, min: number, max: number): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  if (n < min || n > max) return null;
  return Math.round(n * 10) / 10;
}

export function normalizeGradeInput(raw: StudentGradeInput): PerformanceRow | null {
  const fluency = clampInt(raw.fluency, 1, 5);
  const accuracy = clampInt(raw.accuracy, 1, 5);
  const selfConfidence = clampInt(raw.selfConfidence, 1, 5);
  const grammar = clampDecimal(raw.grammar, 0, 5);
  const pronunciation = clampDecimal(raw.pronunciation, 0, 5);

  const hasAny =
    fluency != null ||
    accuracy != null ||
    selfConfidence != null ||
    grammar != null ||
    pronunciation != null;

  if (!hasAny) return null;

  return {
    student_id: raw.studentId,
    fluency,
    accuracy,
    self_confidence: selfConfidence,
    grammar,
    pronunciation,
  };
}
