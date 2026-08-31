import { NextResponse } from "next/server";
import { friendlyDbError } from "@/lib/db-errors";
import { isValidDocumentId, normalizeDocumentId } from "@/lib/identity";
import { renumberCourseStudents } from "@/lib/student-row-numbers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

async function requireDirector() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: NextResponse.json({ error: "No autorizado" }, { status: 401 }) };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "director") {
    return { error: NextResponse.json({ error: "Solo el director." }, { status: 403 }) };
  }

  return { supabase };
}

export async function PATCH(request: Request) {
  const auth = await requireDirector();
  if ("error" in auth && auth.error) return auth.error;
  const { supabase } = auth;

  let body: {
    ciNormalized?: string;
    enrollmentActive?: boolean;
    targetCourseId?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const ciNormalized = body.ciNormalized?.trim();
  const enrollmentActive = body.enrollmentActive;
  const targetCourseId = body.targetCourseId?.trim();

  if (!ciNormalized || typeof enrollmentActive !== "boolean") {
    return NextResponse.json({ error: "Faltan datos." }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: portalRow } = await admin
    .from("student_portal")
    .select("ci_normalized, full_name, phone_whatsapp")
    .eq("ci_normalized", ciNormalized)
    .maybeSingle();

  if (!portalRow && !enrollmentActive) {
    return NextResponse.json({ error: "Estudiante no encontrado en el portal." }, { status: 404 });
  }

  const { error: portalError } = await admin.from("student_portal").upsert(
    {
      ci_normalized: ciNormalized,
      full_name: portalRow?.full_name ?? "Estudiante",
      phone_whatsapp: portalRow?.phone_whatsapp ?? null,
      enrollment_active: enrollmentActive,
      portal_access_enabled: enrollmentActive,
    },
    { onConflict: "ci_normalized" }
  );

  if (portalError) {
    if (portalError.message.toLowerCase().includes("enrollment_active")) {
      return NextResponse.json(
        {
          error:
            "Falta la columna enrollment_active. Ejecuta supabase/migrations/022_student_enrollment_active.sql en Supabase.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: friendlyDbError(portalError.message) }, { status: 500 });
  }

  if (enrollmentActive && targetCourseId) {
    const { data: course } = await supabase
      .from("courses")
      .select("id")
      .eq("id", targetCourseId)
      .single();

    if (!course) {
      return NextResponse.json({ error: "Grupo destino no encontrado." }, { status: 404 });
    }

    const { data: matchingStudents } = await supabase
      .from("students")
      .select("id, ci, full_name, phone_whatsapp, course_id")
      .not("ci", "is", null);

    const related = (matchingStudents ?? []).filter(
      (s) => s.ci && normalizeDocumentId(s.ci) === ciNormalized
    );

    const inTarget = related.some((s) => s.course_id === targetCourseId);

    if (!inTarget) {
      const latest = related[0];
      const fullName = portalRow?.full_name ?? latest?.full_name ?? "Estudiante";
      const ci = latest?.ci ?? ciNormalized;

      if (!isValidDocumentId(ci)) {
        return NextResponse.json(
          { error: "Documento inválido para matricular en el grupo." },
          { status: 400 }
        );
      }

      const { data: existingRows } = await supabase
        .from("students")
        .select("row_number")
        .eq("course_id", targetCourseId)
        .order("row_number", { ascending: false })
        .limit(1);

      const nextRow =
        existingRows?.length && existingRows[0]?.row_number
          ? existingRows[0].row_number + 1
          : 1;

      const payload: Record<string, unknown> = {
        course_id: targetCourseId,
        row_number: nextRow,
        ci: ci.toUpperCase(),
        full_name: fullName,
      };

      if (portalRow?.phone_whatsapp) {
        payload.phone_whatsapp = portalRow.phone_whatsapp;
      }

      const { data: inserted, error: insertError } = await supabase
        .from("students")
        .insert(payload)
        .select("id")
        .single();

      if (insertError || !inserted) {
        return NextResponse.json(
          { error: friendlyDbError(insertError?.message ?? "No se pudo matricular en el grupo.") },
          { status: 500 }
        );
      }

      const { data: drafts } = await supabase
        .from("reports")
        .select("id")
        .eq("course_id", targetCourseId)
        .eq("status", "draft");

      if (drafts?.length) {
        await supabase.from("report_entries").insert(
          drafts.map((d) => ({
            report_id: d.id,
            student_id: inserted.id,
          }))
        );
      }

      await renumberCourseStudents(supabase, targetCourseId);
    }
  }

  return NextResponse.json({
    ok: true,
    enrollmentActive,
    message: enrollmentActive
      ? "Estudiante retomado correctamente."
      : "Estudiante pausado. Conserva su historial académico.",
  });
}
