import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { programGroupLabel } from "@/lib/program-groups";
import { PageHeader } from "@/components/ui";
import {
  ConversationalSessionForm,
  ConversationalSessionsList,
} from "@/components/profesor/ConversationalSessions";

export default async function ProfesorConversacionalCoursePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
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

  const { data: course } = await supabase
    .from("courses")
    .select("id, teacher_id, level_number, schedule_time, program_group, levels(book_name)")
    .eq("id", courseId)
    .maybeSingle();

  if (!course || course.teacher_id !== user.id) notFound();

  let sessions: {
    id: string;
    session_date: string;
    topic: string;
    dynamic: string | null;
    class_number: number | null;
  }[] = [];
  let migrationMissing = false;

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("conversational_sessions")
      .select("id, session_date, topic, dynamic, class_number")
      .eq("course_id", courseId)
      .order("session_date", { ascending: false });

    if (error) migrationMissing = true;
    else sessions = data ?? [];
  } catch {
    migrationMissing = true;
  }

  const levels = course.levels as { book_name: string } | { book_name: string }[] | null;
  const bookName = (Array.isArray(levels) ? levels[0] : levels)?.book_name ?? "—";

  return (
    <div className="space-y-6">
      <div>
        <Link href="/profesor/conversacional" className="text-sm font-semibold text-[var(--primary)] hover:underline">
          ← Todos los grupos
        </Link>
        <PageHeader
          title="Clases conversacionales"
          description={`${programGroupLabel(course.program_group)} · Nivel ${String(course.level_number).padStart(2, "0")} · ${bookName} · ${course.schedule_time}`}
        />
      </div>

      {migrationMissing ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Falta ejecutar la migración <code className="font-mono">017_conversational.sql</code> en
          Supabase SQL Editor para guardar clases conversacionales.
        </div>
      ) : (
        <>
          <ConversationalSessionForm courseId={courseId} />
          <ConversationalSessionsList sessions={sessions} />
        </>
      )}
    </div>
  );
}
