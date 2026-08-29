import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { programGroupLabel } from "@/lib/program-groups";
import { ConversationalGradesForm } from "@/components/profesor/ConversationalGradesForm";

export default async function ProfesorConversacionalSesionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login/profesor");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role === "director") redirect("/director");

  let session = null;
  let students: {
    studentId: string;
    fullName: string;
    ci: string | null;
    rowNumber: number;
    fluency: number | null;
    accuracy: number | null;
    selfConfidence: number | null;
    grammar: number | null;
    pronunciation: number | null;
  }[] = [];
  let courseLabel = "";

  try {
    const admin = createAdminClient();
    const { data: sessionRow } = await admin
      .from("conversational_sessions")
      .select("*")
      .eq("id", sessionId)
      .maybeSingle();

    if (!sessionRow) notFound();

    const { data: course } = await supabase
      .from("courses")
      .select("id, teacher_id, level_number, schedule_time, program_group, levels(book_name)")
      .eq("id", sessionRow.course_id)
      .maybeSingle();

    if (!course || course.teacher_id !== user.id) notFound();

    const levels = course.levels as { book_name: string } | { book_name: string }[] | null;
    const bookName = (Array.isArray(levels) ? levels[0] : levels)?.book_name ?? "—";
    courseLabel = `${programGroupLabel(course.program_group)} · Nivel ${String(course.level_number).padStart(2, "0")} · ${bookName}`;

    const { data: studentRows } = await admin
      .from("students")
      .select("id, full_name, ci, row_number")
      .eq("course_id", course.id)
      .order("row_number");

    const { data: grades } = await admin
      .from("conversational_performance")
      .select("*")
      .eq("session_id", sessionId);

    const gradeMap = new Map((grades ?? []).map((g) => [g.student_id as string, g]));

    students = (studentRows ?? []).map((s) => {
      const g = gradeMap.get(s.id);
      return {
        studentId: s.id,
        fullName: s.full_name as string,
        ci: (s.ci as string | null) ?? null,
        rowNumber: s.row_number as number,
        fluency: (g?.fluency as number | null) ?? null,
        accuracy: (g?.accuracy as number | null) ?? null,
        selfConfidence: (g?.self_confidence as number | null) ?? null,
        grammar: g?.grammar != null ? Number(g.grammar) : null,
        pronunciation: g?.pronunciation != null ? Number(g.pronunciation) : null,
      };
    });

    session = sessionRow;
  } catch {
    notFound();
  }

  if (!session) notFound();

  return (
    <ConversationalGradesForm
      session={{
        id: session.id,
        session_date: session.session_date,
        topic: session.topic,
        dynamic: session.dynamic,
        class_number: session.class_number,
        course_id: session.course_id,
      }}
      initialStudents={students}
      courseLabel={courseLabel}
    />
  );
}
