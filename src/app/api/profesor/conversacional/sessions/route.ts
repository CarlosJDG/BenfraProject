import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { canManageCourseConversational } from "@/lib/conversational";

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

/** Lista sesiones de un grupo */
export async function GET(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const courseId = new URL(request.url).searchParams.get("courseId")?.trim();
  if (!courseId) {
    return NextResponse.json({ error: "Falta courseId" }, { status: 400 });
  }

  const allowed = await canManageCourseConversational(
    ctx.supabase,
    courseId,
    ctx.user.id,
    ctx.role
  );
  if (!allowed) return NextResponse.json({ error: "Sin acceso" }, { status: 403 });

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("conversational_sessions")
      .select("*")
      .eq("course_id", courseId)
      .order("session_date", { ascending: false })
      .order("class_number", { ascending: true });

    if (error) {
      return NextResponse.json(
        { error: "Falta migración 017. Ejecuta 017_conversational.sql en Supabase." },
        { status: 503 }
      );
    }

    return NextResponse.json({ sessions: data ?? [] });
  } catch {
    return NextResponse.json({ error: "Servicio no disponible" }, { status: 503 });
  }
}

/** Crear sesión conversacional */
export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = (await request.json()) as {
    courseId?: string;
    sessionDate?: string;
    topic?: string;
    dynamic?: string;
    classNumber?: number | null;
  };

  const courseId = body.courseId?.trim();
  const topic = body.topic?.trim();
  const sessionDate = body.sessionDate?.trim();

  if (!courseId || !topic || !sessionDate) {
    return NextResponse.json(
      { error: "Completa fecha y tema de la clase." },
      { status: 400 }
    );
  }

  const allowed = await canManageCourseConversational(
    ctx.supabase,
    courseId,
    ctx.user.id,
    ctx.role
  );
  if (!allowed) return NextResponse.json({ error: "Sin acceso" }, { status: 403 });

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("conversational_sessions")
      .insert({
        course_id: courseId,
        session_date: sessionDate,
        topic,
        dynamic: body.dynamic?.trim() || null,
        class_number:
          body.classNumber != null && Number.isFinite(Number(body.classNumber))
            ? Math.round(Number(body.classNumber))
            : null,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        {
          error:
            error?.message?.includes("conversational") || error?.code === "42P01"
              ? "Falta migración 017. Ejecuta 017_conversational.sql en Supabase."
              : "No se pudo crear la clase.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ session: data });
  } catch {
    return NextResponse.json({ error: "Servicio no disponible" }, { status: 503 });
  }
}
