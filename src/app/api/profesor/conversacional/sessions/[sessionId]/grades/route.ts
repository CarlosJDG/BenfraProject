import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  canManageSessionConversational,
  normalizeGradeInput,
  type StudentGradeInput,
} from "@/lib/conversational";

async function getAuthContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  return { supabase, user, role: profile?.role as "director" | "teacher" | undefined };
}

/** Detalle sesión + alumnos del grupo + calificaciones */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { sessionId } = await params;

  try {
    const admin = createAdminClient();
    const access = await canManageSessionConversational(
      admin,
      sessionId,
      ctx.user.id,
      ctx.role
    );
    if (!access.ok || !access.courseId) {
      return NextResponse.json({ error: "Sin acceso" }, { status: 403 });
    }

    const { data: session } = await admin
      .from("conversational_sessions")
      .select("*")
      .eq("id", sessionId)
      .single();

    if (!session) {
      return NextResponse.json({ error: "Clase no encontrada" }, { status: 404 });
    }

    const { data: students } = await admin
      .from("students")
      .select("id, full_name, ci, row_number")
      .eq("course_id", access.courseId)
      .order("row_number");

    const { data: grades } = await admin
      .from("conversational_performance")
      .select("*")
      .eq("session_id", sessionId);

    const gradeMap = new Map((grades ?? []).map((g) => [g.student_id as string, g]));

    const rows = (students ?? []).map((s) => {
      const g = gradeMap.get(s.id);
      return {
        studentId: s.id,
        fullName: s.full_name as string,
        ci: (s.ci as string | null) ?? null,
        rowNumber: s.row_number as number,
        fluency: (g?.fluency as number | null) ?? null,
        accuracy: (g?.accuracy as number | null) ?? null,
        selfConfidence: (g?.self_confidence as number | null) ?? null,
        grammar: g?.grammar != null ? Number(g.grammar) : null,
        pronunciation: g?.pronunciation != null ? Number(g.pronunciation) : null,
      };
    });

    return NextResponse.json({ session, students: rows });
  } catch {
    return NextResponse.json({ error: "Servicio no disponible" }, { status: 503 });
  }
}

/** Guardar calificaciones de todos los alumnos de la sesión */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { sessionId } = await params;
  const body = (await request.json()) as { grades?: StudentGradeInput[] };
  const grades = body.grades ?? [];

  try {
    const admin = createAdminClient();
    const access = await canManageSessionConversational(
      admin,
      sessionId,
      ctx.user.id,
      ctx.role
    );
    if (!access.ok || !access.courseId) {
      return NextResponse.json({ error: "Sin acceso" }, { status: 403 });
    }

    const { data: students } = await admin
      .from("students")
      .select("id")
      .eq("course_id", access.courseId);

    const allowedIds = new Set((students ?? []).map((s) => s.id as string));
    const upserts = [];
    const clearIds: string[] = [];

    for (const raw of grades) {
      if (!allowedIds.has(raw.studentId)) continue;
      const normalized = normalizeGradeInput(raw);
      if (!normalized) {
        clearIds.push(raw.studentId);
        continue;
      }
      upserts.push({
        session_id: sessionId,
        student_id: normalized.student_id,
        fluency: normalized.fluency,
        accuracy: normalized.accuracy,
        self_confidence: normalized.self_confidence,
        grammar: normalized.grammar,
        pronunciation: normalized.pronunciation,
      });
    }

    if (clearIds.length) {
      await admin
        .from("conversational_performance")
        .delete()
        .eq("session_id", sessionId)
        .in("student_id", clearIds);
    }

    if (upserts.length) {
      const { error } = await admin
        .from("conversational_performance")
        .upsert(upserts, { onConflict: "session_id,student_id" });

      if (error) {
        return NextResponse.json(
          { error: "No se pudieron guardar las calificaciones." },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ ok: true, saved: upserts.length });
  } catch {
    return NextResponse.json({ error: "Servicio no disponible" }, { status: 503 });
  }
}
