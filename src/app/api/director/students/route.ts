import { NextResponse } from "next/server";
import { friendlyDbError } from "@/lib/db-errors";
import { isValidDocumentId, normalizeDocumentId } from "@/lib/identity";
import { composeFullName, parseFullNameParts } from "@/lib/person-name";
import { renumberCourseStudents } from "@/lib/student-row-numbers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

async function upsertStudentPortalAccess(
  ci: string,
  fields: {
    full_name: string;
    first_names?: string | null;
    paternal_surname?: string | null;
    maternal_surname?: string | null;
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
      first_names: fields.first_names ?? null,
      paternal_surname: fields.paternal_surname ?? null,
      maternal_surname: fields.maternal_surname ?? null,
      phone_whatsapp: fields.phone_whatsapp ?? null,
      portal_access_enabled: fields.portal_access_enabled,
      enrollment_active: fields.portal_access_enabled,
    },
    { onConflict: "ci_normalized" }
  );
  return error;
}

function resolveNameParts(body: {
  fullName?: string;
  firstNames?: string;
  paternalSurname?: string;
  maternalSurname?: string;
}) {
  const firstNames = body.firstNames?.trim() ?? "";
  const paternalSurname = body.paternalSurname?.trim() ?? "";
  const maternalSurname = body.maternalSurname?.trim() ?? "";

  if (firstNames && paternalSurname) {
    const full_name = composeFullName({ firstNames, paternalSurname, maternalSurname });
    return {
      first_names: firstNames,
      paternal_surname: paternalSurname,
      maternal_surname: maternalSurname || null,
      full_name,
    };
  }

  const legacy = body.fullName?.trim() ?? "";
  if (!legacy) return null;

  const parsed = parseFullNameParts(legacy);
  return {
    first_names: parsed.firstNames || null,
    paternal_surname: parsed.paternalSurname || null,
    maternal_surname: parsed.maternalSurname || null,
    full_name: composeFullName(parsed) || legacy,
  };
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
    firstNames?: string;
    paternalSurname?: string;
    maternalSurname?: string;
    phoneWhatsapp?: string;
  };

  const courseId = body.courseId?.trim();
  const ci = body.ci?.trim().toUpperCase();
  const phoneWhatsapp = body.phoneWhatsapp?.trim() || null;
  const nameParts = resolveNameParts(body);

  if (!courseId || !ci || !nameParts?.full_name) {
    return NextResponse.json(
      { error: "Completa documento, nombres y apellido paterno." },
      { status: 400 }
    );
  }

  if (!nameParts.first_names || !nameParts.paternal_surname) {
    return NextResponse.json(
      { error: "Indica nombres y apellido paterno del estudiante." },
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
    full_name: nameParts.full_name,
    first_names: nameParts.first_names,
    paternal_surname: nameParts.paternal_surname,
    maternal_surname: nameParts.maternal_surname,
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

  if (
    error &&
    (error.message.toLowerCase().includes("first_names") ||
      error.message.toLowerCase().includes("paternal_surname") ||
      error.message.toLowerCase().includes("maternal_surname"))
  ) {
    const legacyPayload: Record<string, unknown> = {
      course_id: courseId,
      row_number: nextRow,
      ci,
      full_name: nameParts.full_name,
    };
    if (phoneWhatsapp) legacyPayload.phone_whatsapp = phoneWhatsapp;
    const retry = await supabase.from("students").insert(legacyPayload).select("*").single();
    data = retry.data;
    error = retry.error;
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

  let portalError = await upsertStudentPortalAccess(ci, {
    full_name: nameParts.full_name,
    first_names: nameParts.first_names,
    paternal_surname: nameParts.paternal_surname,
    maternal_surname: nameParts.maternal_surname,
    phone_whatsapp: phoneWhatsapp,
    portal_access_enabled: true,
  });
  if (portalError) {
    portalError = await upsertStudentPortalAccess(ci, {
      full_name: nameParts.full_name,
      phone_whatsapp: phoneWhatsapp,
      portal_access_enabled: true,
    });
  }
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
    firstNames?: string;
    paternalSurname?: string;
    maternalSurname?: string;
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
      .select("id, ci, full_name, first_names, paternal_surname, maternal_surname, phone_whatsapp")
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
        first_names: studentRow.first_names,
        paternal_surname: studentRow.paternal_surname,
        maternal_surname: studentRow.maternal_surname,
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
      .select("ci, full_name, first_names, paternal_surname, maternal_surname, phone_whatsapp")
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
      first_names: studentRow.first_names,
      paternal_surname: studentRow.paternal_surname,
      maternal_surname: studentRow.maternal_surname,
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
  const phoneWhatsapp =
    body.phoneWhatsapp === undefined
      ? undefined
      : body.phoneWhatsapp?.trim() || null;
  const nameParts = resolveNameParts(body);

  if (!ci || !nameParts?.full_name) {
    return NextResponse.json(
      { error: "Completa documento, nombres y apellido paterno." },
      { status: 400 }
    );
  }

  if (!nameParts.first_names || !nameParts.paternal_surname) {
    return NextResponse.json(
      { error: "Indica nombres y apellido paterno del estudiante." },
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
    full_name: nameParts.full_name,
    first_names: nameParts.first_names,
    paternal_surname: nameParts.paternal_surname,
    maternal_surname: nameParts.maternal_surname,
  };
  if (phoneWhatsapp !== undefined) {
    payload.phone_whatsapp = phoneWhatsapp;
  }

  let { data, error } = await supabase
    .from("students")
    .update(payload)
    .eq("id", studentId)
    .select("*")
    .single();

  if (
    error &&
    (error.message.toLowerCase().includes("first_names") ||
      error.message.toLowerCase().includes("paternal_surname") ||
      error.message.toLowerCase().includes("maternal_surname"))
  ) {
    const legacyPayload: Record<string, unknown> = {
      ci,
      full_name: nameParts.full_name,
    };
    if (phoneWhatsapp !== undefined) legacyPayload.phone_whatsapp = phoneWhatsapp;
    const retry = await supabase
      .from("students")
      .update(legacyPayload)
      .eq("id", studentId)
      .select("*")
      .single();
    data = retry.data;
    error = retry.error;
  }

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
    full_name: nameParts.full_name,
    first_names: nameParts.first_names,
    paternal_surname: nameParts.paternal_surname,
    maternal_surname: nameParts.maternal_surname,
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
