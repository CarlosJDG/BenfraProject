import { NextResponse } from "next/server";
import { friendlyDbError } from "@/lib/db-errors";
import { isValidDocumentId, normalizeDocumentId } from "@/lib/identity";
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

  const normalized = normalizeDocumentId(ci);
  await supabase.from("student_portal").upsert(
    {
      ci_normalized: normalized,
      full_name: fullName,
      phone_whatsapp: phoneWhatsapp,
      portal_access_enabled: true,
    },
    { onConflict: "ci_normalized" }
  );

  return NextResponse.json({ student: data });
}

export async function PATCH(request: Request) {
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
    return NextResponse.json({ error: "Solo el director puede editar alumnos." }, { status: 403 });
  }

  const body = (await request.json()) as {
    studentId?: string;
    ci?: string;
    fullName?: string;
    phoneWhatsapp?: string | null;
    portalAccessEnabled?: boolean;
  };

  const studentId = body.studentId?.trim();

  if (!studentId) {
    return NextResponse.json({ error: "Falta el estudiante." }, { status: 400 });
  }

  if (typeof body.portalAccessEnabled === "boolean") {
    const { data: studentRow } = await supabase
      .from("students")
      .select("ci, full_name, phone_whatsapp")
      .eq("id", studentId)
      .single();

    if (!studentRow?.ci) {
      return NextResponse.json(
        { error: "El estudiante debe tener documento registrado." },
        { status: 400 }
      );
    }

    const normalized = normalizeDocumentId(studentRow.ci);
    await supabase.from("student_portal").upsert(
      {
        ci_normalized: normalized,
        full_name: studentRow.full_name,
        phone_whatsapp: studentRow.phone_whatsapp,
        portal_access_enabled: body.portalAccessEnabled,
      },
      { onConflict: "ci_normalized" }
    );

    return NextResponse.json({ portalAccessEnabled: body.portalAccessEnabled });
  }

  const ci = body.ci?.trim().toUpperCase();
  const fullName = body.fullName?.trim();
  const phoneWhatsapp =
    body.phoneWhatsapp === undefined
      ? undefined
      : body.phoneWhatsapp?.trim() || null;

  if (!ci || !fullName) {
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

  const payload: Record<string, unknown> = {
    ci,
    full_name: fullName,
  };
  if (phoneWhatsapp !== undefined) {
    payload.phone_whatsapp = phoneWhatsapp;
  }

  const { data, error } = await supabase
    .from("students")
    .update(payload)
    .eq("id", studentId)
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: friendlyDbError(error?.message ?? "No se pudo actualizar el estudiante.") },
      { status: 500 }
    );
  }

  const normalized = normalizeDocumentId(ci);
  await supabase.from("student_portal").upsert(
    {
      ci_normalized: normalized,
      full_name: fullName,
      phone_whatsapp: phoneWhatsapp ?? data.phone_whatsapp,
    },
    { onConflict: "ci_normalized" }
  );

  return NextResponse.json({ student: data });
}

/** Tras borrar, renumerar alumnos del grupo 1..n */
export async function DELETE(request: Request) {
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
    return NextResponse.json({ error: "Solo el director puede eliminar alumnos." }, { status: 403 });
  }

  const body = (await request.json()) as { studentId?: string; courseId?: string };
  const studentId = body.studentId?.trim();
  const courseId = body.courseId?.trim();

  if (!studentId || !courseId) {
    return NextResponse.json({ error: "Falta estudiante o grupo." }, { status: 400 });
  }

  const { error: delError } = await supabase.from("students").delete().eq("id", studentId);
  if (delError) {
    return NextResponse.json(
      { error: friendlyDbError(delError.message) },
      { status: 500 }
    );
  }

  const { data: remaining } = await supabase
    .from("students")
    .select("id, row_number")
    .eq("course_id", courseId)
    .order("row_number", { ascending: true });

  // Renumera en dos pasos para respetar unique (course_id, row_number)
  if (remaining?.length) {
    for (let i = 0; i < remaining.length; i++) {
      await supabase
        .from("students")
        .update({ row_number: 1000 + i })
        .eq("id", remaining[i].id);
    }
    for (let i = 0; i < remaining.length; i++) {
      await supabase
        .from("students")
        .update({ row_number: i + 1 })
        .eq("id", remaining[i].id);
    }
  }

  const { data: students } = await supabase
    .from("students")
    .select("*")
    .eq("course_id", courseId)
    .order("row_number", { ascending: true });

  return NextResponse.json({ students: students ?? [] });
}
