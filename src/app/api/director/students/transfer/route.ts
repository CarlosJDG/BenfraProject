import { NextResponse } from "next/server";
import { friendlyDbError } from "@/lib/db-errors";
import { normalizeDocumentId } from "@/lib/identity";
import { renumberCourseStudents } from "@/lib/student-row-numbers";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "director") {
    return NextResponse.json({ error: "Solo el director." }, { status: 403 });
  }

  const body = (await request.json()) as {
    studentId?: string;
    targetCourseId?: string;
  };

  const studentId = body.studentId?.trim();
  const targetCourseId = body.targetCourseId?.trim();

  if (!studentId || !targetCourseId) {
    return NextResponse.json({ error: "Faltan datos." }, { status: 400 });
  }

  const { data: student } = await supabase
    .from("students")
    .select(
      "id, course_id, ci, full_name, first_names, paternal_surname, maternal_surname, phone_whatsapp"
    )
    .eq("id", studentId)
    .single();

  if (!student) {
    return NextResponse.json({ error: "Estudiante no encontrado." }, { status: 404 });
  }

  if (student.course_id === targetCourseId) {
    return NextResponse.json({ error: "Ya está en ese grupo." }, { status: 400 });
  }

  const { data: targetCourse } = await supabase
    .from("courses")
    .select("id")
    .eq("id", targetCourseId)
    .single();

  if (!targetCourse) {
    return NextResponse.json({ error: "Grupo destino no encontrado." }, { status: 404 });
  }

  const { data: existing } = await supabase
    .from("students")
    .select("row_number")
    .eq("course_id", targetCourseId)
    .order("row_number", { ascending: false })
    .limit(1);

  const nextRow =
    existing?.length && existing[0]?.row_number ? existing[0].row_number + 1 : 1;

  const { data: moved, error } = await supabase
    .from("students")
    .update({ course_id: targetCourseId, row_number: nextRow })
    .eq("id", studentId)
    .select("*")
    .single();

  if (error || !moved) {
    return NextResponse.json(
      { error: friendlyDbError(error?.message ?? "No se pudo mover el estudiante.") },
      { status: 500 }
    );
  }

  if (student.ci) {
    const normalized = normalizeDocumentId(student.ci);
    await supabase.from("student_portal").upsert(
      {
        ci_normalized: normalized,
        full_name: student.full_name,
        first_names: student.first_names,
        paternal_surname: student.paternal_surname,
        maternal_surname: student.maternal_surname,
        phone_whatsapp: student.phone_whatsapp,
      },
      { onConflict: "ci_normalized" }
    );
  }

  const sourceCourseId = student.course_id as string;
  await renumberCourseStudents(supabase, sourceCourseId);
  await renumberCourseStudents(supabase, targetCourseId);

  return NextResponse.json({ student: moved });
}
