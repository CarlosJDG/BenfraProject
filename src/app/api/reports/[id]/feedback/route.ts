import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

async function getDirectorContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: NextResponse.json({ error: "No autorizado" }, { status: 401 }) };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "director") {
    return { error: NextResponse.json({ error: "Solo el director" }, { status: 403 }) };
  }

  return { supabase, user, profile };
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const ctx = await getDirectorContext();
  if ("error" in ctx && ctx.error) return ctx.error;

  const { supabase } = ctx;
  const { data: report } = await supabase
    .from("reports")
    .select(
      "id, status, level_number, schedule_time, program_group, teacher_id, director_feedback, director_feedback_sent_at"
    )
    .eq("id", id)
    .single();

  if (!report) {
    return NextResponse.json({ error: "Informe no encontrado" }, { status: 404 });
  }

  const { data: teacher } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", report.teacher_id)
    .single();

  return NextResponse.json({
    report,
    teacher_name: teacher?.full_name ?? "—",
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const ctx = await getDirectorContext();
  if ("error" in ctx && ctx.error) return ctx.error;

  const { supabase, user } = ctx;
  const body = await request.json().catch(() => ({}));
  const feedback = typeof body.feedback === "string" ? body.feedback.trim() : "";
  const send = body.send !== false;

  if (!feedback) {
    return NextResponse.json(
      { error: "Escribe las observaciones antes de enviar." },
      { status: 400 }
    );
  }

  const { data: report } = await supabase
    .from("reports")
    .select("id, status")
    .eq("id", id)
    .single();

  if (!report) {
    return NextResponse.json({ error: "Informe no encontrado" }, { status: 404 });
  }

  if (report.status !== "submitted") {
    return NextResponse.json(
      { error: "Solo puedes enviar retroalimentación de informes ya enviados por el profesor." },
      { status: 400 }
    );
  }

  const payload: Record<string, string> = {
    director_feedback: feedback,
    director_feedback_by: user.id,
  };

  if (send) {
    payload.director_feedback_sent_at = new Date().toISOString();
  }

  const { error } = await supabase.from("reports").update(payload).eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    sent_at: send ? payload.director_feedback_sent_at : undefined,
    message: send
      ? "Retroalimentación enviada al profesor."
      : "Borrador de retroalimentación guardado.",
  });
}
