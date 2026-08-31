import { NextResponse } from "next/server";
import { friendlyDbError } from "@/lib/db-errors";
import { isValidDocumentId, normalizeDocumentId } from "@/lib/identity";
import { renumberCourseStudents } from "@/lib/student-row-numbers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

async function upsertStudentPortalAccess(
  ci: string,
  fields: {
    full_name: string;
    phone_whatsapp?: string | null;
    portal_access_enabled: boolean;
  }
) {
  const admin = createAdminClient();
  const normalized = normalizeDocumentId(ci);
  const { error } = await admin.from("student_portal").upsert(
    {
      ci_normalized: normalized,
      full_name: fields.full_name,
      phone_whatsapp: fields.phone_whatsapp ?? null,
      portal_access_enabled: fields.portal_access_enabled,
      enrollment_active: fields.portal_access_enabled,
    },
    { onConflict: "ci_normalized" }
  );
  return error;
}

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

  const portalError = await upsertStudentPortalAccess(ci, {
    full_name: fullName,
    phone_whatsapp: phoneWhatsapp,
    portal_access_enabled: true,
  });
  if (portalError) {
    return NextResponse.json(
      { error: friendlyDbError(portalError.message) },
      { status: 500 }
    );
  }

  await renumberCourseStudents(supabase, courseId);

  const { data: students } = await supabase
    .from("students")
    .select("*")
    .eq("course_id", courseId)
    .order("row_number", { ascending: true });

  const student = students?.find((s) => s.id === data.id) ?? data;

  return NextResponse.json({ student, students: students ?? [] });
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
    portalAccessBatch?: { studentId: string; portalAccessEnabled: boolean }[];
  };

  const studentId = body.studentId?.trim();

  if (body.portalAccessBatch?.length) {
    for (const item of body.portalAccessBatch) {
      if (!item.studentId || typeof item.portalAccessEnabled !== "boolean") {
        return NextResponse.json({ error: "Datos de acceso al portal inválidos." }, { status: 400 });
      }
    }

    const studentIds = body.portalAccessBatch.map((item) => item.studentId);
    const { data: studentRows, error: loadError } = await supabase
      .from("students")
      .select("id, ci, full_name, phone_whatsapp")
      .in("id", studentIds);

    if (loadError || !studentRows?.length) {
      return NextResponse.json(
        { error: friendlyDbError(loadError?.message ?? "No se encontraron estudiantes.") },
        { status: 500 }
      );
    }

    for (const item of body.portalAccessBatch) {
      const studentRow = studentRows.find((row) => row.id === item.studentId);
      if (!studentRow?.ci) {
        return NextResponse.json(
          { error: "Todos los estudiantes deben tener documento registrado." },
          { status: 400 }
        );
      }

      const portalError = await upsertStudentPortalAccess(studentRow.ci, {
        full_name: studentRow.full_name,
        phone_whatsapp: studentRow.phone_whatsapp,
        portal_access_enabled: item.portalAccessEnabled,
      });
      if (portalError) {
        return NextResponse.json(
          { error: friendlyDbError(portalError.message) },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      portalAccess: Object.fromEntries(
        body.portalAccessBatch.map((item) => {
          const row = studentRows.find((s) => s.id === item.studentId);
          return [normalizeDocumentId(row?.ci ?? ""), item.portalAccessEnabled];
        })
      ),
    });
  }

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

    const portalError = await upsertStudentPortalAccess(studentRow.ci, {
      full_name: studentRow.full_name,
      phone_whatsapp: studentRow.phone_whatsapp,
      portal_access_enabled: body.portalAccessEnabled,
    });
    if (portalError) {
      return NextResponse.json(
        { error: friendlyDbError(portalError.message) },
        { status: 500 }
      );
    }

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

  const { data: existingPortal } = await createAdminClient()
    .from("student_portal")
    .select("portal_access_enabled")
    .eq("ci_normalized", normalizeDocumentId(ci))
    .maybeSingle();

  const portalError = await upsertStudentPortalAccess(ci, {
    full_name: fullName,
    phone_whatsapp: phoneWhatsapp ?? data.phone_whatsapp,
    portal_access_enabled: existingPortal?.portal_access_enabled !== false,
  });
  if (portalError) {
    return NextResponse.json(
      { error: friendlyDbError(portalError.message) },
      { status: 500 }
    );
  }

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

  await renumberCourseStudents(supabase, courseId);

  const { data: students } = await supabase
    .from("students")
    .select("*")
    .eq("course_id", courseId)
    .order("row_number", { ascending: true });

  return NextResponse.json({ students: students ?? [] });
}
