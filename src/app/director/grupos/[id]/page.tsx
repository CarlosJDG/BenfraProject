import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import GrupoDetalle from "@/components/GrupoDetalle";

export default async function GrupoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "director") redirect("/profesor");

  const { data: course } = await supabase
    .from("courses")
    .select("*, levels(book_name)")
    .eq("id", id)
    .single();

  if (!course) notFound();

  const { data: teacherProfile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", course.teacher_id)
    .single();

  const { data: students } = await supabase
    .from("students")
    .select("*")
    .eq("course_id", id)
    .order("row_number");

  const teacherName = teacherProfile?.full_name ?? "—";
  const bookName = (course.levels as { book_name: string } | null)?.book_name ?? "—";

  return (
    <GrupoDetalle
      course={{
        id: course.id,
        level_number: course.level_number,
        schedule_time: course.schedule_time,
        program_group: course.program_group,
        is_active: course.is_active,
        academic_period: course.academic_period,
      }}
      students={students ?? []}
      teacherName={teacherName}
      bookName={bookName}
    />
  );
}
