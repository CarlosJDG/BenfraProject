import { NextResponse } from "next/server";
import { friendlyDbError } from "@/lib/db-errors";
import { isValidDocumentId, normalizeDocumentId } from "@/lib/identity";
import { resolveCourseLevelNumber } from "@/lib/advanced-levels";
import { parseLevelNumber, resolveProgramGroupId } from "@/lib/import-program-group";
import { composeFullName, parseFullNameParts } from "@/lib/person-name";
import { renumberCourseStudents } from "@/lib/student-row-numbers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type ImportRow = {
  ci?: string;
  full_name?: string;
  first_names?: string;
  paternal_surname?: string;
  maternal_surname?: string;
  phone?: string;
  program_group?: string;
  level_number?: string | number;
  schedule_time?: string;
  course_id?: string;
};

async function upsertStudentPortal(
  ci: string,
  fields: {
    full_name: string;
    first_names?: string | null;
    paternal_surname?: string | null;
    maternal_surname?: string | null;
    phone: string | null;
  }
) {
  const admin = createAdminClient();
  return admin.from("student_portal").upsert(
    {
      ci_normalized: normalizeDocumentId(ci),
      full_name: fields.full_name,
      first_names: fields.first_names ?? null,
      paternal_surname: fields.paternal_surname ?? null,
      maternal_surname: fields.maternal_surname ?? null,
      phone_whatsapp: fields.phone,
      portal_access_enabled: true,
      enrollment_active: true,
    },
    { onConflict: "ci_normalized" }
  );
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
    return NextResponse.json({ error: "Solo el director puede importar alumnos." }, { status: 403 });
  }

  let body: { rows?: ImportRow[]; defaultCourseId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const rows = body.rows ?? [];
  const defaultCourseId = body.defaultCourseId?.trim();
  if (!rows.length) {
    return NextResponse.json({ error: "La lista está vacía." }, { status: 400 });
  }

  if (rows.length > 500) {
    return NextResponse.json({ error: "Máximo 500 estudiantes por archivo." }, { status: 400 });
  }

  const { data: courses } = await supabase
    .from("courses")
    .select("id, program_group, level_number, schedule_time, is_active");

  const courseById = new Map((courses ?? []).map((c) => [c.id, c]));
  const courseByKey = new Map(
    (courses ?? []).map((c) => [
      `${c.program_group}|${c.level_number}|${c.schedule_time.trim().toLowerCase()}`,
      c,
    ])
  );

  const touchedCourses = new Set<string>();
  let created = 0;
  const errors: { row: number; message: string }[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const ci = row.ci?.trim().toUpperCase();
    const phone = row.phone?.trim() || null;

    const firstNames = row.first_names?.trim() ?? "";
    const paternalSurname = row.paternal_surname?.trim() ?? "";
    const maternalSurname = row.maternal_surname?.trim() ?? "";
    let fullName = "";
    let first_names: string | null = null;
    let paternal_surname: string | null = null;
    let maternal_surname: string | null = null;

    if (firstNames && paternalSurname) {
      first_names = firstNames;
      paternal_surname = paternalSurname;
      maternal_surname = maternalSurname || null;
      fullName = composeFullName({ firstNames, paternalSurname, maternalSurname });
    } else if (row.full_name?.trim()) {
      const parsed = parseFullNameParts(row.full_name);
      first_names = parsed.firstNames || null;
      paternal_surname = parsed.paternalSurname || null;
      maternal_surname = parsed.maternalSurname || null;
      fullName = composeFullName(parsed) || row.full_name.trim();
    }

    if (!ci || !fullName) {
      errors.push({
        row: i + 2,
        message: "Faltan documento o nombres (nombres + apellido paterno, o nombre completo).",
      });
      continue;
    }

    if (!isValidDocumentId(ci)) {
      errors.push({ row: i + 2, message: `Documento inválido: ${ci}` });
      continue;
    }

    let courseId = row.course_id?.trim() || defaultCourseId;
    if (courseId && !courseById.has(courseId)) {
      errors.push({ row: i + 2, message: "Grupo (course_id) no encontrado." });
      continue;
    }

    if (!courseId) {
      const program = resolveProgramGroupId(String(row.program_group ?? ""));
      const rawLevel =
        typeof row.level_number === "number"
          ? row.level_number
          : parseLevelNumber(String(row.level_number ?? ""));
      const schedule = row.schedule_time?.trim();

      if (!program || !rawLevel || !schedule) {
        errors.push({
          row: i + 2,
          message: "Indica programa, nivel y horario, o course_id.",
        });
        continue;
      }

      const level = resolveCourseLevelNumber(rawLevel, program);
      const match = courseByKey.get(`${program}|${level}|${schedule.toLowerCase()}`);
      if (!match) {
        errors.push({
          row: i + 2,
          message: "No existe un grupo con ese programa, nivel y horario. Créalo primero.",
        });
        continue;
      }
      courseId = match.id;
    }

    if (!courseId) {
      errors.push({ row: i + 2, message: "No se pudo determinar el grupo." });
      continue;
    }

    const resolvedCourseId = courseId;

    const { data: existingRows } = await supabase
      .from("students")
      .select("row_number")
      .eq("course_id", resolvedCourseId)
      .order("row_number", { ascending: false })
      .limit(1);

    const nextRow =
      existingRows?.length && existingRows[0]?.row_number
        ? existingRows[0].row_number + 1
        : 1;

    const payload: Record<string, unknown> = {
      course_id: resolvedCourseId,
      row_number: nextRow,
      ci,
      full_name: fullName,
      first_names,
      paternal_surname,
      maternal_surname,
    };
    if (phone) payload.phone_whatsapp = phone;

    let { data: student, error } = await supabase
      .from("students")
      .insert(payload)
      .select("id")
      .single();

    if (
      error &&
      (error.message.toLowerCase().includes("first_names") ||
        error.message.toLowerCase().includes("paternal_surname") ||
        error.message.toLowerCase().includes("maternal_surname"))
    ) {
      const legacyPayload: Record<string, unknown> = {
        course_id: resolvedCourseId,
        row_number: nextRow,
        ci,
        full_name: fullName,
      };
      if (phone) legacyPayload.phone_whatsapp = phone;
      const retry = await supabase.from("students").insert(legacyPayload).select("id").single();
      student = retry.data;
      error = retry.error;
    }

    if (error && phone && error.message.toLowerCase().includes("phone_whatsapp")) {
      delete payload.phone_whatsapp;
      const retry = await supabase.from("students").insert(payload).select("id").single();
      student = retry.data;
      error = retry.error;
    }

    if (error || !student) {
      errors.push({
        row: i + 2,
        message: friendlyDbError(error?.message ?? "No se pudo agregar el estudiante."),
      });
      continue;
    }

    const { data: drafts } = await supabase
      .from("reports")
      .select("id")
      .eq("course_id", resolvedCourseId)
      .eq("status", "draft");

    if (drafts?.length) {
      await supabase.from("report_entries").insert(
        drafts.map((d) => ({
          report_id: d.id,
          student_id: student.id,
        }))
      );
    }

    let portalResult = await upsertStudentPortal(ci, {
      full_name: fullName,
      first_names,
      paternal_surname,
      maternal_surname,
      phone,
    });
    if (portalResult.error) {
      portalResult = await upsertStudentPortal(ci, {
        full_name: fullName,
        phone,
      });
    }
    if (portalResult.error) {
      errors.push({
        row: i + 2,
        message: friendlyDbError(portalResult.error.message),
      });
      continue;
    }

    touchedCourses.add(resolvedCourseId);
    created += 1;
  }

  for (const courseId of touchedCourses) {
    await renumberCourseStudents(supabase, courseId);
  }

  return NextResponse.json({ created, errors });
}
