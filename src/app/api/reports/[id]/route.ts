import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Elimina un borrador (director: cualquiera; profesor: solo el suyo). */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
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

  const { data: report } = await supabase
    .from("reports")
    .select("id, status, teacher_id")
    .eq("id", id)
    .maybeSingle();

  if (!report) {
    return NextResponse.json({ error: "Informe no encontrado." }, { status: 404 });
  }

  if (report.status !== "draft") {
    return NextResponse.json(
      { error: "Solo se pueden eliminar borradores." },
      { status: 400 }
    );
  }

  const isDirector = profile?.role === "director";
  const isOwnerTeacher = report.teacher_id === user.id;

  if (!isDirector && !isOwnerTeacher) {
    return NextResponse.json({ error: "No tienes permiso para eliminar este borrador." }, { status: 403 });
  }

  const { error } = await supabase.from("reports").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
