import { NextResponse } from "next/server";
import { friendlyDbError } from "@/lib/db-errors";
import { isValidDocumentId } from "@/lib/identity";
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
    return NextResponse.json({ error: "Solo el director puede agregar alumnos." }, { status: 403 });
  }

  const body = (await request.json()) as {
    courseId?: string;
    ci?: string;
    fullName?: string;
    phoneWhatsapp?: string;
  };

  const courseId = body.courseId?.trim();
  const ci = body.ci?.trim().toUpperCase();
  const fullName = body.fullName?.trim();
  const phoneWhatsapp = body.phoneWhatsapp?.trim() || null;

  if (!courseId || !ci || !fullName) {
    return NextResponse.json(
      { error: "Completa documento y nombre del estudiante." },
      { status: 400 }
    );
  }

  if (!isValidDocumentId(ci)) {
    return NextResponse.json(
      { error: "Documento inválido. Acepta cédula, pasaporte o ID de cualquier país." },
      { status: 400 }
    );
  }

  const { data: course } = await supabase
    .from("courses")
    .select("id")
    .eq("id", courseId)
    .single();

  if (!course) {
    return NextResponse.json({ error: "Grupo no encontrado." }, { status: 404 });
  }

  const { data: existing } = await supabase
    .from("students")
    .select("row_number")
    .eq("course_id", courseId)
    .order("row_number", { ascending: false })
    .limit(1);

  const nextRow =
    existing?.length && existing[0]?.row_number
      ? existing[0].row_number + 1
      : 1;

  const payload: Record<string, unknown> = {
    course_id: courseId,
    row_number: nextRow,
    ci,
    full_name: fullName,
  };

  if (phoneWhatsapp) {
    payload.phone_whatsapp = phoneWhatsapp;
  }

  let { data, error } = await supabase.from("students").insert(payload).select("*").single();

  if (error && phoneWhatsapp && error.message.toLowerCase().includes("phone_whatsapp")) {
    delete payload.phone_whatsapp;
    const retry = await supabase.from("students").insert(payload).select("*").single();
    data = retry.data;
    error = retry.error;
    if (!error && data) {
      return NextResponse.json({
        student: data,
        warning:
          "Alumno creado, pero falta migración WhatsApp. Ejecuta 016_consolidated_pending.sql en Supabase para guardar teléfonos.",
      });
    }
  }

  if (error || !data) {
    return NextResponse.json(
      { error: friendlyDbError(error?.message ?? "No se pudo agregar el estudiante.") },
      { status: 500 }
    );
  }

  const { data: drafts } = await supabase
    .from("reports")
    .select("id")
    .eq("course_id", courseId)
    .eq("status", "draft");

  if (drafts?.length) {
    await supabase.from("report_entries").insert(
      drafts.map((d) => ({
        report_id: d.id,
        student_id: data.id,
      }))
    );
  }

  return NextResponse.json({ student: data });
}
